import { NextRequest, NextResponse } from 'next/server';
import { LinkedInOAuthPayload } from '@/lib/linkedin';
import {
  isAllowedLinkedInUrl,
  safeTimingEqual,
  sanitizeReturnTo,
  signOAuthPayload,
} from '@/lib/linkedin-server';

export const dynamic = 'force-dynamic';

interface LinkedInTokenResponse {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  id_token?: string;
  error?: string;
  error_description?: string;
}

interface LinkedInUserInfoResponse {
  sub?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email?: string;
  email_verified?: boolean;
}

interface LinkedInIdentityMeResponse {
  id?: string;
  basicInfo?: {
    profileUrl?: string;
    primaryEmailAddress?: string;
    profilePicture?: {
      croppedImage?: {
        downloadUrl?: string;
      };
    };
  };
}

const KNOWN_LINKEDIN_ERROR_CODES = new Set([
  'user_cancelled_login',
  'user_cancelled_authorize',
  'access_denied',
]);

async function safeParseJson<T>(res: Response): Promise<T | null> {
  try {
    const raw = await res.text();
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Paso 3 & 4 del flujo oficial OAuth 2.0 + OpenID Connect de LinkedIn.
 * Intercambia el `code` en POST https://www.linkedin.com/oauth/v2/accessToken
 * y consulta GET https://api.linkedin.com/v2/userinfo (y opcionalmente /rest/identityMe).
 * Firma el resultado con HMAC-SHA256 en cookie HttpOnly de consumo único vía /api/linkedin/result.
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const isProd = process.env.NODE_ENV === 'production';

  const safeReturnTo = sanitizeReturnTo(
    request.cookies.get('citt_li_oauth_return')?.value,
    origin
  );

  const buildRedirect = (params: Record<string, string>) => {
    const target = new URL(safeReturnTo, origin);
    Object.entries(params).forEach(([k, v]) => target.searchParams.set(k, v));
    return target;
  };

  const expireCookie = (res: NextResponse, name: string) => {
    res.cookies.set(name, '', {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  };

  const clearAllOAuthCookies = (res: NextResponse, clearResult = false) => {
    expireCookie(res, 'citt_li_oauth_state');
    expireCookie(res, 'citt_li_oauth_return');
    if (clearResult) expireCookie(res, 'citt_li_oauth_result');
    return res;
  };

  const state = request.nextUrl.searchParams.get('state');
  const expectedState = request.cookies.get('citt_li_oauth_state')?.value;

  // Validar CSRF `state` en tiempo constante ANTES de procesar tanto `error` como `code`
  if (!state || !expectedState || !safeTimingEqual(state, expectedState)) {
    return clearAllOAuthCookies(
      NextResponse.redirect(buildRedirect({ linkedin_error: 'invalid_state' })),
      true
    );
  }

  const errorParam = request.nextUrl.searchParams.get('error');
  if (errorParam) {
    const safeErrorCode = KNOWN_LINKEDIN_ERROR_CODES.has(errorParam)
      ? errorParam
      : 'access_denied';
    return clearAllOAuthCookies(
      NextResponse.redirect(buildRedirect({ linkedin_error: safeErrorCode })),
      true
    );
  }

  const code = request.nextUrl.searchParams.get('code');
  if (!code) {
    return clearAllOAuthCookies(
      NextResponse.redirect(buildRedirect({ linkedin_error: 'invalid_state' })),
      true
    );
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return clearAllOAuthCookies(
      NextResponse.redirect(buildRedirect({ linkedin_error: 'missing_config' })),
      true
    );
  }

  const redirectUri =
    process.env.LINKEDIN_REDIRECT_URI?.trim() ||
    `${origin}/api/linkedin/callback`;

  try {
    // 1. Exchange Authorization Code for Access Token
    const tokenBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    });

    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenBody.toString(),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });

    const tokenJson = await safeParseJson<LinkedInTokenResponse>(tokenRes);
    if (!tokenRes.ok || !tokenJson?.access_token) {
      return clearAllOAuthCookies(
        NextResponse.redirect(buildRedirect({ linkedin_error: 'token_exchange_failed' })),
        true
      );
    }

    // 2. Fetch Member Profile Details from official OIDC /v2/userinfo endpoint
    const userinfoRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });

    const userinfo = await safeParseJson<LinkedInUserInfoResponse>(userinfoRes);
    if (!userinfoRes.ok || !userinfo) {
      return clearAllOAuthCookies(
        NextResponse.redirect(buildRedirect({ linkedin_error: 'userinfo_failed' })),
        true
      );
    }

    if (typeof userinfo.sub !== 'string' || !userinfo.sub.trim()) {
      return clearAllOAuthCookies(
        NextResponse.redirect(buildRedirect({ linkedin_error: 'invalid_userinfo' })),
        true
      );
    }

    let profileUrlFromVerified: string | undefined;
    let pictureFromVerified: string | undefined;

    // 3. Opcional: Si la app tiene Verified on LinkedIn (/rest/identityMe), enriquecer con profileUrl
    if (process.env.LINKEDIN_USE_VERIFIED_API === 'true') {
      try {
        const apiVersion = process.env.LINKEDIN_API_VERSION?.trim() || '202510';
        const identityRes = await fetch('https://api.linkedin.com/rest/identityMe', {
          headers: {
            Authorization: `Bearer ${tokenJson.access_token}`,
            'LinkedIn-Version': apiVersion,
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(10_000),
        });
        if (identityRes.ok) {
          const identityData = await safeParseJson<LinkedInIdentityMeResponse>(identityRes);
          profileUrlFromVerified = identityData?.basicInfo?.profileUrl;
          pictureFromVerified =
            identityData?.basicInfo?.profilePicture?.croppedImage?.downloadUrl;
        }
      } catch {
        // Fallback silencioso a OIDC /v2/userinfo
      }
    }

    const safePicture = isAllowedLinkedInUrl(
      pictureFromVerified || userinfo.picture,
      ['licdn.com', 'linkedin.com']
    );
    const safeProfileUrl = isAllowedLinkedInUrl(profileUrlFromVerified, [
      'linkedin.com',
    ]);

    const payload: LinkedInOAuthPayload = {
      sub: userinfo.sub.trim(),
      name: userinfo.name?.trim() || undefined,
      givenName: userinfo.given_name?.trim() || undefined,
      familyName: userinfo.family_name?.trim() || undefined,
      email: userinfo.email?.trim() || undefined,
      emailVerified: Boolean(userinfo.email_verified),
      picture: safePicture,
      profileUrl: safeProfileUrl,
      connectedAt: new Date().toISOString(),
    };

    const signedToken = signOAuthPayload(payload, clientSecret);

    const response = NextResponse.redirect(buildRedirect({ linkedin_connected: '1' }));
    clearAllOAuthCookies(response, false);

    // Cookie HttpOnly firmada con HMAC-SHA256; el cliente la consume una sola vez vía GET /api/linkedin/result
    response.cookies.set('citt_li_oauth_result', signedToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 180,
    });

    return response;
  } catch (err) {
    console.error('[LinkedIn OAuth Callback Error]', {
      name: err instanceof Error ? err.name : 'UnknownError',
      message: err instanceof Error ? err.message : String(err),
    });
    return clearAllOAuthCookies(
      NextResponse.redirect(buildRedirect({ linkedin_error: 'network_error' })),
      true
    );
  }
}
