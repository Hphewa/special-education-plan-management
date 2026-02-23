import { google } from "googleapis";

const isEnabled = () =>
  String(process.env.GOOGLE_CALENDAR_ENABLED || "false") === "true";

const getOAuthClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !redirectUri || !refreshToken) {
    throw new Error("Google Calendar env vars missing (CLIENT_ID/SECRET/REDIRECT_URI/REFRESH_TOKEN)");
  }

  const oAuth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  oAuth2Client.setCredentials({ refresh_token: refreshToken });
  return oAuth2Client;
};

const getCalendarId = () =>
  process.env.GOOGLE_CALENDAR_ID || "primary";

const getTimezone = () =>
  process.env.GOOGLE_TIMEZONE || "Asia/Colombo";

/**
 * ✅ Create Calendar event
 * - Always puts meeting link into `location` + `description` (clickable)
 * - ONLY creates Google Meet conferencing when platform === "GOOGLE_MEET"
 * - For ZOOM/TEAMS: conferenceData is NOT used (prevents "Join with Google Meet")
 * - Guests cannot modify event (parents can't edit/delete organizer's event)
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
    console.log(
      `[CAL_DISABLED] Would create calendar event: ${title}`,
      attendees
    );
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

    attendees: (attendees || [])
      .filter(Boolean)
      .map((email) => ({ email })),

    // ✅ important: parents/guests cannot modify/delete organizer event
    guestsCanModify: false,
    guestsCanInviteOthers: false,
    guestsCanSeeOtherGuests: true,
  };

  // ✅ ONLY GOOGLE_MEET gets conferenceData (prevents Meet button on Zoom/Teams)
  let conferenceDataVersion = undefined;

  if (platform === "GOOGLE_MEET") {
    conferenceDataVersion = 1;
    event.conferenceData = {
      createRequest: {
        requestId: `sep-${Date.now()}`, // unique
      },
    };
  }

  // ✅ Insert event and send invites
  const response = await calendar.events.insert({
    calendarId,
    requestBody: event,
    sendUpdates: "all",
    ...(conferenceDataVersion ? { conferenceDataVersion } : {}),
  });

  const created = response.data;

  // Prefer Google’s event link
  return {
    googleEventId: created.id || "",
    googleEventLink: created.htmlLink || "",
  };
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
    sendUpdates: "all",
  });
};