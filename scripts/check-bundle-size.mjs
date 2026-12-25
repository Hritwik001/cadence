import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');
const assetsDir = path.join(distDir, 'assets');

const MAX_INITIAL_GZIP_KB = 150;
const MAX_INITIAL_GZIP_BYTES = MAX_INITIAL_GZIP_KB * 1024;

if (!fs.existsSync(indexHtmlPath) || !fs.existsSync(assetsDir)) {
  console.error(
    '[bundle-guard] Error: dist/index.html or dist/assets/ not found. Run `npm run build` first.',
  );
  process.exit(1);
}

const html = fs.readFileSync(indexHtmlPath, 'utf8');

// Extract initial synchronous JS entry chunks referenced via <script type="module" src="...">
// and any <link rel="modulepreload" href="..."> tags in dist/index.html.
const initialAssetNames = new Set();
const scriptRegex = /<script\b[^>]*\bsrc=["']\/?assets\/([^"']+\.js)["'][^>]*>/gi;
const preloadRegex =
  /<link\b[^>]*\brel=["']modulepreload["'][^>]*\bhref=["']\/?assets\/([^"']+\.js)["'][^>]*>/gi;

for (const match of html.matchAll(scriptRegex)) {
  if (match[1]) initialAssetNames.add(match[1]);
}
for (const match of html.matchAll(preloadRegex)) {
  if (match[1]) initialAssetNames.add(match[1]);
}

const allJsFiles = fs
  .readdirSync(assetsDir)
  .filter((file) => file.endsWith('.js'))
  .sort();

if (initialAssetNames.size === 0) {
  console.error(
    '[bundle-guard] Error: Could not detect initial entry JS chunk in dist/index.html.',
  );
  process.exit(1);
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

let initialRawTotal = 0;
let initialGzipTotal = 0;

console.log('\n====================================================================');
console.log('  CADENCE INITIAL JS BUNDLE BUDGET REPORT (< 150.00 KB GZIPPED)');
console.log('====================================================================');

for (const file of allJsFiles) {
  const fullPath = path.join(assetsDir, file);
  const rawBuffer = fs.readFileSync(fullPath);
  const gzipBuffer = zlib.gzipSync(rawBuffer, { level: 9 });
  const isInitial = initialAssetNames.has(file);

  if (isInitial) {
    initialRawTotal += rawBuffer.byteLength;
    initialGzipTotal += gzipBuffer.byteLength;
  }

  const tag = isInitial ? '[INITIAL]' : file.includes('worker') ? '[WORKER] ' : '[ASYNC]  ';
  console.log(
    `  ${tag} ${file.padEnd(36)} raw: ${formatKb(rawBuffer.byteLength).padStart(9)} | gzip: ${formatKb(gzipBuffer.byteLength).padStart(9)}`,
  );
}

console.log('--------------------------------------------------------------------');
console.log(
  `  Initial JS Total: raw ${formatKb(initialRawTotal)} | gzip ${formatKb(initialGzipTotal)} / ${MAX_INITIAL_GZIP_KB.toFixed(2)} KB budget`,
);
console.log('====================================================================\n');

if (initialGzipTotal > MAX_INITIAL_GZIP_BYTES) {
  console.error(
    `[bundle-guard] FAILED: Initial gzipped JS (${formatKb(initialGzipTotal)}) exceeds ${MAX_INITIAL_GZIP_KB} KB budget!`,
  );
  process.exit(1);
}

console.log(
  `[bundle-guard] PASSED: Initial gzipped JS is ${formatKb(MAX_INITIAL_GZIP_BYTES - initialGzipTotal)} under the ${MAX_INITIAL_GZIP_KB} KB budget.`,
);
