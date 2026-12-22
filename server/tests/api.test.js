import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Article } from '../src/models/Article.js';
import { Bookmark } from '../src/models/Bookmark.js';
import { Category } from '../src/models/Category.js';
import { Like } from '../src/models/Like.js';
import { NewsletterSubscriber } from '../src/models/NewsletterSubscriber.js';
import { User } from '../src/models/User.js';
import { runScheduledPublications } from '../src/jobs/publishScheduler.js';
import { ensureNewsroomBootstrap } from '../src/services/bootstrapService.js';

const TEST_URI = 'mongodb://127.0.0.1:27017/rashtrareport_test';

let app;
let categoryId;
let adminAgent;
let adminCsrf;
let readerAgent;
let readerCsrf;

function extractCsrfFromCookies(setCookieHeader = []) {
  const csrfCookie = setCookieHeader.find((c) => c.startsWith('rr_csrf='));
  if (!csrfCookie) return '';
  return csrfCookie.split(';')[0].split('=')[1];
}

describe('RASHTRAREPORT API Integration Suite', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB(TEST_URI);

    await Promise.all([
      Article.deleteMany({}),
      Category.deleteMany({}),
      User.deleteMany({}),
      Bookmark.deleteMany({}),
      Like.deleteMany({}),
      NewsletterSubscriber.deleteMany({}),
    ]);

    const cat = await Category.create({
      name: 'India',
      nameHi: 'भारत',
      slug: 'india',
      displayOrder: 1,
    });
    categoryId = String(cat._id);

    const adminHash = await bcrypt.hash('AdminPass!23', 10);
    await User.create({
      name: 'Test Admin',
      email: 'testadmin@rashtrareport.local',
      passwordHash: adminHash,
      role: 'admin',
    });

    app = createApp();
    adminAgent = request.agent(app);
    readerAgent = request.agent(app);

    const adminLogin = await adminAgent
      .post('/api/auth/login')
      .send({ email: 'testadmin@rashtrareport.local', password: 'AdminPass!23' });
    expect(adminLogin.status).toBe(200);
    adminCsrf = adminLogin.body.csrfToken || extractCsrfFromCookies(adminLogin.headers['set-cookie']);

    const readerReg = await readerAgent.post('/api/auth/register').send({
      name: 'Test Reader',
      email: 'testreader@rashtrareport.local',
      password: 'ReaderPass!23',
    });
    expect(readerReg.status).toBe(201);
    readerCsrf = readerReg.body.csrfToken || extractCsrfFromCookies(readerReg.headers['set-cookie']);
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('returns healthy status from /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
  });

  it('rejects authenticated mutations without CSRF token', async () => {
    const res = await adminAgent.post('/api/articles').send({
      title: 'Missing CSRF Test',
      summary: 'Summary long enough for validation check.',
      content: '<p>Body content long enough for validation check.</p>',
      category: categoryId,
    });
    expect(res.status).toBe(403);
  });

  it('blocks reader from admin routes and article creation', async () => {
    const statsRes = await readerAgent.get('/api/admin/stats');
    expect(statsRes.status).toBe(403);

    const createRes = await readerAgent
      .post('/api/articles')
      .set('x-csrf-token', readerCsrf)
      .send({
        title: 'Unauthorized Article',
        summary: 'Readers cannot create articles directly.',
        content: '<p>Forbidden editorial body content.</p>',
        category: categoryId,
      });
    expect(createRes.status).toBe(403);
  });

  it('sanitizes XSS, hides drafts from public, and publishes via scheduler', async () => {
    const draftRes = await adminAgent
      .post('/api/articles')
      .set('x-csrf-token', adminCsrf)
      .send({
        title: 'Bhopal Water Grid Upgrade',
        summary: 'Demonstration test story covering municipal water telemetry.',
        content: '<p>Clean water telemetry.</p><script>alert("xss")</script>',
        category: categoryId,
        status: 'draft',
        isShort: true,
        location: { country: 'India', state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.2599, lng: 77.4126 },
      });

    expect(draftRes.status).toBe(201);
    const created = draftRes.body.article;
    expect(created.content).not.toContain('<script>');

    // Public cannot see draft
    const publicRes = await request(app).get(`/api/articles/${created.slug}`);
    expect(publicRes.status).toBe(404);

    // Schedule in the past and run scheduler
    const pastIso = new Date(Date.now() - 60000).toISOString();
    const schedRes = await adminAgent
      .patch(`/api/articles/${created._id}`)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'scheduled', scheduledAt: pastIso });
    expect(schedRes.status).toBe(200);

    const publishedCount = await runScheduledPublications();
    expect(publishedCount).toBe(1);

    // Now public can read it
    const liveRes = await request(app).get(`/api/articles/${created.slug}`);
    expect(liveRes.status).toBe(200);
    expect(liveRes.body.article.views).toBe(1);

    // Map endpoint includes it
    const mapRes = await request(app).get('/api/news/map?state=Madhya%20Pradesh');
    expect(mapRes.status).toBe(200);
    expect(mapRes.body.items.length).toBeGreaterThanOrEqual(1);

    // Prevent duplicate bookmarks and likes
    const b1 = await readerAgent.post(`/api/bookmarks/${created._id}`).set('x-csrf-token', readerCsrf);
    const b2 = await readerAgent.post(`/api/bookmarks/${created._id}`).set('x-csrf-token', readerCsrf);
    expect(b1.status).toBe(201);
    expect(b2.status).toBe(201);

    const bookmarksList = await readerAgent.get('/api/bookmarks');
    expect(bookmarksList.body.items.length).toBe(1);

    const l1 = await readerAgent.post(`/api/likes/${created._id}`).set('x-csrf-token', readerCsrf);
    const l2 = await readerAgent.post(`/api/likes/${created._id}`).set('x-csrf-token', readerCsrf);
    expect(l1.body.likesCount).toBe(1);
    expect(l2.body.likesCount).toBe(1);

    // Search & Grounded AI
    const searchRes = await request(app).get('/api/search?q=Bhopal');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.items.length).toBeGreaterThanOrEqual(1);

    const aiRes = await request(app).post('/api/ai/ask').send({
      question: 'Explain the Bhopal water grid upgrade',
      language: 'en',
    });
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.sources.length).toBeGreaterThanOrEqual(1);

    // Newsletter subscription
    const newsRes = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'subscriber@rashtrareport.local' });
    expect(newsRes.status).toBe(201);

    // Delete article as admin
    const delRes = await adminAgent
      .delete(`/api/articles/${created._id}`)
      .set('x-csrf-token', adminCsrf);
    expect(delRes.status).toBe(200);
  });

  it('enforces RBAC on /api/admin/ingest and serves /sitemap.xml', async () => {
    const readerIngest = await readerAgent
      .post('/api/admin/ingest')
      .set('x-csrf-token', readerCsrf)
      .send({ limit: 2 });
    expect(readerIngest.status).toBe(403);

    const sitemapRes = await request(app).get('/sitemap.xml');
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.text).toContain('<urlset');
  });

  it('allows authenticated password change and rejects wrong current password', async () => {
    const wrongRes = await readerAgent
      .post('/api/auth/change-password')
      .set('x-csrf-token', readerCsrf)
      .send({ currentPassword: 'WrongPassword!', newPassword: 'NewPassword!23' });
    expect(wrongRes.status).toBe(400);

    const okRes = await readerAgent
      .post('/api/auth/change-password')
      .set('x-csrf-token', readerCsrf)
      .send({ currentPassword: 'ReaderPass!23', newPassword: 'NewPassword!23' });
    expect(okRes.status).toBe(200);
  });

  it('serves slim home-bundle and handles /api/cron/sync-live safely', async () => {
    const bundleRes = await request(app).get('/api/articles/home-bundle?language=en');
    expect(bundleRes.status).toBe(200);
    expect(Array.isArray(bundleRes.body.featured)).toBe(true);
    expect(Array.isArray(bundleRes.body.latest)).toBe(true);
    expect(Array.isArray(bundleRes.body.trending)).toBe(true);
    expect(Array.isArray(bundleRes.body.shorts)).toBe(true);

    const cronRes = await request(app).get('/api/cron/sync-live');
    expect(cronRes.status).toBe(200);
    expect(cronRes.body.success).toBe(true);
  });

  it('reports dbState and errorType cleanly on GET /api/health', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.success).toBe(true);
    expect(healthRes.body.dbState).toBe('connected');
    expect(healthRes.body.errorType).toBeNull();
  });

  it('bootstraps editorial defaults idempotently and handles POST /api/articles/refresh-live', async () => {
    const boot = await ensureNewsroomBootstrap();
    expect(boot.wireAuthorId).toBeTruthy();

    const refreshRes = await request(app)
      .post('/api/articles/refresh-live')
      .send({ force: true });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.success).toBe(true);
  });
});
