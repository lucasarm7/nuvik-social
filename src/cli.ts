// Publicador de Instagram de Nuvik.
//
//   node src/cli.ts estado                         Lista el calendario y qué falta publicar
//   node src/cli.ts verificar                      Comprueba token, cuenta y cupo diario
//   node src/cli.ts publicar --pendientes --simular   Revisa todo sin publicar nada
//   node src/cli.ts publicar --pendientes --confirmar Publica lo que ya está en fecha
//   node src/cli.ts publicar --id post1 --confirmar   Publica un post puntual
//   node src/cli.ts renovar-token                  Pide un token nuevo (dura 60 días)
//
// Variables (archivo .env o secretos de GitHub): IG_ACCESS_TOKEN, IMAGE_BASE_URL,
// opcionales IG_USER_ID e IG_API_VERSION.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from './instagram.ts';

type Post = { id: string; fecha: string; imagen: string; texto: string };
type Publicado = { mediaId: string; publicadoEl: string; permalink: string | null };

const root = join(import.meta.dirname, '..');
const CALENDARIO = join(root, 'posts', 'calendario.json');
const PUBLICADOS = join(root, 'posts', 'publicados.json');
const MAX_TEXTO = 2200;
const MAX_HASHTAGS = 30;

const args = process.argv.slice(2);
const comando = args[0];
const flag = (f: string) => args.includes(f);
const valor = (f: string) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};

function leerCalendario(): Post[] {
  const posts = JSON.parse(readFileSync(CALENDARIO, 'utf8')) as Post[];
  return posts.sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha));
}
function leerPublicados(): Record<string, Publicado> {
  return existsSync(PUBLICADOS) ? JSON.parse(readFileSync(PUBLICADOS, 'utf8')) : {};
}
function guardarPublicados(p: Record<string, Publicado>) {
  writeFileSync(PUBLICADOS, JSON.stringify(p, null, 2) + '\n');
}

/** Errores que harían fallar la publicación, detectados antes de llamar a Instagram. */
function problemas(post: Post): string[] {
  const p: string[] = [];
  if (Number.isNaN(Date.parse(post.fecha))) p.push(`fecha inválida "${post.fecha}" (usá 2026-12-07T10:00:00-03:00)`);
  if (!/\.jpe?g$/i.test(post.imagen)) p.push('la API de Instagram solo acepta imágenes JPEG');
  if (!existsSync(join(root, post.imagen))) p.push(`no existe el archivo ${post.imagen}`);
  if (post.texto.length > MAX_TEXTO) p.push(`texto de ${post.texto.length} caracteres (máximo ${MAX_TEXTO})`);
  const tags = post.texto.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  if (tags > MAX_HASHTAGS) p.push(`${tags} hashtags (máximo ${MAX_HASHTAGS})`);
  return p;
}

function urlImagen(post: Post): string {
  const base = process.env.IMAGE_BASE_URL;
  if (!base) throw new Error('Falta IMAGE_BASE_URL: la URL pública donde están las imágenes (ver CONFIGURACION.md)');
  return new URL(post.imagen, base.endsWith('/') ? base : `${base}/`).toString();
}

function cliente() {
  const token = process.env.IG_ACCESS_TOKEN;
  if (!token) throw new Error('Falta IG_ACCESS_TOKEN (ver CONFIGURACION.md)');
  return createClient({ token, apiVersion: process.env.IG_API_VERSION });
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('es-PY', { timeZone: 'America/Asuncion', dateStyle: 'medium', timeStyle: 'short' });

async function estado() {
  const publicados = leerPublicados();
  const ahora = Date.now();
  for (const post of leerCalendario()) {
    const pub = publicados[post.id];
    const marca = pub ? '✔ publicado' : Date.parse(post.fecha) <= ahora ? '● en fecha ' : '○ programado';
    const primeraLinea = post.texto.split('\n')[0];
    console.log(`${marca}  ${post.id.padEnd(6)} ${fmt(post.fecha).padEnd(24)} ${primeraLinea}`);
    for (const p of problemas(post)) console.log(`             ⚠ ${p}`);
  }
}

async function verificar() {
  const ig = cliente();
  const me = await ig.me();
  console.log(`Cuenta: @${me.username} (id ${me.user_id})`);
  const limite = await ig.publishingLimit(process.env.IG_USER_ID ?? me.user_id);
  const uso = limite.data[0];
  console.log(`Publicaciones en las últimas 24 h: ${uso?.quota_usage ?? 0}${uso?.config ? ` de ${uso.config.quota_total}` : ''}`);
  if (process.env.IMAGE_BASE_URL) {
    const [primero] = leerCalendario();
    if (primero) {
      const url = urlImagen(primero);
      const res = await fetch(url, { method: 'HEAD' });
      const tipo = res.headers.get('content-type');
      console.log(`Imagen de prueba ${url}: ${res.status} ${tipo ?? ''}`);
      if (!res.ok || !tipo?.startsWith('image/jpeg')) console.log('⚠ Instagram no va a poder descargar la imagen desde esa URL');
    }
  }
}

async function publicar() {
  const simular = flag('--simular');
  if (!simular && !flag('--confirmar')) {
    throw new Error('Para publicar de verdad agregá --confirmar (o probá primero con --simular)');
  }
  const id = valor('--id');
  if (!id && !flag('--pendientes')) throw new Error('Indicá --pendientes o --id <post>');

  const publicados = leerPublicados();
  const calendario = leerCalendario();
  const elegidos = id
    ? calendario.filter((p) => p.id === id)
    : calendario.filter((p) => !publicados[p.id] && Date.parse(p.fecha) <= Date.now());
  if (id && elegidos.length === 0) throw new Error(`No hay un post con id "${id}" en el calendario`);
  if (id && publicados[id]) throw new Error(`${id} ya fue publicado: ${publicados[id].permalink ?? publicados[id].mediaId}`);
  if (elegidos.length === 0) return console.log('No hay posts en fecha para publicar.');

  const conProblemas = elegidos.filter((p) => problemas(p).length > 0);
  for (const p of conProblemas) console.log(`✖ ${p.id}: ${problemas(p).join('; ')}`);
  if (conProblemas.length) throw new Error('Corregí el calendario antes de publicar');

  if (simular) {
    for (const p of elegidos) {
      const url = process.env.IMAGE_BASE_URL ? urlImagen(p) : '(falta IMAGE_BASE_URL)';
      console.log(`[simulación] publicaría ${p.id} (${fmt(p.fecha)}) con ${url}`);
    }
    return;
  }

  const ig = cliente();
  const userId = process.env.IG_USER_ID ?? (await ig.me()).user_id;
  for (const p of elegidos) {
    const r = await ig.publishImage(userId, urlImagen(p), p.texto);
    publicados[p.id] = { mediaId: r.mediaId, publicadoEl: new Date().toISOString(), permalink: r.permalink };
    guardarPublicados(publicados); // se guarda tras cada post: si falla el siguiente, no se repite este
    console.log(`✔ ${p.id} publicado ${r.permalink ?? r.mediaId}`);
  }
}

async function renovarToken() {
  const r = await cliente().refreshToken();
  console.log('Token nuevo (reemplazá IG_ACCESS_TOKEN en tu .env y en los secretos de GitHub):');
  console.log(r.access_token);
  console.log(`Vence en ${Math.round(r.expires_in / 86400)} días.`);
}

const comandos: Record<string, () => Promise<void>> = {
  estado,
  verificar,
  publicar,
  'renovar-token': renovarToken,
};

const fn = comando ? comandos[comando] : undefined;
if (!fn) {
  console.log('Comandos: estado | verificar | publicar (--pendientes | --id <post>) (--simular | --confirmar) | renovar-token');
  process.exit(comando ? 1 : 0);
}
fn().catch((e: Error) => {
  console.error(`Error: ${e.message}`);
  process.exit(1);
});
