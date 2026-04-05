// src/middleware/uploadMiddleware.js
import multer from "multer";
import streamifier from "streamifier";
import path from "path";
import { getCloudinary } from "../config/cloudinary.js";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = [
    "image/jpeg",
    "image/png",
    "image/avif",
    "application/pdf",

    // audio
    "audio/mpeg",
    "audio/mp3",
    "audio/mpg",
    "audio/x-mpeg",

    // video
    "video/mp4",

    // zip
    "application/zip",
    "application/x-zip-compressed",
    "multipart/x-zip",
  ];

  const ext = path.extname(file.originalname || "").toLowerCase();
  const isZipByExt = ext === ".zip";

  if (allowed.includes(file.mimetype)) return cb(null, true);

  if (file.mimetype === "application/octet-stream" && isZipByExt) {
    return cb(null, true);
  }

  return cb(new Error("Invalid file type. Allowed: jpg, jpeg, png, avif, pdf, mp3, mp4, zip"), false);
};

// ✅ Single file (keep for activity resource upload etc.)
export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB per file
}).single("file");

// ✅ Multiple files (same field name "file")
export const uploadMultiple = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB per file
}).array("file", 10); // max 10 files in one request

export const uploadBufferToCloudinary = (fileBuffer, folder, resourceType = "auto") => {
  const cloudinary = getCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    streamifier.createReadStream(fileBuffer).pipe(uploadStream);
  });
};
