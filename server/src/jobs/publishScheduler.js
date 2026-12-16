import { Article } from '../models/Article.js';
import { syncLiveNewsChannel } from '../services/newsIngestionService.js';

export async function runScheduledPublications() {
  const now = new Date();
  const due = await Article.find({
    status: 'scheduled',
    scheduledAt: { $lte: now },
  }).select('_id scheduledAt');

  if (due.length === 0) return 0;

  await Promise.all(
    due.map((doc) =>
      Article.updateOne(
        { _id: doc._id, status: 'scheduled' },
        {
          $set: {
            status: 'published',
            publishedAt: doc.scheduledAt || now,
          },
        }
      )
    )
  );

  return due.length;
}

export function startPublishScheduler(intervalMs = 30000) {
  const timer = setInterval(() => {
    runScheduledPublications().catch((err) => {
      console.error('[Scheduler] Error publishing scheduled articles:', err.message);
    });
  }, intervalMs);
  timer.unref();

  // Trigger initial live news sync shortly after startup & every 20 minutes
  const initialSync = setTimeout(() => {
    syncLiveNewsChannel().catch((err) => {
      console.warn('[LiveSync] Startup sync note:', err.message);
    });
  }, 3000);
  initialSync.unref();

  const liveSyncTimer = setInterval(() => {
    syncLiveNewsChannel().catch((err) => {
      console.warn('[LiveSync] Periodic sync note:', err.message);
    });
  }, 20 * 60 * 1000);
  liveSyncTimer.unref();

  return timer;
}
