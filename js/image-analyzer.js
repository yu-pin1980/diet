import { getTodayString } from "./utils.js";

function buildMockWeightResult(file) {
  const seed = (file.name.length % 8) + 1;
  return {
    summary: "体重計の表示を仮解析しました。",
    fields: {
      date: getTodayString(),
      weight: 64 + seed * 0.2,
      bodyFat: 18 + seed * 0.3,
    },
  };
}

function buildMockMealResult(file) {
  const lowerName = file.name.toLowerCase();
  const mealType = lowerName.includes("lunch") ? "lunch" : lowerName.includes("dinner") ? "dinner" : lowerName.includes("snack") ? "snack" : "breakfast";
  const seed = (file.name.length % 5) + 1;
  return {
    summary: "食事写真を仮解析しました。",
    fields: {
      date: getTodayString(),
      mealType,
      memo: `仮解析: ${file.name}`,
      calories: 380 + seed * 60,
      p: 18 + seed * 4,
      f: 8 + seed * 2,
      c: 40 + seed * 5,
    },
  };
}

function buildMockExerciseResult(file) {
  const lowerName = file.name.toLowerCase();
  const type = lowerName.includes("walk") ? "walking" : lowerName.includes("other") ? "other" : "running";
  const seed = (file.name.length % 6) + 1;
  return {
    summary: "運動記録画面を仮解析しました。",
    fields: {
      date: getTodayString(),
      type,
      distanceKm: 3 + seed * 0.8,
      durationMin: 20 + seed * 6,
      pace: `${6 + (seed % 2)}:${10 + seed} /km`,
      vo2max: 40 + seed * 0.7,
      restingHr: 58 - Math.min(seed, 5),
      memo: `仮解析: ${file.name}`,
    },
  };
}

const mockAnalyzers = {
  weights: buildMockWeightResult,
  meals: buildMockMealResult,
  exercises: buildMockExerciseResult,
};

export async function analyzeImage({ target, file }) {
  const analyzer = mockAnalyzers[target];
  if (!analyzer) {
    throw new Error(`Unsupported photo analysis target: ${target}`);
  }

  await new Promise((resolve) => window.setTimeout(resolve, 220));

  return {
    mode: "mock",
    sourceName: file.name,
    ...analyzer(file),
  };
}
