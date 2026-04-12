import { parseTags } from "../../lib/utils.js";

export const priorityAreaCategories = ["Academic", "Behavioral", "Social", "Emotional", "Motor Skills"];
export const goalCategories = ["Reading", "Math", "Behavior", "Communication", "Other"];
export const measurementUnits = ["Words per minute", "Minutes", "Percentage", "Score"];
export const measurementMethods = ["Observation", "Weekly assessment", "Quiz results"];

export function getTodayDateInput() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const timezoneOffsetMs = today.getTimezoneOffset() * 60 * 1000;
  return new Date(today.getTime() - timezoneOffsetMs).toISOString().slice(0, 10);
}

function parseDateOnly(value) {
  if (!value) return null;
  // Normalise to YYYY-MM-DD before appending the time component so that full
  // ISO timestamps from the API (e.g. "2026-04-03T00:00:00.000Z") don't
  // produce an invalid date string when concatenated with "T00:00:00".
  const dateStr = String(value).slice(0, 10);
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

export const createPriorityArea = () => ({
  category: "Academic",
  description: "",
});

export const createActivityAssignment = () => ({
  assignmentId: "",
  activityId: "",
  dueDate: "",
  activityMode: "HOMEWORK",
});

export const createGoal = () => ({
  goalId: "",
  goalTitle: "",
  goalDescription: "",
  goalCategory: "Reading",
  baselineValue: 0,
  targetValue: 1,
  measurementUnit: "Score",
  measurementMethod: "Observation",
  reviewDate: "",
  linkedActivities: [],
});

export const createInitialForm = () => ({
  planTitle: "",
  studentId: "",
  academicYear: "",
  startDate: getTodayDateInput(),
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

export function formFromPlan(plan, linkedActivitiesByGoal = {}) {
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
            goalId: goal._id || "",
            goalTitle: goal.goalTitle || "",
            goalDescription: goal.goalDescription || "",
            goalCategory: goal.goalCategory || "Reading",
            baselineValue: goal.baselineValue ?? 0,
            targetValue: goal.targetValue ?? 1,
            measurementUnit: goal.measurementUnit || "Score",
            measurementMethod: goal.measurementMethod || "Observation",
            reviewDate: formatDateInput(goal.reviewDate),
            linkedActivities: linkedActivitiesByGoal[goal._id] || [],
          }))
        : [createGoal()],
  };
}

export function isCompleteGoal(goal) {
  return Boolean(
    goal.goalTitle.trim() &&
      goal.goalCategory &&
      goal.measurementUnit &&
      goal.measurementMethod &&
      goal.reviewDate
  );
}

export function getValidGoalEntries(form) {
  return form.goals
    .map((goal, index) => ({ goal, index }))
    .filter(({ goal }) => isCompleteGoal(goal));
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
        ...(goal.goalId ? { _id: goal.goalId } : {}),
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

export function validatePlanForm(form, currentPlanStatus = null, originalStartDate = "") {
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

  const today = parseDateOnly(getTodayDateInput());
  const startDate = parseDateOnly(form.startDate);
  const endDate = parseDateOnly(form.endDate);
  const initialStartDate = parseDateOnly(originalStartDate);

  if (!startDate || !endDate) {
    return "Please enter valid plan dates.";
  }

  const isStartDateChanged = !initialStartDate || startDate.getTime() !== initialStartDate.getTime();
  if (isStartDateChanged && currentPlanStatus === "ACTIVE") {
    return "Start date cannot be changed after the plan is activated.";
  }
  if (isStartDateChanged && startDate < today) {
    return "Start date cannot be in the past.";
  }

  if (startDate > endDate) {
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

    const reviewDate = parseDateOnly(goal.reviewDate);
    if (!reviewDate) {
      return `Review date is invalid for "${goal.goalTitle || "a goal"}".`;
    }

    if (reviewDate < startDate || reviewDate > endDate) {
      return `Review date for "${goal.goalTitle || "a goal"}" must be between the plan start date and end date.`;
    }
  }

  if (form.planStatus === "ACTIVE" && startDate > today) {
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

export function validateGoalActivityAssignments(form) {
  const startDate = parseDateOnly(form.startDate);
  const endDate = parseDateOnly(form.endDate);

  for (const { goal, index } of getValidGoalEntries(form)) {
    const seenActivityIds = new Set();

    for (const assignment of goal.linkedActivities || []) {
      const activityId = assignment.activityId?.trim() || "";
      const dueDate = assignment.dueDate || "";
      const hasAnyValue = Boolean(activityId || dueDate);

      if (!hasAnyValue) continue;

      if (!activityId || !dueDate) {
        return `Complete both activity and due date for Goal ${index + 1} assignments.`;
      }

      if (seenActivityIds.has(activityId)) {
        return `The same activity cannot be linked twice to Goal ${index + 1}.`;
      }
      seenActivityIds.add(activityId);

      const due = parseDateOnly(dueDate);
      if (!due) {
        return `Activity due date for Goal ${index + 1} is invalid.`;
      }

      if (startDate && !Number.isNaN(startDate.getTime()) && due < startDate) {
        return `Activity due date for Goal ${index + 1} cannot be before the plan start date.`;
      }

      if (endDate && !Number.isNaN(endDate.getTime()) && due > endDate) {
        return `Activity due date for Goal ${index + 1} cannot be after the plan end date.`;
      }
    }
  }

  return "";
}

export function buildGoalActivityAssignments(form, createdPlan) {
  const createdGoals = createdPlan?.goals || [];

  return getValidGoalEntries(form).flatMap(({ goal }, createdGoalIndex) => {
    const createdGoalId = goal.goalId || createdGoals[createdGoalIndex]?._id;
    if (!createdGoalId) return [];

    return (goal.linkedActivities || [])
      .filter((assignment) => assignment.activityId && assignment.dueDate)
      .map((assignment) => ({
        assignmentId: assignment.assignmentId || "",
        iepId: createdPlan._id,
        studentId: createdPlan.studentId || form.studentId,
        goalId: createdGoalId,
        activityId: assignment.activityId,
        dueDate: assignment.dueDate,
        activityMode: assignment.activityMode || "HOMEWORK",
      }));
  });
}
