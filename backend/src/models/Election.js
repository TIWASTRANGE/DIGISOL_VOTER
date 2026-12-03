const { prisma, orNull } = require('../db/prisma');
const Voucher = require('./Voucher');

const UPDATABLE_FIELDS = [
  'title', 'description', 'voting_method',
  'shuffle_candidates', 'require_voter_name', 'seal_results',
  'show_results_after_vote', 'live_election_monitor', 'allow_skip_positions',
  'start_date', 'end_date'
];

const toDate = (v) => (v ? new Date(v) : null);

// Conditional status change: returns the updated row, or null if the guard didn't match.
async function transition(id, fromStatus, toStatus) {
  const { count } = await prisma.election.updateMany({
    where: { id, status: fromStatus },
    data: { status: toStatus },
  });
  return count ? prisma.election.findUnique({ where: { id } }) : null;
}

const Election = {
  // Sealed: vote counts hidden from everyone (admin included) until the election closes.
  isSealed(election) {
    return election.seal_results && election.status !== 'closed';
  },

  // List with dashboard stats: categories, vouchers issued, ballots cast.
  async findAll() {
    const [elections, used] = await Promise.all([
      prisma.election.findMany({
        orderBy: { created_at: 'desc' },
        include: { _count: { select: { positions: true, vouchers: true } } },
      }),
      prisma.voucher.groupBy({ by: ['election_id'], where: { is_used: true }, _count: true }),
    ]);
    const votedBy = new Map(used.map((u) => [u.election_id, u._count]));
    return elections.map(({ _count, ...e }) => ({
      ...e,
      position_count: _count.positions,
      voucher_count: _count.vouchers,
      voted_count: votedBy.get(e.id) ?? 0,
    }));
  },

  findById(id) {
    return prisma.election.findUnique({ where: { id: Number(id) } });
  },

  async findByIdWithDetails(id) {
    id = Number(id);
    const election = await prisma.election.findUnique({
      where: { id },
      include: {
        positions: {
          orderBy: { sort_order: 'asc' },
          include: { restricted_group: { select: { name: true } }, _count: { select: { nominees: true } } },
        },
        groups: {
          orderBy: { name: 'asc' },
          include: { _count: { select: { vouchers: true } } },
        },
      },
    });
    if (!election) return null;

    const voucher_stats = await Voucher.stats(id);

    const { positions, groups, ...rest } = election;
    return {
      ...rest,
      positions: positions.map(({ restricted_group, _count, ...p }) => ({
        ...p,
        group_name: restricted_group?.name ?? null,
        nominee_count: _count.nominees,
      })),
      groups: groups.map(({ _count, ...g }) => ({ ...g, voucher_count: _count.vouchers })),
      voucher_stats,
    };
  },

  create(data) {
    return prisma.election.create({
      data: {
        title: data.title,
        description: data.description || null,
        voting_method: data.voting_method || 'direct',
        shuffle_candidates: data.shuffle_candidates ?? true,
        require_voter_name: data.require_voter_name ?? false,
        seal_results: data.seal_results ?? true,
        show_results_after_vote: data.show_results_after_vote ?? false,
        live_election_monitor: data.live_election_monitor ?? false,
        allow_skip_positions: data.allow_skip_positions ?? false,
        start_date: toDate(data.start_date),
        end_date: toDate(data.end_date),
      },
    });
  },

  update(id, data) {
    const fields = {};
    for (const f of UPDATABLE_FIELDS) {
      if (data[f] !== undefined) fields[f] = f.endsWith('_date') ? toDate(data[f]) : data[f];
    }
    if (Object.keys(fields).length === 0) return null;
    return orNull(prisma.election.update({ where: { id: Number(id) }, data: fields }));
  },

  async publish(id) {
    id = Number(id);
    const [position_count, voucher_count, nominee_count] = await Promise.all([
      prisma.position.count({ where: { election_id: id } }),
      prisma.voucher.count({ where: { election_id: id } }),
      prisma.positionNominee.count({ where: { position: { election_id: id } } }),
    ]);
    return {
      checks: { position_count, voucher_count, nominee_count },
      execute: () => transition(id, 'draft', 'published'),
    };
  },

  close(id) {
    return transition(Number(id), 'published', 'closed');
  },

  async deleteDraft(id) {
    const { count } = await prisma.election.deleteMany({ where: { id: Number(id), status: 'draft' } });
    return count > 0;
  },
};

module.exports = Election;
