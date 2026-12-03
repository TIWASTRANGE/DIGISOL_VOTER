const crypto = require('crypto');
const { prisma, orNull } = require('../db/prisma');

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateVoucherCode(prefix, suffix, length = 8) {
  let code = '';
  for (let i = 0; i < length; i++) code += CHARS[crypto.randomInt(CHARS.length)];
  let formatted = code.slice(0, length / 2) + '-' + code.slice(length / 2);
  if (prefix) formatted = prefix.trim().toUpperCase() + '-' + formatted;
  if (suffix) formatted = formatted + '-' + suffix.trim().toUpperCase();
  return formatted;
}

const Voucher = {
  async findByElection(electionId, { group_id, used } = {}) {
    const vouchers = await prisma.voucher.findMany({
      where: {
        election_id: Number(electionId),
        ...(group_id && { group_id: Number(group_id) }),
        ...(used !== undefined && { is_used: used }),
      },
      include: { group: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
    });
    return vouchers.map(({ group, ...v }) => ({ ...v, group_name: group?.name ?? null }));
  },

  // Turnout: vouchers issued vs. used.
  async stats(electionId) {
    const [total, used] = await Promise.all([
      prisma.voucher.count({ where: { election_id: Number(electionId) } }),
      prisma.voucher.count({ where: { election_id: Number(electionId), is_used: true } }),
    ]);
    return { total, used };
  },

  async hasVotingStarted(electionId) {
    const row = await prisma.ballotSubmission.findFirst({
      where: { election_id: Number(electionId) },
      select: { id: true },
    });
    return row !== null;
  },

  // Single INSERT, so it's atomic. Collisions with existing codes surface as P2002.
  generate(electionId, { count, group_id, prefix, suffix }) {
    const codes = new Set();
    while (codes.size < count) codes.add(generateVoucherCode(prefix, suffix));
    return prisma.voucher.createManyAndReturn({
      data: [...codes].map((code) => ({
        election_id: Number(electionId),
        group_id: group_id ? Number(group_id) : null,
        code,
      })),
    });
  },

  findById(id) {
    return prisma.voucher.findUnique({ where: { id: Number(id) } });
  },

  update(id, { code, group_id, voter_name }, currentGroupId) {
    const groupId = group_id ?? currentGroupId;
    return orNull(prisma.voucher.update({
      where: { id: Number(id) },
      data: {
        ...(code != null && { code }),
        ...(voter_name != null && { voter_name }),
        group_id: groupId != null ? Number(groupId) : null,
      },
    }));
  },

  async delete(id) {
    const { count } = await prisma.voucher.deleteMany({ where: { id: Number(id), is_used: false } });
    return count > 0;
  },

  async findByCode(code) {
    const v = await prisma.voucher.findUnique({ where: { code }, include: { election: true } });
    if (!v) return null;
    const { election: e, ...voucher } = v;
    return {
      ...voucher,
      election_title: e.title,
      election_description: e.description,
      election_status: e.status,
      voting_method: e.voting_method,
      shuffle_candidates: e.shuffle_candidates,
      require_voter_name: e.require_voter_name,
      allow_skip_positions: e.allow_skip_positions,
      show_results_after_vote: e.show_results_after_vote,
      start_date: e.start_date,
      end_date: e.end_date,
    };
  },

  // Row lock so two concurrent submissions with the same voucher serialize. Prisma has no FOR UPDATE.
  async findByIdForUpdate(tx, id) {
    const rows = await tx.$queryRaw`
      SELECT v.*, e.status, e.voting_method, e.require_voter_name,
        e.allow_skip_positions, e.start_date, e.end_date,
        e.seal_results, e.show_results_after_vote, e.live_election_monitor
      FROM vouchers v
      JOIN elections e ON v.election_id = e.id
      WHERE v.id = ${Number(id)}
      FOR UPDATE OF v`;
    return rows[0] || null;
  },

  markUsed(tx, id, voterName) {
    return tx.voucher.update({
      where: { id: Number(id) },
      data: { is_used: true, used_at: new Date(), voter_name: voterName },
    });
  },
};

module.exports = Voucher;
