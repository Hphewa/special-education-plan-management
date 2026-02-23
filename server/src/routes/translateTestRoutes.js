import express from "express";
import { translateText } from "../utils/googleTranslateClient.js";

const router = express.Router();

router.get("/ping", async (req, res, next) => {
  try {
    const out = await translateText("Hello world", "si");
    res.json({ ok: true, translated: out });
  } catch (e) {
    next(e);
  }
});

export default router;