import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";
import { successResponse } from "../utils/response.js";
import { calcProgressPercent, calcGoalStatus } from "../utils/iepProgress.js";

// Validation helper
const validateGoals = (goals = []) => {
  for (const g of goals) {
    if (g.targetValue <= g.baselineValue) {
      return "Each goal must have targetValue > baselineValue";
    }
  }
  return null;
};

/**
 * ✅ NEW: get plans for selected students (teacher only)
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

    // ✅ teacher only sees plans created by them, only for those studentIds
    const plans = await IEPPlan.find({
      createdByTeacherId: req.user._id,
      studentId: { $in: ids },
      isActive: true,
    })
      .select(
        "planTitle studentId studentName academicYear planStatus startDate endDate createdAt"
      )
      .sort({ createdAt: -1 });

    // ✅ group by studentId for easy UI usage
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


// ✅ CREATE PLAN
// POST /api/iep-plans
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
      parentHomeSupport = [],
    } = req.body;

    if (!planTitle || !studentId || !academicYear || !startDate || !endDate) {
      return res.status(400).json({ message: "planTitle, studentId, academicYear, startDate, endDate are required" });
    }

    if (new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ message: "startDate must be before endDate" });
    }

    const goalErr = validateGoals(goals);
    if (goalErr) return res.status(400).json({ message: goalErr });

    // Get studentName snapshot
    const student = await Student.findById(studentId).select("fullName name");
    if (!student) return res.status(404).json({ message: "Student not found" });

    const studentName = student.fullName || student.name || "Unknown Student";

    // AUTO calculate goal fields
    const goalsWithAuto = goals.map((g) => {
      const currentValue = g.currentValue ?? g.baselineValue;
      const progressPercent = calcProgressPercent(g.baselineValue, g.targetValue, currentValue);
      const goalStatus = calcGoalStatus(progressPercent);

      return { ...g, currentValue, progressPercent, goalStatus };
    });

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
      parentHomeSupport,

      createdByTeacherId: req.user._id,
      isActive: true,
    });

    return successResponse(res, 201, "IEP Plan created", plan);
  } catch (err) {
    next(err);
  }
};

// ✅ READ ALL (Teacher's plans)
// GET /api/iep-plans
export const getIEPPlans = async (req, res, next) => {
  try {
    const { studentId, status } = req.query;

    const filter = { createdByTeacherId: req.user._id, isActive: true };
    if (studentId) filter.studentId = studentId;
    if (status) filter.planStatus = status;

    const plans = await IEPPlan.find(filter).sort({ createdAt: -1 });
    return successResponse(res, 200, "IEP Plans fetched", plans);
  } catch (err) {
    next(err);
  }
};

// ✅ READ ONE
// GET /api/iep-plans/:id
export const getIEPPlanById = async (req, res, next) => {
  try {
    const plan = await IEPPlan.findById(req.params.id);
    if (!plan || !plan.isActive) {
      return res.status(404).json({ message: "IEP Plan not found" });
    }

    // 👩‍🏫 TEACHER can view only plans they created
    if (req.user.role === "TEACHER") {
      if (String(plan.createdByTeacherId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied" });
      }
      return successResponse(res, 200, "IEP Plan fetched", plan);
    }

    // 👨‍👩‍👧 PARENT can view only their child's plan
    if (req.user.role === "PARENT") {
      // Student must have parentId field
      const student = await Student.findById(plan.studentId).select("parentId");
      if (!student) return res.status(404).json({ message: "Student not found" });

      if (String(student.parentId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Access denied (not your child)" });
      }

      return successResponse(res, 200, "IEP Plan fetched", plan);
    }

    return res.status(403).json({ message: "Access denied" });
  } catch (err) {
    next(err);
  }
};

// ✅ UPDATE PLAN
// PUT /api/iep-plans/:id
export const updateIEPPlan = async (req, res, next) => {
  try {
    const plan = await IEPPlan.findById(req.params.id);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const updates = req.body;

    if (updates.startDate && updates.endDate) {
      if (new Date(updates.startDate) > new Date(updates.endDate)) {
        return res.status(400).json({ message: "startDate must be before endDate" });
      }
    }

    if (updates.goals) {
      const goalErr = validateGoals(updates.goals);
      if (goalErr) return res.status(400).json({ message: goalErr });

      // recalc auto values
      updates.goals = updates.goals.map((g) => {
        const currentValue = g.currentValue ?? g.baselineValue;
        const progressPercent = calcProgressPercent(g.baselineValue, g.targetValue, currentValue);
        const goalStatus = calcGoalStatus(progressPercent);
        return { ...g, currentValue, progressPercent, goalStatus };
      });
    }

    // if studentId updated -> refresh snapshot name
    if (updates.studentId) {
      const student = await Student.findById(updates.studentId).select("fullName name");
      if (!student) return res.status(404).json({ message: "Student not found" });
      updates.studentName = student.fullName || student.name || "Unknown Student";
    }

    Object.assign(plan, updates);
    await plan.save();

    return successResponse(res, 200, "IEP Plan updated", plan);
  } catch (err) {
    next(err);
  }
};

// ✅ DELETE PLAN (Soft delete recommended)
// DELETE /api/iep-plans/:id
export const deleteIEPPlan = async (req, res, next) => {
  try {
    const plan = await IEPPlan.findById(req.params.id);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    plan.isActive = false;
    await plan.save();

    return successResponse(res, 200, "IEP Plan deleted (soft)", { id: plan._id });
  } catch (err) {
    next(err);
  }
};
