import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import { env } from "@/lib/env";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const errorParam = requestUrl.searchParams.get("error");
  const next = requestUrl.searchParams.get("next") || "/dashboard";

  if (errorParam) {
    const errorReason = requestUrl.searchParams.get("error_description") || errorParam;
    const redirectUrl = new URL("/sign-in", request.url);
    redirectUrl.searchParams.set(
      "error",
      errorReason === "user_cancelled" ? "access_denied" : "oauth_callback_failed",
    );
    return NextResponse.redirect(redirectUrl);
  }

  if (code) {
    const response = NextResponse.redirect(new URL(next, request.url));

    const supabase = createServerClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      },
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return response;
    }

    console.error("Supabase exchangeCodeForSession error:", error);
    const fallbackUrl = new URL("/sign-in", request.url);
    fallbackUrl.searchParams.set("error", "token_exchange_error");
    fallbackUrl.searchParams.set("error_description", error.message);
    return NextResponse.redirect(fallbackUrl);
  }

  // Return user to sign-in with error if code missing
  const fallbackUrl = new URL("/sign-in", request.url);
  fallbackUrl.searchParams.set("error", "token_exchange_error");
  return NextResponse.redirect(fallbackUrl);
}
