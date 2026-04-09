import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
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
      return NextResponse.json({ error: "Solo el superadmin puede crear usuarios" }, { status: 403 });
    }

    const body = await request.json();
    const { type = "store", email, password, name } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
    }

    // Crear usuario en Supabase Auth
    const { data: newUser, error: authError } = await adminDb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 500 });
    }

    if (type === "dept_admin") {
      const { department_id } = body;
      if (!department_id) {
        return NextResponse.json({ error: "Falta el departamento" }, { status: 400 });
      }

      await adminDb.from("user_profiles").insert({
        user_id: newUser.user.id,
        role: "dept_admin",
        full_name: name,
        department_id,
      });

      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // type === "store"
    const { code } = body;
    if (!code) {
      return NextResponse.json({ error: "Falta el código de tienda" }, { status: 400 });
    }

    const { data: existing } = await adminDb
      .from("stores")
      .select("id")
      .eq("code", code)
      .single();

    if (existing) {
      return NextResponse.json({ error: `El código ${code} ya está en uso` }, { status: 409 });
    }

    await adminDb.from("user_profiles").insert({
      user_id: newUser.user.id,
      role: "store",
      full_name: name,
    });

    const { data: store, error: storeError } = await adminDb
      .from("stores")
      .insert({ name, code, email, user_id: newUser.user.id })
      .select()
      .single();

    if (storeError) {
      return NextResponse.json({ error: storeError.message }, { status: 500 });
    }

    return NextResponse.json({ store }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: stores, error } = await adminDb
      .from("stores")
      .select("*")
      .order("code");

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ stores });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
