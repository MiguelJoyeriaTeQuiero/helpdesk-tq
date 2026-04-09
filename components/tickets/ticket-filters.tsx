"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Filter, X } from "lucide-react";
import { useState, useCallback } from "react";

interface TicketFiltersProps {
  stores: { id: string; name: string; code: string }[];
  categories: { id: string; name: string }[];
  departments?: { id: string; name: string }[];
  isSuperAdmin?: boolean;
  currentFilters: {
    store?: string;
    category?: string;
    priority?: string;
    status?: string;
    from?: string;
    to?: string;
    dept?: string;
  };
}

const ALL = "__all__";

export function TicketFilters({ stores, categories, departments = [], isSuperAdmin = false, currentFilters }: TicketFiltersProps) {
  const router = useRouter();
  const [filters, setFilters] = useState({
    store: currentFilters.store ?? ALL,
    category: currentFilters.category ?? ALL,
    priority: currentFilters.priority ?? ALL,
    status: currentFilters.status ?? ALL,
    from: currentFilters.from ?? "",
    to: currentFilters.to ?? "",
    dept: currentFilters.dept ?? ALL,
  });

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.store !== ALL) params.set("store", filters.store);
    if (filters.category !== ALL) params.set("category", filters.category);
    if (filters.priority !== ALL) params.set("priority", filters.priority);
    if (filters.status !== ALL) params.set("status", filters.status);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    if (filters.dept !== ALL) params.set("dept", filters.dept);
    router.push(`/admin/tickets?${params.toString()}`);
  }, [filters, router]);

  const clearFilters = () => {
    setFilters({ store: ALL, category: ALL, priority: ALL, status: ALL, from: "", to: "", dept: ALL });
    router.push("/admin/tickets");
  };

  const hasFilters =
    filters.store !== ALL ||
    filters.category !== ALL ||
    filters.priority !== ALL ||
    filters.status !== ALL ||
    filters.from ||
    filters.to ||
    filters.dept !== ALL;

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600 mb-3">
          <Filter className="w-4 h-4" />
          Filtros
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap gap-2 sm:gap-3 items-end">
          {isSuperAdmin && departments.length > 0 && (
            <Select value={filters.dept} onValueChange={(v) => setFilters({ ...filters, dept: v })}>
              <SelectTrigger className="h-8 text-xs w-full lg:w-40">
                <SelectValue placeholder="Departamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos los dptos</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={filters.store} onValueChange={(v) => setFilters({ ...filters, store: v })}>
            <SelectTrigger className="h-8 text-xs w-full lg:w-40">
              <SelectValue placeholder="Tienda" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las tiendas</SelectItem>
              {stores.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.code} — {s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.category} onValueChange={(v) => setFilters({ ...filters, category: v })}>
            <SelectTrigger className="h-8 text-xs w-full lg:w-40">
              <SelectValue placeholder="Categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las categorías</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.priority} onValueChange={(v) => setFilters({ ...filters, priority: v })}>
            <SelectTrigger className="h-8 text-xs w-full lg:w-32">
              <SelectValue placeholder="Prioridad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              <SelectItem value="critica">Crítica</SelectItem>
              <SelectItem value="alta">Alta</SelectItem>
              <SelectItem value="media">Media</SelectItem>
              <SelectItem value="baja">Baja</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
            <SelectTrigger className="h-8 text-xs w-full lg:w-36">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos los estados</SelectItem>
              <SelectItem value="abierta">Abierta</SelectItem>
              <SelectItem value="en_progreso">En progreso</SelectItem>
              <SelectItem value="resuelta">Resuelta</SelectItem>
              <SelectItem value="cerrada">Cerrada</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 col-span-2 sm:col-span-2 lg:col-span-auto">
            <Input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
              className="h-8 text-xs flex-1 lg:w-32"
            />
            <span className="text-slate-400 text-xs shrink-0">—</span>
            <Input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              className="h-8 text-xs flex-1 lg:w-32"
            />
          </div>

          <div className="flex gap-2 col-span-2 sm:col-span-1">
            <Button size="sm" onClick={applyFilters} className="h-8 text-xs flex-1 sm:flex-none">
              Aplicar
            </Button>
            {hasFilters && (
              <Button size="sm" variant="ghost" onClick={clearFilters} className="h-8 text-xs text-slate-500">
                <X className="w-3 h-3 sm:mr-1" />
                <span className="hidden sm:inline">Limpiar</span>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
