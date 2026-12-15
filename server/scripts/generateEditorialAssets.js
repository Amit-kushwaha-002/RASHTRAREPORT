import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../../client/public/editorial');

const THEMES = [
  { name: 'lead-india', bg: '#141416', accent: '#C42026', secondary: '#D4B578', label: 'INDIA DISPATCH' },
  { name: 'india', bg: '#1B1D21', accent: '#C42026', secondary: '#E5E4DF', label: 'NATIONAL REPORT' },
  { name: 'world', bg: '#101820', accent: '#D4B578', secondary: '#C42026', label: 'GLOBAL AFFAIRS' },
  { name: 'politics', bg: '#1F1416', accent: '#C42026', secondary: '#F7F7F5', label: 'POLICY & PARLIAMENT' },
  { name: 'madhya-pradesh', bg: '#1A1714', accent: '#D4B578', secondary: '#C42026', label: 'MADHYA PRADESH' },
  { name: 'business', bg: '#11161B', accent: '#D4B578', secondary: '#9CA3AF', label: 'MARKETS & ECONOMY' },
  { name: 'technology', bg: '#0F141A', accent: '#C42026', secondary: '#94A3B8', label: 'TECH & INFRASTRUCTURE' },
  { name: 'sports', bg: '#171717', accent: '#C42026', secondary: '#D4B578', label: 'ATHLETICS' },
  { name: 'entertainment', bg: '#1D151B', accent: '#D4B578', secondary: '#E2D4C0', label: 'CULTURE & CINEMA' },
  { name: 'science', bg: '#0E1719', accent: '#D4B578', secondary: '#CBD5E1', label: 'SCIENCE & SPACE' },
  { name: 'health', bg: '#121917', accent: '#C42026', secondary: '#D4B578', label: 'PUBLIC HEALTH' },
  { name: 'opinion', bg: '#1C1B18', accent: '#D4B578', secondary: '#C42026', label: 'EDITORIAL DESK' },
];

export function generateEditorialAssets() {
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  THEMES.forEach((t, idx) => {
    const shift = (idx * 37) % 180;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750" width="1200" height="750">
  <defs>
    <linearGradient id="g-${t.name}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="#0A0A0B"/>
    </linearGradient>
    <pattern id="grid-${t.name}" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="750" fill="url(#g-${t.name})"/>
  <rect width="1200" height="750" fill="url(#grid-${t.name})"/>
  <circle cx="${820 + (shift % 120)}" cy="${260 + (shift % 80)}" r="260" fill="${t.accent}" fill-opacity="0.16"/>
  <circle cx="${820 + (shift % 120)}" cy="${260 + (shift % 80)}" r="185" fill="none" stroke="${t.secondary}" stroke-opacity="0.35" stroke-width="1.5"/>
  <circle cx="${820 + (shift % 120)}" cy="${260 + (shift % 80)}" r="110" fill="none" stroke="${t.accent}" stroke-opacity="0.6" stroke-width="2"/>
  <path d="M 90 ${540 - (shift % 90)} Q 380 ${350 + (shift % 70)} 680 ${470 - (shift % 60)} T 1120 ${290 + (shift % 80)}" fill="none" stroke="${t.secondary}" stroke-width="2.5" stroke-opacity="0.5"/>
  <path d="M 90 ${580 - (shift % 70)} Q 420 ${410 + (shift % 60)} 740 ${510 - (shift % 50)} T 1120 ${350 + (shift % 60)}" fill="none" stroke="${t.accent}" stroke-width="2" stroke-opacity="0.7"/>
  <rect x="72" y="72" width="12" height="68" fill="${t.accent}"/>
  <text x="104" y="102" fill="#F7F7F5" font-family="Georgia, serif" font-size="22" letter-spacing="5" font-weight="600">RASHTRAREPORT</text>
  <text x="104" y="132" fill="${t.secondary}" font-family="system-ui, sans-serif" font-size="14" letter-spacing="4">${t.label}</text>
  <line x1="72" y1="650" x2="1128" y2="650" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
  <text x="72" y="688" fill="rgba(247,247,245,0.55)" font-family="system-ui, sans-serif" font-size="13" letter-spacing="2">ORIGINAL EDITORIAL ILLUSTRATION • DEMONSTRATION ARCHIVE</text>
</svg>`;
    fs.writeFileSync(path.join(outDir, `${t.name}.svg`), svg, 'utf8');
  });

  // Also create a vertical 9:16 short backdrop set for Rashtra Shorts
  THEMES.forEach((t, idx) => {
    const shift = (idx * 43) % 140;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 1280" width="720" height="1280">
  <defs>
    <linearGradient id="gs-${t.name}" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="#070708"/>
    </linearGradient>
    <pattern id="grids-${t.name}" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="720" height="1280" fill="url(#gs-${t.name})"/>
  <rect width="720" height="1280" fill="url(#grids-${t.name})"/>
  <circle cx="${460 - shift}" cy="${380 + shift}" r="240" fill="${t.accent}" fill-opacity="0.18"/>
  <circle cx="${460 - shift}" cy="${380 + shift}" r="160" fill="none" stroke="${t.secondary}" stroke-opacity="0.4" stroke-width="1.5"/>
  <path d="M 40 ${720 - shift} C 240 ${540 + shift}, 460 ${800 - shift}, 680 ${520 + shift}" fill="none" stroke="${t.accent}" stroke-width="2.5" stroke-opacity="0.65"/>
  <path d="M 40 ${770 - shift} C 260 ${600 + shift}, 480 ${840 - shift}, 680 ${590 + shift}" fill="none" stroke="${t.secondary}" stroke-width="1.5" stroke-opacity="0.4"/>
  <text x="48" y="96" fill="rgba(247,247,245,0.45)" font-family="system-ui, sans-serif" font-size="13" letter-spacing="4">${t.label}</text>
</svg>`;
    fs.writeFileSync(path.join(outDir, `short-${t.name}.svg`), svg, 'utf8');
  });

  console.log(`[Assets] Generated ${THEMES.length * 2} editorial SVG assets in ${outDir}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateEditorialAssets();
}
