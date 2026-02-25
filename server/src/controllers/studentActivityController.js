// src/controllers/studentActivityController.js
import mongoose from "mongoose";
import StudentActivity from "../models/studentActivityModel.js";
import Activity from "../models/activityModel.js";
import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";

import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";
import { applyActivityProgressToGoal } from "../utils/goalProgressUpdater.js";
import { translateActivityForParent } from "../utils/activityTranslation.js";
import { mapActivityEnum } from "../utils/activityDictionaries.js";

/** --------------------------------
 * Helpers
 * -------------------------------- */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const ensureParentOwnsStudent = (studentDoc, parentUserId) => {
  const parentIdFromStudent = studentDoc.parentId || studentDoc.parentInfo?.parentUser || null;
  if (!parentIdFromStudent) return false;
  return String(parentIdFromStudent) === String(parentUserId);
};

const ensureParentOwnsActivity = async (activityItem, parentUserId) => {
  const student = await Student.findById(activityItem.studentId).select("parentId parentInfo");
  if (!student) return { ok: false, code: 404, message: "Student not found" };

  if (!ensureParentOwnsStudent(student, parentUserId)) {
    return { ok: false, code: 403, message: "Access denied (not your child)" };
  }

  return { ok: true };
};

const getUploadRequirements = (activityDoc) => {
  const reqs = activityDoc?.requirements || [];
  return Array.isArray(reqs) ? reqs.filter((r) => r?.needsUpload === true) : [];
};

const hasUploadRequirement = (activityDoc) => getUploadRequirements(activityDoc).length > 0;

const findUploadRequirementByLabel = (activityDoc, label) => {
  const uploads = getUploadRequirements(activityDoc);
  return uploads.find((r) => String(r.label).trim() === String(label).trim()) || null;
};

const mimeToUploadType = (mimetype = "") => {
  const m = String(mimetype).toLowerCase();
  if (m.startsWith("image/")) return "IMAGE";
  if (m.startsWith("audio/")) return "AUDIO";
  if (m.startsWith("video/")) return "VIDEO";
  // docs
  if (m === "application/pdf") return "DOC";
  if (m.includes("msword") || m.includes("officedocument")) return "DOC";
  return "DOC";
};

const isStatusIn = (status, allowed) => allowed.includes(status);

const normalizeExistingSubmissions = (item) => {
  // If old legacy single submission exists but submissions[] is empty, bring it in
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

const upsertSubmissionByLabel = (item, submissionObj) => {
  if (!Array.isArray(item.submissions)) item.submissions = [];

  const labelKey = String(submissionObj.requirementLabel || "").trim();
  const idx = item.submissions.findIndex((s) => String(s.requirementLabel || "").trim() === labelKey);

  if (idx >= 0) {
    // replace existing submission for that label (latest version)
    item.submissions[idx] = submissionObj;
  } else {
    item.submissions.push(submissionObj);
  }
};

const hasSubmissionForLabel = (item, label) => {
  normalizeExistingSubmissions(item);
  const labelKey = String(label).trim();
  return (item.submissions || []).some((s) => String(s.requirementLabel || "").trim() === labelKey && s.fileUrl);
};

const requiredUploadLabels = (activityDoc) => {
  // If mustDo false -> optional. We enforce only mustDo === true (default true)
  const uploads = getUploadRequirements(activityDoc);
  return uploads.filter((r) => r.mustDo !== false).map((r) => String(r.label).trim());
};

/** --------------------------------
 * Controllers
 * -------------------------------- */

// POST /api/student-activities/assign-to-iep
export const assignToIEP = async (req, res, next) => {
  try {
    const { iepId, studentId, activityId, dueDate, goalId, activityMode } = req.body;

    if (!iepId || !studentId || !activityId || !dueDate || !goalId) {
      return res.status(400).json({
        message: "iepId, studentId, activityId, dueDate, goalId are required",
      });
    }

    if (!isValidObjectId(goalId)) {
      return res.status(400).json({ message: "Invalid goalId" });
    }

    if (activityMode && !["SCHOOL", "HOMEWORK"].includes(activityMode)) {
      return res.status(400).json({ message: "activityMode must be SCHOOL or HOMEWORK" });
    }

    const iep = await IEPPlan.findById(iepId).select("studentId createdByTeacherId isActive goals");
    if (!iep || !iep.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (String(iep.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied: not your IEP plan" });
    }

    if (String(iep.studentId) !== String(studentId)) {
      return res.status(400).json({ message: "studentId does not match this IEP plan" });
    }

    const goalExists = iep.goals.some((g) => String(g._id) === String(goalId));
    if (!goalExists) {
      return res.status(400).json({ message: "goalId does not belong to this IEP plan" });
    }

    // ✅ fetch activity with requirements + type
    const activity = await Activity.findById(activityId).select("isActive requirements type");
    if (!activity || !activity.isActive) {
      return res.status(404).json({ message: "Activity not found" });
    }

    const mode = activityMode || "HOMEWORK";

    // ✅ HARD RULES to prevent dead-ends
    if (mode === "SCHOOL" && hasUploadRequirement(activity)) {
      return res.status(400).json({
        message: "Invalid assignment: SCHOOL activities cannot require uploads. Use HOMEWORK.",
      });
    }

    // Your system only supports parent quiz-attempt. So prevent SCHOOL quiz.
    if (mode === "SCHOOL" && activity.type === "QUIZ") {
      return res.status(400).json({
        message: "Invalid assignment: QUIZ cannot be SCHOOL mode. Use HOMEWORK.",
      });
    }

    // Quiz shouldn't have upload requirements
    if (activity.type === "QUIZ" && hasUploadRequirement(activity)) {
      return res.status(400).json({
        message: "Invalid activity setup: QUIZ should not have upload requirements.",
      });
    }

    const exists = await StudentActivity.findOne({ iepId, goalId, activityId });
    if (exists) {
      return res.status(409).json({ message: "This activity is already assigned to this goal" });
    }

    const record = await StudentActivity.create({
      iepId,
      studentId,
      activityId,
      goalId,
      dueDate,
      activityMode: mode,
      assignedByTeacherId: req.user._id,
      status: "ASSIGNED",
    });

    return successResponse(res, 201, "Assigned to IEP", record);
  } catch (err) {
    next(err);
  }
};

// GET /api/student-activities/by-iep/:iepId
export const getByIEP = async (req, res, next) => {
  try {
    const { iepId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(iepId)) {
      return res.status(400).json({ message: "Invalid iepId" });
    }

    const iep = await IEPPlan.findById(iepId).select("studentId createdByTeacherId isActive");
    if (!iep || !iep.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (req.user.role === "TEACHER") {
      if (String(iep.createdByTeacherId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    if (req.user.role === "PARENT") {
      const student = await Student.findById(iep.studentId).select("parentId parentInfo");
      if (!student) return res.status(404).json({ message: "Student not found" });

      const parentIdFromStudent = student.parentId || student.parentInfo?.parentUser || null;
      if (!parentIdFromStudent || String(parentIdFromStudent) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your child)" });
      }
    }

    if (!["TEACHER", "PARENT", "ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const items = await StudentActivity.find({ iepId })
      .populate("activityId")
      .sort({ createdAt: -1 });

    // normalize legacy submissions -> submissions[]
    items.forEach((it) => normalizeExistingSubmissions(it));

    const lang = (req.lang || "en").toLowerCase();

    if (req.user.role === "PARENT" && lang !== "en") {
      const translated = await Promise.all(
        items.map(async (it) => {
          const obj = it.toObject();

          obj.status = mapActivityEnum(lang, "status", obj.status);
          obj.activityMode = mapActivityEnum(lang, "activityMode", obj.activityMode);

          obj.activityId = await translateActivityForParent(obj.activityId, lang);
          return obj;
        })
      );

      return successResponse(res, 200, "IEP activities fetched", translated);
    }

    return successResponse(res, 200, "IEP activities fetched", items);
  } catch (err) {
    next(err);
  }
};

// GET /api/student-activities/teacher/:teacherId
export const getTeacherAssigned = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { status, studentId } = req.query;

    if (String(req.user._id) !== String(teacherId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const filter = { assignedByTeacherId: teacherId };
    if (status) filter.status = status;

    if (studentId) {
      if (!isValidObjectId(studentId)) return res.status(400).json({ message: "Invalid studentId" });
      filter.studentId = studentId;
    }

    const items = await StudentActivity.find(filter).populate("activityId").sort({ createdAt: -1 });
    items.forEach((it) => normalizeExistingSubmissions(it));

    return successResponse(res, 200, "Teacher assignments fetched", items);
  } catch (err) {
    next(err);
  }
};

// GET /api/student-activities/parent/:parentId
export const getParentAssignments = async (req, res, next) => {
  try {
    const { parentId } = req.params;
    const { status, iepId, page = 1, limit = 20 } = req.query;

    if (String(req.user._id) !== String(parentId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // ✅ FIX: support both parentId field and parentInfo.parentUser
    const students = await Student.find({
      $or: [{ parentId }, { "parentInfo.parentUser": parentId }],
    }).select("_id");

    const studentIds = students.map((s) => s._id);

    if (studentIds.length === 0) {
      return successResponse(res, 200, "No students found for this parent", {
        items: [],
        total: 0,
        page: Number(page),
        limit: Number(limit),
        pages: 0,
      });
    }

    const filter = { studentId: { $in: studentIds } };
    if (status) filter.status = status;

    if (iepId) {
      if (!isValidObjectId(iepId)) return res.status(400).json({ message: "Invalid iepId" });
      filter.iepId = iepId;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      StudentActivity.find(filter)
        .populate("activityId")
        .populate("studentId", "fullName studentCode")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      StudentActivity.countDocuments(filter),
    ]);

    items.forEach((it) => normalizeExistingSubmissions(it));

    return successResponse(res, 200, "Parent assignments fetched", {
      items,
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/student-activities/:id/tick-done
export const tickDone = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

    if (item.activityMode === "SCHOOL") {
      return res.status(403).json({ message: "This is a SCHOOL activity. Parent can only view." });
    }

    // ✅ status guard
    if (!isStatusIn(item.status, ["ASSIGNED", "IN_PROGRESS", "OVERDUE"])) {
      return res.status(400).json({ message: `Cannot tick done when status is ${item.status}` });
    }

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    // ✅ do not allow tickDone for QUIZ
    if (activity.type === "QUIZ") {
      return res.status(400).json({ message: "Quiz cannot be ticked done. Please submit quiz attempt." });
    }

    // ✅ if upload required, parent must upload
    if (hasUploadRequirement(activity)) {
      return res.status(400).json({
        message: "This activity requires uploads. Please upload submission instead of tick done.",
      });
    }

    item.homeSupportTicked = true;
    item.status = "COMPLETED";
    await item.save();

    if (!item.progressApplied) {
      const delta = 1;
      const result = await applyActivityProgressToGoal({ iepId: item.iepId, goalId: item.goalId, delta });
      if (result.ok) {
        item.progressApplied = true;
        await item.save();
      }
    }

    return successResponse(res, 200, "Marked done", item);
  } catch (err) {
    next(err);
  }
};

// POST /api/student-activities/:id/quiz-attempt
export const submitQuizAttempt = async (req, res, next) => {
  try {
    const { answers } = req.body;

    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

    if (item.activityMode === "SCHOOL") {
      return res.status(403).json({ message: "This is a SCHOOL activity. Parent can only view." });
    }

    if (item.status === "COMPLETED") {
      return res.status(400).json({ message: "This activity is already completed" });
    }

    const activity = item.activityId;
    if (!activity || activity.type !== "QUIZ") {
      return res.status(400).json({ message: "Not a quiz activity" });
    }

    const questions = activity.quiz?.questions || [];
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      return res.status(400).json({ message: "Answers length must match questions length" });
    }

    // validate answers range
    const badIndex = answers.find((a) => typeof a !== "number" || a < 0 || a > 3);
    if (badIndex !== undefined) {
      return res.status(400).json({ message: "Each answer must be a number between 0 and 3" });
    }

    // ✅ supports correctIndexes array (even if you currently use single correct)
    let score = 0;
    questions.forEach((q, idx) => {
      const corrects = Array.isArray(q.correctIndexes) ? q.correctIndexes : [];
      if (corrects.includes(answers[idx])) score += 1;
    });

    item.quizAttempt = { answers, score, attemptedAt: new Date() };
    item.status = "COMPLETED";
    await item.save();

    if (!item.progressApplied) {
      const delta = score;
      const result = await applyActivityProgressToGoal({ iepId: item.iepId, goalId: item.goalId, delta });
      if (result.ok) {
        item.progressApplied = true;
        await item.save();
      }
    }

    return successResponse(res, 200, "Quiz submitted", item);
  } catch (err) {
    next(err);
  }
};

// POST /api/student-activities/:id/submit
// REPLACE ONLY submitWork() in studentActivityController.js
export const submitWork = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

    if (item.activityMode === "SCHOOL") {
      return res.status(403).json({ message: "This is a SCHOOL activity. Parent can only view." });
    }

    if (item.status === "COMPLETED") {
      return res.status(400).json({ message: "This activity is already completed" });
    }

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    if (activity.type === "QUIZ") {
      return res.status(400).json({ message: "Quiz does not accept uploads. Please submit quiz attempt." });
    }

    const uploadReqs = getUploadRequirements(activity);
    if (uploadReqs.length === 0) {
      return res.status(400).json({ message: "This activity does not require upload. Please tick done." });
    }

    // ✅ With uploadMultiple: files are in req.files
    const files = req.files || [];
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ message: "At least one file is required" });
    }

    // ----------------------------
    // requirementLabels mapping
    // ----------------------------
    // For multiple files, you MUST send requirementLabels as JSON array
    // Example: ["Upload drawing photo","Upload voice explanation"]
    //
    // For 1 file, you can send requirementLabel as a string as before.
    let labels = [];
    let notes = [];

    const rawRequirementLabels = req.body.requirementLabels; // JSON string array
    const rawNotes = req.body.notes; // optional JSON string array

    if (files.length === 1) {
      // old behavior supported
      const singleLabel = (req.body.requirementLabel || "").trim();
      if (singleLabel) labels = [singleLabel];
      else if (uploadReqs.length === 1) labels = [String(uploadReqs[0].label).trim()];
      else {
        return res.status(400).json({
          message: "requirementLabel is required because this activity has multiple upload requirements",
        });
      }

      notes = [(req.body.note || "").trim()];
    } else {
      // multiple files: requirementLabels MUST be provided
      if (!rawRequirementLabels) {
        return res.status(400).json({
          message:
            "requirementLabels is required when uploading multiple files. Send JSON array matching file order.",
        });
      }

      try {
        labels = JSON.parse(rawRequirementLabels);
      } catch {
        return res.status(400).json({ message: "requirementLabels must be a valid JSON array" });
      }

      if (!Array.isArray(labels) || labels.length !== files.length) {
        return res.status(400).json({
          message: `requirementLabels length must match files length (${files.length})`,
        });
      }

      if (rawNotes) {
        try {
          notes = JSON.parse(rawNotes);
        } catch {
          return res.status(400).json({ message: "notes must be a valid JSON array" });
        }
        if (!Array.isArray(notes) || notes.length !== files.length) {
          return res.status(400).json({ message: `notes length must match files length (${files.length})` });
        }
      } else {
        notes = new Array(files.length).fill("");
      }
    }

    // Normalize legacy submissions into submissions[]
    normalizeExistingSubmissions(item);

    // Upload all files to Cloudinary (parallel)
    const folder = "special-education/submissions";

    const uploaded = await Promise.all(
      files.map(async (f, idx) => {
        const requirementLabel = String(labels[idx] || "").trim();
        if (!requirementLabel) throw new Error(`Missing requirement label for file index ${idx}`);

        const reqObj = findUploadRequirementByLabel(activity, requirementLabel);
        if (!reqObj) {
          const e = new Error(`Invalid requirementLabel: "${requirementLabel}"`);
          e.statusCode = 400;
          throw e;
        }

        const uploadType = mimeToUploadType(f.mimetype || "");
        const allowed = Array.isArray(reqObj.uploadTypes) ? reqObj.uploadTypes : [];
        if (allowed.length > 0 && !allowed.includes(uploadType)) {
          const e = new Error(
            `File type not allowed for "${requirementLabel}". Allowed: ${allowed.join(", ")}.`
          );
          e.statusCode = 400;
          throw e;
        }

        const result = await uploadBufferToCloudinary(f.buffer, folder, "auto");

        const submissionObj = {
          fileUrl: result.secure_url,
          filePublicId: result.public_id,
          fileType: f.mimetype || "",
          requirementLabel,
          note: String(notes[idx] || ""),
          submittedAt: new Date(),
        };

        return submissionObj;
      })
    );

    // Save all submissions (replace by label if same label repeats)
    uploaded.forEach((sub) => upsertSubmissionByLabel(item, sub));

    // Keep legacy single submission updated with last uploaded (optional)
    item.submission = uploaded[uploaded.length - 1];

    item.status = "SUBMITTED";
    await item.save();

    return successResponse(res, 200, "Submissions uploaded", item);
  } catch (err) {
    // if we used custom statusCode above
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
};

// PATCH /api/student-activities/:id/feedback
export const giveFeedback = async (req, res, next) => {
  try {
    const { comment } = req.body;

    const item = await StudentActivity.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    if (String(item.assignedByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied (not your assignment)" });
    }

    item.teacherFeedback = { comment: comment || "", markedAt: new Date() };
    await item.save();

    return successResponse(res, 200, "Feedback saved", item);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/student-activities/:id/mark-complete
export const markComplete = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    if (String(item.assignedByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied (not your assignment)" });
    }

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    // prevent teacher completing quiz (in your system parent submits quiz)
    if (activity.type === "QUIZ") {
      return res.status(400).json({ message: "Quiz completion happens via quiz-attempt (parent)." });
    }

    normalizeExistingSubmissions(item);

    // If upload-required: enforce SUBMITTED + all required uploads present
    if (hasUploadRequirement(activity)) {
      if (item.status !== "SUBMITTED") {
        return res.status(400).json({ message: "Cannot mark complete: activity must be in SUBMITTED status" });
      }

      const neededLabels = requiredUploadLabels(activity);
      const missing = neededLabels.filter((lbl) => !hasSubmissionForLabel(item, lbl));
      if (missing.length > 0) {
        return res.status(400).json({
          message: `Cannot mark complete: missing required uploads: ${missing.join(", ")}`,
        });
      }
    } else {
      // No upload required:
      if (item.activityMode === "HOMEWORK") {
        // teacher should not complete homework unless parent ticked done
        if (!item.homeSupportTicked) {
          return res.status(400).json({
            message: "Cannot mark complete: parent has not ticked done yet (homeSupportTicked=false)",
          });
        }
      }
      // SCHOOL mode: teacher can complete
    }

    item.status = "COMPLETED";
    await item.save();

    if (!item.progressApplied) {
      const delta = 1;
      const result = await applyActivityProgressToGoal({ iepId: item.iepId, goalId: item.goalId, delta });
      if (result.ok) {
        item.progressApplied = true;
        await item.save();
      }
    }

    return successResponse(res, 200, "Marked completed", item);
  } catch (err) {
    next(err);
  }
};