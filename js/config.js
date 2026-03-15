export const tabs = [
  { id: "home", label: "ホーム", icon: "HP" },
  { id: "weights", label: "体重", icon: "WT" },
  { id: "meals", label: "食事", icon: "ML" },
  { id: "exercises", label: "運動", icon: "EX" },
  { id: "analysis", label: "分析", icon: "AN" },
  { id: "settings", label: "設定", icon: "ST" },
];

export const storageKeys = {
  settings: "ai-diet-coach:settings",
  weights: "ai-diet-coach:weights",
  meals: "ai-diet-coach:meals",
  exercises: "ai-diet-coach:exercises",
};

export const defaultSettings = {
  name: "",
  heightCm: "",
  startWeight: "",
  targetWeight: "",
  targetDate: "",
  proteinTarget: "",
  commentTone: "supportive",
};
