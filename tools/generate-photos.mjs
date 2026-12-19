// Генерация фотографий FORME через RouterAI (google/gemini-nano-banana-3).
// Единый стиль задаётся STYLE_PREFIX: одинаковый свет, фон, палитра и ракурс для всех кадров.
// Запуск: node tools/generate-photos.mjs [products|categories|hero|all] [--force] (с заданной переменной ROUTERAI_API_KEY)
// Уже сгенерированные файлы пропускаются, поэтому скрипт можно безопасно перезапускать.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'public', 'assets');
const MODEL = 'google/gemini-nano-banana-3';
const API = 'https://routerai.ru/api/v1/chat/completions';
const key = process.env.ROUTERAI_API_KEY;
if (!key) {
  console.error('Не задан ROUTERAI_API_KEY');
  process.exit(1);
}

/** Единый визуальный стиль всех фотографий каталога. Не менять без перегенерации всего набора. */
const STYLE_PREFIX =
  'Bright professional e-commerce studio photograph, one subject only, centred, large soft window light, high key exposure, ' +
  'clean warm white seamless backdrop with a light sand tint, vivid but natural colours, crisp focus, shallow depth of field, ' +
  'realistic materials, no people, no hands, no watermarks, minimal editorial mood.';

/** Вымышленные бренды линейки FORME: маркировка только на обуви. */
const BRAND_NAME = { northline: 'NORTHLINE', ridgeway: 'RIDGEWAY', tempo: 'TEMPO', stride: 'STRIDE', kestrel: 'KESTREL', aura: 'AURA', pinecrest: 'PINECREST', forma: 'FORMA' };

const products = JSON.parse(readFileSync(join(root, 'src/data/seed/products.json'), 'utf8'));

/** Описание кадра для каждого товара: тип предмета, без брендов и текста. */
const SUBJECT_BY_VARIANT = {
  shoe: 'a pair of modern athletic running shoes, side profile',
  apparel: 'a folded performance sportswear garment on a neutral surface',
  size3: 'a set of sports accessory items arranged neatly',
  one: 'a single sports equipment item',
};

function subjectFor(p) {
  const explicit = {
    'pulse-runner': 'a pair of lightweight road running shoes, side profile',
    'trail-grip': 'a pair of trail running shoes with aggressive lugged outsole',
    'court-low': 'a pair of low-top leather training sneakers',
    'street-canvas': 'a pair of canvas low sneakers',
    'sprint-3': 'a pair of racing flats with a thin midsole',
    'lift-mid': 'a pair of mid-top lifting training shoes with a firm heel',
    'hike-mid': 'a pair of waterproof mid-height hiking boots',
    'recovery-slide': 'a pair of soft recovery slide sandals',
    'cross-trainer': 'a pair of cross-training shoes with a flat sole',
    'barefoot-flat': 'a pair of minimalist flat barefoot shoes',
    'outdoor-backpack-30': 'an outdoor hiking backpack, 30 litre, standing upright',
    'dome-tent-2p': 'a compact two-person dome tent folded in its stuff sack',
    'sleeping-bag-0': 'a rolled compact sleeping bag',
    'trekking-poles': 'a pair of folding carbon trekking poles',
    'insulated-bottle-750': 'a stainless steel insulated water bottle',
    'yoga-mat-pro': 'a rolled premium yoga mat',
    'yoga-block': 'a single cork yoga block',
    'dumbbell-pair-5': 'a pair of 5 kg hex dumbbells',
    'kettlebell-12': 'a cast iron kettlebell, 12 kg',
    'massage-gun-mini': 'a compact handheld massage gun',
    'foam-roller': 'a textured foam roller',
    'massage-ball-set': 'a set of two massage balls',
    'running-socks-3': 'three pairs of folded running socks',
    'sport-bag-40': 'a 40 litre sports duffel bag',
    'water-bottle-600': 'a 600 ml sports water bottle',
    'gym-towel': 'a folded gym towel',
    'running-cap': 'a lightweight running cap',
    'dry-tee': 'a folded technical running t-shirt',
    'long-run-top': 'a folded long-sleeve technical running top',
    'track-jacket': 'a folded lightweight track jacket',
    'windproof-shell': 'a folded windproof shell jacket',
    'compression-tights': 'a folded pair of compression leggings',
  };
  const key = p.slug.replace(/^[a-z-]+?-(?=[a-z])/, '');
  return explicit[p.slug] ?? explicit[key] ?? SUBJECT_BY_VARIANT[p.variants] ?? 'a sports equipment item';
}

const jobs = {
  products: products.map((p) => ({
    file: `products/${p.slug}.jpg`,
    size: [800, 1000],
    prompt: `${STYLE_PREFIX} Subject: ${subjectFor(p)}.${p.variants === 'shoe' ? ` Show a small embossed wordmark reading exactly '${BRAND_NAME[p.brand] ?? p.brand}' on the heel tab; this is the only text in the image.` : ' No text anywhere.'} Vertical 4:5 framing, subject fills about 70% of the frame.`,
  })),
  categories: [
    { id: 'footwear', subject: 'a row of three sports shoes shot from a low angle' },
    { id: 'apparel', subject: 'neatly folded sportswear garments stacked' },
    { id: 'running', subject: 'running gear laid out: cap, belt and sport watch' },
    { id: 'fitness', subject: 'gym equipment: kettlebell and dumbbells' },
    { id: 'outdoor', subject: 'hiking backpack and trekking poles against a neutral backdrop' },
    { id: 'accessories', subject: 'water bottle, sunglasses and a gym towel arranged together' },
    { id: 'recovery', subject: 'foam roller and massage balls' },
  ].map((c) => ({
    file: `categories/${c.id}.jpg`,
    size: [1200, 750],
    prompt: `${STYLE_PREFIX} Subject: ${c.subject}. No text anywhere. Landscape 16:10 framing.`,
  })),
  hero: [
    {
      file: 'editorial/hero.jpg',
      size: [1600, 900],
      prompt: `${STYLE_PREFIX} Wide cinematic scene: an athlete's running shoes resting on a sunlit wooden trail step at dawn, muted olive and sand tones, large calm negative space on the left for headline text. Landscape 16:9.`,
    },
  ],
};

async function generate(prompt) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, modalities: ['image', 'text'], messages: [{ role: 'user', content: prompt }] }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const url = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (typeof url !== 'string' || !url.startsWith('data:image/')) throw new Error('В ответе нет изображения');
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}

/** Приведение к единому формату через System.Drawing (встроен в Windows): cover-кроп, JPEG 82. */
function toJpeg(input, output, [w, h]) {
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile('${input}')
$dst = New-Object System.Drawing.Bitmap ${w}, ${h}
$g = [System.Drawing.Graphics]::FromImage($dst)
$g.InterpolationMode = 'HighQualityBicubic'
$scale = [Math]::Max(${w} / $src.Width, ${h} / $src.Height)
$sw = [int](${w} / $scale); $sh = [int](${h} / $scale)
$sx = [int](($src.Width - $sw) / 2); $sy = [int](($src.Height - $sh) / 2)
$g.DrawImage($src, (New-Object System.Drawing.Rectangle 0,0,${w},${h}), (New-Object System.Drawing.Rectangle $sx,$sy,$sw,$sh), 'Pixel')
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ps = New-Object System.Drawing.Imaging.EncoderParameters 1
$ps.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, [long]82)
$dst.Save('${output}', $enc, $ps)
$g.Dispose(); $dst.Dispose(); $src.Dispose()`;
  return spawnSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8' }).status === 0;
}
const [, , group = 'all', flag] = process.argv;
const force = flag === '--force';
const selected = group === 'all' ? Object.keys(jobs) : [group];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;

let done = 0;
let skipped = 0;
let failed = [];
for (const name of selected) {
  for (const job of (jobs[name] ?? []).filter((j) => !only || only.some((o) => j.file.includes(o)))) {
    const out = join(assets, job.file);
    if (existsSync(out) && !force && !out.endsWith('.svg')) {
      skipped += 1;
      continue;
    }
    mkdirSync(dirname(out), { recursive: true });
    const tmp = join(root, 'tools', `.tmp-${Math.random().toString(36).slice(2)}.jpg`);
    try {
      const bytes = await generate(job.prompt);
      writeFileSync(tmp, bytes);
      if (!toJpeg(tmp, out, job.size)) throw new Error('конвертация не удалась');
      done += 1;
      console.log(`ok  ${job.file} (${bytes.length} B)`);
    } catch (error) {
      failed.push(`${job.file}: ${error.message}`);
      console.log(`ERR ${job.file}: ${error.message}`);
    } finally {
      if (existsSync(tmp)) unlinkSync(tmp);
    }
  }
}
console.log(`\nготово: ${done}, пропущено: ${skipped}, ошибок: ${failed.length}`);
if (failed.length) console.log(failed.join('\n'));


