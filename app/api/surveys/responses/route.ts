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
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Solo el admin puede registrar respuestas" }, { status: 403 });
    }

    const { director_name, score, comments, survey_send_id } = await request.json();

    if (!director_name || !score) {
      return NextResponse.json({ error: "director_name y score son obligatorios" }, { status: 400 });
    }

    const { data, error } = await adminDb
      .from("survey_responses")
      .insert({
        director_name,
        score: parseInt(score),
        comments: comments ?? null,
        survey_send_id: survey_send_id ?? null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ response: data }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
