// Minimal static server: node server.js  →  http://localhost:8080
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/rawr') { res.writeHead(301, { Location: '/rawr/' }); return res.end(); }
  const p = path.join(__dirname, url.endsWith('/') ? url + 'index.html' : url);
  if (!p.startsWith(__dirname)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).on('error', (e) => { if (e.code === 'EADDRINUSE') process.exit(0); throw e; })
  .listen(8080, 'localhost', () => console.log('http://localhost:8080'));
