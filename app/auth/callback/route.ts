import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? "/";

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );

  let sessionError = null;

  if (code) {
    // PKCE flow (OAuth / magic link nuevo)
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    sessionError = error;
  } else if (token_hash && type) {
    // Magic link clásico con token_hash
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: type as "magiclink" | "email" });
    sessionError = error;
  }

  if (!sessionError) {
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("role")
        .eq("user_id", user.id)
        .single();

      if (profile?.role === "admin") {
        return NextResponse.redirect(`${origin}/admin/dashboard`);
      } else if (profile?.role === "store") {
        return NextResponse.redirect(`${origin}/store/dashboard`);
      }
    }

    return NextResponse.redirect(`${origin}${next}`);
  }

  console.error("Auth callback error:", sessionError);
  return NextResponse.redirect(`${origin}/auth/login?error=auth_error`);
}
