import { Timestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
}

interface FirestoreRestDocument {
  name: string;
  fields?: Record<string, FirestoreRestValue>;
}

const BASE_URL = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;
const API_KEY_PARAM = firebaseConfig.apiKey
  ? `?key=${encodeURIComponent(firebaseConfig.apiKey)}`
  : '';

function decodeValue(val: FirestoreRestValue): unknown {
  if (typeof val.stringValue === 'string') return val.stringValue;
  if (typeof val.integerValue === 'string') return Number(val.integerValue);
  if (typeof val.doubleValue === 'number') return val.doubleValue;
  if (typeof val.booleanValue === 'boolean') return val.booleanValue;
  if (typeof val.timestampValue === 'string') {
    const ms = Date.parse(val.timestampValue);
    return Number.isFinite(ms) ? Timestamp.fromMillis(ms) : undefined;
  }
  return undefined;
}

function decodeDocument<T>(doc: FirestoreRestDocument): T & { id: string } {
  const parts = doc.name.split('/');
  const id = parts[parts.length - 1] ?? '';
  const result: Record<string, unknown> = { id };
  if (doc.fields) {
    for (const [key, raw] of Object.entries(doc.fields)) {
      result[key] = decodeValue(raw);
    }
  }
  return result as T & { id: string };
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Public read-only REST fallback respecting identical firestore.rules.
 * Used when the browser's persistent Firestore WebChannel stalls offline.
 */
export async function restGetPublicDoc<T>(path: string): Promise<T | null> {
  const res = await fetchWithTimeout(`${BASE_URL}/${path}${API_KEY_PARAM}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`REST GET failed (${res.status}) for ${path}`);
  }
  const data = (await res.json()) as FirestoreRestDocument;
  return decodeDocument<T>(data);
}

export async function restListPublished<T>(
  collectionId: string,
  maxItems = 50
): Promise<Array<T & { id: string }>> {
  const res = await fetchWithTimeout(`${BASE_URL}:runQuery${API_KEY_PARAM}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    cache: 'no-store',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'status' },
            op: 'EQUAL',
            value: { stringValue: 'published' },
          },
        },
        limit: maxItems,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`REST LIST failed (${res.status}) for ${collectionId}`);
  }
  const rows = (await res.json()) as Array<{ document?: FirestoreRestDocument }>;
  return rows
    .filter((row): row is { document: FirestoreRestDocument } => Boolean(row.document))
    .map((row) => decodeDocument<T>(row.document));
}
