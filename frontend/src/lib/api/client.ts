/** Thin client for the Kesari API. Every response is { success, data, meta? }. */

/** The API as browsers reach it (inlined into the client bundle at build time). */
const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

/**
 * Server-side rendering may take a private route to the API instead, e.g.
 * http://backend:4000/api inside Docker (API_INTERNAL_URL, read at runtime).
 * Browsers always use the public URL.
 */
export const API_URL = (
  (typeof window === "undefined" ? process.env.API_INTERNAL_URL : undefined) || PUBLIC_API_URL
).replace(/\/$/, "");

const TOKEN_KEY = "kesari.cms.token";

/** Fired on `window` when the API refuses the stored sign-in (expired, password changed). */
export const SESSION_ENDED_EVENT = "kesari:session-ended";

/** Fired on `window` after a successful change (POST, PATCH, PUT, DELETE); `detail` is the path. */
export const API_WRITE_EVENT = "kesari:api-write";

export type PageMeta = { page: number; limit: number; total: number; pages: number };
export type Paged<T> = { items: T[]; meta: PageMeta };
/** Keyset pagination: pass `nextCursor` as `after`, `prevCursor` as `before`. */
export type CursorMeta = { limit: number; total: number; nextCursor: string | null; prevCursor: string | null };
export type CursorPaged<T> = { items: T[]; meta: CursorMeta };

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

export const tokenStore = {
  get(): string | null {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: the session lasts until reload */
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | string[] | undefined>;
  auth?: boolean;
  /** The record's `updatedAt` as the editor opened it: the API refuses the save if someone saved since. */
  baseVersion?: string;
};

/** Options for a save made from an editor. */
export type SaveOptions = { baseVersion?: string };

type SendResult = { data: unknown; meta: PageMeta | CursorMeta | undefined };

/** Collapse identical in-flight GETs (React Strict Mode, twin mounts). */
const inflightGet = new Map<string, Promise<SendResult>>();

async function send(path: string, { method = "GET", body, query, auth = true, baseVersion }: RequestOptions) {
  const url = new URL(API_URL + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (Array.isArray(value)) value.forEach((v) => url.searchParams.append(key, v));
    else if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  const token = auth ? tokenStore.get() : null;
  const isForm = body instanceof FormData;
  const getKey =
    method === "GET" ? `${url.toString()}|${auth ? token ?? "" : "anon"}` : null;

  if (getKey) {
    const existing = inflightGet.get(getKey);
    if (existing) return existing;
  }

  const run = (async (): Promise<SendResult> => {
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: {
          ...(body !== undefined && !isForm && { "content-type": "application/json" }),
          ...(token && { authorization: `Bearer ${token}` }),
          ...(baseVersion && { "x-base-updated-at": baseVersion }),
        },
        body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      });
    } catch {
      throw new ApiRequestError(0, "Cannot reach the Kesari API. Check that the backend is running.");
    }

    // Changing your own password ends your old sessions; the API sends this one a fresh token.
    const fresh = res.ok && auth ? res.headers.get("x-session-token") : null;
    if (fresh) tokenStore.set(fresh);

    // Screens that show counts (the sidebar badges) refresh when something is changed.
    if (res.ok && method !== "GET") window.dispatchEvent(new CustomEvent(API_WRITE_EVENT, { detail: path }));

    if (res.status === 204) return { data: undefined, meta: undefined };
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      if (res.status === 401 && auth && token) {
        tokenStore.clear();
        // The Studio asks to sign in again over the open screen, so unsaved work stays.
        window.dispatchEvent(new CustomEvent(SESSION_ENDED_EVENT, { detail: json?.error?.message }));
      }
      throw new ApiRequestError(
        res.status,
        json?.error?.message ?? `Request failed (${res.status})`,
        json?.error?.details,
      );
    }
    return { data: json.data, meta: json.meta as PageMeta | CursorMeta | undefined };
  })();

  if (getKey) {
    inflightGet.set(getKey, run);
    const clear = () => {
      if (inflightGet.get(getKey) === run) inflightGet.delete(getKey);
    };
    void run.then(clear, clear);
  }

  return run;
}

export const api = {
  async get<T>(path: string, query?: RequestOptions["query"], auth = true): Promise<T> {
    return (await send(path, { query, auth })).data as T;
  },
  async list<T>(path: string, query?: RequestOptions["query"]): Promise<Paged<T>> {
    const { data, meta } = await send(path, { query });
    return { items: data as T[], meta: meta as PageMeta };
  },
  async cursor<T>(path: string, query?: RequestOptions["query"]): Promise<CursorPaged<T>> {
    const { data, meta } = await send(path, { query });
    return { items: data as T[], meta: meta as CursorMeta };
  },
  async post<T>(path: string, body?: unknown, auth = true): Promise<T> {
    return (await send(path, { method: "POST", body, auth })).data as T;
  },
  async patch<T>(path: string, body: unknown, opts?: SaveOptions): Promise<T> {
    return (await send(path, { method: "PATCH", body, ...opts })).data as T;
  },
  async put<T>(path: string, body: unknown, opts?: SaveOptions): Promise<T> {
    return (await send(path, { method: "PUT", body, ...opts })).data as T;
  },
  async delete(path: string): Promise<void> {
    await send(path, { method: "DELETE" });
  },
};
