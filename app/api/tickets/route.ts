import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { sendNewTicketEmail, sendDeptAdminNotificationEmail } from "@/lib/resend/send";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminDb = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await request.json();
    const { title, description, category, priority, store_id, attachments, department_id } = body;

    if (!title || !description || !category || !priority || !store_id || !department_id) {
      return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
    }

    const { data: ticket, error } = await adminDb
      .from("tickets")
      .insert({ title, description, category, priority, store_id, attachments: attachments ?? [], department_id })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Datos de la tienda y departamento en paralelo
    const [{ data: store }, { data: department }, { data: deptAdmin }] = await Promise.all([
      adminDb.from("stores").select("name, code").eq("id", store_id).single(),
      adminDb.from("departments").select("name").eq("id", department_id).single(),
      adminDb.from("user_profiles")
        .select("user_id, full_name")
        .eq("role", "dept_admin")
        .eq("department_id", department_id)
        .single(),
    ]);

    // Emails y notificaciones en segundo plano — no bloquean la respuesta
    void (async () => {
      try {
        // Email al responsable del departamento
        if (store && deptAdmin?.user_id) {
          const [{ data: authUser }] = await Promise.all([
            adminDb.auth.admin.getUserById(deptAdmin.user_id),
          ]);
          if (authUser?.user?.email) {
            await sendDeptAdminNotificationEmail({
              deptAdminEmail: authUser.user.email,
              deptAdminName: deptAdmin.full_name ?? "Responsable",
              deptName: department?.name ?? "Tu departamento",
              storeName: store.name,
              storeCode: store.code,
              ticketTitle: title,
              category,
              priority,
              ticketId: ticket.id,
              description,
            });
          }

          // Notificación in-app para el dept_admin
          await adminDb.from("notifications").insert({
            user_id: deptAdmin.user_id,
            type: "new_ticket",
            title: `Nueva incidencia: ${title}`,
            body: `${store.code} — ${category} · ${priority}`,
            ticket_id: ticket.id,
          });
        }

        // Email al superadmin
        const { data: config } = await adminDb
          .from("app_config").select("value").eq("key", "admin_email").single();
        if (store && config?.value) {
          await sendNewTicketEmail({
            adminEmail: config.value,
            storeName: store.name,
            storeCode: store.code,
            ticketTitle: title,
            category,
            priority,
            ticketId: ticket.id,
            description,
          });
        }
      } catch (bgErr) {
        console.error("Error en notificaciones de segundo plano:", bgErr);
      }
    })();

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
