// server/src/routes/paymentRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { uploadPaymentSlip } from "../middleware/paymentSlipUploadMiddleware.js";

// ✅ Import EVERYTHING from paymentController (no stripeController.js)
import {
  uploadSlip,
  approveSlip,
  rejectSlip,
  createCheckoutSession,
  stripeWebhook,
} from "../controllers/paymentController.js";

const router = express.Router();

// ✅ Stripe webhook (RAW BODY) - must use express.raw
// NOTE: You already also set this in app.js. Keeping here is okay,
// but you can remove ONE later if you want to avoid duplicates.
router.post(
  "/stripe/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

// ✅ All routes below need login
router.use(protect);

// ✅ Parent uploads slip (image/pdf) - field name must be "slip"
router.post(
  "/students/:id/slip",
  allowRoles("PARENT"),
  uploadPaymentSlip.single("slip"),
  uploadSlip
);

// ✅ Admin approves / rejects slip
router.put("/students/:id/approve", allowRoles("ADMIN"), approveSlip);
router.put("/students/:id/reject", allowRoles("ADMIN"), rejectSlip);

// ✅ Parent starts Stripe checkout
router.post(
  "/stripe/checkout-session",
  allowRoles("PARENT"),
  createCheckoutSession
);

export default router;