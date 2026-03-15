import {
  buildHomeMetrics,
  calculateMealTotals,
  calculateWeeklyExerciseSummary,
  formatGrams,
  formatKcal,
  formatKg,
  formatKm,
  getExerciseTrendData,
  getTodayString,
  parseDateInput,
  sortWeightsByDate,
  toNumber,
} from "./utils.js";

function getDistinctRecordedDays(records, dateKey = "date") {
  return new Set(records.map((record) => record[dateKey])).size;
}

function getLatestWeightEntry(weights) {
  return sortWeightsByDate(weights, "desc")[0] || null;
}

function getWeightChangeForDays(weights, dayWindow) {
  const sortedAsc = sortWeightsByDate(weights, "asc");
  if (sortedAsc.length < 2) {
    return null;
  }

  const latest = sortedAsc[sortedAsc.length - 1];
  const latestDate = parseDateInput(latest.date);
  const latestWeight = toNumber(latest.weight);
  if (!latestDate || latestWeight === null) {
    return null;
  }

  const threshold = new Date(latestDate);
  threshold.setDate(threshold.getDate() - dayWindow);

  let baseline = null;
  for (let index = sortedAsc.length - 2; index >= 0; index -= 1) {
    const candidateDate = parseDateInput(sortedAsc[index].date);
    if (candidateDate && candidateDate <= threshold) {
      baseline = sortedAsc[index];
      break;
    }
  }

  if (!baseline) {
    baseline = sortedAsc[0];
  }

  const baselineWeight = toNumber(baseline.weight);
  if (baselineWeight === null) {
    return null;
  }

  return {
    latestDate: latest.date,
    latestWeight,
    baselineDate: baseline.date,
    baselineWeight,
    change: baselineWeight - latestWeight,
  };
}

function getRecentMeals(meals, days) {
  const today = parseDateInput(getTodayString());
  if (!today) {
    return [];
  }

  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));

  return meals.filter((meal) => {
    const mealDate = parseDateInput(meal.date);
    return mealDate && mealDate >= start && mealDate <= today;
  });
}

function calculateRecentMealAverages(meals, days = 7) {
  const recentMeals = getRecentMeals(meals, days);
  const recordedDays = getDistinctRecordedDays(recentMeals);
  const totals = recentMeals.reduce(
    (accumulator, meal) => ({
      calories: accumulator.calories + (toNumber(meal.calories) || 0),
      p: accumulator.p + (toNumber(meal.p) || 0),
      f: accumulator.f + (toNumber(meal.f) || 0),
      c: accumulator.c + (toNumber(meal.c) || 0),
    }),
    { calories: 0, p: 0, f: 0, c: 0 },
  );

  if (recordedDays === 0) {
    return {
      recordedDays: 0,
      avgCalories: null,
      avgP: null,
      avgF: null,
      avgC: null,
      fatRatio: null,
      carbRatio: null,
    };
  }

  const avgCalories = totals.calories / recordedDays;
  const avgP = totals.p / recordedDays;
  const avgF = totals.f / recordedDays;
  const avgC = totals.c / recordedDays;
  const fatRatio = avgCalories > 0 ? ((avgF * 9) / avgCalories) * 100 : null;
  const carbRatio = avgCalories > 0 ? ((avgC * 4) / avgCalories) * 100 : null;

  return {
    recordedDays,
    avgCalories,
    avgP,
    avgF,
    avgC,
    fatRatio,
    carbRatio,
  };
}

function getTrendSummary(exercises, key, direction = "up") {
  const trendData = getExerciseTrendData(exercises, key);
  if (trendData.length < 2) {
    return null;
  }

  const first = trendData[0].value;
  const last = trendData[trendData.length - 1].value;
  const delta = last - first;

  let trend = "flat";
  if (direction === "up") {
    if (delta >= 0.5) {
      trend = "up";
    } else if (delta <= -0.5) {
      trend = "down";
    }
  } else if (delta <= -2) {
    trend = "up";
  } else if (delta >= 2) {
    trend = "down";
  }

  return {
    first,
    last,
    delta,
    trend,
  };
}

function getDaysUntilTarget(targetDateString) {
  const today = parseDateInput(getTodayString());
  const targetDate = parseDateInput(targetDateString);
  if (!today || !targetDate) {
    return null;
  }

  const diffMs = targetDate.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function buildTodayEvaluation(settings, weights, meals, exercises) {
  const today = getTodayString();
  const todaysMeals = calculateMealTotals(meals, today);
  const todaysExercises = exercises.filter((exercise) => exercise.date === today);
  const latestWeight = getLatestWeightEntry(weights);
  const hasWeightToday = latestWeight?.date === today;

  if (!hasWeightToday && todaysExercises.length === 0 && todaysMeals.calories === 0 && todaysMeals.p === 0) {
    return "今日はまだ記録が少なめです。体重、食事、運動のいずれかを入れると分析の精度が上がります。";
  }

  const parts = [];
  if (hasWeightToday) {
    parts.push(`体重は ${formatKg(toNumber(latestWeight.weight))} です。`);
  }
  if (todaysMeals.calories > 0 || todaysMeals.p > 0 || todaysMeals.f > 0 || todaysMeals.c > 0) {
    parts.push(`食事記録は ${formatKcal(todaysMeals.calories)}、P ${formatGrams(todaysMeals.p)} です。`);
  }
  if (todaysExercises.length > 0) {
    const totalDistance = todaysExercises.reduce((sum, exercise) => sum + (toNumber(exercise.distanceKm) || 0), 0);
    parts.push(`運動は ${todaysExercises.length} 回、距離は ${formatKm(totalDistance)} です。`);
  }

  return `${parts.join(" ")}今日のデータは順調にたまっています。`;
}

function buildWeeklyEvaluation(settings, weights, exercises) {
  const change7 = getWeightChangeForDays(weights, 7);
  const weeklyExercise = calculateWeeklyExerciseSummary(exercises, getTodayString());
  const homeMetrics = buildHomeMetrics(settings, weights);
  const remainingDays = getDaysUntilTarget(settings.targetDate);
  const requiredPace =
    homeMetrics.remainingKg !== null && remainingDays !== null && remainingDays > 0
      ? homeMetrics.remainingKg / remainingDays
      : null;

  const weightText =
    change7 === null
      ? "直近7日の体重変化はまだ判断材料が少なめです。"
      : change7.change > 0.8
        ? `直近7日では ${change7.change.toFixed(1)} kg 減で、減量ペースはやや速めです。`
        : change7.change >= 0.2
          ? `直近7日では ${change7.change.toFixed(1)} kg 減で、減量ペースは比較的穏やかです。`
          : change7.change > -0.2
            ? `直近7日では ${change7.change.toFixed(1)} kg で、体重はほぼ横ばいです。`
            : `直近7日では ${Math.abs(change7.change).toFixed(1)} kg 増で、体重はやや戻しています。`;

  const targetText =
    homeMetrics.remainingKg === null || remainingDays === null
      ? "目標達成予測は、目標体重と期限を設定すると表示できます。"
      : homeMetrics.remainingKg <= 0
        ? "目標体重にはすでに到達しています。維持のしやすさを優先してよさそうです。"
        : remainingDays <= 0
          ? `目標まで ${formatKg(homeMetrics.remainingKg)} 残っています。期限は過ぎているため、今の生活に合う新しい期限設定があると見通しを立てやすいです。`
          : `目標まで ${formatKg(homeMetrics.remainingKg)}、期限まで ${remainingDays} 日です。必要ペースは 1日あたり約 ${requiredPace.toFixed(3)} kg です。`;

  const exerciseText =
    weeklyExercise.workoutCount === 0
      ? "今週の運動記録はまだありません。"
      : `今週の運動は ${weeklyExercise.workoutCount} 回、合計 ${formatKm(weeklyExercise.totalDistance)} です。`;

  return `${weightText} ${exerciseText} ${targetText}`;
}

function buildStagnationEvaluation(weights) {
  const change7 = getWeightChangeForDays(weights, 7);
  const change14 = getWeightChangeForDays(weights, 14);
  const isStagnant =
    change7 !== null && change14 !== null && Math.abs(change7.change) <= 0.2 && Math.abs(change14.change) <= 0.3;

  if (change7 === null || change14 === null) {
    return {
      status: "neutral",
      title: "判定保留",
      body: "停滞判定には少なくとも2週間分の体重記録があると見やすくなります。",
    };
  }

  if (isStagnant) {
    return {
      status: "warn",
      title: "停滞の可能性あり",
      body: `7日変化は ${change7.change.toFixed(1)} kg、14日変化は ${change14.change.toFixed(1)} kg で、どちらも小さめです。食事量や活動量の見直し余地がありそうです。`,
    };
  }

  return {
    status: "good",
    title: "大きな停滞は見えにくい状態",
    body: `7日変化は ${change7.change.toFixed(1)} kg、14日変化は ${change14.change.toFixed(1)} kg で、一定の変化は出ています。`,
  };
}

function buildFoodEvaluation(weights, meals) {
  const latestWeight = getLatestWeightEntry(weights);
  const currentWeight = latestWeight ? toNumber(latestWeight.weight) : null;
  const proteinTarget = currentWeight === null ? null : currentWeight * 1.6;
  const averages = calculateRecentMealAverages(meals, 7);
  const comments = [];

  if (averages.recordedDays === 0) {
    return {
      status: "neutral",
      body: "食事記録がまだ少ないため、評価はこれからです。",
      details: "食事の量とPFCを数日分入れると、客観的な評価がしやすくなります。",
      actions: ["食事記録を3日分以上ためる"],
    };
  }

  if (proteinTarget !== null && averages.avgP !== null) {
    if (averages.avgP < proteinTarget * 0.85) {
      comments.push("タンパク質はやや不足気味です");
    } else if (averages.avgP > proteinTarget * 1.2) {
      comments.push("タンパク質は十分に確保できています");
    } else {
      comments.push("タンパク質はおおむね目安に収まっています");
    }
  }

  if (averages.fatRatio !== null) {
    if (averages.fatRatio > 35) {
      comments.push("脂質はやや多めです");
    } else if (averages.fatRatio < 25) {
      comments.push("脂質はやや少なめです");
    } else {
      comments.push("脂質比率はおおむね適正です");
    }
  }

  if (averages.carbRatio !== null && averages.carbRatio > 55) {
    comments.push("糖質はやや多めです");
  }

  if (comments.length === 0) {
    comments.push("栄養バランスはまだ判断材料が少なめです");
  }

  const actions = [];
  if (comments.includes("タンパク質はやや不足気味です")) {
    actions.push("タンパク質を増やす");
  }
  if (comments.includes("脂質はやや多めです")) {
    actions.push("脂質の多い食事を少し整える");
  }
  if (comments.includes("糖質はやや多めです")) {
    actions.push("夜の糖質を少し抑える");
  }

  return {
    status: comments.some((comment) => comment.includes("不足") || comment.includes("多め")) ? "warn" : "good",
    body: `直近7日の食事記録平均では、${comments.join("、")}と見られます。`,
    details:
      proteinTarget === null
        ? `平均は ${formatKcal(averages.avgCalories)}、P ${formatGrams(averages.avgP)} / F ${formatGrams(averages.avgF)} / C ${formatGrams(averages.avgC)} です。`
        : `平均は ${formatKcal(averages.avgCalories)}、P ${formatGrams(averages.avgP)} / F ${formatGrams(averages.avgF)} / C ${formatGrams(averages.avgC)} です。タンパク質目安は約 ${formatGrams(proteinTarget)} です。`,
    actions,
  };
}

function buildExerciseEvaluation(exercises) {
  const weekly = calculateWeeklyExerciseSummary(exercises, getTodayString());
  const actions = [];
  let status = "neutral";
  let body = "運動記録がまだ少ないため、評価はこれからです。";

  if (weekly.workoutCount >= 3 || weekly.totalDistance >= 15) {
    status = "good";
    body = `直近7日では ${weekly.workoutCount} 回、${formatKm(weekly.totalDistance)} で、運動量は十分に確保できています。`;
    actions.push("ラン週3回を維持する");
  } else if (weekly.workoutCount >= 2 || weekly.totalDistance >= 8) {
    status = "neutral";
    body = `直近7日では ${weekly.workoutCount} 回、${formatKm(weekly.totalDistance)} で、運動量はまずまずです。もう1回増やせると安定しやすそうです。`;
    actions.push("運動日をあと1回増やす");
  } else if (weekly.workoutCount > 0) {
    status = "warn";
    body = `直近7日では ${weekly.workoutCount} 回、${formatKm(weekly.totalDistance)} で、運動量は少なめです。`;
    actions.push("週2〜3回の運動を目標にする");
  }

  return { status, body, actions };
}

function buildBodyChangeEvaluation(exercises) {
  const vo2Trend = getTrendSummary(exercises, "vo2max", "up");
  const hrTrend = getTrendSummary(exercises, "restingHr", "down");
  const statements = [];
  const actions = [];
  let status = "neutral";

  if (vo2Trend) {
    if (vo2Trend.trend === "up") {
      statements.push("VO2max は緩やかに上向きです");
      status = "good";
    } else if (vo2Trend.trend === "down") {
      statements.push("VO2max はやや下向きです");
      actions.push("有酸素運動の頻度を整える");
      status = "warn";
    } else {
      statements.push("VO2max は大きくは変わっていません");
    }
  }

  if (hrTrend) {
    if (hrTrend.trend === "up") {
      statements.push("安静時心拍はやや低下しています");
      status = status === "warn" ? "neutral" : "good";
    } else if (hrTrend.trend === "down") {
      statements.push("安静時心拍はやや上がっています");
      actions.push("回復日を意識して入れる");
      status = "warn";
    } else {
      statements.push("安静時心拍は安定しています");
    }
  }

  if (vo2Trend?.trend === "up" && hrTrend?.trend === "up") {
    statements.push("有酸素能力は改善傾向です");
  }

  if (statements.length === 0) {
    return {
      status: "neutral",
      body: "VO2max や安静時心拍の記録が増えると、体力の変化を見やすくなります。",
      actions: ["VO2max と安静時心拍を運動時に記録する"],
    };
  }

  return {
    status,
    body: `${statements.join("。")}。`,
    actions,
  };
}

function pickNextActions(sections) {
  const candidates = [
    ...sections.food.actions,
    ...sections.exercise.actions,
    ...sections.body.actions,
  ];

  if (sections.stagnation.status === "warn") {
    candidates.unshift("1週間だけ食事量と活動量を見直す");
  }

  const unique = [];
  candidates.forEach((candidate) => {
    if (candidate && !unique.includes(candidate)) {
      unique.push(candidate);
    }
  });

  if (unique.length === 0) {
    unique.push("今の記録ペースを維持する");
  }

  return unique.slice(0, 3);
}

export function buildAnalysisReport(settings, weights, meals, exercises) {
  const today = buildTodayEvaluation(settings, weights, meals, exercises);
  const week = buildWeeklyEvaluation(settings, weights, exercises);
  const stagnation = buildStagnationEvaluation(weights);
  const food = buildFoodEvaluation(weights, meals);
  const exercise = buildExerciseEvaluation(exercises);
  const body = buildBodyChangeEvaluation(exercises);
  const actions = pickNextActions({ stagnation, food, exercise, body });

  return {
    today,
    week,
    stagnation,
    food,
    exercise,
    body,
    actions,
  };
}
