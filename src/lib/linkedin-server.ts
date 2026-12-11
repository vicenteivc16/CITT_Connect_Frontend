import crypto from 'crypto';
import type { LinkedInOAuthPayload } from './linkedin';

/**
 * Sanitiza `returnTo` para evitar Open Redirects (https://evil.com, //evil.com, /\evil.com)
 * y prevenir excepciones por URLs malformadas. Solo permite rutas relativas same-origin.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  origin: string,
  fallback = '/mi-perfil?tab=editar'
): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, origin);
    if (parsed.origin !== origin) return fallback;
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}

/**
 * Comparación en tiempo constante para tokens CSRF `state` y firmas HMAC.
 */
export function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Valida que una URL devuelta por LinkedIn sea HTTPS y pertenezca a dominios permitidos.
 */
export function isAllowedLinkedInUrl(
  rawUrl: string | undefined,
  allowedDomains: string[]
): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return undefined;
    const host = parsed.hostname.toLowerCase();
    const valid = allowedDomains.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
    return valid ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Firma un payload OAuth con HMAC-SHA256 para almacenarlo en cookie HttpOnly sin riesgo de falsificación.
 */
export function signOAuthPayload(
  payload: LinkedInOAuthPayload,
  secret: string
): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

/**
 * Verifica y decodifica una cookie firmada con HMAC-SHA256.
 */
export function verifyOAuthPayload(
  token: string | undefined,
  secret: string
): LinkedInOAuthPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');

  if (!safeTimingEqual(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as LinkedInOAuthPayload;
    if (!decoded || typeof decoded.sub !== 'string' || !decoded.sub.trim()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
