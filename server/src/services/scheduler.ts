import cron from 'node-cron';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { runFetchCycle } from './rss-fetcher.js';

let running = false;

async function safeCycle() {
  if (running) {
    logger.warn('skip cycle — previous still running');
    return;
  }
  running = true;
  try {
    await runFetchCycle();
  } catch (e) {
    logger.error('fetch cycle crashed', e);
  } finally {
    running = false;
  }
}

export function startScheduler() {
  if (!cron.validate(config.fetchCron)) {
    logger.error(`invalid FETCH_CRON: ${config.fetchCron} — scheduler disabled`);
    return;
  }
  cron.schedule(config.fetchCron, safeCycle);
  logger.info(`scheduler armed — cron "${config.fetchCron}"`);

  if (config.fetchOnBoot) {
    // Kick one cycle shortly after boot (non-blocking).
    setTimeout(safeCycle, 3000);
  }
}
