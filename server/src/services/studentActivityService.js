import { applyIEPProgress } from "./iepProgressService.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";
import {
  findUploadRequirementByLabel,
  mimeToUploadType,
  normalizeExistingSubmissions,
  upsertSubmissionByLabel,
} from "../utils/studentActivityHelpers.js";

export const calculateQuizScore = (questions = [], answers = []) => {
  let score = 0;

  questions.forEach((q, idx) => {
    const corrects = Array.isArray(q.correctIndexes) ? q.correctIndexes : [];
    if (corrects.includes(answers[idx])) score += 1;
  });

  return score;
};

export const submitQuizAttemptForStudentActivity = async ({ item, activity, answers }) => {
  const questions = activity.quiz?.questions || [];
  const score = calculateQuizScore(questions, answers);

  item.quizAttempt = { answers, score, attemptedAt: new Date() };
  item.status = "COMPLETED";
  await item.save();

  if (!item.progressApplied) {
    const result = await applyIEPProgress({
      iepId: item.iepId,
      goalId: item.goalId,
      delta: score,
      source: "QUIZ_SCORE",
      activityId: item.activityId?._id || item.activityId,
      studentActivityId: item._id,
      note: `Quiz score = ${score}`,
    });

    if (result.ok) {
      item.progressApplied = true;
      await item.save();
    }
  }

  return { item, score };
};

export const markStudentActivityTickDone = async ({ item }) => {
  if (item.activityMode === "HOMEWORK") {
    item.homeSupportTicked = true;
  }

  item.status = "COMPLETED";
  await item.save();

  if (!item.progressApplied) {
    const progressNote =
      item.activityMode === "SCHOOL" ? "Teacher marked school activity done" : "Parent ticked done";
    const result = await applyIEPProgress({
      iepId: item.iepId,
      goalId: item.goalId,
      delta: 5,
      source: "TICK_DONE",
      activityId: item.activityId?._id || item.activityId,
      studentActivityId: item._id,
      note: progressNote,
    });

    if (result.ok) {
      item.progressApplied = true;
      await item.save();
    }
  }

  return item;
};

export const submitStudentActivityWork = async ({
  item,
  activity,
  files,
  labels,
  notes,
  safeDestroyCloudinary,
}) => {
  normalizeExistingSubmissions(item);

  const existingByLabel = new Map((item.submissions || []).map((s) => [String(s.requirementLabel || "").trim(), s]));
  const folder = "special-education/submissions";

  const uploadedSubs = await Promise.all(
    files.map(async (f, idx) => {
      const requirementLabel = String(labels[idx] || "").trim();

      const reqObj = findUploadRequirementByLabel(activity, requirementLabel);
      if (!reqObj) {
        const e = new Error(`Invalid requirementLabel: "${requirementLabel}"`);
        e.statusCode = 400;
        throw e;
      }

      const uploadType = mimeToUploadType(f.mimetype || "");
      const allowed = Array.isArray(reqObj.uploadTypes) ? reqObj.uploadTypes : [];
      if (allowed.length > 0 && !allowed.includes(uploadType)) {
        const e = new Error(`File type not allowed for "${requirementLabel}". Allowed: ${allowed.join(", ")}.`);
        e.statusCode = 400;
        throw e;
      }

      const result = await uploadBufferToCloudinary(f.buffer, folder, "auto");

      return {
        fileUrl: result.secure_url,
        filePublicId: result.public_id,
        fileType: f.mimetype || "",
        requirementLabel,
        note: String(notes[idx] || ""),
        submittedAt: new Date(),
      };
    })
  );

  uploadedSubs.forEach((sub) => upsertSubmissionByLabel(item, sub));

  item.submission = uploadedSubs[uploadedSubs.length - 1];
  item.status = "SUBMITTED";
  await item.save();

  await Promise.all(
    uploadedSubs.map(async (sub) => {
      const old = existingByLabel.get(String(sub.requirementLabel || "").trim());
      if (old && old.filePublicId && old.filePublicId !== sub.filePublicId) {
        await safeDestroyCloudinary(old.filePublicId, old.fileType);
      }
    })
  );

  return item;
};

export const markStudentActivityCompleteByTeacher = async ({ item }) => {
  item.status = "COMPLETED";
  await item.save();

  if (!item.progressApplied) {
    const result = await applyIEPProgress({
      iepId: item.iepId,
      goalId: item.goalId,
      delta: 5,
      source: "TEACHER_COMPLETE",
      activityId: item.activityId?._id || item.activityId,
      studentActivityId: item._id,
      note: "Teacher marked complete",
    });

    if (result.ok) {
      item.progressApplied = true;
      await item.save();
    }
  }

  return item;
};
