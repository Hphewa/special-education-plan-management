import Meeting from "../models/meetingModel.js";
import Student from "../models/studentModel.js";
import IEPPlan from "../models/iepPlanModel.js";
import {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} from "../utils/googleCalendar.js";
import { sendMeetingInviteEmails } from "../utils/meetingInviteEmail.js";
import { dedupeEmails, getMeetingRecipientEmails } from "../utils/meetingRecipients.js";

/* ---------------------------
   Helpers
---------------------------- */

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
  const path = u.pathname;

  if (platform === "ZOOM") {
    if (!hostMatches(host, ["zoom.us", "zoom.com"])) {
      throw new Error("For Zoom platform, link must be from zoom.us or zoom.com");
    }
    if (!/^\/j\/\d{9,12}$/.test(path)) {
      throw new Error("Zoom link must look like https://zoom.us/j/1234567890");
    }
  }

  if (platform === "GOOGLE_MEET") {
    if (host !== "meet.google.com") {
      throw new Error("For Google Meet platform, link must be from meet.google.com");
    }
    if (!/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(path)) {
      throw new Error("Google Meet link must look like https://meet.google.com/abc-defg-hij");
    }
  }

  if (platform === "TEAMS") {
    if (!hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"])) {
      throw new Error("For Teams platform, link must be from teams.microsoft.com");
    }
    if (!path || path.length < 2) {
      throw new Error("Teams link format is invalid");
    }
  }
};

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

/**
 * ✅ UPDATED role rules
 * ADMIN: SCHOOL_PARENT_MEETING or THERAPY_SESSION
 * TEACHER: REVIEW / ONLINE_TEACHING / THERAPY_SESSION / PARENT_CONSULTATION
 */
const validateMeetingTypeByRole = (role, meetingType) => {
  if (role === "ADMIN") {
    if (!["SCHOOL_PARENT_MEETING", "THERAPY_SESSION"].includes(meetingType)) {
      throw new Error("ADMIN can create/update only SCHOOL_PARENT_MEETING or THERAPY_SESSION");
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
  const now = new Date();
  return new Date(meeting.endAt) <= now ? "COMPLETED" : "UPCOMING";
};

const hasMeetingStarted = (meeting) => new Date(meeting.startAt) <= new Date();

const getStudentAssignedTeacherId = (student) =>
  student?.assignedTeacher?._id ||
  student?.assignedTeacher ||
  student?.assignedTeacherId ||
  student?.teacherId ||
  null;

const buildTeacherStudentFilter = (teacherId) => ({
  $or: [
    { assignedTeacher: teacherId },
    { assignedTeacherId: teacherId },
    { teacherId },
  ],
});

const ensureNoMeetingOverlap = async ({
  reqUser,
  startAt,
  endAt,
  studentIds = [],
  excludeMeetingId = null,
}) => {
  const overlapFilter = {
    startAt: { $lt: new Date(endAt) },
    endAt: { $gt: new Date(startAt) },
  };

  if (excludeMeetingId) {
    overlapFilter._id = { $ne: excludeMeetingId };
  }

  if (!["ADMIN", "TEACHER"].includes(reqUser.role)) {
    return;
  }

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return;
  }

  // Prevent double-booking any included student, regardless of who created the meeting.
  overlapFilter.students = { $in: studentIds };

  const conflict = await Meeting.findOne(overlapFilter)
    .select("title startAt endAt")
    .lean();

  if (!conflict) return;

  const conflictStart = new Date(conflict.startAt).toLocaleString("en-LK", {
    timeZone: "Asia/Colombo",
  });
  const conflictEnd = new Date(conflict.endAt).toLocaleString("en-LK", {
    timeZone: "Asia/Colombo",
  });

  throw new Error(
    `Time conflict: "${conflict.title}" already exists from ${conflictStart} to ${conflictEnd}`
  );
};

const canAccessMeeting = async (reqUser, meeting) => {
  if (reqUser.role === "ADMIN") {
    return meeting.createdBy.equals(reqUser._id);
  }

  if (reqUser.role === "PARENT") {
    return meeting.parentUsers.some((id) => id.equals(reqUser._id));
  }

  if (reqUser.role === "TEACHER") {
    return meeting.createdBy.equals(reqUser._id);
  }

  return false;
};

const ensureCanModify = (reqUser, meeting) => {
  if (reqUser.role === "PARENT") return false;
  if (
    (reqUser.role === "ADMIN" || reqUser.role === "TEACHER") &&
    meeting.createdBy.equals(reqUser._id)
  ) {
    return true;
  }
  return false;
};

const sanitizeMeetingResponse = (meetingObj) => {
  const obj = { ...meetingObj };
  if (obj.meetingType !== "REVIEW") delete obj.reviewLinks;
  return obj;
};

const scheduleBackgroundTask = async (label, task) => {
  if (process.env.NODE_ENV === "test") {
    try {
      await task();
    } catch (error) {
      console.error(`${label} failed:`, error.message);
    }
    return;
  }

  setImmediate(async () => {
    try {
      await task();
    } catch (error) {
      console.error(`${label} failed:`, error.message);
    }
  });
};

const scopeMeetingResponseForUser = (meetingObj, reqUser) => {
  const obj = sanitizeMeetingResponse(meetingObj);

  if (reqUser.role !== "TEACHER") {
    return obj;
  }

  const visibleStudents = Array.isArray(obj.students)
    ? obj.students.filter(
        (student) => String(getStudentAssignedTeacherId(student)) === String(reqUser._id)
      )
    : [];

  const visibleStudentIds = new Set(
    visibleStudents.map((student) => String(student?._id || student)).filter(Boolean)
  );

  obj.students = visibleStudents;

  if (Array.isArray(obj.reviewLinks)) {
    obj.reviewLinks = obj.reviewLinks.filter((link) =>
      visibleStudentIds.has(String(link?.studentId?._id || link?.studentId))
    );
  }

  if (Array.isArray(obj.parentUsers) && visibleStudents.length > 0) {
    const visibleParentIds = new Set(
      visibleStudents
        .map((student) => student?.parentInfo?.parentUser?._id || student?.parentInfo?.parentUser)
        .map(String)
        .filter(Boolean)
    );

    obj.parentUsers = obj.parentUsers.filter((parent) =>
      visibleParentIds.has(String(parent?._id || parent))
    );
  }

  return obj;
};

/**
 * ✅ NEW: derive REVIEW schedule from linked IEP plans' goals[].reviewDate
 * - picks earliest upcoming reviewDate
 * - throws if no reviewDate found
 */
const deriveReviewDateFromIEPPlans = async ({ reviewLinks, teacherId }) => {
  const planIds = [
    ...new Set(
      (reviewLinks || [])
        .flatMap((l) => (Array.isArray(l.iepPlanIds) ? l.iepPlanIds : []))
        .map(String)
        .filter(Boolean)
    ),
  ];

  if (planIds.length === 0) {
    throw new Error("REVIEW meeting must include at least one IEP plan in reviewLinks");
  }

  const plans = await IEPPlan.find({
    _id: { $in: planIds },
    createdByTeacherId: teacherId,
    isActive: true,
  })
    .select("goals.reviewDate")
    .lean();

  const dates = [];
  for (const p of plans) {
    for (const g of p.goals || []) {
      if (g.reviewDate) dates.push(new Date(g.reviewDate));
    }
  }

  const validDates = dates.filter((d) => !Number.isNaN(d.getTime()));
  if (validDates.length === 0) {
    throw new Error("Selected IEP plans have no goal reviewDate");
  }

  const now = new Date();
  const upcoming = validDates.filter((d) => d.getTime() >= now.getTime());
  const picked = (upcoming.length ? upcoming : validDates).sort((a, b) => a - b)[0];

  return picked; // Date
};

const ensureTeacherReviewMeetingShape = ({ reqUser, meetingType, studentDocs, reviewLinks }) => {
  if (reqUser.role !== "TEACHER" || meetingType !== "REVIEW") {
    return;
  }

  if (!Array.isArray(studentDocs) || studentDocs.length !== 1) {
    throw new Error("REVIEW meetings must use exactly one assigned student");
  }

  if (!Array.isArray(reviewLinks) || reviewLinks.length !== 1) {
    throw new Error("REVIEW meetings must include exactly one reviewLinks item");
  }

  const selectedStudentId = String(studentDocs[0]?._id || studentDocs[0]);
  const reviewStudentId = String(reviewLinks[0]?.studentId || "");

  if (reviewStudentId !== selectedStudentId) {
    throw new Error("REVIEW meeting reviewLinks must match the selected student");
  }

  if (!Array.isArray(reviewLinks[0].iepPlanIds) || reviewLinks[0].iepPlanIds.length === 0) {
    throw new Error("REVIEW meetings must include at least one IEP plan");
  }
};

/**
 * ✅ NEW: Add recording (YouTube link)
 */
export const addMeetingRecording = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    if (!ensureCanModify(req.user, meeting)) {
      res.status(403);
      throw new Error("You can add recording only to your own meetings");
    }

    const now = new Date();
    if (new Date(meeting.endAt) > now) {
      res.status(400);
      throw new Error("Recording can be added only after meeting is completed");
    }

    const { recordingUrl, recordingTitle, recordingNotes } = req.body;

    if (!recordingUrl) {
      res.status(400);
      throw new Error("recordingUrl is required");
    }

    let url;
    try {
      url = new URL(recordingUrl);
    } catch {
      res.status(400);
      throw new Error("recordingUrl must be a valid URL");
    }

    const host = url.hostname.toLowerCase();
    const isYouTube =
      host === "youtu.be" ||
      host === "www.youtu.be" ||
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host.endsWith(".youtube.com");

    if (!isYouTube) {
      res.status(400);
      throw new Error("recordingUrl must be a YouTube link (youtube.com / youtu.be)");
    }

    meeting.recordingUrl = recordingUrl;
    meeting.recordingTitle = recordingTitle || "";
    meeting.recordingNotes = recordingNotes || "";
    meeting.recordingAddedBy = req.user._id;
    meeting.recordingAddedAt = new Date();

    await meeting.save();

    const obj = sanitizeMeetingResponse(meeting.toObject());
    res.json({ ...obj, listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};

export const deleteMeetingRecording = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    if (!ensureCanModify(req.user, meeting)) {
      res.status(403);
      throw new Error("You can delete recording only from your own meetings");
    }

    const now = new Date();
    if (new Date(meeting.endAt) > now) {
      res.status(400);
      throw new Error("Recording can be deleted only after meeting is completed");
    }

    if (!meeting.recordingUrl) {
      res.status(400);
      throw new Error("No recording found for this meeting");
    }

    meeting.recordingUrl = "";
    meeting.recordingTitle = "";
    meeting.recordingNotes = "";
    meeting.recordingAddedBy = null;
    meeting.recordingAddedAt = null;

    await meeting.save();

    const obj = sanitizeMeetingResponse(meeting.toObject());
    res.json({ ...obj, listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};

/* ---------------------------
   CREATE MEETING (FIXED)
---------------------------- */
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

    try {
      validateMeetingTypeByRole(req.user.role, meetingType);
      validateTimeRange(startAt, endAt);
      validateMeetingLinkByPlatform(platform, meetingLink || "");
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    const isAll =
      Array.isArray(students) &&
      students.length === 1 &&
      String(students[0]).toUpperCase() === "ALL";

    // ADMIN must be ALL (school parent meeting + admin therapy session)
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
      if (req.user.role === "TEACHER") {
        // teacher: only assigned students
        studentDocs = await Student.find({
          _id: { $in: students },
          ...buildTeacherStudentFilter(req.user._id),
        });
      } else {
        studentDocs = await Student.find({ _id: { $in: students } });
      }
    }

    if (!studentDocs.length) {
      res.status(400);
      throw new Error("No valid students selected");
    }

    const parentUserIds = [
      ...new Set(
        studentDocs.map((s) => s.parentInfo?.parentUser?.toString()).filter(Boolean)
      ),
    ];

    // Build reviewLinks (same logic)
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
      ensureTeacherReviewMeetingShape({
        reqUser: req.user,
        meetingType,
        studentDocs,
        reviewLinks,
      });

      // ✅ NEW: auto schedule REVIEW meeting on IEP reviewDate
      const pickedReviewDate = await deriveReviewDateFromIEPPlans({
        reviewLinks,
        teacherId: req.user._id,
      });

      const reqStart = new Date(startAt);
      const reqEnd = new Date(endAt);

      const durationMs =
        !Number.isNaN(reqStart.getTime()) &&
        !Number.isNaN(reqEnd.getTime()) &&
        reqEnd.getTime() > reqStart.getTime()
          ? reqEnd.getTime() - reqStart.getTime()
          : 30 * 60 * 1000;

      // Use reviewDate's day, keep teacher's time
      const scheduledStart = new Date(
        pickedReviewDate.getFullYear(),
        pickedReviewDate.getMonth(),
        pickedReviewDate.getDate(),
        reqStart.getHours(),
        reqStart.getMinutes(),
        0,
        0
      );
      const scheduledEnd = new Date(scheduledStart.getTime() + durationMs);

      // override request times
      req.body.startAt = scheduledStart;
      req.body.endAt = scheduledEnd;

      // validate final range
      validateTimeRange(req.body.startAt, req.body.endAt);
    }

    try {
      await ensureNoMeetingOverlap({
        reqUser: req.user,
        startAt: req.body.startAt,
        endAt: req.body.endAt,
        studentIds: studentDocs.map((s) => s._id),
      });
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    const meeting = await Meeting.create({
      title,
      meetingType,
      objectives: objectives || "",
      createdBy: req.user._id,
      students: studentDocs.map((s) => s._id),
      parentUsers: parentUserIds,
      startAt: req.body.startAt,
      endAt: req.body.endAt,
      platform,
      meetingLink: meetingLink || "",
      agendaNotes: agendaNotes || "",
      reminderOption: reminderOption || "NONE",
      reviewLinks,
    });

    const obj = sanitizeMeetingResponse(meeting.toObject());
    res.status(201).json({
      ...obj,
      listStatus: computeListStatus(meeting),
      syncStatus: "PENDING",
      syncMessage: "Meeting saved. Calendar and email updates will continue in the background.",
    });

    await scheduleBackgroundTask("Meeting create side effects", async () => {
      let parentEmails = [];
      let nextGoogleEventLink = meeting.googleEventLink || "";

      try {
        parentEmails = await getMeetingRecipientEmails({
          parentUserIds,
          studentIds: studentDocs.map((student) => student._id),
          preloadedStudents: studentDocs,
        });

        const attendees = dedupeEmails([req.user.email, ...parentEmails]);

        const eventDescription =
          `Created By Role: ${req.user.role}\n` +
          `Created By Email: ${req.user.email}\n` +
          `Scope: ${isAll ? "ALL_STUDENTS" : "SELECTED_STUDENTS"}\n` +
          `Student Count: ${studentDocs.length}\n` +
          `Parent Count: ${parentEmails.length}\n\n` +
          `Meeting Type: ${meetingType}\n` +
          `Objectives: ${objectives || ""}\n` +
          `Agenda: ${agendaNotes || ""}\n` +
          `Platform: ${platform}\n` +
          `Link: ${meetingLink || "N/A"}\n`;

        const { googleEventId, googleEventLink } = await createCalendarEvent({
          title: `SEP - ${meetingType} - ${title}`,
          description: eventDescription,
          startAt: meeting.startAt,
          endAt: meeting.endAt,
          attendees,
          platform,
          meetingLink: meetingLink || "",
        });

        nextGoogleEventLink = googleEventLink || "";

        if (googleEventId || googleEventLink) {
          await Meeting.updateOne(
            { _id: meeting._id },
            {
              $set: {
                googleEventId,
                googleEventLink,
              },
            }
          );
        }
      } catch (e) {
        console.error("Google Calendar create failed:", e.message);
      }

      try {
        const inviteResults = await sendMeetingInviteEmails({
          recipients: dedupeEmails([req.user.email, ...parentEmails]),
          title: meeting.title,
          meetingType: meeting.meetingType,
          startAt: meeting.startAt,
          endAt: meeting.endAt,
          platform: meeting.platform,
          meetingLink: meeting.meetingLink,
          objectives: meeting.objectives,
          agendaNotes: meeting.agendaNotes,
          organizerName: req.user.fullName || req.user.email || "SEP System",
          organizerEmail: req.user.email,
          googleEventLink: nextGoogleEventLink,
          meetingId: meeting._id,
          sequence: Math.floor(
            new Date(meeting.updatedAt || meeting.createdAt || Date.now()).getTime() / 1000
          ),
        });

        const failedInvites = inviteResults.filter((item) => item.status === "failed");
        const skippedInvites = inviteResults.filter((item) => item.status === "skipped");

        if (failedInvites.length) {
          console.error("Meeting invite email failures:", failedInvites);
        }
        if (skippedInvites.length) {
          console.warn("Meeting invite email skipped for placeholder/invalid addresses:", skippedInvites);
        }
      } catch (e) {
        console.error("Meeting invite email send failed:", e.message);
      }
    });
  } catch (err) {
    next(err);
  }
};

/* ---------------------------
   LIST
---------------------------- */
export const listMeetings = async (req, res, next) => {
  try {
    const { q, meetingType, listStatus } = req.query;
    const filter = {};

    if (req.user.role === "ADMIN") {
      filter.createdBy = req.user._id;
    }

    if (req.user.role === "PARENT") {
      filter.parentUsers = req.user._id;
    }

    if (req.user.role === "TEACHER") {
      filter.createdBy = req.user._id;
    }

    if (meetingType) filter.meetingType = meetingType;
    if (q) filter.$text = { $search: q };

    const meetings = await Meeting.find(filter)
      .sort({ startAt: 1 })
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher assignedTeacherId teacherId parentInfo")
      .populate("parentUsers", "fullName email username phone");

    let items = meetings.map((m) => {
      const obj = scopeMeetingResponseForUser(m.toObject(), req.user);
      return { ...obj, listStatus: computeListStatus(m) };
    });

    if (listStatus) items = items.filter((m) => m.listStatus === listStatus);

    res.json(items);
  } catch (err) {
    next(err);
  }
};

/* ---------------------------
   GET ONE
---------------------------- */
export const getMeetingById = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate("createdBy", "fullName email username role")
      .populate("students", "fullName studentCode assignedTeacher assignedTeacherId teacherId parentInfo")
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

    const obj = scopeMeetingResponseForUser(meeting.toObject(), req.user);
    res.json({ ...obj, listStatus: computeListStatus(meeting) });
  } catch (err) {
    next(err);
  }
};

/* ---------------------------
   UPDATE
---------------------------- */
export const updateMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    const ok = await canAccessMeeting(req.user, meeting);
    if (!ok) {
      res.status(403);
      throw new Error("Forbidden");
    }

    if (!ensureCanModify(req.user, meeting)) {
      res.status(403);
      throw new Error("You can update only your own meetings");
    }

    if (hasMeetingStarted(meeting)) {
      res.status(400);
      throw new Error("Meetings cannot be edited after the start time");
    }

    const newMeetingType = req.body.meetingType ?? meeting.meetingType;
    const newPlatform = req.body.platform ?? meeting.platform;
    const newLink = req.body.meetingLink ?? meeting.meetingLink;
    const newStartAt = req.body.startAt ?? meeting.startAt;
    const newEndAt = req.body.endAt ?? meeting.endAt;

    try {
      validateMeetingTypeByRole(req.user.role, newMeetingType);
      validateTimeRange(newStartAt, newEndAt);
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
      ensureTeacherReviewMeetingShape({
        reqUser: req.user,
        meetingType: newMeetingType,
        studentDocs: meeting.students,
        reviewLinks: meeting.reviewLinks,
      });

      // ✅ Optional: also re-sync schedule when reviewLinks updated
      const pickedReviewDate = await deriveReviewDateFromIEPPlans({
        reviewLinks: meeting.reviewLinks,
        teacherId: req.user._id,
      });

      const curStart = new Date(meeting.startAt);
      const curEnd = new Date(meeting.endAt);
      const durationMs =
        !Number.isNaN(curStart.getTime()) &&
        !Number.isNaN(curEnd.getTime()) &&
        curEnd.getTime() > curStart.getTime()
          ? curEnd.getTime() - curStart.getTime()
          : 30 * 60 * 1000;

      const scheduledStart = new Date(
        pickedReviewDate.getFullYear(),
        pickedReviewDate.getMonth(),
        pickedReviewDate.getDate(),
        curStart.getHours(),
        curStart.getMinutes(),
        0,
        0
      );
      const scheduledEnd = new Date(scheduledStart.getTime() + durationMs);

      meeting.startAt = scheduledStart;
      meeting.endAt = scheduledEnd;
    }

    if (newMeetingType !== "REVIEW") {
      meeting.reviewLinks = [];
    }

    try {
      await ensureNoMeetingOverlap({
        reqUser: req.user,
        startAt: meeting.startAt,
        endAt: meeting.endAt,
        studentIds: meeting.students,
        excludeMeetingId: meeting._id,
      });
    } catch (e) {
      res.status(400);
      throw new Error(e.message);
    }

    await meeting.save();

    const obj = scopeMeetingResponseForUser(meeting.toObject(), req.user);
    res.json({
      ...obj,
      listStatus: computeListStatus(meeting),
      syncStatus: "PENDING",
      syncMessage: "Meeting updated. Calendar and email updates will continue in the background.",
    });

    await scheduleBackgroundTask("Meeting update side effects", async () => {
      const parentEmails = await getMeetingRecipientEmails({
        parentUserIds: meeting.parentUsers,
        studentIds: meeting.students,
      });
      const recipients = dedupeEmails([req.user.email, ...parentEmails]);

      try {
        if (meeting.googleEventId) {
          const eventDescription =
            `Created By Role: ${req.user.role}\n` +
            `Created By Email: ${req.user.email}\n` +
            `Scope: UPDATED_IN_SEP_SYSTEM\n\n` +
            `Meeting Type: ${meeting.meetingType}\n` +
            `Objectives: ${meeting.objectives || ""}\n` +
            `Agenda: ${meeting.agendaNotes || ""}\n` +
            `Platform: ${meeting.platform}\n` +
            `Link: ${meeting.meetingLink || "N/A"}\n`;

          await updateCalendarEvent({
            googleEventId: meeting.googleEventId,
            title: `SEP - ${meeting.meetingType} - ${meeting.title}`,
            description: eventDescription,
            startAt: meeting.startAt,
            endAt: meeting.endAt,
            attendees: recipients,
            meetingLink: meeting.meetingLink || "",
          });
        }
      } catch (e) {
        console.error("Google Calendar update failed:", e.message);
      }

      try {
        const inviteResults = await sendMeetingInviteEmails({
          mode: "update",
          recipients,
          title: meeting.title,
          meetingType: meeting.meetingType,
          startAt: meeting.startAt,
          endAt: meeting.endAt,
          platform: meeting.platform,
          meetingLink: meeting.meetingLink,
          objectives: meeting.objectives,
          agendaNotes: meeting.agendaNotes,
          organizerName: req.user.fullName || req.user.email || "SEP System",
          organizerEmail: req.user.email,
          googleEventLink: meeting.googleEventLink,
          meetingId: meeting._id,
          sequence: Math.floor(new Date(meeting.updatedAt || Date.now()).getTime() / 1000),
        });

        const failedInvites = inviteResults.filter((item) => item.status === "failed");
        const skippedInvites = inviteResults.filter((item) => item.status === "skipped");

        if (failedInvites.length) {
          console.error("Meeting update email failures:", failedInvites);
        }
        if (skippedInvites.length) {
          console.warn("Meeting update email skipped for placeholder/invalid addresses:", skippedInvites);
        }
      } catch (e) {
        console.error("Meeting update email send failed:", e.message);
      }
    });
  } catch (err) {
    next(err);
  }
};

/* ---------------------------
   DELETE
---------------------------- */
export const deleteMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      res.status(404);
      throw new Error("Meeting not found");
    }

    if (!ensureCanModify(req.user, meeting)) {
      res.status(403);
      throw new Error("You can delete only your own meetings");
    }

    const isCompleted = new Date(meeting.endAt) <= new Date();
    const meetingSnapshot = meeting.toObject();
    await meeting.deleteOne();
    res.json({
      message: "Meeting deleted.",
      syncStatus: isCompleted ? "SKIPPED" : "PENDING",
      syncMessage: isCompleted
        ? "Meeting deleted."
        : "Meeting deleted. Calendar and email updates will continue in the background.",
    });

    if (!isCompleted) {
      await scheduleBackgroundTask("Meeting delete side effects", async () => {
        const parentEmails = await getMeetingRecipientEmails({
          parentUserIds: meetingSnapshot.parentUsers,
          studentIds: meetingSnapshot.students,
        });
        const recipients = dedupeEmails([req.user.email, ...parentEmails]);

        try {
          await deleteCalendarEvent(meetingSnapshot.googleEventId);
        } catch (e) {
          console.error("Google Calendar delete failed:", e.message);
        }

        try {
          const inviteResults = await sendMeetingInviteEmails({
            mode: "cancel",
            recipients,
            title: meetingSnapshot.title,
            meetingType: meetingSnapshot.meetingType,
            startAt: meetingSnapshot.startAt,
            endAt: meetingSnapshot.endAt,
            platform: meetingSnapshot.platform,
            meetingLink: meetingSnapshot.meetingLink,
            objectives: meetingSnapshot.objectives,
            agendaNotes: meetingSnapshot.agendaNotes,
            organizerName: req.user.fullName || req.user.email || "SEP System",
            organizerEmail: req.user.email,
            googleEventLink: meetingSnapshot.googleEventLink,
            meetingId: meetingSnapshot._id,
            sequence: Math.floor(new Date(Date.now()).getTime() / 1000),
          });

          const failedInvites = inviteResults.filter((item) => item.status === "failed");
          const skippedInvites = inviteResults.filter((item) => item.status === "skipped");

          if (failedInvites.length) {
            console.error("Meeting cancellation email failures:", failedInvites);
          }
          if (skippedInvites.length) {
            console.warn(
              "Meeting cancellation email skipped for placeholder/invalid addresses:",
              skippedInvites
            );
          }
        } catch (e) {
          console.error("Meeting cancellation email send failed:", e.message);
        }
      });
    }
  } catch (err) {
    next(err);
  }
};

/* ---------------------------
   PARENT OVERVIEW
---------------------------- */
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
      .populate("students", "fullName studentCode assignedTeacher assignedTeacherId teacherId")
      .lean();

    const now = new Date();
    const meetingsWithStatus = meetings.map((m) => {
      const listStatus = new Date(m.endAt) <= now ? "COMPLETED" : "UPCOMING";
      const sanitized = scopeMeetingResponseForUser(m, req.user);
      return { ...sanitized, listStatus };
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
