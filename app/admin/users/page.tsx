import { createServiceClient } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { CreateUserDialog } from "@/components/tickets/create-user-dialog";
import { UserActions } from "@/components/tickets/user-actions";
import { CategoryManager } from "@/components/tickets/category-manager";
import { DepartmentManager } from "@/components/tickets/department-manager";
import { Users, Store, Building2 } from "lucide-react";

export default async function AdminUsers() {
  const supabase = await createClient();
  const adminDb = createServiceClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await adminDb
    .from("user_profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  // Solo superadmin puede gestionar usuarios
  if (!["admin", "superadmin"].includes(profile?.role)) redirect("/admin/dashboard");

  const [
    { data: stores },
    { data: categories },
    { data: deptAdmins },
    { data: departments },
  ] = await Promise.all([
    adminDb.from("stores").select("*").order("code"),
    adminDb.from("ticket_categories").select("*, departments(name)").order("name"),
    adminDb.from("user_profiles")
      .select("id, full_name, user_id, created_at, department_id, departments(id, name, slug)")
      .eq("role", "dept_admin")
      .order("created_at"),
    adminDb.from("departments").select("id, slug, name, monday_board_ids").order("name"),
  ]);

  // Get ticket counts per store
  const { data: ticketCounts } = await adminDb
    .from("tickets")
    .select("store_id")
    .in("status", ["abierta", "en_progreso"]);

  const countMap: Record<string, number> = {};
  ticketCounts?.forEach((t) => {
    countMap[t.store_id] = (countMap[t.store_id] ?? 0) + 1;
  });

  // Group categories by department
  const catsByDept: Record<string, { id: string; name: string; is_default: boolean; department_id: string }[]> = {};
  categories?.forEach((c) => {
    const deptId = c.department_id ?? "unknown";
    if (!catsByDept[deptId]) catsByDept[deptId] = [];
    catsByDept[deptId].push(c);
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">Usuarios y departamentos</h1>
          <p className="text-slate-500 mt-0.5 text-sm">Gestiona tiendas, responsables y departamentos</p>
        </div>
        <CreateUserDialog />
      </div>

      {/* ── Tiendas ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Store className="w-4 h-4" />
            Tiendas registradas ({stores?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Table sm+ */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Código</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Nombre</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">Email</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Estado</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden lg:table-cell">Incidencias activas</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden lg:table-cell">Registrada</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600"></th>
                </tr>
              </thead>
              <tbody>
                {stores?.map((store) => (
                  <tr key={store.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-[#00557F]">{store.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-700">{store.name}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{store.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={store.is_active ? "success" : "secondary"}>
                        {store.is_active ? "Activa" : "Inactiva"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {countMap[store.id] ? (
                        <Badge variant="info">{countMap[store.id]}</Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs hidden lg:table-cell">{formatDate(store.created_at)}</td>
                    <td className="px-4 py-3">
                      <UserActions store={store} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Cards mobile */}
          <div className="sm:hidden divide-y divide-slate-100">
            {stores?.map((store) => (
              <div key={store.id} className="px-4 py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#00557F] text-sm">{store.code}</span>
                    <span className="text-slate-600 text-sm ml-2">{store.name}</span>
                  </div>
                  <Badge variant={store.is_active ? "success" : "secondary"} className="shrink-0">
                    {store.is_active ? "Activa" : "Inactiva"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 truncate">{store.email}</p>
                <div className="flex items-center justify-between">
                  {countMap[store.id] ? (
                    <Badge variant="info">{countMap[store.id]} incidencias</Badge>
                  ) : (
                    <span className="text-xs text-slate-400">Sin incidencias activas</span>
                  )}
                  <UserActions store={store} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Responsables de departamento ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            Responsables de departamento ({deptAdmins?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!deptAdmins?.length ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No hay responsables creados todavía. Crea uno con el botón &quot;Nuevo usuario&quot;.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="text-left px-4 py-3 font-semibold text-slate-600">Nombre</th>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600">Departamento</th>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">Creado</th>
                  </tr>
                </thead>
                <tbody>
                  {deptAdmins.map((da) => {
                    const dept = (da.departments as unknown) as { id: string; name: string; slug: string } | null;
                    return (
                      <tr key={da.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-700">{da.full_name}</td>
                        <td className="px-4 py-3">
                          {dept ? (
                            <Badge variant="outline" className="text-[#00557F] border-[#0099F2]/30">
                              {dept.name}
                            </Badge>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-400 text-xs hidden md:table-cell">
                          {formatDate(da.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Gestión de departamentos (Monday boards + categorías) ── */}
      <DepartmentManager
        departments={departments ?? []}
        categoriesByDept={catsByDept}
      />
    </div>
  );
}
