import Meeting from "../models/meetingModel.js";
import Student from "../models/studentModel.js";

// ------------------------
// Platform link validation helpers
// ------------------------
const isValidHttpUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

const hostMatches = (host, allowedHosts) => {
  const h = host.toLowerCase();
  return allowedHosts.some((a) => h === a || h.endsWith(`.${a}`));
};

const validateMeetingLinkByPlatform = (platform, link) => {
  if (!link) return; // allow empty; frontend can enforce required if you want

  if (!isValidHttpUrl(link)) {
    throw new Error("Meeting link must be a valid URL (https://...)");
  }

  const u = new URL(link);
  const host = u.hostname.toLowerCase();

  if (platform === "ZOOM") {
    if (!hostMatches(host, ["zoom.us", "zoom.com"])) {
      throw new Error("For Zoom platform, link must be from zoom.us or zoom.com");
    }
  }

  if (platform === "GOOGLE_MEET") {
    if (!hostMatches(host, ["meet.google.com"])) {
      throw new Error("For Google Meet platform, link must be from meet.google.com");
    }
  }

  if (platform === "TEAMS") {
    if (!hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"])) {
      throw new Error("For Teams platform, link must be from teams.microsoft.com");
    }
  }
};

// ------------------------
// helper: compute list category status
// ------------------------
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
    // teacher can access if created by them OR includes their assigned students
    if (meeting.createdBy.equals(reqUser._id)) return true;

    const count = await Student.countDocuments({
      _id: { $in: meeting.students },
      assignedTeacher: reqUser._id,
    });
    return count > 0;
  }

  return false;
};

// ------------------------
// CREATE (ADMIN/TEACHER)
// ------------------------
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

    // ✅ Enforce meeting types by role
    if (req.user.role === "ADMIN") {
      if (!["THERAPY", "PARENT_CONSULTATION"].includes(meetingType)) {
        res.status(400);
        throw new Error("Admin can create only Therapy or Parent Consultation");
      }
    }

    if (req.user.role === "TEACHER") {
      if (!["REVIEW", "ONLINE_TEACHING"].includes(meetingType)) {
        res.status(400);
        throw new Error("Teacher can create only Review or Online Teaching");
      }
    }

    // ✅ platform-link validation
    try {
      validateMeetingLinkByPlatform(platform, meetingLink || "");
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    let studentDocs = [];

    // ✅ FIX: handle ["ALL"] before Student.find({_id:{$in:...}})
    const isAll =
      Array.isArray(students) &&
      students.length === 1 &&
      String(students[0]).toUpperCase() === "ALL";

    if (isAll) {
      if (req.user.role !== "ADMIN") {
        res.status(403);
        throw new Error("Only ADMIN can select ALL students");
      }
      studentDocs = await Student.find();
    } else {
      if (!Array.isArray(students) || students.length === 0) {
        res.status(400);
        throw new Error("Students array required");
      }

      if (req.user.role === "TEACHER") {
        studentDocs = await Student.find({
          _id: { $in: students },
          assignedTeacher: req.user._id,
        });
      } else {
        studentDocs = await Student.find({ _id: { $in: students } });
      }
    }

    if (!studentDocs.length) {
      res.status(400);
      throw new Error("No valid students selected");
    }

    // Auto include related parents
    const parentUserIds = [
      ...new Set(
        studentDocs
          .map((s) => s.parentInfo?.parentUser?.toString())
          .filter(Boolean)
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

    res.status(201).json({
      ...meeting.toObject(),
      listStatus: computeListStatus(meeting),
    });
  } catch (err) {
    next(err);
  }
};

// ------------------------
// LIST
// ------------------------
export const listMeetings = async (req, res, next) => {
  try {
    const { q, meetingType, listStatus } = req.query;

    const filter = {};

    if (req.user.role === "PARENT") {
      filter.parentUsers = req.user._id;
    }

    if (req.user.role === "TEACHER") {
      const myStudentIds = await Student.find({
        assignedTeacher: req.user._id,
      }).distinct("_id");

      filter.$or = [{ createdBy: req.user._id }, { students: { $in: myStudentIds } }];
    }

    if (meetingType) filter.meetingType = meetingType;
    if (q) filter.$text = { $search: q };

    const meetings = await Meeting.find(filter)
      .sort({ startAt: 1 })
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher parentInfo")
      .populate("parentUsers", "fullName email username phone");

    let items = meetings.map((m) => ({
      ...m.toObject(),
      listStatus: computeListStatus(m),
    }));

    if (listStatus) items = items.filter((m) => m.listStatus === listStatus);

    res.json(items);
  } catch (err) {
    next(err);
  }
};

// ------------------------
// GET ONE
// ------------------------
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

    res.json({
      ...meeting.toObject(),
      listStatus: computeListStatus(meeting),
      participantsPreview,
    });
  } catch (err) {
    next(err);
  }
};

// ------------------------
// UPDATE (ADMIN/TEACHER)
// ------------------------
export const updateMeeting = async (req, res, next) => {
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

    if (meeting.status === "CANCELLED") {
      res.status(400);
      throw new Error("Cancelled meeting cannot be updated");
    }

    // ✅ validate platform/link using new values (IMPORTANT)
    const newPlatform = req.body.platform ?? meeting.platform;
    const newLink = req.body.meetingLink ?? meeting.meetingLink;

    try {
      validateMeetingLinkByPlatform(newPlatform, newLink || "");
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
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

// ------------------------
// CANCEL
// ------------------------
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

    res.json({
      message: "Meeting cancelled ✅",
      meeting: { ...meeting.toObject(), listStatus: computeListStatus(meeting) },
    });
  } catch (err) {
    next(err);
  }
};

// ------------------------
// DELETE
// ------------------------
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
