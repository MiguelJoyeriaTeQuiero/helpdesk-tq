export function newTicketEmailHtml({
  storeName,
  storeCode,
  ticketTitle,
  category,
  priority,
  ticketId,
  description,
}: {
  storeName: string;
  storeCode: string;
  ticketTitle: string;
  category: string;
  priority: string;
  ticketId: string;
  description: string;
}) {
  const priorityColor: Record<string, string> = {
    critica: "#dc2626",
    alta: "#ea580c",
    media: "#ca8a04",
    baja: "#16a34a",
  };
  const priorityLabel: Record<string, string> = {
    critica: "Crítica",
    alta: "Alta",
    media: "Media",
    baja: "Baja",
  };

  const color = priorityColor[priority] ?? "#1e3a5f";
  const label = priorityLabel[priority] ?? priority;

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nueva incidencia — HelpDesk TQ</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:#1e3a5f;padding:24px 32px;">
              <h1 style="margin:0;color:white;font-size:20px;font-weight:700;">HelpDesk TQ</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">Sistema de Gestión de Incidencias IT</p>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 8px;color:#0f172a;font-size:18px;">Nueva incidencia registrada</h2>
              <p style="margin:0 0 24px;color:#64748b;font-size:14px;">Se ha abierto una nueva incidencia en el sistema.</p>

              <!-- Ticket Info -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;padding:20px;margin-bottom:24px;">
                <tr>
                  <td style="padding:6px 0;">
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Tienda</span>
                    <p style="margin:2px 0 0;color:#0f172a;font-size:15px;font-weight:600;">${storeCode} — ${storeName}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px;border-top:1px solid #e2e8f0;margin-top:12px;">
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Título</span>
                    <p style="margin:2px 0 0;color:#0f172a;font-size:15px;font-weight:600;">${ticketTitle}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px;border-top:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Descripción</span>
                    <p style="margin:2px 0 0;color:#374151;font-size:14px;">${description}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px;border-top:1px solid #e2e8f0;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="50%">
                          <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Categoría</span>
                          <p style="margin:2px 0 0;color:#0f172a;font-size:14px;">${category}</p>
                        </td>
                        <td width="50%">
                          <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Prioridad</span>
                          <p style="margin:2px 0 0;">
                            <span style="background:${color}22;color:${color};padding:2px 10px;border-radius:4px;font-size:13px;font-weight:600;">${label}</span>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <a href="${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('supabase.co', '')}/admin/tickets/${ticketId}"
                 style="display:inline-block;background:#1e3a5f;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
                Ver incidencia en el sistema
              </a>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0;color:#94a3b8;font-size:12px;">HelpDesk TQ — TQ Joyería · Uso interno</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function ticketResolvedEmailHtml({
  storeName,
  ticketTitle,
  resolutionComment,
}: {
  storeName: string;
  ticketTitle: string;
  resolutionComment?: string;
}) {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Incidencia resuelta — HelpDesk TQ</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#1e3a5f;padding:24px 32px;">
              <h1 style="margin:0;color:white;font-size:20px;font-weight:700;">HelpDesk TQ</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">Sistema de Gestión de Incidencias IT</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <div style="text-align:center;margin-bottom:24px;">
                <div style="display:inline-block;background:#dcfce7;border-radius:50%;width:56px;height:56px;line-height:56px;font-size:28px;margin-bottom:12px;">✓</div>
                <h2 style="margin:0 0 8px;color:#0f172a;font-size:20px;">¡Incidencia resuelta!</h2>
                <p style="margin:0;color:#64748b;font-size:14px;">Tu incidencia ha sido atendida y resuelta por el equipo IT.</p>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;padding:20px;margin-bottom:24px;">
                <tr>
                  <td>
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;">Tienda</span>
                    <p style="margin:2px 0 12px;color:#0f172a;font-size:14px;">${storeName}</p>
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;">Incidencia</span>
                    <p style="margin:2px 0 0;color:#0f172a;font-size:15px;font-weight:600;">${ticketTitle}</p>
                    ${resolutionComment ? `
                    <div style="margin-top:16px;padding-top:16px;border-top:1px solid #e2e8f0;">
                      <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;">Nota del técnico</span>
                      <p style="margin:4px 0 0;color:#374151;font-size:14px;">${resolutionComment}</p>
                    </div>` : ""}
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#64748b;font-size:14px;">Si el problema persiste o necesitas ayuda adicional, abre una nueva incidencia. ¡Gracias por tu paciencia!</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0;color:#94a3b8;font-size:12px;">HelpDesk TQ — TQ Joyería · Uso interno</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function deptAdminNotificationEmailHtml({
  deptAdminName,
  deptName,
  storeName,
  storeCode,
  ticketTitle,
  category,
  priority,
  ticketId,
  description,
}: {
  deptAdminName: string;
  deptName: string;
  storeName: string;
  storeCode: string;
  ticketTitle: string;
  category: string;
  priority: string;
  ticketId: string;
  description: string;
}) {
  const priorityColor: Record<string, string> = {
    critica: "#dc2626",
    alta: "#ea580c",
    media: "#ca8a04",
    baja: "#16a34a",
  };
  const priorityLabel: Record<string, string> = {
    critica: "Crítica",
    alta: "Alta",
    media: "Media",
    baja: "Baja",
  };
  const color = priorityColor[priority] ?? "#0099F2";
  const label = priorityLabel[priority] ?? priority;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://helpdesk-tq.vercel.app";

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nueva incidencia en tu departamento — HelpDesk TQ</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#00557F;padding:24px 32px;">
              <h1 style="margin:0;color:white;font-size:20px;font-weight:700;">HelpDesk TQ</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">Nueva incidencia · ${deptName}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 4px;color:#64748b;font-size:14px;">Hola, <strong style="color:#00557F;">${deptAdminName}</strong></p>
              <h2 style="margin:0 0 8px;color:#0f172a;font-size:18px;">Nueva incidencia en tu departamento</h2>
              <p style="margin:0 0 24px;color:#64748b;font-size:14px;">Se ha registrado una nueva incidencia que requiere tu atención.</p>

              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;padding:20px;margin-bottom:24px;">
                <tr>
                  <td style="padding:6px 0;">
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Tienda</span>
                    <p style="margin:2px 0 0;color:#0f172a;font-size:15px;font-weight:600;">${storeCode} — ${storeName}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px;border-top:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Título</span>
                    <p style="margin:2px 0 0;color:#0f172a;font-size:15px;font-weight:600;">${ticketTitle}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px;border-top:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Descripción</span>
                    <p style="margin:2px 0 0;color:#374151;font-size:14px;">${description}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 6px;border-top:1px solid #e2e8f0;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="50%">
                          <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Categoría</span>
                          <p style="margin:2px 0 0;color:#0f172a;font-size:14px;">${category}</p>
                        </td>
                        <td width="50%">
                          <span style="color:#64748b;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Prioridad</span>
                          <p style="margin:2px 0 0;">
                            <span style="background:${color}22;color:${color};padding:2px 10px;border-radius:4px;font-size:13px;font-weight:600;">${label}</span>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <a href="${appUrl}/admin/tickets/${ticketId}"
                 style="display:inline-block;background:#0099F2;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
                Ver incidencia en el sistema
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0;color:#94a3b8;font-size:12px;">HelpDesk TQ — TQ Joyería · Uso interno</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function surveyEmailHtml({
  directorName,
  googleFormUrl,
  month,
}: {
  directorName?: string;
  googleFormUrl: string;
  month: string;
}) {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Encuesta de satisfacción IT — ${month}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#1e3a5f;padding:24px 32px;">
              <h1 style="margin:0;color:white;font-size:20px;font-weight:700;">HelpDesk TQ</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">Encuesta de Satisfacción IT · ${month}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${directorName ? `<p style="margin:0 0 16px;color:#0f172a;font-size:15px;">Estimado/a <strong>${directorName}</strong>,</p>` : ""}
              <p style="margin:0 0 16px;color:#374151;font-size:14px;line-height:1.6;">
                Como cada mes, te invitamos a valorar el desempeño del equipo IT de TQ Joyería. Tu opinión es fundamental para que podamos seguir mejorando el servicio.
              </p>
              <p style="margin:0 0 24px;color:#374151;font-size:14px;line-height:1.6;">
                La encuesta es breve (menos de 2 minutos) y completamente confidencial.
              </p>

              <div style="text-align:center;margin:32px 0;">
                <a href="${googleFormUrl}"
                   style="display:inline-block;background:#1e3a5f;color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;">
                  Completar encuesta
                </a>
              </div>

              <p style="margin:0;color:#94a3b8;font-size:13px;">Si el botón no funciona, copia y pega este enlace en tu navegador: <span style="color:#1e3a5f;">${googleFormUrl}</span></p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0;color:#94a3b8;font-size:12px;">HelpDesk TQ — TQ Joyería · Departamento IT</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
