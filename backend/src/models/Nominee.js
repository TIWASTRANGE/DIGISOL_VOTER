const { prisma, orNull, defined } = require('../db/prisma');

const toRow = (n) => ({
  full_name: n.full_name,
  email: n.email || null,
  division: n.division || null,
  role: n.role || null,
  photo_url: n.photo_url || null,
});

const Nominee = {
  findAll({ search, division } = {}) {
    return prisma.nominee.findMany({
      where: {
        ...(search && { full_name: { contains: search, mode: 'insensitive' } }),
        ...(division && { division }),
      },
      orderBy: { full_name: 'asc' },
    });
  },

  findById(id) {
    return prisma.nominee.findUnique({ where: { id: Number(id) } });
  },

  setPhoto(id, photo_url) {
    return orNull(prisma.nominee.update({ where: { id: Number(id) }, data: { photo_url } }));
  },

  create(data) {
    return prisma.nominee.create({ data: toRow(data) });
  },

  bulkCreate(nominees) {
    return prisma.nominee.createManyAndReturn({ data: nominees.map(toRow) });
  },

  update(id, { full_name, email, division, role, photo_url }) {
    return orNull(prisma.nominee.update({
      where: { id: Number(id) },
      data: defined({ full_name, email, division, role, photo_url }),
    }));
  },

  // Assignments cascade to votes, so a nominee on a published/closed ballot must not be deleted.
  isOnLiveBallot(id) {
    return prisma.positionNominee
      .count({ where: { nominee_id: Number(id), position: { election: { status: { not: 'draft' } } } } })
      .then((n) => n > 0);
  },

  async delete(id) {
    const { count } = await prisma.nominee.deleteMany({ where: { id: Number(id) } });
    return count > 0;
  },
};

module.exports = Nominee;
