import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function RootPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  const role = profile?.role;

  if (role === "superadmin" || role === "admin" || role === "dept_admin") {
    redirect("/admin/dashboard");
  } else if (role === "store") {
    redirect("/store/dashboard");
  }

  redirect("/auth/login");
}
