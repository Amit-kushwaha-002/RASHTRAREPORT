import { connectDB, disconnectDB } from '../src/config/db.js';
import { Article } from '../src/models/Article.js';
import { inferLocation, syncLiveNewsChannel } from '../src/services/newsIngestionService.js';

async function run() {
  await connectDB();

  if (process.argv.includes('--normalize')) {
    await Article.updateMany({}, { $set: { views: 0 } });
    const all = await Article.find().select('_id title summary featuredImage language externalId location').lean();
    const hiIds = all
      .filter((a) => a.language === 'en' && /[\u0900-\u097F]/.test(a.title))
      .map((a) => a._id);
    if (hiIds.length > 0) {
      await Article.updateMany({ _id: { $in: hiIds } }, { $set: { language: 'hi' } });
    }
    for (const a of all) {
      const updates = {};
      if (a.title?.includes('&amp;') || a.title?.includes('&#')) {
        updates.title = a.title
          .replace(/&amp;/g, '&')
          .replace(/&#0?39;|&apos;|&#8217;|&#8216;/g, "'");
      }
      if (a.featuredImage?.includes('&amp;')) {
        updates.featuredImage = a.featuredImage.replace(/&amp;/g, '&');
      }
      if (a.externalId) {
        const inferred = inferLocation(`${a.title} ${a.summary || ''}`, '');
        if (inferred.city !== a.location?.city || inferred.country !== a.location?.country) {
          updates.location = inferred;
        }
      }
      if (Object.keys(updates).length > 0) {
        await Article.updateOne({ _id: a._id }, { $set: updates });
      }
    }
  }

  const result = await syncLiveNewsChannel({ force: true });
  const enTop = await Article.find({ language: 'en', status: 'published' })
    .select('title featuredImage publishedAt')
    .sort({ publishedAt: -1 })
    .limit(5)
    .lean();

  console.log('[SyncLiveNews]', JSON.stringify(result));
  console.log('[Top EN Live Stories]', enTop.map((a) => ({ title: a.title, img: a.featuredImage })));
  await disconnectDB();
}

run().catch((err) => {
  console.error('[SyncLiveNews] Failed:', err.message);
  process.exit(1);
});
