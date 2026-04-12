// src/utils/mailer.js
import dns from "dns/promises";
import nodemailer from "nodemailer";

const transporterCache = new Map();

const getProfile = (profile = "AUTH") => String(profile || "AUTH").toUpperCase();

const truthy = (value, fallback = false) => {
  if (value === undefined || value === null || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
};

const getCfg = (profile) => {
  const p = getProfile(profile);

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined ? truthy(process.env.SMTP_SECURE) : port === 465;
  const forceIPv4 = truthy(process.env.SMTP_FORCE_IPV4, true);
  const allowPortFallback = truthy(process.env.SMTP_ALLOW_PORT_FALLBACK, true);

  const user = process.env[`${p}_SMTP_USER`];
  const pass = process.env[`${p}_SMTP_PASS`];
  const from = process.env[`${p}_MAIL_FROM`];
  const redirectTo = process.env[`${p}_MAIL_REDIRECT_TO`];

  return { p, host, port, secure, forceIPv4, allowPortFallback, user, pass, from, redirectTo };
};

const resolveSmtpHost = async (host, forceIPv4) => {
  if (!host) throw new Error("Missing SMTP_HOST in environment configuration");
  if (!forceIPv4) return { connectHost: host, servername: host };

  try {
    const [ipv4] = await dns.resolve4(host);
    if (ipv4) return { connectHost: ipv4, servername: host };
  } catch {
    // Fall back to hostname if IPv4 resolution fails.
  }

  return { connectHost: host, servername: host };
};

const buildTransporter = async ({ host, port, secure, user, pass, forceIPv4 }) => {
  const { connectHost, servername } = await resolveSmtpHost(host, forceIPv4);

  return nodemailer.createTransport({
    host: connectHost,
    port,
    secure,
    auth: { user, pass },
    family: forceIPv4 ? 4 : 0,
    requireTLS: !secure,
    tls: {
      servername,
      minVersion: "TLSv1.2",
    },
    connectionTimeout: Number(process.env.SMTP_CONNECTION_TIMEOUT_MS || 10000),
    greetingTimeout: Number(process.env.SMTP_GREETING_TIMEOUT_MS || 10000),
    socketTimeout: Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 20000),
  });
};

const getTransporter = async (profile, override = null) => {
  const { p, host, port, secure, forceIPv4, user, pass } = getCfg(profile);
  const resolvedPort = override?.port || port;
  const resolvedSecure = override?.secure ?? secure;
  const cacheKey = `${p}:${resolvedPort}:${resolvedSecure}`;

  if (transporterCache.has(cacheKey)) return transporterCache.get(cacheKey);

  if (!user || !pass) {
    throw new Error(`Missing SMTP creds for profile ${p}. Check ${p}_SMTP_USER / ${p}_SMTP_PASS`);
  }

  const transporter = await buildTransporter({
    host,
    port: resolvedPort,
    secure: resolvedSecure,
    user,
    pass,
    forceIPv4,
  });

  transporterCache.set(cacheKey, transporter);
  return transporter;
};

const shouldRetryWithAlternatePort = (error) => {
  const code = String(error?.code || "").toUpperCase();
  const msg = String(error?.message || "").toLowerCase();

  return (
    code === "ETIMEDOUT" ||
    code === "ESOCKET" ||
    code === "ECONNECTION" ||
    code === "ENETUNREACH" ||
    msg.includes("timeout") ||
    msg.includes("connection") ||
    msg.includes("network")
  );
};

export const sendEmail = async ({
  to,
  subject,
  html,
  text = "",
  attachments = [],
  profile = "AUTH",
}) => {
  const { from, redirectTo, port, secure, allowPortFallback } = getCfg(profile);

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

  const payload = {
    from,
    to: finalTo,
    subject,
    text,
    html: finalHtml,
    attachments,
  };

  try {
    const transporter = await getTransporter(profile);
    await transporter.sendMail(payload);
  } catch (error) {
    const alternatePort = port === 465 ? 587 : 465;
    const alternateSecure = alternatePort === 465;

    if (
      allowPortFallback &&
      shouldRetryWithAlternatePort(error) &&
      (alternatePort !== port || alternateSecure !== secure)
    ) {
      const fallbackTransporter = await getTransporter(profile, {
        port: alternatePort,
        secure: alternateSecure,
      });
      await fallbackTransporter.sendMail(payload);
      return;
    }

    throw error;
  }
};

export const sendAuthEmail = (payload) => sendEmail({ ...payload, profile: "AUTH" });
export const sendMeetingEmail = (payload) => sendEmail({ ...payload, profile: "MEETING" });
