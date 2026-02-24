import express from "express";
import { google } from "googleapis";

const router = express.Router();

// ✅ Create client only when route is called (ensures env is loaded)
const getOAuthClient = () => {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new Error("Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI in .env");
  }

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );
};

router.get("/auth-url", (req, res, next) => {
  try {
    const oAuth2Client = getOAuthClient();

    const url = oAuth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: ["https://www.googleapis.com/auth/calendar"],
    });

    res.json({ url });
  } catch (e) {
    next(e);
  }
});

router.get("/oauth2callback", async (req, res, next) => {
  try {
    const code = req.query.code;
    const oAuth2Client = getOAuthClient();

    const { tokens } = await oAuth2Client.getToken(code);
    res.json(tokens); // ✅ copy refresh_token from response
  } catch (e) {
    next(e);
  }
});

export default router;