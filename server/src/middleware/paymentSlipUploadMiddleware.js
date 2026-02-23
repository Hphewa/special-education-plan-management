import multer from "multer";
import path from "path";
import fs from "fs";

// Store slips locally: /uploads/payments
const uploadDir = path.join(process.cwd(), "uploads", "payments");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = file.originalname.replace(/\s+/g, "_").replace(/[^\w.-]/g, "");
    cb(null, `${Date.now()}-${safe}`);
  },
});

// Allow jpg/png/pdf only
const fileFilter = (req, file, cb) => {
  const ok = ["image/jpeg", "image/png", "application/pdf"];
  if (ok.includes(file.mimetype)) return cb(null, true);
  cb(new Error("Only jpg, png, pdf files are allowed"), false);
};

export const uploadPaymentSlip = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});