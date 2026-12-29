import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isOfflineOrUnavailableError,
  OperationType,
} from './firebase';
import {
  RestHttpError,
  restGetPublicDoc,
  restListCollectionWithAuth,
  restListPublished,
  restListQueryWithAuth,
} from './firestoreRestFallback';
import { compressImageForUpload } from './imageCompressor';
import {
  DEFAULT_SITE_SETTINGS,
  PRIMARY_ADMIN_EMAIL,
  type ActivityItem,
  type AdminEmailMemberItem,
  type AdminMemberItem,
  type GalleryPhotoItem,
  type MilestoneItem,
  type PostItem,
  type PublishStatus,
  type SiteSettings,
} from '../types/content';
import {
  generateSafeId,
  isValidAdminEmail,
  isValidDocId,
  isValidOptionalImageSrc,
  isValidOptionalUrl,
  isValidRequiredImageSrc,
  LIMITS,
  normalizeAdminEmail,
  trimToMax,
} from './validation';

export class OfflineReadError extends Error {
  constructor(message = 'تعذّر الاتصال بقاعدة البيانات حاليًا. يرجى التحقق من اتصال الإنترنت ثم إعادة المحاولة.') {
    super(message);
    this.name = 'OfflineReadError';
  }
}

function sortByCreatedDesc<T extends { createdAt?: Timestamp }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() ?? 0;
    const tb = b.createdAt?.toMillis?.() ?? 0;
    return tb - ta;
  });
}

// ─── Site Settings ───────────────────────────────────────────────

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const path = 'siteSettings/main';
  try {
    const data = await restGetPublicDoc<Partial<SiteSettings>>(path);
    if (!data) return { ...DEFAULT_SITE_SETTINGS };
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
      troopName: data.troopName?.trim() || DEFAULT_SITE_SETTINGS.troopName,
      foundingYear: data.foundingYear?.trim() || DEFAULT_SITE_SETTINGS.foundingYear,
    };
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      throw new OfflineReadError();
    }
    // Fall back to Firestore SDK only for non-network responses
    try {
      const snap = await getDoc(doc(db, 'siteSettings', 'main'));
      if (!snap.exists()) return { ...DEFAULT_SITE_SETTINGS };
      const data = snap.data() as Partial<SiteSettings>;
      return {
        ...DEFAULT_SITE_SETTINGS,
        ...data,
        troopName: data.troopName?.trim() || DEFAULT_SITE_SETTINGS.troopName,
        foundingYear: data.foundingYear?.trim() || DEFAULT_SITE_SETTINGS.foundingYear,
      };
    } catch (sdkError) {
      if (isOfflineOrUnavailableError(sdkError)) {
        throw new OfflineReadError();
      }
      handleFirestoreError(sdkError, OperationType.GET, path);
    }
  }
}

export async function saveSiteSettings(input: Omit<SiteSettings, 'updatedAt' | 'updatedBy'>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كمدير لحفظ الإعدادات.');

  if (!isValidOptionalImageSrc(input.logoUrl)) {
    throw new Error('صورة الشعار غير صالحة أو كبيرة جدًا.');
  }

  const urlFields: Array<[string, string]> = [
    ['رابط فيسبوك', input.facebookUrl],
    ['رابط إنستغرام', input.instagramUrl],
    ['رابط واتساب', input.whatsappUrl],
    ['رابط يوتيوب', input.youtubeUrl],
  ];
  for (const [label, value] of urlFields) {
    if (!isValidOptionalUrl(value)) {
      throw new Error(`${label} غير صالح. يجب أن يبدأ بـ https:// أو http://`);
    }
  }

  const troopName = trimToMax(input.troopName, LIMITS.troopName);
  const foundingYear = trimToMax(input.foundingYear, LIMITS.foundingYear);
  if (!troopName) throw new Error('يرجى إدخال اسم الفوج.');
  if (foundingYear.length < 4) throw new Error('يرجى إدخال سنة التأسيس بشكل صحيح.');

  const payload = {
    troopName,
    foundingYear,
    heroSubtitle: trimToMax(input.heroSubtitle, LIMITS.heroSubtitle),
    aboutText: trimToMax(input.aboutText, LIMITS.aboutText),
    logoUrl: trimToMax(input.logoUrl, LIMITS.logoUrl),
    contactAddress: trimToMax(input.contactAddress, LIMITS.contactAddress),
    contactPhone: trimToMax(input.contactPhone, LIMITS.contactPhone),
    contactEmail: trimToMax(input.contactEmail, LIMITS.contactEmail),
    facebookUrl: trimToMax(input.facebookUrl, LIMITS.socialUrl),
    instagramUrl: trimToMax(input.instagramUrl, LIMITS.socialUrl),
    whatsappUrl: trimToMax(input.whatsappUrl, LIMITS.socialUrl),
    youtubeUrl: trimToMax(input.youtubeUrl, LIMITS.socialUrl),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  const path = 'siteSettings/main';
  try {
    const docRef = doc(db, 'siteSettings', 'main');
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ─── News & Posts ────────────────────────────────────────────────

export async function fetchPosts(includeDrafts: boolean): Promise<PostItem[]> {
  const path = 'posts';
  try {
    if (includeDrafts && auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      const items = await restListCollectionWithAuth<Omit<PostItem, 'id'>>(path, idToken, 100);
      return sortByCreatedDesc(items);
    }
    const items = await restListPublished<Omit<PostItem, 'id'>>(path, 50);
    return sortByCreatedDesc(items);
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      throw new OfflineReadError();
    }
    try {
      const colRef = collection(db, path);
      const q = includeDrafts
        ? query(colRef, limit(100))
        : query(colRef, where('status', '==', 'published'), limit(50));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PostItem, 'id'>) }));
      return sortByCreatedDesc(items);
    } catch (sdkError) {
      if (isOfflineOrUnavailableError(sdkError)) {
        throw new OfflineReadError();
      }
      handleFirestoreError(sdkError, OperationType.LIST, path);
    }
  }
}

export interface PostInput {
  title: string;
  summary: string;
  content: string;
  category: string;
  dateLabel: string;
  imageUrl: string;
  status: PublishStatus;
}

export async function savePost(input: PostInput, existingId?: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كمدير لإدارة الأخبار.');

  const title = trimToMax(input.title, LIMITS.postTitle);
  const content = trimToMax(input.content, LIMITS.postContent);
  if (!title) throw new Error('يرجى إدخال عنوان الخبر أو المنشور.');
  if (!content) throw new Error('يرجى إدخال نص الخبر أو المنشور.');
  if (!isValidOptionalImageSrc(input.imageUrl)) {
    throw new Error('صورة المنشور غير صالحة. يرجى رفع صورة من جهازك أو وضع رابط يبدأ بـ https:// أو http://');
  }

  const base = {
    title,
    summary: trimToMax(input.summary, LIMITS.postSummary),
    content,
    category: trimToMax(input.category, LIMITS.postCategory),
    dateLabel: trimToMax(input.dateLabel, LIMITS.postDateLabel),
    imageUrl: trimToMax(input.imageUrl, LIMITS.imageUrl),
    status: input.status === 'published' ? 'published' : 'draft',
    updatedAt: serverTimestamp(),
  };

  if (existingId && isValidDocId(existingId)) {
    try {
      await updateDoc(doc(db, 'posts', existingId), base);
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${existingId}`);
    }
  }

  const newId = generateSafeId('post');
  try {
    await setDoc(doc(db, 'posts', newId), {
      ...base,
      authorId: uid,
      createdAt: serverTimestamp(),
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${newId}`);
  }
}

export async function togglePostStatus(id: string, status: PublishStatus): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await updateDoc(doc(db, 'posts', id), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${id}`);
  }
}

export async function deletePost(id: string): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await deleteDoc(doc(db, 'posts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${id}`);
  }
}

// ─── Activities ──────────────────────────────────────────────────

export async function fetchActivities(includeDrafts: boolean): Promise<ActivityItem[]> {
  const path = 'activities';
  try {
    if (includeDrafts && auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      const items = await restListCollectionWithAuth<Omit<ActivityItem, 'id'>>(path, idToken, 100);
      return sortByCreatedDesc(items);
    }
    const items = await restListPublished<Omit<ActivityItem, 'id'>>(path, 50);
    return sortByCreatedDesc(items);
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      throw new OfflineReadError();
    }
    try {
      const colRef = collection(db, path);
      const q = includeDrafts
        ? query(colRef, limit(100))
        : query(colRef, where('status', '==', 'published'), limit(50));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityItem, 'id'>) }));
      return sortByCreatedDesc(items);
    } catch (sdkError) {
      if (isOfflineOrUnavailableError(sdkError)) {
        throw new OfflineReadError();
      }
      handleFirestoreError(sdkError, OperationType.LIST, path);
    }
  }
}

export interface ActivityInput {
  title: string;
  category: string;
  dateLabel: string;
  location: string;
  summary: string;
  description: string;
  imageUrl: string;
  status: PublishStatus;
}

export async function saveActivity(input: ActivityInput, existingId?: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كمدير لإدارة الأنشطة.');

  const title = trimToMax(input.title, LIMITS.activityTitle);
  if (!title) throw new Error('يرجى إدخال عنوان النشاط.');
  if (!isValidOptionalImageSrc(input.imageUrl)) {
    throw new Error('صورة النشاط غير صالحة. يرجى رفع صورة من جهازك أو وضع رابط يبدأ بـ https:// أو http://');
  }

  const base = {
    title,
    category: trimToMax(input.category, LIMITS.activityCategory),
    dateLabel: trimToMax(input.dateLabel, LIMITS.activityDateLabel),
    location: trimToMax(input.location, LIMITS.activityLocation),
    summary: trimToMax(input.summary, LIMITS.activitySummary),
    description: trimToMax(input.description, LIMITS.activityDescription),
    imageUrl: trimToMax(input.imageUrl, LIMITS.imageUrl),
    status: input.status === 'published' ? 'published' : 'draft',
    updatedAt: serverTimestamp(),
  };

  if (existingId && isValidDocId(existingId)) {
    try {
      await updateDoc(doc(db, 'activities', existingId), base);
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `activities/${existingId}`);
    }
  }

  const newId = generateSafeId('act');
  try {
    await setDoc(doc(db, 'activities', newId), {
      ...base,
      authorId: uid,
      createdAt: serverTimestamp(),
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activities/${newId}`);
  }
}

export async function toggleActivityStatus(id: string, status: PublishStatus): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await updateDoc(doc(db, 'activities', id), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `activities/${id}`);
  }
}

export async function deleteActivity(id: string): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await deleteDoc(doc(db, 'activities', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `activities/${id}`);
  }
}

// ─── Photo Gallery ───────────────────────────────────────────────

export async function fetchGallery(includeDrafts: boolean): Promise<GalleryPhotoItem[]> {
  const path = 'gallery';
  try {
    if (includeDrafts && auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      const items = await restListCollectionWithAuth<Omit<GalleryPhotoItem, 'id'>>(path, idToken, 100);
      return sortByCreatedDesc(items);
    }
    const items = await restListPublished<Omit<GalleryPhotoItem, 'id'>>(path, 60);
    return sortByCreatedDesc(items);
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      throw new OfflineReadError();
    }
    try {
      const colRef = collection(db, path);
      const q = includeDrafts
        ? query(colRef, limit(100))
        : query(colRef, where('status', '==', 'published'), limit(60));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GalleryPhotoItem, 'id'>),
      }));
      return sortByCreatedDesc(items);
    } catch (sdkError) {
      if (isOfflineOrUnavailableError(sdkError)) {
        throw new OfflineReadError();
      }
      handleFirestoreError(sdkError, OperationType.LIST, path);
    }
  }
}

export interface GalleryInput {
  title: string;
  caption: string;
  dateLabel: string;
  imageUrl: string;
  status: PublishStatus;
}

export async function saveGalleryPhoto(input: GalleryInput, existingId?: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كمدير لإدارة معرض الصور.');

  const title = trimToMax(input.title, LIMITS.galleryTitle);
  if (!title) throw new Error('يرجى إدخال عنوان الصورة.');
  if (!isValidRequiredImageSrc(input.imageUrl)) {
    throw new Error('يرجى رفع صورة من جهازك أو إدخال رابط صورة صالح يبدأ بـ https:// أو http://');
  }

  const base = {
    title,
    caption: trimToMax(input.caption, LIMITS.galleryCaption),
    dateLabel: trimToMax(input.dateLabel, LIMITS.galleryDateLabel),
    imageUrl: trimToMax(input.imageUrl, LIMITS.imageUrl),
    status: input.status === 'published' ? 'published' : 'draft',
    updatedAt: serverTimestamp(),
  };

  if (existingId && isValidDocId(existingId)) {
    try {
      await updateDoc(doc(db, 'gallery', existingId), base);
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gallery/${existingId}`);
    }
  }

  const newId = generateSafeId('photo');
  try {
    await setDoc(doc(db, 'gallery', newId), {
      ...base,
      authorId: uid,
      createdAt: serverTimestamp(),
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gallery/${newId}`);
  }
}

export async function toggleGalleryStatus(id: string, status: PublishStatus): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await updateDoc(doc(db, 'gallery', id), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gallery/${id}`);
  }
}

export async function deleteGalleryPhoto(id: string): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

// ─── Historical Milestones ───────────────────────────────────────

export async function fetchMilestones(includeDrafts: boolean): Promise<MilestoneItem[]> {
  const path = 'milestones';
  try {
    if (includeDrafts && auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      const items = await restListCollectionWithAuth<Omit<MilestoneItem, 'id'>>(path, idToken, 100);
      return items.sort((a, b) => (a.sortYear ?? 0) - (b.sortYear ?? 0));
    }
    const items = await restListPublished<Omit<MilestoneItem, 'id'>>(path, 50);
    return items.sort((a, b) => (a.sortYear ?? 0) - (b.sortYear ?? 0));
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      throw new OfflineReadError();
    }
    try {
      const colRef = collection(db, path);
      const q = includeDrafts
        ? query(colRef, limit(100))
        : query(colRef, where('status', '==', 'published'), limit(50));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MilestoneItem, 'id'>),
      }));
      return items.sort((a, b) => (a.sortYear ?? 0) - (b.sortYear ?? 0));
    } catch (sdkError) {
      if (isOfflineOrUnavailableError(sdkError)) {
        throw new OfflineReadError();
      }
      handleFirestoreError(sdkError, OperationType.LIST, path);
    }
  }
}

export interface MilestoneInput {
  year: string;
  sortYear: number;
  title: string;
  description: string;
  imageUrl: string;
  status: PublishStatus;
}

export async function saveMilestone(input: MilestoneInput, existingId?: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كمدير لإدارة المحطات التاريخية.');

  const year = trimToMax(input.year, LIMITS.milestoneYear);
  const title = trimToMax(input.title, LIMITS.milestoneTitle);
  const sortYear = Number(input.sortYear);
  if (!year) throw new Error('يرجى إدخال السنة أو الفترة الزمنية.');
  if (!title) throw new Error('يرجى إدخال عنوان المحطة التاريخية.');
  if (!Number.isFinite(sortYear) || sortYear < 1800 || sortYear > 2200) {
    throw new Error('سنة الترتيب يجب أن تكون رقمًا بين 1800 و 2200.');
  }
  if (!isValidOptionalImageSrc(input.imageUrl)) {
    throw new Error('صورة المحطة غير صالحة. يرجى رفع صورة من جهازك أو وضع رابط يبدأ بـ https:// أو http://');
  }

  const base = {
    year,
    sortYear,
    title,
    description: trimToMax(input.description, LIMITS.milestoneDescription),
    imageUrl: trimToMax(input.imageUrl, LIMITS.imageUrl),
    status: input.status === 'published' ? 'published' : 'draft',
    updatedAt: serverTimestamp(),
  };

  if (existingId && isValidDocId(existingId)) {
    try {
      await updateDoc(doc(db, 'milestones', existingId), base);
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `milestones/${existingId}`);
    }
  }

  const newId = generateSafeId('hist');
  try {
    await setDoc(doc(db, 'milestones', newId), {
      ...base,
      authorId: uid,
      createdAt: serverTimestamp(),
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `milestones/${newId}`);
  }
}

export async function toggleMilestoneStatus(id: string, status: PublishStatus): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await updateDoc(doc(db, 'milestones', id), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `milestones/${id}`);
  }
}

export async function deleteMilestone(id: string): Promise<void> {
  if (!isValidDocId(id)) throw new Error('معرّف غير صالح.');
  try {
    await deleteDoc(doc(db, 'milestones', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `milestones/${id}`);
  }
}

// ─── Admin Members (Owner only) ──────────────────────────────────

async function fetchAdminRegistryCollection<T>(
  path: 'admins' | 'adminEmails',
  maxItems = 50
): Promise<Array<T & { id: string }>> {
  let restError: unknown = null;
  if (auth.currentUser) {
    let idToken = await auth.currentUser.getIdToken();
    try {
      return await restListCollectionWithAuth<T>(path, idToken, maxItems);
    } catch (error) {
      if (isOfflineOrUnavailableError(error)) {
        throw new OfflineReadError();
      }
      restError = error;
      if (error instanceof RestHttpError && error.status === 401) {
        try {
          idToken = await auth.currentUser.getIdToken(true);
          return await restListCollectionWithAuth<T>(path, idToken, maxItems);
        } catch (retryError) {
          if (isOfflineOrUnavailableError(retryError)) {
            throw new OfflineReadError();
          }
          restError = retryError;
        }
      }
      try {
        return await restListQueryWithAuth<T>(path, idToken, maxItems);
      } catch (queryError) {
        if (isOfflineOrUnavailableError(queryError)) {
          throw new OfflineReadError();
        }
        restError = queryError;
      }
    }
  }

  try {
    const snap = await getDocs(query(collection(db, path), limit(maxItems)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
  } catch (sdkError) {
    if (isOfflineOrUnavailableError(sdkError)) {
      throw new OfflineReadError();
    }
    handleFirestoreError(restError ?? sdkError, OperationType.LIST, path);
  }
}

export async function fetchAdmins(): Promise<AdminMemberItem[]> {
  return fetchAdminRegistryCollection<Omit<AdminMemberItem, 'id'>>('admins', 50);
}

export async function addAdminMember(adminUid: string, label: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب المالك الرئيسي.');
  const cleanUid = adminUid.trim();
  if (!isValidDocId(cleanUid)) {
    throw new Error('معرّف المستخدم (UID) غير صالح. يجب أن يحتوي على أحرف إنجليزية وأرقام فقط.');
  }
  const cleanLabel = trimToMax(label, LIMITS.adminLabel);
  if (!cleanLabel) throw new Error('يرجى إدخال اسم توضيحي للمدير.');

  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      label: cleanLabel,
      addedBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function removeAdminMember(adminUid: string): Promise<void> {
  if (!isValidDocId(adminUid)) throw new Error('معرّف غير صالح.');
  try {
    await deleteDoc(doc(db, 'admins', adminUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${adminUid}`);
  }
}

export async function fetchAdminEmails(): Promise<AdminEmailMemberItem[]> {
  return fetchAdminRegistryCollection<Omit<AdminEmailMemberItem, 'id'>>('adminEmails', 50);
}

export async function addAdminEmail(emailInput: string, label: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب المالك الرئيسي.');
  const cleanEmail = normalizeAdminEmail(emailInput);
  if (!isValidAdminEmail(cleanEmail)) {
    throw new Error('يرجى إدخال بريد إلكتروني صالح (مثال: name@gmail.com).');
  }
  if (cleanEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('هذا البريد هو حساب المالك الرئيسي ويمتلك صلاحية الإدارة تلقائيًا.');
  }
  const cleanLabel = trimToMax(label, LIMITS.adminLabel);
  if (!cleanLabel) throw new Error('يرجى إدخال اسم توضيحي للمدير.');

  try {
    await setDoc(doc(db, 'adminEmails', cleanEmail), {
      email: cleanEmail,
      label: cleanLabel,
      addedBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminEmails/${cleanEmail}`);
  }
}

export async function removeAdminEmail(email: string): Promise<void> {
  const cleanEmail = normalizeAdminEmail(email);
  if (!isValidAdminEmail(cleanEmail)) throw new Error('بريد إلكتروني غير صالح.');
  try {
    await deleteDoc(doc(db, 'adminEmails', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminEmails/${cleanEmail}`);
  }
}

// ─── Media Upload (Compressed Client-Side for Instant Firestore Save) ──

export async function uploadImageAsset(
  file: File,
  folder: 'logo' | 'posts' | 'activities' | 'gallery' | 'milestones'
): Promise<string> {
  return compressImageForUpload(file, folder);
}
