const IEP_FIELD_LABELS = {
  si: {
    planTitle: "සැලැස්ම ශීර්ෂය",
    studentName: "ශිෂ්‍ය නාමය",
    academicYear: "අධ්‍යයන වසර",
    startDate: "ආරම්භ දිනය",
    endDate: "අවසාන් දිනය",
    planStatus: "සැලැස්ම තත්ත්වය",
    strengths: "ශක්තීන්",
    challenges: "අභියෝග",
    priorityAreas: "ප්‍රමුඛතා ක්ෂේත්‍ර",
    goals: "ඉලක්ක",
    parentHomeSupport: "ගෙදර සහාය",
    category: "වර්ගය",
    description: "විස්තරය",
    goalTitle: "ඉලක්ක ශීර්ෂය",
    goalDescription: "ඉලක්ක විස්තරය",
    goalCategory: "ඉලක්ක වර්ගය",
    baselineValue: "ආරම්භක අගය",
    targetValue: "ඉලක්ක අගය",
    measurementUnit: "මිනුම් ඒකකය",
    measurementMethod: "මිනුම් ක්‍රමය",
    reviewDate: "සමාලෝචන දිනය",
    currentValue: "වත්මන් අගය",
    progressPercent: "ප්‍රගතිය (%)",
    goalStatus: "ඉලක්ක තත්ත්වය",
  },
  ta: {
    planTitle: "திட்டத் தலைப்பு",
    studentName: "மாணவர் பெயர்",
    academicYear: "கல்வியாண்டு",
    startDate: "தொடக்க தேதி",
    endDate: "முடிவு தேதி",
    planStatus: "திட்ட நிலை",
    strengths: "வலிமைகள்",
    challenges: "சவால்கள்",
    priorityAreas: "முன்னுரிமை பகுதிகள்",
    goals: "இலக்குகள்",
    parentHomeSupport: "வீட்டு ஆதரவு",
    category: "வகை",
    description: "விளக்கம்",
    goalTitle: "இலக்கு தலைப்பு",
    goalDescription: "இலக்கு விளக்கம்",
    goalCategory: "இலக்கு வகை",
    baselineValue: "அடிப்படை மதிப்பு",
    targetValue: "இலக்கு மதிப்பு",
    measurementUnit: "அளவீட்டு அலகு",
    measurementMethod: "அளவீட்டு முறை",
    reviewDate: "மதிப்பாய்வு தேதி",
    currentValue: "தற்போதைய மதிப்பு",
    progressPercent: "முன்னேற்றம் (%)",
    goalStatus: "இலக்கு நிலை",
  },
};

function getLocalizedField(object, field, language) {
  if (!object || typeof object !== "object") return undefined;
  if (object[field] !== undefined) return object[field];

  const localizedLabel = IEP_FIELD_LABELS[language]?.[field];
  if (localizedLabel && object[localizedLabel] !== undefined) {
    return object[localizedLabel];
  }

  return undefined;
}

function normalizeGoal(localizedGoal, canonicalGoal, language) {
  const base = canonicalGoal || {};
  const localized = localizedGoal || {};

  return {
    ...base,
    ...localized,
    goalTitle: getLocalizedField(localized, "goalTitle", language) ?? base.goalTitle,
    goalDescription: getLocalizedField(localized, "goalDescription", language) ?? base.goalDescription,
    goalCategory: getLocalizedField(localized, "goalCategory", language) ?? base.goalCategory,
    baselineValue: getLocalizedField(localized, "baselineValue", language) ?? base.baselineValue,
    targetValue: getLocalizedField(localized, "targetValue", language) ?? base.targetValue,
    measurementUnit: getLocalizedField(localized, "measurementUnit", language) ?? base.measurementUnit,
    measurementMethod: getLocalizedField(localized, "measurementMethod", language) ?? base.measurementMethod,
    reviewDate: getLocalizedField(localized, "reviewDate", language) ?? base.reviewDate,
    currentValue: getLocalizedField(localized, "currentValue", language) ?? base.currentValue,
    progressPercent: getLocalizedField(localized, "progressPercent", language) ?? base.progressPercent,
    goalStatus: getLocalizedField(localized, "goalStatus", language) ?? base.goalStatus,
  };
}

function normalizePriorityArea(localizedArea, canonicalArea, language) {
  const base = canonicalArea || {};
  const localized = localizedArea || {};

  return {
    ...base,
    ...localized,
    category: getLocalizedField(localized, "category", language) ?? base.category,
    description: getLocalizedField(localized, "description", language) ?? base.description,
  };
}

export function mergeLocalizedPlan(localizedPlan, canonicalPlan, language = "en") {
  if (!canonicalPlan) return localizedPlan || null;
  if (!localizedPlan || language === "en") return canonicalPlan;

  const localizedGoals = getLocalizedField(localizedPlan, "goals", language);
  const localizedPriorityAreas = getLocalizedField(localizedPlan, "priorityAreas", language);

  return {
    ...canonicalPlan,
    ...localizedPlan,
    planTitle: getLocalizedField(localizedPlan, "planTitle", language) ?? canonicalPlan.planTitle,
    studentName: getLocalizedField(localizedPlan, "studentName", language) ?? canonicalPlan.studentName,
    academicYear: getLocalizedField(localizedPlan, "academicYear", language) ?? canonicalPlan.academicYear,
    startDate: getLocalizedField(localizedPlan, "startDate", language) ?? canonicalPlan.startDate,
    endDate: getLocalizedField(localizedPlan, "endDate", language) ?? canonicalPlan.endDate,
    planStatus: getLocalizedField(localizedPlan, "planStatus", language) ?? canonicalPlan.planStatus,
    strengths: getLocalizedField(localizedPlan, "strengths", language) ?? canonicalPlan.strengths,
    challenges: getLocalizedField(localizedPlan, "challenges", language) ?? canonicalPlan.challenges,
    priorityAreas: (Array.isArray(localizedPriorityAreas) ? localizedPriorityAreas : canonicalPlan.priorityAreas || [])
      .map((item, index) =>
        normalizePriorityArea(item, canonicalPlan.priorityAreas?.[index], language)
      ),
    goals: (Array.isArray(localizedGoals) ? localizedGoals : canonicalPlan.goals || []).map((goal, index) =>
      normalizeGoal(goal, canonicalPlan.goals?.[index], language)
    ),
  };
}
