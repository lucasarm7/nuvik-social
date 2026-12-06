// Reel de lanzamiento animado (1080x1920) con locución y música de fondo.
// Uso: node scripts/reel-lanzamiento.ts
//   → reels/reel-lanzamiento.mp4            voz + música suave
//   → reels/reel-lanzamiento-solo-voz.mp4   solo voz (para sumar música desde Instagram)
//   → reels/reel-lanzamiento-portada.jpg
// Requiere Google Chrome, ffmpeg y el comando `say` de macOS (voz "Diego (Enhanced)").
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = join(import.meta.dirname, '..');
const outDir = join(root, 'reels');
const work = join(tmpdir(), `nuvik-reel-${process.pid}`);
mkdirSync(outDir, { recursive: true });
mkdirSync(work, { recursive: true });

const INK = '#0E1726', FOG = '#F5F7FA', LIME = '#C8F031', BLUE = '#2F54EB';
const SG = "font-family:'Space Grotesk',sans-serif";
const logo = (s: number, fg: string, dot = LIME) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 64 64"><rect x="12" y="14" width="10" height="36" rx="2" fill="${fg}"/><polygon points="14,14 22,14 50,50 42,50" fill="${fg}"/><rect x="42" y="28" width="10" height="22" rx="2" fill="${fg}"/><rect x="42" y="14" width="10" height="10" rx="2" fill="${dot}"/></svg>`;

// Zona segura de Reels: arriba ~250 px, abajo ~420 px y a la derecha ~180 px los tapa la interfaz.
const scene = (bg: string, fg: string, inner: string, align = 'center') => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>body{margin:0}p,h1{margin:0}</style></head><body>
<div style="width:1080px;height:1920px;box-sizing:border-box;padding:${align === 'center' ? 260 : 560}px 180px 420px 96px;background:${bg};color:${fg};font-family:Inter,sans-serif;display:flex;flex-direction:column;justify-content:${align};gap:48px">
${inner}</div></body></html>`;

const h = (text: string, size = 128) =>
  `<h1 style="${SG};font-size:${size}px;font-weight:600;letter-spacing:-0.045em;line-height:1">${text}</h1>`;
const tag = (text: string, color: string) =>
  `<p style="font-size:36px;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;color:${color}">${text}</p>`;
const chip = (text: string, bg: string, fg: string) =>
  `<div style="align-self:flex-start;padding:24px 40px;border-radius:999px;background:${bg};color:${fg};font-size:52px;font-weight:600">${text}</div>`;

// [nombre, html, segundos mínimos en pantalla, locución]
const scenes: [string, string, number, string][] = [
  ['01', scene(INK, '#FFFFFF', `${tag('Pregunta honesta', LIME)}${h('¿Todavía manejás tu negocio con planillas?', 132)}`), 2.4, '¿Todavía manejás tu negocio con planillas?'],
  ['02', scene(FOG, INK, `${h('Stock en un Excel.', 120)}`, 'flex-start'), 1.4, 'El stock, en un Excel.'],
  ['03', scene(FOG, INK, `${h('Stock en un Excel.', 120)}${h('Cobros en un cuaderno.', 120)}`, 'flex-start'), 1.4, 'Los cobros, en un cuaderno.'],
  ['04', scene(FOG, INK, `${h('Stock en un Excel.', 120)}${h('Cobros en un cuaderno.', 120)}${h('Facturas en otro lado.', 120)}`, 'flex-start'), 1.8, 'Y las facturas, en otro lado.'],
  ['05', scene(LIME, INK, `${h('¿Y si todo estuviera en un solo lugar?', 136)}`), 2.4, '¿Y si todo estuviera en un solo lugar?'],
  ['06', scene(INK, '#FFFFFF', `${logo(220, '#FFFFFF')}${h('Hoy nace Nuvik.', 168)}`), 2.6, 'Hoy nace Nuvik.'],
  ['07', scene(INK, '#FFFFFF', `${logo(120, '#FFFFFF')}${h('Sistemas a medida para comercios y distribuidoras.', 104)}${chip('Escribinos · @nuvikpy', LIME, INK)}`), 3.2, 'Sistemas a medida para comercios y distribuidoras. Escribinos.'],
];

const VOZ = process.env.REEL_VOZ ?? 'Diego (Enhanced)';
const duracion = (f: string) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

const dur: number[] = [];
scenes.forEach(([name, html, min, texto]) => {
  const file = join(work, `${name}.html`);
  writeFileSync(file, html);
  execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1080,1920', '--virtual-time-budget=5000', `--screenshot=${join(work, `${name}.png`)}`, `file://${file}`],
    { stdio: 'ignore' });
  const voz = join(work, `${name}.aiff`);
  execFileSync('say', ['-v', VOZ, '-r', '185', '-o', voz, texto]);
  dur.push(Math.max(min, duracion(voz) + 0.55)); // la escena dura al menos lo que dura la frase
  console.log(`✔ escena ${name} (${dur.at(-1)!.toFixed(1)} s)`);
});

// ── Video: transiciones entre escenas ────────────────────────────────────
const T = 0.35;
const trans = ['fade', 'fade', 'fade', 'slideleft', 'fade', 'slideup'];
const inputs = scenes.flatMap(([n], i) =>
  ['-loop', '1', '-t', String(dur[i] + (i < scenes.length - 1 ? T : 0)), '-framerate', '30', '-i', join(work, `${n}.png`)]);
let filter = '';
let last = '[0:v]';
let offset = 0;
const inicio = [0];
dur.slice(0, -1).forEach((d, i) => {
  offset += d;
  inicio.push(offset); // cada escena (y su frase) arranca cuando empieza su transición
  const out = `[v${i + 1}]`;
  filter += `${last}[${i + 1}:v]xfade=transition=${trans[i]}:duration=${T}:offset=${offset.toFixed(2)}${out};`;
  last = out;
});
const total = offset + dur.at(-1)!;
filter += `${last}format=yuv420p,split[vout1][vout2];`;

// ── Audio: cada frase en su escena, más una base musical suave ───────────
const n = scenes.length;
const vozInputs = scenes.flatMap(([name]) => ['-i', join(work, `${name}.aiff`)]);
filter += scenes.map((_, i) => {
  const ms = Math.round((inicio[i] + (i ? 0.25 : 0.15)) * 1000);
  return `[${n + i}:a]aresample=48000,adelay=${ms}|${ms},apad[a${i}];`;
}).join('');
filter += `${scenes.map((_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0,atrim=0:${total.toFixed(2)},volume=1.6[voz];`;

// Base musical generada (sin derechos de autor): acorde La menor 7 → Fa maj7 con pulso suave.
const nota = (f: number, v: number) => `sine=f=${f}:d=${total.toFixed(2)}:r=48000,volume=${v}`;
const acordes = [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63]];
const mitad = (total / 2).toFixed(2);
filter += acordes.map((notas, k) =>
  notas.map((f, j) => `${nota(f, 0.05)}[m${k}${j}];`).join('') +
  `${notas.map((_, j) => `[m${k}${j}]`).join('')}amix=inputs=${notas.length}:normalize=0,` +
  (k === 0 ? `atrim=0:${mitad}` : `atrim=0:${mitad},adelay=${Math.round(Number(mitad) * 1000)}|${Math.round(Number(mitad) * 1000)}`) +
  `,apad[c${k}];`).join('');
filter += `[c0][c1]amix=inputs=2:normalize=0,atrim=0:${total.toFixed(2)},tremolo=f=2:d=0.35,lowpass=f=1800,` +
  `afade=t=in:d=0.8,afade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2,volume=0.55[musica];`;
filter += `[voz]asplit[voz1][voz2];[voz1][musica]amix=inputs=2:normalize=0,alimiter=limit=0.9[mix]`;

const comun = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'];
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, ...vozInputs, '-filter_complex', filter,
  '-map', '[vout1]', '-map', '[mix]', ...comun, join(outDir, 'reel-lanzamiento.mp4'),
  '-map', '[vout2]', '-map', '[voz2]', ...comun, join(outDir, 'reel-lanzamiento-solo-voz.mp4')], { stdio: 'inherit' });
execFileSync('sips', ['-s', 'format', 'jpeg', join(work, '06.png'), '--out', join(outDir, 'reel-lanzamiento-portada.jpg')], { stdio: 'ignore' });
console.log(`✔ reels/reel-lanzamiento.mp4 y reels/reel-lanzamiento-solo-voz.mp4 (${total.toFixed(1)} s)`);
rmSync(work, { recursive: true, force: true });
