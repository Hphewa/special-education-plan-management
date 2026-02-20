import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false, // 587 uses STARTTLS (secure: false)
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS, // ✅ must be Gmail App Password
    },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: Array.isArray(to) ? to.join(",") : to, // ✅ NEW: supports array or string
    subject,
    html,
  });
};