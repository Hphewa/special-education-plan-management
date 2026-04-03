import api from "../../lib/api.js";

export const ACTIVITY_MODES = ["HOMEWORK", "SCHOOL"];
export const ACTIVITY_STATUSES = ["ASSIGNED", "IN_PROGRESS", "SUBMITTED", "COMPLETED", "OVERDUE"];

export function titleize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function getStatusTone(status) {
  if (status === "COMPLETED") return "green";
  if (status === "SUBMITTED") return "blue";
  if (status === "OVERDUE") return "rose";
  if (status === "ASSIGNED") return "orange";
  return "slate";
}

export function hasUploadRequirements(activity) {
  return activity?.requirements?.some((requirement) => requirement.needsUpload) || false;
}

export function getUploadRequirements(activity) {
  return activity?.requirements?.filter((requirement) => requirement.needsUpload) || [];
}

export function getAssignmentSummary(item) {
  const activity = item.activityId || {};
  return {
    isQuiz: activity.type === "QUIZ",
    hasUploads: hasUploadRequirements(activity),
    mode: item.activityMode,
    status: item.status,
  };
}

export function canTickDone({ item, role }) {
  const summary = getAssignmentSummary(item);
  if (summary.isQuiz || summary.hasUploads || summary.status === "COMPLETED") return false;
  if (summary.mode === "HOMEWORK") return role === "PARENT";
  if (summary.mode === "SCHOOL") return role === "TEACHER";
  return false;
}

export function canSubmitQuiz({ item, role }) {
  const summary = getAssignmentSummary(item);
  if (!summary.isQuiz || summary.status === "COMPLETED") return false;
  if (summary.mode === "HOMEWORK") return role === "PARENT";
  if (summary.mode === "SCHOOL") return role === "TEACHER";
  return false;
}

export function canSubmitWork({ item, role }) {
  const summary = getAssignmentSummary(item);
  if (summary.isQuiz || !summary.hasUploads || summary.status === "COMPLETED") return false;
  if (summary.mode === "HOMEWORK") return role === "PARENT";
  if (summary.mode === "SCHOOL") return role === "TEACHER";
  return false;
}

export function canTeacherReview(item, role) {
  return role === "TEACHER" && item.status !== "COMPLETED";
}

export function createAssignForm() {
  return {
    iepId: "",
    studentId: "",
    activityId: "",
    goalId: "",
    dueDate: "",
    activityMode: "HOMEWORK",
  };
}

function normalizeDateOnly(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function validateAssignmentForm(form, iepPlan = null) {
  if (!form.iepId || !form.studentId || !form.activityId || !form.goalId || !form.dueDate) {
    return "IEP plan, student, activity, goal, and due date are required.";
  }

  const dueDate = normalizeDateOnly(form.dueDate);
  if (!dueDate) {
    return "Due date is invalid.";
  }

  if (iepPlan?.startDate && iepPlan?.endDate) {
    const startDate = normalizeDateOnly(iepPlan.startDate);
    const endDate = normalizeDateOnly(iepPlan.endDate);

    if (!startDate || !endDate) {
      return "Selected IEP plan has invalid start or end date.";
    }

    if (dueDate < startDate || dueDate > endDate) {
      return `Due date must be between ${formatDateInput(startDate)} and ${formatDateInput(endDate)}.`;
    }
  }

  return "";
}

export async function fetchTeacherAssignments(teacherId, params = {}) {
  const response = await api.get(`/student-activities/teacher/${teacherId}`, { params });
  return response.data.data;
}

export async function fetchParentAssignments(parentId, params = {}) {
  const response = await api.get(`/student-activities/parent/${parentId}`, { params });
  return response.data.data;
}

export async function fetchAdminAssignments(params = {}) {
  const response = await api.get("/student-activities/admin/all", { params });
  return response.data.data;
}

export async function fetchStudentActivity(id, params = {}) {
  const response = await api.get(`/student-activities/${id}`, { params });
  return response.data.data;
}

export async function assignActivity(data) {
  const response = await api.post("/student-activities/assign-to-iep", data);
  return response.data.data;
}

export async function updateAssignment(id, data) {
  const response = await api.patch(`/student-activities/${id}/assignment`, data);
  return response.data.data;
}

export async function unassignActivity(id) {
  const response = await api.patch(`/student-activities/${id}/unassign`);
  return response.data.data;
}

export async function deleteAssignmentPermanent(id) {
  const response = await api.delete(`/student-activities/${id}/permanent`);
  return response.data.data;
}

export async function tickDone(id) {
  const response = await api.patch(`/student-activities/${id}/tick-done`);
  return response.data.data;
}

export async function submitQuizAttempt(id, answers) {
  const response = await api.post(`/student-activities/${id}/quiz-attempt`, { answers });
  return response.data.data;
}

export async function submitWork(id, { files, requirementLabel, note, requirementLabels, notes }) {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("file", file);
  });

  if (files.length === 1) {
    if (requirementLabel) formData.append("requirementLabel", requirementLabel);
    if (note) formData.append("note", note);
  } else {
    formData.append("requirementLabels", JSON.stringify(requirementLabels));
    formData.append("notes", JSON.stringify(notes));
  }

  const response = await api.post(`/student-activities/${id}/submit`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}

export async function updateSubmissionNote(id, data) {
  const response = await api.patch(`/student-activities/${id}/submissions/note`, data);
  return response.data.data;
}

export async function deleteSubmission(id, requirementLabel) {
  const response = await api.delete(`/student-activities/${id}/submissions`, {
    params: { requirementLabel },
  });
  return response.data.data;
}

export async function deleteAllSubmissions(id) {
  const response = await api.delete(`/student-activities/${id}/submissions/all`);
  return response.data.data;
}

export async function saveFeedback(id, comment) {
  const response = await api.patch(`/student-activities/${id}/feedback`, { comment });
  return response.data.data;
}

export async function markComplete(id) {
  const response = await api.patch(`/student-activities/${id}/mark-complete`);
  return response.data.data;
}
