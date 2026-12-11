export interface LinkedInOAuthPayload {
  sub: string;
  name?: string;
  givenName?: string;
  familyName?: string;
  email?: string;
  emailVerified?: boolean;
  picture?: string;
  profileUrl?: string;
  connectedAt: string;
}

export const LINKEDIN_ERROR_MESSAGES: Record<string, string> = {
  missing_config:
    'Faltan las credenciales de LinkedIn OAuth en el servidor para conectar tu cuenta.',
  invalid_state:
    'La validación de seguridad OAuth (state) expiró o no coincide. Intenta conectar nuevamente.',
  user_cancelled_login:
    'Cancelaste el inicio de sesión en LinkedIn.',
  user_cancelled_authorize:
    'Cancelaste la autorización de permisos en LinkedIn.',
  access_denied:
    'No se concedieron permisos en LinkedIn para vincular tu perfil.',
  token_exchange_failed:
    'LinkedIn rechazó el intercambio del código de autorización. Intenta nuevamente.',
  userinfo_failed:
    'No fue posible leer tu perfil desde LinkedIn (/v2/userinfo).',
  invalid_userinfo:
    'LinkedIn devolvió una respuesta incompleta de identidad.',
  network_error:
    'Error de comunicación con los servidores de LinkedIn. Intenta nuevamente en unos segundos.',
  invalid_result:
    'No se pudo validar el resultado de la conexión con LinkedIn. Intenta conectar nuevamente.',
};
