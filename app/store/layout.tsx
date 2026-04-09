import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toaster";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (profile?.role !== "store") redirect("/auth/login");

  const { data: store } = await supabase
    .from("stores")
    .select("name, code")
    .eq("user_id", user.id)
    .single();

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        role="store"
        userId={user.id}
        userEmail={user.email}
        storeName={store ? `${store.code} — ${store.name}` : undefined}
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
