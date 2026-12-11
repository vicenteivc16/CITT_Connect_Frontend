import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Informa al frontend si las credenciales OAuth 2.0 de LinkedIn (OpenID Connect)
 * están configuradas en el entorno del servidor, sin exponer ningún secreto.
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  const configured = Boolean(clientId && clientSecret);

  const origin = request.nextUrl.origin;
  const redirectUri =
    process.env.LINKEDIN_REDIRECT_URI?.trim() ||
    `${origin}/api/linkedin/callback`;

  const useVerifiedApi = process.env.LINKEDIN_USE_VERIFIED_API === 'true';

  return NextResponse.json({
    configured,
    redirectUri,
    mode: useVerifiedApi ? 'verified' : 'oidc',
    scopes: useVerifiedApi
      ? ['openid', 'profile', 'email', 'r_profile_basicinfo']
      : ['openid', 'profile', 'email'],
  });
}
