// Общая точка запуска FORME для Windows и macOS. Вызывается обёртками:
//   Windows: «ТОЧКА ВХОДА - открыть FORME.vbs»
//   macOS:   «ТОЧКА ВХОДА - открыть FORME.command»
// Делает: проверку Node.js, установку зависимостей и сборку при первом запуске,
// запуск сервера в фоне, открытие браузера. Журнал: scripts/vhod-log.txt.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const log = join(root, 'scripts', 'vhod-log.txt');
const serverLog = join(root, 'scripts', 'server-log.txt');
const port = Number(process.env.FORME_PORT ?? 5173);
const isWindows = process.platform === 'win32';
// Windows: npm — это .cmd, без shell он не запускается. Берём npm-cli.js из папки Node.js.
const npmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
function npmRun(args) {
  return isWindows ? run(process.execPath, [npmCli, ...args]) : run('npm', args);
}

function note(line) {
  appendFileSync(log, `${new Date().toLocaleString('ru-RU')}  ${line}\n`);
}

function fail(message) {
  note(`ошибка: ${message}`);
  console.error(`\n${message}\nПодробности: scripts/vhod-log.txt\n`);
  process.exit(1);
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', shell: false, windowsHide: true });
  appendFileSync(log, (result.stdout ?? '') + (result.stderr ?? ''));
  return result.status === 0;
}

function portIsBusy() {
  return new Promise((resolve) => {
    import('node:net').then(({ createConnection }) => {
      const socket = createConnection({ port, host: '127.0.0.1' });
      socket.once('connect', () => { socket.destroy(); resolve(true); });
      socket.once('error', () => resolve(false));
    });
  });
}

async function main() {
  writeFileSync(log, '', { flag: 'a' });
  note('запуск');

  // 1. Node.js
  const nodeOk = spawnSync(isWindows ? 'where.exe' : 'which', ['node'], { encoding: 'utf8', shell: false, windowsHide: true }).status === 0;
  if (!nodeOk) {
    fail('Не найдена программа Node.js. Установите LTS-версию с сайта nodejs.org и запустите снова.');
  }

  // 2. Зависимости и сборка (только при первом запуске)
  if (!existsSync(join(root, 'node_modules'))) {
    note('установка зависимостей');
    console.log('Шаг 1 из 2: скачиваем нужные файлы. Это займёт около минуты...');
    if (!npmRun(['install'])) fail('Не удалось подготовить сайт (npm install). Проверьте интернет.');
  }
  if (!existsSync(join(root, 'dist', 'index.html'))) {
    note('сборка сайта');
    console.log('Шаг 2 из 2: готовим сайт...');
    if (!npmRun(['run', 'build'])) fail('Сборка сайта не удалась. Смотрите журнал.');
  }

  // 3. Сервер в фоне. Если порт занят — сайт уже запущен.
  if (!(await portIsBusy())) {
    note(`старт сервера, порт ${port}`);
    // stdio: 'ignore' — иначе при завершении родителя дочерний сервер получает закрытие канала и падает.
    const child = spawn(process.execPath, [join(root, 'scripts', 'serve.mjs')], {
      cwd: root,
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: { ...process.env, FORME_PORT: String(port) },
    });
    child.unref();
    await new Promise((r) => setTimeout(r, 1200));
  }

  // 4. Адреса для телефона — в журнал сервера.
  const lan = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  for (const address of lan) appendFileSync(serverLog, `Телефон / планшет (та же Wi-Fi): http://${address}:${port}\n`);

  // 5. Открываем браузер.
  const url = `http://localhost:${port}/`;
  note(`открываем ${url}`);
  spawnSync(isWindows ? 'explorer.exe' : 'open', [url], { shell: false, windowsHide: true });
  console.log(`Сайт открыт: ${url}`);
}

main();

