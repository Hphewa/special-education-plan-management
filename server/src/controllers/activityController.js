import Activity from "../models/activityModel.js";
import { successResponse } from "../utils/response.js";

// POST /api/activities
export const createActivity = async (req, res, next) => {
  try {
    const { title, description, type, categoryTag, ageRange, grade, language, resources, quiz } = req.body;

    const activity = await Activity.create({
      title,
      description,
      type,
      categoryTag,
      ageRange,
      grade,
      language,
      resources: resources || [],
      quiz: quiz || { questions: [] },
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

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      Activity.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Activity.countDocuments(filter),
    ]);

    return successResponse(res, 200, "Activities fetched", {
      items,
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / Number(limit)),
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

    Object.assign(activity, req.body);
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