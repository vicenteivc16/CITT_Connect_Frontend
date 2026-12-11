import { NextRequest, NextResponse } from 'next/server';
import { verifyOAuthPayload } from '@/lib/linkedin-server';

export const dynamic = 'force-dynamic';

/**
 * Consume una única vez la cookie HttpOnly firmada con HMAC-SHA256 generada en /api/linkedin/callback.
 * Evita que el cliente pueda falsificar `linkedinVerified` o datos de perfil vía DevTools.
 */
export async function GET(request: NextRequest) {
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  const signedToken = request.cookies.get('citt_li_oauth_result')?.value;
  const isProd = process.env.NODE_ENV === 'production';

  const clearCookie = (res: NextResponse) => {
    res.cookies.set('citt_li_oauth_result', '', {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return res;
  };

  if (!clientSecret || !signedToken) {
    return clearCookie(
      NextResponse.json({ ok: false, error: 'invalid_result' }, { status: 400 })
    );
  }

  const payload = verifyOAuthPayload(signedToken, clientSecret);
  if (!payload) {
    return clearCookie(
      NextResponse.json({ ok: false, error: 'invalid_result' }, { status: 401 })
    );
  }

  return clearCookie(
    NextResponse.json(
      { ok: true, payload },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  );
}
