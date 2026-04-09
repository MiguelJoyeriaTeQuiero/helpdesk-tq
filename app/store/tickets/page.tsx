import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { priorityLabels, priorityColors, statusColors, statusLabels, formatDateTime } from "@/lib/utils";
import { Plus, AlertCircle } from "lucide-react";

export default async function StoreTickets() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: store } = await supabase
    .from("stores")
    .select("id, name, code")
    .eq("user_id", user.id)
    .single();

  if (!store) redirect("/auth/login");

  const { data: tickets } = await supabase
    .from("tickets")
    .select("*")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });

  const allTickets = tickets ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">Mis incidencias</h1>
          <p className="text-slate-500 mt-0.5 text-sm">{allTickets.length} incidencia(s) en total</p>
        </div>
        <Button asChild size="sm" className="sm:h-10 sm:px-4 shrink-0">
          <Link href="/store/tickets/new">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">Nueva incidencia</span>
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {allTickets.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">No tienes incidencias registradas.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allTickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={`/store/tickets/${ticket.id}`}
                  className="flex items-start justify-between px-4 sm:px-6 py-3 sm:py-4 hover:bg-slate-50 transition-colors gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 text-sm">{ticket.title}</p>
                    <p className="text-sm text-slate-500 mt-0.5 line-clamp-1 hidden sm:block">{ticket.description}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{ticket.category} · {formatDateTime(ticket.created_at)}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 items-end shrink-0">
                    <Badge className={statusColors[ticket.status]}>
                      {statusLabels[ticket.status]}
                    </Badge>
                    <Badge className={`${priorityColors[ticket.priority]} hidden sm:inline-flex`}>
                      {priorityLabels[ticket.priority]}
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
