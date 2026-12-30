import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { exec, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOST = '127.0.0.1';
const BASE_PORT = Number(process.env.PORT) || 4173;
const SHOULD_OPEN = process.argv.includes('--open');
const WIN_OCR_SCRIPT = path.join(__dirname, 'win-ocr.ps1');
const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.gz': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function openBrowser(url) {
  if (process.platform === 'win32') {
    exec(`start "" "${url}"`);
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}

function readRequestBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Image exceeds 16 MB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function runWindowsNativeOcr(imageBuffer) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32' || !fs.existsSync(WIN_OCR_SCRIPT)) {
      reject(new Error('Windows native OCR is unavailable on this platform.'));
      return;
    }

    const tmpFile = path.join(os.tmpdir(), `dlsu-ocr-${crypto.randomBytes(8).toString('hex')}.png`);
    fs.writeFile(tmpFile, imageBuffer, (writeErr) => {
      if (writeErr) {
        reject(writeErr);
        return;
      }

      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', WIN_OCR_SCRIPT, '-ImagePath', tmpFile],
        { maxBuffer: 8 * 1024 * 1024, timeout: 15000 },
        (err, stdout, stderr) => {
          fs.unlink(tmpFile, () => {});
          if (err) {
            reject(new Error(stderr?.trim() || err.message || 'Windows OCR failed.'));
            return;
          }
          try {
            const parsed = JSON.parse(stdout.trim());
            resolve(parsed);
          } catch (parseErr) {
            reject(new Error('Could not parse Windows OCR response.'));
          }
        }
      );
    });
  });
}

function createStaticServer() {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${HOST}`);
    let relPath = decodeURIComponent(reqUrl.pathname);

    // Localhost-only native Windows OCR endpoint (100% offline)
    if (relPath === '/api/ocr' && req.method === 'POST') {
      try {
        const body = await readRequestBody(req, MAX_UPLOAD_BYTES);
        if (!body || body.length < 16) {
          sendJson(res, 400, { error: 'Empty image payload.' });
          return;
        }
        const ocr = await runWindowsNativeOcr(body);
        sendJson(res, 200, ocr);
      } catch (err) {
        sendJson(res, 503, { error: err?.message || 'Native OCR unavailable.' });
      }
      return;
    }

    if (relPath === '/' || relPath === '') relPath = '/index.html';

    const resolved = path.resolve(__dirname, `.${relPath}`);
    if (!resolved.startsWith(__dirname)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    fs.stat(resolved, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }

      const ext = path.extname(resolved).toLowerCase();
      const baseName = path.basename(resolved).toLowerCase();
      const noCache = ext === '.html' || ext === '.webmanifest' || baseName === 'sw.js';
      const headers = {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': noCache ? 'no-store' : 'public, max-age=31536000',
      };
      res.writeHead(200, headers);
      fs.createReadStream(resolved).pipe(res);
    });
  });
}

function startListening(port) {
  const server = createStaticServer();
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < BASE_PORT + 20) {
      startListening(port + 1);
      return;
    }
    console.error(err);
    process.exit(1);
  });

  server.listen(port, HOST, () => {
    const url = `http://${HOST}:${port}/`;
    console.log(`Kwatro — DLSU Term GPA Calculator (100% offline + Windows Native OCR) running at ${url}`);
    console.log('Keep this window open while scanning screenshots, or press Ctrl+C to stop.');
    if (SHOULD_OPEN) {
      openBrowser(url);
    }
  });
}

startListening(BASE_PORT);
