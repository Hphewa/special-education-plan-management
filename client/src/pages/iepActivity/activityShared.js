import api from "../../lib/api.js";

export const ACTIVITY_TYPES = [
  "READING",
  "LISTENING",
  "DRAWING",
  "SPEAKING",
  "QUIZ",
  "PRACTICE",
  "OTHER",
];

export const RESOURCE_KINDS = ["YOUTUBE", "LINK", "FILE"];
export const UPLOAD_TYPES = ["IMAGE", "AUDIO", "VIDEO", "DOC"];

export function createRequirement() {
  return {
    label: "",
    mustDo: true,
    needsUpload: false,
    uploadTypes: [],
    uploadHint: "",
  };
}

export function createResource(kind = "YOUTUBE") {
  return {
    kind,
    url: "",
    thumbnail: "",
  };
}

export function createQuizQuestion() {
  return {
    q: "",
    options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
    correctIndexes: [],
  };
}

export function createActivityForm() {
  return {
    title: "",
    description: "",
    steps: "",
    type: "READING",
    requirements: [createRequirement()],
    resources: [],
    quiz: {
      questions: [createQuizQuestion(), createQuizQuestion(), createQuizQuestion()],
    },
  };
}

export function formatDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function titleize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getActivityTypeTone(type) {
  if (type === "QUIZ") return "blue";
  if (type === "PRACTICE") return "green";
  if (type === "OTHER") return "slate";
  return "orange";
}

export function summarizeResource(resource) {
  if (resource.kind === "FILE") {
    const parts = String(resource.fileType || "").split("/");
    return parts[parts.length - 1] || "file";
  }
  return resource.url;
}

export function formFromActivity(activity) {
  return {
    title: activity?.title || "",
    description: activity?.description || "",
    steps: activity?.steps || "",
    type: activity?.type || "READING",
    requirements:
      activity?.requirements?.length > 0
        ? activity.requirements.map((item) => ({
            label: item.label || "",
            mustDo: item.mustDo !== false,
            needsUpload: item.needsUpload === true,
            uploadTypes: Array.isArray(item.uploadTypes) ? item.uploadTypes : [],
            uploadHint: item.uploadHint || "",
          }))
        : [createRequirement()],
    resources:
      activity?.resources?.filter((item) => item.kind !== "FILE").map((item) => ({
        kind: item.kind,
        url: item.url || "",
        thumbnail: item.thumbnail || "",
      })) || [],
    quiz: {
      questions:
        activity?.quiz?.questions?.length > 0
          ? activity.quiz.questions.map((question) => ({
              q: question.q || "",
              options:
                question.options?.length === 4
                  ? question.options.map((option) => ({ text: option.text || "" }))
                  : [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
              correctIndexes: Array.isArray(question.correctIndexes)
                ? question.correctIndexes
                : [],
            }))
          : [createQuizQuestion(), createQuizQuestion(), createQuizQuestion()],
    },
  };
}

export function validateActivityForm(form) {
  if (!form.title.trim() || !form.description.trim() || !form.steps.trim()) {
    return "Please enter the title, description, and steps.";
  }

  const validRequirements = form.requirements.filter(
    (item) => item.label.trim() || item.uploadHint.trim() || item.uploadTypes.length > 0
  );
  const seenLabels = new Set();

  for (const requirement of validRequirements) {
    const key = requirement.label.trim().toLowerCase();
    if (!key) return "Please enter a name for each requirement.";
    if (seenLabels.has(key)) return `Each requirement name must be different. Duplicate: ${requirement.label}`;
    seenLabels.add(key);

    if (requirement.needsUpload && requirement.uploadTypes.length === 0) {
      return `Please select at least one file type for "${requirement.label}".`;
    }
  }

  for (const resource of form.resources) {
    if (!resource.url.trim()) return "Please enter a link for each resource.";
    if (resource.kind === "LINK" && resource.thumbnail && !isHttpUrl(resource.thumbnail)) {
      return "Please enter a valid image link for the thumbnail.";
    }
  }

  if (form.type === "QUIZ") {
    const questions = form.quiz.questions.filter(
      (question) => question.q.trim() || question.options.some((option) => option.text.trim())
    );

    if (questions.length < 3 || questions.length > 5) {
      return "Please add 3 to 5 complete quiz questions.";
    }

    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index];
      if (!question.q.trim()) return `Please enter the text for Question ${index + 1}.`;
      if (question.options.length !== 4 || question.options.some((option) => !option.text.trim())) {
        return `Please enter all 4 answer choices for Question ${index + 1}.`;
      }
      if (question.correctIndexes.length === 0) {
        return `Please select at least one correct answer for Question ${index + 1}.`;
      }
    }
  }

  return "";
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function buildActivityPayload(form) {
  const requirements = form.requirements
    .filter((item) => item.label.trim())
    .map((item) => ({
      label: item.label.trim(),
      mustDo: item.mustDo !== false,
      needsUpload: item.needsUpload === true,
      uploadTypes: item.needsUpload ? item.uploadTypes : [],
      uploadHint: item.needsUpload ? item.uploadHint.trim() : "",
    }));

  const resources = form.resources
    .filter((item) => item.url.trim())
    .map((item) => ({
      kind: item.kind,
      url: item.url.trim(),
      thumbnail: item.kind === "LINK" ? item.thumbnail.trim() : item.thumbnail?.trim?.() || "",
    }));

  const quizQuestions =
    form.type === "QUIZ"
      ? form.quiz.questions
          .filter((question) => question.q.trim())
          .map((question) => ({
            q: question.q.trim(),
            options: question.options.map((option) => ({ text: option.text.trim() })),
            correctIndexes: [...question.correctIndexes].sort((a, b) => a - b),
          }))
      : [];

  return {
    title: form.title.trim(),
    description: form.description.trim(),
    steps: form.steps.trim(),
    type: form.type,
    requirements,
    resources,
    quiz: {
      questions: quizQuestions,
    },
  };
}

export async function fetchActivities(params = {}) {
  const response = await api.get("/activities", { params });
  return response.data.data;
}

export async function fetchActivity(id) {
  const response = await api.get(`/activities/${id}`);
  return response.data.data;
}

export async function createActivity(data) {
  const response = await api.post("/activities", data);
  return response.data.data;
}

export async function updateActivity(id, data) {
  const response = await api.put(`/activities/${id}`, data);
  return response.data.data;
}

export async function deactivateActivity(id) {
  const response = await api.delete(`/activities/${id}`);
  return response.data.data;
}

export async function deleteActivityPermanent(id) {
  const response = await api.delete(`/activities/${id}/permanent`);
  return response.data.data;
}

export async function uploadActivityResourceFile(id, file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post(`/activities/${id}/resources/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}

export async function updateActivityResource(id, resourceId, data) {
  const response = await api.patch(`/activities/${id}/resources/${resourceId}`, data);
  return response.data.data;
}

export async function deleteActivityResource(id, resourceId) {
  const response = await api.delete(`/activities/${id}/resources/${resourceId}`);
  return response.data.data;
}

export async function replaceActivityResourceFile(id, resourceId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.put(`/activities/${id}/resources/${resourceId}/replace-file`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}
