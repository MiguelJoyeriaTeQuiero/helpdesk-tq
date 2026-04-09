import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SurveysView } from "@/components/surveys/surveys-view";

export default async function AdminSurveys() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: configRows } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", ["survey_google_form_url", "survey_director_emails", "survey_send_day"]);

  const config: Record<string, string> = {};
  configRows?.forEach((row) => { config[row.key] = row.value; });

  const { data: sends } = await supabase
    .from("survey_sends")
    .select("*")
    .order("sent_at", { ascending: false })
    .limit(10);

  const { data: responses } = await supabase
    .from("survey_responses")
    .select("*")
    .order("submitted_at", { ascending: false })
    .limit(50);

  return (
    <div className="max-w-5xl mx-auto">
      <SurveysView
        initialConfig={config}
        recentSends={sends ?? []}
        responses={responses ?? []}
      />
    </div>
  );
}
