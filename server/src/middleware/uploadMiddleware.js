import multer from "multer";
import streamifier from "streamifier";
import { getCloudinary } from "../config/cloudinary.js";

// keep files in memory (buffer)
const storage = multer.memoryStorage();

// accept small files only
const fileFilter = (req, file, cb) => {
  const allowed = [
    "image/jpeg",
    "image/png",
    "application/pdf",
    "audio/mpeg",
    "audio/mp3",
    "video/mp4",
  ];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Invalid file type. Allowed: jpg, png, pdf, mp3, mp4"), false);
};

export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
}).single("file");

export const uploadBufferToCloudinary = (fileBuffer, folder, resourceType = "auto") => {
  const cloudinary = getCloudinary(); // ✅ IMPORTANT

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

