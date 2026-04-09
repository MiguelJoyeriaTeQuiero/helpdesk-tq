"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { formatDateTime } from "@/lib/utils";
import { Loader2, Send, Plus, X, Star, Settings, ClipboardList, History } from "lucide-react";

interface SurveysViewProps {
  initialConfig: Record<string, string>;
  recentSends: Array<{ id: string; sent_at: string; recipients: string[]; google_form_url: string }>;
  responses: Array<{ id: string; director_name: string; score: number; comments: string | null; submitted_at: string }>;
}

export function SurveysView({ initialConfig, recentSends, responses }: SurveysViewProps) {
  const router = useRouter();
  const [config, setConfig] = useState({
    survey_google_form_url: initialConfig.survey_google_form_url ?? "",
    survey_director_emails: initialConfig.survey_director_emails
      ? JSON.parse(initialConfig.survey_director_emails)
      : [],
    survey_send_day: initialConfig.survey_send_day ?? "1",
  });
  const [newEmail, setNewEmail] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);
  const [sending, setSending] = useState(false);
  const [addResponseOpen, setAddResponseOpen] = useState(false);
  const [newResponse, setNewResponse] = useState({
    director_name: "",
    score: "5",
    comments: "",
    survey_send_id: "",
  });
  const [addingResponse, setAddingResponse] = useState(false);

  async function saveConfig() {
    setSavingConfig(true);
    const res = await fetch("/api/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        survey_google_form_url: config.survey_google_form_url,
        survey_director_emails: JSON.stringify(config.survey_director_emails),
        survey_send_day: config.survey_send_day,
      }),
    });
    if (res.ok) {
      toast({ title: "Configuración guardada" });
    } else {
      toast({ variant: "destructive", title: "Error al guardar la configuración" });
    }
    setSavingConfig(false);
  }

  function addEmail() {
    if (!newEmail || config.survey_director_emails.includes(newEmail)) return;
    setConfig({ ...config, survey_director_emails: [...config.survey_director_emails, newEmail] });
    setNewEmail("");
  }

  function removeEmail(email: string) {
    setConfig({ ...config, survey_director_emails: config.survey_director_emails.filter((e: string) => e !== email) });
  }

  async function sendSurveys() {
    setSending(true);
    const res = await fetch("/api/surveys/send", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      toast({ title: `Encuesta enviada a ${data.sent} director(es)` });
      router.refresh();
    } else {
      toast({ variant: "destructive", title: "Error al enviar encuestas", description: data.error });
    }
    setSending(false);
  }

  async function addResponse() {
    if (!newResponse.director_name || !newResponse.score) return;
    setAddingResponse(true);
    const res = await fetch("/api/surveys/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newResponse,
        score: parseInt(newResponse.score),
        survey_send_id: newResponse.survey_send_id || null,
      }),
    });
    if (res.ok) {
      toast({ title: "Respuesta registrada" });
      setAddResponseOpen(false);
      setNewResponse({ director_name: "", score: "5", comments: "", survey_send_id: "" });
      router.refresh();
    } else {
      toast({ variant: "destructive", title: "Error al registrar respuesta" });
    }
    setAddingResponse(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#00557F]">Encuestas de satisfacción</h1>
          <p className="text-slate-500 mt-0.5 text-sm">Gestiona y envía encuestas mensuales a los directores</p>
        </div>
        <Button onClick={sendSurveys} disabled={sending} size="sm" className="sm:h-10 sm:px-4 shrink-0">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline ml-1">Enviar encuesta ahora</span>
        </Button>
      </div>

      <Tabs defaultValue="config">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="config" className="flex-1 sm:flex-none">
            <Settings className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Configuración</span>
          </TabsTrigger>
          <TabsTrigger value="responses" className="flex-1 sm:flex-none">
            <Star className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Respuestas ({responses.length})</span>
            <span className="sm:hidden ml-1 text-xs">({responses.length})</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1 sm:flex-none">
            <History className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Historial</span>
          </TabsTrigger>
        </TabsList>

        {/* Config tab */}
        <TabsContent value="config" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configuración de encuesta</CardTitle>
              <CardDescription>
                Configura el enlace del Google Form y el día de envío automático mensual.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>URL del Google Form</Label>
                <Input
                  placeholder="https://forms.gle/..."
                  value={config.survey_google_form_url}
                  onChange={(e) => setConfig({ ...config, survey_google_form_url: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Día del mes para el envío automático</Label>
                <Input
                  type="number"
                  min={1}
                  max={28}
                  value={config.survey_send_day}
                  onChange={(e) => setConfig({ ...config, survey_send_day: e.target.value })}
                  className="w-24"
                />
                <p className="text-xs text-slate-400">
                  La Edge Function enviará la encuesta automáticamente ese día de cada mes.
                </p>
              </div>

              <div className="space-y-3">
                <Label>Emails de directores ({config.survey_director_emails.length})</Label>
                <div className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="director@tqjoyeria.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addEmail()}
                    className="flex-1 sm:max-w-xs"
                  />
                  <Button type="button" size="sm" onClick={addEmail} disabled={!newEmail}>
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline ml-1">Añadir</span>
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {config.survey_director_emails.map((email: string) => (
                    <div key={email} className="flex items-center gap-1 bg-slate-100 rounded-full pl-3 pr-1.5 py-1 text-sm">
                      <span>{email}</span>
                      <button onClick={() => removeEmail(email)} className="w-5 h-5 rounded-full hover:bg-red-100 flex items-center justify-center">
                        <X className="w-3 h-3 text-slate-400 hover:text-red-600" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <Button onClick={saveConfig} disabled={savingConfig}>
                {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Guardar configuración
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Responses tab */}
        <TabsContent value="responses" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setAddResponseOpen(true)}>
              <Plus className="w-4 h-4" />
              Registrar respuesta manual
            </Button>
          </div>

          {responses.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-slate-400">
                No hay respuestas registradas todavía.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {responses.map((r) => (
                <Card key={r.id}>
                  <CardContent className="py-4 flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-slate-800">{r.director_name}</p>
                      {r.comments && <p className="text-sm text-slate-500 mt-1">{r.comments}</p>}
                      <p className="text-xs text-slate-400 mt-1">{formatDateTime(r.submitted_at)}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1,2,3,4,5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${s <= r.score ? "fill-yellow-400 text-yellow-400" : "text-slate-200"}`}
                        />
                      ))}
                      <span className="ml-1 text-sm font-bold text-slate-700">{r.score}/5</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* History tab */}
        <TabsContent value="history" className="mt-4">
          {recentSends.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-slate-400">
                No se han enviado encuestas todavía.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-slate-50">
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Fecha de envío</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Destinatarios</th>
                      <th className="text-left px-4 py-3 font-semibold text-slate-600">Form URL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSends.map((s) => (
                      <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="px-4 py-3">{formatDateTime(s.sent_at)}</td>
                        <td className="px-4 py-3 text-slate-600">{s.recipients.length} director(es)</td>
                        <td className="px-4 py-3">
                          <a href={s.google_form_url} target="_blank" rel="noopener noreferrer" className="text-[#00557F] hover:underline truncate block max-w-xs">
                            {s.google_form_url}
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Response Dialog */}
      <Dialog open={addResponseOpen} onOpenChange={setAddResponseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar respuesta de encuesta</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nombre del director</Label>
              <Input
                value={newResponse.director_name}
                onChange={(e) => setNewResponse({ ...newResponse, director_name: e.target.value })}
                placeholder="Nombre y apellidos"
              />
            </div>
            <div className="space-y-2">
              <Label>Puntuación (1-5)</Label>
              <Input
                type="number"
                min={1}
                max={5}
                value={newResponse.score}
                onChange={(e) => setNewResponse({ ...newResponse, score: e.target.value })}
                className="w-24"
              />
            </div>
            <div className="space-y-2">
              <Label>Comentarios (opcional)</Label>
              <textarea
                className="w-full rounded-md border border-[--border] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00557F] min-h-[80px]"
                value={newResponse.comments}
                onChange={(e) => setNewResponse({ ...newResponse, comments: e.target.value })}
                placeholder="Comentarios del director..."
              />
            </div>
            {recentSends.length > 0 && (
              <div className="space-y-2">
                <Label>Vincular a envío (opcional)</Label>
                <select
                  className="w-full rounded-md border border-[--border] px-3 py-2 text-sm focus:outline-none"
                  value={newResponse.survey_send_id}
                  onChange={(e) => setNewResponse({ ...newResponse, survey_send_id: e.target.value })}
                >
                  <option value="">Sin vincular</option>
                  {recentSends.map((s) => (
                    <option key={s.id} value={s.id}>{formatDateTime(s.sent_at)}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddResponseOpen(false)}>Cancelar</Button>
            <Button onClick={addResponse} disabled={addingResponse || !newResponse.director_name}>
              {addingResponse ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
