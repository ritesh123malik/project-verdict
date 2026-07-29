import "server-only";
import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

// This client uses the service role key, bypassing RLS entirely.
// The 'server-only' package guarantees this file will throw a build error
// if accidentally imported into a client component bundle.
export const supabaseServer = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
);
