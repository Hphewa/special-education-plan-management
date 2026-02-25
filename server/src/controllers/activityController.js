import Activity from "../models/activityModel.js";
import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";
import { getCloudinary } from "../config/cloudinary.js";

/** helpers */
const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

const isValidUrl = (v) => {
  if (!isNonEmptyString(v)) return false;
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
};

// YouTube thumbnail generator (no API)
const getYoutubeId = (url) => {
  if (!isNonEmptyString(url)) return null;
  const m = url.match(/(?:v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,})/);
  return m ? m[1] : null;
};

const getYoutubeThumbnail = (url) => {
  const id = getYoutubeId(url);
  if (!id) return "";
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
};

const validateRequirements = (requirements) => {
  if (requirements === undefined) return null;
  if (!Array.isArray(requirements)) return "requirements must be an array";

  // ✅ enforce unique labels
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

const validateResources = (resources) => {
  if (resources === undefined) return null; // optional
  if (!Array.isArray(resources)) return "resources must be an array";

  for (let i = 0; i < resources.length; i++) {
    const r = resources[i];
    if (!r || typeof r !== "object") return `resources[${i}] must be an object`;
    if (!["YOUTUBE", "FILE", "LINK"].includes(r.kind)) return `resources[${i}].kind invalid`;
    if (!isValidUrl(r.url)) return `resources[${i}].url must be a valid URL`;

    // If youtube, thumbnail must exist (we can auto-fill if missing)
    if (r.kind === "YOUTUBE") {
      const thumb = r.thumbnail || getYoutubeThumbnail(r.url);
      if (!isValidUrl(thumb)) return `resources[${i}].thumbnail is required for YOUTUBE`;
    }
  }
  return null;
};

const validateQuiz = (type, quiz) => {
  if (type !== "QUIZ") return null; // quiz optional for others

  const questions = quiz?.questions;
  if (!Array.isArray(questions) || questions.length === 0) {
    return "quiz.questions is required for QUIZ type";
  }

  if (questions.length < 3 || questions.length > 5) {
    return "QUIZ must have 3 to 5 questions only";
  }

  // model handles options length etc., but we add clearer messages
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!isNonEmptyString(q.q)) return `quiz.questions[${i}].q is required`;
    if (!Array.isArray(q.options) || q.options.length !== 4) return `quiz.questions[${i}].options must have 4 items`;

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

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const inferCloudinaryResourceType = (mimetype = "") => {
  const m = String(mimetype).toLowerCase();
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/") || m.startsWith("audio/")) return "video";
  return "raw"; // pdf, zip, etc.
};

const safeDestroyCloudinary = async (publicId, mimetype) => {
  if (!publicId) return;
  try {
    const cloudinary = getCloudinary();
    const resource_type = inferCloudinaryResourceType(mimetype);
    await cloudinary.uploader.destroy(publicId, { resource_type });
  } catch {
    // ignore deletion failure (avoid breaking API)
  }
};

// POST /api/activities
export const createActivity = async (req, res, next) => {
  try {
    const { title, description, steps, type, categoryTag, resources, requirements, quiz } = req.body;

    // ✅ Required fields
    if (!isNonEmptyString(title)) return res.status(400).json({ message: "title is required" });
    if (!isNonEmptyString(description)) return res.status(400).json({ message: "description is required" });
    if (!isNonEmptyString(steps)) return res.status(400).json({ message: "steps is required" });

    const allowedTypes = ["READING", "LISTENING", "DRAWING", "SPEAKING", "QUIZ", "PRACTICE", "OTHER"];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ message: `type must be one of: ${allowedTypes.join(", ")}` });
    }

    // ✅ Validate arrays with proper messages
    const reqErr = validateRequirements(requirements);
    if (reqErr) return res.status(400).json({ message: reqErr });

    const resErr = validateResources(resources);
    if (resErr) return res.status(400).json({ message: resErr });

    const quizErr = validateQuiz(type, quiz);
    if (quizErr) return res.status(400).json({ message: quizErr });

    // ✅ Auto-fill youtube thumbnails if missing
    const normalizedResources = Array.isArray(resources)
      ? resources.map((r) => {
          if (r.kind === "YOUTUBE") {
            return { ...r, thumbnail: r.thumbnail || getYoutubeThumbnail(r.url) };
          }
          return r;
        })
      : [];

    const activity = await Activity.create({
      title: title.trim(),
      description: description.trim(),
      steps: steps.trim(),
      type,
      categoryTag: categoryTag || "",
      resources: normalizedResources,
      requirements: requirements || [],
      quiz: type === "QUIZ" ? quiz : { questions: [] },
      createdByTeacherId: req.user._id,
    });

    return successResponse(res, 201, "Activity created", activity);
  } catch (err) {
    next(err);
  }
};

// GET /api/activities?type=&tag=&search=&page=&limit=
export const getActivities = async (req, res, next) => {
  try {
    const { type, tag, search, page = 1, limit = 10 } = req.query;

    const filter = { isActive: true };
    if (type) filter.type = type;
    if (tag) filter.categoryTag = tag;
    if (search) filter.title = { $regex: search, $options: "i" };

    const pg = Math.max(1, Number(page) || 1);
    const lim = Math.min(50, Math.max(1, Number(limit) || 10));
    const skip = (pg - 1) * lim;

    const [items, total] = await Promise.all([
      Activity.find(filter).sort({ createdAt: -1 }).skip(skip).limit(lim),
      Activity.countDocuments(filter),
    ]);

    return successResponse(res, 200, "Activities fetched", {
      items,
      total,
      page: pg,
      limit: lim,
      pages: Math.ceil(total / lim),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/activities/:id
export const getActivityById = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    return successResponse(res, 200, "Activity fetched", activity);
  } catch (err) {
    next(err);
  }
};

// PUT /api/activities/:id
export const updateActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    // only creator can update
    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    // prevent changing ownership
    if (req.body.createdByTeacherId) {
      return res.status(400).json({ message: "createdByTeacherId cannot be changed" });
    }

    // Apply updates but validate required fields if provided
    const nextDoc = {
      title: req.body.title !== undefined ? req.body.title : activity.title,
      description: req.body.description !== undefined ? req.body.description : activity.description,
      steps: req.body.steps !== undefined ? req.body.steps : activity.steps,
      type: req.body.type !== undefined ? req.body.type : activity.type,
      categoryTag: req.body.categoryTag !== undefined ? req.body.categoryTag : activity.categoryTag,
      resources: req.body.resources !== undefined ? req.body.resources : activity.resources,
      requirements: req.body.requirements !== undefined ? req.body.requirements : activity.requirements,
      quiz: req.body.quiz !== undefined ? req.body.quiz : activity.quiz,
    };

    // enforce required always
    if (!isNonEmptyString(nextDoc.title)) return res.status(400).json({ message: "title is required" });
    if (!isNonEmptyString(nextDoc.description)) return res.status(400).json({ message: "description is required" });
    if (!isNonEmptyString(nextDoc.steps)) return res.status(400).json({ message: "steps is required" });

    const allowedTypes = ["READING", "LISTENING", "DRAWING", "SPEAKING", "QUIZ", "PRACTICE", "OTHER"];
    if (!allowedTypes.includes(nextDoc.type)) {
      return res.status(400).json({ message: `type must be one of: ${allowedTypes.join(", ")}` });
    }

    const reqErr = validateRequirements(nextDoc.requirements);
    if (reqErr) return res.status(400).json({ message: reqErr });

    const resErr = validateResources(nextDoc.resources);
    if (resErr) return res.status(400).json({ message: resErr });

    const quizErr = validateQuiz(nextDoc.type, nextDoc.quiz);
    if (quizErr) return res.status(400).json({ message: quizErr });

    // normalize youtube thumbnails
    if (Array.isArray(nextDoc.resources)) {
      nextDoc.resources = nextDoc.resources.map((r) => {
        if (r.kind === "YOUTUBE") {
          return { ...r, thumbnail: r.thumbnail || getYoutubeThumbnail(r.url) };
        }
        return r;
      });
    }

    Object.assign(activity, nextDoc);
    await activity.save();

    return successResponse(res, 200, "Activity updated", activity);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/activities/:id (soft delete)
export const deactivateActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only delete your own activities" });
    }

    activity.isActive = false;
    await activity.save();

    return successResponse(res, 200, "Activity deactivated", activity);
  } catch (err) {
    next(err);
  }
};

// POST /api/activities/:id/resources/upload
export const uploadActivityResource = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) {
      return res.status(404).json({ message: "Activity not found" });
    }

    // only creator teacher can add resources
    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "File is required" });
    }

    const folder = "special-education/activity-resources";
    const result = await uploadBufferToCloudinary(req.file.buffer, folder, "auto");

    const fileType = req.file.mimetype;

    activity.resources.push({
      kind: "FILE",
      url: result.secure_url,
      filePublicId: result.public_id,
      fileType,
      thumbnail: "",
    });

    await activity.save();

    return successResponse(res, 200, "Resource uploaded to activity", activity);
  } catch (err) {
    next(err);
  }
};


// PATCH /api/activities/:id/resources/:resourceId
export const updateActivityResource = async (req, res, next) => {
  try {
    const { id, resourceId } = req.params;

    const activity = await Activity.findById(id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    const resource = activity.resources.id(resourceId);
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    if (resource.kind === "FILE") {
      return res.status(400).json({
        message: "FILE resources cannot be updated with PATCH. Use replace-file endpoint.",
      });
    }

    const { url, thumbnail } = req.body;

    if (url !== undefined) {
      if (!isValidUrl(url)) return res.status(400).json({ message: "url must be a valid URL" });
      resource.url = url.trim();

      // If YOUTUBE, auto-generate thumbnail
      if (resource.kind === "YOUTUBE") {
        resource.thumbnail = getYoutubeThumbnail(resource.url);
      }
    }

    if (thumbnail !== undefined) {
      if (thumbnail && !isValidUrl(thumbnail)) {
        return res.status(400).json({ message: "thumbnail must be a valid URL" });
      }
      // LINK can store thumbnail if you want
      if (resource.kind === "LINK") {
        resource.thumbnail = thumbnail || "";
      }
      // YOUTUBE thumbnail is controlled by url; ignore manual thumbnail changes
    }

    await activity.save();
    return successResponse(res, 200, "Resource updated", activity);
  } catch (err) {
    next(err);
  }
};


// DELETE /api/activities/:id/resources/:resourceId
export const deleteActivityResource = async (req, res, next) => {
  try {
    const { id, resourceId } = req.params;

    const activity = await Activity.findById(id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    const resource = activity.resources.id(resourceId);
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    // If FILE, delete from Cloudinary also
    if (resource.kind === "FILE" && resource.filePublicId) {
      await safeDestroyCloudinary(resource.filePublicId, resource.fileType);
    }

    resource.deleteOne(); // removes subdoc
    await activity.save();

    return successResponse(res, 200, "Resource deleted", activity);
  } catch (err) {
    next(err);
  }
};


// PUT /api/activities/:id/resources/:resourceId/replace-file
export const replaceActivityResourceFile = async (req, res, next) => {
  try {
    const { id, resourceId } = req.params;

    const activity = await Activity.findById(id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    const resource = activity.resources.id(resourceId);
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    if (resource.kind !== "FILE") {
      return res.status(400).json({ message: "Only FILE resources can be replaced with this endpoint" });
    }

    if (!req.file) return res.status(400).json({ message: "File is required" });

    // delete old file from cloudinary
    if (resource.filePublicId) {
      await safeDestroyCloudinary(resource.filePublicId, resource.fileType);
    }

    const folder = "special-education/activity-resources";
    const result = await uploadBufferToCloudinary(req.file.buffer, folder, "auto");

    resource.url = result.secure_url;
    resource.filePublicId = result.public_id;
    resource.fileType = req.file.mimetype || "";
    resource.thumbnail = "";

    await activity.save();
    return successResponse(res, 200, "File resource replaced", activity);
  } catch (err) {
    next(err);
  }
};