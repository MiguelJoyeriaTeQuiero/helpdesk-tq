import { createServiceClient } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { priorityLabels, priorityColors, statusColors, statusLabels, formatDateTime } from "@/lib/utils";
import { AlertCircle } from "lucide-react";
import { TicketFilters } from "@/components/tickets/ticket-filters";

interface SearchParams {
  store?: string; category?: string; priority?: string;
  status?: string; from?: string; to?: string; dept?: string;
}

export default async function AdminTickets({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const supabase = await createClient();
  const adminDb = createServiceClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await adminDb
    .from("user_profiles")
    .select("role, department_id")
    .eq("user_id", user.id)
    .single();

  const isSuperAdmin = ["admin", "superadmin"].includes(profile?.role);
  const deptId = profile?.department_id;

  const params = await searchParams;

  let query = adminDb
    .from("tickets")
    .select("*, stores(name, code), departments(name)")
    .order("created_at", { ascending: false });

  // dept_admin: siempre filtra por su departamento
  if (!isSuperAdmin && deptId) query = query.eq("department_id", deptId);
  // superadmin: filtro opcional por departamento
  if (isSuperAdmin && params.dept) query = query.eq("department_id", params.dept);

  if (params.store)    query = query.eq("store_id", params.store);
  if (params.category) query = query.eq("category", params.category);
  if (params.priority) query = query.eq("priority", params.priority);
  if (params.status)   query = query.eq("status", params.status);
  if (params.from)     query = query.gte("created_at", params.from);
  if (params.to)       query = query.lte("created_at", params.to + "T23:59:59");

  // Tickets + filtros en paralelo
  const [{ data: tickets }, { data: stores }, { data: categories }, { data: departments }] =
    await Promise.all([
      query,
      adminDb.from("stores").select("id, name, code").order("code"),
      adminDb.from("ticket_categories").select("id, name").order("name"),
      isSuperAdmin
        ? adminDb.from("departments").select("id, name").order("name")
        : Promise.resolve({ data: [] }),
    ]);

  return (
    <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">Gestión de incidencias</h1>
          <p className="text-slate-500 mt-0.5 text-sm">{tickets?.length ?? 0} incidencia(s)</p>
        </div>
      </div>

      <TicketFilters
        stores={stores ?? []}
        categories={categories ?? []}
        departments={isSuperAdmin ? (departments ?? []) : []}
        currentFilters={params}
        isSuperAdmin={isSuperAdmin}
      />

      <Card>
        <CardContent className="p-0">
          {!tickets?.length ? (
            <div className="text-center py-12">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No se encontraron incidencias.</p>
            </div>
          ) : (
            <>
              {/* ── Tabla: solo en sm+ ── */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Tienda</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Título</th>
                      {isSuperAdmin && (
                        <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">Dpto</th>
                      )}
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">Categoría</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Prioridad</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Estado</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden lg:table-cell">Fecha</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map((ticket) => {
                      const store = ticket.stores as { name: string; code: string } | null;
                      const dept = ticket.departments as { name: string } | null;
                      return (
                        <tr key={ticket.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-medium text-slate-700">{store?.code ?? "—"}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-slate-800 line-clamp-1 max-w-[160px] lg:max-w-[240px] block">
                              {ticket.title}
                            </span>
                          </td>
                          {isSuperAdmin && (
                            <td className="px-4 py-3 hidden md:table-cell">
                              {dept?.name ? (
                                <Badge variant="outline" className="text-[#00557F] border-[#0099F2]/30 text-xs">
                                  {dept.name}
                                </Badge>
                              ) : <span className="text-slate-400">—</span>}
                            </td>
                          )}
                          <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{ticket.category}</td>
                          <td className="px-4 py-3">
                            <Badge className={priorityColors[ticket.priority]}>{priorityLabels[ticket.priority]}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge className={statusColors[ticket.status]}>{statusLabels[ticket.status]}</Badge>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap hidden lg:table-cell">
                            {formatDateTime(ticket.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/admin/tickets/${ticket.id}`}>Ver</Link>
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ── Cards: solo en móvil ── */}
              <div className="sm:hidden divide-y divide-slate-100">
                {tickets.map((ticket) => {
                  const store = ticket.stores as { name: string; code: string } | null;
                  const dept = ticket.departments as { name: string } | null;
                  return (
                    <Link
                      key={ticket.id}
                      href={`/admin/tickets/${ticket.id}`}
                      className="flex flex-col gap-2 px-4 py-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-800 text-sm leading-snug flex-1 min-w-0">
                          {ticket.title}
                        </p>
                        <Badge className={`${statusColors[ticket.status]} shrink-0`}>
                          {statusLabels[ticket.status]}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {store?.code && (
                          <span className="text-xs font-bold text-[#00557F] bg-blue-50 px-2 py-0.5 rounded">
                            {store.code}
                          </span>
                        )}
                        {isSuperAdmin && dept?.name && (
                          <Badge variant="outline" className="text-xs text-[#00557F] border-[#0099F2]/30">
                            {dept.name}
                          </Badge>
                        )}
                        <Badge className={priorityColors[ticket.priority]}>
                          {priorityLabels[ticket.priority]}
                        </Badge>
                        <span className="text-xs text-slate-400">{ticket.category}</span>
                      </div>
                      <p className="text-xs text-slate-400">{formatDateTime(ticket.created_at)}</p>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
