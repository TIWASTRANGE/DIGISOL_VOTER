const { prisma, orNull, defined } = require('../db/prisma');

const toRow = (n) => ({
  full_name: n.full_name,
  email: n.email || null,
  division: n.division || null,
  role: n.role || null,
  photo_url: n.photo_url || null,
});

// Two nominees are the same person when name and email both match, ignoring case and surrounding spaces.
const dupKey = (n) => `${(n.full_name || '').trim().toLowerCase()}|${(n.email || '').trim().toLowerCase()}`;

const Nominee = {
  dupKey,

  // Keys of everyone already in the pool (optionally ignoring one id, for edits).
  // ponytail: loads the whole pool; fine for an office-sized pool, move to a unique expression index if it grows large.
  async existingKeys(exceptId) {
    const rows = await prisma.nominee.findMany({
      where: exceptId ? { id: { not: Number(exceptId) } } : undefined,
      select: { full_name: true, email: true },
    });
    return new Set(rows.map(dupKey));
  },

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
