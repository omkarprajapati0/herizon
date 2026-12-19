import express from 'express';
import cors from 'cors';
import { router } from './routes/index.js';
import { config, capabilities } from './config/env.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.use(router);

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('unhandled error:', err);
  res.status(500).json({ error: 'internal server error' });
});

if (process.env.RUN_API_TESTS !== 'true') {
  if (!capabilities.supabase && !config.demoMode) {
    console.warn(
      '[herizon-backend] Supabase credentials are not configured and DEMO_MODE is false. ' +
      'Authenticated endpoints will respond 503/401 until credentials are supplied.',
    );
  }
  app.listen(config.port, () => {
    console.log(`[herizon-backend] listening on :${config.port} ` +
      `(data backend: ${capabilities.supabase ? 'supabase' : config.demoMode ? 'demo-memory' : 'unconfigured'})`);
  });
}

export default app;
