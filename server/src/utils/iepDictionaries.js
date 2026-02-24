// server/src/utils/iepDictionaries.js
export const IEP_ENUM_I18N = {
  si: {
    planStatus: { DRAFT: "කෙටුම්පත", ACTIVE: "සක්‍රීය", CLOSED: "වසන ලදී" },
    goalStatus: { "Not Started": "ආරම්භ කර නැත", "In Progress": "ක්‍රියාත්මක වේ", Achieved: "සාක්ෂාත් කර ඇත" },
    goalCategory: { Reading: "කියවීම", Behavior: "හැසිරීම", Academic: "අධ්‍යාපනික", Behavioral: "හැසිරීම්" },
    measurementUnit: { Minutes: "මිනිත්තු", "Words per minute": "මිනිත්තුවකට වචන" },
    measurementMethod: { Observation: "නිරීක්ෂණය", "Weekly assessment": "සතිපතා ඇගයීම" },
    homeworkType: { Reading: "කියවීම", "Behavior Practice": "හැසිරීම් පුහුණුව" },
    priorityCategory: { Academic: "අධ්‍යාපනික", Behavioral: "හැසිරීම්" },
  },

  ta: {
    planStatus: { DRAFT: "வரைவுத் திட்டம்", ACTIVE: "செயலில்", CLOSED: "மூடப்பட்டது" },
    goalStatus: { "Not Started": "தொடங்கவில்லை", "In Progress": "நடைபெறுகிறது", Achieved: "அடைந்தது" },
    goalCategory: { Reading: "வாசிப்பு", Behavior: "நடத்தை", Academic: "கல்வி", Behavioral: "நடத்தை" },
    measurementUnit: { Minutes: "நிமிடங்கள்", "Words per minute": "நிமிடத்திற்கு சொற்கள்" },
    measurementMethod: { Observation: "கவனிப்பு", "Weekly assessment": "வாராந்த மதிப்பீடு" },
    homeworkType: { Reading: "வாசிப்பு", "Behavior Practice": "நடத்தை பயிற்சி" },
    priorityCategory: { Academic: "கல்வி", Behavioral: "நடத்தை" },
  },
};

export const mapEnum = (lang, group, value) => {
  if (!lang || lang === "en") return value;
  if (!value) return value;
  return IEP_ENUM_I18N?.[lang]?.[group]?.[value] || value;
};