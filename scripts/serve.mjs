// Статический сервер для production-сборки FORME. Без зависимостей: только встроенные модули Node.js.
// Запускается из scripts/start.mjs. Раздаёт dist/ на всех сетевых интерфейсах,
// чтобы сайт открывался с телефона и планшета в той же Wi-Fi сети.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { appendFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(join(here, '..', 'dist'));
const serverLog = join(here, 'server-log.txt');
const port = Number(process.env.FORME_PORT ?? 5173);
const host = '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

/** Путь внутри dist/. Защита от выхода за пределы папки (path traversal). */
function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent((urlPath ?? '/').split('?')[0]);
  } catch {
    return null;
  }
  // Любой сегмент «..» или обратный слэш в запросе — отказ, до нормализации.
  if (decoded.split(/[/\\]/).includes('..') || decoded.includes('\0')) return null;
  const relative = normalize(decoded).replace(/^([/\\])+/, '');
  const full = resolve(join(root, relative || 'index.html'));
  return full === root || full.startsWith(root + sep) ? full : null;
}

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const target = safePath(req.url);
  if (!target) {
    res.writeHead(400).end('Bad request');
    return;
  }
  // Неизвестные пути отдаём index.html (SPA). Для HashRouter это обычно не нужно, но безопасно.
  const file = (await isFile(target)) ? target : join(root, 'index.html');
  try {
    const body = await readFile(file);
    const isAsset = file.includes(`${sep}assets${sep}`);
    res.writeHead(200, {
      'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
      'Content-Length': body.length,
      // Файлы сборки имеют хеш в имени — их можно кешировать вечно. Остальное — всегда проверять.
      'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500).end('Server error');
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Порт ${port} уже занят. Закройте другое окно FORME или задайте FORME_PORT.`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

server.listen(port, host, () => {
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
  const lines = [`FORME запущен: http://localhost:${port}`, ...lan.map((a) => `Телефон / планшет (та же Wi-Fi): http://${a}:${port}`)];
  console.log(lines.join('\n'));
  // Дублируем в файл: сервер запускается без окна, адрес для телефона нужно где-то прочитать.
  appendFileSync(serverLog, `${new Date().toLocaleString('ru-RU')}  ${lines.join(' | ')}\n`);
});
