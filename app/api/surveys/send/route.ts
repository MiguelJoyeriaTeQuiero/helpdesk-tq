import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { sendSurveyEmail } from "@/lib/resend/send";
import { getMonthName } from "@/lib/utils";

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
      return NextResponse.json({ error: "Solo el admin puede enviar encuestas" }, { status: 403 });
    }

    // Obtener config
    const { data: configRows } = await adminDb
      .from("app_config")
      .select("key, value")
      .in("key", ["survey_google_form_url", "survey_director_emails"]);

    const config: Record<string, string> = {};
    configRows?.forEach((row) => { config[row.key] = row.value; });

    const googleFormUrl = config["survey_google_form_url"];
    const emails: string[] = config["survey_director_emails"]
      ? JSON.parse(config["survey_director_emails"])
      : [];

    if (!googleFormUrl) {
      return NextResponse.json({ error: "URL del Google Form no configurada. Ve a Encuestas → Configuración y guarda de nuevo." }, { status: 400 });
    }
    if (!emails.length) {
      return NextResponse.json({ error: "No hay destinatarios configurados. Ve a Encuestas → Configuración y guarda de nuevo." }, { status: 400 });
    }

    const month = getMonthName(new Date());

    // Enviar emails en paralelo
    await Promise.allSettled(
      emails.map((email) =>
        sendSurveyEmail({ recipientEmail: email, googleFormUrl, month })
      )
    );

    // Registrar el envío
    await adminDb.from("survey_sends").insert({
      google_form_url: googleFormUrl,
      recipients: emails,
    });

    return NextResponse.json({ success: true, sent: emails.length });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
