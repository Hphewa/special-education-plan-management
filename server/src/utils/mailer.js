import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false, // 587 uses STARTTLS
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS, // Gmail App Password
    },
  });

  // Support array or string receiver input
  const originalTo = Array.isArray(to) ? to.join(",") : String(to || "");

  // DEV redirect: if email ends with @test.com, send to MAIL_REDIRECT_TO instead
  const redirectTo = process.env.MAIL_REDIRECT_TO;
  const isTestDomain = /@test\.com$/i.test(originalTo.trim());
  const finalTo = redirectTo && isTestDomain ? redirectTo : originalTo;

  // Add a small note into the email when redirecting (helps in viva explanation)
  const finalHtml =
    redirectTo && isTestDomain
      ? `
        <div style="border:1px solid #ddd;padding:10px;margin-bottom:12px">
          <b>Dev Redirect Enabled</b><br/>
          Original receiver: <b>${originalTo}</b><br/>
          Redirected to: <b>${finalTo}</b>
        </div>
        ${html}
      `
      : html;

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: finalTo,
    subject,
    html: finalHtml,
  });
};