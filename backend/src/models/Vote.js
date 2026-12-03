const { prisma } = require('../db/prisma');

// Positions open to everyone, plus those restricted to the voucher's group.
const eligibleWhere = (electionId, groupId) => ({
  election_id: Number(electionId),
  OR: [{ restricted_to_group_id: null }, ...(groupId ? [{ restricted_to_group_id: groupId }] : [])],
});

const byVotesThenName = (a, b) => b.vote_count - a.vote_count || a.full_name.localeCompare(b.full_name);

const Vote = {
  // Map<positionId, { id, max_votes, nomineeIds: Set<position_nominee.id> }>
  async getEligiblePositions(tx, electionId, groupId) {
    const positions = await tx.position.findMany({
      where: eligibleWhere(electionId, groupId),
      select: { id: true, max_votes: true, nominees: { select: { id: true } } },
    });
    return new Map(positions.map((p) => [
      p.id,
      { id: p.id, max_votes: p.max_votes, nomineeIds: new Set(p.nominees.map((n) => n.id)) },
    ]));
  },

  castVotes(tx, rows) {
    return tx.vote.createMany({ data: rows });
  },

  createBallotSubmission(tx, electionId, voucherId, voterName) {
    return tx.ballotSubmission.create({
      data: { election_id: electionId, voucher_id: voucherId, voter_name: voterName },
    });
  },

  async getBallot(electionId, groupId) {
    const positions = await prisma.position.findMany({
      where: eligibleWhere(electionId, groupId),
      orderBy: { sort_order: 'asc' },
      select: {
        id: true, title: true, description: true, sort_order: true, max_votes: true,
        nominees: { include: { nominee: true } },
      },
    });
    return positions.map(({ nominees, ...p }) => ({
      ...p,
      nominees: nominees.map(({ id, nominee: n }) => ({
        position_nominee_id: id, nominee_id: n.id,
        full_name: n.full_name, photo_url: n.photo_url, division: n.division, role: n.role,
      })),
    }));
  },

  async getResultsByElection(electionId) {
    electionId = Number(electionId);
    const [positions, voterPairs] = await Promise.all([
      prisma.position.findMany({
        where: { election_id: electionId },
        orderBy: { sort_order: 'asc' },
        include: { nominees: { include: { nominee: true, _count: { select: { votes: true } } } } },
      }),
      prisma.vote.groupBy({ by: ['position_id', 'voucher_id'], where: { election_id: electionId } }),
    ]);

    return positions.map(({ nominees, ...position }) => ({
      position,
      total_voters: voterPairs.filter((v) => v.position_id === position.id).length,
      nominees: nominees
        .map(({ id, nominee: n, _count }) => ({
          position_nominee_id: id, full_name: n.full_name, photo_url: n.photo_url,
          division: n.division, role: n.role, vote_count: _count.votes,
        }))
        .sort(byVotesThenName),
    }));
  },

  async getPublicResults(electionId) {
    const positions = await prisma.position.findMany({
      where: { election_id: Number(electionId) },
      orderBy: { sort_order: 'asc' },
      select: {
        id: true, title: true, description: true, sort_order: true,
        nominees: { include: { nominee: true, _count: { select: { votes: true } } } },
      },
    });
    return positions.map(({ nominees, ...position }) => ({
      position,
      nominees: nominees
        .map(({ nominee: n, _count }) => ({ full_name: n.full_name, photo_url: n.photo_url, vote_count: _count.votes }))
        .sort(byVotesThenName),
    }));
  },

  async getAuditTrail(electionId) {
    const rows = await prisma.ballotSubmission.findMany({
      where: { election_id: Number(electionId) },
      orderBy: { submitted_at: 'desc' },
      include: { voucher: { select: { code: true, group: { select: { name: true } } } } },
    });
    return rows.map((r) => ({
      voucher_id: r.voucher_id,
      code: r.voucher.code,
      voter_name: r.voter_name,
      submitted_at: r.submitted_at,
      group_name: r.voucher.group?.name ?? null,
    }));
  },
};

module.exports = Vote;
