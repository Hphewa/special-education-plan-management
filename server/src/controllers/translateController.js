// server/src/controllers/translateController.js
import { translateText } from "../utils/translate.js";

export const translateTinyTest = async (req, res, next) => {
  try {
    const { text, target, source } = req.body;

    const translated = await translateText({
      text,
      target: target || "si",
      source, // optional
    });

    return res.json({
      ok: true,
      input: text,
      target: target || "si",
      translated,
    });
  } catch (err) {
    next(err);
  }
};