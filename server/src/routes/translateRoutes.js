// server/src/routes/translateRoutes.js
import express from "express";
import { translateTinyTest } from "../controllers/translateController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Tiny test: protected (recommended) so random people don't use your API key
router.post("/", protect, translateTinyTest);

export default router;