// iepPlanController.js

import mongoose from "mongoose";
import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";
import StudentActivity from "../models/studentActivityModel.js";
import { successResponse } from "../utils/response.js";
import { calcProgressPercent, calcGoalStatus } from "../utils/iepProgress.js";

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

const validatePlanDates = (startDate, endDate) => {
  const s = new Date(startDate);
  const e = new Date(endDate);

  if (isNaN(s.getTime()) || isNaN(e.getTime())) return "Please enter valid start and end dates.";
  if (s > e) return "The start date must be before the end date.";

  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  if (s < oneYearAgo) return "The start date is too far in the past.";

  return null;
};

const isValidStatusTransition = (current, next) => {
  const order = ["DRAFT", "ACTIVE", "CLOSED"];
  return order.indexOf(next) >= order.indexOf(current);
};

const validateGoals = (goals = []) => {
  for (const g of goals) {
    if (g.targetValue <= g.baselineValue) {
      return "Each goal must have a target value greater than the starting value.";
    }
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
      throw new Error("Please select at least one student.");
    }

    const ids = String(studentIds)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    if (!ids.length) {
      res.status(400);
      throw new Error("Please select at least one student.");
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
        message: "Please complete the plan title, student, academic year, start date, and end date.",
      });
    }

    if (!isValidObjectId(studentId)) {
      return res.status(400).json({ message: "The selected student is not valid." });
    }

    if (!isValidAcademicYear(academicYear)) {
      return res.status(400).json({ message: "Please enter the academic year in the format 2025/2026." });
    }

    const dateErr = validatePlanDates(startDate, endDate);
    if (dateErr) return res.status(400).json({ message: dateErr });

    if (planStatus === "ACTIVE" && dateErr) {
      return res.status(400).json({ message: "This plan cannot be made active with invalid dates." });
    }

    const goalErr = validateGoals(goals);
    if (goalErr) return res.status(400).json({ message: goalErr });

    // Fetch student and validate teacher assignment
    const student = await Student.findById(studentId).select(
      "fullName name assignedTeacher assignedTeacherId assignedTeacher teacherId"
    );
    if (!student) return res.status(404).json({ message: "We couldn't find that student." });

    if (!ensureStudentAssignedToTeacher(student, req.user._id)) {
      return res.status(403).json({ message: "You do not have permission to manage this student's plan." });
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

    const filter = { isActive: true };

    if (req.user.role === "TEACHER") {
      filter.createdByTeacherId = req.user._id;
    } else if (req.user.role === "ADMIN") {
      // admin sees all, no extra filter
    } else if (req.user.role === "PARENT") {
      const studentDocs = await Student.find(buildParentStudentFilter(req.user._id)).select("_id");
      const studentIds = studentDocs.map((doc) => doc._id);

      if (studentIds.length === 0) {
        return successResponse(res, 200, "IEP Plans fetched", []);
      }

      filter.studentId = { $in: studentIds };
      // Parent can open only ACTIVE plans; keep list consistent with getIEPPlanById rules.
      filter.planStatus = "ACTIVE";
    } else {
      return res.status(403).json({ message: "You do not have permission to do that." });
    }

    if (studentId) {
      if (!isValidObjectId(studentId)) return res.status(400).json({ message: "The selected student is not valid." });
      if (req.user.role === "PARENT") {
        const ownsStudent = await Student.exists({
          _id: studentId,
          ...buildParentStudentFilter(req.user._id),
        });

        if (!ownsStudent) {
          return res.status(403).json({ message: "You do not have permission to view this student's plan." });
        }
      }

      filter.studentId = studentId;
    }

    if (status) {
      if (req.user.role === "PARENT" && status !== "ACTIVE") {
        return res.status(403).json({ message: "Parents can only view active plans." });
      }
      filter.planStatus = status;
    }

    const plans = await IEPPlan.find(filter).sort({ createdAt: -1 });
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

    if (!isValidObjectId(id)) return res.status(400).json({ message: "The selected plan is not valid." });

    const plan = await IEPPlan.findById(id);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "We couldn't find that IEP plan." });

    if (req.user.role === "ADMIN") {
      return successResponse(res, 200, "IEP Plan fetched", plan);
    }

    if (req.user.role === "TEACHER") {
      if (String(plan.createdByTeacherId) !== String(req.user._id)) {
        return res.status(403).json({ message: "You do not have permission to do that." });
      }
      return successResponse(res, 200, "IEP Plan fetched", plan);
    }

 if (req.user.role === "PARENT") {
  const student = await Student.findById(plan.studentId).select("parentId parentInfo");
  if (!student) return res.status(404).json({ message: "We couldn't find that student." });

  const parentIdFromStudent = student.parentId || student.parentInfo?.parentUser || null;

  if (String(parentIdFromStudent) !== String(req.user._id)) {
    return res.status(403).json({ message: "You do not have permission to view this student's plan." });
  }

  
  if (plan.planStatus !== "ACTIVE") {
    return res.status(403).json({ message: "This plan will be available once the teacher makes it active." });
  }

  //  NEW: translate based on requested language
  const lang = (req.lang || "en").toLowerCase();
  const translatedPlan = await translateIEPPlanForParent(plan, lang);

  return successResponse(res, 200, "IEP Plan fetched", translatedPlan);
}

    return res.status(403).json({ message: "You do not have permission to do that." });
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
      return res.status(400).json({ message: "The selected plan is not valid." });
    }

    const plan = await IEPPlan.findById(id);
    if (!plan || !plan.isActive) {
      return res.status(404).json({ message: "We couldn't find that IEP plan." });
    }

    // Ownership rule (teacher only their own plan)
    if (String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You do not have permission to do that." });
    }

    // Closed plan cannot be updated
    if (plan.planStatus === "CLOSED") {
      return res.status(400).json({ message: "This plan cannot be updated because it is closed." });
    }

    const updates = req.body;

    //  Block teacher manual editing of system-controlled fields
    if (updates.goals) {
      updates.goals = updates.goals.map((g) => {
        const { currentValue, progressPercent, goalStatus, ...safeGoal } = g;
        return safeGoal;
      });
    }

    // Validate teacher still assigned to the current student (or the new student if changing)
    const effectiveStudentId = updates.studentId || plan.studentId;

    if (!isValidObjectId(effectiveStudentId)) {
      return res.status(400).json({ message: "The selected student is not valid." });
    }

    const student = await Student.findById(effectiveStudentId).select(
      "fullName name assignedTeacher assignedTeacherId assignedTeacher teacherId"
    );
    if (!student) return res.status(404).json({ message: "We couldn't find that student." });

    if (!ensureStudentAssignedToTeacher(student, req.user._id)) {
      return res.status(403).json({ message: "You do not have permission to manage this student's plan." });
    }

    // Academic year rule (if updating)
    if (updates.academicYear) {
      if (!isValidAcademicYear(updates.academicYear)) {
        return res.status(400).json({ message: "Please enter the academic year in the format 2025/2026." });
      }
    }

    // Date rules using final values (existing + updates)
    const finalStartDate = updates.startDate || plan.startDate;
    const finalEndDate = updates.endDate || plan.endDate;

    const dateErr = validatePlanDates(finalStartDate, finalEndDate);
    if (dateErr) return res.status(400).json({ message: dateErr });

    // Status transition rule (if updating)
    if (updates.planStatus) {
      if (!isValidStatusTransition(plan.planStatus, updates.planStatus)) {
        return res.status(400).json({
          message: "This plan cannot be changed to the selected status.",
        });
      }

      //  EXTRA PROFESSIONAL RULE: Only allow ACTIVE if plan is ready
      if (updates.planStatus === "ACTIVE") {
        const finalGoals = updates.goals || plan.goals;

        if (!finalGoals || finalGoals.length === 0) {
          return res.status(400).json({
            message: "Please add at least one goal before making this plan active.",
          });
        }

        // Must not activate before startDate
        if (new Date(finalStartDate) > new Date()) {
          return res.status(400).json({
            message: "This plan cannot be made active before its start date.",
          });
        }
      }
    }

    // Goals rule (if updating goals)
    if (updates.goals) {
      const goalErr = validateGoals(updates.goals);
      if (goalErr) return res.status(400).json({ message: goalErr });

      updates.goals = applyGoalAutoFields(updates.goals);
    }

    // studentId change rule + snapshot refresh
    if (updates.studentId) {
      updates.studentName = student.fullName || student.name || "Unknown Student";
    }

    Object.assign(plan, updates);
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

    if (!isValidObjectId(id)) return res.status(400).json({ message: "The selected plan is not valid." });

    const plan = await IEPPlan.findById(id);
    if (!plan) return res.status(404).json({ message: "We couldn't find that IEP plan." });

    if (String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You do not have permission to do that." });
    }

    // delete all assigned activities linked to this plan
    await StudentActivity.deleteMany({ iepId: id });

    //  delete the plan
    await IEPPlan.findByIdAndDelete(id);

    return successResponse(res, 200, "IEP Plan + assigned activities permanently deleted", { id });
  } catch (err) {
    next(err);
  }
};
