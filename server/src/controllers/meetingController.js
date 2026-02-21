import Meeting from "../models/meetingModel.js";
import Student from "../models/studentModel.js";
import IEPPlan from "../models/iepPlanModel.js";

// Platform validation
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
  if (!link) return;

  if (!isValidHttpUrl(link)) {
    throw new Error("Meeting link must be a valid URL (https://...)");
  }

  const u = new URL(link);
  const host = u.hostname.toLowerCase();

  if (platform === "ZOOM" && !hostMatches(host, ["zoom.us", "zoom.com"])) {
    throw new Error("For Zoom platform, link must be from zoom.us or zoom.com");
  }

  if (platform === "GOOGLE_MEET" && !hostMatches(host, ["meet.google.com"])) {
    throw new Error("For Google Meet platform, link must be from meet.google.com");
  }

  if (
    platform === "TEAMS" &&
    !hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"])
  ) {
    throw new Error("For Teams platform, link must be from teams.microsoft.com");
  }
};

// Time validation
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

// Meeting type rules by role
const validateMeetingTypeByRole = (role, meetingType) => {
  if (role === "ADMIN") {
    if (meetingType !== "PARENT_MEETING") {
      throw new Error("ADMIN can create/update only PARENT_MEETING");
    }
  }

  if (role === "TEACHER") {
    if (
      !["REVIEW", "ONLINE_TEACHING", "THERAPY_SESSION", "PARENT_CONSULTATION"].includes(
        meetingType
      )
    ) {
      throw new Error(
        "TEACHER can create/update only REVIEW, ONLINE_TEACHING, THERAPY_SESSION, PARENT_CONSULTATION"
      );
    }
  }
};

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
    // teacher can see meetings they created OR meetings containing their assigned students
    if (meeting.createdBy.equals(reqUser._id)) return true;

    const count = await Student.countDocuments({
      _id: { $in: meeting.students },
      assignedTeacher: reqUser._id,
    });
    return count > 0;
  }

  return false;
};

// CREATE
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

    // meetingType restriction by role
    try {
      validateMeetingTypeByRole(req.user.role, meetingType);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // validate time
    try {
      validateTimeRange(startAt, endAt);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // validate meetingLink domain based on platform
    try {
      validateMeetingLinkByPlatform(platform, meetingLink || "");
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    // detect ["ALL"]
    const isAll =
      Array.isArray(students) &&
      students.length === 1 &&
      String(students[0]).toUpperCase() === "ALL";

    // ✅ ADMIN must be ALL only
    if (req.user.role === "ADMIN" && !isAll) {
      res.status(400);
      throw new Error("Admin must create meetings only for ALL students (students: ['ALL'])");
    }

    let studentDocs = [];

    if (isAll) {
      if (req.user.role !== "ADMIN") {
        res.status(403);
        throw new Error("Only ADMIN can select ALL students");
      }
      studentDocs = await Student.find();
    } else {
      // Teacher: only assigned students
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

    // auto include parents
    const parentUserIds = [
      ...new Set(
        studentDocs
          .map((s) => s.parentInfo?.parentUser?.toString())
          .filter(Boolean)
      ),
    ];

    // REVIEW meeting: reviewLinks validation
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

        // teacher can only link their own plans for that student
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
      // store actual student IDs (even if request was ["ALL"])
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

// LIST
export const listMeetings = async (req, res, next) => {
  try {
    const { q, meetingType, listStatus } = req.query;

    const filter = {};

    if (req.user.role === "PARENT") {
      filter.parentUsers = req.user._id;
    }

    if (req.user.role === "TEACHER") {
      // teacher sees meetings created by them OR meetings that include their assigned students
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

// GET ONE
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

    res.json({ ...meeting.toObject(), listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};

// UPDATE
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

    const newMeetingType = req.body.meetingType ?? meeting.meetingType;
    const newPlatform = req.body.platform ?? meeting.platform;
    const newLink = req.body.meetingLink ?? meeting.meetingLink;
    const newStartAt = req.body.startAt ?? meeting.startAt;
    const newEndAt = req.body.endAt ?? meeting.endAt;

    try {
      validateMeetingTypeByRole(req.user.role, newMeetingType);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    try {
      validateTimeRange(newStartAt, newEndAt);
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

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

    // reviewLinks only for REVIEW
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

    if (newMeetingType !== "REVIEW") {
      meeting.reviewLinks = [];
    }

    await meeting.save();

    res.json({ ...meeting.toObject(), listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};

// CANCEL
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

// DELETE (ADMIN only)
export const deleteMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    if (req.user.role !== "ADMIN") {
      res.status(403);
      throw new Error("Only ADMIN can delete meetings");
    }

    await meeting.deleteOne();
    res.json({ message: "Meeting deleted ✅" });
  } catch (err) {
    next(err);
  }
};

// PARENT overview
export const getParentMeetingOverview = async (req, res, next) => {
  try {
    if (req.user.role !== "PARENT") {
      res.status(403);
      throw new Error("Forbidden");
    }

    const children = await Student.find({ "parentInfo.parentUser": req.user._id })
      .select("fullName studentCode dob gender studentClass category assignedTeacher parentInfo")
      .populate("assignedTeacher", "fullName email username");

    const meetings = await Meeting.find({ parentUsers: req.user._id })
      .sort({ startAt: 1 })
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher")
      .lean();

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