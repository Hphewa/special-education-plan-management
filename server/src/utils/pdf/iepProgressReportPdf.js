import PDFDocument from "pdfkit";

// ─── Palette ────────────────────────────────────────────────────────────────
const C = {
  text:        "#0F172A",
  muted:       "#475569",
  light:       "#94A3B8",
  border:      "#CBD5E1",
  headerBg:    "#1E3A5F",
  headerText:  "#FFFFFF",
  sectionBg:   "#F8FAFC",
  activityBg:  "#FFFDF5",
  blue:        "#2563EB",
  blueSoft:    "#DBEAFE",
  green:       "#15803D",
  greenSoft:   "#DCFCE7",
  amber:       "#B45309",
  amberSoft:   "#FEF9C3",
  slate:       "#475569",
  slateSoft:   "#E2E8F0",
  rose:        "#BE123C",
  roseSoft:    "#FFE4E6",
  white:       "#FFFFFF",
  cardBorder:  "#E2E8F0",
  progressTrack: "#E2E8F0",
  progressFill:  "#2563EB",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function bufferFromDoc(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end",  () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatValue(value, unit) {
  const v = value ?? 0;
  return unit ? `${v} ${unit}` : `${v}`;
}

function ensureSpace(doc, needed = 80) {
  if (doc.y + needed > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
    doc.y = doc.page.margins.top;
  }
}

function statusColor(status) {
  if (!status) return C.blue;
  const s = status.toUpperCase();
  if (["ACHIEVED", "ACTIVE", "COMPLETED"].includes(s))      return C.green;
  if (["IN PROGRESS", "DRAFT", "ASSIGNED", "SUBMITTED"].includes(s)) return C.amber;
  if (s === "CLOSED")    return C.slate;
  if (s === "ARCHIVED")  return C.rose;
  return C.blue;
}

function statusBg(status) {
  if (!status) return C.blueSoft;
  const s = status.toUpperCase();
  if (["ACHIEVED", "ACTIVE", "COMPLETED"].includes(s))      return C.greenSoft;
  if (["IN PROGRESS", "DRAFT", "ASSIGNED", "SUBMITTED"].includes(s)) return C.amberSoft;
  if (s === "CLOSED")    return C.slateSoft;
  if (s === "ARCHIVED")  return C.roseSoft;
  return C.blueSoft;
}

/** Draw a rounded pill badge for status text */
function drawStatusBadge(doc, label, x, y) {
  const text  = (label || "—").toUpperCase();
  const tW    = doc.font("Helvetica-Bold").fontSize(8).widthOfString(text);
  const padX  = 8;
  const padY  = 4;
  const bW    = tW + padX * 2;
  const bH    = 16;
  const fg    = statusColor(label);
  const bg    = statusBg(label);

  doc.save();
  doc.roundedRect(x, y, bW, bH, 4).fillAndStroke(bg, fg);
  doc.font("Helvetica-Bold").fontSize(8).fillColor(fg).text(text, x + padX, y + padY, { width: tW, lineBreak: false });
  doc.restore();

  return bW; // return badge width for callers who need to know
}

/** Horizontal progress bar */
function drawProgressBar(doc, x, y, width, percent, height = 9) {
  const pct   = Math.max(0, Math.min(100, Number(percent || 0)));
  const fillW = (width * pct) / 100;
  doc.save();
  doc.roundedRect(x, y, width, height, height / 2).fill(C.progressTrack);
  if (fillW > 0) {
    doc.roundedRect(x, y, fillW, height, height / 2).fill(C.progressFill);
  }
  doc.restore();
}

/** Two-line key-value block */
function drawKV(doc, label, value, x, y, w) {
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor(C.muted).text(label, x, y, { width: w, lineBreak: false });
  doc.font("Helvetica").fontSize(10).fillColor(C.text).text(String(value ?? "—"), x, y + 13, { width: w });
}

/** Thin horizontal divider */
function drawDivider(doc, y) {
  const L = doc.page.margins.left;
  const R = doc.page.width - doc.page.margins.right;
  doc.save();
  doc.moveTo(L, y).lineTo(R, y).strokeColor(C.border).lineWidth(0.5).stroke();
  doc.restore();
}

// ─── Activity block ───────────────────────────────────────────────────────────
function drawActivityBlock(doc, activity, index) {
  const L     = doc.page.margins.left;
  const W     = doc.page.width - L - doc.page.margins.right;
  const inner = W - 30;

  const title   = `${index}. ${activity.activityTitle || "Untitled Activity"}`;
  const details = [];
  details.push(`Type: ${activity.activityType || "—"}`);
  details.push(`Mode: ${activity.activityMode || "—"}`);
  details.push(`Due: ${formatDate(activity.dueDate)}`);
  if (activity.completedAt) details.push(`Completed: ${formatDate(activity.completedAt)}`);
  if (
    activity.activityType === "QUIZ" &&
    activity.quizScore != null
  ) {
    details.push(`Quiz score: ${activity.quizScore}/${activity.quizOutOf ?? 0}`);
  }

  const feedback = activity.feedback || null;
  const uploads  =
    Array.isArray(activity.submissions) && activity.submissions.length > 0
      ? activity.submissions
          .slice(0, 3)
          .map((s) => `• ${s.label || "Submission"} (${formatDate(s.submittedAt)})`)
          .join("\n")
      : null;

  // Measure heights
  const titleH    = doc.font("Helvetica-Bold").fontSize(10).heightOfString(title, { width: inner - 80 });
  const detailsH  = doc.font("Helvetica").fontSize(8.5).heightOfString(details.join("   "), { width: inner });
  const feedbackH = feedback ? doc.font("Helvetica").fontSize(8.5).heightOfString(`Feedback: ${feedback}`, { width: inner }) + 4 : 0;
  const uploadsH  = uploads  ? doc.font("Helvetica").fontSize(8.5).heightOfString(uploads, { width: inner }) + 4 : 0;

  const blockH = 18 + titleH + 8 + detailsH + feedbackH + uploadsH + 10;

  ensureSpace(doc, blockH + 8);
  const top = doc.y;

  // Card background
  doc.save();
  doc.roundedRect(L, top, W, blockH, 8).fillAndStroke(C.activityBg, "#D6C590");
  doc.roundedRect(L, top, 4, blockH, 4).fill("#EAA400");
  doc.restore();

  // Activity title
  doc.font("Helvetica-Bold").fontSize(10).fillColor(C.text)
     .text(title, L + 14, top + 10, { width: inner - 80, lineBreak: false });

  // Status badge
  drawStatusBadge(doc, activity.status, L + W - 90, top + 9);

  // Details row
  let curY = top + 10 + titleH + 8;
  doc.font("Helvetica").fontSize(8.5).fillColor(C.muted)
     .text(details.join("   "), L + 14, curY, { width: inner });

  curY = doc.y + (feedbackH > 0 ? 4 : 0);

  if (feedback) {
    doc.font("Helvetica").fontSize(8.5).fillColor(C.text)
       .text(`Feedback: ${feedback}`, L + 14, curY, { width: inner });
    curY = doc.y + 4;
  }
  if (uploads) {
    doc.font("Helvetica").fontSize(8.5).fillColor(C.muted)
       .text(`Uploads:\n${uploads}`, L + 14, curY, { width: inner });
  }

  doc.y = top + blockH + 8;
}

// ─── Main export ──────────────────────────────────────────────────────────────
export async function generateIEPProgressPdfBuffer({ plan, analytics, activitiesByGoal = {} }) {
  const doc = new PDFDocument({ margin: 44, size: "A4", autoFirstPage: true });
  const L   = doc.page.margins.left;
  const W   = doc.page.width - L - doc.page.margins.right;

  // ── Page header banner ────────────────────────────────────────────────────
  doc.save();
  doc.rect(0, 0, doc.page.width, 68).fill(C.headerBg);
  doc.restore();

  doc.font("Helvetica-Bold").fontSize(20).fillColor(C.headerText)
     .text("IEP Progress Report", 0, 20, { width: doc.page.width, align: "center" });

  doc.font("Helvetica").fontSize(9).fillColor("#A8C4E0")
     .text("Special Education Plan Management System", 0, 46, { width: doc.page.width, align: "center" });

  doc.y = 82;

  doc.font("Helvetica").fontSize(9.5).fillColor(C.muted)
     .text(
       "This report summarises the plan, each goal's progress, and the activity evidence. It is prepared for parents and caregivers.",
       L, doc.y, { width: W }
     );

  doc.moveDown(0.9);

  // ── Plan Overview card ────────────────────────────────────────────────────
  ensureSpace(doc, 130);
  const ovTop = doc.y;

  // Outer card
  doc.save();
  doc.roundedRect(L, ovTop, W, 118, 10).fillAndStroke(C.white, C.cardBorder);
  doc.restore();

  // Coloured top strip for card title
  doc.save();
  doc.roundedRect(L, ovTop, W, 26, 10).fill("#EEF4FF");
  doc.rect(L, ovTop + 16, W, 10).fill("#EEF4FF"); // fill bottom corners
  doc.restore();

  doc.font("Helvetica-Bold").fontSize(12).fillColor(C.text).text("Plan Overview", L + 14, ovTop + 7);

  // Status badge (top-right of card)
  drawStatusBadge(doc, analytics.planStatus, L + W - 90, ovTop + 7);

  // Two-column key-values
  const kvY1 = ovTop + 36;
  const kvY2 = ovTop + 70;
  const col1 = L + 14;
  const col2 = L + 180;
  const col3 = L + 360;
  const kvW  = 155;

  drawKV(doc, "Plan Title",    analytics.planTitle    || "—", col1, kvY1, kvW);
  drawKV(doc, "Student",       analytics.studentName  || "—", col1, kvY2, kvW);
  drawKV(doc, "Academic Year", analytics.academicYear || "—", col2, kvY1, kvW);
  drawKV(doc, "Plan Period",
    `${formatDate(plan?.startDate)} – ${formatDate(plan?.endDate)}`,
    col2, kvY2, kvW
  );

  // Overall progress — right column
  const pct = analytics.overallAchievedPercent || 0;
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor(C.muted).text("Overall Progress", col3, kvY1);
  // Large-but-contained percentage
  doc.font("Helvetica-Bold").fontSize(26).fillColor(C.blue)
     .text(`${pct}%`, col3, kvY1 + 13, { width: 90, align: "left", lineBreak: false });
  doc.font("Helvetica").fontSize(9).fillColor(C.muted)
     .text(
       `Goals achieved: ${analytics.achievedGoals || 0} / ${analytics.totalGoals || 0}`,
       col3, kvY1 + 44
     );

  // Mini overall progress bar
  drawProgressBar(doc, col3, kvY2 + 18, 110, pct, 8);
  doc.font("Helvetica").fontSize(7.5).fillColor(C.light)
     .text(`${pct}% complete`, col3, kvY2 + 30, { width: 110 });

  doc.y = ovTop + 130;

  // ── Section header: Goal Progress ─────────────────────────────────────────
  doc.moveDown(0.4);
  doc.font("Helvetica-Bold").fontSize(14).fillColor(C.text).text("Goal Progress", L);
  doc.font("Helvetica").fontSize(9).fillColor(C.muted)
     .text("Each goal shows the starting point, target, current level, and evidence from activities.", L, doc.y + 2, { width: W });
  doc.moveDown(0.9);

  // ── Goal cards ────────────────────────────────────────────────────────────
  analytics.goals.forEach((goal, idx) => {
    const goalActivities = activitiesByGoal[String(goal.goalId)] || [];
    ensureSpace(doc, 180);

    // ── Goal card ─────────────────────────────────────────────────────
    const gTop = doc.y;
    const cardH = 178;

    // Card shell
    doc.save();
    doc.roundedRect(L, gTop, W, cardH, 10).fillAndStroke(C.white, C.cardBorder);
    doc.restore();

    // Header strip
    doc.save();
    doc.roundedRect(L, gTop, W, 34, 10).fill("#F0F7FF");
    doc.rect(L, gTop + 24, W, 10).fill("#F0F7FF");
    doc.restore();

    // ── Right-side header: lay out from right → left so nothing overlaps ─
    // Step 1: measure the % text at the exact font+size used to render it
    const pctLabel = `${goal.progressPercent ?? 0}%`;
    doc.font("Helvetica-Bold").fontSize(13);
    const pctTextW = doc.widthOfString(pctLabel);

    // Step 2: measure the badge text so we know how wide the badge pill will be
    doc.font("Helvetica-Bold").fontSize(8);
    const badgeText = (goal.goalStatus || "—").toUpperCase();
    const badgeW    = doc.widthOfString(badgeText) + 16; // 8 px padding each side

    // Step 3: fixed positions — % flush to right edge, badge 10 px to its left
    const rightEdge = L + W - 10;
    const pctX      = rightEdge - pctTextW;
    const badgeX    = pctX - badgeW - 10;

    // Step 4: title gets whatever space remains
    const titleMaxW = badgeX - (L + 14) - 6;

    // Draw goal title (constrained so it never reaches the badge)
    doc.font("Helvetica-Bold").fontSize(11).fillColor(C.text)
       .text(`Goal ${idx + 1}: ${goal.goalTitle || "—"}`, L + 14, gTop + 11,
             { width: titleMaxW, lineBreak: false });

    // Draw status badge
    drawStatusBadge(doc, goal.goalStatus, badgeX, gTop + 11);

    // Draw progress % — measured width guarantees no wrapping
    doc.font("Helvetica-Bold").fontSize(13).fillColor(C.blue)
       .text(pctLabel, pctX, gTop + 10, { width: pctTextW + 2, lineBreak: false });

    // ── Key-value grid (2 columns × 3 rows) ───────────────────────────
    const colHalf = Math.floor(W / 2);
    const gkv1 = L + 14;
    const gkv2 = L + colHalf + 10;
    const gkvW = colHalf - 34;

    const row1 = gTop + 48;
    const row2 = gTop + 86;
    const row3 = gTop + 124;

    drawKV(doc, "Category",       goal.goalCategory || "—",                                 gkv1, row1, gkvW);
    drawKV(doc, "Current Level",  formatValue(goal.currentValue,  goal.measurementUnit),    gkv2, row1, gkvW);
    drawKV(doc, "Starting Point", formatValue(goal.baselineValue, goal.measurementUnit),    gkv1, row2, gkvW);
    drawKV(doc, "Last Update",    formatDate(goal.lastUpdate),                              gkv2, row2, gkvW);
    drawKV(doc, "Target",         formatValue(goal.targetValue,   goal.measurementUnit),    gkv1, row3, gkvW);
    drawKV(doc, "Linked Activities",
      `${goalActivities.length} ${goalActivities.length === 1 ? "activity" : "activities"}`,
      gkv2, row3, gkvW
    );

    // ── Progress bar with labels ───────────────────────────────────────
    // bar sits below row3 value (row3 + 13 for label + 13 for value = row3+26)
    // We place it at cardH - 28 to leave room for the two text labels below
    const barY  = gTop + cardH - 28;
    const barX  = L + 14;
    const barW  = W - 28;
    drawProgressBar(doc, barX, barY, barW, goal.progressPercent || 0, 8);

    // Bar edge labels
    doc.font("Helvetica").fontSize(7.5).fillColor(C.muted)
       .text(formatValue(goal.baselineValue, goal.measurementUnit), barX, barY + 10, { lineBreak: false });
    const targetLabel = formatValue(goal.targetValue, goal.measurementUnit);
    const targetLabelW = doc.widthOfString(targetLabel);
    doc.font("Helvetica").fontSize(7.5).fillColor(C.muted)
       .text(targetLabel, barX + barW - targetLabelW, barY + 10, { lineBreak: false, width: targetLabelW + 2 });

    doc.y = gTop + cardH + 10;

    // ── Activities sub-section ────────────────────────────────────────
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(C.text).text("Evidence from Activities", L, doc.y);
    doc.moveDown(0.35);

    if (goalActivities.length === 0) {
      ensureSpace(doc, 36);
      const emptyY = doc.y;
      doc.save();
      doc.roundedRect(L, emptyY, W, 32, 8).fillAndStroke(C.sectionBg, C.border);
      doc.restore();
      doc.font("Helvetica").fontSize(9).fillColor(C.light)
         .text("No activity evidence has been recorded for this goal yet.", L + 14, emptyY + 10, { width: W - 28 });
      doc.y = emptyY + 42;
    } else {
      goalActivities.forEach((act, i) => drawActivityBlock(doc, act, i + 1));
    }

    // Divider between goals
    ensureSpace(doc, 20);
    drawDivider(doc, doc.y + 4);
    doc.y += 16;
  });

  // ── Footer ────────────────────────────────────────────────────────────────
  doc.moveDown(0.5);
  doc.font("Helvetica").fontSize(8.5).fillColor(C.light)
     .text(
       `Generated on ${formatDate(new Date())}  ·  Special Education Plan Management System`,
       { width: W, align: "center" }
     );

  return bufferFromDoc(doc);
}
