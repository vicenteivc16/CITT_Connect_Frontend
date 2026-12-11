import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sanitizeReturnTo } from '@/lib/linkedin-server';

export const dynamic = 'force-dynamic';

/**
 * Paso 1 & 2 del flujo oficial OAuth 2.0 (3-legged) + OpenID Connect de LinkedIn.
 * Documentación oficial:
 * https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  const origin = request.nextUrl.origin;

  if (!clientId || !clientSecret) {
    const errorRedirect = new URL('/mi-perfil', origin);
    errorRedirect.searchParams.set('tab', 'editar');
    errorRedirect.searchParams.set('linkedin_error', 'missing_config');
    return NextResponse.redirect(errorRedirect);
  }

  const redirectUri =
    process.env.LINKEDIN_REDIRECT_URI?.trim() ||
    `${origin}/api/linkedin/callback`;

  const useVerifiedApi = process.env.LINKEDIN_USE_VERIFIED_API === 'true';
  const scopes = useVerifiedApi
    ? 'openid profile email r_profile_basicinfo'
    : 'openid profile email';

  const state = crypto.randomBytes(24).toString('hex');
  const safeReturnTo = sanitizeReturnTo(
    request.nextUrl.searchParams.get('returnTo'),
    origin
  );

  const authUrl = new URL('https://www.linkedin.com/oauth/v2/authorization');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('scope', scopes);

  const response = NextResponse.redirect(authUrl.toString());

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 600, // 10 minutos
  };

  response.cookies.set('citt_li_oauth_state', state, cookieOptions);
  response.cookies.set('citt_li_oauth_return', safeReturnTo, cookieOptions);

  return response;
}
