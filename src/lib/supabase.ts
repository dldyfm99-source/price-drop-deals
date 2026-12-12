import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

const PLACEHOLDER_URLS = new Set([
  "",
  "https://your-project-id.supabase.co",
  "your-supabase-url",
]);

const PLACEHOLDER_KEYS = new Set([
  "",
  "your-supabase-anon-key",
  "your-anon-key",
]);

export function isSupabaseConfigured(): boolean {
  return (
    !PLACEHOLDER_URLS.has(supabaseUrl) &&
    !PLACEHOLDER_KEYS.has(supabaseAnonKey) &&
    supabaseUrl.startsWith("http")
  );
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return cachedClient;
}
