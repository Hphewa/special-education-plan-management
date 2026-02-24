// server/src/utils/activityDictionaries.js
export const ACTIVITY_ENUM_I18N = {
  si: {
    activityType: {
      READING: "කියවීම",
      LISTENING: "සවන් දීම",
      DRAWING: "ඇඳීම",
      SPEAKING: "කතා කිරීම",
      QUIZ: "ප්‍රශ්නාවලිය",
      PRACTICE: "පුහුණුව",
      OTHER: "වෙනත්",
    },
    activityMode: { SCHOOL: "පාසල්", HOMEWORK: "ගෙදර වැඩ" },
    activityStatus: {
      ASSIGNED: "පවරා ඇත",
      IN_PROGRESS: "සිදුවෙමින් පවතී",
      SUBMITTED: "ඉදිරිපත් කළා",
      COMPLETED: "සම්පූර්ණයි",
      OVERDUE: "කල් ඉකුත්",
    },
    uploadTypes: { IMAGE: "රූපය", AUDIO: "ශ්‍රව්‍යය", VIDEO: "වීඩියෝ", DOC: "ලේඛනය" },
  },

  ta: {
    activityType: {
      READING: "வாசிப்பு",
      LISTENING: "கேட்குதல்",
      DRAWING: "வரைதல்",
      SPEAKING: "பேசுதல்",
      QUIZ: "வினாடி வினா",
      PRACTICE: "பயிற்சி",
      OTHER: "மற்றவை",
    },
    activityMode: { SCHOOL: "பள்ளி", HOMEWORK: "வீட்டுப்பாடம்" },
    activityStatus: {
      ASSIGNED: "ஒதுக்கப்பட்டது",
      IN_PROGRESS: "நடைபெறுகிறது",
      SUBMITTED: "சமர்ப்பிக்கப்பட்டது",
      COMPLETED: "முடிந்தது",
      OVERDUE: "காலாவதி",
    },
    uploadTypes: { IMAGE: "படம்", AUDIO: "ஒலி", VIDEO: "வீடியோ", DOC: "ஆவணம்" },
  },
};

export const mapActivityEnum = (lang, group, value) => {
  if (!lang || lang === "en") return value;
  if (!value) return value;
  return ACTIVITY_ENUM_I18N?.[lang]?.[group]?.[value] || value;
};