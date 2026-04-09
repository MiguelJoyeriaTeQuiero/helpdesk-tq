function getResend() {
  const { Resend } = require("resend");
  return new Resend(process.env.RESEND_API_KEY ?? "placeholder");
}

const FROM = () =>
  process.env.RESEND_FROM_EMAIL ?? "HelpDesk TQ <helpdesk@tqjoyeria.com>";

export async function sendNewTicketEmail({
  adminEmail,
  ...data
}: {
  adminEmail: string;
  storeName: string;
  storeCode: string;
  ticketTitle: string;
  category: string;
  priority: string;
  ticketId: string;
  description: string;
}) {
  const { newTicketEmailHtml } = await import("./email-templates");
  try {
    await getResend().emails.send({
      from: FROM(),
      to: adminEmail,
      subject: `[HelpDesk TQ] Nueva incidencia: ${data.ticketTitle}`,
      html: newTicketEmailHtml(data),
    });
  } catch (error) {
    console.error("Error enviando email de nueva incidencia:", error);
  }
}

export async function sendTicketResolvedEmail({
  storeEmail,
  ...data
}: {
  storeEmail: string;
  storeName: string;
  ticketTitle: string;
  resolutionComment?: string;
}) {
  const { ticketResolvedEmailHtml } = await import("./email-templates");
  try {
    await getResend().emails.send({
      from: FROM(),
      to: storeEmail,
      subject: `[HelpDesk TQ] Incidencia resuelta: ${data.ticketTitle}`,
      html: ticketResolvedEmailHtml(data),
    });
  } catch (error) {
    console.error("Error enviando email de incidencia resuelta:", error);
  }
}

export async function sendDeptAdminNotificationEmail({
  deptAdminEmail,
  ...data
}: {
  deptAdminEmail: string;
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
  const { deptAdminNotificationEmailHtml } = await import("./email-templates");
  try {
    await getResend().emails.send({
      from: FROM(),
      to: deptAdminEmail,
      subject: `[HelpDesk TQ] Nueva incidencia en ${data.deptName}: ${data.ticketTitle}`,
      html: deptAdminNotificationEmailHtml(data),
    });
  } catch (error) {
    console.error("Error enviando email a responsable de departamento:", error);
  }
}

export async function sendSurveyEmail({
  recipientEmail,
  ...data
}: {
  recipientEmail: string;
  directorName?: string;
  googleFormUrl: string;
  month: string;
}) {
  const { surveyEmailHtml } = await import("./email-templates");
  try {
    await getResend().emails.send({
      from: FROM(),
      to: recipientEmail,
      subject: `[HelpDesk TQ] Encuesta de satisfacción IT — ${data.month}`,
      html: surveyEmailHtml(data),
    });
  } catch (error) {
    console.error("Error enviando email de encuesta:", error);
  }
}
