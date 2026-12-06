// Convierte diseños .dc.html en imágenes JPEG (el tamaño sale del $preview de cada diseño).
// Uso: node scripts/render.ts                         → diseno/ a posts/img/
//      node scripts/render.ts diseno/historias historias
// Requiere Google Chrome instalado (usa su modo headless) y la herramienta `sips` de macOS.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';

const ACCENT = '#C8F031';
const CHROME =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const root = join(import.meta.dirname, '..');
const srcDir = join(root, process.argv[2] ?? 'diseno');
const outDir = join(root, process.argv[3] ?? join('posts', 'img'));
const work = join(tmpdir(), `nuvik-render-${process.pid}`);
mkdirSync(outDir, { recursive: true });
mkdirSync(work, { recursive: true });

/** Pasa un .dc.html a HTML plano: saca el runtime del editor y resuelve {{accent}}. */
function toPlainHtml(dc: string): string {
  const helmet = dc.match(/<helmet>([\s\S]*?)<\/helmet>/)?.[1] ?? '';
  const body = dc
    .match(/<x-dc>([\s\S]*?)<\/x-dc>/)?.[1]
    ?.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  if (!body) throw new Error('No se encontró el contenido <x-dc> del diseño');
  const title = dc.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? 'Post';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title}</title>${helmet}</head><body>${body}</body></html>`.replaceAll(
    '{{accent}}',
    ACCENT,
  );
}

const files = readdirSync(srcDir).filter((f) => f.endsWith('.dc.html')).sort();
if (files.length === 0) throw new Error(`No hay diseños en ${srcDir}`);

for (const file of files) {
  const name = basename(file, '.dc.html').toLowerCase(); // post1, post2...
  const html = join(work, `${name}.html`);
  const png = join(work, `${name}.png`);
  const jpg = join(outDir, `${name}.jpg`);
  const dc = readFileSync(join(srcDir, file), 'utf8');
  const size = dc.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/);
  const [w, h] = size ? [size[1], size[2]] : ['1080', '1080'];
  writeFileSync(html, toPlainHtml(dc));
  execFileSync(CHROME, [
    '--headless=new',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${w},${h}`,
    '--virtual-time-budget=5000', // da tiempo a que carguen las fuentes de Google
    `--screenshot=${png}`,
    `file://${html}`,
  ], { stdio: 'ignore' });
  // Instagram solo acepta JPEG por la API.
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', png, '--out', jpg], {
    stdio: 'ignore',
  });
  console.log(`✔ ${file} → ${jpg.slice(root.length + 1)} (${w}×${h})`);
}

rmSync(work, { recursive: true, force: true });
