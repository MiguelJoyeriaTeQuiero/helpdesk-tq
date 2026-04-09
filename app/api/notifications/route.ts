import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/notifications — devuelve las notificaciones no leídas del usuario autenticado
export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: notifications, error } = await adminDb
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .eq("read", false)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ notifications: notifications ?? [] });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

// PATCH /api/notifications — marca como leídas (todas o una concreta)
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const { id } = body; // si se pasa id, marca solo esa; si no, marca todas

    const query = adminDb
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id);

    if (id) query.eq("id", id);

    const { error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
