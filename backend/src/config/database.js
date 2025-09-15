const { PrismaClient } = require('../generated/prisma');

let prisma;

if (process.env.NODE_ENV === 'production') {
  // In production, create a new instance
  prisma = new PrismaClient({
    log: ['error', 'warn']
  });
} else {
  // In development, reuse the same instance to prevent exhausting connection limit
  if (!global.__prisma) {
    global.__prisma = new PrismaClient({
      log: ['query', 'error', 'warn']
    });
  }
  prisma = global.__prisma;
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🔌 Disconnecting from database...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🔌 Disconnecting from database...');
  await prisma.$disconnect();
  process.exit(0);
});

module.exports = prisma;
