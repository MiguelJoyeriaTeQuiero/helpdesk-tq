import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { priorityLabels, priorityColors, statusColors, statusLabels, formatDateTime } from "@/lib/utils";
import { Ticket, Plus, CheckCircle, Clock, AlertCircle } from "lucide-react";

export default async function StoreDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: store } = await supabase
    .from("stores")
    .select("id, name, code")
    .eq("user_id", user.id)
    .single();

  if (!store) redirect("/auth/login");

  // Fetch tickets + conteos en paralelo
  const [{ data: tickets }, { count: openCount }, { count: inProgressCount }, { count: resolvedCount }] =
    await Promise.all([
      supabase
        .from("tickets")
        .select("id, title, status, priority, created_at")
        .eq("store_id", store.id)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("tickets")
        .select("*", { count: "exact", head: true })
        .eq("store_id", store.id)
        .eq("status", "abierta"),
      supabase
        .from("tickets")
        .select("*", { count: "exact", head: true })
        .eq("store_id", store.id)
        .eq("status", "en_progreso"),
      supabase
        .from("tickets")
        .select("*", { count: "exact", head: true })
        .eq("store_id", store.id)
        .in("status", ["resuelta", "cerrada"]),
    ]);

  const allTickets = tickets ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">Bienvenida, {store.code}</h1>
          <p className="text-slate-500 mt-0.5 text-sm">{store.name} — Panel de incidencias</p>
        </div>
        <Button asChild size="sm" className="sm:h-10 sm:px-4 shrink-0">
          <Link href="/store/tickets/new">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">Nueva incidencia</span>
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Abiertas</p>
                <p className="text-3xl font-bold text-blue-600 mt-1">{openCount}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Ticket className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">En progreso</p>
                <p className="text-3xl font-bold text-purple-600 mt-1">{inProgressCount}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Resueltas</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{resolvedCount}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent tickets */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-base">Incidencias recientes</CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/store/tickets">Ver todas</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {allTickets.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">No tienes incidencias todavía.</p>
              <Button className="mt-4" asChild>
                <Link href="/store/tickets/new">Abrir primera incidencia</Link>
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allTickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={`/store/tickets/${ticket.id}`}
                  className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 truncate text-sm">{ticket.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(ticket.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-1.5 ml-3 shrink-0">
                    <Badge className={`${priorityColors[ticket.priority]} hidden sm:inline-flex`}>
                      {priorityLabels[ticket.priority]}
                    </Badge>
                    <Badge className={statusColors[ticket.status]}>
                      {statusLabels[ticket.status]}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
