import mongoose from "mongoose";
import StudentActivity from "../models/studentActivityModel.js";
import Activity from "../models/activityModel.js";
import { applyActivityProgressToGoal } from "../utils/goalProgressUpdater.js";

import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";

import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";
import { translateText } from "./translate.js";


import { mapActivityEnum } from "../utils/activityDictionaries.js";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const ensureStudentAssignedToTeacher = (studentDoc, teacherId) => {
  const assignedTeacherId = getStudentAssignedTeacherId(studentDoc);
  if (!assignedTeacherId) return false;
  return String(assignedTeacherId) === String(teacherId);
};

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

// ✅ Helper: activity has any upload requirement?
const hasUploadRequirement = (activityDoc) => {
  const reqs = activityDoc?.requirements || [];
  return Array.isArray(reqs) && reqs.some((r) => r?.needsUpload === true);
};

// small helper so we never crash on null/empty
const safeTranslate = async (text, target) => {
  if (!text || typeof text !== "string" || !text.trim()) return text;
  return await translateText({ text, target });
};


// ✅ Helper: validate requirementLabel exists (if provided)
const isValidRequirementLabel = (activityDoc, label) => {
  if (!label) return true; // optional
  const reqs = activityDoc?.requirements || [];
  return reqs.some((r) => r?.needsUpload === true && String(r.label).trim() === String(label).trim());
};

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

    // fetch iep with goals
    const iep = await IEPPlan.findById(iepId).select("studentId createdByTeacherId isActive goals");
    if (!iep || !iep.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (String(iep.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied: not your IEP plan" });
    }

    // ✅ NEW: studentId must match the IEP student
    if (String(iep.studentId) !== String(studentId)) {
      return res.status(400).json({ message: "studentId does not match this IEP plan" });
    }

    // ensure goalId belongs to that IEP plan
    const goalExists = iep.goals.some((g) => String(g._id) === String(goalId));
    if (!goalExists) {
      return res.status(400).json({ message: "goalId does not belong to this IEP plan" });
    }

    // ✅ NEW: activity must exist + active
    const activity = await Activity.findById(activityId).select("isActive");
    if (!activity || !activity.isActive) {
      return res.status(404).json({ message: "Activity not found" });
    }

    // ✅ NEW: prevent duplicates (same IEP + goal + activity)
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
      activityMode: activityMode || "HOMEWORK",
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

    if (!isValidObjectId(iepId)) return res.status(400).json({ message: "Invalid iepId" });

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

      if (!ensureParentOwnsStudent(student, req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your child)" });
      }
    }

    if (req.user.role !== "TEACHER" && req.user.role !== "PARENT" && req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied" });
    }

    const items = await StudentActivity.find({ iepId })
      .populate("activityId")
      .sort({ createdAt: -1 });

      // inside getByIEP, before successResponse:
const lang = req.lang || (req.query.lang ? String(req.query.lang).toLowerCase() : null);

if (req.user.role === "PARENT" && lang && lang !== "en") {
  const translated = await Promise.all(
    items.map(async (it) => {
      const obj = it.toObject ? it.toObject() : it;

      // translate StudentActivity enums if you want:
      obj.status = mapActivityEnum(lang, "activityStatus", obj.status);
      obj.activityMode = mapActivityEnum(lang, "activityMode", obj.activityMode);

      // translate populated activity details
      obj.activityId = await translateActivityDocForParent(obj.activityId, lang);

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

    const students = await Student.find({ "parentInfo.parentUser": parentId }).select("_id");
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

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    // ✅ NEW: if upload required, parent must upload, not tick
    if (hasUploadRequirement(activity)) {
      return res.status(400).json({
        message: "This activity requires an upload. Please upload submission instead of tick done.",
      });
    }

    item.homeSupportTicked = true;
    item.status = "COMPLETED";
    await item.save();

    if (!item.progressApplied) {
      const delta = 1;
      const result = await applyActivityProgressToGoal({
        iepId: item.iepId,
        goalId: item.goalId,
        delta,
      });

      if (result.ok) {
        item.progressApplied = true;
        await item.save();
      }
    }

    return successResponse(res, 200, "Practice marked done", item);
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

    const activity = item.activityId;
    if (!activity || activity.type !== "QUIZ") {
      return res.status(400).json({ message: "Not a quiz activity" });
    }

    const questions = activity.quiz?.questions || [];
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      return res.status(400).json({ message: "Answers length must match questions length" });
    }

    let score = 0;
    questions.forEach((q, idx) => {
      const correct = q.correctIndexes?.[0];
      if (answers[idx] === correct) score += 1;
    });

    item.quizAttempt = { answers, score, attemptedAt: new Date() };
    item.status = "COMPLETED";
    await item.save();

    if (!item.progressApplied) {
      const delta = score;
      const result = await applyActivityProgressToGoal({
        iepId: item.iepId,
        goalId: item.goalId,
        delta,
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

    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

    if (item.activityMode === "SCHOOL") {
      return res.status(403).json({ message: "This is a SCHOOL activity. Parent can only view." });
    }

    const activity = item.activityId;
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    // ✅ NEW: only allow upload if activity has upload requirement
    if (!hasUploadRequirement(activity)) {
      return res.status(400).json({ message: "This activity does not require upload. Please tick done." });
    }

    if (!req.file) return res.status(400).json({ message: "File is required" });

    // optional requirementLabel (from form-data)
    const requirementLabel = (req.body.requirementLabel || "").trim();
    if (requirementLabel && !isValidRequirementLabel(activity, requirementLabel)) {
      return res.status(400).json({ message: "Invalid requirementLabel (not found in activity upload requirements)" });
    }

    const folder = "special-education/submissions";
    const result = await uploadBufferToCloudinary(req.file.buffer, folder, "auto");

    item.submission = {
      fileUrl: result.secure_url,
      filePublicId: result.public_id,
      fileType: req.file.mimetype || "",
      requirementLabel,
      note: req.body.note || "",
      submittedAt: new Date(),
    };

    item.status = "SUBMITTED";
    await item.save();

    return successResponse(res, 200, "Submission uploaded", item);
  } catch (err) {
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

    // ✅ NEW: if upload required, don't allow complete until submission exists
    if (activity && hasUploadRequirement(activity)) {
      if (!item.submission?.fileUrl) {
        return res.status(400).json({ message: "Cannot mark complete: submission not uploaded yet" });
      }
    }

    item.status = "COMPLETED";
    await item.save();

    if (!item.progressApplied) {
      const delta = 1;
      const result = await applyActivityProgressToGoal({
        iepId: item.iepId,
        goalId: item.goalId,
        delta,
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


export const translateActivityForParent = async (activityDoc, lang) => {
  if (!activityDoc) return activityDoc;

  const target = (lang || "en").toLowerCase();
  if (target === "en") return activityDoc;

  const obj = activityDoc.toObject ? activityDoc.toObject() : activityDoc;

  // ✅ title
  obj.title = await safeTranslate(obj.title, target);

  // ✅ description
  obj.description = await safeTranslate(obj.description, target);

  // ✅ steps (your DB has it as STRING, not array)
  // support both string + array
  if (typeof obj.steps === "string") {
    obj.steps = await safeTranslate(obj.steps, target);
  } else if (Array.isArray(obj.steps)) {
    obj.steps = await Promise.all(obj.steps.map((s) => safeTranslate(s, target)));
  }

  // ✅ requirements (label + uploadHint)
  if (Array.isArray(obj.requirements)) {
    obj.requirements = await Promise.all(
      obj.requirements.map(async (r) => ({
        ...r,
        label: await safeTranslate(r?.label, target),
        uploadHint: await safeTranslate(r?.uploadHint, target),
      }))
    );
  }

  // ✅ quiz questions + options text
  if (obj.quiz && Array.isArray(obj.quiz.questions)) {
    obj.quiz.questions = await Promise.all(
      obj.quiz.questions.map(async (q) => {
        const newQ = { ...q };

        newQ.q = await safeTranslate(q?.q, target);

        if (Array.isArray(q?.options)) {
          newQ.options = await Promise.all(
            q.options.map(async (opt) => ({
              ...opt,
              text: await safeTranslate(opt?.text, target),
            }))
          );
        }

        // (optional) if you later add any explanation field, translate here too

        return newQ;
      })
    );
  }

  return obj;
};
