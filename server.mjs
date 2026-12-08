import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BASE_PORT = Number(process.env.PORT) || 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const BLOCKED_FILES = new Set([
  'firestore.rules',
  'storage.rules',
  'firebase.json',
  '.firebaserc',
  '.htaccess',
  'server.mjs',
  'start-localhost.bat',
  'readme-fixes.md'
]);

const server = http.createServer((req, res) => {
  const host = req.headers.host || `localhost:${BASE_PORT}`;
  const urlObj = new URL(req.url || '/', `http://${host}`);
  let pathname = decodeURIComponent(urlObj.pathname);

  if (pathname === '/') pathname = '/index.html';
  else if (pathname === '/admin' || pathname === '/admin/') pathname = '/admin/index.html';
  else if (pathname.startsWith('/blog/') && !path.extname(pathname)) pathname = '/blog-details.html';

  const relName = pathname.replace(/^\/+/, '').toLowerCase();
  if (BLOCKED_FILES.has(relName) || path.basename(relName).startsWith('.')) {
    const notFound = path.join(ROOT, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(notFound).pipe(res);
  }

  const safePath = path.normalize(path.join(ROOT, pathname));
  if (!safePath.toLowerCase().startsWith(path.normalize(ROOT).toLowerCase())) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(safePath, (err, stat) => {
    let targetPath = safePath;
    if (!err && stat.isDirectory()) {
      targetPath = path.join(safePath, 'index.html');
    }
    fs.stat(targetPath, (err2, stat2) => {
      if (err2 || !stat2.isFile()) {
        const notFound = path.join(ROOT, '404.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return fs.createReadStream(notFound).pipe(res);
      }
      const ext = path.extname(targetPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(targetPath).pipe(res);
    });
  });
});

function startListening(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < BASE_PORT + 10) {
      startListening(port + 1);
    } else {
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Medicine Courier Pro localhost running at http://localhost:${port}`);
    console.log(`Admin Portal: http://localhost:${port}/admin/login.html`);
  });
}

startListening(BASE_PORT);
