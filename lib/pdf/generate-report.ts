export interface ReportData {
  currentMonth: string;
  totalCurrentMonth: number;
  resolvedCurrentMonth: number;
  openCurrentMonth: number;
  categoryData: Array<{ category: string; count: number }>;
  completedProjects: Array<{ id: string; name: string; status: string }>;
  inProgressProjects: Array<{ id: string; name: string; status: string }>;
  avgScore: number | null;
  lastMonthResponses: Array<{ director_name: string; score: number; comments: string | null }>;
}

// Brand colors
const BLUE_DARK  = [0,  85,  127] as const;  // #00557F
const BLUE_MAIN  = [0, 153, 242] as const;   // #0099F2
const GOLD       = [200, 161, 100] as const; // #C8A164
const CREAM      = [232, 227, 223] as const; // #E8E3DF
const WHITE      = [255, 255, 255] as const;
const DARK_TEXT  = [0,  40,  60] as const;
const MUTED      = [120, 140, 160] as const;

export async function generateMonthlyReport(data: ReportData): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jspdfModule = await import("jspdf") as any;
  const jsPDF = jspdfModule.jsPDF ?? jspdfModule.default?.jsPDF ?? jspdfModule.default;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = 210;
  const margin = 18;
  const contentW = pageW - 2 * margin;
  let y = 0;

  const setColor   = (rgb: readonly [number,number,number]) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const setFill    = (rgb: readonly [number,number,number]) => doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  const setDraw    = (rgb: readonly [number,number,number]) => doc.setDrawColor(rgb[0], rgb[1], rgb[2]);

  const addPageIfNeeded = (needed = 20) => {
    if (y + needed > 278) { doc.addPage(); y = 22; }
  };

  // ── HEADER ──────────────────────────────────────────────────────
  setFill(BLUE_DARK);
  doc.rect(0, 0, pageW, 40, "F");

  // Franja azul principal fina en la parte inferior del header
  setFill(BLUE_MAIN);
  doc.rect(0, 37, pageW, 3, "F");

  setColor(WHITE);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("HelpDesk TQ", margin, 16);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Informe Mensual de IT — TQ Joyería", margin, 24);

  doc.setFontSize(9);
  setColor(CREAM);
  doc.text(`Período: ${data.currentMonth}`, margin, 32);
  doc.text(
    `Generado: ${new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" })}`,
    pageW - margin,
    32,
    { align: "right" }
  );

  y = 50;

  // ── SECCIÓN 1: INCIDENCIAS ───────────────────────────────────────
  // Título de sección
  setFill(CREAM);
  doc.roundedRect(margin, y - 4, contentW, 9, 1, 1, "F");
  setColor(BLUE_DARK);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("1. Incidencias del mes", margin + 3, y + 2);
  y += 13;

  // Tres tarjetas de stats
  const boxW = (contentW - 8) / 3;
  const statsBoxes = [
    { label: "Total incidencias", value: data.totalCurrentMonth,    fill: BLUE_MAIN },
    { label: "Resueltas",         value: data.resolvedCurrentMonth, fill: [22, 163, 74] as const },
    { label: "Pendientes",        value: data.openCurrentMonth,     fill: GOLD },
  ];

  statsBoxes.forEach((box, i) => {
    const x = margin + i * (boxW + 4);
    setFill(box.fill);
    doc.roundedRect(x, y, boxW, 20, 2, 2, "F");
    setColor(WHITE);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text(String(box.value), x + boxW / 2, y + 12, { align: "center" });
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text(box.label, x + boxW / 2, y + 18, { align: "center" });
  });

  y += 26;

  // Tabla de categorías
  if (data.categoryData.length > 0) {
    setColor(DARK_TEXT);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Desglose por categoría:", margin, y);
    y += 5;

    const tableX = margin;
    const colCat = 100;
    const colCnt = 25;

    // Header tabla
    setFill(BLUE_DARK);
    doc.roundedRect(tableX, y, colCat + colCnt, 6, 1, 1, "F");
    setColor(WHITE);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("Categoría", tableX + 3, y + 4);
    doc.text("Tickets", tableX + colCat + 3, y + 4);
    y += 7;

    doc.setFont("helvetica", "normal");
    data.categoryData.sort((a, b) => b.count - a.count).forEach((cat, i) => {
      addPageIfNeeded(7);
      if (i % 2 === 0) {
        setFill(CREAM);
        doc.rect(tableX, y, colCat + colCnt, 6, "F");
      }
      setColor(DARK_TEXT);
      doc.text(cat.category, tableX + 3, y + 4);
      doc.text(String(cat.count), tableX + colCat + 3, y + 4);
      y += 6;
    });
    y += 4;
  }

  y += 4;
  addPageIfNeeded(40);

  // ── SECCIÓN 2: PROYECTOS MONDAY ──────────────────────────────────
  setFill(CREAM);
  doc.roundedRect(margin, y - 4, contentW, 9, 1, 1, "F");
  setColor(BLUE_DARK);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("2. Proyectos IT (Monday.com)", margin + 3, y + 2);
  y += 13;

  // Resumen proyectos
  const projBoxW = (contentW - 4) / 2;
  [
    { label: "En progreso",  value: data.inProgressProjects.length, fill: GOLD },
    { label: "Completados",  value: data.completedProjects.length,  fill: [22, 163, 74] as const },
  ].forEach((box, i) => {
    const x = margin + i * (projBoxW + 4);
    setFill(box.fill);
    doc.roundedRect(x, y, projBoxW, 16, 2, 2, "F");
    setColor(WHITE);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(String(box.value), x + projBoxW / 2, y + 9, { align: "center" });
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text(box.label, x + projBoxW / 2, y + 14, { align: "center" });
  });
  y += 22;

  if (data.inProgressProjects.length > 0) {
    setColor(DARK_TEXT);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("En progreso:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    data.inProgressProjects.slice(0, 8).forEach((p) => {
      addPageIfNeeded(6);
      setFill(BLUE_MAIN);
      doc.circle(margin + 2, y + 1.5, 1.2, "F");
      setColor(DARK_TEXT);
      doc.text(p.name, margin + 6, y + 3);
      y += 5.5;
    });
    y += 2;
  }

  if (data.completedProjects.length > 0) {
    addPageIfNeeded(10);
    setColor(DARK_TEXT);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Completados:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    data.completedProjects.slice(0, 8).forEach((p) => {
      addPageIfNeeded(6);
      setFill([22, 163, 74]);
      doc.circle(margin + 2, y + 1.5, 1.2, "F");
      setColor(DARK_TEXT);
      doc.text(p.name, margin + 6, y + 3);
      y += 5.5;
    });
  }

  y += 6;
  addPageIfNeeded(40);

  // ── SECCIÓN 3: SATISFACCIÓN ──────────────────────────────────────
  setFill(CREAM);
  doc.roundedRect(margin, y - 4, contentW, 9, 1, 1, "F");
  setColor(BLUE_DARK);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("3. Satisfacción de directores", margin + 3, y + 2);
  y += 13;

  if (data.avgScore !== null) {
    // Caja de puntuación media
    setFill(GOLD);
    doc.roundedRect(margin, y, 50, 16, 2, 2, "F");
    setColor(WHITE);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text(`${data.avgScore}/5`, margin + 25, y + 10, { align: "center" });
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text("Puntuación media", margin + 25, y + 14.5, { align: "center" });
    y += 22;
  } else {
    setColor(MUTED);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Sin respuestas registradas en este período.", margin, y);
    y += 8;
  }

  if (data.lastMonthResponses.length > 0) {
    addPageIfNeeded(20);
    // Tabla de respuestas
    const tableX = margin;
    const colDir = 100;
    const colScore = 25;

    setFill(BLUE_DARK);
    doc.roundedRect(tableX, y, colDir + colScore, 6, 1, 1, "F");
    setColor(WHITE);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("Director", tableX + 3, y + 4);
    doc.text("Puntuación", tableX + colDir + 3, y + 4);
    y += 7;

    doc.setFont("helvetica", "normal");
    data.lastMonthResponses.forEach((r, i) => {
      addPageIfNeeded(7);
      if (i % 2 === 0) {
        setFill(CREAM);
        doc.rect(tableX, y, colDir + colScore, 6, "F");
      }
      setColor(DARK_TEXT);
      doc.text(r.director_name, tableX + 3, y + 4);
      doc.text(`${r.score}/5`, tableX + colDir + 3, y + 4);
      y += 6;
    });
  }

  // ── FOOTER ───────────────────────────────────────────────────────
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Línea separadora
    setDraw(CREAM);
    doc.setLineWidth(0.3);
    doc.line(margin, 285, pageW - margin, 285);

    doc.setFontSize(7.5);
    setColor(MUTED);
    doc.setFont("helvetica", "normal");
    doc.text(
      `HelpDesk TQ — TQ Joyería · Documento confidencial · Pág. ${i} / ${totalPages}`,
      pageW / 2,
      290,
      { align: "center" }
    );
  }

  doc.save(`HelpDesk-TQ-Informe-${data.currentMonth.replace(/\s/g, "-")}.pdf`);
}
