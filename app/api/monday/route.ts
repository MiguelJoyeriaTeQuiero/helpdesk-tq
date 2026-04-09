import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getBoardItems, createMondayItem } from "@/lib/monday/client";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get("boardId");

    if (!boardId) {
      return NextResponse.json({ error: "boardId requerido" }, { status: 400 });
    }

    const board = await getBoardItems(boardId);
    return NextResponse.json({ board });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    console.error("Error Monday GET:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Solo el admin puede crear proyectos" }, { status: 403 });
    }

    const { boardId, name, description } = await request.json();

    if (!boardId || !name) {
      return NextResponse.json({ error: "boardId y name son obligatorios" }, { status: 400 });
    }

    const item = await createMondayItem({ boardId, itemName: name });

    // Guardar en la tabla local de proyectos
    await supabase.from("projects").insert({
      name,
      description: description ?? null,
      monday_item_id: item.id,
      monday_board_id: boardId,
      status: "en_progreso",
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    console.error("Error Monday POST:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
