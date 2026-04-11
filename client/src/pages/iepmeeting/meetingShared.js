import api from "../../lib/api.js";

export const TYPE_OPTIONS = {
  ADMIN: [
    { value: "SCHOOL_PARENT_MEETING", label: "School parent meeting" },
    { value: "THERAPY_SESSION", label: "Therapy session" },
  ],
  TEACHER: [
    { value: "REVIEW", label: "Review" },
    { value: "ONLINE_TEACHING", label: "Online teaching" },
    { value: "THERAPY_SESSION", label: "Therapy session" },
    { value: "PARENT_CONSULTATION", label: "Parent consultation" },
  ],
};

export const PLATFORM_OPTIONS = [
  { value: "GOOGLE_MEET", label: "Google Meet" },
  { value: "ZOOM", label: "Zoom" },
  { value: "TEAMS", label: "Microsoft Teams" },
];

export const REMINDER_OPTIONS = [
  { value: "NONE", label: "No reminder" },
  { value: "BEFORE_24H", label: "24 hours before" },
  { value: "BEFORE_1H", label: "1 hour before" },
];

export const platformHints = {
  GOOGLE_MEET: "Paste a Google Meet link such as https://meet.google.com/abc-defg-hij",
  ZOOM: "Paste a Zoom link such as https://zoom.us/j/1234567890",
  TEAMS: "Paste a Microsoft Teams meeting link",
};

export const platformLaunchers = {
  GOOGLE_MEET: {
    label: "Open Google Meet",
    url: "https://meet.google.com/new",
    help: "Create the meeting in Google Meet, then paste the generated link here.",
  },
  ZOOM: {
    label: "Open Zoom",
    url: "https://app.zoom.us/wc/home",
    help: "Create the meeting in Zoom, then paste the generated link here.",
  },
  TEAMS: {
    label: "Open Teams",
    url: "https://teams.microsoft.com/",
    help: "Create the meeting in Microsoft Teams, then paste the generated link here.",
  },
};

const MAX_TITLE_LENGTH = 150;

function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

function hostMatches(host, allowedHosts) {
  const normalized = host.toLowerCase();
  return allowedHosts.some((allowed) => normalized === allowed || normalized.endsWith(`.${allowed}`));
}

function validateMeetingLinkForPlatform(platform, link) {
  if (!link) return "";
  if (!isValidHttpUrl(link)) return "Meeting link must be a valid URL.";

  const url = new URL(link);
  const host = url.hostname.toLowerCase();
  const path = url.pathname;

  if (platform === "GOOGLE_MEET") {
    if (host !== "meet.google.com" || !/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(path)) {
      return "Google Meet link must look like https://meet.google.com/abc-defg-hij";
    }
  }

  if (platform === "ZOOM") {
    if (!hostMatches(host, ["zoom.us", "zoom.com"]) || !/^\/j\/\d{9,12}$/.test(path)) {
      return "Zoom link must look like https://zoom.us/j/1234567890";
    }
  }

  if (platform === "TEAMS") {
    if (
      !hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"]) ||
      !(/^\/l\/meetup-join\/.+/.test(path) || path.length > 1)
    ) {
      return "Teams link must be a valid Microsoft Teams meeting link.";
    }
  }

  return "";
}

export function buildInitialMeetingForm(role) {
  return {
    title: "",
    meetingType: role === "ADMIN" ? "SCHOOL_PARENT_MEETING" : "REVIEW",
    students: [],
    startAt: "",
    endAt: "",
    platform: "GOOGLE_MEET",
    meetingLink: "",
    agendaNotes: "",
    objectives: "",
    reminderOption: "NONE",
    reviewLinks: [],
  };
}

export function toDateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function toIsoFromLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function getMeetingTypeOptions(role) {
  return TYPE_OPTIONS[role] || [];
}

export function getMeetingTypeFilterOptions(role) {
  return role === "ADMIN" ? TYPE_OPTIONS.ADMIN : [...TYPE_OPTIONS.ADMIN, ...TYPE_OPTIONS.TEACHER];
}

export function getMeetingTypeLabel(type) {
  return [...TYPE_OPTIONS.ADMIN, ...TYPE_OPTIONS.TEACHER].find((item) => item.value === type)?.label || type;
}

export function getPlatformLabel(platform) {
  return PLATFORM_OPTIONS.find((item) => item.value === platform)?.label || platform;
}

export function getReminderLabel(reminderOption) {
  return REMINDER_OPTIONS.find((item) => item.value === reminderOption)?.label || reminderOption;
}

export function openPlatformWorkspace(platform) {
  const launcher = platformLaunchers[platform];
  if (launcher) window.open(launcher.url, "_blank", "noopener,noreferrer");
}

export function getMeetingCreatorId(meeting) {
  return typeof meeting?.createdBy === "object" ? meeting.createdBy?._id : meeting?.createdBy;
}

export function getStudentNames(meeting) {
  if (!Array.isArray(meeting?.students) || meeting.students.length === 0) return "All students";
  return meeting.students
    .map((student) => (typeof student === "object" ? student.fullName : "Selected student"))
    .filter(Boolean)
    .join(", ");
}

export function getParentNames(meeting) {
  if (!Array.isArray(meeting?.parentUsers) || meeting.parentUsers.length === 0) return "No linked parents";
  return meeting.parentUsers
    .map((parent) => parent?.fullName || parent?.email || parent?.username)
    .filter(Boolean)
    .join(", ");
}

export function hasMeetingStarted(meeting) {
  if (!meeting?.startAt) return false;
  const start = new Date(meeting.startAt);
  if (Number.isNaN(start.getTime())) return false;
  return new Date() >= start;
}

export function hasMeetingCompleted(meeting) {
  if (!meeting?.endAt) return false;
  const end = new Date(meeting.endAt);
  if (Number.isNaN(end.getTime())) return false;
  return new Date() >= end;
}

export function canOpenMeetingLink(meeting) {
  if (!meeting?.meetingLink) return false;
  if (!hasMeetingStarted(meeting)) return false;
  if (hasMeetingCompleted(meeting)) return false;
  return true;
}

export function extractReviewPlanIds(reviewLinks, studentId) {
  const link = (reviewLinks || []).find((item) => String(item.studentId) === String(studentId));
  return Array.isArray(link?.iepPlanIds)
    ? link.iepPlanIds.map((plan) => (typeof plan === "object" ? String(plan._id) : String(plan)))
    : [];
}

export function meetingMatchesQuery(meeting, query) {
  if (!query) return true;
  const text = [meeting.title, meeting.meetingType, meeting.platform, meeting.listStatus, getStudentNames(meeting)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return text.includes(query);
}

export function buildMeetingPayload(form, role, lockedStudentIds = []) {
  const payload = {
    title: form.title.trim(),
    meetingType: form.meetingType,
    students: role === "ADMIN" ? ["ALL"] : lockedStudentIds.length ? lockedStudentIds : form.students,
    startAt: toIsoFromLocal(form.startAt),
    endAt: toIsoFromLocal(form.endAt),
    platform: form.platform,
    meetingLink: form.meetingLink.trim(),
    agendaNotes: form.agendaNotes.trim(),
    objectives: form.objectives.trim(),
    reminderOption: form.reminderOption,
  };

  if (form.meetingType === "REVIEW") {
    payload.reviewLinks = form.reviewLinks
      .filter((item) => item.studentId)
      .map((item) => ({ studentId: item.studentId, iepPlanIds: item.iepPlanIds }));
  }

  return payload;
}

export function createMeetingFormFromMeeting(meeting, role) {
  const lockedStudents = Array.isArray(meeting?.students)
    ? meeting.students.map((student) => String(student._id || student))
    : [];

  return {
    title: meeting?.title || "",
    meetingType: meeting?.meetingType || (role === "ADMIN" ? "SCHOOL_PARENT_MEETING" : "REVIEW"),
    students: lockedStudents,
    startAt: toDateTimeLocal(meeting?.startAt),
    endAt: toDateTimeLocal(meeting?.endAt),
    platform: meeting?.platform || "GOOGLE_MEET",
    meetingLink: meeting?.meetingLink || "",
    agendaNotes: meeting?.agendaNotes || "",
    objectives: meeting?.objectives || "",
    reminderOption: meeting?.reminderOption || "NONE",
    reviewLinks:
      meeting?.meetingType === "REVIEW"
        ? (meeting.reviewLinks || []).map((link) => ({
            studentId: String(link.studentId?._id || link.studentId),
            iepPlanIds: Array.isArray(link.iepPlanIds) ? link.iepPlanIds.map((plan) => String(plan._id || plan)) : [],
          }))
        : [],
  };
}

export function validateMeetingForm(form, role) {
  if (!form.title.trim()) return "Meeting title is required.";
  if (form.title.trim().length > MAX_TITLE_LENGTH) return `Meeting title too long (max ${MAX_TITLE_LENGTH}).`;
  if (!form.startAt || !form.endAt) return "Start and end date/time are required.";
  const start = new Date(form.startAt);
  const end = new Date(form.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "Enter valid start and end date/time.";
  if (end <= start) return "End date/time must be after the start date/time.";
  const meetingLinkError = validateMeetingLinkForPlatform(form.platform, form.meetingLink.trim());
  if (meetingLinkError) return meetingLinkError;
  if (role === "TEACHER" && form.students.length === 0) return "Select at least one assigned student.";
  if (role === "TEACHER") {
    const uniqueStudentIds = new Set(form.students.map(String));
    if (uniqueStudentIds.size !== form.students.length) return "Duplicate students are not allowed.";
  }
  if (role === "TEACHER" && form.meetingType === "REVIEW") {
    if (form.students.length !== 1) return "Review meetings must use exactly one assigned student.";
    if (!form.students[0]) return "Select a student for the review meeting.";
    if ((form.reviewLinks || []).length !== 1) return "Review meetings must include one linked student plan group.";
    const selectedPlans = form.reviewLinks[0]?.iepPlanIds || [];
    if (selectedPlans.length === 0) return "Select at least one IEP plan for the review meeting.";
    const uniquePlanIds = new Set(selectedPlans.map(String));
    if (uniquePlanIds.size !== selectedPlans.length) return "Duplicate IEP plans are not allowed.";
  }
  return "";
}

export async function fetchMeetings(isParent) {
  const response = isParent ? await api.get("/meetings/my/parent") : await api.get("/meetings");
  return isParent ? response.data.meetings || [] : response.data || [];
}

export async function fetchMeeting(id) {
  const response = await api.get(`/meetings/${id}`);
  return response.data;
}

export async function fetchMeetingStudents(isAdmin) {
  const response = await api.get(isAdmin ? "/students" : "/students/my/teacher");
  return response.data || [];
}

export async function fetchReviewOptions(studentId) {
  const response = await api.get(`/iep-plans/review-options?studentIds=${studentId}`);
  return response.data.items || {};
}

export async function createMeeting(payload) {
  const response = await api.post("/meetings", payload);
  return response.data;
}

export async function updateMeeting(id, payload) {
  const response = await api.put(`/meetings/${id}`, payload);
  return response.data;
}

export async function deleteMeeting(id) {
  const response = await api.delete(`/meetings/${id}`);
  return response.data;
}

export async function addMeetingRecording(id, payload) {
  const response = await api.put(`/meetings/${id}/recording`, payload);
  return response.data;
}

export async function deleteMeetingRecording(id) {
  const response = await api.delete(`/meetings/${id}/recording`);
  return response.data;
}
