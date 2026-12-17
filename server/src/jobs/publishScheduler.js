import { Article } from '../models/Article.js';
import { syncLiveNewsChannel, syncNextRotatingFeed } from '../services/newsIngestionService.js';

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

  // Initial sync shortly after startup (respects 10-min DB cooldown)
  const initialSync = setTimeout(() => {
    syncLiveNewsChannel().catch((err) => {
      console.warn('[LiveSync] Startup sync note:', err.message);
    });
  }, 3000);
  initialSync.unref();

  // Continuous 1-minute rotating feed poll for endless live news updates
  const perMinutePoll = setInterval(() => {
    syncNextRotatingFeed()
      .then((res) => {
        if (!res.skipped && res.importedCount > 0) {
          console.log(`[LiveWire] +${res.importedCount} new stories from feed "${res.feed}"`);
        }
      })
      .catch((err) => {
        console.warn('[LiveWire] Minute poll note:', err.message);
      });
  }, 60 * 1000);
  perMinutePoll.unref();

  return timer;
}
