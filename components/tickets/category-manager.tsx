"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import { Plus, Trash2, Loader2, Tag } from "lucide-react";

interface CategoryManagerProps {
  categories: { id: string; name: string; is_default: boolean }[];
}

export function CategoryManager({ categories: initial }: CategoryManagerProps) {
  const router = useRouter();
  const supabase = createClient();
  const [categories, setCategories] = useState(initial);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function addCategory() {
    if (!newName.trim()) return;
    setAdding(true);
    const { data, error } = await supabase
      .from("ticket_categories")
      .insert({ name: newName.trim(), is_default: false })
      .select()
      .single();

    if (error) {
      toast({ variant: "destructive", title: "Error al añadir categoría", description: error.message });
    } else {
      setCategories((prev) => [...prev, data]);
      setNewName("");
      toast({ title: `Categoría "${data.name}" añadida` });
    }
    setAdding(false);
  }

  async function deleteCategory(cat: { id: string; name: string; is_default: boolean }) {
    if (cat.is_default) {
      toast({ variant: "destructive", title: "No se pueden eliminar las categorías por defecto" });
      return;
    }

    // Check if there are tickets with this category
    const { count } = await supabase
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("category", cat.name);

    if (count && count > 0) {
      toast({
        variant: "destructive",
        title: "No se puede eliminar",
        description: `Hay ${count} ticket(s) con esta categoría.`,
      });
      return;
    }

    setDeletingId(cat.id);
    const { error } = await supabase.from("ticket_categories").delete().eq("id", cat.id);
    if (error) {
      toast({ variant: "destructive", title: "Error al eliminar", description: error.message });
    } else {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      toast({ title: `Categoría "${cat.name}" eliminada` });
    }
    setDeletingId(null);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Tag className="w-4 h-4" />
          Gestión de categorías
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Nueva categoría (ej: Impresoras)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCategory()}
            className="max-w-xs"
          />
          <Button size="sm" onClick={addCategory} disabled={adding || !newName.trim()}>
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Añadir
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center gap-1.5 bg-slate-100 rounded-full pl-3 pr-1.5 py-1"
            >
              <span className="text-sm text-slate-700">{cat.name}</span>
              {cat.is_default && (
                <Badge variant="outline" className="text-xs h-4 px-1">default</Badge>
              )}
              {!cat.is_default && (
                <button
                  onClick={() => deleteCategory(cat)}
                  disabled={deletingId === cat.id}
                  className="w-5 h-5 rounded-full hover:bg-red-100 flex items-center justify-center text-slate-400 hover:text-red-600 transition-colors"
                >
                  {deletingId === cat.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
