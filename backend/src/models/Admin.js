const { prisma } = require('../db/prisma');

const Admin = {
  findByUsername(username) {
    return prisma.admin.findUnique({ where: { username } });
  },

  findById(id) {
    return prisma.admin.findUnique({
      where: { id: Number(id) },
      select: { id: true, username: true, email: true, created_at: true },
    });
  },
};

module.exports = Admin;
