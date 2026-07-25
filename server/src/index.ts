import { createApp } from './app.js';
import { config } from './config.js';
import { prisma } from './db/client.js';
import { logger } from './utils/logger.js';
import { startScheduler } from './services/scheduler.js';

async function main() {
  // Fail fast if DB is unreachable.
  await prisma.$queryRaw`SELECT 1`;

  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info(`muslim-world-api listening on :${config.port} (${config.env})`);
  });

  startScheduler();

  const shutdown = async (sig: string) => {
    logger.info(`${sig} received — shutting down`);
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((e) => {
  logger.error('fatal boot error', e);
  process.exit(1);
});
