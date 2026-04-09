"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import {
  Building2, ChevronDown, ChevronRight, KanbanSquare,
  Plus, Trash2, Loader2, Tag, X, Save,
} from "lucide-react";

interface Department {
  id: string;
  slug: string;
  name: string;
  monday_board_ids: string[];
}

interface Category {
  id: string;
  name: string;
  is_default: boolean;
  department_id: string;
}

interface DepartmentManagerProps {
  departments: Department[];
  categoriesByDept: Record<string, Category[]>;
}

export function DepartmentManager({ departments, categoriesByDept }: DepartmentManagerProps) {
  const router = useRouter();
  const supabase = createClient();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [boardInputs, setBoardInputs] = useState<Record<string, string[]>>(
    Object.fromEntries(departments.map((d) => [d.id, d.monday_board_ids ?? []]))
  );
  const [newBoardId, setNewBoardId] = useState<Record<string, string>>({});
  const [newCatName, setNewCatName] = useState<Record<string, string>>({});
  const [addingCat, setAddingCat] = useState<string | null>(null);
  const [deletingCat, setDeletingCat] = useState<string | null>(null);
  const [localCats, setLocalCats] = useState(categoriesByDept);

  async function saveBoards(deptId: string) {
    setSaving(deptId);
    const res = await fetch("/api/departments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: deptId, monday_board_ids: boardInputs[deptId] }),
    });
    if (res.ok) {
      toast({ title: "Tableros guardados correctamente" });
    } else {
      const d = await res.json();
      toast({ variant: "destructive", title: "Error al guardar", description: d.error });
    }
    setSaving(null);
  }

  function addBoardId(deptId: string) {
    const val = newBoardId[deptId]?.trim();
    if (!val) return;
    if (boardInputs[deptId]?.includes(val)) return;
    setBoardInputs((prev) => ({ ...prev, [deptId]: [...(prev[deptId] ?? []), val] }));
    setNewBoardId((prev) => ({ ...prev, [deptId]: "" }));
  }

  function removeBoardId(deptId: string, boardId: string) {
    setBoardInputs((prev) => ({
      ...prev,
      [deptId]: prev[deptId].filter((b) => b !== boardId),
    }));
  }

  async function addCategory(deptId: string) {
    const name = newCatName[deptId]?.trim();
    if (!name) return;
    setAddingCat(deptId);
    const { data, error } = await supabase
      .from("ticket_categories")
      .insert({ name, is_default: false, department_id: deptId })
      .select()
      .single();

    if (error) {
      toast({ variant: "destructive", title: "Error al añadir categoría", description: error.message });
    } else {
      setLocalCats((prev) => ({
        ...prev,
        [deptId]: [...(prev[deptId] ?? []), data],
      }));
      setNewCatName((prev) => ({ ...prev, [deptId]: "" }));
      toast({ title: `Categoría "${name}" añadida` });
    }
    setAddingCat(null);
  }

  async function deleteCategory(deptId: string, cat: Category) {
    if (cat.is_default) {
      toast({ variant: "destructive", title: "No se pueden eliminar las categorías por defecto" });
      return;
    }
    setDeletingCat(cat.id);
    const { error } = await supabase.from("ticket_categories").delete().eq("id", cat.id);
    if (error) {
      toast({ variant: "destructive", title: "Error al eliminar", description: error.message });
    } else {
      setLocalCats((prev) => ({
        ...prev,
        [deptId]: prev[deptId].filter((c) => c.id !== cat.id),
      }));
      toast({ title: `Categoría "${cat.name}" eliminada` });
    }
    setDeletingCat(null);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Building2 className="w-4 h-4" />
          Configuración de departamentos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 p-3">
        {departments.map((dept) => {
          const isOpen = expanded === dept.id;
          const cats = localCats[dept.id] ?? [];
          const boards = boardInputs[dept.id] ?? [];

          return (
            <div key={dept.id} className="border border-slate-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setExpanded(isOpen ? null : dept.id)}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm text-[#00557F]">{dept.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {cats.length} categorías
                  </Badge>
                  {boards.length > 0 && (
                    <Badge variant="outline" className="text-xs text-[#0099F2] border-[#0099F2]/30">
                      {boards.length} tablero{boards.length !== 1 ? "s" : ""} Monday
                    </Badge>
                  )}
                </div>
                {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
              </button>

              {isOpen && (
                <div className="p-4 space-y-5 border-t border-slate-200">
                  {/* Monday boards */}
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                      <KanbanSquare className="w-3.5 h-3.5" />
                      Tableros Monday.com
                    </p>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {boards.map((bid) => (
                        <div key={bid} className="flex items-center gap-1 bg-blue-50 border border-blue-200 rounded-full pl-3 pr-1.5 py-1 text-sm">
                          <span className="text-blue-700 font-mono text-xs">{bid}</span>
                          <button
                            onClick={() => removeBoardId(dept.id, bid)}
                            className="w-5 h-5 rounded-full hover:bg-red-100 flex items-center justify-center"
                          >
                            <X className="w-3 h-3 text-slate-400 hover:text-red-600" />
                          </button>
                        </div>
                      ))}
                      {boards.length === 0 && (
                        <span className="text-xs text-slate-400">Sin tableros configurados</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="ID del tablero (ej: 5093632304)"
                        value={newBoardId[dept.id] ?? ""}
                        onChange={(e) => setNewBoardId((p) => ({ ...p, [dept.id]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && addBoardId(dept.id)}
                        className="text-sm h-8 font-mono flex-1 sm:max-w-xs"
                      />
                      <Button size="sm" variant="outline" className="h-8" onClick={() => addBoardId(dept.id)}>
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <Button size="sm" onClick={() => saveBoards(dept.id)} disabled={saving === dept.id} className="h-8 text-xs">
                      {saving === dept.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Guardar tableros
                    </Button>
                  </div>

                  {/* Categories */}
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      Categorías de incidencias
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {cats.map((cat) => (
                        <div key={cat.id} className="flex items-center gap-1.5 bg-slate-100 rounded-full pl-3 pr-1.5 py-1">
                          <span className="text-sm text-slate-700">{cat.name}</span>
                          {cat.is_default && (
                            <Badge variant="outline" className="text-xs h-4 px-1">default</Badge>
                          )}
                          {!cat.is_default && (
                            <button
                              onClick={() => deleteCategory(dept.id, cat)}
                              disabled={deletingCat === cat.id}
                              className="w-5 h-5 rounded-full hover:bg-red-100 flex items-center justify-center text-slate-400 hover:text-red-600 transition-colors"
                            >
                              {deletingCat === cat.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Trash2 className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Nueva categoría..."
                        value={newCatName[dept.id] ?? ""}
                        onChange={(e) => setNewCatName((p) => ({ ...p, [dept.id]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && addCategory(dept.id)}
                        className="text-sm h-8 flex-1 sm:max-w-xs"
                      />
                      <Button size="sm" variant="outline" className="h-8" onClick={() => addCategory(dept.id)} disabled={addingCat === dept.id || !newCatName[dept.id]?.trim()}>
                        {addingCat === dept.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
