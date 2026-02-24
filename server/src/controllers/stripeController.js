import Stripe from "stripe";
import Student from "../models/studentModel.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// PARENT: Create checkout session
// POST /api/payments/stripe/checkout-session
export const createCheckoutSession = async (req, res, next) => {
  try {
    const { studentId } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      res.status(404);
      throw new Error("Student not found");
    }

    // only linked parent
    if (String(student.parentInfo.parentUser) !== String(req.user._id)) {
      res.status(403);
      throw new Error("Forbidden");
    }

    const amountLKR = student.termFeeAmount || 5000; // default sample amount

    // Stripe test mode supports many currencies; use LKR if your account allows.
    // If LKR not available in your test account, use USD for sandbox.
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "lkr",
            product_data: { name: "Term Fee Payment" },
            unit_amount: amountLKR * 100, // cents
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.APP_URL}/payment-success?studentId=${studentId}`,
      cancel_url: `${process.env.APP_URL}/payment-cancel?studentId=${studentId}`,
      metadata: {
        studentId: String(studentId),
      },
    });

    // Save session id
    student.paymentMethod = "STRIPE";
    student.stripe.checkoutSessionId = session.id;
    await student.save();

    res.json({ url: session.url });
  } catch (err) {
    next(err);
  }
};

// STRIPE WEBHOOK
export const stripeWebhook = async (req, res, next) => {
  try {
    const sig = req.headers["stripe-signature"];
    let event;

    event = stripe.webhooks.constructEvent(
      req.body, // must be raw body
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    // Payment success
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const studentId = session.metadata?.studentId;

      if (studentId) {
        const student = await Student.findById(studentId);
        if (student) {
          student.paymentMethod = "STRIPE";
          student.paymentStatus = "PAID_AUTO";
          student.enrolmentStatus = "ACTIVE"; // auto activate
          student.stripe.paymentIntentId = session.payment_intent || "";
          student.stripe.paidAt = new Date();

          await student.save();
        }
      }
    }

    res.json({ received: true });
  } catch (err) {
    // Stripe needs 400 on signature errors
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
};