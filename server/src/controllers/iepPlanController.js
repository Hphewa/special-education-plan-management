// iepPlanController.js

import mongoose from "mongoose";
import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";
import StudentActivity from "../models/studentActivityModel.js";
import { successResponse } from "../utils/response.js";
import {
  calcProgressPercent,
  calcGoalStatus,
  syncGoalProgressFields,
  syncPlanGoalProgressFields,
} from "../utils/iepProgress.js";

import { translateIEPPlanForParent } from "../utils/iepPlanTranslation.js";

/* -------------------------------------------------------
   Helper Functions
-------------------------------------------------------- */

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidAcademicYear = (year) => {
  if (typeof year !== "string") return false;
  const re = /^\d{4}\/\d{4}$/;
  if (!re.test(year)) return false;
  const [y1, y2] = year.split("/").map(Number);
  return y2 === y1 + 1;
};

const startOfDay = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

const validatePlanDates = (startDate, endDate, options = {}) => {
  const { enforceStartNotPast = false } = options;
  const s = startOfDay(startDate);
  const e = startOfDay(endDate);

  if (!s || !e) return "Invalid date format";
  if (s > e) return "startDate must be before endDate";

  if (enforceStartNotPast) {
    const today = startOfDay(new Date());
    if (s < today) return "startDate cannot be in the past";
  }

  return null;
};

const isValidStatusTransition = (current, next) => {
  const order = ["DRAFT", "ACTIVE", "CLOSED"];
  return order.indexOf(next) >= order.indexOf(current);
};

const validateGoals = (goals = [], startDate = null, endDate = null) => {
  const planStart = startDate ? startOfDay(startDate) : null;
  const planEnd = endDate ? startOfDay(endDate) : null;

  for (const g of goals) {
    if (g.targetValue <= g.baselineValue) {
      return "Each goal must have targetValue > baselineValue";
    }

     if (g.reviewDate) {
      const reviewDate = startOfDay(g.reviewDate);
      if (!reviewDate) {
        return `Invalid reviewDate for goal "${g.goalTitle || "Unknown goal"}"`;
      }

      if (planStart && reviewDate < planStart) {
        return `reviewDate for goal "${g.goalTitle || "Unknown goal"}" must be on or after startDate`;
      }

      if (planEnd && reviewDate > planEnd) {
        return `reviewDate for goal "${g.goalTitle || "Unknown goal"}" must be on or before endDate`;
      }
    }
  }
  return null;
};

const validateActivePlanRules = ({ planStatus, goals = [], startDate }) => {
  if (planStatus !== "ACTIVE") return null;

  if (!Array.isArray(goals) || goals.length === 0) {
    return "Cannot activate plan without goals";
  }

  if (new Date(startDate) > new Date()) {
    return "Cannot activate plan before start date";
  }

  return null;
};

/**
 *  NEW: get plans for selected students (teacher only)
 * GET /api/iep-plans/review-options?studentIds=id1,id2
 */
export const getReviewOptions = async (req, res, next) => {
  try {
    const { studentIds } = req.query;

    if (!studentIds) {
      res.status(400);
      throw new Error("studentIds query required");
    }

    const ids = String(studentIds)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    if (!ids.length) {
      res.status(400);
      throw new Error("studentIds must contain at least one id");
    }

    // teacher only sees plans created by them, only for those studentIds
    const plans = await IEPPlan.find({
      createdByTeacherId: req.user._id,
      studentId: { $in: ids },
      isActive: true,
    })
      .select(
        "planTitle studentId studentName academicYear planStatus startDate endDate createdAt"
      )
      .sort({ createdAt: -1 });

    //  group by studentId for easy UI usage
    const grouped = {};
    for (const p of plans) {
      const key = String(p.studentId);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(p);
    }

    res.json({ items: grouped });
  } catch (err) {
    next(err);
  }
};




//  CREATE PLAN
// POST /api/iep-plans

const applyGoalAutoFields = (goals = []) => {
  return goals.map((g) => {
    const currentValue = g.currentValue ?? g.baselineValue;
    const progressPercent = calcProgressPercent(g.baselineValue, g.targetValue, currentValue);
    const goalStatus = calcGoalStatus(progressPercent);
    return { ...g, currentValue, progressPercent, goalStatus };
  });
};

const goalHasStartedProgress = (goal) =>
  Array.isArray(goal?.progressHistory) && goal.progressHistory.length > 0;

const protectedGoalFieldsAfterProgress = [
  "goalCategory",
  "baselineValue",
  "targetValue",
  "measurementUnit",
  "measurementMethod",
];

const buildUpdatedGoalsOptionB = (existingGoals = [], incomingGoals = []) => {
  const incomingIds = new Set(
    incomingGoals.filter((goal) => goal?._id).map((goal) => String(goal._id))
  );

  for (const existingGoal of existingGoals) {
    if (goalHasStartedProgress(existingGoal) && !incomingIds.has(String(existingGoal._id))) {
      const error = new Error(
        `Cannot remove goal "${existingGoal.goalTitle}" after progress has started`
      );
      error.statusCode = 400;
      throw error;
    }
  }

  return incomingGoals.map((incomingGoal) => {
    const existingGoal = incomingGoal._id
      ? existingGoals.find((goal) => String(goal._id) === String(incomingGoal._id))
      : null;

    if (!existingGoal) {
      return applyGoalAutoFields([incomingGoal])[0];
    }

    if (goalHasStartedProgress(existingGoal)) {
      const changedProtectedField = protectedGoalFieldsAfterProgress.find(
        (field) => String(existingGoal[field] ?? "") !== String(incomingGoal[field] ?? "")
      );

      if (changedProtectedField) {
        const error = new Error(
          `Cannot change ${changedProtectedField} for goal "${existingGoal.goalTitle}" after progress has started`
        );
        error.statusCode = 400;
        throw error;
      }
    }

    const mergedGoal = {
      ...existingGoal.toObject(),
      ...incomingGoal,
      _id: existingGoal._id,
      progressHistory: Array.isArray(existingGoal.progressHistory) ? existingGoal.progressHistory : [],
    };

    return syncGoalProgressFields(mergedGoal);
  });
};

// Extract assigned teacher id from Student document
// Adjust this if your Student model uses a different field name.
const getStudentAssignedTeacherId = (studentDoc) => {
  return (
    studentDoc.assignedTeacher ||
    studentDoc.assignedTeacherId ||
    studentDoc.assignedTeacher?.teacherId ||
    null
  );
};

// Teacher can operate only if student is assigned to them
const ensureStudentAssignedToTeacher = (studentDoc, teacherId) => {
  const assignedTeacherId = getStudentAssignedTeacherId(studentDoc);
  if (!assignedTeacherId) return false;
  return String(assignedTeacherId) === String(teacherId);
};

const buildParentStudentFilter = (parentUserId) => ({
  $or: [{ parentId: parentUserId }, { "parentInfo.parentUser": parentUserId }],
});

/* -------------------------------------------------------
   CREATE PLAN
   POST /api/iep-plans
-------------------------------------------------------- */

export const createIEPPlan = async (req, res, next) => {
  try {
    const {
      planTitle,
      studentId,
      academicYear,
      startDate,
      endDate,
      planStatus,
      strengths = [],
      challenges = [],
      priorityAreas = [],
      goals = [],
     
    } = req.body;

    if (!planTitle || !studentId || !academicYear || !startDate || !endDate) {
      return res.status(400).json({
        message: "planTitle, studentId, academicYear, startDate, endDate are required",
      });
    }

    if (!isValidObjectId(studentId)) {
      return res.status(400).json({ message: "Invalid studentId" });
    }

    if (!isValidAcademicYear(academicYear)) {
      return res.status(400).json({ message: "academicYear must be like 2025/2026" });
    }

    const dateErr = validatePlanDates(startDate, endDate, { enforceStartNotPast: true });
    if (dateErr) return res.status(400).json({ message: dateErr });

    const goalErr = validateGoals(goals, startDate, endDate);
    if (goalErr) return res.status(400).json({ message: goalErr });

    const activePlanErr = validateActivePlanRules({
      planStatus: planStatus || "DRAFT",
      goals,
      startDate,
    });
    if (activePlanErr) return res.status(400).json({ message: activePlanErr });

    // Fetch student and validate teacher assignment
    const student = await Student.findById(studentId).select(
      "fullName name assignedTeacher assignedTeacherId assignedTeacher teacherId"
    );
    if (!student) return res.status(404).json({ message: "Student not found" });

    if (!ensureStudentAssignedToTeacher(student, req.user._id)) {
      return res.status(403).json({ message: "Access denied: student is not assigned to you" });
    }

    const studentName = student.fullName || student.name || "Unknown Student";
    const goalsWithAuto = applyGoalAutoFields(goals);

    const plan = await IEPPlan.create({
      planTitle,
      studentId,
      studentName,
      academicYear,
      startDate,
      endDate,
      planStatus: planStatus || "DRAFT",
      
      strengths,
      challenges,
      priorityAreas,
      goals: goalsWithAuto,

      createdByTeacherId: req.user._id,
      isActive: true,
    });

    return successResponse(res, 201, "IEP Plan created", plan);
  } catch (err) {
    next(err);
  }
};

/* -------------------------------------------------------
   READ ALL
   GET /api/iep-plans?studentId=&status=
   TEACHER: only own plans
   ADMIN: all plans
-------------------------------------------------------- */
export const getIEPPlans = async (req, res, next) => {
  try {
    const { studentId, status } = req.query;

    const filter = {};

    if (req.user.role === "TEACHER") {
      filter.createdByTeacherId = req.user._id;
      filter.isActive = true;
    } else if (req.user.role === "ADMIN") {
      // admin sees both active and archived plans
    } else if (req.user.role === "PARENT") {
      filter.isActive = true;
      const studentDocs = await Student.find(buildParentStudentFilter(req.user._id)).select("_id");
      const studentIds = studentDocs.map((doc) => doc._id);

      if (studentIds.length === 0) {
        return successResponse(res, 200, "IEP Plans fetched", []);
      }

      filter.studentId = { $in: studentIds };
      // Parent can open only ACTIVE plans; keep list consistent with getIEPPlanById rules.
      filter.planStatus = "ACTIVE";
    } else {
      return res.status(403).json({ message: "Access denied" });
    }

    if (studentId) {
      if (!isValidObjectId(studentId)) return res.status(400).json({ message: "Invalid studentId" });
      if (req.user.role === "PARENT") {
        const ownsStudent = await Student.exists({
          _id: studentId,
          ...buildParentStudentFilter(req.user._id),
        });

        if (!ownsStudent) {
          return res.status(403).json({ message: "Access denied (not your child)" });
        }
      }

      filter.studentId = studentId;
    }

    if (status) {
      if (req.user.role === "PARENT" && status !== "ACTIVE") {
        return res.status(403).json({ message: "Parents can only view ACTIVE plans" });
      }
      if (req.user.role === "ADMIN" && status === "ARCHIVED") {
        filter.isActive = false;
      } else {
        filter.planStatus = status;
      }
    }

    const plans = await IEPPlan.find(filter).sort({ createdAt: -1 });
    plans.forEach((plan) => syncPlanGoalProgressFields(plan));
    return successResponse(res, 200, "IEP Plans fetched", plans);
  } catch (err) {
    next(err);
  }
};

/* -------------------------------------------------------
   READ ONE
   GET /api/iep-plans/:id
   TEACHER: only own
   PARENT: only own child
   ADMIN: view any
-------------------------------------------------------- */
export const getIEPPlanById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) return res.status(400).json({ message: "Invalid id" });

    const plan = await IEPPlan.findById(id);
    if (!plan) return res.status(404).json({ message: "IEP Plan not found" });

    if (req.user.role === "ADMIN") {
      syncPlanGoalProgressFields(plan);
      return successResponse(res, 200, "IEP Plan fetched", plan);
    }

    if (!plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (req.user.role === "TEACHER") {
      syncPlanGoalProgressFields(plan);
      if (String(plan.createdByTeacherId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied" });
      }
      return successResponse(res, 200, "IEP Plan fetched", plan);
    }

 if (req.user.role === "PARENT") {
  const student = await Student.findById(plan.studentId).select("parentId parentInfo");
  if (!student) return res.status(404).json({ message: "Student not found" });

  const parentIdFromStudent = student.parentId || student.parentInfo?.parentUser || null;

  if (String(parentIdFromStudent) !== String(req.user._id)) {
    return res.status(403).json({ message: "Access denied (not your child)" });
  }

  
  if (plan.planStatus !== "ACTIVE") {
    return res.status(403).json({ message: "Plan not accessible until activated by teacher" });
  }

  //  NEW: translate based on requested language
  syncPlanGoalProgressFields(plan);
  const lang = (req.lang || "en").toLowerCase();
  const translatedPlan = await translateIEPPlanForParent(plan, lang);

  return successResponse(res, 200, "IEP Plan fetched", translatedPlan);
}

    return res.status(403).json({ message: "Access denied" });
  } catch (err) {
    next(err);
  }
};

/* -------------------------------------------------------
   UPDATE PLAN
   PUT /api/iep-plans/:id
   TEACHER only, only own plan, only for assigned student
-------------------------------------------------------- */
export const updateIEPPlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const plan = await IEPPlan.findById(id);
    if (!plan || !plan.isActive) {
      return res.status(404).json({ message: "IEP Plan not found" });
    }

    // Ownership rule (teacher only their own plan)
    if (String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Closed plan cannot be updated
    if (plan.planStatus === "CLOSED") {
      return res.status(400).json({ message: "CLOSED plan cannot be updated" });
    }

    const updates = req.body;

    //  Block teacher manual editing of system-controlled fields from request payload
    if (updates.goals) {
      updates.goals = updates.goals.map((g) => {
        const { currentValue, progressPercent, goalStatus, progressHistory, ...safeGoal } = g;
        return safeGoal;
      });
    }

    // Validate teacher still assigned to the current student (or the new student if changing)
    const effectiveStudentId = updates.studentId || plan.studentId;

    if (!isValidObjectId(effectiveStudentId)) {
      return res.status(400).json({ message: "Invalid studentId" });
    }

    const student = await Student.findById(effectiveStudentId).select(
      "fullName name assignedTeacher assignedTeacherId assignedTeacher teacherId"
    );
    if (!student) return res.status(404).json({ message: "Student not found" });

    if (!ensureStudentAssignedToTeacher(student, req.user._id)) {
      return res.status(403).json({ message: "Access denied: student is not assigned to you" });
    }

    // Academic year rule (if updating)
    if (updates.academicYear) {
      if (!isValidAcademicYear(updates.academicYear)) {
        return res.status(400).json({ message: "academicYear must be like 2025/2026" });
      }
    }

    // Date rules using final values (existing + updates)
    const finalStartDate = updates.startDate || plan.startDate;
    const finalEndDate = updates.endDate || plan.endDate;

    // Only enforce "no past start date" when the user is actually setting a
    // NEW start date that differs from the one already saved.  The frontend
    // always sends the current startDate in the payload, so checking mere
    // presence of updates.startDate would incorrectly block edits on plans
    // whose start date is already in the past.
    const incomingStart  = updates.startDate ? startOfDay(updates.startDate) : null;
    const existingStart  = startOfDay(plan.startDate);
    const startDateChanged =
      incomingStart !== null &&
      existingStart !== null &&
      incomingStart.getTime() !== existingStart.getTime();

    // Once a plan is ACTIVE its start date is locked.
    if (startDateChanged && plan.planStatus === "ACTIVE") {
      return res.status(400).json({ message: "Start date cannot be changed after the plan is activated." });
    }

    const dateErr = validatePlanDates(finalStartDate, finalEndDate, {
      enforceStartNotPast: startDateChanged,
    });
    if (dateErr) return res.status(400).json({ message: dateErr });

    // Status transition rule (if updating)
    if (updates.planStatus) {
      if (!isValidStatusTransition(plan.planStatus, updates.planStatus)) {
        return res.status(400).json({
          message: `Invalid status transition: ${plan.planStatus} -> ${updates.planStatus}`,
        });
      }
    }

    // Goals rule (if updating goals)
    if (updates.goals) {
      const goalErr = validateGoals(updates.goals, finalStartDate, finalEndDate);
      if (goalErr) return res.status(400).json({ message: goalErr });

      updates.goals = buildUpdatedGoalsOptionB(plan.goals || [], updates.goals);
    }

    const finalPlanStatus = updates.planStatus || plan.planStatus;
    const finalGoals = updates.goals || plan.goals;
    const activePlanErr = validateActivePlanRules({
      planStatus: finalPlanStatus,
      goals: finalGoals,
      startDate: finalStartDate,
    });
    if (activePlanErr) return res.status(400).json({ message: activePlanErr });

    // studentId change rule + snapshot refresh
    if (updates.studentId) {
      updates.studentName = student.fullName || student.name || "Unknown Student";
    }

    Object.assign(plan, updates);
    syncPlanGoalProgressFields(plan);
    await plan.save();

    return successResponse(res, 200, "IEP Plan updated", plan);
  } catch (err) {
    next(err);
  }
};

/* -------------------------------------------------------
   DELETE PLAN (Soft delete)
   DELETE /api/iep-plans/:id
   TEACHER only, only own plan
-------------------------------------------------------- */
export const deleteIEPPlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) return res.status(400).json({ message: "Invalid id" });

    const plan = await IEPPlan.findById(id);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    plan.isActive = false;
    await plan.save();

    await StudentActivity.updateMany(
      { iepId: id, isActive: { $ne: false } },
      {
        $set: {
          isActive: false,
          unassignedAt: new Date(),
          unassignedByTeacherId: req.user._id,
        },
      }
    );

    return successResponse(res, 200, "IEP Plan archived with linked activities", { id });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
};

export const deleteIEPPlanPermanent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) return res.status(400).json({ message: "Invalid id" });

    const plan = await IEPPlan.findById(id);
    if (!plan) return res.status(404).json({ message: "IEP Plan not found" });

    await StudentActivity.deleteMany({ iepId: id });
    await IEPPlan.findByIdAndDelete(id);

    return successResponse(res, 200, "IEP Plan permanently deleted", { id });
  } catch (err) {
    next(err);
  }
};

export {
  isValidAcademicYear,
  validatePlanDates,
  validateGoals,
  validateActivePlanRules,
  applyGoalAutoFields,
  buildUpdatedGoalsOptionB,
};
