import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: profile } = await adminDb
      .from("user_profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();
    if (!["admin", "superadmin"].includes(profile?.role)) {
      return NextResponse.json({ error: "Solo el superadmin puede modificar usuarios" }, { status: 403 });
    }

    const body = await request.json();

    // Cambio de contraseña
    if (body.password !== undefined) {
      if (body.password.length < 8) {
        return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
      }
      // Obtener el user_id del auth a partir del store
      const { data: store } = await adminDb
        .from("stores")
        .select("user_id")
        .eq("id", id)
        .single();

      if (!store?.user_id) {
        return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
      }

      const { error } = await adminDb.auth.admin.updateUserById(store.user_id, {
        password: body.password,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    // Activar / desactivar
    const { data: storeUpdated, error } = await adminDb
      .from("stores")
      .update({ is_active: body.is_active })
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ store: storeUpdated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
