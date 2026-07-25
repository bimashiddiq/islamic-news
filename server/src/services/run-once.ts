import { runFetchCycle } from './rss-fetcher.js';
import { prisma } from '../db/client.js';
import { logger } from '../utils/logger.js';

runFetchCycle()
  .then((r) => {
    logger.info('run-once complete', r);
  })
  .catch((e) => {
    logger.error('run-once failed', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
