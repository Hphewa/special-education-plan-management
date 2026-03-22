import { parseTags } from "../../lib/utils.js";

export const priorityAreaCategories = ["Academic", "Behavioral", "Social", "Emotional", "Motor Skills"];
export const goalCategories = ["Reading", "Math", "Behavior", "Communication", "Other"];
export const measurementUnits = ["Words per minute", "Minutes", "Percentage", "Score"];
export const measurementMethods = ["Observation", "Weekly assessment", "Quiz results"];

export const createPriorityArea = () => ({
  category: "Academic",
  description: "",
});

export const createGoal = () => ({
  goalTitle: "",
  goalDescription: "",
  goalCategory: "Reading",
  baselineValue: 0,
  targetValue: 1,
  measurementUnit: "Score",
  measurementMethod: "Observation",
  reviewDate: "",
});

export const createInitialForm = () => ({
  planTitle: "",
  studentId: "",
  academicYear: "",
  startDate: "",
  endDate: "",
  planStatus: "DRAFT",
  strengths: "",
  challenges: "",
  priorityAreas: [createPriorityArea()],
  goals: [createGoal()],
});

export function parseNumber(value) {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

export function formatDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function formFromPlan(plan) {
  return {
    planTitle: plan?.planTitle || "",
    studentId: plan?.studentId || "",
    academicYear: plan?.academicYear || "",
    startDate: formatDateInput(plan?.startDate),
    endDate: formatDateInput(plan?.endDate),
    planStatus: plan?.planStatus || "DRAFT",
    strengths: Array.isArray(plan?.strengths) ? plan.strengths.join(", ") : "",
    challenges: Array.isArray(plan?.challenges) ? plan.challenges.join(", ") : "",
    priorityAreas:
      plan?.priorityAreas?.length > 0
        ? plan.priorityAreas.map((item) => ({
            category: item.category || "Academic",
            description: item.description || "",
          }))
        : [createPriorityArea()],
    goals:
      plan?.goals?.length > 0
        ? plan.goals.map((goal) => ({
            goalTitle: goal.goalTitle || "",
            goalDescription: goal.goalDescription || "",
            goalCategory: goal.goalCategory || "Reading",
            baselineValue: goal.baselineValue ?? 0,
            targetValue: goal.targetValue ?? 1,
            measurementUnit: goal.measurementUnit || "Score",
            measurementMethod: goal.measurementMethod || "Observation",
            reviewDate: formatDateInput(goal.reviewDate),
          }))
        : [createGoal()],
  };
}

export function buildPlanPayload(form) {
  return {
    planTitle: form.planTitle.trim(),
    studentId: form.studentId,
    academicYear: form.academicYear.trim(),
    startDate: form.startDate,
    endDate: form.endDate,
    planStatus: form.planStatus,
    strengths: parseTags(form.strengths),
    challenges: parseTags(form.challenges),
    priorityAreas: form.priorityAreas
      .filter((item) => item.description.trim())
      .map((item) => ({
        category: item.category,
        description: item.description.trim(),
      })),
    goals: form.goals
      .filter(
        (goal) =>
          goal.goalTitle.trim() &&
          goal.goalCategory &&
          goal.measurementUnit &&
          goal.measurementMethod &&
          goal.reviewDate
      )
      .map((goal) => ({
        goalTitle: goal.goalTitle.trim(),
        goalDescription: goal.goalDescription.trim(),
        goalCategory: goal.goalCategory,
        baselineValue: parseNumber(goal.baselineValue),
        targetValue: parseNumber(goal.targetValue),
        measurementUnit: goal.measurementUnit,
        measurementMethod: goal.measurementMethod,
        reviewDate: goal.reviewDate,
      })),
  };
}

export function validatePlanForm(form, currentPlanStatus = null) {
  if (!form.planTitle || !form.studentId || !form.academicYear || !form.startDate || !form.endDate) {
    return "Plan title, student, academic year, start date, and end date are required.";
  }

  if (!/^\d{4}\/\d{4}$/.test(form.academicYear)) {
    return "Academic year must follow the format 2025/2026.";
  }

  const [startYear, endYear] = form.academicYear.split("/").map(Number);
  if (endYear !== startYear + 1) {
    return "Academic year must be consecutive, for example 2025/2026.";
  }

  if (new Date(form.startDate) > new Date(form.endDate)) {
    return "Start date must be before end date.";
  }

  const validPriorityAreas = form.priorityAreas.filter((item) => item.description.trim());
  if (validPriorityAreas.length === 0) {
    return "Add at least one priority area.";
  }

  const validGoals = form.goals.filter(
    (goal) =>
      goal.goalTitle.trim() &&
      goal.goalCategory &&
      goal.measurementUnit &&
      goal.measurementMethod &&
      goal.reviewDate
  );

  if (validGoals.length === 0) {
    return "Add at least one complete goal.";
  }

  for (const goal of validGoals) {
    if (parseNumber(goal.targetValue) <= parseNumber(goal.baselineValue)) {
      return `Target value must be greater than baseline for "${goal.goalTitle || "each goal"}".`;
    }
  }

  if (form.planStatus === "ACTIVE" && new Date(form.startDate) > new Date()) {
    return "An ACTIVE plan cannot start in the future.";
  }

  if (currentPlanStatus === "ACTIVE" && form.planStatus === "DRAFT") {
    return "An ACTIVE plan cannot be moved back to DRAFT.";
  }

  if (currentPlanStatus === "CLOSED") {
    return "A CLOSED plan cannot be updated.";
  }

  return "";
}
