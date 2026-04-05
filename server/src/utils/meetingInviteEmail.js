import { sendMeetingEmail } from "./mailer.js";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const pad = (value) => String(value).padStart(2, "0");

const formatUtcStamp = (value) => {
  const date = new Date(value);
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}` +
    "T" +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}` +
    "Z"
  );
};

const sanitizeIcsText = (value = "") =>
  String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");

const isPlaceholderEmail = (email = "") => {
  const normalized = String(email).trim().toLowerCase();
  return normalized.endsWith("@example.com") || normalized.endsWith("@test.com");
};

const looksLikeEmail = (email = "") => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

const buildInviteHtml = ({
  mode,
  recipientName,
  title,
  meetingType,
  startAt,
  endAt,
  platform,
  meetingLink,
  objectives,
  agendaNotes,
  organizerName,
}) => `
  <div style="font-family:Arial,sans-serif;color:#1f2937;line-height:1.6">
    <h2 style="margin-bottom:8px">SEP System Meeting ${mode === "cancel" ? "Cancellation" : mode === "update" ? "Update" : "Invitation"}</h2>
    <p>Hello ${escapeHtml(recipientName || "there")},</p>
    <p>${
      mode === "cancel"
        ? "A SEP System meeting has been cancelled."
        : mode === "update"
          ? "A SEP System meeting has been updated."
          : "You have been invited to a meeting in SEP System."
    }</p>
    <table style="border-collapse:collapse;margin:16px 0">
      <tr><td style="padding:4px 12px 4px 0"><b>Title:</b></td><td>${escapeHtml(title)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Type:</b></td><td>${escapeHtml(meetingType)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Start:</b></td><td>${escapeHtml(
        new Date(startAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })
      )}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>End:</b></td><td>${escapeHtml(
        new Date(endAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })
      )}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Platform:</b></td><td>${escapeHtml(platform)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Organizer:</b></td><td>${escapeHtml(organizerName)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Meeting link:</b></td><td>${
        meetingLink
          ? `<a href="${escapeHtml(meetingLink)}">${escapeHtml(meetingLink)}</a>`
          : "Not provided"
      }</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Objectives:</b></td><td>${escapeHtml(
        objectives || "-"
      )}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><b>Agenda:</b></td><td>${escapeHtml(
        agendaNotes || "-"
      )}</td></tr>
    </table>
    <p>${
      mode === "cancel"
        ? "An attached calendar cancellation file is included so your calendar can remove the event."
        : "An attached calendar file is included so your calendar can add or update the event."
    }</p>
    <p>Thank you,<br/>SEP System</p>
  </div>
`;

const buildInviteText = ({
  mode,
  title,
  meetingType,
  startAt,
  endAt,
  platform,
  meetingLink,
  objectives,
  agendaNotes,
  organizerName,
}) =>
  [
    `SEP System Meeting ${mode === "cancel" ? "Cancellation" : mode === "update" ? "Update" : "Invitation"}`,
    "",
    `Title: ${title}`,
    `Type: ${meetingType}`,
    `Start: ${new Date(startAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}`,
    `End: ${new Date(endAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}`,
    `Platform: ${platform}`,
    `Organizer: ${organizerName}`,
    `Meeting link: ${meetingLink || "Not provided"}`,
    `Objectives: ${objectives || "-"}`,
    `Agenda: ${agendaNotes || "-"}`,
  ].join("\n");

const buildIcsContent = ({
  uid,
  method,
  status,
  sequence,
  title,
  description,
  startAt,
  endAt,
  meetingLink,
  organizerName,
  organizerEmail,
  attendeeEmail,
}) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SEP System//Meeting Invite//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${method}`,
    "BEGIN:VEVENT",
    `UID:${sanitizeIcsText(uid)}`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    `DTSTART:${formatUtcStamp(startAt)}`,
    `DTEND:${formatUtcStamp(endAt)}`,
    `SUMMARY:${sanitizeIcsText(title)}`,
    `DESCRIPTION:${sanitizeIcsText(description)}`,
    `LOCATION:${sanitizeIcsText(meetingLink || "")}`,
    `ORGANIZER;CN=${sanitizeIcsText(organizerName)}:mailto:${sanitizeIcsText(organizerEmail)}`,
    `ATTENDEE;CN=${sanitizeIcsText(attendeeEmail)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${sanitizeIcsText(
      attendeeEmail
    )}`,
    `STATUS:${status}`,
    `SEQUENCE:${sequence}`,
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

export const sendMeetingInviteEmails = async ({
  mode = "create",
  recipients = [],
  title,
  meetingType,
  startAt,
  endAt,
  platform,
  meetingLink,
  objectives,
  agendaNotes,
  organizerName,
  organizerEmail,
  googleEventLink,
  meetingId,
  sequence = 0,
}) => {
  if (process.env.NODE_ENV === "test") {
    return [...new Set(recipients.map((email) => String(email || "").trim().toLowerCase()))]
      .filter(Boolean)
      .map((email) => ({ email, status: "skipped" }));
  }

  const uniqueRecipients = [
    ...new Set(recipients.map((email) => String(email || "").trim().toLowerCase())),
  ];
  const results = [];
  const method = mode === "cancel" ? "CANCEL" : "REQUEST";
  const status = mode === "cancel" ? "CANCELLED" : "CONFIRMED";
  const subjectPrefix =
    mode === "cancel" ? "Cancelled" : mode === "update" ? "Updated invitation" : "Invitation";
  const filename =
    mode === "cancel" ? "sep-meeting-cancel.ics" : "sep-meeting-invite.ics";

  for (const recipient of uniqueRecipients) {
    if (!looksLikeEmail(recipient) || isPlaceholderEmail(recipient)) {
      results.push({ email: recipient, status: "skipped" });
      continue;
    }

    const descriptionLines = [
      `Type: ${meetingType}`,
      `Platform: ${platform}`,
      `Objectives: ${objectives || "-"}`,
      `Agenda: ${agendaNotes || "-"}`,
      `Meeting link: ${meetingLink || "Not provided"}`,
      `Calendar link: ${googleEventLink || "Not provided"}`,
    ];

    const icsContent = buildIcsContent({
      uid: `${meetingId || "meeting"}-${recipient}`,
      method,
      status,
      sequence,
      title: `SEP - ${meetingType} - ${title}`,
      description: descriptionLines.join("\n"),
      startAt,
      endAt,
      meetingLink,
      organizerName,
      organizerEmail,
      attendeeEmail: recipient,
    });

    try {
      await sendMeetingEmail({
        to: recipient,
        subject: `${subjectPrefix}: SEP - ${meetingType} - ${title}`,
        text: buildInviteText({
          mode,
          title,
          meetingType,
          startAt,
          endAt,
          platform,
          meetingLink,
          objectives,
          agendaNotes,
          organizerName,
        }),
        html: buildInviteHtml({
          mode,
          recipientName: recipient,
          title,
          meetingType,
          startAt,
          endAt,
          platform,
          meetingLink,
          objectives,
          agendaNotes,
          organizerName,
        }),
        attachments: [
          {
            filename,
            content: icsContent,
            contentType: `text/calendar; charset=utf-8; method=${method}`,
          },
        ],
      });

      results.push({ email: recipient, status: "sent" });
    } catch (error) {
      results.push({ email: recipient, status: "failed", error: error.message });
    }
  }

  return results;
};
