"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Ticket, KanbanSquare, BarChart3,
  Users, ClipboardList, LogOut, Menu, X, Building2,
} from "lucide-react";
import { useState } from "react";
import { NotificationsBell } from "@/components/ui/notifications-bell";

interface NavItem { href: string; label: string; icon: React.ReactNode }
interface SidebarProps {
  role: "superadmin" | "dept_admin" | "admin" | "store";
  userId: string;
  userEmail?: string;
  storeName?: string;
  deptName?: string;
}

const superadminNavItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard KPIs",     icon: <BarChart3 className="w-5 h-5" /> },
  { href: "/admin/tickets",   label: "Incidencias",        icon: <Ticket className="w-5 h-5" /> },
  { href: "/admin/projects",  label: "Proyectos",          icon: <KanbanSquare className="w-5 h-5" /> },
  { href: "/admin/surveys",   label: "Encuestas",          icon: <ClipboardList className="w-5 h-5" /> },
  { href: "/admin/users",     label: "Usuarios / Dpts",    icon: <Users className="w-5 h-5" /> },
];

const deptAdminNavItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard KPIs", icon: <BarChart3 className="w-5 h-5" /> },
  { href: "/admin/tickets",   label: "Incidencias",    icon: <Ticket className="w-5 h-5" /> },
  { href: "/admin/projects",  label: "Proyectos",      icon: <KanbanSquare className="w-5 h-5" /> },
];

const storeNavItems: NavItem[] = [
  { href: "/store/dashboard", label: "Dashboard",       icon: <LayoutDashboard className="w-5 h-5" /> },
  { href: "/store/tickets",   label: "Mis incidencias", icon: <Ticket className="w-5 h-5" /> },
];

export function Sidebar({ role, userId, userEmail, storeName, deptName }: SidebarProps) {
  const pathname = usePathname();
  const router   = useRouter();
  const [open, setOpen] = useState(false);
  const supabase = createClient();

  const isSuperAdmin = role === "superadmin" || role === "admin";
  const navItems =
    role === "store"
      ? storeNavItems
      : isSuperAdmin
      ? superadminNavItems
      : deptAdminNavItems;

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  const NavContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-[rgba(0,153,242,0.25)] flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 p-1.5"
             style={{ background: "#0099F2" }}>
          <img src="/logo.svg" alt="TQ" className="w-full h-full brightness-0 invert" />
        </div>
        <div>
          <p className="font-extrabold text-white text-sm leading-tight tracking-tight">HelpDesk TQ</p>
          <p className="text-white/55 text-xs font-medium">
            {role === "store"
              ? "Panel de Tienda"
              : isSuperAdmin
              ? "Superadmin"
              : deptName ?? "Responsable"}
          </p>
        </div>
      </div>

      {/* Dept badge for dept_admin */}
      {role === "dept_admin" && deptName && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg flex items-center gap-2"
             style={{ background: "rgba(0,153,242,0.15)" }}>
          <Building2 className="w-4 h-4 text-white/70 shrink-0" />
          <span className="text-white text-xs font-semibold truncate">{deptName}</span>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all",
                isActive ? "text-white shadow-sm" : "text-white/65 hover:text-white hover:bg-white/10"
              )}
              style={isActive ? { background: "#0099F2" } : undefined}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User + logout */}
      <div className="px-3 py-4 border-t border-[rgba(0,153,242,0.25)]">
        {storeName && <p className="px-3 text-xs text-white/50 mb-1 truncate font-medium">{storeName}</p>}
        <p className="px-3 text-xs text-white/55 mb-3 truncate font-medium">{userEmail}</p>
        <div className="flex items-center gap-1">
          <button
            onClick={handleSignOut}
            className="flex flex-1 items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/65 hover:bg-white/10 hover:text-white transition-colors font-semibold"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
          <NotificationsBell userId={userId} />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* ── Mobile top bar ────────────────────────────── */}
      <header
        className="lg:hidden fixed top-0 left-0 right-0 h-14 flex items-center px-4 gap-3 z-50 shadow-sm"
        style={{ background: "#00557F" }}
      >
        <button
          onClick={() => setOpen(!open)}
          className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        <div className="flex flex-1 items-center gap-2">
          <div className="w-6 h-6 rounded-md flex items-center justify-center p-1"
               style={{ background: "#0099F2" }}>
            <img src="/logo.svg" alt="TQ" className="w-full h-full brightness-0 invert" />
          </div>
          <span className="font-extrabold text-white text-sm tracking-tight">HelpDesk TQ</span>
          {role === "dept_admin" && deptName && (
            <span className="text-white/60 text-xs font-medium">· {deptName}</span>
          )}
        </div>
        <NotificationsBell userId={userId} />
      </header>

      {/* ── Mobile overlay ────────────────────────────── */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── Sidebar drawer ────────────────────────────── */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-full w-64 z-40 transition-transform duration-300 ease-in-out",
          "lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
        style={{ background: "#00557F" }}
      >
        <NavContent />
      </aside>
    </>
  );
}
