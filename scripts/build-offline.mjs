// Офлайн-сборка: один HTML-файл с инлайн-скриптами и стилями.
// Открывается двойным щелчком в браузере без Node.js и без интернета.
// Запуск: node scripts/build-offline.mjs  → создаёт папку FORME-офлайн/
import { build } from 'vite';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'FORME-офлайн');
const tmp = join(root, 'dist-offline-tmp');

await build({
  root,
  base: './',
  logLevel: 'warn',
  build: {
    outDir: tmp,
    emptyOutDir: true,
    sourcemap: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});

let html = readFileSync(join(tmp, 'index.html'), 'utf8');
const assetsDir = join(tmp, 'assets');
const files = readdirSync(assetsDir);

// Инлайн JS: <script type="module" crossorigin src="./assets/x.js"></script>
html = html.replace(/<script[^>]*src="\.\/assets\/([^"]+\.js)"[^>]*><\/script>/g, (_, name) => {
  const code = readFileSync(join(assetsDir, name), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">${code}</script>`;
});
// Инлайн CSS: <link rel="stylesheet" crossorigin href="./assets/x.css">
html = html.replace(/<link[^>]*href="\.\/assets\/([^"]+\.css)"[^>]*>/g, (_, name) => {
  return `<style>${readFileSync(join(assetsDir, name), 'utf8')}</style>`;
});

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'FORME.html'), html, 'utf8');
// Картинки и логотип: браузер грузит их с диска без ограничений.
cpSync(join(tmp, 'assets'), join(out, 'assets'), { recursive: true, filter: (src) => !src.endsWith('.js') && !src.endsWith('.css') });
rmSync(tmp, { recursive: true, force: true });
console.log('Офлайн-версия: ' + out + ' (файлов в assets: ' + files.length + ')');
