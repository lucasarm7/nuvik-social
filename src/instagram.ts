// Cliente mínimo de la API de Instagram (Instagram API with Instagram Login).
// Docs: https://developers.facebook.com/docs/instagram-platform/content-publishing
// Flujo de publicación: crear contenedor (media) → esperar FINISHED → publicar (media_publish).

export type IgConfig = {
  token: string;
  /** Ej. "v23.0". Vacío = sin versión (Meta usa la versión por defecto de la app). */
  apiVersion?: string;
};

export class InstagramError extends Error {
  status: number;
  details: unknown;
  constructor(message: string, status: number, details: unknown) {
    super(message);
    this.name = 'InstagramError';
    this.status = status;
    this.details = details;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createClient({ token, apiVersion }: IgConfig) {
  const base = `https://graph.instagram.com${apiVersion ? `/${apiVersion}` : ''}`;

  async function call<T>(
    method: 'GET' | 'POST',
    path: string,
    params: Record<string, string> = {},
  ): Promise<T> {
    const all = new URLSearchParams({ ...params, access_token: token });
    const url = method === 'GET' ? `${base}${path}?${all}` : `${base}${path}`;
    const res = await fetch(url, {
      method,
      ...(method === 'POST'
        ? { body: all, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        : {}),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    if (!res.ok || data.error) {
      // Nunca incluimos la URL en el error: en los GET lleva el token.
      throw new InstagramError(
        `Instagram respondió ${res.status} en ${method} ${path}: ${data.error?.message ?? 'error desconocido'}`,
        res.status,
        data.error,
      );
    }
    return data as T;
  }

  return {
    /** Datos de la cuenta dueña del token. */
    me: () => call<{ user_id: string; username: string }>('GET', '/me', { fields: 'user_id,username' }),

    /** Cuántas publicaciones se hicieron en las últimas 24 h (Meta pone un límite diario). */
    publishingLimit: (userId: string) =>
      call<{ data: { quota_usage: number; config?: { quota_total: number } }[] }>(
        'GET',
        `/${userId}/content_publishing_limit`,
        { fields: 'quota_usage,config' },
      ),

    /** Publica una imagen (JPEG en una URL pública) con su texto. Devuelve id y enlace. */
    async publishImage(userId: string, imageUrl: string, caption: string) {
      const container = await call<{ id: string }>('POST', `/${userId}/media`, {
        image_url: imageUrl,
        caption,
      });

      // Meta descarga y procesa la imagen; esperamos a que el contenedor esté listo.
      for (let i = 0; i < 20; i++) {
        const { status_code } = await call<{ status_code: string }>('GET', `/${container.id}`, {
          fields: 'status_code',
        });
        if (status_code === 'FINISHED') break;
        if (status_code === 'ERROR' || status_code === 'EXPIRED') {
          throw new InstagramError(`El contenedor ${container.id} quedó en estado ${status_code}`, 0, {
            status_code,
          });
        }
        if (i === 19) throw new InstagramError('La imagen tardó demasiado en procesarse', 0, { status_code });
        await sleep(3000);
      }

      const media = await call<{ id: string }>('POST', `/${userId}/media_publish`, {
        creation_id: container.id,
      });
      const { permalink } = await call<{ permalink?: string }>('GET', `/${media.id}`, {
        fields: 'permalink',
      });
      return { mediaId: media.id, permalink: permalink ?? null };
    },

    /** Renueva un token de larga duración (dura 60 días; se puede renovar si tiene más de 24 h). */
    refreshToken: () =>
      call<{ access_token: string; expires_in: number }>('GET', '/refresh_access_token', {
        grant_type: 'ig_refresh_token',
      }),
  };
}
