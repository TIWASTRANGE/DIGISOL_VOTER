const { prisma, orNull, defined } = require('../db/prisma');

const Position = {
  async findByElection(electionId) {
    const positions = await prisma.position.findMany({
      where: { election_id: Number(electionId) },
      orderBy: { sort_order: 'asc' },
      include: {
        restricted_group: { select: { name: true } },
        nominees: { include: { nominee: true } },
      },
    });
    return positions.map(({ restricted_group, nominees, ...p }) => ({
      ...p,
      group_name: restricted_group?.name ?? null,
      nominees: nominees.map(({ id, nominee: n }) => ({
        id, nominee_id: n.id, full_name: n.full_name,
        photo_url: n.photo_url, division: n.division, role: n.role,
      })),
    }));
  },

  create(electionId, data) {
    return prisma.position.create({
      data: {
        election_id: Number(electionId),
        title: data.title,
        description: data.description || null,
        sort_order: data.sort_order || 0,
        max_votes: data.max_votes || 1,
        restricted_to_group_id: data.restricted_to_group_id ? Number(data.restricted_to_group_id) : null,
      },
    });
  },

  update(id, { title, description, sort_order, max_votes, restricted_to_group_id }) {
    return orNull(prisma.position.update({
      where: { id: Number(id) },
      data: {
        ...defined({ title, description, sort_order, max_votes }),
        // Always written: omitting it un-restricts the position (pre-Prisma behaviour).
        restricted_to_group_id: restricted_to_group_id != null ? Number(restricted_to_group_id) : null,
      },
    }));
  },

  async deleteDraft(id) {
    const { count } = await prisma.position.deleteMany({
      where: { id: Number(id), election: { status: 'draft' } },
    });
    return count > 0;
  },

  // null = position missing; otherwise whether its election is still editable.
  async isDraft(id) {
    const p = await prisma.position.findUnique({
      where: { id: Number(id) },
      select: { election: { select: { status: true } } },
    });
    return p ? p.election.status === 'draft' : null;
  },

  // Returns null if already assigned.
  assignNominee(positionId, nomineeId) {
    return prisma.positionNominee
      .create({ data: { position_id: Number(positionId), nominee_id: Number(nomineeId) } })
      .catch((err) => {
        if (err.code === 'P2002') return null;
        throw err;
      });
  },

  async removeNominee(positionId, nomineeId) {
    const { count } = await prisma.positionNominee.deleteMany({
      where: { position_id: Number(positionId), nominee_id: Number(nomineeId) },
    });
    return count > 0;
  },
};

module.exports = Position;
