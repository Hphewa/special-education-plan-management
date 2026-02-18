// Controller functions meaning (each API)
import Activity from "../models/activityModel.js";
import { successResponse } from "../utils/response.js";
import { uploadBufferToCloudinary } from "../middleware/uploadMiddleware.js";

// POST /api/activities
/*

Activity.create() → insert a new document into MongoDB

Activity.find() → get documents from MongoDB

Activity.findById() → get one document by ID

Activity.countDocuments() → count how many documents match filter

activity.save() → UPDATE
------------------------------------------------------------------------------------------------------------------
export: makes this function available to use in routes.

async: function uses await (waiting for DB work).

req: request (data coming from client)

res: response (what you send back)

next: go to error middleware if something fails */

export const createActivity = async (req, res, next) => {
  try {
    const { title, description, type, categoryTag, ageRange, grade, language, resources, quiz } = req.body;

    // Activity.create() → insert a new document into MongoDB
    const activity = await Activity.create({
      title,
      description,
      type,
      categoryTag,
      ageRange,
      grade,
      language,
      resources: resources || [], //If client doesn’t send resources, save empty array []
      quiz: quiz || { questions: [] }, // If client doesn’t send quiz, save default {questions:[]}
      createdByTeacherId: req.user._id,
    });

    // successResponse(res, statusCode, message, data)
    return successResponse(res, 201, "Activity created", activity);
  } catch (err) {
    next(err);
  }
};

// GET /api/activities?type=&tag=&search=&page=&limit=
/*
This fetches activities with:
✅ filters
✅ search
✅ pagination 

req.query = URL query parameters:

/api/activities?type=QUIZ&tag=Autism&page=2

*/

export const getActivities = async (req, res, next) => { 
  try {
    const { type, tag, search, page = 1, limit = 10 } = req.query;

    const filter = { isActive: true };
    if (type) filter.type = type;
    if (tag) filter.categoryTag = tag;
    if (search) filter.title = { $regex: search, $options: "i" }; //$regex: search means “match this text” , $options: "i" means case-insensitive (A = a)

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
/* req.params.id comes from URL:`
/api/activities/65fd...*/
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
      //403 = forbidden (you are authenticated but don’t have permission to do this)
    }

    //Update fields sent by client (in req.body)
    Object.assign(activity, req.body);
    await activity.save();
    /* copies all properties from req.body into activity.

      Example: if body has {title:"New"}, it updates title. */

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

    // detect file type quickly
    const fileType = req.file.mimetype; // e.g. application/pdf, video/mp4

    activity.resources.push({
      kind: "FILE",
      url: result.secure_url,
      filePublicId: result.public_id,
      fileType,
      thumbnail: "", // optional (you can add later)
    });

    await activity.save();

    return successResponse(res, 200, "Resource uploaded to activity", activity);
  } catch (err) {
    next(err);
  }
};
