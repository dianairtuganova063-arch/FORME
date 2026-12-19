import { beforeEach, describe, expect, it } from 'vitest';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import { DB_KEY, BACKUP_KEY_PREFIX } from '@/data/storage/localStorageAdapter';
import { buildBackup, parseBackup, keepAutoBackup, replaceFromBackup, AUTO_BACKUP_KEEP } from '@/features/admin/backupService';
import { backupReminderDue } from '@/pages/admin/AdminBackupPage';

beforeEach(() => {
  localStorage.clear();
});

describe('резервная копия: туда и обратно', () => {
  it('файл, собранный из состояния, читается обратно без потерь', () => {
    const db = buildSeedDb();
    const text = JSON.stringify(buildBackup(db, {}));
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value.db).toEqual(db);
  });

  it('повреждённый JSON отклоняется без изменений', () => {
    const parsed = parseBackup('{не json');
    expect(parsed.ok).toBe(false);
  });

  it('чужой JSON без формата FORME отклоняется', () => {
    expect(parseBackup(JSON.stringify({ hello: 'world' })).ok).toBe(false);
  });

  it('копия из более новой схемы не принимается', () => {
    const backup = { ...buildBackup(buildSeedDb(), {}), schemaVersion: 99 };
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error.code).toBe('newer_schema');
  });

  it('данные, не прошедшие схему, отклоняются', () => {
    const backup = { ...buildBackup(buildSeedDb(), {}), db: { schemaVersion: 4 } };
    expect(parseBackup(JSON.stringify(backup)).ok).toBe(false);
  });
});

describe('автокопия перед заменой', () => {
  it('перед заменой сохраняется текущее состояние', () => {
    const current = JSON.stringify(buildSeedDb());
    localStorage.setItem(DB_KEY, current);
    const next = parseBackup(JSON.stringify(buildBackup(buildSeedDb(), {})));
    if (!next.ok) throw new Error('копия не прочиталась');
    const replaced = replaceFromBackup(current, next.value, new Date(1000));
    expect(replaced.ok).toBe(true);
    expect(localStorage.getItem(`${BACKUP_KEY_PREFIX}1000`)).toBe(current);
  });

  it('хранится не больше трёх автокопий', () => {
    for (let i = 1; i <= AUTO_BACKUP_KEEP + 2; i += 1) keepAutoBackup('{}', new Date(i * 1000));
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(BACKUP_KEY_PREFIX));
    expect(keys.length).toBe(AUTO_BACKUP_KEEP);
    expect(keys).not.toContain(`${BACKUP_KEY_PREFIX}1000`);
  });

  it('если текущих данных нет, автокопия не создаётся', () => {
    const next = parseBackup(JSON.stringify(buildBackup(buildSeedDb(), {})));
    if (!next.ok) throw new Error('копия не прочиталась');
    replaceFromBackup(null, next.value);
    expect(Object.keys(localStorage).filter((k) => k.startsWith(BACKUP_KEY_PREFIX)).length).toBe(0);
  });
});

describe('напоминание о копии', () => {
  const now = new Date('2026-12-19T12:00:00.000Z');
  it('нет записи о копии — напоминать', () => {
    expect(backupReminderDue(null, now)).toBe(true);
  });
  it('копия вчера — не напоминать', () => {
    expect(backupReminderDue('2026-12-18T12:00:00.000Z', now)).toBe(false);
  });
  it('копия 8 дней назад — напоминать', () => {
    expect(backupReminderDue('2026-12-11T11:59:00.000Z', now)).toBe(true);
  });
  it('некорректная дата — напоминать', () => {
    expect(backupReminderDue('не дата', now)).toBe(true);
  });
});
