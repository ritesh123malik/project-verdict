import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

// This client is safe to import in browser components.
// It uses cookies instead of localStorage, which is required for SSR auth flows (PKCE).
export const supabaseClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
