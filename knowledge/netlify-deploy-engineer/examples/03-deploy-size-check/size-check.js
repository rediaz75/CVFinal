// Lists every file in a publish directory with raw / gzip / brotli sizes and flags files over Netlify's 10 MB risk line.
// Usage: node size-check.js <publish-dir> [--limit-mb 10]
'use strict';
const fs = require('fs'); const path = require('path'); const zlib = require('zlib');
const root = path.resolve(process.argv[2] || '.');
const li = process.argv.indexOf('--limit-mb'); const LIMIT = (li > 0 ? Number(process.argv[li + 1]) : 10) * 1e6; // "10 MB" = 10,000,000 bytes
const SKIP = new Set(['node_modules', '.git']);
const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (SKIP.has(e.name)) continue;
  const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })(root);
const mb = (n) => (n / 1e6).toFixed(2) + ' MB';
const rows = files.map((f) => { const buf = fs.readFileSync(f); const big = buf.length > 200e3;
  return { file: path.relative(root, f), raw: buf.length,
    gzip: big ? zlib.gzipSync(buf, { level: 9 }).length : null,
    brotli: big ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).length : null };
}).sort((a, b) => b.raw - a.raw);
const over = rows.filter((r) => r.raw > LIMIT);
console.table(rows.slice(0, 10).map((r) => ({ file: r.file, raw: mb(r.raw), gzip: r.gzip ? mb(r.gzip) : '-', brotli: r.brotli ? mb(r.brotli) : '-', risk: r.raw > LIMIT ? '> 10 MB' : '' })));
console.log(`${rows.length} files, ${mb(rows.reduce((s, r) => s + r.raw, 0))} total`);
if (over.length) { console.log(`WARN  ${over.length} file(s) over ${mb(LIMIT)}: Netlify support says these "may fail to upload". Test-deploy early or use a trimmed build.`); process.exitCode = 2; }
else console.log('PASS  no file over the 10 MB line');
