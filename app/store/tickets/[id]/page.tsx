"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { priorityLabels, priorityColors, statusColors, statusLabels, formatDateTime } from "@/lib/utils";
import { ArrowLeft, Paperclip, MessageSquare, Loader2, Send } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";

interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  attachments: string[];
  created_at: string;
  updated_at: string;
  stores?: { name: string; code: string };
}

interface Comment {
  id: string;
  body: string;
  author_id: string;
  created_at: string;
}

export default function StoreTicketDetail() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const supabase = createClient();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentBody, setCommentBody] = useState("");
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth/login"); return; }
      setUserId(user.id);

      const res = await fetch(`/api/tickets/${id}`);
      if (!res.ok) { router.push("/store/tickets"); return; }
      const data = await res.json();
      setTicket(data.ticket);
      setComments(data.comments);
      setLoading(false);
    }
    load();
  }, [id]);

  async function sendComment() {
    if (!commentBody.trim()) return;
    setSending(true);
    const res = await fetch(`/api/tickets/${id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: commentBody }),
    });
    if (res.ok) {
      const { comment } = await res.json();
      setComments((prev) => [...prev, comment]);
      setCommentBody("");
    } else {
      toast({ variant: "destructive", title: "Error al enviar comentario" });
    }
    setSending(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#00557F]" />
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/store/tickets"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <h1 className="text-xl font-bold text-[#00557F] truncate">{ticket.title}</h1>
      </div>

      {/* Ticket info */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 flex-wrap">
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
          <div className="flex gap-6 text-sm text-slate-500">
            <div>
              <span className="font-medium">Creada:</span> {formatDateTime(ticket.created_at)}
            </div>
            <div>
              <span className="font-medium">Actualizada:</span> {formatDateTime(ticket.updated_at)}
            </div>
          </div>

          {ticket.attachments?.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 mb-2">Adjuntos</p>
              <div className="flex flex-wrap gap-2">
                {ticket.attachments.map((url, i) => (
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
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            Comentarios ({comments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {comments.length === 0 && (
            <p className="text-slate-400 text-sm text-center py-4">No hay comentarios todavía.</p>
          )}
          {comments.map((comment) => (
            <div
              key={comment.id}
              className={`rounded-lg p-3 ${comment.author_id === userId ? "bg-blue-50 ml-4 sm:ml-8" : "bg-slate-50 mr-4 sm:mr-8"}`}
            >
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{comment.body}</p>
              <p className="text-xs text-slate-400 mt-1">{formatDateTime(comment.created_at)}</p>
            </div>
          ))}

          {ticket.status !== "cerrada" && (
            <div className="space-y-2 pt-2 border-t">
              <Textarea
                placeholder="Escribe un comentario o actualización..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                rows={3}
              />
              <Button onClick={sendComment} disabled={sending || !commentBody.trim()} size="sm">
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Enviar
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
