import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { sendTicketResolvedEmail } from "@/lib/resend/send";

const STATUS_LABELS: Record<string, string> = {
  abierta: "Abierta",
  en_progreso: "En progreso",
  resuelta: "Resuelta",
  cerrada: "Cerrada",
};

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

    if (!["admin", "superadmin", "dept_admin"].includes(profile?.role)) {
      return NextResponse.json({ error: "No autorizado para actualizar tickets" }, { status: 403 });
    }

    const body = await request.json();
    const { status, priority, category } = body;

    // Ticket actual
    const { data: currentTicket } = await adminDb
      .from("tickets")
      .select("status, store_id, title, department_id")
      .eq("id", id)
      .single();

    const updateData: Record<string, string> = {};
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;
    if (category) updateData.category = category;

    const { data: ticket, error } = await adminDb
      .from("tickets")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Notificaciones y emails en segundo plano — no bloquean la respuesta
    if (status && status !== currentTicket?.status) {
      void (async () => {
        try {
          const { data: store } = await adminDb
            .from("stores")
            .select("name, email, user_id")
            .eq("id", currentTicket?.store_id)
            .single();

          if (store?.user_id) {
            await adminDb.from("notifications").insert({
              user_id: store.user_id,
              type: "status_change",
              title: `Incidencia actualizada: ${currentTicket?.title ?? ticket.title}`,
              body: `Estado cambiado a: ${STATUS_LABELS[status] ?? status}`,
              ticket_id: id,
            });
          }

          if (status === "resuelta" && currentTicket?.status !== "resuelta" && store) {
            await sendTicketResolvedEmail({
              storeEmail: store.email,
              storeName: store.name,
              ticketTitle: currentTicket?.title ?? ticket.title,
            });
          }
        } catch (bgErr) {
          console.error("Error en notificaciones de estado:", bgErr);
        }
      })();
    }

    return NextResponse.json({ ticket });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { data: ticket, error } = await adminDb
      .from("tickets")
      .select("*, stores(name, code)")
      .eq("id", id)
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 404 });

    const { data: comments } = await adminDb
      .from("ticket_comments")
      .select("*")
      .eq("ticket_id", id)
      .order("created_at", { ascending: true });

    return NextResponse.json({ ticket, comments: comments ?? [] });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
