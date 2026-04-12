// src/utils/mailer.js
import nodemailer from "nodemailer";

const transporterCache = new Map();

const getProfile = (profile = "AUTH") => String(profile || "AUTH").toUpperCase();

const getCfg = (profile) => {
  const p = getProfile(profile);

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);

  const user = process.env[`${p}_SMTP_USER`];
  const pass = process.env[`${p}_SMTP_PASS`];
  const from = process.env[`${p}_MAIL_FROM`];
  const redirectTo = process.env[`${p}_MAIL_REDIRECT_TO`];

  return { p, host, port, user, pass, from, redirectTo };
};

const getTransporter = (profile) => {
  const { p, host, port, user, pass } = getCfg(profile);

  if (transporterCache.has(p)) return transporterCache.get(p);

  if (!user || !pass) {
    throw new Error(`Missing SMTP creds for profile ${p}. Check ${p}_SMTP_USER / ${p}_SMTP_PASS`);
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: false, // 587 uses STARTTLS
    auth: { user, pass },
    family: 4, // force IPv4 — Render free tier blocks outbound IPv6
    connectionTimeout: Number(process.env.SMTP_CONNECTION_TIMEOUT_MS || 10000),
    greetingTimeout: Number(process.env.SMTP_GREETING_TIMEOUT_MS || 10000),
    socketTimeout: Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 20000),
  });

  transporterCache.set(p, transporter);
  return transporter;
};

export const sendEmail = async ({
  to,
  subject,
  html,
  text = "",
  attachments = [],
  profile = "AUTH",
}) => {
  const { from, redirectTo } = getCfg(profile);
  const transporter = getTransporter(profile);

  const originalTo = Array.isArray(to) ? to.join(",") : String(to || "");

  const isTestDomain = /@test\.com$/i.test(originalTo.trim());
  const finalTo = redirectTo && isTestDomain ? redirectTo : originalTo;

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

  if (!from) throw new Error(`Missing ${getProfile(profile)}_MAIL_FROM in .env`);

  await transporter.sendMail({
    from,
    to: finalTo,
    subject,
    text,
    html: finalHtml,
    attachments,
  });
};

// Optional wrappers (cleaner imports)
export const sendAuthEmail = (payload) => sendEmail({ ...payload, profile: "AUTH" });
export const sendMeetingEmail = (payload) => sendEmail({ ...payload, profile: "MEETING" });
