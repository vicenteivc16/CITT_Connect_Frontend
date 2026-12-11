import { supabase, isSupabaseConfigured } from './client';
import { CittMemberProfile, CittRole } from '@/types/citt';

export async function getSupabaseProfiles(): Promise<CittMemberProfile[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data) {
      console.error('Error fetching profiles:', error?.message);
      return [];
    }

    return data.map((row) => ({
      id: row.id,
      username: row.username,
      fullName: row.full_name,
      email: row.email,
      careerTitle: row.career_title,
      currentOccupation: row.current_occupation,
      specialties: row.specialties || [],
      bio: row.bio || '',
      role: row.role,
      campusSlug: row.campus_slug,
      schoolSlug: row.school_slug,
      avatarUrl: row.avatar_url ?? undefined,
      bannerUrl: row.banner_url ?? undefined,
      academicTrack: row.academic_track ?? undefined,
      achievements: row.achievements || [],
      partnerOrganization: row.partner_organization ?? undefined,
      representedCareerInfo: row.represented_career_info ?? undefined,
      linkedinUrl: row.linkedin_url ?? undefined,
      linkedinId: row.linkedin_id ?? undefined,
      linkedinName: row.linkedin_name ?? undefined,
      linkedinEmail: row.linkedin_email ?? undefined,
      linkedinEmailVerified:
        typeof row.linkedin_email_verified === 'boolean'
          ? row.linkedin_email_verified
          : undefined,
      linkedinAvatarUrl: row.linkedin_avatar_url ?? undefined,
      linkedinHeadline: row.linkedin_headline ?? undefined,
      linkedinSyncAvatar: row.linkedin_sync_avatar ?? false,
      linkedinVerified: row.linkedin_verified ?? false,
      linkedinPosts: Array.isArray(row.linkedin_posts) ? row.linkedin_posts : [],
      githubUrl: row.github_url ?? undefined,
      portfolioUrl: row.portfolio_url ?? undefined,
      instagramUrl: row.instagram_url ?? undefined,
      phoneOptional: row.phone_optional ?? undefined,
      isOpenToCollaborate: row.is_open_to_collaborate ?? true,
      isVerified: row.is_verified ?? true,
    }));
  } catch (err) {
    console.error('Exception fetching profiles:', err);
    return [];
  }
}

export async function updateSupabaseProfileRole(username: string, newRole: CittRole): Promise<boolean> {
  if (!isSupabaseConfigured) return false;

  try {
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('username', username);
    return !error;
  } catch {
    return false;
  }
}

export async function updateSupabaseProfileCampus(username: string, newCampusSlug: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;

  try {
    const { error } = await supabase
      .from('profiles')
      .update({ campus_slug: newCampusSlug, updated_at: new Date().toISOString() })
      .eq('username', username);
    return !error;
  } catch {
    return false;
  }
}

export async function toggleSupabaseProfileVerification(username: string, isVerified: boolean): Promise<boolean> {
  if (!isSupabaseConfigured) return false;

  try {
    const { error } = await supabase
      .from('profiles')
      .update({ is_verified: isVerified, updated_at: new Date().toISOString() })
      .eq('username', username);
    return !error;
  } catch {
    return false;
  }
}

export async function updateSupabaseProfile(
  profile: CittMemberProfile
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: true };
  }

  try {
    const basePayload = {
      full_name: profile.fullName,
      career_title: profile.careerTitle,
      current_occupation: profile.currentOccupation,
      specialties: profile.specialties,
      bio: profile.bio,
      campus_slug: profile.campusSlug,
      school_slug: profile.schoolSlug,
      avatar_url: profile.avatarUrl ?? null,
      banner_url: profile.bannerUrl ?? null,
      academic_track: profile.academicTrack ?? null,
      achievements: profile.achievements || [],
      partner_organization: profile.partnerOrganization ?? null,
      represented_career_info: profile.representedCareerInfo ?? null,
      linkedin_url: profile.linkedinUrl || null,
      linkedin_id: profile.linkedinId ?? null,
      linkedin_avatar_url: profile.linkedinAvatarUrl ?? null,
      linkedin_headline: profile.linkedinHeadline ?? null,
      linkedin_sync_avatar: profile.linkedinSyncAvatar ?? false,
      linkedin_verified: profile.linkedinVerified ?? false,
      linkedin_posts: profile.linkedinPosts || [],
      github_url: profile.githubUrl || null,
      portfolio_url: profile.portfolioUrl || null,
      instagram_url: profile.instagramUrl || null,
      phone_optional: profile.phoneOptional || null,
      is_open_to_collaborate: profile.isOpenToCollaborate ?? true,
      updated_at: new Date().toISOString(),
    };

    const fullPayload = {
      ...basePayload,
      linkedin_name: profile.linkedinName ?? null,
      linkedin_email: profile.linkedinEmail ?? null,
      linkedin_email_verified: profile.linkedinEmailVerified ?? false,
    };

    let { data, error } = await supabase
      .from('profiles')
      .update(fullPayload)
      .eq('username', profile.username)
      .select('username');

    // Fallback seguro si la migración 013 aún no se ha aplicado en la BD remota
    if (error && /linkedin_name|linkedin_email/i.test(error.message)) {
      const retry = await supabase
        .from('profiles')
        .update(basePayload)
        .eq('username', profile.username)
        .select('username');
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      console.warn('Supabase update profile error:', error.message);
      return { success: false, error: error.message };
    }
    if (!data || data.length === 0) {
      console.warn('Supabase update profile: 0 rows updated for', profile.username);
      return { success: false, error: 'Perfil no encontrado o sin permisos para actualizar' };
    }
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error)?.message || 'Error de red' };
  }
}
