const { prisma } = require('../db/prisma');
const Voucher = require('../models/Voucher');
const Vote = require('../models/Vote');
const Election = require('../models/Election');

// Thrown inside the ballot transaction to roll it back and answer 400.
class BallotError extends Error {}

// Neon can drop a pooled connection (P1017) or be slow to hand one out (P2028). Retrying the whole ballot
// transaction once is safe: it locks the voucher row and rejects already-used vouchers, so it can't double-count.
async function retryOnConnectionLoss(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err?.code === 'P1017' || err?.code === 'P2028') return fn();
    throw err;
  }
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const votingController = {
  async validateVoucher(req, res) {
    try {
      const voucher = await Voucher.findByCode(req.body.code);

      if (!voucher) {
        return res.status(400).json({ error: 'Invalid voucher code' });
      }
      if (voucher.is_used) {
        return res.status(400).json({ error: 'This voucher has already been used' });
      }
      if (voucher.election_status !== 'published') {
        return res.status(400).json({ error: 'This election is not currently active' });
      }

      const now = new Date();
      if (voucher.start_date && now < voucher.start_date) {
        return res.status(400).json({ error: 'Voting has not started yet' });
      }
      if (voucher.end_date && now > voucher.end_date) {
        return res.status(400).json({ error: 'Voting has ended' });
      }

      const positions = await Vote.getBallot(voucher.election_id, voucher.group_id);
      if (voucher.shuffle_candidates) positions.forEach((p) => shuffle(p.nominees));

      res.json({
        election: {
          id: voucher.election_id,
          title: voucher.election_title,
          description: voucher.election_description,
          voting_method: voucher.voting_method,
          require_voter_name: voucher.require_voter_name,
          allow_skip_positions: voucher.allow_skip_positions
        },
        voucher_id: voucher.id,
        positions
      });
    } catch (err) {
      console.error('validateVoucher failed:', err);
      res.status(500).json({ error: 'Server error' });
    }
  },

  // Admin preview: the same ballot a voter gets, for any status, with no voucher. group_id previews a group's ballot.
  async preview(req, res) {
    try {
      const election = await prisma.election.findUnique({
        where: { id: Number(req.params.id) },
        include: { groups: { orderBy: { name: 'asc' }, select: { id: true, name: true } } },
      });
      if (!election) {
        return res.status(404).json({ error: 'Election not found' });
      }
      const groupId = req.query.group_id ? Number(req.query.group_id) : null;
      if (groupId && !election.groups.some((g) => g.id === groupId)) {
        return res.status(400).json({ error: 'That voter group is not part of this election' });
      }

      const positions = await Vote.getBallot(election.id, groupId);
      if (election.shuffle_candidates) positions.forEach((p) => shuffle(p.nominees));

      res.json({
        election: {
          id: election.id,
          title: election.title,
          description: election.description,
          voting_method: election.voting_method,
          require_voter_name: election.require_voter_name,
          allow_skip_positions: election.allow_skip_positions
        },
        voucher_id: null,
        positions,
        groups: election.groups
      });
    } catch (err) {
      console.error('preview failed:', err);
      res.status(500).json({ error: 'Server error' });
    }
  },

  async submitBallot(req, res) {
    const { voter_name } = req.body;
    const voucherId = Number(req.body.voucher_id);
    const votes = req.body.votes.map((v) => ({
      position_id: Number(v.position_id),
      nominee_ids: v.nominee_ids.map(Number),
    }));

    try {
      const voucher = await retryOnConnectionLoss(() => prisma.$transaction(async (tx) => {
        const voucher = await Voucher.findByIdForUpdate(tx, voucherId);
        if (!voucher) throw new BallotError('Invalid voucher');
        if (voucher.is_used) throw new BallotError('Voucher already used');
        if (voucher.status !== 'published') throw new BallotError('Election is not active');
        if (voucher.require_voter_name && !voter_name?.trim()) {
          throw new BallotError('Voter name is required for this election');
        }
        if (voucher.start_date && new Date() < voucher.start_date) throw new BallotError('Voting has not started yet');
        if (voucher.end_date && new Date() > voucher.end_date) throw new BallotError('Voting has ended');

        const eligible = await Vote.getEligiblePositions(tx, voucher.election_id, voucher.group_id);

        if (!voucher.allow_skip_positions) {
          const voted = new Set(votes.map((v) => v.position_id));
          for (const posId of eligible.keys()) {
            if (!voted.has(posId)) {
              throw new BallotError(`You must vote for all positions. Missing position ID ${posId}`);
            }
          }
        }

        const rows = [];
        for (const vote of votes) {
          const position = eligible.get(vote.position_id);
          if (!position) {
            throw new BallotError(`You are not eligible to vote for position ${vote.position_id}`);
          }
          if (voucher.voting_method === 'direct' && vote.nominee_ids.length > 1) {
            throw new BallotError('Direct election: only one vote allowed per position');
          }
          if (vote.nominee_ids.length > position.max_votes) {
            throw new BallotError(`Maximum ${position.max_votes} votes allowed for this position`);
          }
          for (const nomineeId of vote.nominee_ids) {
            if (!position.nomineeIds.has(nomineeId)) {
              throw new BallotError(`Invalid nominee ${nomineeId} for position ${vote.position_id}`);
            }
            rows.push({
              election_id: voucher.election_id,
              position_id: vote.position_id,
              voucher_id: voucherId,
              nominee_id: nomineeId,
            });
          }
        }

        const trimmedName = voter_name?.trim() || null;
        await Vote.castVotes(tx, rows);
        await Voucher.markUsed(tx, voucherId, trimmedName);
        await Vote.createBallotSubmission(tx, voucher.election_id, voucherId, trimmedName);
        return voucher;
      }, { maxWait: 10000, timeout: 15000 }));

      // "Show results after vote": hand results to this voter only, unless sealed.
      const payload = {
        message: 'Ballot submitted successfully',
        election_id: voucher.election_id,
        live_monitor: voucher.live_election_monitor,
      };
      if (voucher.show_results_after_vote) {
        if (Election.isSealed(voucher)) payload.results_sealed = true;
        else payload.results = await Vote.getPublicResults(voucher.election_id);
      }
      res.json(payload);
    } catch (err) {
      if (err instanceof BallotError) {
        return res.status(400).json({ error: err.message });
      }
      if (err.code === 'P2002') {
        return res.status(400).json({ error: 'Duplicate vote detected' });
      }
      console.error('submitBallot failed:', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = votingController;
