// Supabase Edge Function: send-surveys
// Se ejecuta como cron cada día a las 09:00 UTC
// Verifica si es el día configurado para enviar la encuesta mensual

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_URL = "https://api.resend.com/emails";

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: Deno.env.get("RESEND_FROM_EMAIL") ?? "HelpDesk TQ <helpdesk@tqjoyeria.com>",
      to,
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend error: ${res.status} - ${body}`);
  }
}

function surveyEmailHtml(googleFormUrl: string, month: string): string {
  return `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Encuesta IT ${month}</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:#1e3a5f;padding:24px 32px;">
            <h1 style="margin:0;color:white;font-size:20px;font-weight:700;">HelpDesk TQ</h1>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">Encuesta de Satisfacción IT · ${month}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 16px;">
              Te invitamos a valorar el desempeño del equipo IT de TQ Joyería este mes. Tu opinión es clave para seguir mejorando.
            </p>
            <div style="text-align:center;margin:32px 0;">
              <a href="${googleFormUrl}" style="display:inline-block;background:#1e3a5f;color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;">
                Completar encuesta
              </a>
            </div>
            <p style="color:#94a3b8;font-size:12px;margin:0;">Si el botón no funciona: ${googleFormUrl}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

Deno.serve(async (_req: Request) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Obtener configuración
    const { data: configRows } = await supabase
      .from("app_config")
      .select("key, value")
      .in("key", ["survey_google_form_url", "survey_director_emails", "survey_send_day"]);

    const config: Record<string, string> = {};
    configRows?.forEach((row: { key: string; value: string }) => {
      config[row.key] = row.value;
    });

    const sendDay = parseInt(config["survey_send_day"] ?? "1", 10);
    const todayDay = new Date().getDate();

    if (todayDay !== sendDay) {
      return new Response(
        JSON.stringify({ message: `Hoy es día ${todayDay}, envío programado para el día ${sendDay}` }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    const googleFormUrl = config["survey_google_form_url"];
    if (!googleFormUrl) {
      return new Response(
        JSON.stringify({ error: "URL del formulario no configurada" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const emails: string[] = config["survey_director_emails"]
      ? JSON.parse(config["survey_director_emails"])
      : [];

    if (!emails.length) {
      return new Response(
        JSON.stringify({ error: "No hay destinatarios configurados" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const month = new Date().toLocaleDateString("es-ES", { month: "long", year: "numeric" });
    const subject = `[HelpDesk TQ] Encuesta de satisfacción IT — ${month}`;

    const results = await Promise.allSettled(
      emails.map((email) =>
        sendEmail(email, subject, surveyEmailHtml(googleFormUrl, month))
      )
    );

    const sent = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    // Registrar el envío
    await supabase.from("survey_sends").insert({
      google_form_url: googleFormUrl,
      recipients: emails,
    });

    return new Response(
      JSON.stringify({ success: true, sent, failed }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Edge Function error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Error desconocido" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
