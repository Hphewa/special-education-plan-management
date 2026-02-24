// server/src/utils/translate.js
import { TranslationServiceClient } from "@google-cloud/translate";

const client = new TranslationServiceClient();

export async function translateText({ text, target = "si", source }) {
  if (!text || typeof text !== "string" || !text.trim()) {
    throw new Error("text is required");
  }

  // Google Project ID is inside the service account JSON automatically
  // but we still need to provide the project location path.
  // "global" is fine for normal usage.
  const projectId = await client.getProjectId();
  const location = "global";

  const request = {
    parent: `projects/${projectId}/locations/${location}`,
    contents: [text],
    mimeType: "text/plain",
    targetLanguageCode: target,
  };

  if (source) request.sourceLanguageCode = source;

  const [response] = await client.translateText(request);

  const translated =
    response.translations?.[0]?.translatedText || "";

  return translated;
}