"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Loader2, RefreshCw, Plus, CheckCircle, Clock, AlertCircle, Building2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MondayBoard, MondayItem } from "@/lib/monday/client";

interface BoardData {
  id: string;
  name: string;
  data: MondayBoard | null;
  error: string | null;
}

interface DeptOption {
  id: string;
  slug: string;
  name: string;
  monday_board_ids: string[];
}

interface ProjectsViewProps {
  boards: BoardData[];
  isSuperAdmin?: boolean;
  allDepts?: DeptOption[];
}

const PRIORITY_LABELS = ["alta", "media", "baja", "high", "medium", "low", "critical"];
const NOT_STARTED = ["no iniciado", "not started", "pendiente", "sin iniciar", "nuevo", "new"];
const DONE_LABELS  = ["done", "completado", "terminado", "finalizado", "listo", "cerrado"];

function getItemStatus(item: MondayItem): string {
  const byId = item.column_values.find((cv) => cv.id === "status");
  if (byId?.text) return byId.text;
  const byType = item.column_values.find(
    (cv) => cv.type === "color" && cv.text && !PRIORITY_LABELS.includes(cv.text.toLowerCase())
  );
  return byType?.text || item.state || "Sin estado";
}

function getItemPriority(item: MondayItem): string | null {
  const col = item.column_values.find(
    (cv) => cv.type === "color" && cv.text && PRIORITY_LABELS.includes(cv.text.toLowerCase())
  );
  return col?.text ?? null;
}

function classifyItem(item: MondayItem): "done" | "inProgress" | "notStarted" {
  const status = getItemStatus(item).toLowerCase();
  if (DONE_LABELS.some((k) => status.includes(k)) || item.state === "done") return "done";
  if (NOT_STARTED.some((k) => status.includes(k))) return "notStarted";
  return "inProgress";
}

export function ProjectsView({ boards, isSuperAdmin = false, allDepts = [] }: ProjectsViewProps) {
  const [activeTab, setActiveTab] = useState(0);
  const [boardsState, setBoardsState] = useState(boards);
  const [selectedDeptId, setSelectedDeptId] = useState(allDepts[0]?.id ?? "");
  const [loadingDept, setLoadingDept] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [newItemOpen, setNewItemOpen] = useState(false);
  const [newItem, setNewItem] = useState({ name: "", description: "" });
  const [creating, setCreating] = useState(false);

  const current = boardsState[activeTab];

  async function loadDept(deptId: string) {
    const dept = allDepts.find((d) => d.id === deptId);
    if (!dept?.monday_board_ids?.length) {
      setBoardsState([]);
      setSelectedDeptId(deptId);
      setActiveTab(0);
      return;
    }
    setLoadingDept(true);
    setSelectedDeptId(deptId);
    const results = await Promise.allSettled(
      dept.monday_board_ids.map((id) =>
        fetch(`/api/monday?boardId=${id}`).then((r) => r.json())
      )
    );
    const newBoards = dept.monday_board_ids.map((id, i) => ({
      id,
      name: results[i].status === "fulfilled" ? results[i].value.board?.name ?? `Tablero ${id}` : `Tablero ${id}`,
      data: results[i].status === "fulfilled" ? results[i].value.board : null,
      error: results[i].status === "rejected" ? "Error al cargar" : null,
    }));
    setBoardsState(newBoards);
    setActiveTab(0);
    setLoadingDept(false);
  }

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/monday?boardId=${current.id}`);
      const json = await res.json();
      if (res.ok) {
        setBoardsState((prev) =>
          prev.map((b, i) =>
            i === activeTab ? { ...b, data: json.board, error: null } : b
          )
        );
      } else {
        throw new Error(json.error);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error desconocido";
      setBoardsState((prev) =>
        prev.map((b, i) => (i === activeTab ? { ...b, error: msg } : b))
      );
    }
    setRefreshing(false);
  }

  async function createItem() {
    if (!newItem.name) return;
    setCreating(true);
    const res = await fetch("/api/monday", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        boardId: current.id,
        name: newItem.name,
        description: newItem.description,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast({ title: `"${newItem.name}" creado en ${current.name}` });
      setNewItemOpen(false);
      setNewItem({ name: "", description: "" });
      refresh();
    } else {
      toast({ variant: "destructive", title: "Error al crear el proyecto", description: data.error });
    }
    setCreating(false);
  }

  const items = current.data?.items_page?.items ?? [];
  const done       = items.filter((i) => classifyItem(i) === "done");
  const inProgress = items.filter((i) => classifyItem(i) === "inProgress");
  const notStarted = items.filter((i) => classifyItem(i) === "notStarted");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start sm:items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">Proyectos IT</h1>
          <p className="text-sm mt-0.5" style={{ color: "#7a8fa6" }}>
            Sincronizado con Monday.com
          </p>
        </div>
        <div className="flex gap-2 items-center">
          {isSuperAdmin && allDepts.length > 0 && (
            <Select value={selectedDeptId} onValueChange={loadDept} disabled={loadingDept}>
              <SelectTrigger className="h-8 text-xs w-40 sm:w-48">
                <Building2 className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                <SelectValue placeholder="Departamento" />
              </SelectTrigger>
              <SelectContent>
                {allDepts.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                    {d.monday_board_ids?.length === 0 && " (sin tableros)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing || loadingDept}>
            <RefreshCw className={`w-4 h-4 ${refreshing || loadingDept ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline ml-1">Actualizar</span>
          </Button>
          <Dialog open={newItemOpen} onOpenChange={setNewItemOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline ml-1">Nuevo ítem</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Crear ítem en {current.name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Nombre</Label>
                  <Input
                    placeholder="Ej: Migración módulo de ventas"
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Descripción (opcional)</Label>
                  <Textarea
                    placeholder="Describe brevemente el proyecto..."
                    value={newItem.description}
                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setNewItemOpen(false)}>Cancelar</Button>
                <Button onClick={createItem} disabled={creating || !newItem.name}>
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Crear en Monday
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#dde8ef]">
        {boardsState.map((board, i) => (
          <button
            key={board.id}
            onClick={() => setActiveTab(i)}
            className="px-4 py-2.5 text-sm font-semibold transition-colors relative"
            style={{
              color: activeTab === i ? "#0099F2" : "#7a8fa6",
              borderBottom: activeTab === i ? "2px solid #0099F2" : "2px solid transparent",
            }}
          >
            {board.name}
            {board.data && (
              <span
                className="ml-2 text-xs px-1.5 py-0.5 rounded-full font-bold"
                style={{
                  background: activeTab === i ? "#e6f4fe" : "#f4f2f0",
                  color: activeTab === i ? "#0099F2" : "#7a8fa6",
                }}
              >
                {board.data.items_page.items.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Board description */}
      {current.data?.description && (
        <p className="text-sm" style={{ color: "#7a8fa6" }}>{current.data.description}</p>
      )}

      {/* Sin tableros */}
      {boardsState.length === 0 && (
        <Card className="border-slate-200">
          <CardContent className="py-12 flex flex-col items-center justify-center gap-2">
            <Building2 className="w-8 h-8 text-slate-300" />
            <p className="text-slate-500 text-sm font-medium">Sin tableros configurados para este departamento.</p>
            <p className="text-slate-400 text-xs">Configúralos en Usuarios / Departamentos.</p>
          </CardContent>
        </Card>
      )}

      {/* Error state */}
      {boardsState.length > 0 && current.error && (
        <Card className="border-red-200">
          <CardContent className="py-8 flex items-center justify-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <p className="text-red-600 font-medium">{current.error}</p>
          </CardContent>
        </Card>
      )}

      {/* Content */}
      {boardsState.length > 0 && !current.error && (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: "Total",        value: items.length,       color: "#0099F2" },
              { label: "No iniciado",  value: notStarted.length,  color: "#7a8fa6" },
              { label: "En progreso",  value: inProgress.length,  color: "#C8A164" },
              { label: "Completados",  value: done.length,        color: "#22c55e" },
            ].map((stat) => (
              <Card key={stat.label} className="border-0 shadow-sm">
                <CardContent className="py-4 text-center">
                  <p className="text-2xl font-extrabold" style={{ color: stat.color }}>{stat.value}</p>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: "#7a8fa6" }}>{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Kanban columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* No iniciado */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" />
                  No iniciado ({notStarted.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-3">
                {notStarted.length === 0 ? (
                  <p className="text-sm text-center py-4" style={{ color: "#7a8fa6" }}>—</p>
                ) : notStarted.map((item) => (
                  <ProjectItemCard key={item.id} item={item} state="notStarted" />
                ))}
              </CardContent>
            </Card>

            {/* En progreso */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4" style={{ color: "#C8A164" }} />
                  En progreso ({inProgress.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-3">
                {inProgress.length === 0 ? (
                  <p className="text-sm text-center py-4" style={{ color: "#7a8fa6" }}>—</p>
                ) : inProgress.map((item) => (
                  <ProjectItemCard key={item.id} item={item} state="inProgress" />
                ))}
              </CardContent>
            </Card>

            {/* Completados */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  Completados ({done.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-3">
                {done.length === 0 ? (
                  <p className="text-sm text-center py-4" style={{ color: "#7a8fa6" }}>—</p>
                ) : done.map((item) => (
                  <ProjectItemCard key={item.id} item={item} state="done" />
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

const PRIORITY_BADGE: Record<string, string> = {
  alta: "bg-red-100 text-red-700",
  high: "bg-red-100 text-red-700",
  media: "bg-yellow-100 text-yellow-700",
  medium: "bg-yellow-100 text-yellow-700",
  baja: "bg-slate-100 text-slate-600",
  low: "bg-slate-100 text-slate-600",
};

const STATE_STYLE: Record<string, { bg: string; border: string }> = {
  notStarted: { bg: "#fafafa",  border: "#e2e8f0" },
  inProgress: { bg: "#fffbf0",  border: "#fde68a" },
  done:       { bg: "#f0fdf4",  border: "#bbf7d0" },
};

const STATE_BADGE_VARIANT: Record<string, "secondary" | "warning" | "success"> = {
  notStarted: "secondary",
  inProgress: "warning",
  done:       "success",
};

function ProjectItemCard({
  item,
  state = "inProgress",
}: {
  item: MondayItem;
  state?: "done" | "inProgress" | "notStarted";
}) {
  const statusText = getItemStatus(item);
  const priority   = getItemPriority(item);
  const style      = STATE_STYLE[state];

  // Solo mostrar columnas de tipo texto (no color, no vacías, no internas)
  const textCols = item.column_values
    .filter((cv) => cv.type === "text" && cv.text && cv.id !== "name")
    .slice(0, 1);

  return (
    <div
      className="rounded-lg border p-3 text-sm transition-colors"
      style={{ background: style.bg, borderColor: style.border }}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="font-semibold leading-tight" style={{ color: "#00557F" }}>{item.name}</p>
        <Badge variant={STATE_BADGE_VARIANT[state]} className="shrink-0 text-xs">
          {statusText}
        </Badge>
      </div>
      {textCols.map((cv) => (
        <p key={cv.id} className="text-xs mt-1 leading-snug" style={{ color: "#7a8fa6" }}>
          {cv.text}
        </p>
      ))}
      {priority && (
        <span
          className={`inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded-full ${PRIORITY_BADGE[priority.toLowerCase()] ?? "bg-slate-100 text-slate-600"}`}
        >
          {priority}
        </span>
      )}
    </div>
  );
}
