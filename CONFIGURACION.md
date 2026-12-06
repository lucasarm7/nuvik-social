# nuvik-social — Configuración

Publica automáticamente los posts de `posts/calendario.json` en **@nuvikpy** usando la
API oficial de Instagram. Corre gratis en GitHub Actions dos veces por día (10:05 y 18:05,
hora de Paraguay) y publica lo que ya esté en fecha.

```
diseno/        Diseños originales de los posts (salen del lienzo de marca)
posts/img/     Imágenes JPEG 1080×1080 listas para Instagram (npm run render)
posts/calendario.json   Qué se publica, cuándo y con qué texto
posts/publicados.json   Registro automático de lo ya publicado (no editar a mano)
src/           El publicador (Node, sin dependencias)
```

Requisitos: Node 23.6 o más nuevo, una cuenta de GitHub y la cuenta de Instagram ya
pasada a **profesional** (hecho).

---

## Paso 1 · Crear la app en Meta (una sola vez, ~15 min)

Esto lo tenés que hacer vos: pide iniciar sesión, aceptar términos y verificar la cuenta.

1. Entrá a **developers.facebook.com** con tu Facebook personal y registrate como desarrollador.
2. **Mis apps → Crear app**.
   - Caso de uso: el de **Instagram** ("Administrar mensajes y contenido en Instagram").
   - Tipo: **Negocio**. Nombre: `Nuvik Publicador`.
3. Dentro de la app, abrí **Instagram → Configuración de la API con inicio de sesión de Instagram**.
4. En **Roles de la app → Evaluadores de Instagram**, agregá `nuvikpy`.
   Después, en Instagram (con @nuvikpy): **Configuración → Apps y sitios web → Invitaciones de evaluador → Aceptar**.
5. Volvé a la configuración de la API, **Agregar cuenta**, iniciá sesión con @nuvikpy y
   aceptá los permisos `instagram_business_basic` e `instagram_business_content_publish`.
6. Tocá **Generar token** y copialo. Es un token de larga duración: **dura 60 días**.

La app puede quedarse en **modo desarrollo**: para publicar en tu propia cuenta no hace
falta la revisión de Meta. Los nombres de los menús pueden variar un poco; si algo no
coincide, buscá "Instagram API with Instagram Login" en la documentación de Meta.

## Paso 2 · Probar en tu computadora

```bash
cp .env.example .env
```

Abrí `.env`, pegá el token en `IG_ACCESS_TOKEN` y dejá `IMAGE_BASE_URL` vacío por ahora.

```bash
npm run verificar
```

Tiene que mostrar `Cuenta: @nuvikpy`. Si da error de token, repetí el paso 1.6.

## Paso 3 · Subir el proyecto a GitHub

Instagram descarga cada imagen desde una URL pública, por eso las imágenes van en un
repositorio **público**. Los posts se van a publicar igual, así que no se expone nada
privado. El token **nunca** va en el repositorio: va como secreto.

1. Creá el repositorio `nuvik-social` (público) y subí esta carpeta.
2. En el repositorio: **Settings → Secrets and variables → Actions**:
   - Pestaña **Secrets** → `IG_ACCESS_TOKEN` = el token.
   - Pestaña **Variables** → `IMAGE_BASE_URL` = `https://raw.githubusercontent.com/TU_USUARIO/nuvik-social/main/`
3. Poné la misma `IMAGE_BASE_URL` en tu `.env` y corré otra vez `npm run verificar`:
   tiene que decir que la imagen de prueba responde `200 image/jpeg`.
4. En la pestaña **Actions**, habilitá los workflows si GitHub lo pide.

Listo: desde ahí, cada post sale solo en su fecha.

## Uso diario

| Quiero… | Comando |
| --- | --- |
| Ver qué está programado y qué ya salió | `npm run estado` |
| Revisar todo sin publicar nada | `npm run simular` |
| Publicar ya lo que está en fecha | `npm run publicar` |
| Publicar un post puntual | `node --env-file=.env src/cli.ts publicar --id post4 --confirmar` |
| Forzar la publicación desde GitHub | Actions → *Publicar en Instagram* → **Run workflow** |
| Regenerar las imágenes tras cambiar un diseño | `npm run render` |

**Agregar un post nuevo:** poné la imagen JPEG en `posts/img/`, sumá una entrada a
`posts/calendario.json` con `id`, `fecha` (formato `2026-12-20T18:00:00-03:00`),
`imagen` y `texto`, corré `npm run simular` y subí los cambios a GitHub.

## Renovar el token (cada 50 días aprox.)

El token vence a los 60 días. Antes de eso:

```bash
npm run renovar-token
```

Copiá el token nuevo en tu `.env` y en el secreto `IG_ACCESS_TOKEN` de GitHub.
Si se te pasa la fecha, generá uno nuevo como en el paso 1.6.

## Límites y cosas que la API no hace

- Solo imágenes **JPEG**. Los carruseles, reels e historias necesitan otro tipo de
  publicación (se puede agregar más adelante).
- Meta limita la cantidad de publicaciones por cuenta cada 24 h; `npm run verificar` muestra el uso.
- La **foto de perfil** no se puede cambiar por API: se sube una vez desde la app de Instagram.
- Una vez publicado, el texto se puede editar desde Instagram, pero no la imagen.
