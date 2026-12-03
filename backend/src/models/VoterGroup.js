const { prisma, orNull } = require('../db/prisma');

const VoterGroup = {
  async findByElection(electionId) {
    electionId = Number(electionId);
    const [groups, counts] = await Promise.all([
      prisma.voterGroup.findMany({ where: { election_id: electionId }, orderBy: { name: 'asc' } }),
      prisma.voucher.groupBy({ by: ['group_id', 'is_used'], where: { election_id: electionId }, _count: true }),
    ]);
    return groups.map((g) => {
      const mine = counts.filter((c) => c.group_id === g.id);
      return {
        ...g,
        voucher_count: mine.reduce((sum, c) => sum + c._count, 0),
        used_count: mine.find((c) => c.is_used)?._count ?? 0,
      };
    });
  },

  create(electionId, name) {
    return prisma.voterGroup.create({ data: { election_id: Number(electionId), name } });
  },

  update(id, name) {
    return orNull(prisma.voterGroup.update({ where: { id: Number(id) }, data: { name } }));
  },

  async delete(id) {
    const { count } = await prisma.voterGroup.deleteMany({ where: { id: Number(id) } });
    return count > 0;
  },
};

module.exports = VoterGroup;
