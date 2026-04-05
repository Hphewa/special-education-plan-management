import mongoose from "mongoose";

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const ensureParentOwnsStudent = (studentDoc, parentUserId) => {
  const parentIdFromStudent = studentDoc.parentId || studentDoc.parentInfo?.parentUser || null;
  if (!parentIdFromStudent) return false;
  return String(parentIdFromStudent) === String(parentUserId);
};

export const getUploadRequirements = (activityDoc) => {
  const reqs = activityDoc?.requirements || [];
  return Array.isArray(reqs) ? reqs.filter((r) => r?.needsUpload === true) : [];
};

export const hasUploadRequirement = (activityDoc) => getUploadRequirements(activityDoc).length > 0;

export const findUploadRequirementByLabel = (activityDoc, label) => {
  const uploads = getUploadRequirements(activityDoc);
  return uploads.find((r) => String(r.label).trim() === String(label).trim()) || null;
};

export const mimeToUploadType = (mimetype = "") => {
  const m = String(mimetype).toLowerCase();
  if (m.startsWith("image/")) return "IMAGE";
  if (m.startsWith("audio/")) return "AUDIO";
  if (m.startsWith("video/")) return "VIDEO";
  if (m === "application/pdf") return "DOC";
  if (m.includes("msword") || m.includes("officedocument")) return "DOC";
  return "DOC";
};

export const normalizeExistingSubmissions = (item) => {
  const hasLegacy = item.submission?.fileUrl;
  const hasNew = Array.isArray(item.submissions) && item.submissions.length > 0;

  if (!hasNew && hasLegacy) {
    item.submissions = [
      {
        fileUrl: item.submission.fileUrl,
        filePublicId: item.submission.filePublicId,
        fileType: item.submission.fileType,
        requirementLabel: item.submission.requirementLabel || "",
        note: item.submission.note || "",
        submittedAt: item.submission.submittedAt || null,
      },
    ];
  }
};

export const upsertSubmissionByLabel = (item, submissionObj) => {
  if (!Array.isArray(item.submissions)) item.submissions = [];

  const labelKey = String(submissionObj.requirementLabel || "").trim();
  const idx = item.submissions.findIndex((s) => String(s.requirementLabel || "").trim() === labelKey);

  if (idx >= 0) {
    item.submissions[idx] = submissionObj;
  } else {
    item.submissions.push(submissionObj);
  }
};

export const hasSubmissionForLabel = (item, label) => {
  normalizeExistingSubmissions(item);
  const labelKey = String(label).trim();
  return (item.submissions || []).some((s) => String(s.requirementLabel || "").trim() === labelKey && s.fileUrl);
};

export const requiredUploadLabels = (activityDoc) => {
  const uploads = getUploadRequirements(activityDoc);
  return uploads.filter((r) => r.mustDo !== false).map((r) => String(r.label).trim());
};

export const ensureTeacherOwnsAssignment = (item, teacherId) => {
  return String(item.assignedByTeacherId) === String(teacherId);
};

export const normalizeDateOnly = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

export const validateDueDateWithinIEP = (dueDate, iep) => {
  const normalizedDueDate = normalizeDateOnly(dueDate);
  const normalizedStartDate = normalizeDateOnly(iep?.startDate);
  const normalizedEndDate = normalizeDateOnly(iep?.endDate);

  if (!normalizedDueDate) return "Invalid dueDate";
  if (!normalizedStartDate || !normalizedEndDate) return "IEP plan has invalid startDate or endDate";
  if (normalizedDueDate < normalizedStartDate || normalizedDueDate > normalizedEndDate) {
    return `dueDate must be between ${normalizedStartDate.toISOString().slice(0, 10)} and ${normalizedEndDate.toISOString().slice(0, 10)}`;
  }

  return "";
};
