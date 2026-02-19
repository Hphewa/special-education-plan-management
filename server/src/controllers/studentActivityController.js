// studentActivityController.js

import mongoose from "mongoose";
import StudentActivity from "../models/studentActivityModel.js";
import Activity from "../models/activityModel.js";
import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";
import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getStudentAssignedTeacherId = (studentDoc) => {
  return (
    studentDoc.assignedTeacher ||
    studentDoc.assignedTeacherId ||
    studentDoc.assignedTeacher?.teacherId ||
    null
  );
};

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

// POST /api/student-activities/assign-to-iep
export const assignToIEP = async (req, res, next) => {
  try {
    const { iepId, studentId, activityId, dueDate } = req.body;

    if (!iepId || !studentId || !activityId || !dueDate) {
      return res.status(400).json({ message: "iepId, studentId, activityId, dueDate are required" });
    }

    if (!isValidObjectId(iepId) || !isValidObjectId(studentId) || !isValidObjectId(activityId)) {
      return res.status(400).json({ message: "Invalid ids provided" });
    }

    // Validate IEP exists and belongs to this teacher
    const iep = await IEPPlan.findById(iepId).select("studentId createdByTeacherId startDate endDate isActive planStatus");
    if (!iep || !iep.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (String(iep.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied: not your IEP plan" });
    }

    // Ensure studentId matches IEP studentId
    if (String(iep.studentId) !== String(studentId)) {
      return res.status(400).json({ message: "studentId does not match this IEP plan" });
    }

    // Validate student is assigned to this teacher
    const student = await Student.findById(studentId).select("assignedTeacher assignedTeacherId assignedTeacher teacherId");
    if (!student) return res.status(404).json({ message: "Student not found" });

    if (!ensureStudentAssignedToTeacher(student, req.user._id)) {
      return res.status(403).json({ message: "Access denied: student is not assigned to you" });
    }

    // Validate dueDate is inside IEP range
    const d = new Date(dueDate);
    if (isNaN(d.getTime())) return res.status(400).json({ message: "Invalid dueDate format" });

    if (iep.startDate && d < new Date(iep.startDate)) {
      return res.status(400).json({ message: "dueDate cannot be before IEP startDate" });
    }
    if (iep.endDate && d > new Date(iep.endDate)) {
      return res.status(400).json({ message: "dueDate cannot be after IEP endDate" });
    }

    // Ensure activity exists
    const activity = await Activity.findById(activityId);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    const record = await StudentActivity.create({
      iepId,
      studentId,
      activityId,
      dueDate,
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

    // Teacher can view only their own IEP activities
    if (req.user.role === "TEACHER") {
      if (String(iep.createdByTeacherId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    // Parent can view only their child's IEP activities
    if (req.user.role === "PARENT") {
      const student = await Student.findById(iep.studentId).select("parentId parentInfo");
      if (!student) return res.status(404).json({ message: "Student not found" });

      if (!ensureParentOwnsStudent(student, req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your child)" });
      }
    }

    // Admin can view any
    if (req.user.role !== "TEACHER" && req.user.role !== "PARENT" && req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied" });
    }

    const items = await StudentActivity.find({ iepId })
      .populate("activityId")
      .sort({ createdAt: -1 });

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

    // A teacher should not be able to fetch another teacher's records by changing URL param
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

    // A parent should not be able to fetch another parent's records by changing URL param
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

    // Parent ownership check
    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

    item.homeSupportTicked = true;
    item.status = "COMPLETED";
    await item.save();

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

    // Parent ownership check
    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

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

    // Parent ownership check
    const own = await ensureParentOwnsActivity(item, req.user._id);
    if (!own.ok) return res.status(own.code).json({ message: own.message });

    const activity = item.activityId;
    if (!activity || activity.type !== "UPLOAD") {
      return res.status(400).json({ message: "This activity is not an upload submission activity" });
    }

    if (!req.file) return res.status(400).json({ message: "File is required" });

    const folder = "special-education/submissions";
    const result = await uploadBufferToCloudinary(req.file.buffer, folder, "auto");

    item.submission = {
      fileUrl: result.secure_url,
      filePublicId: result.public_id,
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
    const item = await StudentActivity.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

    item.status = "COMPLETED";
    await item.save();

    return successResponse(res, 200, "Marked completed", item);
  } catch (err) {
    next(err);
  }
};
