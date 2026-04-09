"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Loader2, Plus, Eye, EyeOff, Store, Building2 } from "lucide-react";

type UserType = "store" | "dept_admin";

interface Department { id: string; slug: string; name: string }

export function CreateUserDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [userType, setUserType] = useState<UserType>("store");
  const [departments, setDepartments] = useState<Department[]>([]);

  const [storeForm, setStoreForm] = useState({ name: "", code: "", email: "", password: "" });
  const [deptForm, setDeptForm] = useState({ name: "", email: "", password: "", department_id: "" });

  useEffect(() => {
    if (open) {
      fetch("/api/departments")
        .then((r) => r.json())
        .then((d) => setDepartments(d.departments ?? []));
    }
  }, [open]);

  async function handleCreate() {
    setLoading(true);

    if (userType === "store") {
      if (!storeForm.name || !storeForm.code || !storeForm.email || !storeForm.password) {
        toast({ variant: "destructive", title: "Todos los campos son obligatorios" });
        setLoading(false);
        return;
      }
      if (storeForm.password.length < 8) {
        toast({ variant: "destructive", title: "La contraseña debe tener al menos 8 caracteres" });
        setLoading(false);
        return;
      }
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "store", ...storeForm }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: `Tienda ${storeForm.code} creada correctamente` });
        setOpen(false);
        setStoreForm({ name: "", code: "", email: "", password: "" });
        router.refresh();
      } else {
        toast({ variant: "destructive", title: "Error al crear la tienda", description: data.error });
      }
    } else {
      if (!deptForm.name || !deptForm.email || !deptForm.password || !deptForm.department_id) {
        toast({ variant: "destructive", title: "Todos los campos son obligatorios" });
        setLoading(false);
        return;
      }
      if (deptForm.password.length < 8) {
        toast({ variant: "destructive", title: "La contraseña debe tener al menos 8 caracteres" });
        setLoading(false);
        return;
      }
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "dept_admin", ...deptForm }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: `Responsable de ${departments.find(d => d.id === deptForm.department_id)?.name} creado` });
        setOpen(false);
        setDeptForm({ name: "", email: "", password: "", department_id: "" });
        router.refresh();
      } else {
        toast({ variant: "destructive", title: "Error al crear el usuario", description: data.error });
      }
    }

    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline ml-1">Nuevo usuario</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Crear nuevo usuario</DialogTitle>
        </DialogHeader>

        {/* Type selector */}
        <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setUserType("store")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-semibold transition-all ${
              userType === "store" ? "bg-white shadow-sm text-[#00557F]" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Store className="w-4 h-4" />
            Tienda
          </button>
          <button
            onClick={() => setUserType("dept_admin")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-semibold transition-all ${
              userType === "dept_admin" ? "bg-white shadow-sm text-[#00557F]" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Building2 className="w-4 h-4" />
            Responsable dpto
          </button>
        </div>

        <div className="space-y-4 py-1">
          {userType === "store" ? (
            <>
              <div className="space-y-2">
                <Label>Nombre de la tienda</Label>
                <Input
                  placeholder="Ej: TQ Centro Comercial X"
                  value={storeForm.name}
                  onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Código</Label>
                <Input
                  placeholder="Ej: TQ-01"
                  value={storeForm.code}
                  onChange={(e) => setStoreForm({ ...storeForm, code: e.target.value.toUpperCase() })}
                  maxLength={10}
                />
                <p className="text-xs text-slate-400">Formato: TQ-01 a TQ-18</p>
              </div>
              <div className="space-y-2">
                <Label>Email de la tienda</Label>
                <Input
                  type="email"
                  placeholder="tienda01@tqjoyeria.com"
                  value={storeForm.email}
                  onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Contraseña de acceso</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Mínimo 8 caracteres"
                    value={storeForm.password}
                    onChange={(e) => setStoreForm({ ...storeForm, password: e.target.value })}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label>Nombre completo</Label>
                <Input
                  placeholder="Ej: Ana García"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Departamento</Label>
                <Select value={deptForm.department_id} onValueChange={(v) => setDeptForm({ ...deptForm, department_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar departamento..." />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Email corporativo</Label>
                <Input
                  type="email"
                  placeholder="responsable@tqjoyeria.com"
                  value={deptForm.email}
                  onChange={(e) => setDeptForm({ ...deptForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Contraseña de acceso</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Mínimo 8 caracteres"
                    value={deptForm.password}
                    onChange={(e) => setDeptForm({ ...deptForm, password: e.target.value })}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={handleCreate} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Crear usuario
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
