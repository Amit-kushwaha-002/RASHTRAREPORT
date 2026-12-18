import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function assert(cond, msg) {
  if (!cond) {
    console.error(`[Preflight FAIL] ${msg}`);
    process.exit(1);
  }
}

async function run() {
  // 1. Validate vercel.json & client/vercel.json
  const rootVercelPath = path.join(rootDir, 'vercel.json');
  const clientVercelPath = path.join(rootDir, 'client/vercel.json');
  assert(fs.existsSync(rootVercelPath), 'Missing root vercel.json');
  assert(fs.existsSync(clientVercelPath), 'Missing client/vercel.json');

  const rootVercel = JSON.parse(fs.readFileSync(rootVercelPath, 'utf8'));
  assert(rootVercel.outputDirectory === 'client/dist', 'vercel.json outputDirectory must be client/dist');
  assert(Array.isArray(rootVercel.rewrites) && rootVercel.rewrites.length >= 2, 'vercel.json rewrites missing');

  JSON.parse(fs.readFileSync(clientVercelPath, 'utf8'));

  // 2. Validate Vercel serverless entrypoint imports cleanly
  const apiEntryUrl = pathToFileURL(path.join(rootDir, 'api/index.js')).href;
  const mod = await import(apiEntryUrl);
  assert(typeof mod.default === 'function', 'api/index.js must export an Express app function');

  // 3. Validate production build output exists
  const distIndex = path.join(rootDir, 'client/dist/index.html');
  assert(fs.existsSync(distIndex), 'Missing client/dist/index.html — run "npm run build" first');

  // 4. Verify .env files exist locally as examples without breaking .gitignore
  assert(fs.existsSync(path.join(rootDir, 'server/.env.example')), 'Missing server/.env.example');
  assert(fs.existsSync(path.join(rootDir, 'client/.env.example')), 'Missing client/.env.example');

  console.log('[Preflight OK] Vercel config, serverless API entry, and client/dist build verified.');
}

run().catch((err) => {
  console.error('[Preflight FAIL]', err);
  process.exit(1);
});
