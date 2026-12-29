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

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 12000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export class RestHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'RestHttpError';
    this.status = status;
  }
}

async function readRestErrorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as {
      error?: { message?: string; status?: string };
    };
    const status = body?.error?.status;
    const message = body?.error?.message;
    if (status && message) return `${status}: ${message}`;
    if (message) return message;
    if (status) return status;
  } catch {
    // Ignore non-JSON error responses
  }
  return '';
}

function buildAuthHeaders(idToken?: string): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  return headers;
}

/**
 * Direct HTTPS REST read helpers obeying identical firestore.rules.
 * Avoids Firestore JS SDK WebChannel 10-second hangs behind proxies/iframes.
 */
export async function restGetPublicDoc<T>(path: string): Promise<T | null> {
  const res = await fetchWithTimeout(`${BASE_URL}/${path}${API_KEY_PARAM}`, {
    method: 'GET',
    headers: buildAuthHeaders(),
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const detail = await readRestErrorDetail(res);
    throw new RestHttpError(
      res.status,
      `REST GET failed (${res.status}) for ${path}${detail ? `: ${detail}` : ''}`
    );
  }
  const data = (await res.json()) as FirestoreRestDocument;
  return decodeDocument<T>(data);
}

export async function restGetDocWithAuth<T>(path: string, idToken: string): Promise<T | null> {
  const res = await fetchWithTimeout(`${BASE_URL}/${path}${API_KEY_PARAM}`, {
    method: 'GET',
    headers: buildAuthHeaders(idToken),
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const detail = await readRestErrorDetail(res);
    throw new RestHttpError(
      res.status,
      `REST GET failed (${res.status}) for ${path}${detail ? `: ${detail}` : ''}`
    );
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
    const detail = await readRestErrorDetail(res);
    throw new RestHttpError(
      res.status,
      `REST LIST failed (${res.status}) for ${collectionId}${detail ? `: ${detail}` : ''}`
    );
  }
  const rows = (await res.json()) as Array<{ document?: FirestoreRestDocument }>;
  return rows
    .filter((row): row is { document: FirestoreRestDocument } => Boolean(row.document))
    .map((row) => decodeDocument<T>(row.document));
}

export async function restListCollectionWithAuth<T>(
  collectionId: string,
  idToken: string,
  maxItems = 100
): Promise<Array<T & { id: string }>> {
  const sep = API_KEY_PARAM ? '&' : '?';
  const url = `${BASE_URL}/${collectionId}${API_KEY_PARAM}${sep}pageSize=${encodeURIComponent(String(maxItems))}`;
  const res = await fetchWithTimeout(url, {
    method: 'GET',
    headers: buildAuthHeaders(idToken),
    cache: 'no-store',
  });
  if (res.status === 404) return [];
  if (!res.ok) {
    const detail = await readRestErrorDetail(res);
    throw new RestHttpError(
      res.status,
      `REST LIST failed (${res.status}) for ${collectionId}${detail ? `: ${detail}` : ''}`
    );
  }
  const data = (await res.json()) as { documents?: FirestoreRestDocument[] };
  return (data.documents ?? []).map((doc) => decodeDocument<T>(doc));
}

export async function restListQueryWithAuth<T>(
  collectionId: string,
  idToken: string,
  maxItems = 50
): Promise<Array<T & { id: string }>> {
  const res = await fetchWithTimeout(`${BASE_URL}:runQuery${API_KEY_PARAM}`, {
    method: 'POST',
    headers: {
      ...buildAuthHeaders(idToken),
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        limit: maxItems,
      },
    }),
  });
  if (!res.ok) {
    const detail = await readRestErrorDetail(res);
    throw new RestHttpError(
      res.status,
      `REST RUNQUERY failed (${res.status}) for ${collectionId}${detail ? `: ${detail}` : ''}`
    );
  }
  const rows = (await res.json()) as Array<{ document?: FirestoreRestDocument }>;
  return rows
    .filter((row): row is { document: FirestoreRestDocument } => Boolean(row.document))
    .map((row) => decodeDocument<T>(row.document));
}
