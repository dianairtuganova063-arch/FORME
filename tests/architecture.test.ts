import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Границы слоёв (см. docs/ARCHITECTURE.md). Дублирует правила ESLint, но ловит также
 * динамические import() и реэкспорты, которые линтер может пропустить.
 */
const ROOT = join(__dirname, '..');

function files(dir: string): string[] {
  const out: string[] = [];
  if (!existsSync(join(ROOT, dir))) return [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const full = join(ROOT, dir, name);
    if (statSync(full).isDirectory()) out.push(...files(join(dir, name)));
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(join(dir, name));
  }
  return out;
}

/** Все путь-импорты файла: статические, динамические и реэкспорты. */
function importsOf(file: string): string[] {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const re = /(?:from\s+|import\s*\(\s*|export\s+\*\s+from\s+)['"]([^'"]+)['"]/g;
  return [...text.matchAll(re)].map((m) => m[1] ?? '');
}

const rel = (f: string) => f.split(sep).join('/');

const UI = /^src\/(app|pages|features|shared)\//;
const SERVER_INTERNAL = /^@\/server\/(services|db|security|seed)\//;
/** Другие слои. Модели внутри entities могут импортировать друг друга. */
const LAYER_IMPORT = /^@\/(app|pages|features|shared|server|config|data)\//;

describe('границы слоёв', () => {
  it('entities не импортирует React и другие слои', () => {
    const bad: string[] = [];
    for (const f of files('src/entities')) {
      for (const spec of importsOf(f)) {
        if (/^react|^react-dom|^react-router|^lucide-react/.test(spec)) bad.push(`${rel(f)} → ${spec}`);
        if (LAYER_IMPORT.test(spec)) bad.push(`${rel(f)} → ${spec}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('server не импортирует React и UI-слои', () => {
    const bad: string[] = [];
    for (const f of files('src/server')) {
      for (const spec of importsOf(f)) {
        if (/^react|^react-dom|^react-router|^lucide-react/.test(spec)) bad.push(`${rel(f)} → ${spec}`);
        if (/^@\/(app|pages|features|shared)\//.test(spec)) bad.push(`${rel(f)} → ${spec}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('UI не обращается к server напрямую, кроме server/api и типов', () => {
    const bad: string[] = [];
    for (const f of files('src').filter((x) => UI.test(rel(x)))) {
      for (const spec of importsOf(f)) {
        if (SERVER_INTERNAL.test(spec)) bad.push(`${rel(f)} → ${spec}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
