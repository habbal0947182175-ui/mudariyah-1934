import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestoreDb() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

// CRITICAL: Explicit firestoreDatabaseId required for Enterprise database
export const db = createFirestoreDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function isOfflineOrUnavailableError(error: unknown): boolean {
  if (!error) return false;
  const code = (error as { code?: string })?.code ?? '';
  const name = (error as { name?: string })?.name ?? '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    name === 'AbortError' ||
    msg.includes('client is offline') ||
    msg.includes('Could not reach Cloud Firestore backend') ||
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError') ||
    msg.includes('unavailable')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatAdminErrorAr(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (!raw) return fallback;

  let inner = raw;
  let opType: OperationType | undefined;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      if (parsed.error && typeof parsed.error === 'string') {
        inner = parsed.error;
      }
      opType = parsed.operationType;
    } catch {
      // keep raw
    }
  } else {
    // Already a plain validation/user-facing Arabic message
    if (/[\u0600-\u06FF]/.test(raw)) return raw;
  }

  const lower = inner.toLowerCase();
  if (
    lower.includes('unauthenticated') ||
    lower.includes('(401)') ||
    lower.includes('invalid authentication credentials')
  ) {
    return 'انتهت صلاحية جلسة الدخول. يرجى تسجيل الخروج ثم إعادة تسجيل الدخول بحساب Google.';
  }
  if (lower.includes('permission') || lower.includes('insufficient') || lower.includes('(403)')) {
    if (opType === OperationType.LIST || opType === OperationType.GET) {
      return 'تم رفض قراءة البيانات من قاعدة البيانات. تأكد أنك مسجّل الدخول بحساب المالك الرئيسي المعتمد.';
    }
    return 'تم رفض الحفظ من قاعدة البيانات. تأكد أنك مسجّل الدخول بحساب المدير المعتمد وأن الحقول والرابط أو الصورة صالحة.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'تم الوصول للحد اليومي المجاني لقاعدة البيانات. يُعاد التعيين تلقائيًا في اليوم التالي.';
  }
  if (
    lower.includes('offline') ||
    lower.includes('unavailable') ||
    lower.includes('failed to fetch') ||
    lower.includes('could not reach') ||
    lower.includes('network')
  ) {
    return 'تعذّر الاتصال بقاعدة البيانات حاليًا. يرجى التحقق من اتصال الإنترنت وإعادة المحاولة.';
  }
  if (lower.includes('maximum size') || lower.includes('exceeds') || lower.includes('too large')) {
    return 'حجم الصورة أو النص أكبر من الحد المسموح به. يرجى اختيار صورة أصغر.';
  }
  return `${fallback} (${inner.slice(0, 120)})`;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return false;
    }
    // Server responded (e.g. permission-denied on test/connection), so connectivity is healthy
    return true;
  }
}
