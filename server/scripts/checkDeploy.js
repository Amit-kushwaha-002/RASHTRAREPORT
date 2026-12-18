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
  // 1. Validate root, server, and client vercel.json files
  const rootVercelPath = path.join(rootDir, 'vercel.json');
  const serverVercelPath = path.join(rootDir, 'server/vercel.json');
  const clientVercelPath = path.join(rootDir, 'client/vercel.json');
  assert(fs.existsSync(rootVercelPath), 'Missing root vercel.json');
  assert(fs.existsSync(serverVercelPath), 'Missing server/vercel.json');
  assert(fs.existsSync(clientVercelPath), 'Missing client/vercel.json');

  const rootVercel = JSON.parse(fs.readFileSync(rootVercelPath, 'utf8'));
  assert(rootVercel.installCommand === 'npm install', 'root vercel.json installCommand must be "npm install"');
  assert(rootVercel.outputDirectory === 'client/dist', 'vercel.json outputDirectory must be client/dist');

  const serverVercel = JSON.parse(fs.readFileSync(serverVercelPath, 'utf8'));
  assert(serverVercel.installCommand === 'npm install', 'server/vercel.json installCommand must be "npm install"');
  assert(Array.isArray(serverVercel.builds) && serverVercel.builds[0]?.src === 'api/index.js', 'server/vercel.json builds must target api/index.js');

  JSON.parse(fs.readFileSync(clientVercelPath, 'utf8'));

  // 2. Validate both root and server Vercel serverless entrypoints
  const rootApiMod = await import(pathToFileURL(path.join(rootDir, 'api/index.js')).href);
  assert(typeof rootApiMod.default === 'function', 'api/index.js must export an Express app');

  const serverApiMod = await import(pathToFileURL(path.join(rootDir, 'server/api/index.js')).href);
  assert(typeof serverApiMod.default === 'function', 'server/api/index.js must export an Express app');

  // 3. Validate production build output exists
  const distIndex = path.join(rootDir, 'client/dist/index.html');
  assert(fs.existsSync(distIndex), 'Missing client/dist/index.html — run "npm run build" first');

  // 4. Verify .env.example files exist
  assert(fs.existsSync(path.join(rootDir, 'server/.env.example')), 'Missing server/.env.example');
  assert(fs.existsSync(path.join(rootDir, 'client/.env.example')), 'Missing client/.env.example');

  console.log('[Preflight OK] Root, server, and client Vercel configs and entrypoints verified.');
}

run().catch((err) => {
  console.error('[Preflight FAIL]', err);
  process.exit(1);
});
