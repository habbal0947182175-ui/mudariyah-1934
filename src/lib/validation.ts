// Mirrors firebase-blueprint.json limits verbatim for client/rule synchronicity

export const LIMITS = {
  id: 128,
  troopName: 120,
  foundingYear: 10,
  heroSubtitle: 400,
  aboutText: 6000,
  logoUrl: 550000,
  contactAddress: 300,
  contactPhone: 60,
  contactEmail: 120,
  socialUrl: 500,
  postTitle: 200,
  postSummary: 500,
  postContent: 10000,
  postCategory: 80,
  postDateLabel: 60,
  imageUrl: 550000,
  activityTitle: 200,
  activityCategory: 80,
  activityDateLabel: 80,
  activityLocation: 160,
  activitySummary: 500,
  activityDescription: 8000,
  galleryTitle: 160,
  galleryCaption: 600,
  galleryDateLabel: 60,
  milestoneYear: 30,
  milestoneTitle: 200,
  milestoneDescription: 4000,
  adminLabel: 120,
  adminEmail: 128,
} as const;

const URL_REGEX = /^https?:\/\/.+/i;
const RASTER_DATA_URL_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
];
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const EMAIL_ID_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export function trimToMax(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function isRasterDataUrl(value: string): boolean {
  return RASTER_DATA_URL_PREFIXES.some((prefix) => value.startsWith(prefix));
}

export function isValidOptionalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return true;
  return URL_REGEX.test(trimmed);
}

export function isValidOptionalImageSrc(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.length > LIMITS.imageUrl) return false;
  return URL_REGEX.test(trimmed) || isRasterDataUrl(trimmed);
}

export function isValidRequiredImageSrc(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '' || trimmed.length > LIMITS.imageUrl) return false;
  return URL_REGEX.test(trimmed) || isRasterDataUrl(trimmed);
}

export function isSafeDisplayImageSrc(value?: string): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  if (URL_REGEX.test(trimmed) || isRasterDataUrl(trimmed)) return trimmed;
  return '';
}

export function sanitizeHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!URL_REGEX.test(trimmed)) return null;
  return trimmed;
}

export function isValidDocId(id: string): boolean {
  return id.length >= 1 && id.length <= LIMITS.id && SAFE_ID_REGEX.test(id);
}

export function normalizeAdminEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidAdminEmail(email: string): boolean {
  const normalized = normalizeAdminEmail(email);
  return normalized.length >= 5 && normalized.length <= LIMITS.adminEmail && EMAIL_ID_REGEX.test(normalized);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`.slice(0, 64);
}
