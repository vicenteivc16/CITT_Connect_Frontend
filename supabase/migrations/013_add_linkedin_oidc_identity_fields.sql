-- Migration 013: Add LinkedIn OpenID Connect identity fields to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS linkedin_name TEXT,
ADD COLUMN IF NOT EXISTS linkedin_email TEXT,
ADD COLUMN IF NOT EXISTS linkedin_email_verified BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.profiles.linkedin_name IS 'Member full name returned by LinkedIn OpenID Connect (/v2/userinfo)';
COMMENT ON COLUMN public.profiles.linkedin_email IS 'Member email returned by LinkedIn OpenID Connect (/v2/userinfo)';
COMMENT ON COLUMN public.profiles.linkedin_email_verified IS 'Email verification status returned by LinkedIn OpenID Connect';
