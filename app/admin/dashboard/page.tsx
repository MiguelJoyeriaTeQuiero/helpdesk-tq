import { createServiceClient } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { KpiDashboard } from "@/components/kpi/kpi-dashboard";
import { getBoardItems, isItemCompleted, getItemStatus } from "@/lib/monday/client";
import { startOfMonth, endOfMonth, subMonths, format, eachWeekOfInterval, endOfWeek } from "date-fns";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const adminDb = createServiceClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  // Get role + department
  const { data: profile } = await adminDb
    .from("user_profiles")
    .select("role, department_id, departments(id, name, monday_board_ids)")
    .eq("user_id", user.id)
    .single();

  const isSuperAdmin = ["admin", "superadmin"].includes(profile?.role);
  const dept = (profile?.departments as unknown) as { id: string; name: string; monday_board_ids: string[] } | null;
  const deptId = profile?.department_id;

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const prevMonthStart = startOfMonth(subMonths(now, 1));
  const prevMonthEnd = endOfMonth(subMonths(now, 1));

  // Tickets query — dept_admin filtra por su departamento
  const ticketQuery = (fromDate: Date, toDate: Date) => {
    let q = adminDb
      .from("tickets")
      .select("id, status, category, priority, created_at, resolved_at, department_id")
      .gte("created_at", fromDate.toISOString())
      .lte("created_at", toDate.toISOString());
    if (!isSuperAdmin && deptId) q = q.eq("department_id", deptId);
    return q;
  };

  // Todas las queries en paralelo — incluyendo el tablero IT para superadmin
  const [
    { data: currentMonthTickets },
    { data: prevMonthTickets },
    { data: surveyResponses },
    itDeptResult,
  ] = await Promise.all([
    ticketQuery(monthStart, monthEnd),
    ticketQuery(prevMonthStart, prevMonthEnd),
    isSuperAdmin
      ? adminDb
          .from("survey_responses")
          .select("score, submitted_at, director_name, comments")
          .gte("submitted_at", subMonths(now, 6).toISOString())
          .order("submitted_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    isSuperAdmin
      ? adminDb.from("departments").select("monday_board_ids").eq("slug", "it").single()
      : Promise.resolve({ data: null }),
  ]);

  // Monday boards según rol
  let mondayBoardIds: string[] = [];
  if (isSuperAdmin) {
    mondayBoardIds = (itDeptResult as { data: { monday_board_ids: string[] } | null }).data?.monday_board_ids ?? [];
  } else if (dept?.monday_board_ids?.length) {
    mondayBoardIds = dept.monday_board_ids;
  }

  const boardResults = mondayBoardIds.length
    ? await Promise.allSettled(mondayBoardIds.map((id) => getBoardItems(id)))
    : [];

  const allMondayItems = boardResults.flatMap((r) =>
    r.status === "fulfilled" ? r.value.items_page.items : []
  );

  const completedProjects = allMondayItems
    .filter((item) => isItemCompleted(item))
    .map((item) => ({ id: item.id, name: item.name, status: getItemStatus(item) }));

  const inProgressProjects = allMondayItems
    .filter((item) => !isItemCompleted(item))
    .map((item) => ({ id: item.id, name: item.name, status: getItemStatus(item) }));

  // Semanas del mes actual
  const weeks = eachWeekOfInterval({ start: monthStart, end: monthEnd });
  const weeklyData = weeks.map((weekStart) => {
    const weekEnd = endOfWeek(weekStart);
    const count = (currentMonthTickets ?? []).filter((t) => {
      if (!t.resolved_at) return false;
      const resolved = new Date(t.resolved_at);
      return resolved >= weekStart && resolved <= weekEnd;
    }).length;
    return { week: `Sem ${format(weekStart, "d/M")}`, resueltas: count };
  });

  // Totales
  const totalCurrentMonth    = currentMonthTickets?.length ?? 0;
  const resolvedCurrentMonth = currentMonthTickets?.filter(t => t.status === "resuelta" || t.status === "cerrada").length ?? 0;
  const openCurrentMonth     = currentMonthTickets?.filter(t => t.status === "abierta"  || t.status === "en_progreso").length ?? 0;
  const resolvedPrevMonth    = prevMonthTickets?.filter(t => t.status === "resuelta" || t.status === "cerrada").length ?? 0;

  // Por categoría
  const categoryMap: Record<string, number> = {};
  currentMonthTickets?.forEach((t) => {
    if (t.category) categoryMap[t.category] = (categoryMap[t.category] ?? 0) + 1;
  });
  const categoryData = Object.entries(categoryMap).map(([category, count]) => ({ category, count }));

  // Encuestas (solo superadmin)
  const monthlyScores: Record<string, { scores: number[]; month: string }> = {};
  (surveyResponses ?? [])?.forEach((r) => {
    const m = format(new Date(r.submitted_at), "MMM yy");
    if (!monthlyScores[m]) monthlyScores[m] = { scores: [], month: m };
    monthlyScores[m].scores.push(r.score);
  });
  const scoreHistory = Object.values(monthlyScores).map(({ month, scores }) => ({
    month,
    promedio: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10,
  }));

  const lastMonthResponses = (surveyResponses ?? []).filter(
    (r) => new Date(r.submitted_at) >= prevMonthStart
  );
  const avgScore = lastMonthResponses.length
    ? Math.round((lastMonthResponses.reduce((a, r) => a + r.score, 0) / lastMonthResponses.length) * 10) / 10
    : null;

  return (
    <KpiDashboard
      stats={{
        currentMonth: format(now, "MMMM yyyy"),
        totalCurrentMonth,
        resolvedCurrentMonth,
        openCurrentMonth,
        resolvedPrevMonth,
        weeklyData,
        categoryData,
        completedProjects,
        inProgressProjects,
        avgScore: isSuperAdmin ? avgScore : null,
        scoreHistory: isSuperAdmin ? scoreHistory : [],
        lastMonthResponses: isSuperAdmin ? lastMonthResponses : [],
      }}
      deptName={!isSuperAdmin ? (dept?.name ?? undefined) : undefined}
    />
  );
}
