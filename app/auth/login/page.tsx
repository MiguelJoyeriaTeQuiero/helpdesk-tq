"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { Loader2, LogIn } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      toast({
        variant: "destructive",
        title: "Error al iniciar sesión",
        description: "Email o contraseña incorrectos.",
      });
      setLoading(false);
      return;
    }

    try {
      // Get role and redirect
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("role")
        .eq("user_id", data.user.id)
        .single();

      const role = profile?.role;
      if (role === "superadmin" || role === "admin" || role === "dept_admin") {
        window.location.href = "/admin/dashboard";
      } else if (role === "store") {
        window.location.href = "/store/dashboard";
      } else {
        setLoading(false);
        toast({ variant: "destructive", title: "Usuario sin perfil asignado. Contacta con el administrador." });
      }
    } catch {
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Error al obtener perfil de usuario",
      });
    }
  }

  return (
    <>
      <Toaster />
      <div className="min-h-screen flex items-center justify-center"
           style={{ background: "linear-gradient(135deg, #E8E3DF 0%, #f8f9fb 50%, #e6f4fe 100%)" }}>
        <div className="w-full max-w-md px-4">
          {/* Logo / Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 p-3"
                 style={{ background: "#0099F2" }}>
              <img src="/logo.svg" alt="Te Quiero" className="w-full h-full brightness-0 invert" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: "#00557F" }}>HelpDesk TQ</h1>
            <p className="mt-1 text-sm font-medium" style={{ color: "#7a8fa6" }}>Sistema de Gestión de Incidencias</p>
          </div>

          <Card className="shadow-xl border-0" style={{ borderRadius: "1rem" }}>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold" style={{ color: "#00557F" }}>Iniciar sesión</CardTitle>
              <CardDescription className="font-medium">
                Introduce tus credenciales de acceso.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Correo electrónico</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="usuario@tqjoyeria.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                </div>
                <Button type="submit" className="w-full font-bold" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      Entrar
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="text-center text-xs mt-6 font-medium" style={{ color: "#7a8fa6" }}>
            © {new Date().getFullYear()} Te Quiero Joyería — Uso interno
          </p>
        </div>
      </div>
    </>
  );
}
