const bcrypt = require('bcrypt');
const { prisma } = require('./prisma');

async function seed() {
  const password_hash = await bcrypt.hash('admin123', 12);
  await prisma.admin.upsert({
    where: { username: 'admin' },
    update: {},
    create: { username: 'admin', email: 'admin@digisolgroup.net', password_hash },
  });
  console.log('Seed completed. Admin: admin / admin123');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
