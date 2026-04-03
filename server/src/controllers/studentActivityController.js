// src/controllers/studentActivityController.js
import mongoose from "mongoose";
import StudentActivity from "../models/studentActivityModel.js";
import Activity from "../models/activityModel.js";
import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";
import { getCloudinary } from "../config/cloudinary.js";
import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";
import { applyIEPProgress, revertIEPProgress } from "../services/iepProgressService.js";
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

const ensureIEPIsActiveForParent = async (iepId, user) => {
  const iep = await IEPPlan.findById(iepId).select("planStatus isActive");
  if (!iep || !iep.isActive) return { ok: false, code: 404, message: "IEP Plan not found" };

  // Parent must wait until ACTIVE
  if (user.role === "PARENT" && iep.planStatus !== "ACTIVE") {
    return { ok: false, code: 403, message: "You can start activities only after teacher activates the plan" };
  }

  return { ok: true, iep };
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

const ensureTeacherOwnsAssignment = (item, teacherId) => {
  return String(item.assignedByTeacherId) === String(teacherId);
};

const inferCloudinaryResourceType = (mimetype = "") => {
  const m = String(mimetype).toLowerCase();
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/") || m.startsWith("audio/")) return "video";
  return "raw"; // pdf, zip
};

const safeDestroyCloudinary = async (publicId, mimetype) => {
  if (!publicId) return;
  try {
    const cloudinary = getCloudinary();
    const resource_type = inferCloudinaryResourceType(mimetype);
    await cloudinary.uploader.destroy(publicId, { resource_type });
  } catch {
    // ignore
  }
};

const normalizeDateOnly = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const validateDueDateWithinIEP = (dueDate, iep) => {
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

const ensureCanModifySubmissions = async (item, user) => {
  if (item.status === "COMPLETED") {
    return { ok: false, code: 400, message: "Cannot modify submissions after teacher marked complete" };
  }

  // Teacher can modify submissions if they own the assignment (HOMEWORK or SCHOOL)
  if (user.role === "TEACHER") {
    if (!ensureTeacherOwnsAssignment(item, user._id)) {
      return { ok: false, code: 403, message: "Access denied (not your assigned activity)" };
    }
    return { ok: true };
  }

  // Parent can modify ONLY HOMEWORK submissions, only for their child, only if IEP ACTIVE
  if (user.role === "PARENT") {
    if (item.activityMode !== "HOMEWORK") {
      return { ok: false, code: 403, message: "Parent cannot modify SCHOOL submissions" };
    }

    const own = await ensureParentOwnsActivity(item, user._id);
    if (!own.ok) return own;

    const iepCheck = await ensureIEPIsActiveForParent(item.iepId, user);
    if (!iepCheck.ok) return { ok: false, code: iepCheck.code, message: iepCheck.message };

    return { ok: true };
  }

  return { ok: false, code: 403, message: "Access denied" };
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

    const mode = activityMode || "HOMEWORK";
    
      const iep = await IEPPlan.findById(iepId).select("studentId createdByTeacherId isActive goals startDate endDate");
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

      const dueDateError = validateDueDateWithinIEP(dueDate, iep);
      if (dueDateError) {
        return res.status(400).json({ message: dueDateError });
      }

    // ✅ fetch activity with requirements + type
    const activity = await Activity.findById(activityId).select("isActive requirements type");
    if (!activity || !activity.isActive) {
      return res.status(404).json({ message: "Activity not found" });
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

    const iep = await IEPPlan.findById(iepId).select(
      "studentId createdByTeacherId isActive planStatus"
    );

    if (!iep || !iep.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (req.user.role === "TEACHER") {
      if (String(iep.createdByTeacherId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    //  Parent: only own child + only when plan ACTIVE
    if (req.user.role === "PARENT") {
      const student = await Student.findById(iep.studentId).select("parentId parentInfo");
      if (!student) return res.status(404).json({ message: "Student not found" });

      const parentIdFromStudent = student.parentId || student.parentInfo?.parentUser || null;

      if (!parentIdFromStudent || String(parentIdFromStudent) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your child)" });
      }

      //  Parent can see activities only after activation
      if (iep.planStatus !== "ACTIVE") {
        return res.status(403).json({
          message: "Activities visible only after plan is activated",
        });
      }
    }

    const items = await StudentActivity.find({ iepId, isActive: { $ne: false } })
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

    const filter = { assignedByTeacherId: teacherId, isActive: { $ne: false } };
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

    const filter = { studentId: { $in: studentIds }, isActive: { $ne: false } };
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

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    // ✅ Mode-based actor control
    if (item.activityMode === "HOMEWORK") {
      // Parent only
      const own = await ensureParentOwnsActivity(item, req.user._id);
      if (!own.ok) return res.status(own.code).json({ message: own.message });

      // parent must have ACTIVE plan (your rule)
      const iepCheck = await ensureIEPIsActiveForParent(item.iepId, req.user);
      if (!iepCheck.ok) return res.status(iepCheck.code).json({ message: iepCheck.message });

      if (!isStatusIn(item.status, ["ASSIGNED", "IN_PROGRESS", "OVERDUE"])) {
        return res.status(400).json({ message: `Cannot tick done when status is ${item.status}` });
      }

      if (activity.type === "QUIZ") {
        return res.status(400).json({ message: "Quiz cannot be ticked done. Please submit quiz attempt." });
      }

      if (hasUploadRequirement(activity)) {
        return res.status(400).json({
          message: "This activity requires uploads. Please upload submission instead of tick done.",
        });
      }

      item.homeSupportTicked = true;
      item.status = "COMPLETED";
      await item.save();
    } else {
      // SCHOOL mode: Teacher only
      if (req.user.role !== "TEACHER") {
        return res.status(403).json({ message: "Only teacher can mark SCHOOL activities done" });
      }
      if (!ensureTeacherOwnsAssignment(item, req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your assigned activity)" });
      }

      if (!isStatusIn(item.status, ["ASSIGNED", "IN_PROGRESS", "OVERDUE"])) {
        return res.status(400).json({ message: `Cannot tick done when status is ${item.status}` });
      }

      if (activity.type === "QUIZ") {
        return res.status(400).json({ message: "Quiz cannot be ticked done. Use quiz-attempt." });
      }

      if (hasUploadRequirement(activity)) {
        return res.status(400).json({
          message: "This activity requires uploads. Please upload submissions instead of tick done.",
        });
      }

      // teacher completes directly
      item.status = "COMPLETED";
      await item.save();
    }

    // ✅ progress apply (once)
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

    const activity = item.activityId;
    if (!activity || activity.type !== "QUIZ") {
      return res.status(400).json({ message: "Not a quiz activity" });
    }

    // ✅ actor control by mode
    if (item.activityMode === "HOMEWORK") {
      const own = await ensureParentOwnsActivity(item, req.user._id);
      if (!own.ok) return res.status(own.code).json({ message: own.message });

      const iepCheck = await ensureIEPIsActiveForParent(item.iepId, req.user);
      if (!iepCheck.ok) return res.status(iepCheck.code).json({ message: iepCheck.message });

      if (req.user.role !== "PARENT") {
        return res.status(403).json({ message: "Only parent can submit HOMEWORK quiz attempt" });
      }
    } else {
      if (req.user.role !== "TEACHER") {
        return res.status(403).json({ message: "Only teacher can submit SCHOOL quiz attempt" });
      }
      if (!ensureTeacherOwnsAssignment(item, req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your assigned activity)" });
      }
    }

    if (item.status === "COMPLETED") {
      return res.status(400).json({ message: "This activity is already completed" });
    }

    const questions = activity.quiz?.questions || [];
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      return res.status(400).json({ message: "Answers length must match questions length" });
    }

    const badIndex = answers.find((a) => typeof a !== "number" || a < 0 || a > 3);
    if (badIndex !== undefined) {
      return res.status(400).json({ message: "Each answer must be a number between 0 and 3" });
    }

    let score = 0;
    questions.forEach((q, idx) => {
      const corrects = Array.isArray(q.correctIndexes) ? q.correctIndexes : [];
      if (corrects.includes(answers[idx])) score += 1;
    });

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

    return successResponse(res, 200, "Quiz submitted", item);
  } catch (err) {
    next(err);
  }
};

// POST /api/student-activities/:id/submit
export const submitWork = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    if (activity.type === "QUIZ") {
      return res.status(400).json({ message: "Quiz does not accept uploads. Use quiz-attempt." });
    }

    // ✅ Do not allow changes after completion
    if (item.status === "COMPLETED") {
      return res.status(400).json({ message: "This activity is already completed" });
    }

    // ✅ actor control by mode
    if (item.activityMode === "HOMEWORK") {
      if (req.user.role !== "PARENT") return res.status(403).json({ message: "Only parent can upload HOMEWORK" });

      const own = await ensureParentOwnsActivity(item, req.user._id);
      if (!own.ok) return res.status(own.code).json({ message: own.message });

      const iepCheck = await ensureIEPIsActiveForParent(item.iepId, req.user);
      if (!iepCheck.ok) return res.status(iepCheck.code).json({ message: iepCheck.message });
    } else {
      if (req.user.role !== "TEACHER") return res.status(403).json({ message: "Only teacher can upload SCHOOL" });

      if (!ensureTeacherOwnsAssignment(item, req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your assigned activity)" });
      }
    }

    const uploadReqs = getUploadRequirements(activity);
    if (uploadReqs.length === 0) {
      return res.status(400).json({ message: "This activity does not require upload. Use tick-done." });
    }

    const files = req.files || [];
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ message: "At least one file is required" });
    }

    // ---------------------------
    // Build labels[] + notes[]
    // ---------------------------
    let labels = [];
    let notes = [];

    if (files.length === 1) {
      const singleLabel = (req.body.requirementLabel || "").trim();

      if (singleLabel) labels = [singleLabel];
      else if (uploadReqs.length === 1) labels = [String(uploadReqs[0].label).trim()];
      else return res.status(400).json({ message: "requirementLabel is required (multiple upload requirements exist)" });

      notes = [(req.body.note || "").trim()];
    } else {
      if (!req.body.requirementLabels) {
        return res.status(400).json({
          message: "requirementLabels is required when uploading multiple files. Send JSON array matching file order.",
        });
      }

      try {
        labels = JSON.parse(req.body.requirementLabels);
      } catch {
        return res.status(400).json({ message: "requirementLabels must be a valid JSON array" });
      }

      if (!Array.isArray(labels) || labels.length !== files.length) {
        return res.status(400).json({ message: `requirementLabels length must match files length (${files.length})` });
      }

      if (req.body.notes) {
        try {
          notes = JSON.parse(req.body.notes);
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

    // ✅ Reject duplicate labels in same request (avoids confusion)
    const keySet = new Set(labels.map((x) => String(x || "").trim().toLowerCase()));
    if (keySet.size !== labels.length) {
      return res.status(400).json({ message: "Duplicate requirementLabels in the same request is not allowed" });
    }

    // Normalize legacy -> submissions[]
    normalizeExistingSubmissions(item);

    // Map current submissions by label (for deletion later)
    const existingByLabel = new Map(
      (item.submissions || []).map((s) => [String(s.requirementLabel || "").trim(), s])
    );

    const folder = "special-education/submissions";

    // Upload all new files first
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

    // Upsert into submissions[]
    uploadedSubs.forEach((sub) => upsertSubmissionByLabel(item, sub));

    // legacy (keep last)
    item.submission = uploadedSubs[uploadedSubs.length - 1];

    item.status = "SUBMITTED";
    await item.save();

    // ✅ IMPORTANT FIX: delete old Cloudinary files for replaced labels
    await Promise.all(
      uploadedSubs.map(async (sub) => {
        const old = existingByLabel.get(String(sub.requirementLabel || "").trim());
        if (old && old.filePublicId && old.filePublicId !== sub.filePublicId) {
          await safeDestroyCloudinary(old.filePublicId, old.fileType);
        }
      })
    );

    return successResponse(res, 200, "Submissions uploaded", item);
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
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

    return successResponse(res, 200, "Marked completed", item);
  } catch (err) {
    next(err);
  }
};



// PATCH /api/student-activities/:id/submissions/note
export const updateSubmissionNote = async (req, res, next) => {
  try {
    const { requirementLabel, note } = req.body;

    if (!requirementLabel || !String(requirementLabel).trim()) {
      return res.status(400).json({ message: "requirementLabel is required" });
    }

    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const can = await ensureCanModifySubmissions(item, req.user);
    if (!can.ok) return res.status(can.code).json({ message: can.message });

    normalizeExistingSubmissions(item);

    const labelKey = String(requirementLabel).trim();
    const idx = (item.submissions || []).findIndex(
      (s) => String(s.requirementLabel || "").trim() === labelKey
    );

    if (idx < 0) return res.status(404).json({ message: "Submission not found for that requirementLabel" });

    item.submissions[idx].note = String(note || "");
    await item.save();

    return successResponse(res, 200, "Submission note updated", item);
  } catch (err) {
    next(err);
  }
};


// DELETE /api/student-activities/:id/submissions
export const deleteSubmission = async (req, res, next) => {
  try {
    const requirementLabel = req.query.requirementLabel;

    if (!requirementLabel || !String(requirementLabel).trim()) {
      return res.status(400).json({ message: "requirementLabel is required" });
    }

    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const can = await ensureCanModifySubmissions(item, req.user);
    if (!can.ok) return res.status(can.code).json({ message: can.message });

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    normalizeExistingSubmissions(item);

    const labelKey = String(requirementLabel).trim();
    const before = item.submissions.length;

    // find removed submission
    const removed = item.submissions.find((s) => String(s.requirementLabel || "").trim() === labelKey);
    item.submissions = item.submissions.filter(
      (s) => String(s.requirementLabel || "").trim() !== labelKey
    );

    if (item.submissions.length === before) {
      return res.status(404).json({ message: "Submission not found for that requirementLabel" });
    }

    // delete file from cloudinary
    if (removed?.filePublicId) {
      await safeDestroyCloudinary(removed.filePublicId, removed.fileType);
    }

    // legacy field cleanup
    if (item.submission?.requirementLabel && String(item.submission.requirementLabel).trim() === labelKey) {
      item.submission = {
        fileUrl: "",
        filePublicId: "",
        fileType: "",
        requirementLabel: "",
        note: "",
        submittedAt: null,
      };
    }

    // status fallback
    if (hasUploadRequirement(activity)) {
      item.status = item.submissions.length > 0 ? "SUBMITTED" : "ASSIGNED";
    }

    await item.save();
    return successResponse(res, 200, "Submission deleted", item);
  } catch (err) {
    next(err);
  }
};


// DELETE /api/student-activities/:id/permanent
export const deleteStudentActivityPermanent = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    // teacher only (route already enforces), and must own assignment
    if (!ensureTeacherOwnsAssignment(item, req.user._id)) {
      return res.status(403).json({ message: "Access denied (not your assigned activity)" });
    }

    // delete all submission files from cloudinary
    normalizeExistingSubmissions(item);
    const publicIds = new Map(); // publicId -> mimetype

    for (const s of item.submissions || []) {
      if (s?.filePublicId) publicIds.set(s.filePublicId, s.fileType);
    }
    if (item.submission?.filePublicId) publicIds.set(item.submission.filePublicId, item.submission.fileType);

    for (const [pid, mt] of publicIds.entries()) {
      await safeDestroyCloudinary(pid, mt);
    }

    // rollback goal progress and remove matching history evidence
    if (item.progressApplied) {
      try {
        await revertIEPProgress({
          iepId: item.iepId,
          goalId: item.goalId,
          studentActivityId: item._id,
          activityId: item.activityId?._id || item.activityId,
        });
      } catch {
        // ignore rollback failure
      }
    }

    await StudentActivity.deleteOne({ _id: item._id });
    return successResponse(res, 200, "StudentActivity permanently deleted", { id: item._id });
  } catch (err) {
    next(err);
  }
};


// ADMIN: list all student activities (with filters + pagination)
export const getAdminAllStudentActivities = async (req, res, next) => {
  try {
    const { status, activityMode, iepId, studentId, teacherId, page = 1, limit = 20 } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (activityMode) filter.activityMode = activityMode;

    if (iepId) {
      if (!mongoose.Types.ObjectId.isValid(iepId)) return res.status(400).json({ message: "Invalid iepId" });
      filter.iepId = iepId;
    }

    if (studentId) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) return res.status(400).json({ message: "Invalid studentId" });
      filter.studentId = studentId;
    }

    if (teacherId) {
      if (!mongoose.Types.ObjectId.isValid(teacherId)) return res.status(400).json({ message: "Invalid teacherId" });
      filter.assignedByTeacherId = teacherId;
    }

    const pg = Math.max(1, Number(page) || 1);
    const lim = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pg - 1) * lim;

    const [items, total] = await Promise.all([
      StudentActivity.find(filter)
        .populate("activityId")
        .populate("studentId", "fullName studentCode")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim),
      StudentActivity.countDocuments(filter),
    ]);

    // keep your legacy normalization
    items.forEach((it) => normalizeExistingSubmissions(it));

    return successResponse(res, 200, "Admin student activities fetched", {
      items,
      total,
      page: pg,
      limit: lim,
      pages: Math.ceil(total / lim),
    });
  } catch (err) {
    next(err);
  }
};

// ADMIN: list student activities by one student
export const getAdminStudentActivitiesByStudent = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { status, page = 1, limit = 20 } = req.query;

    const filter = { studentId };
    if (status) filter.status = status;

    const pg = Math.max(1, Number(page) || 1);
    const lim = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pg - 1) * lim;

    const [items, total] = await Promise.all([
      StudentActivity.find(filter)
        .populate("activityId")
        .populate("studentId", "fullName studentCode")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim),
      StudentActivity.countDocuments(filter),
    ]);

    items.forEach((it) => normalizeExistingSubmissions(it));

    return successResponse(res, 200, "Admin student activities fetched", {
      items,
      total,
      page: pg,
      limit: lim,
      pages: Math.ceil(total / lim),
    });
  } catch (err) {
    next(err);
  }
};


export const getStudentActivityById = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id)
      .populate("activityId")
      .populate("studentId", "fullName studentCode parentId parentInfo")
      .populate("iepId", "planStatus isActive");

    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    normalizeExistingSubmissions(item);

    //  ADMIN can view anything
    if (req.user.role === "ADMIN") {
      return successResponse(res, 200, "StudentActivity fetched", item);
    }

    // TEACHER can view only their own assigned items
    if (req.user.role === "TEACHER") {
      if (!ensureTeacherOwnsAssignment(item, req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your assigned activity)" });
      }
      return successResponse(res, 200, "StudentActivity fetched", item);
    }

    // PARENT can view only their child + only when IEP ACTIVE
    if (req.user.role === "PARENT") {
      const own = await ensureParentOwnsActivity(item, req.user._id);
      if (!own.ok) return res.status(own.code).json({ message: own.message });

      const iepCheck = await ensureIEPIsActiveForParent(item.iepId?._id || item.iepId, req.user);
      if (!iepCheck.ok) return res.status(iepCheck.code).json({ message: iepCheck.message });

      // optional translation like your getByIEP()
      const lang = (req.lang || "en").toLowerCase();
      if (lang !== "en") {
        const obj = item.toObject();
        obj.status = mapActivityEnum(lang, "status", obj.status);
        obj.activityMode = mapActivityEnum(lang, "activityMode", obj.activityMode);
        obj.activityId = await translateActivityForParent(obj.activityId, lang);
        return successResponse(res, 200, "StudentActivity fetched", obj);
      }

      return successResponse(res, 200, "StudentActivity fetched", item);
    }

    return res.status(403).json({ message: "Access denied" });
  } catch (err) {
    next(err);
  }
}; 


export const updateStudentActivityAssignment = async (req, res, next) => {
  try {
    const { dueDate, activityMode, goalId } = req.body;

    const item = await StudentActivity.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    if (!ensureTeacherOwnsAssignment(item, req.user._id)) {
      return res.status(403).json({ message: "Access denied (not your assigned activity)" });
    }

    if (item.status === "COMPLETED") {
      return res.status(400).json({ message: "Cannot edit assignment after COMPLETED" });
    }

      // dueDate update allowed anytime before completed, but must stay within the IEP plan range
      if (dueDate) {
        const iepForDueDate = await IEPPlan.findById(item.iepId).select("isActive startDate endDate");
        if (!iepForDueDate || !iepForDueDate.isActive) {
          return res.status(404).json({ message: "IEP Plan not found" });
        }

        const dueDateError = validateDueDateWithinIEP(dueDate, iepForDueDate);
        if (dueDateError) {
          return res.status(400).json({ message: dueDateError });
        }

        item.dueDate = new Date(dueDate);
      }

    // For mode/goal changes, keep strict to avoid data inconsistency
    const hasAnyWork =
      (item.submissions && item.submissions.length > 0) ||
      item.submission?.fileUrl ||
      item.quizAttempt?.attemptedAt ||
      item.homeSupportTicked;

    if ((activityMode || goalId) && hasAnyWork) {
      return res.status(400).json({
        message: "Cannot change activityMode/goalId after submissions/quiz/tickDone started. Create a new assignment.",
      });
    }

    if (activityMode) {
      if (!["SCHOOL", "HOMEWORK"].includes(activityMode)) {
        return res.status(400).json({ message: "activityMode must be SCHOOL or HOMEWORK" });
      }
      item.activityMode = activityMode;
    }

    if (goalId) {
      if (!mongoose.Types.ObjectId.isValid(goalId)) {
        return res.status(400).json({ message: "Invalid goalId" });
      }

      // validate goal belongs to same IEP
      const iep = await IEPPlan.findById(item.iepId).select("goals isActive");
      if (!iep || !iep.isActive) return res.status(404).json({ message: "IEP Plan not found" });

      const ok = (iep.goals || []).some((g) => String(g._id) === String(goalId));
      if (!ok) return res.status(400).json({ message: "goalId does not belong to this IEP" });

      item.goalId = goalId;
    }

    await item.save();
    return successResponse(res, 200, "Assignment updated", item);
  } catch (err) {
    next(err);
  }
};

export const unassignStudentActivity = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    // only teacher who assigned it can unassign
    if (String(item.assignedByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied (not your assigned activity)" });
    }

    // You can decide: allow unassign only before completed
    if (item.status === "COMPLETED") {
      return res.status(400).json({ message: "Cannot unassign after COMPLETED. Use /permanent if needed." });
    }

    item.isActive = false;
    item.unassignedAt = new Date();
    item.unassignedByTeacherId = req.user._id;

    await item.save();
    return successResponse(res, 200, "StudentActivity unassigned", item);
  } catch (err) {
    next(err);
  }
};


export const deleteAllSubmissions = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    const can = await ensureCanModifySubmissions(item, req.user);
    if (!can.ok) return res.status(can.code).json({ message: can.message });

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    normalizeExistingSubmissions(item);

    // delete all cloudinary files
    for (const s of item.submissions || []) {
      if (s?.filePublicId) {
        await safeDestroyCloudinary(s.filePublicId, s.fileType);
      }
    }

    // clear arrays + legacy
    item.submissions = [];
    item.submission = {
      fileUrl: "",
      filePublicId: "",
      fileType: "",
      requirementLabel: "",
      note: "",
      submittedAt: null,
    };

    // status fallback
    if (hasUploadRequirement(activity)) item.status = "ASSIGNED";

    await item.save();
    return successResponse(res, 200, "All submissions deleted", item);
  } catch (err) {
    next(err);
  }
};
