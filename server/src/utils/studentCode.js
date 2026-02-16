import Student from "../models/studentModel.js";

const random4 = () => Math.random().toString(36).substring(2, 6).toUpperCase();

export const generateStudentCode = async () => {
  const year = new Date().getFullYear();

  for (let i = 0; i < 10; i++) {
    const code = `STD-${year}-${random4()}`;
    const exists = await Student.findOne({ studentCode: code });
    if (!exists) return code;
  }
  throw new Error("Could not generate student code");
};
