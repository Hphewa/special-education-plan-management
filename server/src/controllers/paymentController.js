// server/src/controllers/paymentController.js
import Stripe from "stripe";
import Student from "../models/studentModel.js";

// Create Stripe only if key exists (prevents server crash at import time)
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
if (!STRIPE_KEY) {
  console.log("STRIPE_SECRET_KEY missing in .env");
}
const stripe = STRIPE_KEY ? new Stripe(STRIPE_KEY) : null;

// ------------------------------------
// PARENT: Upload payment slip
// POST /api/payments/students/:id/slip
// ------------------------------------
export const uploadSlip = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404);
      throw new Error("We couldn't find that student.");
    }

    // only linked parent can upload
    if (String(student.parentInfo.parentUser) !== String(req.user._id)) {
      res.status(403);
      throw new Error("You do not have permission to do that.");
    }

    if (!req.file) {
      res.status(400);
      throw new Error("Please upload a payment slip.");
    }

    student.paymentMethod = "SLIP";
    student.paymentStatus = "PENDING_APPROVAL";
    student.paymentSlip = {
      name: req.file.originalname,
      url: `/uploads/payments/${req.file.filename}`,
      uploadedAt: new Date(),
    };

    // keep enrollment pending until admin approves
    student.enrolmentStatus = "PENDING";

    await student.save();
    res.json({ message: "Slip uploaded. Waiting for admin approval", student });
  } catch (err) {
    next(err);
  }
};

// ------------------------------------
// ADMIN: Approve slip
// PUT /api/payments/students/:id/approve
// ------------------------------------
export const approveSlip = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404);
      throw new Error("We couldn't find that student.");
    }

    // must be pending approval
    if (student.paymentStatus !== "PENDING_APPROVAL") {
      res.status(400);
      throw new Error("This payment is not waiting for approval.");
    }

    student.paymentStatus = "APPROVED";
    student.enrolmentStatus = "ACTIVE";

    await student.save();
    res.json({ message: "Payment approved,Student is ACTIVE", student });
  } catch (err) {
    next(err);
  }
};

// ------------------------------------
// ADMIN: Reject slip
// PUT /api/payments/students/:id/reject
// ------------------------------------
export const rejectSlip = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404);
      throw new Error("We couldn't find that student.");
    }

    // must be pending approval
    if (student.paymentStatus !== "PENDING_APPROVAL") {
      res.status(400);
      throw new Error("This payment is not waiting for approval.");
    }

    student.paymentStatus = "REJECTED";
    student.enrolmentStatus = "PENDING";

    await student.save();
    res.json({ message: "Payment rejected", student });
  } catch (err) {
    next(err);
  }
};

// ------------------------------------
// PARENT: Create Stripe checkout session
// POST /api/payments/stripe/checkout-session
// Body: { studentId }
// ------------------------------------
export const createCheckoutSession = async (req, res, next) => {
  try {
    // Guard: Stripe not configured
    if (!stripe) {
      res.status(500);
      throw new Error("Online payment is currently unavailable. Please try again later.");
    }

    const { studentId } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      res.status(404);
      throw new Error("We couldn't find that student.");
    }

    // only linked parent can pay
    if (String(student.parentInfo.parentUser) !== String(req.user._id)) {
      res.status(403);
      throw new Error("You do not have permission to do that.");
    }

    const amount = student.termFeeAmount > 0 ? student.termFeeAmount : 1000; // fallback

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "lkr",
            product_data: { name: `Term Fee - ${student.fullName}` },
            unit_amount: Math.round(amount * 100), // stripe uses cents
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.APP_URL}/payment-success?studentId=${student._id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL}/payment-cancel`,
      metadata: { studentId: String(student._id) },
    });

    // mark as started (webhook will finalize)
    student.paymentMethod = "STRIPE";
    student.paymentStatus = "PENDING_APPROVAL";
    student.stripe = {
      ...student.stripe,
      checkoutSessionId: session.id,
    };
    await student.save();

    res.json({ url: session.url });
  } catch (err) {
    next(err);
  }
};

// ------------------------------------
// STRIPE: Webhook handler (RAW body)
// POST /api/payments/stripe/webhook
// ------------------------------------
export const stripeWebhook = async (req, res) => {
  // If stripe is not configured, don't crash server
  if (!stripe) {
    return res.status(500).json({ message: "Online payment is currently unavailable. Please try again later." });
  }

  const sig = req.headers["stripe-signature"];

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body, // raw body from express.raw()
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // payment success
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const studentId = session.metadata?.studentId;

    if (studentId) {
      await Student.findByIdAndUpdate(studentId, {
        paymentMethod: "STRIPE",
        paymentStatus: "PAID_AUTO",
        enrolmentStatus: "ACTIVE",
        stripe: {
          checkoutSessionId: session.id,
          paymentIntentId: session.payment_intent || "",
          paidAt: new Date(),
        },
      });
    }
  }

  res.json({ received: true });
};
