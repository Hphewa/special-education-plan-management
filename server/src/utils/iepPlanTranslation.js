// server/src/utils/iepPlanTranslation.js

import { translateText } from "./translate.js";
import { mapEnum } from "./iepDictionaries.js";

const isSupportedLang = (lang) => ["si", "ta", "en"].includes(lang);

const detectSource = (text) => {
  if (!text || typeof text !== "string") return "en";
  if (/[\u0D80-\u0DFF]/.test(text)) return "si";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  return "en";
};

const safeTranslate = async (text, target) => {
  if (!text || typeof text !== "string" || !text.trim()) return text;
  if (!target || target === "en") return text;

  const source = detectSource(text);
  if (source === target) return text;

  try {
    return await translateText({ text, target, source });
  } catch (e) {
    console.error("Translate failed:", e.message);
    return text; // fallback
  }
};

export const translateIEPPlanForParent = async (plan, lang) => {
  if (!lang || !isSupportedLang(lang) || lang === "en") return plan;

  const p = plan.toObject ? plan.toObject() : plan;

  //  translate values
  p.planTitle = await safeTranslate(p.planTitle, lang);
  p.studentName = await safeTranslate(p.studentName, lang);
  p.planStatus = mapEnum(lang, "planStatus", p.planStatus);

  p.strengths = await Promise.all((p.strengths || []).map((s) => safeTranslate(s, lang)));
  p.challenges = await Promise.all((p.challenges || []).map((c) => safeTranslate(c, lang)));

  p.priorityAreas = await Promise.all(
    (p.priorityAreas || []).map(async (a) => ({
      ...a,
      category: mapEnum(lang, "priorityCategory", a.category),
      description: await safeTranslate(a.description, lang),
    }))
  );

  p.goals = await Promise.all(
    (p.goals || []).map(async (g) => ({
      ...g,
      goalTitle: await safeTranslate(g.goalTitle, lang),
      goalDescription: await safeTranslate(g.goalDescription, lang),
      goalCategory: mapEnum(lang, "goalCategory", g.goalCategory),
      measurementUnit: mapEnum(lang, "measurementUnit", g.measurementUnit),
      measurementMethod: mapEnum(lang, "measurementMethod", g.measurementMethod),
      goalStatus: mapEnum(lang, "goalStatus", g.goalStatus),
    }))
  );

  p.parentHomeSupport = await Promise.all(
    (p.parentHomeSupport || []).map(async (hs) => ({
      ...hs,
      homeSupportInstruction: await safeTranslate(hs.homeSupportInstruction, lang),
      homeworkType: mapEnum(lang, "homeworkType", hs.homeworkType),
      parentComment: await safeTranslate(hs.parentComment, lang),
    }))
  );

  return p;
};
