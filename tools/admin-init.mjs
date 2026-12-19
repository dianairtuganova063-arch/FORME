// Создаёт стартовый пароль администратора и код восстановления.
// Запуск: npm run admin:init. Пароль пишется открытым текстом только в .secrets/admin.json
// (папка не попадает в git). В сборку идут только соль и хеш.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ITERATIONS = 20000;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const secretPath = join(root, '.secrets', 'admin.json');
const generatedPath = join(root, 'src', 'features', 'auth', 'adminCredentials.generated.ts');

if (existsSync(secretPath) && !process.argv.includes('--force')) {
  console.error('Файл .secrets/admin.json уже есть. Чтобы пересоздать пароль: npm run admin:init -- --force');
  process.exit(1);
}

// Тот же алгоритм, что в src/features/auth/adminCredential.ts: ITERATIONS раундов SHA-256 с солью.
function deriveHash(secret, salt, iterations) {
  const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
  let hash = sha(salt + ':' + secret);
  for (let i = 1; i < iterations; i += 1) hash = sha(salt + ':' + hash);
  return hash;
}

const password = randomBytes(9).toString('base64url');
const recoveryCode = randomBytes(10).toString('hex').match(/.{1,5}/g).join('-');
const salt = randomBytes(16).toString('hex');
const hash = deriveHash(password, salt, ITERATIONS);
const recoveryHash = deriveHash(recoveryCode, salt, ITERATIONS);

mkdirSync(dirname(secretPath), { recursive: true });
const secrets = {
  password,
  recoveryCode,
  createdAt: new Date().toISOString(),
  note: 'Не публикуйте этот файл. Он нужен для входа и не попадает в git.',
};
writeFileSync(secretPath, JSON.stringify(secrets, null, 2) + '\n', 'utf8');

const generated = [
  '// Создано командой npm run admin:init. Не редактируйте вручную.',
  '// В файле только соль и хеш; сам пароль здесь не хранится.',
  'export const ADMIN_CREDENTIAL = {',
  "  algo: 'sha256' as const,",
  "  salt: '" + salt + "',",
  '  iterations: ' + ITERATIONS + ',',
  "  hash: '" + hash + "',",
  "  recoveryHash: '" + recoveryHash + "',",
  '};',
  '',
].join('\n');
writeFileSync(generatedPath, generated, 'utf8');

console.log('');
console.log('Стартовый пароль администратора записан в .secrets/admin.json');
console.log('Код восстановления записан в .secrets/admin.json');
console.log('Сохраните их и не передавайте в чат. При первом входе система попросит сменить пароль.');
console.log('');
