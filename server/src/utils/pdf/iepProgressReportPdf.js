import PDFDocument from "pdfkit";

const COLORS = {
  text: "#0F172A",
  muted: "#475569",
  light: "#64748B",
  border: "#D9E2EC",
  headerBg: "#EAF2FF",
  sectionBg: "#F8FAFC",
  activityBg: "#FFFCF2",
  blue: "#2563EB",
  blueSoft: "#DBEAFE",
  green: "#15803D",
  greenSoft: "#DCFCE7",
  amber: "#B45309",
  amberSoft: "#FEF3C7",
  slate: "#475569",
  slateSoft: "#E2E8F0",
  rose: "#BE123C",
  roseSoft: "#FFE4E6",
};

function bufferFromDoc(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

function formatDate(value) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return date.toISOString().slice(0, 10);
}

function formatValue(value, unit) {
  const safeValue = value ?? 0;
  return unit ? `${safeValue} ${unit}` : `${safeValue}`;
}

function ensureSpace(doc, minHeight = 80) {
  if (doc.y + minHeight > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
}

function getStatusTextColor(status) {
  if (status === "Achieved" || status === "ACTIVE" || status === "COMPLETED") {
    return COLORS.green;
  }
  if (status === "In Progress" || status === "DRAFT" || status === "ASSIGNED" || status === "SUBMITTED") {
    return COLORS.amber;
  }
  if (status === "CLOSED") {
    return COLORS.slate;
  }
  if (status === "ARCHIVED") {
    return COLORS.rose;
  }
  return COLORS.blue;
}

function drawProgressBar(doc, x, y, width, percent) {
  const safePercent = Math.max(0, Math.min(100, Number(percent || 0)));
  const fillWidth = (width * safePercent) / 100;

  doc.save();
  doc.roundedRect(x, y, width, 10, 5).fill(COLORS.slateSoft);
  if (fillWidth > 0) {
    doc.roundedRect(x, y, fillWidth, 10, 5).fill(COLORS.blue);
  }
  doc.restore();
}

function drawKeyValue(doc, label, value, x, y, width) {
  doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.muted).text(label, x, y, { width });
  doc.font("Helvetica").fontSize(10).fillColor(COLORS.text).text(String(value ?? "-"), x, y + 16, { width });
}

function drawActivityBlock(doc, activity, index) {
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const title = `${index}. ${activity.activityTitle || "Untitled Activity"}`;
  const typeLine = `${activity.activityType || "-"} | ${activity.activityMode || "-"}`;

  const infoParts = [`Due: ${formatDate(activity.dueDate)}`];
  if (activity.completedAt) infoParts.push(`Completed: ${formatDate(activity.completedAt)}`);
  if (activity.activityType === "QUIZ" && activity.quizScore !== null && activity.quizScore !== undefined) {
    infoParts.push(`Quiz score: ${activity.quizScore}/${activity.quizOutOf || 0}`);
  }
  if (activity.feedback) infoParts.push(`Teacher feedback: ${activity.feedback}`);

  const uploadsText =
    Array.isArray(activity.submissions) && activity.submissions.length > 0
      ? activity.submissions
          .slice(0, 2)
          .map((item) => `${item.label || "Submission"} (${formatDate(item.submittedAt)})`)
          .join(", ")
      : "No uploads recorded";

  const innerWidth = width - 26;
  const titleHeight = doc.heightOfString(title, { width: innerWidth - 100 });
  const typeHeight = doc.heightOfString(typeLine, { width: innerWidth - 100 });
  const infoHeight = doc.heightOfString(infoParts.join("   "), { width: innerWidth });
  const uploadHeight = doc.heightOfString(`Uploads: ${uploadsText}`, { width: innerWidth });
  const blockHeight = Math.max(78, 20 + titleHeight + typeHeight + infoHeight + uploadHeight);

  ensureSpace(doc, blockHeight + 12);
  const top = doc.y;

  doc.save();
  doc.roundedRect(left, top, width, blockHeight, 10).fillAndStroke(COLORS.activityBg, "#E8D8A8");
  doc.roundedRect(left, top, 5, blockHeight, 5).fill("#EAA400");
  doc.restore();

  doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.text).text(title, left + 14, top + 10, {
    width: innerWidth - 100,
  });

  doc.font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(getStatusTextColor(activity.status))
    .text(activity.status || "-", left + width - 90, top + 12, {
      width: 76,
      align: "right",
    });

  doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.muted).text(typeLine, left + 14, top + 28, {
    width: innerWidth - 100,
  });

  doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.text).text(infoParts.join("   "), left + 14, top + 46, {
    width: innerWidth,
  });

  doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.muted).text(`Uploads: ${uploadsText}`, left + 14, doc.y + 5, {
    width: innerWidth,
  });

  doc.y = top + blockHeight + 10;
}

export async function generateIEPProgressPdfBuffer({ plan, analytics, activitiesByGoal = {} }) {
  const doc = new PDFDocument({ margin: 40, size: "A4" });
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  doc.save();
  doc.rect(0, 0, doc.page.width, 72).fill(COLORS.headerBg);
  doc.restore();

  doc.font("Helvetica-Bold").fontSize(21).fillColor(COLORS.text).text("IEP Progress Report", 40, 24, {
    width: pageWidth,
    align: "center",
  });

  doc.y = 92;
  doc.font("Helvetica").fontSize(10).fillColor(COLORS.light).text(
    "This report shows the plan summary, each goal's current progress, and the related activity evidence.",
    {
      width: pageWidth,
      align: "left",
    }
  );

  doc.moveDown(1);

  ensureSpace(doc, 112);
  const overviewTop = doc.y;

  doc.save();
  doc.roundedRect(40, overviewTop, pageWidth, 114, 12).fillAndStroke(COLORS.sectionBg, COLORS.border);
  doc.restore();

  doc.font("Helvetica-Bold").fontSize(13).fillColor(COLORS.text).text("Plan Overview", 54, overviewTop + 14);

  drawKeyValue(doc, "Plan title", analytics.planTitle || "-", 54, overviewTop + 38, 220);
  drawKeyValue(doc, "Student", analytics.studentName || "-", 54, overviewTop + 72, 220);
  drawKeyValue(doc, "Academic year", analytics.academicYear || "-", 290, overviewTop + 38, 120);
  drawKeyValue(doc, "Plan period", `${formatDate(plan?.startDate)} to ${formatDate(plan?.endDate)}`, 290, overviewTop + 72, 220);

  // plain text status instead of chip
  doc.font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(getStatusTextColor(analytics.planStatus))
    .text(analytics.planStatus || "-", 450, overviewTop + 18, {
      width: 80,
      align: "left",
    });

  doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.muted).text("Overall progress", 450, overviewTop + 46);

  doc.font("Helvetica-Bold").fontSize(22).fillColor(COLORS.blue).text(`${analytics.overallAchievedPercent || 0}%`, 450, overviewTop + 60);

  doc.font("Helvetica").fontSize(10).fillColor(COLORS.muted).text(
    `Goals achieved: ${analytics.achievedGoals || 0}/${analytics.totalGoals || 0}`,
    450,
    overviewTop + 88,
    { width: 110 }
  );

  doc.y = overviewTop + 132;

  const goalIntroY = doc.y;
  doc.font("Helvetica-Bold").fontSize(16).fillColor(COLORS.text).text("Goal Progress", 40, goalIntroY, {
    width: pageWidth,
    align: "left",
  });

  doc.font("Helvetica").fontSize(10).fillColor(COLORS.muted).text(
    "Each goal shows the target, current level, progress, and linked activities.",
    40,
    goalIntroY + 24,
    {
      width: 260,
      align: "left",
    }
  );

  doc.y = goalIntroY + 60;

  analytics.goals.forEach((goal, index) => {
    const goalActivities = activitiesByGoal[String(goal.goalId)] || [];
    ensureSpace(doc, 210);

    const goalTop = doc.y;
    const cardX = 40;
    const cardW = pageWidth;
    const cardH = 150;

    doc.save();
    doc.roundedRect(cardX, goalTop, cardW, cardH, 14).fillAndStroke("#FFFFFF", COLORS.border);
    doc.restore();

    doc.save();
    doc.roundedRect(cardX, goalTop, cardW, 28, 14).fill("#F6FBF8");
    doc.restore();

    doc.font("Helvetica-Bold").fontSize(13).fillColor(COLORS.text).text(
      `Goal ${index + 1}: ${goal.goalTitle || "-"}`,
      cardX + 14,
      goalTop + 9,
      { width: 330 }
    );

    // plain text status instead of chip
    doc.font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(getStatusTextColor(goal.goalStatus))
      .text(goal.goalStatus || "-", cardX + cardW - 165, goalTop + 11, {
        width: 90,
        align: "right",
      });

    doc.font("Helvetica-Bold").fontSize(18).fillColor(COLORS.blue).text(
      `${goal.progressPercent || 0}%`,
      cardX + cardW - 60,
      goalTop + 7,
      {
        width: 46,
        align: "right",
      }
    );

    doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted).text(
      "Progress",
      cardX + cardW - 60,
      goalTop + 24,
      {
        width: 46,
        align: "right",
      }
    );

    const leftColX = cardX + 14;
    const rightColX = cardX + 280;

    const row1Y = goalTop + 40;
    const row2Y = goalTop + 78;
    const row3Y = goalTop + 116;

    drawKeyValue(doc, "Category", goal.goalCategory || "-", leftColX, row1Y, 190);
    drawKeyValue(doc, "Current level", formatValue(goal.currentValue, goal.measurementUnit), rightColX, row1Y, 190);

    drawKeyValue(doc, "Starting point", formatValue(goal.baselineValue, goal.measurementUnit), leftColX, row2Y, 190);
    drawKeyValue(doc, "Last update", formatDate(goal.lastUpdate), rightColX, row2Y, 190);

    drawKeyValue(doc, "Target", formatValue(goal.targetValue, goal.measurementUnit), leftColX, row3Y, 190);
    drawKeyValue(
      doc,
      "Linked activities",
      `${goalActivities.length} ${goalActivities.length === 1 ? "activity" : "activities"}`,
      rightColX,
      row3Y,
      190
    );

    drawProgressBar(doc, cardX + 14, goalTop + cardH - 18, cardW - 28, goal.progressPercent || 0);

    doc.y = goalTop + cardH + 12;

    doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.text).text("Activities", 40, doc.y, { width: pageWidth });
    doc.moveDown(0.45);

    if (goalActivities.length === 0) {
      doc.save();
      doc.roundedRect(40, doc.y, pageWidth, 38, 10).fillAndStroke(COLORS.sectionBg, COLORS.border);
      doc.restore();

      doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.light).text(
        "No activity evidence has been recorded for this goal.",
        54,
        doc.y + 13,
        { width: pageWidth - 28 }
      );

      doc.y += 48;
    } else {
      goalActivities.forEach((activity, activityIndex) => {
        drawActivityBlock(doc, activity, activityIndex + 1);
      });
    }

    doc.save();
    doc.moveTo(40, doc.y).lineTo(40 + pageWidth, doc.y).strokeColor(COLORS.border).lineWidth(1).stroke();
    doc.restore();
    doc.moveDown(0.85);
  });

  doc.moveDown(0.2);
  doc.font("Helvetica").fontSize(9).fillColor(COLORS.light).text(
    `Generated on ${formatDate(new Date())} by Special Education Plan Management System`,
    { width: pageWidth, align: "center" }
  );

  return bufferFromDoc(doc);
}
