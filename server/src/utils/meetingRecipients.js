import Student from "../models/studentModel.js";
import User from "../models/userModel.js";

const normalizeEmail = (value = "") => String(value || "").trim().toLowerCase();

export const dedupeEmails = (emails = []) => [...new Set(emails.map(normalizeEmail).filter(Boolean))];

export const getMeetingRecipientEmails = async ({
  parentUserIds = [],
  studentIds = [],
  preloadedStudents = [],
} = {}) => {
  const emailSet = new Set();

  if (Array.isArray(preloadedStudents) && preloadedStudents.length) {
    preloadedStudents.forEach((student) => {
      const email = normalizeEmail(student?.parentInfo?.email);
      if (email) emailSet.add(email);
    });
  }

  if (Array.isArray(studentIds) && studentIds.length) {
    const studentRows = await Student.find({ _id: { $in: studentIds } })
      .select("parentInfo.email")
      .lean();

    studentRows.forEach((student) => {
      const email = normalizeEmail(student?.parentInfo?.email);
      if (email) emailSet.add(email);
    });
  }

  if (Array.isArray(parentUserIds) && parentUserIds.length) {
    const parents = await User.find({ _id: { $in: parentUserIds } }).select("email").lean();

    parents.forEach((parent) => {
      const email = normalizeEmail(parent?.email);
      if (email) emailSet.add(email);
    });
  }

  return [...emailSet];
};
