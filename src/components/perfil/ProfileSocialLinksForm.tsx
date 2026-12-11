'use client';

import React from 'react';

interface ProfileSocialLinksFormProps {
  phone?: string;
  linkedinUrl?: string;
  linkedinVerified?: boolean;
  githubUrl?: string;
  portfolioUrl?: string;
  instagramUrl?: string;
  onChangeField: (field: string, value: string) => void;
}

export function ProfileSocialLinksForm({
  phone,
  linkedinUrl,
  linkedinVerified,
  githubUrl,
  portfolioUrl,
  instagramUrl,
  onChangeField,
}: ProfileSocialLinksFormProps) {
  return (
    <div className="border-t border-theme pt-5">
      <h2 className="text-sm font-bold text-theme-primary">
        Perfil Profesional y Redes Sociales
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-phone" className="block text-xs text-theme-secondary">
            Teléfono Móvil (Para exportación vCard .vcf)
          </label>
          <input
            id="profile-phone"
            type="tel"
            value={phone || ''}
            onChange={(e) => onChangeField('phoneOptional', e.target.value)}
            placeholder="+56 9 1234 5678"
            className="mt-1 w-full rounded-xl border border-theme bg-theme-elevated px-3 py-2 text-xs text-theme-primary focus:border-[#FFB800] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="profile-linkedin-url" className="block text-xs text-theme-secondary">
              URL Pública de LinkedIn (Opcional)
            </label>
            {linkedinVerified && (
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                OAuth activo
              </span>
            )}
          </div>
          <input
            id="profile-linkedin-url"
            type="url"
            value={linkedinUrl || ''}
            onChange={(e) => onChangeField('linkedinUrl', e.target.value)}
            placeholder="https://linkedin.com/in/tu-perfil"
            className="mt-1 w-full rounded-xl border border-theme bg-theme-elevated px-3 py-2 text-xs text-theme-primary focus:border-[#FFB800] focus:outline-none"
          />
          <p className="mt-1 text-[10px] text-theme-secondary">
            Enlace directo a tu perfil público; independiente de la conexión OAuth superior.
          </p>
        </div>

        <div>
          <label htmlFor="profile-github-url" className="block text-xs text-theme-secondary">
            URL de GitHub
          </label>
          <input
            id="profile-github-url"
            type="url"
            value={githubUrl || ''}
            onChange={(e) => onChangeField('githubUrl', e.target.value)}
            placeholder="https://github.com/tu-usuario"
            className="mt-1 w-full rounded-xl border border-theme bg-theme-elevated px-3 py-2 text-xs text-theme-primary focus:border-[#FFB800] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="profile-portfolio-url" className="block text-xs text-theme-secondary">
            Portafolio o Sitio Web
          </label>
          <input
            id="profile-portfolio-url"
            type="url"
            value={portfolioUrl || ''}
            onChange={(e) => onChangeField('portfolioUrl', e.target.value)}
            placeholder="https://miportafolio.cl"
            className="mt-1 w-full rounded-xl border border-theme bg-theme-elevated px-3 py-2 text-xs text-theme-primary focus:border-[#FFB800] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="profile-instagram-url" className="block text-xs text-theme-secondary">
            Instagram u Otra Red Social
          </label>
          <input
            id="profile-instagram-url"
            type="url"
            value={instagramUrl || ''}
            onChange={(e) => onChangeField('instagramUrl', e.target.value)}
            placeholder="https://instagram.com/tu-usuario"
            className="mt-1 w-full rounded-xl border border-theme bg-theme-elevated px-3 py-2 text-xs text-theme-primary focus:border-[#FFB800] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
