import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ProjectsView } from "@/components/projects/projects-view";
import { getBoardItems } from "@/lib/monday/client";

export default async function AdminProjects() {
  const supabase = await createClient();
  const adminDb = createServiceClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  // Get role + department with its boards
  const { data: profile } = await adminDb
    .from("user_profiles")
    .select("role, department_id, departments(id, name, monday_board_ids)")
    .eq("user_id", user.id)
    .single();

  const isSuperAdmin = ["admin", "superadmin"].includes(profile?.role);
  const dept = (profile?.departments as unknown) as { id: string; name: string; monday_board_ids: string[] } | null;

  let boardDefs: { id: string; name: string }[] = [];

  if (isSuperAdmin) {
    // Superadmin: muestra un selector de departamento (cargamos IT por defecto)
    // Obtenemos TODOS los departamentos con sus tableros para pasarlos al cliente
    const { data: allDepts } = await adminDb
      .from("departments")
      .select("id, slug, name, monday_board_ids")
      .order("name");

    // Por defecto mostramos el primer dpto que tenga tableros (IT)
    const deptWithBoards = allDepts?.find((d) => d.monday_board_ids?.length > 0);
    boardDefs = (deptWithBoards?.monday_board_ids ?? []).map((id: string) => ({
      id,
      name: `Tablero ${id}`,
    }));

    const boardResults = await Promise.allSettled(
      boardDefs.map((b) => getBoardItems(b.id))
    );

    const boards = boardDefs.map((b, i) => ({
      id: b.id,
      name: boardResults[i].status === "fulfilled"
        ? boardResults[i].value.name ?? b.name
        : b.name,
      data: boardResults[i].status === "fulfilled" ? boardResults[i].value : null,
      error: boardResults[i].status === "rejected"
        ? (boardResults[i] as PromiseRejectedResult).reason?.message ?? "Error"
        : null,
    }));

    return (
      <div className="max-w-6xl mx-auto">
        <ProjectsView boards={boards} allDepts={allDepts ?? []} isSuperAdmin />
      </div>
    );
  }

  // dept_admin: solo sus tableros
  boardDefs = (dept?.monday_board_ids ?? []).map((id) => ({ id, name: `Tablero ${id}` }));

  if (!boardDefs.length) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-20">
          <p className="text-slate-500 text-sm">
            No hay tableros de Monday.com configurados para tu departamento.
          </p>
          <p className="text-slate-400 text-xs mt-2">
            Contacta con el administrador para configurarlos.
          </p>
        </div>
      </div>
    );
  }

  const boardResults = await Promise.allSettled(
    boardDefs.map((b) => getBoardItems(b.id))
  );

  const boards = boardDefs.map((b, i) => ({
    id: b.id,
    name: boardResults[i].status === "fulfilled"
      ? boardResults[i].value.name ?? b.name
      : b.name,
    data: boardResults[i].status === "fulfilled" ? boardResults[i].value : null,
    error: boardResults[i].status === "rejected"
      ? (boardResults[i] as PromiseRejectedResult).reason?.message ?? "Error"
      : null,
  }));

  return (
    <div className="max-w-6xl mx-auto">
      <ProjectsView boards={boards} isSuperAdmin={false} />
    </div>
  );
}
