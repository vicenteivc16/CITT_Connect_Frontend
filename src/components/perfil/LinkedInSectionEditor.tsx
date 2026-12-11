'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Linkedin,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Copy,
  Check,
  KeyRound,
  Mail,
  UserCheck,
  Image as ImageIcon,
} from 'lucide-react';
import { CittMemberProfile } from '@/types/citt';
import {
  LINKEDIN_ERROR_MESSAGES,
  LinkedInOAuthPayload,
} from '@/lib/linkedin';

interface LinkedInSectionEditorProps {
  profile: CittMemberProfile;
  onSaveInstant: (updated: Partial<CittMemberProfile>) => void;
}

interface LinkedInConfigStatus {
  configured: boolean;
  redirectUri: string;
  mode: 'oidc' | 'verified';
  scopes: string[];
}

export function LinkedInSectionEditor({
  profile,
  onSaveInstant,
}: LinkedInSectionEditorProps) {
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [justSavedNotice, setJustSavedNotice] = useState<string | null>(null);
  const [configStatus, setConfigStatus] = useState<LinkedInConfigStatus | null>(null);
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  const callbackProcessedRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveInstantRef = useRef(onSaveInstant);
  const profileRef = useRef(profile);

  useEffect(() => {
    onSaveInstantRef.current = onSaveInstant;
    profileRef.current = profile;
  }, [onSaveInstant, profile]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showInstantNotification = (msg: string) => {
    setJustSavedNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setJustSavedNotice(null), 4500);
  };

  // 1. Verificar estado de configuración OAuth en el servidor (sin exponer secretos)
  useEffect(() => {
    let active = true;
    fetch('/api/linkedin/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LinkedInConfigStatus | null) => {
        if (active && data) setConfigStatus(data);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, []);

  // 2. Procesar retorno real desde /api/linkedin/callback vía endpoint HttpOnly firmado
  useEffect(() => {
    if (typeof window === 'undefined' || callbackProcessedRef.current) return;
    if (profile.id === 'guest') return;

    const params = new URLSearchParams(window.location.search);
    const connected = params.get('linkedin_connected');
    const errorCode = params.get('linkedin_error');

    const cleanUrlParams = () => {
      params.delete('linkedin_connected');
      params.delete('linkedin_error');
      params.delete('linkedin_error_desc');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    };

    if (errorCode) {
      callbackProcessedRef.current = true;
      setOauthError(
        LINKEDIN_ERROR_MESSAGES[errorCode] ||
          'No se pudo completar la autorización con LinkedIn. Intenta nuevamente.'
      );
      cleanUrlParams();
      return;
    }

    if (connected === '1') {
      callbackProcessedRef.current = true;
      cleanUrlParams();

      fetch('/api/linkedin/result', { cache: 'no-store' })
        .then(async (res) => {
          const data = (await res.json().catch(() => null)) as
            | { ok?: boolean; payload?: LinkedInOAuthPayload; error?: string }
            | null;

          if (!res.ok || !data?.ok || !data.payload) {
            setOauthError(LINKEDIN_ERROR_MESSAGES.invalid_result);
            return;
          }

          const payload = data.payload;
          const current = profileRef.current;
          const realPicture = payload.picture?.trim();
          const realName =
            payload.name?.trim() ||
            [payload.givenName, payload.familyName].filter(Boolean).join(' ').trim() ||
            undefined;
          const realEmail = payload.email?.trim() || undefined;
          const emailVerified = Boolean(payload.emailVerified);

          const patch: Partial<CittMemberProfile> = {
            linkedinId: `urn:li:person:${payload.sub}`,
            linkedinVerified: true,
            linkedinName: realName,
            linkedinEmail: realEmail,
            linkedinEmailVerified: emailVerified,
            ...(realName ? { fullName: realName } : {}),
            ...(realPicture
              ? {
                  linkedinAvatarUrl: realPicture,
                  linkedinSyncAvatar: true,
                  avatarUrl: realPicture,
                }
              : {}),
            ...(payload.profileUrl ? { linkedinUrl: payload.profileUrl } : {}),
          };

          onSaveInstantRef.current(patch);

          const emailLabel = realEmail
            ? emailVerified
              ? 'correo verificado'
              : 'correo'
            : null;
          const syncedParts = [
            realPicture ? 'foto' : null,
            realName ? 'nombre' : null,
            emailLabel,
          ].filter(Boolean);

          showInstantNotification(
            `¡Cuenta de LinkedIn conectada como ${realName || current.fullName}!${
              syncedParts.length > 0 ? ` (${syncedParts.join(', ')} sincronizados).` : ''
            }`
          );
        })
        .catch(() => {
          setOauthError(LINKEDIN_ERROR_MESSAGES.network_error);
        });
    }
  }, [profile.id]);

  const handleConnectLinkedIn = () => {
    setOauthError(null);
    setIsConnecting(true);
    const encodedReturn = encodeURIComponent('/mi-perfil?tab=editar');
    window.location.href = `/api/linkedin/connect?returnTo=${encodedReturn}`;
  };

  const handleDisconnectLinkedIn = () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        '¿Deseas desvincular tu cuenta de LinkedIn de tu perfil CITT Connect?'
      )
    ) {
      return;
    }

    const shouldClearAvatar =
      Boolean(profile.linkedinAvatarUrl) &&
      profile.avatarUrl === profile.linkedinAvatarUrl;

    const patch: Partial<CittMemberProfile> = {
      linkedinVerified: false,
      linkedinId: undefined,
      linkedinName: undefined,
      linkedinEmail: undefined,
      linkedinEmailVerified: false,
      linkedinAvatarUrl: undefined,
      linkedinHeadline: undefined,
      linkedinSyncAvatar: false,
      ...(shouldClearAvatar ? { avatarUrl: undefined } : {}),
    };
    onSaveInstant(patch);
    showInstantNotification('Cuenta de LinkedIn desvinculada correctamente.');
  };

  const handleToggleSyncAvatar = () => {
    if (!profile.linkedinAvatarUrl) return;
    const nextSync = !profile.linkedinSyncAvatar;
    const shouldClearAvatar =
      !nextSync && profile.avatarUrl === profile.linkedinAvatarUrl;

    const patch: Partial<CittMemberProfile> = {
      linkedinSyncAvatar: nextSync,
      ...(nextSync
        ? { avatarUrl: profile.linkedinAvatarUrl }
        : shouldClearAvatar
        ? { avatarUrl: undefined }
        : {}),
    };
    onSaveInstant(patch);
    showInstantNotification(
      nextSync
        ? 'Foto oficial de LinkedIn aplicada a tu credencial CITT.'
        : 'Foto de LinkedIn retirada de tu credencial CITT.'
    );
  };

  const handleApplyLinkedInName = () => {
    if (!profile.linkedinName) return;
    onSaveInstant({ fullName: profile.linkedinName });
    showInstantNotification('Nombre oficial de LinkedIn aplicado a tu credencial CITT.');
  };

  const handleCopyRedirectUri = () => {
    if (!configStatus?.redirectUri) return;
    navigator.clipboard.writeText(configStatus.redirectUri);
    setCopiedRedirect(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedRedirect(false), 2000);
  };

  const isOAuthConfigured = configStatus?.configured ?? false;
  const isDevEnv = process.env.NODE_ENV !== 'production';

  return (
    <div className="space-y-4 border-t border-theme pt-5">
      {/* Feedback Toast */}
      {justSavedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-3.5 text-xs font-bold text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{justSavedNotice}</span>
        </div>
      )}

      {/* Error OAuth */}
      {oauthError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs font-medium text-red-700 dark:text-red-400"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{oauthError}</span>
        </div>
      )}

      {/* Tarjeta integrada sin sombra duplicada */}
      <div className="space-y-4 rounded-2xl border border-theme bg-theme-subtle p-4 sm:p-5">
        {/* Cabecera Principal */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A66C2] text-white shadow-sm">
              <Linkedin className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="flex flex-wrap items-center gap-2 text-sm font-black text-theme-primary">
                <span>Cuenta de LinkedIn</span>
                {profile.linkedinVerified && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Conectada
                  </span>
                )}
              </h3>
              <p className="mt-0.5 text-xs text-theme-secondary">
                Conecta tu cuenta de LinkedIn para sincronizar automáticamente tu foto real, nombre completo y correo verificado.
              </p>
            </div>
          </div>

          {/* Botón de Acción */}
          {!profile.linkedinVerified ? (
            <button
              type="button"
              onClick={handleConnectLinkedIn}
              disabled={isConnecting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0A66C2] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#004182] active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800]"
            >
              <Linkedin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isConnecting ? 'Redirigiendo a LinkedIn...' : 'Conectar con LinkedIn'}
              </span>
            </button>
          ) : (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleConnectLinkedIn}
                disabled={isConnecting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-theme-elevated px-3 py-2 text-xs font-bold text-theme-primary transition hover:border-[#0A66C2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800]"
                title="Volver a importar foto, nombre y correo desde LinkedIn"
              >
                <RefreshCw
                  className="h-3.5 w-3.5 shrink-0 text-[#0A66C2] dark:text-[#60A5FA]"
                  aria-hidden="true"
                />
                <span>Re-sincronizar</span>
              </button>
              <button
                type="button"
                onClick={handleDisconnectLinkedIn}
                className="rounded-xl px-3 py-2 text-xs font-bold text-theme-secondary transition-colors hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800]"
              >
                Desvincular
              </button>
            </div>
          )}
        </div>

        {/* Banner de Configuración OAuth (solo en entorno local de desarrollo si faltan claves) */}
        {isDevEnv && configStatus && !isOAuthConfigured && (
          <div className="space-y-2.5 rounded-xl border border-[#FFB800]/30 bg-[#FFB800]/10 p-3.5 text-xs">
            <div className="flex items-start gap-2 font-bold text-theme-primary">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB800]" aria-hidden="true" />
              <span>Configuración pendiente de LinkedIn Developer Portal</span>
            </div>
            <p className="leading-relaxed text-theme-secondary">
              Configura{' '}
              <code className="rounded bg-theme-elevated px-1.5 py-0.5 font-mono text-[11px] text-theme-primary">
                LINKEDIN_CLIENT_ID
              </code>{' '}
              y{' '}
              <code className="rounded bg-theme-elevated px-1.5 py-0.5 font-mono text-[11px] text-theme-primary">
                LINKEDIN_CLIENT_SECRET
              </code>{' '}
              en <code className="font-mono text-[11px]">.env.local</code> y registra esta Redirect URL:
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 truncate rounded-xl border border-theme bg-theme-surface px-3 py-2 font-mono text-[11px] text-theme-primary">
                {configStatus.redirectUri}
              </code>
              <button
                type="button"
                onClick={handleCopyRedirectUri}
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-theme bg-theme-surface px-3 py-2 text-[11px] font-bold text-theme-primary hover:border-[#FFB800] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800]"
              >
                {copiedRedirect ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Resumen de Datos Reales Importados desde LinkedIn OpenID Connect */}
        {profile.linkedinVerified && (
          <div className="space-y-3 rounded-xl border border-theme bg-theme-surface p-3.5 sm:p-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {profile.linkedinAvatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.linkedinAvatarUrl}
                  alt={profile.linkedinName || 'Foto de Perfil de LinkedIn'}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-xl border-2 border-[#0A66C2] object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#0A66C2]/40 bg-[#0A66C2]/10 text-[#0A66C2] dark:text-[#60A5FA]">
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-black text-theme-primary">
                  <UserCheck
                    className="h-4 w-4 shrink-0 text-[#0A66C2] dark:text-[#60A5FA]"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {profile.linkedinName || profile.fullName}
                  </span>
                </div>

                {profile.linkedinEmail && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-theme-secondary">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="break-all sm:truncate">{profile.linkedinEmail}</span>
                    </span>
                    {profile.linkedinEmailVerified ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Email verificado
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-400">
                        Email sin verificar
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Fila dedicada de acciones de sincronización para evitar truncados */}
            {(profile.linkedinAvatarUrl ||
              (profile.linkedinName && profile.linkedinName !== profile.fullName)) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-theme pt-3">
                {profile.linkedinAvatarUrl && (
                  <button
                    type="button"
                    aria-pressed={Boolean(profile.linkedinSyncAvatar)}
                    onClick={handleToggleSyncAvatar}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800] ${
                      profile.linkedinSyncAvatar
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'border border-theme bg-theme-elevated text-theme-primary hover:border-[#0A66C2]'
                    }`}
                  >
                    {profile.linkedinSyncAvatar && (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {profile.linkedinSyncAvatar ? 'Foto en Credencial' : 'Usar esta foto'}
                    </span>
                  </button>
                )}

                {profile.linkedinName && profile.linkedinName !== profile.fullName && (
                  <button
                    type="button"
                    onClick={handleApplyLinkedInName}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-theme-elevated px-3.5 py-2 text-xs font-bold text-theme-primary transition hover:border-[#0A66C2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800]"
                  >
                    <span>Usar este nombre</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
