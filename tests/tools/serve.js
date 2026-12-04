// Serve the publish folder (app/) locally with the SAME headers Netlify would apply from app/_headers.
// Usage: node tests/tools/serve.js [port=4317]     then open http://127.0.0.1:<port>/
// Dependency-free. Library use: const { serve } = require('./serve'); const s = await serve({ port: 0 });
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http');
const { parseHeaders, headersFor } = require('./headers-parser');

const ROOT = path.resolve(__dirname, '../../app');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};

function serve({ port = 4317, root = ROOT } = {}) {
  const rules = parseHeaders(fs.readFileSync(path.join(root, '_headers'), 'utf8'));
  const server = http.createServer((req, res) => {
    let urlPath;
    try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    let file = path.join(root, urlPath);
    if (!path.resolve(file).startsWith(root + path.sep) && path.resolve(file) !== root) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    // Netlify never serves _headers itself.
    if (path.basename(file) === '_headers' || !fs.existsSync(file)) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    const out = { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'public, max-age=0, must-revalidate' };            // Netlify's default
    for (const [k, v] of Object.entries(headersFor(rules, urlPath))) out[k.toLowerCase()] = v;
    const body = fs.readFileSync(file);
    out['content-length'] = body.length;
    res.writeHead(200, out); res.end(req.method === 'HEAD' ? undefined : body);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    const p = server.address().port;
    resolve({ url: `http://127.0.0.1:${p}`, close: () => new Promise((r) => server.close(r)) });
  }));
}
module.exports = { serve, ROOT };

if (require.main === module) {
  serve({ port: Number(process.argv[2] || 4317) }).then((s) => console.log(`Serving app/ with app/_headers at ${s.url}/`));
}
