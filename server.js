const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
    // Basic CORS & headers
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Parse URL path
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let reqPath = decodeURIComponent(parsedUrl.pathname);

    // Default to index.html for root
    if (reqPath === '/' || reqPath === '') {
        reqPath = '/index.html';
    }

    // Normalize and prevent path traversal
    const safePath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
    let filePath = path.join(PUBLIC_DIR, safePath);

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            // Fallback: if requesting static/css/style.css, redirect to style.css
            if (reqPath.endsWith('style.css')) {
                filePath = path.join(PUBLIC_DIR, 'style.css');
            } else if (reqPath.endsWith('app.js')) {
                filePath = path.join(PUBLIC_DIR, 'app.js');
            } else {
                // If route not found, serve index.html (SPA fallback)
                filePath = path.join(PUBLIC_DIR, 'index.html');
            }
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        fs.readFile(filePath, (readErr, content) => {
            if (readErr) {
                res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('500 - Internal Server Error');
                return;
            }

            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content);
        });
    });
});

server.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`🚀 Smart Study Planner (JavaScript Edition)`);
    console.log(`📡 Local server running at: http://localhost:${PORT}`);
    console.log(`==================================================\n`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        const nextPort = Number(PORT) + 1;
        console.warn(`Port ${PORT} is in use, trying ${nextPort}...`);
        server.listen(nextPort);
    } else {
        console.error('Server error:', err);
    }
});
