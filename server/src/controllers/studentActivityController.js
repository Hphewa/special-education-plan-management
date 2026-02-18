import StudentActivity from "../models/studentActivityModel.js"; // Connects to MongoDB collection StudentActivity.
import Activity from "../models/activityModel.js"; // Connects to MongoDB collection Activity.
import { successResponse } from "../utils/response.js"; // Helper to send consistent JSON output.
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js"; // Helper to upload file buffer to Cloudinary and get URL.

// POST /api/student-activities/assign-to-iep
// When teacher chooses an Activity and assigns it to a student in an IEP plan
export const assignToIEP = async (req, res, next) => {
  try {
    const { iepId, studentId, activityId, dueDate } = req.body;

    if (!iepId || !studentId || !activityId || !dueDate) {
      return res.status(400).json({ message: "iepId, studentId, activityId, dueDate are required" });
    }

    // ensure activity exists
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
// Teacher/parent wants to see “all activities assigned under this IEP plan”.
export const getByIEP = async (req, res, next) => {
  try {
    const { iepId } = req.params;

    const items = await StudentActivity.find({ iepId })
      .populate("activityId") //Populate replaces it with full object from Activity collection: "activityId": { "_id": "...", "title": "...", "type": "...", ... }
      .sort({ createdAt: -1 });

    return successResponse(res, 200, "IEP activities fetched", items);
  } catch (err) {
    next(err);
  }
};

// GET /api/student-activities/teacher/:teacherId?status=&studentId=
// Teacher wants to see activities they assigned:
export const getTeacherAssigned = async (req, res, next) => {
  try {
    const { status, studentId } = req.query;

    const filter = { assignedByTeacherId: req.params.teacherId };
    if (status) filter.status = status;
    if (studentId) filter.studentId = studentId;
//Populate replaces it with full object from Activity collection: "activityId": { "_id": "...", "title": "...", "type": "...", ... }
    const items = await StudentActivity.find(filter).populate("activityId").sort({ createdAt: -1 });
    return successResponse(res, 200, "Teacher assignments fetched", items);
  } catch (err) {
    next(err);
  }
};

// GET /api/student-activities/parent/:parentId
// NOTE: later you can enforce parent->child ownership. For now, just return by student's parent relation if you have it.
//Parent should see assignments for their child(ren).


// GET /api/student-activities/parent/:parentId?status=&iepId=&page=&limit=
export const getParentAssignments = async (req, res, next) => {
  try {
    const { parentId } = req.params;
    const { status, iepId, page = 1, limit = 20 } = req.query;

    // 1) Find students belonging to this parent
    const students = await Student.find({ "parentInfo.parentUser": parentId }).select("_id");

    const studentIds = students.map((s) => s._id);

    // if parent has no students
    if (studentIds.length === 0) {
      return successResponse(res, 200, "No students found for this parent", {
        items: [],
        total: 0,
        page: Number(page),
        limit: Number(limit),
        pages: 0,
      });
    }

    // 2) Build filter for StudentActivity
    const filter = { studentId: { $in: studentIds } };
    if (status) filter.status = status;
    if (iepId) filter.iepId = iepId;

    const skip = (Number(page) - 1) * Number(limit);

    // 3) Fetch assignments + total count
    const [items, total] = await Promise.all([
      StudentActivity.find(filter)
        .populate("activityId") // gives resources, quiz, title, etc.
        .populate("studentId", "fullName studentCode") // optional: show student name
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
// For PRACTICE type activities: parent/student just “tick done”.
export const tickDone = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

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

    const activity = item.activityId;
    if (!activity || activity.type !== "QUIZ") return res.status(400).json({ message: "Not a quiz activity" });

    const questions = activity.quiz?.questions || [];
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      return res.status(400).json({ message: "Answers length must match questions length" });
    }

    let score = 0;
    questions.forEach((q, idx) => {
      // single-answer marking (if you want multi-correct, handle arrays)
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

// POST /api/student-activities/:id/submit (Upload Submission Activity)  + Cloudinary
export const submitWork = async (req, res, next) => {
  try {
    const item = await StudentActivity.findById(req.params.id).populate("activityId");
    if (!item) return res.status(404).json({ message: "StudentActivity not found" });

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
