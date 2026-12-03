require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

// Neon's pooler closes connections the pg pool still holds, surfacing as P1017 ("Server has closed the connection").
// Drop idle connections early and keep live ones alive so the pool rarely hands out a dead one.
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  idleTimeoutMillis: 10_000,
  keepAlive: true,
});

// Read queries are safe to retry once on a dropped connection; writes are not (they may have committed).
const READS = new Set(['findUnique', 'findUniqueOrThrow', 'findFirst', 'findFirstOrThrow', 'findMany', 'count', 'aggregate', 'groupBy']);

const prisma = new PrismaClient({ adapter }).$extends({
  query: {
    $allModels: {
      async $allOperations({ operation, args, query }) {
        try {
          return await query(args);
        } catch (err) {
          if (err?.code === 'P1017' && READS.has(operation)) return query(args);
          throw err;
        }
      },
    },
  },
});

// update()/delete() by id throw P2025 when the row is missing; models return null instead.
const orNull = (promise) =>
  promise.catch((err) => {
    if (err.code === 'P2025') return null;
    throw err;
  });

// Drop null/undefined so Prisma leaves those columns untouched (old COALESCE semantics).
const defined = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));

module.exports = { prisma, orNull, defined };
