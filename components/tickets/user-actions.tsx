"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Loader2, ToggleLeft, ToggleRight, KeyRound, Eye, EyeOff } from "lucide-react";

interface UserActionsProps {
  store: {
    id: string;
    name: string;
    is_active: boolean;
  };
}

export function UserActions({ store }: UserActionsProps) {
  const router = useRouter();
  const [loadingToggle, setLoadingToggle] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);

  async function toggleActive() {
    setLoadingToggle(true);
    const res = await fetch(`/api/users/${store.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !store.is_active }),
    });
    if (res.ok) {
      toast({
        title: store.is_active ? `${store.name} desactivada` : `${store.name} activada`,
      });
      router.refresh();
    } else {
      toast({ variant: "destructive", title: "Error al cambiar el estado" });
    }
    setLoadingToggle(false);
  }

  async function handleChangePassword() {
    if (password.length < 8) {
      toast({ variant: "destructive", title: "La contraseña debe tener al menos 8 caracteres" });
      return;
    }
    setLoadingPassword(true);
    const res = await fetch(`/api/users/${store.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      toast({ title: `Contraseña de ${store.name} actualizada` });
      setPasswordOpen(false);
      setPassword("");
    } else {
      const data = await res.json();
      toast({ variant: "destructive", title: "Error al cambiar la contraseña", description: data.error });
    }
    setLoadingPassword(false);
  }

  return (
    <>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPasswordOpen(true)}
          className="text-slate-500 hover:text-slate-700"
        >
          <KeyRound className="w-4 h-4" />
          Contraseña
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleActive}
          disabled={loadingToggle}
          className={store.is_active ? "text-red-500 hover:text-red-700" : "text-green-600 hover:text-green-800"}
        >
          {loadingToggle ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : store.is_active ? (
            <><ToggleRight className="w-4 h-4" /> Desactivar</>
          ) : (
            <><ToggleLeft className="w-4 h-4" /> Activar</>
          )}
        </Button>
      </div>

      <Dialog open={passwordOpen} onOpenChange={(o) => { setPasswordOpen(o); if (!o) setPassword(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar contraseña — {store.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Nueva contraseña</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Mínimo 8 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordOpen(false)}>Cancelar</Button>
            <Button onClick={handleChangePassword} disabled={loadingPassword}>
              {loadingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              Guardar contraseña
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
