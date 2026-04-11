// src/controllers/studentController.js
import mongoose from "mongoose";
import Student from "../models/studentModel.js";
import User from "../models/userModel.js";
import { generateStudentCode } from "../utils/studentCode.js";

// NEW: use existing mailer utility to send email notifications
import { sendEmail } from "../utils/mailer.js";

const { isValidObjectId } = mongoose;

/**
 * Helper: Validate a linked user exists, is active, and has the expected role.
 * Prevents assigning a TEACHER as a parent or vice versa.
 */
const ensureUserRole = async (userId, role) => {
  if (!userId || !isValidObjectId(userId)) {
    return { ok: false, message: `Invalid ${role} user id` };
  }

  const user = await User.findById(userId).select(
    "role isActive fullName email username"
  );
  if (!user || !user.isActive) {
    return { ok: false, message: `${role} user not found or inactive` };
  }

  if (user.role !== role) {
    return { ok: false, message: `Selected user must be a ${role}` };
  }

  return { ok: true, user };
};

/**
 * ADMIN: Create student
 * UPDATED:
 * - supports multipart/form-data (parentInfo can arrive as JSON string)
 * - NEW: profileExtensions can arrive as JSON string
 * - stores uploaded PDFs (req.files) into emergencyUploads with local URL paths
 * - validates assignedTeacher role=TEACHER and parentUser role=PARENT
 * - DOB cannot be in the future
 */
export const createStudent = async (req, res, next) => {
  try {
    const studentCode = await generateStudentCode();

    // Parse parentInfo if it comes as string (multipart/form-data)
    if (typeof req.body.parentInfo === "string") {
      req.body.parentInfo = JSON.parse(req.body.parentInfo);
    }

    // Parse profileExtensions if it comes as string (multipart/form-data)
    if (typeof req.body.profileExtensions === "string") {
      req.body.profileExtensions = JSON.parse(req.body.profileExtensions);
    }

    // DOB safety check (routes validate too; controller double-check)
    if (req.body?.dob) {
      const dob = new Date(req.body.dob);
      if (Number.isNaN(dob.getTime())) {
        res.status(400);
        throw new Error("DOB must be a valid date");
      }
      if (dob > new Date()) {
        res.status(400);
        throw new Error("DOB cannot be in the future");
      }
    }

    // Validate teacher role
    const teacherCheck = await ensureUserRole(
      req.body.assignedTeacher,
      "TEACHER"
    );
    if (!teacherCheck.ok) {
      res.status(400);
      throw new Error(teacherCheck.message);
    }

    // Validate parent role
    const parentId = req.body?.parentInfo?.parentUser;
    const parentCheck = await ensureUserRole(parentId, "PARENT");
    if (!parentCheck.ok) {
      res.status(400);
      throw new Error(parentCheck.message);
    }

    // Save uploaded PDFs into emergencyUploads (served via /uploads static)
    const emergencyUploads = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        emergencyUploads.push({
          name: file.originalname,
          url: `/uploads/students/${file.filename}`,
        });
      }
    }

    const student = await Student.create({
      studentCode,
      ...req.body,
      emergencyUploads,
    });

    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: List all students
 */
export const listStudentsAdmin = async (req, res, next) => {
  try {
    const students = await Student.find()
      .populate("assignedTeacher", "fullName email username phone role")
      .populate("parentInfo.parentUser", "fullName email username phone role")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (err) {
    next(err);
  }
};

/**
 * TEACHER: List only assigned students
 * Includes pending students so teachers can create plans and schedule work
 * before payment/admin activation is completed.
 */
export const listStudentsForTeacher = async (req, res, next) => {
  try {
    const students = await Student.find({
      $or: [
        { assignedTeacher: req.user._id },
        { assignedTeacherId: req.user._id },
        { teacherId: req.user._id },
      ],
    })
      .populate("assignedTeacher", "fullName email username phone role")
      .populate("parentInfo.parentUser", "fullName email username phone role")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (err) {
    next(err);
  }
};

/**
 * PARENT: List only their child(ren)
 * Optional: enable ACTIVE filter if you want to hide pending students
 */
export const listStudentsForParent = async (req, res, next) => {
  try {
    const students = await Student.find({
      "parentInfo.parentUser": req.user._id,
      // enrolmentStatus: "ACTIVE", // uncomment if  want to hide pending
    })
      .populate("assignedTeacher", "fullName email username phone role")
      .populate("parentInfo.parentUser", "fullName email username phone role")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (err) {
    next(err);
  }
};

/**
 * Shared: Get student by id with access control
 * - validate MongoDB ObjectId
 * - allow only Admin OR assigned Teacher OR linked Parent
 */
export const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400);
      throw new Error("Invalid student id");
    }

    const student = await Student.findById(id)
      .populate("assignedTeacher", "fullName email username phone role")
      .populate("parentInfo.parentUser", "fullName email username phone role");

    if (!student) {
      res.status(404);
      throw new Error("Student not found");
    }

    // Access checks
    const isAdmin = req.user.role === "ADMIN";
    const isTeacher =
      req.user.role === "TEACHER" &&
      String(student.assignedTeacher?._id) === String(req.user._id);

    const isParent =
      req.user.role === "PARENT" &&
      String(student.parentInfo?.parentUser?._id) === String(req.user._id);

    if (!isAdmin && !isTeacher && !isParent) {
      res.status(403);
      throw new Error("Forbidden");
    }

    res.json(student);
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: Update student
 * - validate student id ObjectId
 * - if assignedTeacher changed → validate role TEACHER
 * - if parentUser changed → validate role PARENT
 * - runValidators true
 */
export const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400);
      throw new Error("Invalid student id");
    }

    // validate teacher if updated
    if (req.body?.assignedTeacher) {
      const teacherCheck = await ensureUserRole(
        req.body.assignedTeacher,
        "TEACHER"
      );
      if (!teacherCheck.ok) {
        res.status(400);
        throw new Error(teacherCheck.message);
      }
    }

    // validate parent if updated
    if (req.body?.parentInfo?.parentUser) {
      const parentCheck = await ensureUserRole(
        req.body.parentInfo.parentUser,
        "PARENT"
      );
      if (!parentCheck.ok) {
        res.status(400);
        throw new Error(parentCheck.message);
      }
    }

    // DOB safety check
    if (req.body?.dob) {
      const dob = new Date(req.body.dob);
      if (Number.isNaN(dob.getTime())) {
        res.status(400);
        throw new Error("DOB must be a valid date");
      }
      if (dob > new Date()) {
        res.status(400);
        throw new Error("DOB cannot be in the future");
      }
    }

    const updated = await Student.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("assignedTeacher", "fullName email username phone role")
      .populate("parentInfo.parentUser", "fullName email username phone role");

    if (!updated) {
      res.status(404);
      throw new Error("Student not found");
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: Delete student
 * UPDATED: validate ObjectId
 */
export const deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400);
      throw new Error("Invalid student id");
    }

    const deleted = await Student.findByIdAndDelete(id);

    if (!deleted) {
      res.status(404);
      throw new Error("Student not found");
    }

    res.json({ message: "Student deleted" });
  } catch (err) {
    next(err);
  }
};

/**
 * NEW: TEACHER/ADMIN sends an emergency note to parent via email
 * POST /api/students/:id/notify-parent
 * Body: { subject?, message }
 */
export const notifyParentByEmail = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate student id
    if (!isValidObjectId(id)) {
      res.status(400);
      throw new Error("Invalid student id");
    }

    const { subject, message } = req.body;

    // Validate message
    if (!message || !String(message).trim()) {
      res.status(400);
      throw new Error("message is required");
    }

    // Load student + teacher for access check + email template
    const student = await Student.findById(id).populate(
      "assignedTeacher",
      "fullName email role"
    );

    if (!student) {
      res.status(404);
      throw new Error("Student not found");
    }

    // Access: Admin OR the assigned Teacher only
    const isAdmin = req.user.role === "ADMIN";
    const isAssignedTeacher =
      req.user.role === "TEACHER" &&
      String(student.assignedTeacher?._id) === String(req.user._id);

    if (!isAdmin && !isAssignedTeacher) {
      res.status(403);
      throw new Error("Forbidden");
    }

    // Parent email stored in student profile
    const parentEmail = student?.parentInfo?.email;
    if (!parentEmail) {
      res.status(400);
      throw new Error("Parent email not found in student profile");
    }

    // Build email content
    const emailSubject =
      subject?.trim() || `Emergency Notice: ${student.fullName}`;

    const teacherName = student.assignedTeacher?.fullName || "Teacher";

    await sendEmail({
      to: parentEmail,
      subject: emailSubject,
      html: `
        <p>Hello ${student.parentInfo.name},</p>
        <p><b>This is an important message regarding your child:</b> ${student.fullName} (${student.studentCode})</p>
        <p><b>From:</b> ${teacherName} (Teacher)</p>
        <p><b>Message:</b></p>
        <p>${String(message).replace(/\n/g, "<br/>")}</p>
        <hr/>
        <p><i>SEP System Notification</i></p>
      `,
    });

    res.json({
      message: "Email sent to parent",
      sentTo: parentEmail,
      studentId: student._id,
    });
  } catch (err) {
    next(err);
  }
};
