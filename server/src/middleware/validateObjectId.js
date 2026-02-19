import mongoose from "mongoose";

export const validateObjectId = (field = "id", source = "params") => {
  return (req, res, next) => {
    const value = source === "body" ? req.body[field] : req.params[field];

    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ message: `Invalid ${field}` });
    }

    next();
  };
};
