"use client";

import { useEffect, useState, useRef, useCallback, useId } from "react";
import { createClient } from "@/lib/supabase/client";
import { Bell } from "lucide-react";
import Link from "next/link";

interface Notification {
  id: string;
  type: "new_ticket" | "status_change";
  title: string;
  body: string | null;
  ticket_id: string | null;
  read: boolean;
  created_at: string;
}

interface NotificationsBellProps {
  userId: string;
}

export function NotificationsBell({ userId }: NotificationsBellProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // useId garantiza un ID único por instancia del componente
  // (se renderiza dos veces: sidebar desktop + barra móvil)
  const instanceId = useId();

  // Cliente estabilizado en ref — no cambia entre renders
  const supabaseRef = useRef(createClient());

  const fetchNotifications = useCallback(async () => {
    const res = await fetch("/api/notifications");
    if (!res.ok) return;
    const { notifications: data } = await res.json();
    setNotifications(data ?? []);
  }, []);

  useEffect(() => {
    const supabase = supabaseRef.current;
    // Nombre de canal único por instancia: evita colisión cuando el componente
    // se monta dos veces (sidebar escritorio + barra móvil)
    const channelName = `notif-${userId}-${instanceId.replace(/:/g, "")}`;

    fetchNotifications();

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, instanceId]); // instanceId es estable (useId no cambia entre renders)

  // Cerrar al hacer click fuera
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setNotifications([]);
    setOpen(false);
  }

  async function markOneRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }

  const unreadCount = notifications.length;

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative flex items-center justify-center w-8 h-8 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition-colors"
        aria-label="Notificaciones"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold text-white"
            style={{ background: "#ef4444" }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute left-full ml-2 top-0 w-80 rounded-xl shadow-xl border border-white/10 z-50 overflow-hidden"
          style={{ background: "#003d5c" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <span className="text-white font-semibold text-sm">Notificaciones</span>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-white/50 hover:text-white/80 transition-colors font-medium"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          {/* Lista */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-6 text-center text-white/40 text-sm">
                Sin notificaciones nuevas
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                >
                  {/* Punto azul */}
                  <div
                    className="mt-1.5 shrink-0 w-2 h-2 rounded-full"
                    style={{ background: "#0099F2" }}
                  />

                  {/* Contenido */}
                  <div className="flex-1 min-w-0">
                    {n.ticket_id ? (
                      <Link
                        href={`/admin/tickets/${n.ticket_id}`}
                        onClick={() => { markOneRead(n.id); setOpen(false); }}
                        className="block"
                      >
                        <p className="text-white text-sm font-semibold leading-tight truncate">
                          {n.title}
                        </p>
                        {n.body && (
                          <p className="text-white/50 text-xs mt-0.5 truncate">{n.body}</p>
                        )}
                        <p className="text-white/30 text-xs mt-1">
                          {new Date(n.created_at).toLocaleString("es-ES", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </Link>
                    ) : (
                      <div>
                        <p className="text-white text-sm font-semibold leading-tight">
                          {n.title}
                        </p>
                        {n.body && (
                          <p className="text-white/50 text-xs mt-0.5">{n.body}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Botón × */}
                  <button
                    onClick={() => markOneRead(n.id)}
                    className="shrink-0 text-white/20 hover:text-white/60 transition-colors text-lg leading-none mt-0.5"
                    aria-label="Marcar como leída"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
