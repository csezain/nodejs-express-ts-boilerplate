import 'tsconfig-paths/register';
import { env } from '~/config';
import app from '~/src/app';
import { prisma } from './lib/prisma';

const PORT = env.PORT;

await prisma
  .$connect()
  .then(() => console.log('✅ Connected to database'))
  .catch((error: unknown) =>
    console.error('❌ Database connection error:', error),
  );

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} in ${env.NODE_ENV} mode`);
});

// Graceful shutdown
process.on('unhandledRejection', (err: Error) => {
  console.error('💥 Unhandled Rejection:', err.message);
  server.close(() => {
    prisma.$disconnect();
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    prisma.$disconnect();
    process.exit(0);
  });
});
