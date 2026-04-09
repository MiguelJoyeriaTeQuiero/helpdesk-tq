import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: departments, error } = await adminDb
      .from("departments")
      .select("id, slug, name, monday_board_ids")
      .order("name");

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ departments });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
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

    if (!["admin", "superadmin"].includes(profile?.role)) {
      return NextResponse.json({ error: "Solo el superadmin puede modificar departamentos" }, { status: 403 });
    }

    const { id, monday_board_ids } = await request.json();
    if (!id) return NextResponse.json({ error: "Falta el id del departamento" }, { status: 400 });

    const { data, error } = await adminDb
      .from("departments")
      .update({ monday_board_ids })
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ department: data });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
