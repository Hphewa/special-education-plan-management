import express from "express";
import { sendMeetingEmail as sendEmail } from "../utils/mailer.js";

const router = express.Router();

router.post("/send", async (req, res, next) => {
  try {
    const { to } = req.body;

    await sendEmail({
      to,
      subject: "SMTP Test ",
      html: "<h3>Mailer works!</h3><p>This is a test email.</p>",
    });

    res.json({ message: "Email sent" });
  } catch (err) {
    next(err);
  }
});

export default router;