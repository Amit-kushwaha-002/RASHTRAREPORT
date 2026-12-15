import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startPublishScheduler } from './jobs/publishScheduler.js';

async function bootstrap() {
  try {
    await connectDB();
    console.log('[DB] Connected to MongoDB');

    const app = createApp();
    startPublishScheduler(30000);

    app.listen(env.port, () => {
      console.log(`[API] RASHTRAREPORT server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[Startup] Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();
