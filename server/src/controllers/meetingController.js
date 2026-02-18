import Meeting from "../models/meetingModel.js";
import Student from "../models/studentModel.js";


// helper: compute list category status as you described
const computeListStatus = (meeting) => {
  if (meeting.status === "CANCELLED") return "CANCELLED";
  const now = new Date();
  return new Date(meeting.endAt) <= now ? "COMPLETED" : "UPCOMING";
};

const canAccessMeeting = async (reqUser, meeting) => {
  const isAdmin = reqUser.role === "ADMIN";
  if (isAdmin) return true;

  if (reqUser.role === "PARENT") {
    return meeting.parentUsers.some((id) => id.equals(reqUser._id));
  }

  if (reqUser.role === "TEACHER") {
    // Teacher can access if:
    // 1) created by them OR
    // 2) at least one meeting student is assigned to them
    if (meeting.createdBy.equals(reqUser._id)) return true;

    const count = await Student.countDocuments({
      _id: { $in: meeting.students },
      assignedTeacher: reqUser._id,
    });
    return count > 0;
  }

  return false;
};

// CREATE (ADMIN/TEACHER)
export const createMeeting = async (req, res, next) => {
  try {
    const {
      students,
      title,
      meetingType,
      objectives,
      startAt,
      endAt,
      platform,
      meetingLink,
      agendaNotes,
      reminderOption,
    } = req.body;

    // ✅ ADMIN & TEACHER can select any students (IDs list)
    const studentDocs = await Student.find({ _id: { $in: students } });

    if (!studentDocs.length) {
      res.status(400);
      throw new Error("No valid students selected");
    }

    // Auto include related parents
    const parentUserIds = [
      ...new Set(
        studentDocs.map((s) => s.parentInfo?.parentUser?.toString()).filter(Boolean)
      ),
    ];

    const meeting = await Meeting.create({
      title,
      meetingType,
      objectives: objectives || "",
      createdBy: req.user._id,
      students: studentDocs.map((s) => s._id),
      parentUsers: parentUserIds,
      startAt,
      endAt,
      platform,
      meetingLink: meetingLink || "",
      agendaNotes: agendaNotes || "",
      reminderOption: reminderOption || "NONE",
      status: "UPCOMING",
    });

    res
      .status(201)
      .json({ ...meeting.toObject(), listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};


// LIST (ADMIN/TEACHER/PARENT) with search + filters + category status
export const listMeetings = async (req, res, next) => {
  try {
    const { q, meetingType, listStatus } = req.query;

    const filter = {};

    // role-based filter
    if (req.user.role === "PARENT") {
      filter.parentUsers = req.user._id;
    }

    if (req.user.role === "TEACHER") {
      // teacher sees:
      // - meetings they created OR meetings involving their students
      const myStudentIds = await Student.find({ assignedTeacher: req.user._id }).distinct("_id");
      filter.$or = [{ createdBy: req.user._id }, { students: { $in: myStudentIds } }];
    }

    if (meetingType) filter.meetingType = meetingType;

    // text search
    if (q) filter.$text = { $search: q };

    const meetings = await Meeting.find(filter)
      .sort({ startAt: 1 })
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher parentInfo")
      .populate("parentUsers", "fullName email username phone");

    // categorize based on your rules
    let items = meetings.map((m) => ({ ...m.toObject(), listStatus: computeListStatus(m) }));

    if (listStatus) {
      items = items.filter((m) => m.listStatus === listStatus);
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// GET ONE (ADMIN/TEACHER/PARENT) + participants preview
export const getMeetingById = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher parentInfo")
      .populate("parentUsers", "fullName email username phone");

    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    const ok = await canAccessMeeting(req.user, meeting);
    if (!ok) {
      res.status(403);
      throw new Error("Forbidden");
    }

    // participants preview (students + their parents + their assigned teacher)
    const studentIds = meeting.students.map((s) => s._id);
    const studentDocs = await Student.find({ _id: { $in: studentIds } })
      .populate("assignedTeacher", "fullName email username")
      .populate("parentInfo.parentUser", "fullName email username phone username");

    const participantsPreview = studentDocs.map((s) => ({
      student: { id: s._id, studentCode: s.studentCode, fullName: s.fullName },
      parent: s.parentInfo?.parentUser
        ? {
            id: s.parentInfo.parentUser._id,
            fullName: s.parentInfo.parentUser.fullName,
            email: s.parentInfo.parentUser.email,
            phone: s.parentInfo.parentUser.phone,
            username: s.parentInfo.parentUser.username,
          }
        : null,
      teacher: s.assignedTeacher
        ? {
            id: s.assignedTeacher._id,
            fullName: s.assignedTeacher.fullName,
            email: s.assignedTeacher.email,
            username: s.assignedTeacher.username,
          }
        : null,
    }));

    res.json({ ...meeting.toObject(), listStatus: computeListStatus(meeting), participantsPreview });
  } catch (err) {
    next(err);
  }
};

// UPDATE (ADMIN/TEACHER)
export const updateMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    // Access: admin always, teacher only if can access
    const ok = await canAccessMeeting(req.user, meeting);
    if (!ok || req.user.role === "PARENT") {
      res.status(403);
      throw new Error("Forbidden");
    }

    // if already cancelled, block edits (except you can choose to allow)
    if (meeting.status === "CANCELLED") {
      res.status(400);
      throw new Error("Cancelled meeting cannot be updated");
    }

    const updatable = [
      "title",
      "meetingType",
      "objectives",
      "startAt",
      "endAt",
      "platform",
      "meetingLink",
      "agendaNotes",
      "reminderOption",
    ];

    updatable.forEach((k) => {
      if (req.body[k] !== undefined) meeting[k] = req.body[k];
    });

    await meeting.save();

    res.json({ ...meeting.toObject(), listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};

// CANCEL (ADMIN/TEACHER) - cancelReason required only here
export const cancelMeeting = async (req, res, next) => {
  try {
    const { cancelReason } = req.body;

    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    const ok = await canAccessMeeting(req.user, meeting);
    if (!ok || req.user.role === "PARENT") {
      res.status(403);
      throw new Error("Forbidden");
    }

    if (!cancelReason || !cancelReason.trim()) {
      res.status(400);
      throw new Error("Cancel reason is required");
    }

    meeting.status = "CANCELLED";
    meeting.cancelReason = cancelReason.trim();
    meeting.cancelledAt = new Date();

    await meeting.save();

    res.json({ message: "Meeting cancelled ✅", meeting: { ...meeting.toObject(), listStatus: computeListStatus(meeting) } });
  } catch (err) {
    next(err);
  }
};

// DELETE (ADMIN/TEACHER)
export const deleteMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    const ok = await canAccessMeeting(req.user, meeting);
    if (!ok || req.user.role === "PARENT") {
      res.status(403);
      throw new Error("Forbidden");
    }

    await meeting.deleteOne();

    res.json({ message: "Meeting deleted ✅" });
  } catch (err) {
    next(err);
  }
};
