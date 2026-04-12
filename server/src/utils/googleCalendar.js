import { google } from "googleapis";

const isEnabled = () =>
  String(process.env.GOOGLE_CALENDAR_ENABLED || "false").toLowerCase() === "true";

const getOAuthClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !redirectUri || !refreshToken) {
    throw new Error(
      "Google Calendar env vars missing (CLIENT_ID/SECRET/REDIRECT_URI/REFRESH_TOKEN)"
    );
  }

  const oAuth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  oAuth2Client.setCredentials({ refresh_token: refreshToken });
  return oAuth2Client;
};

const getCalendarId = () => process.env.GOOGLE_CALENDAR_ID || "primary";
const getTimezone = () => process.env.GOOGLE_TIMEZONE || "Asia/Colombo";
const getSendUpdatesMode = () => {
  const raw = String(process.env.GOOGLE_CALENDAR_SEND_UPDATES || "all").trim().toLowerCase();
  if (raw === "externalonly") return "externalOnly";
  if (raw === "none") return "none";
  return "all";
};
const getInviteOverrideEmails = () =>
  String(process.env.GOOGLE_INVITE_OVERRIDE_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

const buildAttendeePayload = (attendees = []) => {
  const overrideEmails = getInviteOverrideEmails();
  const finalEmails = overrideEmails.length
    ? overrideEmails
    : attendees.map((email) => String(email || "").trim().toLowerCase()).filter(Boolean);

  return [...new Set(finalEmails)].map((email) => ({ email }));
};

/**
 * Create Calendar event
 * - meetingLink is placed into `location` + `description` (clickable)
 * - For ZOOM/TEAMS: no conferenceData (prevents "Join with Google Meet")
 * - For GOOGLE_MEET:
 *    - if meetingLink is provided -> use it (no auto meet mismatch)
 *    - if meetingLink is empty -> create conferenceData to generate Meet
 */
export const createCalendarEvent = async ({
  title,
  description,
  startAt,
  endAt,
  attendees = [],
  platform,
  meetingLink,
}) => {
  if (!isEnabled()) {
    console.log(`[CAL_DISABLED] Would create calendar event: ${title}`, attendees);
    return { googleEventId: "", googleEventLink: "" };
  }

  const auth = getOAuthClient();
  const calendar = google.calendar({ version: "v3", auth });

  const tz = getTimezone();
  const calendarId = getCalendarId();

  const event = {
    summary: title,
    description: description || "",
    location: meetingLink || "",
    start: { dateTime: new Date(startAt).toISOString(), timeZone: tz },
    end: { dateTime: new Date(endAt).toISOString(), timeZone: tz },
    attendees: buildAttendeePayload(attendees || []),

    guestsCanModify: false,
    guestsCanInviteOthers: false,
    guestsCanSeeOtherGuests: true,
  };

  // Only generate Meet if platform is GOOGLE_MEET AND no link provided
  let conferenceDataVersion;
  if (platform === "GOOGLE_MEET" && !meetingLink) {
    conferenceDataVersion = 1;
    event.conferenceData = {
      createRequest: { requestId: `sep-${Date.now()}` },
    };
  }

  const response = await calendar.events.insert({
    calendarId,
    requestBody: event,
    // Attendees must receive Google Calendar create/update/cancel notices so
    // their calendar entries stay in sync with SEP meeting changes.
    sendUpdates: getSendUpdatesMode(),
    ...(conferenceDataVersion ? { conferenceDataVersion } : {}),
  });

  const created = response.data;

  return {
    googleEventId: created.id || "",
    googleEventLink: created.htmlLink || "",
  };
};

/**
 *  Update Calendar event (title/time/link/description)
 * - keeps same eventId
 * - does not change permissions
 */
export const updateCalendarEvent = async ({
  googleEventId,
  title,
  description,
  startAt,
  endAt,
  attendees = [],
  meetingLink,
}) => {
  if (!googleEventId) return;

  if (!isEnabled()) {
    console.log(`[CAL_DISABLED] Would update calendar event: ${googleEventId}`);
    return;
  }

  const auth = getOAuthClient();
  const calendar = google.calendar({ version: "v3", auth });

  const tz = getTimezone();
  const calendarId = getCalendarId();
  const overrideEmails = getInviteOverrideEmails();
  const requestBody = {
    summary: title,
    description: description || "",
    location: meetingLink || "",
    start: { dateTime: new Date(startAt).toISOString(), timeZone: tz },
    end: { dateTime: new Date(endAt).toISOString(), timeZone: tz },
    guestsCanModify: false,
    guestsCanInviteOthers: false,
    guestsCanSeeOtherGuests: true,
  };

  if (overrideEmails.length || (attendees || []).length) {
    requestBody.attendees = buildAttendeePayload(attendees || []);
  }

  await calendar.events.patch({
    calendarId,
    eventId: googleEventId,
    sendUpdates: getSendUpdatesMode(),
    requestBody,
  });
};

export const deleteCalendarEvent = async (googleEventId) => {
  if (!googleEventId) return;

  if (!isEnabled()) {
    console.log(`[CAL_DISABLED] Would delete calendar event: ${googleEventId}`);
    return;
  }

  const auth = getOAuthClient();
  const calendar = google.calendar({ version: "v3", auth });

  const calendarId = getCalendarId();

  await calendar.events.delete({
    calendarId,
    eventId: googleEventId,
    sendUpdates: getSendUpdatesMode(),
  });
};
