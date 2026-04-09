"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Loader2, Upload, X, ArrowLeft } from "lucide-react";
import Link from "next/link";

const priorities = [
  { value: "critica", label: "Crítica" },
  { value: "alta", label: "Alta" },
  { value: "media", label: "Media" },
  { value: "baja", label: "Baja" },
];

interface Department { id: string; name: string }
interface Category { id: string; name: string; department_id: string }

export default function NewTicketPage() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    priority: "media",
    department_id: "",
  });

  // Categories filtered by selected department
  const filteredCategories = allCategories.filter(
    (c) => c.department_id === form.department_id
  );

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth/login"); return; }

      const [{ data: store }, { data: cats }, deptRes] = await Promise.all([
        supabase.from("stores").select("id").eq("user_id", user.id).single(),
        supabase.from("ticket_categories").select("id, name, department_id").order("name"),
        fetch("/api/departments"),
      ]);

      if (store) setStoreId(store.id);
      if (cats) setAllCategories(cats);

      if (deptRes.ok) {
        const d = await deptRes.json();
        setDepartments(d.departments ?? []);
      }
    }
    load();
  }, []);

  // Reset category when department changes
  useEffect(() => {
    setForm((prev) => ({ ...prev, category: "" }));
  }, [form.department_id]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    if (files.length + selected.length > 3) {
      toast({ variant: "destructive", title: "Máximo 3 archivos adjuntos" });
      return;
    }
    setFiles((prev) => [...prev, ...selected].slice(0, 3));
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function uploadFiles(): Promise<string[]> {
    const urls: string[] = [];
    for (const file of files) {
      const ext = file.name.split(".").pop();
      const path = `${storeId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("ticket-attachments")
        .upload(path, file);
      if (!error) {
        const { data } = supabase.storage.from("ticket-attachments").getPublicUrl(path);
        urls.push(data.publicUrl);
      }
    }
    return urls;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!storeId) return;
    if (!form.title || !form.description || !form.category || !form.department_id) {
      toast({ variant: "destructive", title: "Completa todos los campos obligatorios" });
      return;
    }

    setLoading(true);
    try {
      const attachments = files.length > 0 ? await uploadFiles() : [];

      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          store_id: storeId,
          attachments,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({ variant: "destructive", title: "Error al crear la incidencia", description: data.error });
      } else {
        toast({ variant: "success" as never, title: "Incidencia creada correctamente" });
        router.push("/store/tickets");
      }
    } catch {
      toast({ variant: "destructive", title: "Error de conexión" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/store/tickets"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-[#00557F]">Nueva incidencia</h1>
          <p className="text-slate-500 text-sm mt-0.5">Describe el problema con el mayor detalle posible</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Departamento */}
            <div className="space-y-2">
              <Label>Departamento <span className="text-red-500">*</span></Label>
              <Select
                value={form.department_id}
                onValueChange={(v) => setForm({ ...form, department_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="¿A qué departamento va dirigida?" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Título <span className="text-red-500">*</span></Label>
              <Input
                id="title"
                placeholder="Ej: El ordenador no enciende"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descripción <span className="text-red-500">*</span></Label>
              <Textarea
                id="description"
                placeholder="Describe el problema con detalle: ¿cuándo ocurre?, ¿qué has intentado?, ¿qué dispositivo/software afecta?..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="min-h-[120px]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Categoría <span className="text-red-500">*</span></Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm({ ...form, category: v })}
                  disabled={!form.department_id}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={form.department_id ? "Seleccionar..." : "Elige dpto primero"} />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                    ))}
                    {form.department_id && filteredCategories.length === 0 && (
                      <SelectItem value="_none" disabled>Sin categorías configuradas</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Prioridad</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {priorities.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* File upload */}
            <div className="space-y-2">
              <Label>Adjuntos <span className="text-slate-400 font-normal">(máx. 3 archivos)</span></Label>
              <div
                className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:border-[#00557F] hover:bg-blue-50/30 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Haz clic para adjuntar imágenes o PDFs</p>
                <p className="text-xs text-slate-400 mt-1">PNG, JPG, PDF hasta 10MB cada uno</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.pdf"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              {files.length > 0 && (
                <div className="space-y-2 mt-2">
                  {files.map((file, i) => (
                    <div key={i} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-[#00557F]/10 flex items-center justify-center text-xs font-bold text-[#00557F]">
                          {file.name.split(".").pop()?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-700 truncate max-w-[200px]">{file.name}</p>
                          <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => removeFile(i)}>
                        <X className="w-4 h-4 text-slate-400 hover:text-red-500" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</> : "Enviar incidencia"}
              </Button>
              <Button variant="outline" type="button" asChild>
                <Link href="/store/tickets">Cancelar</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
