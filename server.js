'use strict';
// docs フォルダーだけを同じWi-Fi内に配信する、試遊用の小さなサーバー
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8000;
const ROOT = path.join(__dirname, 'docs');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

http.createServer((req, res) => {
  let file;
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    file = path.join(ROOT, decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
  } catch {
    res.writeHead(400).end();
    return;
  }
  const type = TYPES[path.extname(file)];
  if (!file.startsWith(ROOT + path.sep) || !type) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': type.startsWith('text/') ? `${type}; charset=utf-8` : type, 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, () => {
  console.log('iPadのSafariで、次のアドレスを開いてください（同じWi-Fiにつなぐ）:');
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    if (name.startsWith('vEthernet')) continue;
    for (const a of addrs) {
      if (a.family === 'IPv4' && !a.internal) console.log(`  http://${a.address}:${PORT}`);
    }
  }
  console.log('終わるときは Ctrl + C');
});
