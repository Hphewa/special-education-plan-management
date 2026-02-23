import axios from "axios";

const GOOGLE_ENDPOINT = "https://translation.googleapis.com/language/translate/v2";

export const translateText = async (text, targetLang) => {
  if (!text || typeof text !== "string" || !text.trim()) return text;

  if (!targetLang) {
    throw new Error("Missing target language (lang query param is required)");
  }

  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_TRANSLATE_API_KEY is missing in .env");
  }

  try {
    const response = await axios.post(
      `${GOOGLE_ENDPOINT}?key=${apiKey}`,
      {
        q: text,
        target: targetLang,
        format: "text",
      },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 15000,
      }
    );

    return response.data?.data?.translations?.[0]?.translatedText ?? text;
  } catch (err) {
    // ✅ print Google error clearly
    const status = err.response?.status;
    const data = err.response?.data;
    console.error("Google Translate Error:", status, JSON.stringify(data, null, 2));
    throw err; // keep throwing so your error handler catches it
  }
};