import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: configRows } = await adminDb
      .from("app_config")
      .select("key, value");

    const config: Record<string, string> = {};
    configRows?.forEach((row) => { config[row.key] = row.value; });

    return NextResponse.json({ config });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: profile } = await adminDb
      .from("user_profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Solo el admin puede cambiar la configuración" }, { status: 403 });
    }

    const updates: Record<string, string> = await request.json();

    const results = await Promise.all(
      Object.entries(updates).map(([key, value]) =>
        adminDb
          .from("app_config")
          .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" })
      )
    );

    const errors = results.filter((r) => r.error);
    if (errors.length) {
      console.error("[config PATCH] upsert errors:", errors.map((r) => r.error));
      return NextResponse.json({ error: errors[0].error?.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
