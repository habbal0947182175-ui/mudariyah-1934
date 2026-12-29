import { Timestamp } from 'firebase/firestore';

export type PublishStatus = 'draft' | 'published';

export interface SiteSettings {
  troopName: string;
  foundingYear: string;
  heroSubtitle: string;
  aboutText: string;
  logoUrl: string;
  contactAddress: string;
  contactPhone: string;
  contactEmail: string;
  facebookUrl: string;
  instagramUrl: string;
  whatsappUrl: string;
  youtubeUrl: string;
  updatedAt?: Timestamp;
  updatedBy?: string;
}

export interface PostItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  dateLabel: string;
  imageUrl: string;
  status: PublishStatus;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  dateLabel: string;
  location: string;
  summary: string;
  description: string;
  imageUrl: string;
  status: PublishStatus;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GalleryPhotoItem {
  id: string;
  title: string;
  caption: string;
  dateLabel: string;
  imageUrl: string;
  status: PublishStatus;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MilestoneItem {
  id: string;
  year: string;
  sortYear: number;
  title: string;
  description: string;
  imageUrl: string;
  status: PublishStatus;
  authorId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AdminMemberItem {
  id: string;
  label: string;
  addedBy: string;
  createdAt?: Timestamp;
}

export interface AdminEmailMemberItem {
  id: string;
  email: string;
  label: string;
  addedBy: string;
  createdAt?: Timestamp;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  troopName: 'الفوج الأول (المضرية) في حمص',
  foundingYear: '1934',
  heroSubtitle: '',
  aboutText: '',
  logoUrl: '',
  contactAddress: '',
  contactPhone: '',
  contactEmail: '',
  facebookUrl: '',
  instagramUrl: '',
  whatsappUrl: '',
  youtubeUrl: '',
};

export const PRIMARY_ADMIN_EMAIL = 'habbal0947182175@gmail.com';
