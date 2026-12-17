/**
 * Перевод строки, набранной в английской раскладке ЙЦУКЕН/QWERTY наоборот:
 * например «rhjccjdrb» → «кроссовки». Используется только как запасной вариант поиска.
 */
const LATIN_TO_CYRILLIC: Readonly<Record<string, string>> = {
  q: 'й', w: 'ц', e: 'у', r: 'к', t: 'е', y: 'н', u: 'г', i: 'ш', o: 'щ', p: 'з',
  '[': 'х', ']': 'ъ', a: 'ф', s: 'ы', d: 'в', f: 'а', g: 'п', h: 'р', j: 'о', k: 'л',
  l: 'д', ';': 'ж', "'": 'э', z: 'я', x: 'ч', c: 'с', v: 'м', b: 'и', n: 'т', m: 'ь',
  ',': 'б', '.': 'ю',
};

const HAS_CYRILLIC = /[а-яё]/iu;
const HAS_LATIN = /[a-z]/i;

/** Возвращает переведённую строку, если исходная выглядит как латиница в русской раскладке. */
export function switchKeyboardLayout(query: string): string | null {
  if (HAS_CYRILLIC.test(query) || !HAS_LATIN.test(query)) return null;
  let result = '';
  for (const char of query.toLowerCase()) {
    result += LATIN_TO_CYRILLIC[char] ?? char;
  }
  return result;
}
