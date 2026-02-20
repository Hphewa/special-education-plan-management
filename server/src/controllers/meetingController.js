import Meeting from "../models/meetingModel.js";
import Student from "../models/studentModel.js";
import IEPPlan from "../models/iepPlanModel.js";

// ------------------------
// Platform link validation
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
  if (!link) return; // allow empty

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
// Time validation
// ------------------------
const validateTimeRange = (startAt, endAt) => {
  const s = new Date(startAt);
  const e = new Date(endAt);

  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    throw new Error("startAt and endAt must be valid ISO date strings");
  }
  if (e <= s) {
    throw new Error("endAt must be after startAt");
  }
};

// ------------------------
// Meeting type rules by role
// ------------------------
const validateMeetingTypeByRole = (role, meetingType) => {
  if (role === "ADMIN") {
    if (!["THERAPY", "PARENT_CONSULTATION"].includes(meetingType)) {
      throw new Error("Admin can create/update only Therapy or Parent Consultation");
    }
  }

  if (role === "TEACHER") {
    if (!["REVIEW", "ONLINE_TEACHING"].includes(meetingType)) {
      throw new Error("Teacher can create/update only Review or Online Teaching");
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
  if (reqUser.role === "ADMIN") return true;

  if (reqUser.role === "PARENT") {
    return meeting.parentUsers.some((id) => id.equals(reqUser._id));
  }

  if (reqUser.role === "TEACHER") {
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

    // ✅ meetingType restriction by role
    try {
      validateMeetingTypeByRole(req.user.role, meetingType);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // ✅ validate time
    try {
      validateTimeRange(startAt, endAt);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // ✅ validate platform + meetingLink domain
    try {
      validateMeetingLinkByPlatform(platform, meetingLink || "");
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // ✅ FIX: handle ["ALL"] BEFORE any _id $in query
    const isAll =
      Array.isArray(students) &&
      students.length === 1 &&
      String(students[0]).toUpperCase() === "ALL";

    let studentDocs = [];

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
        // teacher can only choose assigned students
        studentDocs = await Student.find({
          _id: { $in: students },
          assignedTeacher: req.user._id,
        });
      } else {
        // admin can pick any explicit student ids (but in your UI admin uses ALL)
        studentDocs = await Student.find({ _id: { $in: students } });
      }
    }

    if (!studentDocs.length) {
      res.status(400);
      throw new Error("No valid students selected");
    }

    // auto include parents for selected students
    const parentUserIds = [
      ...new Set(
        studentDocs
          .map((s) => s.parentInfo?.parentUser?.toString())
          .filter(Boolean)
      ),
    ];

    // ✅ REVIEW meeting: validate reviewLinks (teacher plans only)
    let reviewLinks = [];
    if (meetingType === "REVIEW") {
      const inputLinks = Array.isArray(req.body.reviewLinks) ? req.body.reviewLinks : [];
      const selectedStudentIds = studentDocs.map((s) => String(s._id));
      const newLinks = [];

      for (const link of inputLinks) {
        if (!link?.studentId) continue;

        const sid = String(link.studentId);

        if (!selectedStudentIds.includes(sid)) {
          res.status(400);
          throw new Error("reviewLinks contains student not in meeting students list");
        }

        const planIds = Array.isArray(link.iepPlanIds) ? link.iepPlanIds : [];

        // teacher restriction: only their plans for that student
        if (req.user.role === "TEACHER" && planIds.length > 0) {
          const count = await IEPPlan.countDocuments({
            _id: { $in: planIds },
            createdByTeacherId: req.user._id,
            studentId: sid,
            isActive: true,
          });

          if (count !== planIds.length) {
            res.status(403);
            throw new Error("One or more selected plans are not allowed for this teacher/student");
          }
        }

        newLinks.push({ studentId: sid, iepPlanIds: planIds });
      }

      reviewLinks = newLinks;
    }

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
      reviewLinks,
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
      const myStudentIds = await Student.find({ assignedTeacher: req.user._id }).distinct("_id");
      filter.$or = [{ createdBy: req.user._id }, { students: { $in: myStudentIds } }];
    }

    if (meetingType) filter.meetingType = meetingType;
    if (q) filter.$text = { $search: q };

    const meetings = await Meeting.find(filter)
      .sort({ startAt: 1 })
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher parentInfo")
      .populate("parentUsers", "fullName email username phone");

    let items = meetings.map((m) => ({ ...m.toObject(), listStatus: computeListStatus(m) }));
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
      .populate("parentUsers", "fullName email username phone")
      .populate(
        "reviewLinks.iepPlanIds",
        "planTitle planStatus academicYear startDate endDate studentId studentName createdByTeacherId"
      );

    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    const ok = await canAccessMeeting(req.user, meeting);
    if (!ok) {
      res.status(403);
      throw new Error("Forbidden");
    }

    // participants preview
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

/// ------------------------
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

    // final values (new or old)
    const newMeetingType = req.body.meetingType ?? meeting.meetingType;
    const newPlatform = req.body.platform ?? meeting.platform;
    const newLink = req.body.meetingLink ?? meeting.meetingLink;
    const newStartAt = req.body.startAt ?? meeting.startAt;
    const newEndAt = req.body.endAt ?? meeting.endAt;

    // ✅ enforce role rules on update too
    try {
      validateMeetingTypeByRole(req.user.role, newMeetingType);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // ✅ validate final time range
    try {
      validateTimeRange(newStartAt, newEndAt);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // ✅ NEW: block past startAt on update (only if dates changed)
    // Reason: Admin/Teacher should not set meeting startAt in the past.
    const finalStart = new Date(req.body.startAt ?? meeting.startAt);
    const finalEnd = new Date(req.body.endAt ?? meeting.endAt);
    const now = new Date();

    if (("startAt" in req.body) || ("endAt" in req.body)) {
      if (isNaN(finalStart.getTime()) || isNaN(finalEnd.getTime())) {
        res.status(400);
        throw new Error("Invalid startAt or endAt date");
      }

      if (finalStart < now) {
        res.status(400);
        throw new Error("startAt cannot be in the past");
      }

      // (endAt > startAt is already enforced by validateTimeRange above,
      // but we keep this rule here too because you requested this exact validation)
      if (finalEnd <= finalStart) {
        res.status(400);
        throw new Error("endAt must be after startAt");
      }
    }

    // ✅ validate final platform/link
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

    // ✅ NEW: reset reminder flags when schedule/reminder option changes
    // Reason: If you change startAt OR reminderOption, the old reminder becomes invalid.
    // Without resetting, cron job won't send the new reminder because reminderSent is already true.
    const shouldResetReminder =
      ("startAt" in req.body) || ("reminderOption" in req.body);

    if (shouldResetReminder) {
      meeting.reminderSent = false;
      meeting.reminderSentAt = null;
    }

    // ✅ reviewLinks handling
    if (req.body.reviewLinks && newMeetingType === "REVIEW") {
      const inputLinks = Array.isArray(req.body.reviewLinks) ? req.body.reviewLinks : [];
      const meetingStudentIds = meeting.students.map((id) => String(id));
      const newLinks = [];

      for (const link of inputLinks) {
        if (!link?.studentId) continue;

        const sid = String(link.studentId);

        if (!meetingStudentIds.includes(sid)) {
          res.status(400);
          throw new Error("reviewLinks contains student not in meeting students list");
        }

        const planIds = Array.isArray(link.iepPlanIds) ? link.iepPlanIds : [];

        if (req.user.role === "TEACHER" && planIds.length > 0) {
          const count = await IEPPlan.countDocuments({
            _id: { $in: planIds },
            createdByTeacherId: req.user._id,
            studentId: sid,
            isActive: true,
          });

          if (count !== planIds.length) {
            res.status(403);
            throw new Error("One or more selected plans are not allowed for this teacher/student");
          }
        }

        newLinks.push({ studentId: sid, iepPlanIds: planIds });
      }

      meeting.reviewLinks = newLinks;
    }

    // if not REVIEW, keep reviewLinks empty
    if (newMeetingType !== "REVIEW") {
      meeting.reviewLinks = [];
    }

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
// ✅ PARENT: dashboard/overview (parent + children + meetings)
// GET /api/meetings/my/parent
export const getParentMeetingOverview = async (req, res, next) => {
  try {
    // must be PARENT (route will enforce too)
    if (req.user.role !== "PARENT") {
      res.status(403);
      throw new Error("Forbidden");
    }

    // 1) Find parent’s children
    const children = await Student.find({ "parentInfo.parentUser": req.user._id })
      .select("fullName studentCode dob gender studentClass category assignedTeacher parentInfo")
      .populate("assignedTeacher", "fullName email username");

    // If no children → still return empty arrays (no crash)
    const childIds = children.map((c) => c._id);

    // 2) Find meetings for this parent (your system already stores parentUsers in Meeting)
    const meetings = await Meeting.find({ parentUsers: req.user._id })
      .sort({ startAt: 1 })
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher")
      .lean();

    // 3) Add listStatus (same logic you used in other endpoints)
    const now = new Date();
    const meetingsWithStatus = meetings.map((m) => {
      let listStatus = "UPCOMING";
      if (m.status === "CANCELLED") listStatus = "CANCELLED";
      else if (new Date(m.endAt) <= now) listStatus = "COMPLETED";
      return { ...m, listStatus };
    });

    res.json({
      parent: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        username: req.user.username,
        phone: req.user.phone,
        role: req.user.role,
      },
      children,
      meetings: meetingsWithStatus,
    });
  } catch (err) {
    next(err);
  }
};
