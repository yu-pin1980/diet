export const mealTypeLabels = {
  breakfast: "朝",
  lunch: "昼",
  dinner: "夜",
  snack: "間食",
};

export const exerciseTypeLabels = {
  running: "ランニング",
  walking: "ウォーキング",
  other: "その他",
};

export function toNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseDateInput(dateString) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return null;
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(dateString) {
  const date = parseDateInput(dateString);
  if (!date) {
    return dateString || "-";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
  }).format(date);
}

export function formatFullDate(dateString) {
  const date = parseDateInput(dateString);
  if (!date) {
    return dateString || "-";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(date);
}

export function formatKg(value) {
  return value === null || value === undefined || Number.isNaN(value) ? "-" : `${value.toFixed(1)} kg`;
}

export function formatKm(value) {
  return value === null || value === undefined || Number.isNaN(value) ? "-" : `${value.toFixed(1)} km`;
}

export function formatKcal(value) {
  return value === null || value === undefined || Number.isNaN(value) ? "-" : `${value.toFixed(0)} kcal`;
}

export function formatGrams(value) {
  return value === null || value === undefined || Number.isNaN(value) ? "-" : `${value.toFixed(0)} g`;
}

export function formatPercent(value) {
  return value === null || value === undefined || Number.isNaN(value) ? "-" : `${value.toFixed(1)}%`;
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function getTodayString() {
  const now = new Date();
  const offsetMinutes = now.getTimezoneOffset();
  const localDate = new Date(now.getTime() - offsetMinutes * 60 * 1000);
  return localDate.toISOString().slice(0, 10);
}

export function sortRecordsByDate(records, direction = "desc") {
  const factor = direction === "asc" ? 1 : -1;
  return [...records].sort((left, right) => {
    if (left.date === right.date) {
      return factor * String(left.createdAt || "").localeCompare(String(right.createdAt || ""));
    }
    return factor * left.date.localeCompare(right.date);
  });
}

export function sortWeightsByDate(weights, direction = "desc") {
  return sortRecordsByDate(weights, direction);
}

export function sortMealsByDate(meals, direction = "desc") {
  return sortRecordsByDate(meals, direction);
}

export function sortExercisesByDate(exercises, direction = "desc") {
  return sortRecordsByDate(exercises, direction);
}

export function calculateRemainingKg(currentWeight, targetWeight) {
  if (currentWeight === null || targetWeight === null) {
    return null;
  }

  return currentWeight - targetWeight;
}

export function calculateAchievementRate(startWeight, currentWeight, targetWeight) {
  if (startWeight === null || currentWeight === null || targetWeight === null) {
    return null;
  }

  const denominator = startWeight - targetWeight;
  if (denominator === 0) {
    return null;
  }

  return clamp(((startWeight - currentWeight) / denominator) * 100, 0, 100);
}

export function calculateBmi(weight, heightCm) {
  if (weight === null || heightCm === null || heightCm === 0) {
    return null;
  }

  const heightM = heightCm / 100;
  return weight / (heightM * heightM);
}

export function calculateSevenDayChange(weights) {
  const sortedAsc = sortWeightsByDate(weights, "asc");
  if (sortedAsc.length < 2) {
    return null;
  }

  const latest = sortedAsc[sortedAsc.length - 1];
  const latestDate = parseDateInput(latest.date);
  if (!latestDate) {
    return null;
  }

  const baselineThreshold = new Date(latestDate);
  baselineThreshold.setDate(baselineThreshold.getDate() - 7);

  let baseline = null;
  for (let index = sortedAsc.length - 2; index >= 0; index -= 1) {
    const candidateDate = parseDateInput(sortedAsc[index].date);
    if (candidateDate && candidateDate <= baselineThreshold) {
      baseline = sortedAsc[index];
      break;
    }
  }

  if (!baseline) {
    baseline = sortedAsc[0];
  }

  const latestWeight = toNumber(latest.weight);
  const baselineWeight = toNumber(baseline.weight);
  if (latestWeight === null || baselineWeight === null) {
    return null;
  }

  return latestWeight - baselineWeight;
}

export function buildHomeMetrics(settings, weights) {
  const sortedDesc = sortWeightsByDate(weights, "desc");
  const currentEntry = sortedDesc[0] || null;
  const currentWeight = currentEntry ? toNumber(currentEntry.weight) : null;
  const startWeight = toNumber(settings.startWeight);
  const targetWeight = toNumber(settings.targetWeight);
  const heightCm = toNumber(settings.heightCm);

  return {
    currentEntry,
    currentWeight,
    startWeight,
    targetWeight,
    remainingKg: calculateRemainingKg(currentWeight, targetWeight),
    achievementRate: calculateAchievementRate(startWeight, currentWeight, targetWeight),
    bmi: calculateBmi(currentWeight, heightCm),
    sevenDayChange: calculateSevenDayChange(weights),
  };
}

export function calculateMealTotals(meals, date = getTodayString()) {
  const todaysMeals = meals.filter((meal) => meal.date === date);

  return todaysMeals.reduce(
    (totals, meal) => ({
      calories: totals.calories + (toNumber(meal.calories) || 0),
      p: totals.p + (toNumber(meal.p) || 0),
      f: totals.f + (toNumber(meal.f) || 0),
      c: totals.c + (toNumber(meal.c) || 0),
    }),
    { calories: 0, p: 0, f: 0, c: 0 },
  );
}

export function getRecentMealsByDate(meals, date = getTodayString()) {
  const mealTypeOrder = {
    breakfast: 0,
    lunch: 1,
    dinner: 2,
    snack: 3,
  };

  return sortMealsByDate(meals, "asc")
    .filter((meal) => meal.date === date)
    .sort((left, right) => (mealTypeOrder[left.mealType] ?? 99) - (mealTypeOrder[right.mealType] ?? 99));
}

export function calculateWeeklyExerciseSummary(exercises, referenceDate = getTodayString()) {
  const endDate = parseDateInput(referenceDate);
  if (!endDate) {
    return { totalDistance: 0, workoutCount: 0 };
  }

  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - 6);

  const weeklyExercises = exercises.filter((exercise) => {
    const exerciseDate = parseDateInput(exercise.date);
    return exerciseDate && exerciseDate >= startDate && exerciseDate <= endDate;
  });

  return {
    totalDistance: weeklyExercises.reduce((sum, exercise) => sum + (toNumber(exercise.distanceKm) || 0), 0),
    workoutCount: weeklyExercises.length,
  };
}

export function getExerciseTrendData(exercises, key) {
  return sortExercisesByDate(exercises, "asc")
    .map((exercise) => ({
      date: exercise.date,
      value: toNumber(exercise[key]),
    }))
    .filter((exercise) => exercise.value !== null);
}

export function getExportFileName() {
  return `diet-app-export-${getTodayString()}.json`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
