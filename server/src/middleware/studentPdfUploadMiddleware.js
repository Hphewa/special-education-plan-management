// src/middleware/studentPdfUploadMiddleware.js
import multer from "multer";
import path from "path";
import fs from "fs";

// ✅ Ensure upload folder exists
const uploadDir = path.join(process.cwd(), "uploads", "students");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ✅ Store PDFs locally with a unique name
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = file.originalname.replace(/\s+/g, "_").replace(/[^\w.-]/g, "");
    cb(null, `${Date.now()}-${safeName}${ext === ".pdf" ? "" : ext}`);
  },
});

// ✅ Allow only PDF files
const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") return cb(null, true);
  cb(new Error("Only PDF files are allowed"), false);
};

// ✅ Export middleware (max 5 PDFs, max 5MB each)
export const uploadStudentPDFs = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});