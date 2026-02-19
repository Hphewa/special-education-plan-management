// src/controllers/studentController.js
import mongoose from "mongoose";
import Student from "../models/studentModel.js";
import User from "../models/userModel.js";
import { generateStudentCode } from "../utils/studentCode.js";

const { isValidObjectId } = mongoose;

/**
 * NEW helper: Validate a linked user exists, is active, and has the expected role.
 * This prevents assigning a TEACHER as a parent or vice versa.
 */
const ensureUserRole = async (userId, role) => {
  if (!userId || !isValidObjectId(userId)) {
    return { ok: false, message: `Invalid ${role} user id` };
  }

  const user = await User.findById(userId).select("role isActive fullName email username");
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
 * - studentCode auto-generated
 * - validate assignedTeacher role=TEACHER
 * - validate parentInfo.parentUser role=PARENT
 * - DOB cannot be in the future (extra safety)
 */
export const createStudent = async (req, res, next) => {
  try {
    const studentCode = await generateStudentCode();

    // NEW: DOB safety check (routes already validate, but controller double-checks)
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

    // NEW: Validate teacher role
    const teacherCheck = await ensureUserRole(req.body.assignedTeacher, "TEACHER");
    if (!teacherCheck.ok) {
      res.status(400);
      throw new Error(teacherCheck.message);
    }

    // NEW: Validate parent role
    const parentId = req.body?.parentInfo?.parentUser;
    const parentCheck = await ensureUserRole(parentId, "PARENT");
    if (!parentCheck.ok) {
      res.status(400);
      throw new Error(parentCheck.message);
    }

    const student = await Student.create({
      studentCode,
      ...req.body,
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
 */
export const listStudentsForTeacher = async (req, res, next) => {
  try {
    const students = await Student.find({ assignedTeacher: req.user._id })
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
 */
export const listStudentsForParent = async (req, res, next) => {
  try {
    const students = await Student.find({ "parentInfo.parentUser": req.user._id })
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
 * UPDATED:
 * - validate MongoDB ObjectId
 * - allow only Admin OR assigned Teacher OR linked Parent
 */
export const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // NEW: ObjectId validation prevents server errors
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
 * UPDATED:
 * - validate student id ObjectId
 * - if assignedTeacher changed → validate role TEACHER
 * - if parentUser changed → validate role PARENT
 * - runValidators true (ensures model validations run on update)
 */
export const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400);
      throw new Error("Invalid student id");
    }

    // NEW: validate teacher if updated
    if (req.body?.assignedTeacher) {
      const teacherCheck = await ensureUserRole(req.body.assignedTeacher, "TEACHER");
      if (!teacherCheck.ok) {
        res.status(400);
        throw new Error(teacherCheck.message);
      }
    }

    //  NEW: validate parent if updated
    if (req.body?.parentInfo?.parentUser) {
      const parentCheck = await ensureUserRole(req.body.parentInfo.parentUser, "PARENT");
      if (!parentCheck.ok) {
        res.status(400);
        throw new Error(parentCheck.message);
      }
    }

    //  NEW: DOB safety check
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
      runValidators: true, // important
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

    res.json({ message: "Student deleted ✅" });
  } catch (err) {
    next(err);
  }
};
