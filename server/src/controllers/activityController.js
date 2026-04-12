import Activity from "../models/activityModel.js";
import StudentActivity from "../models/studentActivityModel.js";
import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";
import {
  collectQuizMediaEntries,
  getYoutubeId,
  getYoutubeThumbnail,
  isHttpUrl,
  isNonEmptyString,
  mimeToQuizMediaKind,
  safeDestroyCloudinary,
  validateQuiz,
  validateRequirements,
  validateResources,
} from "../utils/activityValidation.js";

const withAssignmentMeta = async (activityDoc) => {
  if (!activityDoc) return activityDoc;

  const hasLinkedAssignments = !!(await StudentActivity.exists({
    activityId: activityDoc._id,
    isActive: { $ne: false },
  }));

  return {
    ...activityDoc.toObject(),
    hasLinkedAssignments,
  };
};

// POST /api/activities
export const createActivity = async (req, res, next) => {
  try {
    const { title, description, steps, type, resources, requirements, quiz } = req.body;

    if (!isNonEmptyString(title)) return res.status(400).json({ message: "title is required" });
    if (!isNonEmptyString(description)) return res.status(400).json({ message: "description is required" });
    if (!isNonEmptyString(steps)) return res.status(400).json({ message: "steps is required" });

    const allowedTypes = ["READING", "LISTENING", "DRAWING", "SPEAKING", "QUIZ", "PRACTICE", "OTHER"];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ message: `type must be one of: ${allowedTypes.join(", ")}` });
    }

    const reqErr = validateRequirements(requirements);
    if (reqErr) return res.status(400).json({ message: reqErr });

    const resErr = validateResources(resources);
    if (resErr) return res.status(400).json({ message: resErr });

    const quizErr = validateQuiz(type, quiz);
    if (quizErr) return res.status(400).json({ message: quizErr });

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
    const { type, search, teacherId, page = 1, limit = 10, includeInactive } = req.query;

    const filter = {};

    const isAdmin = req.user?.role === "ADMIN";
    if (!isAdmin || includeInactive !== "true") {
      filter.isActive = true;
    }

    if (type) filter.type = type;
    if (search) filter.title = { $regex: search, $options: "i" };
    if (teacherId) filter.createdByTeacherId = teacherId;

    const pg = Math.max(1, Number(page) || 1);
    const lim = Math.min(50, Math.max(1, Number(limit) || 10));
    const skip = (pg - 1) * lim;

    const [items, total] = await Promise.all([
      Activity.find(filter)
        .populate("createdByTeacherId", "fullName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim),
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

    if (!activity) return res.status(404).json({ message: "Activity not found" });

    if (!activity.isActive && req.user.role !== "ADMIN") {
      return res.status(404).json({ message: "Activity not found" });
    }

    const hydratedActivity = await withAssignmentMeta(activity);
    return successResponse(res, 200, "Activity fetched", hydratedActivity);
  } catch (err) {
    next(err);
  }
};

// PUT /api/activities/:id
export const updateActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    if (req.body.createdByTeacherId) {
      return res.status(400).json({ message: "createdByTeacherId cannot be changed" });
    }

    const nextDoc = {
      title: req.body.title !== undefined ? req.body.title : activity.title,
      description: req.body.description !== undefined ? req.body.description : activity.description,
      steps: req.body.steps !== undefined ? req.body.steps : activity.steps,
      type: req.body.type !== undefined ? req.body.type : activity.type,
      resources: req.body.resources !== undefined ? req.body.resources : activity.resources,
      requirements: req.body.requirements !== undefined ? req.body.requirements : activity.requirements,
      quiz: req.body.quiz !== undefined ? req.body.quiz : activity.quiz,
    };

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

    if (Array.isArray(nextDoc.resources)) {
      nextDoc.resources = nextDoc.resources.map((r) => {
        if (r.kind === "YOUTUBE") {
          return { ...r, thumbnail: r.thumbnail || getYoutubeThumbnail(r.url) };
        }
        return r;
      });
    }

    const previousQuizMedia = collectQuizMediaEntries(activity.quiz);

    Object.assign(activity, nextDoc);
    await activity.save();

    const nextQuizMediaIds = new Set(collectQuizMediaEntries(activity.quiz).map((item) => item.publicId));
    for (const media of previousQuizMedia) {
      if (media.publicId && !nextQuizMediaIds.has(media.publicId)) {
        await safeDestroyCloudinary(media.publicId, media.fileType);
      }
    }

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
      if (!isHttpUrl(url)) {
        return res.status(400).json({ message: "url must be a valid http/https URL" });
      }

      if (resource.kind === "YOUTUBE") {
        if (!getYoutubeId(url)) {
          return res.status(400).json({ message: "url must be a valid YouTube link" });
        }
        resource.url = url.trim();
        resource.thumbnail = getYoutubeThumbnail(resource.url);
      }
    }

    if (thumbnail !== undefined && resource.kind === "LINK") {
      if (thumbnail && !isHttpUrl(thumbnail)) {
        return res.status(400).json({ message: "thumbnail must be a valid http/https URL" });
      }
      resource.thumbnail = thumbnail || "";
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

    if (resource.kind === "FILE" && resource.filePublicId) {
      await safeDestroyCloudinary(resource.filePublicId, resource.fileType);
    }

    resource.deleteOne();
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

export const uploadActivityQuizMedia = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    if (activity.type !== "QUIZ") {
      return res.status(400).json({ message: "Quiz media can only be uploaded for quiz activities" });
    }

    if (!req.file) return res.status(400).json({ message: "File is required" });

    const questionIndex = Number(req.body.questionIndex);
    const optionIndex =
      req.body.optionIndex === undefined || req.body.optionIndex === "" ? null : Number(req.body.optionIndex);

    if (!Number.isInteger(questionIndex) || questionIndex < 0) {
      return res.status(400).json({ message: "Valid questionIndex is required" });
    }

    const question = activity.quiz?.questions?.[questionIndex];
    if (!question) return res.status(404).json({ message: "Quiz question not found" });

    if (!Array.isArray(question.media)) question.media = [];
    let targetMedia = question.media;
    if (optionIndex !== null) {
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) {
        return res.status(400).json({ message: "Valid optionIndex is required" });
      }
      const option = question.options?.[optionIndex];
      if (!option) return res.status(404).json({ message: "Quiz option not found" });
      if (!Array.isArray(option.media)) option.media = [];
      targetMedia = option.media;
    }

    const result = await uploadBufferToCloudinary(req.file.buffer, "special-education/quiz-media", "auto");

    targetMedia.push({
      kind: mimeToQuizMediaKind(req.file.mimetype),
      url: result.secure_url,
      thumbnail: "",
      filePublicId: result.public_id,
      fileType: req.file.mimetype || "",
    });

    await activity.save();
    return successResponse(res, 200, "Quiz media uploaded", activity);
  } catch (err) {
    next(err);
  }
};

export const deleteActivityQuizMedia = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity || !activity.isActive) return res.status(404).json({ message: "Activity not found" });

    if (String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own activities" });
    }

    const questionIndex = Number(req.query.questionIndex);
    const optionIndex =
      req.query.optionIndex === undefined || req.query.optionIndex === "" ? null : Number(req.query.optionIndex);
    const mediaIndex = Number(req.query.mediaIndex);

    if (!Number.isInteger(questionIndex) || questionIndex < 0) {
      return res.status(400).json({ message: "Valid questionIndex is required" });
    }
    if (!Number.isInteger(mediaIndex) || mediaIndex < 0) {
      return res.status(400).json({ message: "Valid mediaIndex is required" });
    }

    const question = activity.quiz?.questions?.[questionIndex];
    if (!question) return res.status(404).json({ message: "Quiz question not found" });

    if (!Array.isArray(question.media)) question.media = [];
    let targetMedia = question.media;
    if (optionIndex !== null) {
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) {
        return res.status(400).json({ message: "Valid optionIndex is required" });
      }
      const option = question.options?.[optionIndex];
      if (!option) return res.status(404).json({ message: "Quiz option not found" });
      if (!Array.isArray(option.media)) option.media = [];
      targetMedia = option.media;
    }

    const media = targetMedia?.[mediaIndex];
    if (!media) return res.status(404).json({ message: "Quiz media not found" });

    if (media.filePublicId) {
      await safeDestroyCloudinary(media.filePublicId, media.fileType);
    }

    targetMedia.splice(mediaIndex, 1);
    await activity.save();

    return successResponse(res, 200, "Quiz media deleted", activity);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/activities/:id/permanent
export const deleteActivityPermanently = async (req, res, next) => {
  try {
    const { id } = req.params;

    const activity = await Activity.findById(id);
    if (!activity) return res.status(404).json({ message: "Activity not found" });

    if (req.user.role !== "ADMIN" && String(activity.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only delete your own activities" });
    }

    const linkedAssignment = await StudentActivity.findOne({ activityId: id, isActive: { $ne: false } }).select("_id");
    if (linkedAssignment) {
      return res.status(400).json({ message: "This activity cannot be deleted because it is still linked to assignments." });
    }

    const resources = Array.isArray(activity.resources) ? activity.resources : [];
    for (const r of resources) {
      if (r.kind === "FILE" && r.filePublicId) {
        await safeDestroyCloudinary(r.filePublicId, r.fileType);
      }
    }

    for (const media of collectQuizMediaEntries(activity.quiz)) {
      if (media.publicId) {
        await safeDestroyCloudinary(media.publicId, media.fileType);
      }
    }

    await Activity.deleteOne({ _id: id });

    return successResponse(res, 200, "Activity permanently deleted", { id });
  } catch (err) {
    next(err);
  }
};
