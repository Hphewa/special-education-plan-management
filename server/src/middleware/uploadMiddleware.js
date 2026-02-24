import multer from "multer";
import streamifier from "streamifier";
import path from "path";
import { getCloudinary } from "../config/cloudinary.js";

// keep files in memory (buffer)
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = [
    "image/jpeg",
    "image/png",
    "application/pdf",

    // audio (mp3)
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

  // Some clients send zip as application/octet-stream
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isZipByExt = ext === ".zip";

  if (allowed.includes(file.mimetype)) return cb(null, true);

  if (file.mimetype === "application/octet-stream" && isZipByExt) {
    return cb(null, true);
  }

  return cb(
    new Error("Invalid file type. Allowed: jpg, png, pdf, mp3, mp4, zip"),
    false
  );
};

export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }, // ✅ 100MB
}).single("file");

export const uploadBufferToCloudinary = (
  fileBuffer,
  folder,
  resourceType = "auto"
) => {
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