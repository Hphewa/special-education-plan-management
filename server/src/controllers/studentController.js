import Student from "../models/studentModel.js";
import { generateStudentCode } from "../utils/studentCode.js";

// ADMIN: create student
export const createStudent = async (req, res, next) => {
  try {
    const studentCode = await generateStudentCode();

    const student = await Student.create({
      studentCode,
      ...req.body,
    });

    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
};

// ADMIN: list all students
export const listStudentsAdmin = async (req, res, next) => {
  try {
    const students = await Student.find()
      .populate("assignedTeacher", "fullName email username")
      .populate("parentInfo.parentUser", "fullName email username phone");

    res.json(students);
  } catch (err) {
    next(err);
  }
};

// TEACHER: list only assigned students
export const listStudentsForTeacher = async (req, res, next) => {
  try {
    const students = await Student.find({
      assignedTeacher: req.user._id,
    })
      .populate("assignedTeacher", "fullName email username")
      .populate("parentInfo.parentUser", "fullName email username phone");

    res.json(students);
  } catch (err) {
    next(err);
  }
};

// PARENT: list only their child(ren)
export const listStudentsForParent = async (req, res, next) => {
  try {
    const students = await Student.find({
      "parentInfo.parentUser": req.user._id,
    })
      .populate("assignedTeacher", "fullName email username")
      .populate("parentInfo.parentUser", "fullName email username phone");

    res.json(students);
  } catch (err) {
    next(err);
  }
};

// Shared: get one student with access check
export const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate("assignedTeacher", "fullName email username")
      .populate("parentInfo.parentUser", "fullName email username phone");

    if (!student) {
      res.status(404);
      throw new Error("Student not found");
    }

    // Access check
    const isAdmin = req.user.role === "ADMIN";
    const isTeacher =
      req.user.role === "TEACHER" &&
      student.assignedTeacher._id.equals(req.user._id);
    const isParent =
      req.user.role === "PARENT" &&
      student.parentInfo.parentUser._id.equals(req.user._id);

    if (!isAdmin && !isTeacher && !isParent) {
      res.status(403);
      throw new Error("Forbidden");
    }

    res.json(student);
  } catch (err) {
    next(err);
  }
};

// ADMIN: update
export const updateStudent = async (req, res, next) => {
  try {
    const updated = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!updated) {
      res.status(404);
      throw new Error("Student not found");
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// ADMIN: delete
export const deleteStudent = async (req, res, next) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);

    if (!deleted) {
      res.status(404);
      throw new Error("Student not found");
    }

    res.json({ message: "Student deleted ✅" });
  } catch (err) {
    next(err);
  }
};
