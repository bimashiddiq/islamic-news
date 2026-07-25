import express from 'express';
import { applySecurity, errorHandler } from './middleware/security.js';
import { citiesRouter } from './routes/cities.js';
import { storiesRouter } from './routes/stories.js';
import {
  categoriesRouter,
  healthRouter,
  searchRouter,
  statsRouter,
  summaryRouter,
} from './routes/misc.js';

export function createApp() {
  const app = express();

  applySecurity(app);

  // Tiny JSON limit — defensive; no route needs a big body.
  app.use(express.json({ limit: '16kb' }));

  const api = express.Router();
  api.use('/cities', citiesRouter);
  api.use('/stories', storiesRouter);
  api.use('/categories', categoriesRouter);
  api.use('/stats', statsRouter);
  api.use('/search', searchRouter);
  api.use('/summary', summaryRouter);
  api.use('/health', healthRouter);

  app.use('/api', api);

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);

  return app;
}
