import mongoose from "mongoose";
import { getCloudinary } from "../config/cloudinary.js";

export const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

export const isValidUrl = (v) => {
  if (!isNonEmptyString(v)) return false;
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
};

export const isHttpUrl = (v) => {
  if (!isValidUrl(v)) return false;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

export const isValidYoutubeUrl = (url) => {
  if (!isHttpUrl(url)) return false;
  return !!getYoutubeId(url);
};

export const getYoutubeId = (inputUrl) => {
  if (!isNonEmptyString(inputUrl)) return null;

  let u;
  try {
    u = new URL(inputUrl);
  } catch {
    return null;
  }

  const host = u.hostname.replace(/^www\./, "").toLowerCase();

  const isYoutubeHost =
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtu.be" ||
    host === "music.youtube.com";

  if (!isYoutubeHost) return null;

  if (host === "youtu.be") {
    const id = u.pathname.split("/").filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,}$/.test(id) ? id : null;
  }

  const v = u.searchParams.get("v");
  if (v && /^[a-zA-Z0-9_-]{6,}$/.test(v)) return v;

  const parts = u.pathname.split("/").filter(Boolean);
  if (parts[0] === "shorts" && parts[1] && /^[a-zA-Z0-9_-]{6,}$/.test(parts[1])) {
    return parts[1];
  }

  return null;
};

export const getYoutubeThumbnail = (url) => {
  const id = getYoutubeId(url);
  if (!id) return "";
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
};

export const validateRequirements = (requirements) => {
  if (requirements === undefined) return null;
  if (!Array.isArray(requirements)) return "requirements must be an array";

  const seen = new Set();

  for (let i = 0; i < requirements.length; i++) {
    const r = requirements[i];
    if (!r || typeof r !== "object") return `requirements[${i}] must be an object`;
    if (!isNonEmptyString(r.label)) return `requirements[${i}].label is required`;

    const key = r.label.trim().toLowerCase();
    if (seen.has(key)) return `Duplicate requirement label: "${r.label}"`;
    seen.add(key);

    if (r.needsUpload === true) {
      if (!Array.isArray(r.uploadTypes) || r.uploadTypes.length === 0) {
        return `requirements[${i}].uploadTypes is required when needsUpload=true`;
      }
      const allowed = ["IMAGE", "AUDIO", "VIDEO", "DOC"];
      const bad = r.uploadTypes.find((t) => !allowed.includes(t));
      if (bad) return `requirements[${i}].uploadTypes contains invalid value: ${bad}`;
    }
  }
  return null;
};

export const validateResources = (resources) => {
  if (resources === undefined) return null;
  if (!Array.isArray(resources)) return "resources must be an array";

  for (let i = 0; i < resources.length; i++) {
    const r = resources[i];
    if (!r || typeof r !== "object") return `resources[${i}] must be an object`;
    if (!["YOUTUBE", "FILE", "LINK"].includes(r.kind)) return `resources[${i}].kind invalid`;

    if (!isHttpUrl(r.url)) return `resources[${i}].url must be a valid http/https URL`;

    if (r.kind === "YOUTUBE") {
      const id = getYoutubeId(r.url);
      if (!id) return `resources[${i}].url must be a valid YouTube link`;

      const thumb = r.thumbnail || getYoutubeThumbnail(r.url);
      if (!isHttpUrl(thumb)) return `resources[${i}].thumbnail is invalid`;
    }

    if (r.kind === "LINK") {
      if (r.thumbnail && !isHttpUrl(r.thumbnail)) {
        return `resources[${i}].thumbnail must be a valid http/https URL`;
      }
    }

    if (r.kind === "FILE") {
      // url validated already
    }
  }

  return null;
};

export const validateQuiz = (type, quiz) => {
  if (type !== "QUIZ") return null;

  const questions = quiz?.questions;
  if (!Array.isArray(questions) || questions.length === 0) {
    return "quiz.questions is required for QUIZ type";
  }

  if (questions.length < 3 || questions.length > 5) {
    return "QUIZ must have 3 to 5 questions only";
  }

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!isNonEmptyString(q.q)) return `quiz.questions[${i}].q is required`;
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      return `quiz.questions[${i}].options must have 4 items`;
    }

    for (let j = 0; j < q.options.length; j++) {
      const opt = q.options[j];
      if (!opt || typeof opt !== "object") return `quiz.questions[${i}].options[${j}] must be an object`;
      if (!isNonEmptyString(opt.text)) return `quiz.questions[${i}].options[${j}].text is required`;
    }

    if (!Array.isArray(q.correctIndexes) || q.correctIndexes.length < 1) {
      return `quiz.questions[${i}].correctIndexes is required`;
    }
  }

  return null;
};

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const inferCloudinaryResourceType = (mimetype = "") => {
  const m = String(mimetype).toLowerCase();
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/") || m.startsWith("audio/")) return "video";
  return "raw";
};

export const mimeToQuizMediaKind = (mimetype = "") => {
  const m = String(mimetype).toLowerCase();
  if (m.startsWith("image/")) return "IMAGE";
  if (m.startsWith("audio/")) return "AUDIO";
  if (m.startsWith("video/")) return "VIDEO";
  return "FILE";
};

export const collectQuizMediaEntries = (quiz) => {
  const entries = [];
  const questions = quiz?.questions || [];

  questions.forEach((question) => {
    (question.media || []).forEach((media) => {
      if (media?.filePublicId) entries.push({ publicId: media.filePublicId, fileType: media.fileType });
    });

    (question.options || []).forEach((option) => {
      (option.media || []).forEach((media) => {
        if (media?.filePublicId) entries.push({ publicId: media.filePublicId, fileType: media.fileType });
      });
    });
  });

  return entries;
};

export const safeDestroyCloudinary = async (publicId, mimetype) => {
  if (!publicId) return;
  try {
    const cloudinary = getCloudinary();
    const resource_type = inferCloudinaryResourceType(mimetype);
    await cloudinary.uploader.destroy(publicId, { resource_type });
  } catch {
    // ignore deletion failure (avoid breaking API)
  }
};
