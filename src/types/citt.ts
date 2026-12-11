export type CittRole =
  | 'personal_duoc'
  | 'lider_citt'
  | 'consejero_carrera'
  | 'usuario_citt'
  | 'partner'
  | 'dev';

export type DuocSchoolSlug =
  | 'informatica'
  | 'ingenieria'
  | 'diseno'
  | 'administracion'
  | 'comunicacion'
  | 'construccion'
  | 'salud'
  | 'gastronomia'
  | 'turismo';

export interface DuocSchool {
  slug: DuocSchoolSlug;
  name: string;
  shortName: string;
  cssClass: string;
  primaryHex: string;
  secondaryHex: string;
}

export interface CittCampus {
  slug: string;
  name: string;
  shortName: string;
  region: string;
}

export interface CittBannerPreset {
  id: string;
  label: string;
  category: string;
  imageUrl: string;
}

export interface LinkedInFeaturedPost {
  id: string;
  url: string;
  title?: string;
  summary?: string;
  publishedAt?: string;
  authorName?: string;
}

export interface CittMemberProfile {
  id: string;
  username: string;
  fullName: string;
  email: string;
  careerTitle: string;
  currentOccupation: string;
  specialties: string[];
  bio: string;
  role: CittRole;
  campusSlug: string;
  schoolSlug: DuocSchoolSlug;
  linkedinUrl?: string;
  linkedinId?: string;
  linkedinName?: string;
  linkedinEmail?: string;
  linkedinEmailVerified?: boolean;
  linkedinAvatarUrl?: string;
  linkedinHeadline?: string;
  linkedinSyncAvatar?: boolean;
  linkedinVerified?: boolean;
  linkedinPosts?: LinkedInFeaturedPost[];
  githubUrl?: string;
  portfolioUrl?: string;
  instagramUrl?: string;
  otherSocialLabel?: string;
  otherSocialUrl?: string;
  phoneOptional?: string;
  partnerOrganization?: string;
  representedCareerInfo?: string;
  isOpenToCollaborate: boolean;
  isVerified: boolean;
  avatarUrl?: string;
  bannerUrl?: string;
  academicTrack?: string;
  achievements?: string[];
}

export type ProjectApplicationMode = 'direct' | 'form';

export interface ProjectQuestion {
  id: string;
  question: string;
  placeholder?: string;
  required?: boolean;
}

export interface ProjectApplication {
  id: string;
  projectId: string;
  applicantUsername: string;
  applicantName: string;
  applicantEmail: string;
  applicantRole: CittRole;
  applicantCampusSlug: string;
  applicantSchoolSlug: DuocSchoolSlug;
  appliedAt: string;
  status: 'pending' | 'accepted' | 'rejected';
  answers?: Record<string, string>;
  note?: string;
}

export interface ProjectCollaborator {
  id: string;
  username: string;
  fullName: string;
  role: CittRole;
  roleInProject: string;
  campusSlug: string;
  schoolSlug: DuocSchoolSlug;
  avatarUrl?: string;
  organization?: string;
}

export type ProjectMaturityStage =
  | 'ideacion'
  | 'prototipado'
  | 'pruebas_campo'
  | 'transferencia';

export interface CittProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  status: 'idea' | 'en_desarrollo' | 'prototipo' | 'finalizado';
  leadUsername: string;
  leadName: string;
  leadRole: CittRole;
  originCampusSlug: string;
  schoolSlug: DuocSchoolSlug;
  lookingForCollaborators: boolean;
  neededSpecialties: string[];
  helpRequestDetails: string;
  repoUrl?: string;
  createdAt: string;
  readmeContent?: string;
  videoUrl?: string;
  coverImageUrl?: string;
  galleryImages?: string[];
  isFeatured?: boolean;
  featuredReason?: string;
  maturityStage?: ProjectMaturityStage;
  applicationMode?: ProjectApplicationMode;
  applicationQuestions?: ProjectQuestion[];
  applications?: ProjectApplication[];
  collaborators?: ProjectCollaborator[];
}

export interface CittFeedPost {
  id: string;
  authorUsername: string;
  authorName: string;
  authorRole: CittRole;
  authorOccupation: string;
  campusSlug: string;
  category:
    | 'noticia_citt'
    | 'evento_nacional'
    | 'oportunidad_partner'
    | 'puente_consejero'
    | 'pedir_ayuda';
  title: string;
  subtitle?: string;
  content: string;
  imageUrl?: string;
  actionLabel?: string;
  actionUrl?: string;
  createdAt: string;
  isLeadStory?: boolean;
  readTime?: string;
  status?: 'pending' | 'approved' | 'rejected';
}

export interface CittBlogArticle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  contentParagraphs: string[];
  coverImageUrl: string;
  authorName: string;
  authorRole: CittRole;
  authorAvatarUrl: string;
  campusSlug: string;
  schoolSlug: DuocSchoolSlug;
  readTime: string;
  publishedAt: string;
  featured?: boolean;
}

export interface CittPinterestPin {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  imageHeightClass: 'h-52' | 'h-64' | 'h-80' | 'h-96';
  tag: 'Robótica & IoT' | 'Ciberseguridad' | 'IA & Software' | 'Diseño & Fabricación 3D' | 'Comunidad Inter-Sedes';
  campusSlug: string;
  schoolSlug: DuocSchoolSlug;
  authorName: string;
}

export type ConnectionStatus =
  | 'none'
  | 'pending_sent'
  | 'pending_received'
  | 'connected';

export interface ConnectionRequest {
  id: string;
  requesterId: string;
  receiverId: string;
  status: 'pending' | 'accepted';
  createdAt: string;
}

export interface CittNfcTag {
  tagUid: string;
  status: 'unassigned' | 'active' | 'suspended';
  assignedUsername?: string;
  batchLabel?: string;
  lastScannedAt?: string;
}

export type ActivityModality = 'presencial' | 'hibrido' | 'online';
export type ActivityStatus =
  | 'en_espera'
  | 'aprobada'
  | 'abierto'
  | 'rechazada'
  | 'pausada'
  | 'finalizada'
  | 'finalizado'
  | 'en_curso';

export interface ActivityStudyMaterial {
  id: string;
  title: string;
  description: string;
  type: 'pdf' | 'github' | 'slides' | 'video' | 'link' | 'dataset' | 'drive';
  url: string;
  fileSizeOrDuration?: string;
  uploadedAt: string;
}

export interface ActivityPublicQuestion {
  id: string;
  authorUsername: string;
  authorName: string;
  authorRole: CittRole;
  authorAvatarUrl?: string;
  question: string;
  createdAt: string;
  answer?: {
    authorName: string;
    authorRole: CittRole;
    authorAvatarUrl?: string;
    text: string;
    answeredAt: string;
  };
}

export interface ActivityBadge {
  id: string;
  name: string;
  criteria: string;
  imageUrl: string;
  status: 'pendiente_aprobacion' | 'aprobada' | 'rechazada';
  awardedUsernames?: string[];
  approvedBy?: string;
  approvedAt?: string;
}

export interface ActivitySchedule {
  daysDescription: string;
  daysOfWeek?: string[];
  sessionTime: string;
  timeStart?: string;
  timeEnd?: string;
  frequencyPerWeek: number;
  durationWeeks: number;
  startDate: string;
  endDate: string;
  totalHoursCitt: number;
}

export interface CittActivity {
  id: string;
  title: string;
  slug: string;
  description: string;
  detailedDescription?: string;
  schoolSlug: DuocSchoolSlug;
  campusSlug: string;
  roomLocation: string;
  modality: ActivityModality;
  status: ActivityStatus;
  instructorName: string;
  instructorRole: CittRole;
  instructorUsername: string;
  instructorAvatarUrl?: string;
  capacityPerSession: number;
  sessionsCountPerWeek: number;
  totalSeats: number;
  enrolledUsernames: string[];
  waitingListUsernames?: string[];
  schedule: ActivitySchedule;
  studyMaterials: ActivityStudyMaterial[];
  publicQuestions?: ActivityPublicQuestion[];
  badge?: ActivityBadge;
  tags: string[];
  coverImageUrl: string;
  createdAt: string;
}


