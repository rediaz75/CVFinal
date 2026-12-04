// Tiny dependency-free static file server for the knowledge examples.
// Usage (library): const { start } = require('./static-server');
//   mounts: { '/vendor/': dir } maps a URL prefix to another directory.
//   const srv = await start({ root, port: 0, headers: (urlPath) => ({ 'Content-Security-Policy': '...' }), mime: { '.wasm': 'application/wasm' } });
//   srv.url -> 'http://127.0.0.1:<port>' ; await srv.close();
// Usage (CLI): node static-server.js <root> [port] [--mount /prefix/=dir ...]
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.y4m': 'video/x-yuv4mpeg',
};

function start({ root, port = 0, headers = () => ({}), mime = {}, mounts = {} } = {}) {
  // mounts: { '/vendor/': '/abs/dir' } serves URL prefixes from other folders (e.g. the cached opencv.js)
  const types = { ...MIME, ...mime };
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let base = root, rel = urlPath;
    for (const [prefix, dir] of Object.entries(mounts)) if (urlPath.startsWith(prefix)) { base = dir; rel = urlPath.slice(prefix.length - 1); }
    let file = path.join(base, rel);
    if (!path.resolve(file).startsWith(path.resolve(base))) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found'); return; }
      const ct = types[path.extname(file)] ?? 'application/octet-stream';
      // Header names are case-insensitive: lower-case everything so custom headers REPLACE the defaults.
      const out = { 'content-type': ct, 'cache-control': 'no-store' };
      for (const [k, v] of Object.entries(headers(urlPath))) out[k.toLowerCase()] = v;
      res.writeHead(200, out);
      res.end(body);
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    const { port: p } = server.address();
    resolve({ url: `http://127.0.0.1:${p}`, close: () => new Promise((r) => server.close(r)) });
  }));
}

module.exports = { start, MIME };

if (require.main === module) {
  const args = process.argv.slice(2); const mounts = {}; const pos = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--mount') { const [prefix, dir] = args[++i].split('='); mounts[prefix] = path.resolve(dir) + '/'; } else pos.push(args[i]);
  }
  const [root = '.', port = '4173'] = pos;
  start({ root: path.resolve(root), port: Number(port), mounts }).then((s) => console.log(`serving ${root} at ${s.url}`));
}
