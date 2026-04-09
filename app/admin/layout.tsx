import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toaster";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const adminDb = createServiceClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  // Solo pedimos role — más robusto ante migraciones parciales
  const { data: profile, error } = await adminDb
    .from("user_profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (error || !profile) redirect("/auth/login");

  const role = profile.role;
  const isAllowed = role === "admin" || role === "superadmin" || role === "dept_admin";
  if (!isAllowed) redirect("/auth/login");

  // Nombre del departamento (solo si la tabla ya existe y el usuario es dept_admin)
  let deptName: string | undefined;
  if (role === "dept_admin") {
    try {
      const { data: up } = await adminDb
        .from("user_profiles")
        .select("department_id")
        .eq("user_id", user.id)
        .single();

      if (up?.department_id) {
        const { data: dept } = await adminDb
          .from("departments")
          .select("name")
          .eq("id", up.department_id)
          .single();
        deptName = dept?.name;
      }
    } catch {
      // tabla no existe aún — ignorar
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        role={role as "superadmin" | "dept_admin" | "admin"}
        userId={user.id}
        userEmail={user.email}
        deptName={deptName}
      />
      <main className="flex-1 lg:ml-64 min-h-screen">
        <div className="p-4 sm:p-6 lg:p-8 pt-16 sm:pt-16 lg:pt-8">
          {children}
        </div>
      </main>
      <Toaster />
    </div>
  );
}
