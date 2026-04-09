import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { priorityLabels, priorityColors, statusColors, statusLabels, formatDateTime } from "@/lib/utils";
import { ArrowLeft, Paperclip } from "lucide-react";
import { TicketAdminActions } from "@/components/tickets/ticket-admin-actions";

export default async function AdminTicketDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: ticket } = await supabase
    .from("tickets")
    .select("*, stores(name, code, email)")
    .eq("id", id)
    .single();

  if (!ticket) notFound();

  const { data: comments } = await supabase
    .from("ticket_comments")
    .select("*")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  const { data: categories } = await supabase
    .from("ticket_categories")
    .select("id, name")
    .order("name");

  const store = ticket.stores as { name: string; code: string; email: string } | null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/tickets"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-[#00557F] truncate">{ticket.title}</h1>
          {store && (
            <p className="text-slate-500 text-sm">{store.code} — {store.name}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: ticket details */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap gap-2">
                <Badge className={statusColors[ticket.status]}>{statusLabels[ticket.status]}</Badge>
                <Badge className={priorityColors[ticket.priority]}>{priorityLabels[ticket.priority]}</Badge>
                <Badge variant="outline">{ticket.category}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">Descripción</p>
                <p className="text-slate-700 whitespace-pre-wrap">{ticket.description}</p>
              </div>
              <div className="flex flex-wrap gap-3 sm:gap-6 text-sm text-slate-500 pt-2 border-t">
                <div><span className="font-medium">Creada:</span> {formatDateTime(ticket.created_at)}</div>
                <div><span className="font-medium">Actualizada:</span> {formatDateTime(ticket.updated_at)}</div>
                {ticket.resolved_at && (
                  <div><span className="font-medium">Resuelta:</span> {formatDateTime(ticket.resolved_at)}</div>
                )}
              </div>
              {ticket.attachments?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-400 mb-2">Adjuntos</p>
                  <div className="flex flex-wrap gap-2">
                    {ticket.attachments.map((url: string, i: number) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-[#00557F] hover:underline bg-blue-50 px-3 py-1 rounded-full"
                      >
                        <Paperclip className="w-3 h-3" />
                        Adjunto {i + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Comentarios ({comments?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {comments?.map((comment) => (
                <div key={comment.id} className="bg-slate-50 rounded-lg p-3">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{comment.body}</p>
                  <p className="text-xs text-slate-400 mt-1">{formatDateTime(comment.created_at)}</p>
                </div>
              ))}
              {!comments?.length && (
                <p className="text-sm text-slate-400 text-center py-2">Sin comentarios.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: admin actions */}
        <TicketAdminActions
          ticket={ticket}
          categories={categories ?? []}
          ticketId={id}
        />
      </div>
    </div>
  );
}
