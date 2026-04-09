"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend,
} from "recharts";
import { FileDown, Loader2, Ticket, CheckCircle, Clock, Star, TrendingUp } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface KpiStats {
  currentMonth: string;
  totalCurrentMonth: number;
  resolvedCurrentMonth: number;
  openCurrentMonth: number;
  resolvedPrevMonth: number;
  weeklyData: Array<{ week: string; resueltas: number }>;
  categoryData: Array<{ category: string; count: number }>;
  completedProjects: Array<{ id: string; name: string; status: string }>;
  inProgressProjects: Array<{ id: string; name: string; status: string }>;
  avgScore: number | null;
  scoreHistory: Array<{ month: string; promedio: number }>;
  lastMonthResponses: Array<{ director_name: string; score: number; comments: string | null }>;
}

interface KpiDashboardProps {
  stats: KpiStats;
  deptName?: string;
}

export function KpiDashboard({ stats, deptName }: KpiDashboardProps) {
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const resolvedDiff = stats.resolvedCurrentMonth - stats.resolvedPrevMonth;
  const resolvedTrend = resolvedDiff >= 0 ? "+" + resolvedDiff : String(resolvedDiff);

  async function generatePDF() {
    setGeneratingPdf(true);
    try {
      const { generateMonthlyReport } = await import("@/lib/pdf/generate-report");
      await generateMonthlyReport({
        currentMonth: stats.currentMonth,
        totalCurrentMonth: stats.totalCurrentMonth,
        resolvedCurrentMonth: stats.resolvedCurrentMonth,
        openCurrentMonth: stats.openCurrentMonth,
        categoryData: stats.categoryData,
        completedProjects: stats.completedProjects,
        inProgressProjects: stats.inProgressProjects,
        avgScore: stats.avgScore,
        lastMonthResponses: stats.lastMonthResponses,
      });
      toast({ title: "PDF generado y descargado correctamente" });
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Error al generar el PDF" });
    } finally {
      setGeneratingPdf(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">
            Dashboard KPIs{deptName ? ` — ${deptName}` : ""}
          </h1>
          <p className="text-slate-500 mt-1 capitalize text-sm sm:text-base">{stats.currentMonth}</p>
        </div>
        <Button onClick={generatePDF} disabled={generatingPdf} variant="outline" size="sm" className="sm:h-9 sm:px-4">
          {generatingPdf ? (
            <><Loader2 className="w-4 h-4 animate-spin" /><span className="hidden sm:inline ml-1">Generando...</span></>
          ) : (
            <><FileDown className="w-4 h-4" /><span className="hidden sm:inline ml-1">Generar PDF</span></>
          )}
        </Button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          icon={<Ticket className="w-5 h-5 text-blue-600" />}
          bg="bg-blue-100"
          label="Total incidencias"
          value={stats.totalCurrentMonth}
        />
        <StatCard
          icon={<CheckCircle className="w-5 h-5 text-green-600" />}
          bg="bg-green-100"
          label="Resueltas"
          value={stats.resolvedCurrentMonth}
          trend={resolvedTrend !== "+0" ? resolvedTrend : undefined}
          trendPositive={resolvedDiff >= 0}
        />
        <StatCard
          icon={<Clock className="w-5 h-5 text-orange-600" />}
          bg="bg-orange-100"
          label="Pendientes"
          value={stats.openCurrentMonth}
        />
        <StatCard
          icon={<Star className="w-5 h-5 text-yellow-500" />}
          bg="bg-yellow-100"
          label="Satisfacción media"
          value={stats.avgScore !== null ? `${stats.avgScore}/5` : "N/A"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Weekly resolved chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00557F]" />
              Incidencias resueltas por semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={stats.weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="resueltas" fill="#00557F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Incidencias por categoría</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.categoryData.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-8">Sin datos</p>
            ) : (
              <div className="space-y-2">
                {stats.categoryData
                  .sort((a, b) => b.count - a.count)
                  .map((cat) => {
                    const pct = Math.round((cat.count / stats.totalCurrentMonth) * 100) || 0;
                    return (
                      <div key={cat.category}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600">{cat.category}</span>
                          <span className="font-medium text-slate-700">{cat.count} ({pct}%)</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#00557F] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Projects */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Proyectos IT</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
                <span className="text-slate-600">Completados este mes: <strong>{stats.completedProjects.length}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-purple-500"></span>
                <span className="text-slate-600">En progreso: <strong>{stats.inProgressProjects.length}</strong></span>
              </div>
            </div>
            {stats.completedProjects.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-slate-400 font-medium">Completados recientemente:</p>
                {stats.completedProjects.slice(0, 5).map((p) => (
                  <div key={p.id} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-3 h-3 text-green-500 shrink-0" />
                    <span className="text-slate-700 truncate">{p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Score history */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" />
              Histórico de satisfacción
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.scoreHistory.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-8">Sin datos de encuestas</p>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={stats.scoreHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="promedio"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#f59e0b" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Director responses */}
      {stats.lastMonthResponses.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Últimas respuestas de directores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.lastMonthResponses.map((r, i) => (
                <div key={i} className="bg-slate-50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-sm text-slate-800">{r.director_name}</p>
                    <div className="flex items-center gap-0.5">
                      {[1,2,3,4,5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= r.score ? "fill-yellow-400 text-yellow-400" : "text-slate-200"}`}
                        />
                      ))}
                    </div>
                  </div>
                  {r.comments && <p className="text-xs text-slate-500 line-clamp-2">{r.comments}</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon, bg, label, value, trend, trendPositive,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: number | string;
  trend?: string;
  trendPositive?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
            {trend && (
              <p className={`text-xs mt-1 font-medium ${trendPositive ? "text-green-600" : "text-red-600"}`}>
                {trend} vs mes anterior
              </p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-full ${bg} flex items-center justify-center`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
