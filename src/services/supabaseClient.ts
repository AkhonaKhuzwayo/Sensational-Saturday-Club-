import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)
  ?.trim()
  .replace(/\/+$/, "");
const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
const supabasePublishableKey = rawKey?.replace(/[^\x21-\x7E]/g, "");
const supabaseAnonKey = supabasePublishableKey;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured && supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

export interface StoredAuthSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: {
    id: string;
    email?: string;
  };
}

const SESSION_STORAGE_KEY = "ssc_supabase_session_v1";

export function getStoredSession(): StoredAuthSession | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredAuthSession;
  } catch {
    return null;
  }
}

export function setStoredSession(session: StoredAuthSession | null): void {
  if (typeof localStorage === "undefined") return;
  if (!session) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }
}

export function getSupabaseConfig() {
  return {
    url: supabaseUrl ?? "",
    anonKey: supabaseAnonKey ?? "",
  };
}

export async function supabaseRest<T>(
  pathWithQuery: string,
  options?: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: Record<string, unknown>;
    prefer?: string;
    useUserToken?: boolean;
  }
): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new Error("OFFLINE_CONNECTION_REQUIRED");
  }
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }

  const session = getStoredSession();
  const bearerToken =
    options?.useUserToken !== false && session?.access_token
      ? session.access_token
      : supabaseAnonKey;

  const headers: Record<string, string> = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${bearerToken}`,
    "Content-Type": "application/json",
  };

  if (options?.prefer) {
    headers.Prefer = options.prefer;
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/${pathWithQuery}`, {
    method: options?.method ?? "GET",
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `SUPABASE_HTTP_${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function supabaseAuthRequest<T>(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new Error("OFFLINE_CONNECTION_REQUIRED");
  }
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }

  const response = await fetch(`${supabaseUrl}/auth/v1/${endpoint}`, {
    method: "POST",
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.msg || data?.error_description || "AUTH_REQUEST_FAILED");
  }
  return data as T;
}