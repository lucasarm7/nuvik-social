// Reel de lanzamiento animado (1080x1920, sin audio: la música se agrega en Instagram).
// Uso: node scripts/reel-lanzamiento.ts   → reels/reel-lanzamiento.mp4 y reels/reel-lanzamiento-portada.jpg
// Requiere Google Chrome y ffmpeg.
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

// [nombre, html, segundos en pantalla]
const scenes: [string, string, number][] = [
  ['01', scene(INK, '#FFFFFF', `${tag('Pregunta honesta', LIME)}${h('¿Todavía manejás tu negocio con planillas?', 132)}`), 2.4],
  ['02', scene(FOG, INK, `${h('Stock en un Excel.', 120)}`, 'flex-start'), 1.4],
  ['03', scene(FOG, INK, `${h('Stock en un Excel.', 120)}${h('Cobros en un cuaderno.', 120)}`, 'flex-start'), 1.4],
  ['04', scene(FOG, INK, `${h('Stock en un Excel.', 120)}${h('Cobros en un cuaderno.', 120)}${h('Facturas en otro lado.', 120)}`, 'flex-start'), 1.8],
  ['05', scene(LIME, INK, `${h('¿Y si todo estuviera en un solo lugar?', 136)}`), 2.4],
  ['06', scene(INK, '#FFFFFF', `${logo(220, '#FFFFFF')}${h('Hoy nace Nuvik.', 168)}`), 2.6],
  ['07', scene(INK, '#FFFFFF', `${logo(120, '#FFFFFF')}${h('Sistemas a medida para comercios y distribuidoras.', 104)}${chip('Escribinos · @nuvikpy', LIME, INK)}`), 3.2],
];

for (const [name, html] of scenes) {
  const file = join(work, `${name}.html`);
  writeFileSync(file, html);
  execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1080,1920', '--virtual-time-budget=5000', `--screenshot=${join(work, `${name}.png`)}`, `file://${file}`],
    { stdio: 'ignore' });
  console.log(`✔ escena ${name}`);
}

// Transiciones: entre 02→03→04 un fundido hace aparecer cada línea nueva;
// el resto, deslizamientos cortos.
const T = 0.35;
const trans = ['fade', 'fade', 'fade', 'slideleft', 'fade', 'slideup'];
const inputs = scenes.flatMap(([n, , d], i) =>
  ['-loop', '1', '-t', String(d + (i < scenes.length - 1 ? T : 0)), '-framerate', '30', '-i', join(work, `${n}.png`)]);
let filter = '';
let last = '[0:v]';
let offset = 0;
scenes.slice(0, -1).forEach(([, , d], i) => {
  offset += d;
  const out = `[v${i + 1}]`;
  const t = trans[i];
  // Cada escena dura d + T; la transición i arranca en la suma de las duraciones previas.
  filter += `${last}[${i + 1}:v]xfade=transition=${t}:duration=${T}:offset=${offset.toFixed(2)}${out};`;
  last = out;
});
filter += `${last}format=yuv420p[out]`;

const mp4 = join(outDir, 'reel-lanzamiento.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-r', '30', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
execFileSync('sips', ['-s', 'format', 'jpeg', join(work, '06.png'), '--out', join(outDir, 'reel-lanzamiento-portada.jpg')], { stdio: 'ignore' });
console.log(`✔ reels/reel-lanzamiento.mp4`);
rmSync(work, { recursive: true, force: true });
