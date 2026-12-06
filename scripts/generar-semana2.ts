// Genera los diseños de la semana 2 (14 al 19 de diciembre) en diseno/semana2/.
// Después: node scripts/render.ts diseno/semana2 semana2
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = join(import.meta.dirname, '..', 'diseno', 'semana2');
mkdirSync(out, { recursive: true });

const INK = '#0E1726', FOG = '#F5F7FA', BLUE = '#2F54EB', WHITE = '#FFFFFF';
const LIME = '{{accent}}'; // se resuelve al renderizar (lima de la marca)
const SG = "font-family: 'Space Grotesk', sans-serif";

const logo = (size: number, fg: string, dot = LIME) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Logo de Nuvik"><rect x="12" y="14" width="10" height="36" rx="2" fill="${fg}"></rect><polygon points="14,14 22,14 50,50 42,50" fill="${fg}"></polygon><rect x="42" y="28" width="10" height="22" rx="2" fill="${fg}"></rect><rect x="42" y="14" width="10" height="10" rx="2" fill="${dot}"></rect></svg>`;

const chat = (size: number, stroke: string) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;

const label = (text: string, color: string) =>
  `<p style="font-size: SIZEpx; font-weight: 600; text-transform: uppercase; letter-spacing: 0.12em; color: ${color}">${text}</p>`;

function page(title: string, w: number, h: number, bg: string, fg: string, pad: string, inner: string) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&amp;family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
<style>
body{margin:0}
p,h1{margin:0}
</style>
</helmet>
<div style="width: ${w}px; height: ${h}px; box-sizing: border-box; padding: ${pad}; background: ${bg}; font-family: Inter, system-ui, sans-serif; color: ${fg}; display: flex; flex-direction: column; justify-content: space-between">
${inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"accent":{"editor":"color","default":"#C8F031","options":["#C8F031","#2F54EB","#FF7A45","#13C2C2"]},"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return { accent: this.props.accent ?? '#C8F031' };
}
}
</script>
</body>
</html>
`;
}

const post = (title: string, bg: string, fg: string, inner: string) =>
  page(title, 1080, 1080, bg, fg, '96px', inner);
const story = (title: string, bg: string, fg: string, inner: string) =>
  page(title, 1080, 1920, bg, fg, '260px 96px 360px', inner);

const footer = (fg: string, dot = LIME, extra = '') =>
  `<div style="display: flex; justify-content: space-between; align-items: center">${logo(64, fg, dot)}${extra}<p style="font-size: 28px; font-weight: 500">@nuvikpy</p></div>`;

const files: Record<string, string> = {};

// ── Post 7 · carrusel "3 señales" (lunes 14) ─────────────────────────────
files['Post7a'] = post('Post 7 · Carrusel 1/5', WHITE, INK, `
<p style="${SG}; font-size: 300px; font-weight: 700; letter-spacing: -0.06em; line-height: 0.8">3</p>
<h1 style="${SG}; font-size: 92px; font-weight: 600; letter-spacing: -0.04em; line-height: 1.02">señales de que tu negocio ya necesita un sistema</h1>
<div style="display: flex; justify-content: space-between; align-items: center"><div style="display: flex; align-items: center; gap: 16px"><div style="width: 32px; height: 32px; border-radius: 7px; background: ${LIME}"></div><p style="font-size: 30px; font-weight: 500">Deslizá →</p></div><p style="font-size: 28px; font-weight: 500">@nuvikpy</p></div>`);

const senal = (n: string, bg: string, fg: string, numColor: string, titulo: string, texto: string, sub: string, dot = LIME) =>
  post(`Post 7 · Carrusel ${Number(n) + 1}/5`, bg, fg, `
<p style="${SG}; font-size: 140px; font-weight: 700; line-height: 0.8; color: ${numColor}">${n}</p>
<div style="display: flex; flex-direction: column; gap: 32px">
<h1 style="${SG}; font-size: 84px; font-weight: 600; letter-spacing: -0.04em; line-height: 1.04">${titulo}</h1>
<p style="font-size: 34px; line-height: 1.45; color: ${sub}">${texto}</p>
</div>
${footer(fg, dot)}`);

files['Post7b'] = senal('1', INK, WHITE, LIME, 'Nadie sabe cuánto stock hay sin ir a contar.', 'Si para responder “¿tenemos?” alguien tiene que ir al depósito, perdés ventas y tiempo.', '#C9D1DC');
files['Post7c'] = senal('2', LIME, INK, INK, 'Las cuentas a cobrar viven en un cuaderno.', 'Si no sabés quién te debe y desde cuándo, la plata se queda en la calle.', INK, WHITE);
files['Post7d'] = senal('3', BLUE, WHITE, LIME, 'Cerrar el mes te lleva días.', 'Cruzar planillas, facturas y caja a mano es lento y deja errores que nadie ve.', WHITE);

files['Post7e'] = post('Post 7 · Carrusel 5/5', INK, WHITE, `
${logo(80, WHITE)}
<div style="display: flex; flex-direction: column; gap: 32px">
<h1 style="${SG}; font-size: 108px; font-weight: 600; letter-spacing: -0.04em; line-height: 1">¿Te identificaste con alguna?</h1>
<p style="font-size: 36px; line-height: 1.45; color: #C9D1DC">Escribinos y vemos juntos cómo ordenarlo.</p>
</div>
<div style="display: flex; justify-content: space-between; align-items: center">
<div style="display: flex; align-items: center; gap: 22px; padding: 28px 40px; border-radius: 20px; background: ${LIME}; color: ${INK}">${chat(44, INK)}<div style="display: flex; flex-direction: column; gap: 4px"><p style="font-size: 34px; font-weight: 600">WhatsApp</p><p style="font-size: 28px; font-weight: 500">(0987) 680 450</p></div></div>
<p style="font-size: 28px; font-weight: 500">@nuvikpy</p>
</div>`);

// ── Post 8 · cierre de año (miércoles 16) ────────────────────────────────
files['Post8'] = post('Post 8 · Cierre de año', FOG, INK, `
${label('Cierre de año', '#4A5668').replace('SIZE', '26')}
<h1 style="${SG}; font-size: 116px; font-weight: 600; letter-spacing: -0.04em; line-height: 1">¿Sabés cuánto stock tenés realmente?</h1>
<p style="font-size: 36px; line-height: 1.45; color: #3D4A5C; max-width: 820px">Diciembre es el mes para contar, ajustar y arrancar 2027 con números reales.</p>
${footer(INK)}`);

// ── Post 9 · mito (viernes 18) ───────────────────────────────────────────
files['Post9'] = post('Post 9 · Mito', LIME, INK, `
${label('Mito', INK).replace('SIZE', '26')}
<div style="display: flex; flex-direction: column; gap: 28px">
<h1 style="${SG}; font-size: 82px; font-weight: 600; letter-spacing: -0.04em; line-height: 1.05">“Un sistema a medida es solo para empresas grandes.”</h1>
<p style="${SG}; font-size: 120px; font-weight: 700; letter-spacing: -0.04em; line-height: 1">Falso.</p>
</div>
<p style="font-size: 32px; line-height: 1.45; max-width: 860px">Un comercio con un local y tres empleados también pierde plata con planillas. El sistema se arma a tu tamaño.</p>
${footer(INK, WHITE)}`);

// ── Portada del reel (jueves 17) ─────────────────────────────────────────
files['Reel1Portada'] = story('Reel 1 · Portada', INK, WHITE, `
${label('Reel', LIME).replace('SIZE', '34')}
<div style="display: flex; flex-direction: column; gap: 40px">
<p style="${SG}; font-size: 260px; font-weight: 700; letter-spacing: -0.06em; line-height: 0.8; color: ${LIME}">3</p>
<h1 style="${SG}; font-size: 128px; font-weight: 600; letter-spacing: -0.045em; line-height: 1">errores que te hacen perder plata en tu comercio</h1>
</div>
<div style="display: flex; justify-content: space-between; align-items: center">${logo(88, WHITE)}<p style="font-size: 32px; font-weight: 500">@nuvikpy</p></div>`);

// ── Historias ────────────────────────────────────────────────────────────
files['Story7'] = story('Historia 7 · Encuesta inventario', FOG, INK, `
<div style="display: flex; flex-direction: column; gap: 44px">
<div style="display: flex; align-items: center; gap: 18px"><div style="width: 34px; height: 34px; border-radius: 8px; background: ${LIME}"></div>${label('Encuesta rápida', '#4A5668').replace('SIZE', '34')}</div>
<h1 style="${SG}; font-size: 150px; font-weight: 600; letter-spacing: -0.045em; line-height: 0.98">¿Hacés inventario de fin de año?</h1>
<p style="font-size: 42px; line-height: 1.4; color: #3D4A5C">Votá abajo. Mañana te pasamos un checklist.</p>
</div>
<p style="font-size: 32px; font-weight: 500; color: #4A5668">@nuvikpy</p>`);

files['Story8'] = story('Historia 8 · Pestañas de Excel', LIME, INK, `
<div style="display: flex; flex-direction: column; gap: 44px">
${label('Sé honesto', INK).replace('SIZE', '34')}
<h1 style="${SG}; font-size: 140px; font-weight: 600; letter-spacing: -0.045em; line-height: 0.98">¿Tu Excel de stock tiene más de 5 pestañas?</h1>
<p style="font-size: 42px; line-height: 1.4">Votá abajo. No juzgamos.</p>
</div>
<div style="display: flex; justify-content: space-between; align-items: center">${logo(88, INK, WHITE)}<p style="font-size: 32px; font-weight: 500">@nuvikpy</p></div>`);

const item = (n: string, t: string) =>
  `<div style="display: flex; gap: 32px; align-items: baseline"><p style="${SG}; font-size: 56px; font-weight: 700; color: ${LIME}">${n}</p><p style="font-size: 44px; line-height: 1.35">${t}</p></div>`;
files['Story9'] = story('Historia 9 · Checklist de cierre', BLUE, WHITE, `
<div style="display: flex; flex-direction: column; gap: 44px">
${label('Checklist de cierre de año', WHITE).replace('SIZE', '34')}
<h1 style="${SG}; font-size: 128px; font-weight: 600; letter-spacing: -0.045em; line-height: 1">Arrancá 2027 con números reales.</h1>
</div>
<div style="display: flex; flex-direction: column; gap: 36px">
${item('1', 'Contá el stock real, producto por producto.')}
${item('2', 'Ajustá las diferencias con lo que dice tu planilla.')}
${item('3', 'Revisá las cuentas a cobrar de más de 60 días.')}
${item('4', 'Elegí cómo vas a controlar todo en 2027.')}
</div>
<p style="font-size: 32px; font-weight: 500">Guardá esta historia · @nuvikpy</p>`);

files['Story10'] = story('Historia 10 · Diagnóstico gratis', INK, WHITE, `
<div style="display: flex; flex-direction: column; gap: 44px">
${logo(120, WHITE)}
${label('Diagnóstico gratis', LIME).replace('SIZE', '34')}
<h1 style="${SG}; font-size: 140px; font-weight: 600; letter-spacing: -0.045em; line-height: 0.98">30 minutos para ordenar tu negocio.</h1>
<p style="font-size: 44px; line-height: 1.4; color: #C9D1DC">Te mostramos dónde estás perdiendo tiempo y plata. Sin compromiso, para los primeros 10 negocios que escriban.</p>
</div>
<div style="display: flex; align-items: center; gap: 28px; align-self: flex-start; padding: 34px 48px; border-radius: 28px; background: ${LIME}; color: ${INK}">${chat(56, INK)}<div style="display: flex; flex-direction: column; gap: 6px"><p style="font-size: 42px; font-weight: 600">WhatsApp</p><p style="font-size: 36px; font-weight: 500">(0987) 680 450</p></div></div>`);

for (const [name, html] of Object.entries(files)) {
  writeFileSync(join(out, `${name}.dc.html`), html);
  console.log(`✔ diseno/semana2/${name}.dc.html`);
}
