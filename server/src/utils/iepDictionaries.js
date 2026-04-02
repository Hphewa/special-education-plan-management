export const IEP_ENUM_I18N = {
  si: {
    planStatus: {
      DRAFT: "කෙටුම්පත",
      ACTIVE: "සක්‍රීය",
      CLOSED: "වසන ලදී",
    },
    goalStatus: {
      "Not Started": "ආරම්භ කර නැත",
      "In Progress": "ක්‍රියාත්මක වේ",
      Achieved: "සාක්ෂාත් කර ඇත",
    },
    goalCategory: {
      Reading: "කියවීම",
      Math: "ගණිතය",
      Behavior: "හැසිරීම",
      Communication: "සන්නිවේදනය",
      Other: "වෙනත්",
    },
    measurementUnit: {
      "Words per minute": "මිනිත්තුවකට වචන",
      Minutes: "මිනිත්තු",
      Percentage: "ප්‍රතිශතය",
      Score: "ලකුණු",
    },
    measurementMethod: {
      Observation: "නිරීක්ෂණය",
      "Weekly assessment": "සතිපතා ඇගයීම",
      "Quiz results": "ප්‍රශ්න විචාර ප්‍රතිඵල",
    },
    homeworkType: {
      Reading: "කියවීම",
      "Behavior Practice": "හැසිරීම් පුහුණුව",
    },
    priorityCategory: {
      Academic: "අධ්‍යාපනික",
      Behavioral: "හැසිරීම්",
      Social: "සමාජීය",
      Emotional: "චිත්තවේගීය",
      "Motor Skills": "චලන කුසලතා",
    },
  },
  ta: {
    planStatus: {
      DRAFT: "வரைவுத் திட்டம்",
      ACTIVE: "செயலில்",
      CLOSED: "மூடப்பட்டது",
    },
    goalStatus: {
      "Not Started": "தொடங்கவில்லை",
      "In Progress": "நடைபெறுகிறது",
      Achieved: "அடைந்தது",
    },
    goalCategory: {
      Reading: "வாசிப்பு",
      Math: "கணிதம்",
      Behavior: "நடத்தை",
      Communication: "தொடர்பு",
      Other: "மற்றவை",
    },
    measurementUnit: {
      "Words per minute": "நிமிடத்திற்கு சொற்கள்",
      Minutes: "நிமிடங்கள்",
      Percentage: "சதவீதம்",
      Score: "மதிப்பெண்",
    },
    measurementMethod: {
      Observation: "கவனிப்பு",
      "Weekly assessment": "வாராந்த மதிப்பீடு",
      "Quiz results": "வினாடி வினா முடிவுகள்",
    },
    homeworkType: {
      Reading: "வாசிப்பு",
      "Behavior Practice": "நடத்தை பயிற்சி",
    },
    priorityCategory: {
      Academic: "கல்வி",
      Behavioral: "நடத்தை",
      Social: "சமூக",
      Emotional: "உணர்ச்சி",
      "Motor Skills": "இயக்கத் திறன்கள்",
    },
  },
};

export const mapEnum = (lang, group, value) => {
  if (!lang || lang === "en") return value;
  if (!value) return value;
  return IEP_ENUM_I18N?.[lang]?.[group]?.[value] || value;
};
