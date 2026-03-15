import { defaultSettings, tabs } from "./config.js";
import { analyzeImage } from "./image-analyzer.js";
import { createPhotoAssistState, photoTargetConfig, renderPhotoAssistCard } from "./photo-intake.js";
import {
  addExercise,
  deleteExercise,
  deleteMeal,
  deleteWeight,
  exportData,
  loadExercises,
  loadMeals,
  loadSettings,
  loadWeights,
  saveSettings,
  upsertMeal,
  upsertWeight,
} from "./storage.js";
import {
  exerciseTypeLabels,
  formatDate,
  getExerciseTrendData,
  getExportFileName,
  getTodayString,
  mealTypeLabels,
  sortWeightsByDate,
  toNumber,
} from "./utils.js";
import { getAnalysisView } from "./views/analysis.js";
import { getExercisesView } from "./views/exercises.js";
import { getHomeView } from "./views/home.js";
import { getMealsView } from "./views/meals.js";
import { getSettingsView } from "./views/settings.js";
import { getWeightsView } from "./views/weights.js";

const app = document.querySelector("#app");
const photoTargets = ["weights", "meals", "exercises"];
const chartState = {
  weight: null,
  vo2max: null,
  restingHr: null,
};
const state = {
  activeTab: "home",
  notice: "",
  settings: loadSettings(),
  weights: loadWeights(),
  meals: loadMeals(),
  exercises: loadExercises(),
  photoAssist: Object.fromEntries(photoTargets.map((target) => [target, createPhotoAssistState()])),
  saveFeedback: {
    settings: null,
    weights: null,
    meals: null,
    exercises: null,
  },
};

const views = {
  home: () => getHomeView(state.settings, state.weights),
  weights: () => getWeightsView(state.weights, state.photoAssist.weights, state.saveFeedback.weights),
  meals: () => getMealsView(state.meals, state.photoAssist.meals, state.saveFeedback.meals),
  exercises: () => getExercisesView(state.exercises, state.photoAssist.exercises, state.saveFeedback.exercises),
  analysis: () => getAnalysisView(state.settings, state.weights, state.meals, state.exercises),
  settings: () => getSettingsView(state.settings, state.saveFeedback.settings),
};

function getHeaderCopy() {
  if (state.activeTab === "home") {
    return state.settings.name || state.settings.targetWeight
      ? "体重と記録の変化をひと目で確認できます。"
      : "まずは設定と最初の体重を入れて始めましょう。";
  }

  if (state.activeTab === "weights") {
    return "毎日の体重をシンプルに記録できます。";
  }

  if (state.activeTab === "meals") {
    return "食事ごとのカロリーとPFCをまとめて管理できます。";
  }

  if (state.activeTab === "exercises") {
    return "運動量とコンディションの推移を残せます。";
  }

  if (state.activeTab === "analysis") {
    return "記録データから、今のダイエット状況を客観的に整理します。";
  }

  if (state.activeTab === "settings") {
    return "目標値を保存して、ホームの分析に反映します。";
  }

  return "この画面は次のバージョンで拡張します。";
}

function renderTabs() {
  return `
    <nav class="tab-bar" aria-label="メインナビゲーション">
      <div class="tab-list">
        ${tabs
          .map(
            (tab) => `
              <button
                class="tab-button ${tab.id === state.activeTab ? "active" : ""}"
                type="button"
                data-tab="${tab.id}"
                aria-pressed="${tab.id === state.activeTab}"
              >
                <span class="tab-icon">${tab.icon}</span>
                <strong>${tab.label}</strong>
              </button>
            `,
          )
          .join("")}
      </div>
    </nav>
  `;
}

function renderApp() {
  if (!app) {
    return;
  }

  app.innerHTML = `
    <main class="app-shell">
      <header class="app-header">
        <h1>AIダイエットコーチ</h1>
        <p>${getHeaderCopy()}</p>
      </header>
      ${state.notice ? `<div class="notice">${state.notice}</div>` : ""}
      ${views[state.activeTab]()}
    </main>
    ${renderTabs()}
  `;

  renderCharts();
}

function destroyCharts() {
  Object.keys(chartState).forEach((key) => {
    if (chartState[key]) {
      chartState[key].destroy();
      chartState[key] = null;
    }
  });
}

function createLineChart(canvasId, label, dataPoints, color) {
  const canvas = document.querySelector(`#${canvasId}`);
  if (!canvas || typeof Chart === "undefined" || dataPoints.length === 0) {
    return null;
  }

  return new Chart(canvas, {
    type: "line",
    data: {
      labels: dataPoints.map((point) => point.date),
      datasets: [
        {
          label,
          data: dataPoints.map((point) => point.value),
          borderColor: color.border,
          backgroundColor: color.fill,
          borderWidth: 3,
          pointRadius: 4,
          pointHoverRadius: 5,
          fill: true,
          tension: 0.35,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
        },
        y: {
          beginAtZero: false,
        },
      },
    },
  });
}

function renderCharts() {
  destroyCharts();

  if (state.activeTab === "home" && state.weights.length > 0) {
    const weightPoints = sortWeightsByDate(state.weights, "asc").map((entry) => ({
      date: entry.date,
      value: Number(entry.weight),
    }));
    chartState.weight = createLineChart("weightChart", "体重(kg)", weightPoints, {
      border: "#2f9d72",
      fill: "rgba(47, 157, 114, 0.18)",
    });
  }

  if (state.activeTab === "exercises" && state.exercises.length > 0) {
    chartState.vo2max = createLineChart("vo2maxChart", "VO2max", getExerciseTrendData(state.exercises, "vo2max"), {
      border: "#2f9d72",
      fill: "rgba(47, 157, 114, 0.18)",
    });
    chartState.restingHr = createLineChart(
      "restingHrChart",
      "安静時心拍",
      getExerciseTrendData(state.exercises, "restingHr"),
      {
        border: "#d85d63",
        fill: "rgba(216, 93, 99, 0.16)",
      },
    );
  }
}

function showNotice(message) {
  state.notice = message;
  renderApp();

  window.clearTimeout(showNotice.timeoutId);
  showNotice.timeoutId = window.setTimeout(() => {
    state.notice = "";
    renderApp();
  }, 2200);
}

function setSaveFeedback(target, title, detail) {
  state.saveFeedback[target] = {
    title,
    detail,
    timestamp: Date.now(),
  };
}

function collectSettings(form) {
  const formData = new FormData(form);
  return {
    ...defaultSettings,
    name: String(formData.get("name") || "").trim(),
    heightCm: String(formData.get("heightCm") || "").trim(),
    startWeight: String(formData.get("startWeight") || "").trim(),
    targetWeight: String(formData.get("targetWeight") || "").trim(),
    targetDate: String(formData.get("targetDate") || "").trim(),
    proteinTarget: String(formData.get("proteinTarget") || "").trim(),
    commentTone: "supportive",
  };
}

function handleSettingsSubmit(form) {
  const settings = collectSettings(form);
  state.settings = saveSettings(settings);
  setSaveFeedback("settings", "設定を保存しました", `${settings.heightCm || "-"} cm / 目標 ${settings.targetWeight || "-"} kg`);
  showNotice("設定を保存しました。");
}

function handleWeightSubmit(form) {
  const formData = new FormData(form);
  const date = String(formData.get("date") || "").trim();
  const weight = toNumber(formData.get("weight"));
  const bodyFat = toNumber(formData.get("bodyFat"));

  if (!date || weight === null) {
    showNotice("日付と体重を入力してください。");
    return;
  }

  state.weights = upsertWeight({
    date,
    weight,
    bodyFat,
    createdAt: new Date().toISOString(),
  });
  state.photoAssist.weights = createPhotoAssistState();
  setSaveFeedback(
    "weights",
    "体重を保存しました",
    `${date} / ${weight.toFixed(1)} kg${bodyFat === null ? "" : ` / 体脂肪率 ${bodyFat.toFixed(1)}%`}`,
  );

  showNotice(`${date} の体重を保存しました。`);
}

function handleMealSubmit(form) {
  const formData = new FormData(form);
  const date = String(formData.get("date") || "").trim();
  const mealType = String(formData.get("mealType") || "").trim();
  const calories = toNumber(formData.get("calories"));
  const protein = toNumber(formData.get("p"));
  const fat = toNumber(formData.get("f"));
  const carbs = toNumber(formData.get("c"));

  if (!date || !mealType) {
    showNotice("日付と食事区分を入力してください。");
    return;
  }

  state.meals = upsertMeal({
    date,
    mealType,
    memo: String(formData.get("memo") || "").trim(),
    calories,
    p: protein,
    f: fat,
    c: carbs,
    createdAt: new Date().toISOString(),
  });
  state.photoAssist.meals = createPhotoAssistState();
  setSaveFeedback(
    "meals",
    "食事を保存しました",
    `${date} / ${mealTypeLabels[mealType] || mealType}${calories === null ? "" : ` / ${calories.toFixed(0)} kcal`}`,
  );

  showNotice(`${date} の食事を保存しました。`);
}

function handleExerciseSubmit(form) {
  const formData = new FormData(form);
  const date = String(formData.get("date") || "").trim();
  const type = String(formData.get("type") || "").trim();
  const distanceKm = toNumber(formData.get("distanceKm"));
  const durationMin = toNumber(formData.get("durationMin"));
  const vo2max = toNumber(formData.get("vo2max"));
  const restingHr = toNumber(formData.get("restingHr"));

  if (!date || !type) {
    showNotice("日付と種目を入力してください。");
    return;
  }

  state.exercises = addExercise({
    date,
    type,
    distanceKm,
    durationMin,
    pace: String(formData.get("pace") || "").trim(),
    vo2max,
    restingHr,
    memo: String(formData.get("memo") || "").trim(),
    createdAt: new Date().toISOString(),
  });
  state.photoAssist.exercises = createPhotoAssistState();
  setSaveFeedback(
    "exercises",
    "運動を保存しました",
    `${date} / ${exerciseTypeLabels[type] || type}${distanceKm === null ? "" : ` / ${distanceKm.toFixed(1)} km`}`,
  );

  showNotice(`${date} の運動を保存しました。`);
}

function handleDeleteWeight(date) {
  if (!date) {
    return;
  }

  const confirmed = window.confirm(`${formatDate(date)} の体重記録を削除しますか？`);
  if (!confirmed) {
    return;
  }

  state.weights = deleteWeight(date);
  showNotice(`${formatDate(date)} の体重記録を削除しました。`);
}

function handleDeleteMeal(date, mealType) {
  if (!date || !mealType) {
    return;
  }

  const label = mealTypeLabels[mealType] || mealType;
  const confirmed = window.confirm(`${formatDate(date)} の${label}の食事記録を削除しますか？`);
  if (!confirmed) {
    return;
  }

  state.meals = deleteMeal(date, mealType);
  showNotice(`${formatDate(date)} の${label}の食事記録を削除しました。`);
}

function handleDeleteExercise(createdAt) {
  if (!createdAt) {
    return;
  }

  const exercise = state.exercises.find((entry) => entry.createdAt === createdAt);
  const label = exercise ? `${formatDate(exercise.date)} / ${exerciseTypeLabels[exercise.type] || exercise.type}` : "この運動記録";
  const confirmed = window.confirm(`${label} を削除しますか？`);
  if (!confirmed) {
    return;
  }

  state.exercises = deleteExercise(createdAt);
  showNotice(`${label} を削除しました。`);
}

function getPhotoTargetByFormId(formId) {
  if (formId === "weight-form") {
    return "weights";
  }
  if (formId === "meal-form") {
    return "meals";
  }
  if (formId === "exercise-form") {
    return "exercises";
  }
  return null;
}

function resetPhotoAssist(target) {
  if (!target) {
    return;
  }

  state.photoAssist[target] = createPhotoAssistState();
  updatePhotoAssistUI(target);
}

function resetFormWithToday(formId, defaults = {}) {
  const form = document.querySelector(`#${formId}`);
  if (!form) {
    return;
  }

  form.reset();
  Object.entries(defaults).forEach(([name, value]) => {
    const field = form.querySelector(`[name="${name}"]`);
    if (field) {
      field.value = value;
    }
  });
  const dateInput = form.querySelector('input[name="date"]');
  if (dateInput && !defaults.date) {
    dateInput.value = getTodayString();
  }

  resetPhotoAssist(getPhotoTargetByFormId(formId));
}

function handleExport() {
  const payload = exportData();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = getExportFileName();
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showNotice("JSON をエクスポートしました。");
}

function countDecimals(value) {
  const normalized = String(value ?? "").trim();
  if (!normalized.includes(".")) {
    return 0;
  }

  return normalized.split(".")[1].length;
}

function formatStepperValue(value, precision) {
  if (!Number.isFinite(value)) {
    return "";
  }

  return value
    .toFixed(precision)
    .replace(/\.0+$/, "")
    .replace(/(\.\d*?)0+$/, "$1");
}

function adjustNumberField(targetId, stepValue) {
  const input = document.querySelector(`#${targetId}`);
  if (!(input instanceof HTMLInputElement)) {
    return;
  }

  const delta = Number(stepValue);
  if (Number.isNaN(delta)) {
    return;
  }

  const currentRaw = input.value.trim();
  const baseRaw = input.dataset.emptyBase || input.min || "0";
  const baseValue = Number(baseRaw);
  const minValue = input.min === "" ? null : Number(input.min);
  const maxValue = input.max === "" ? null : Number(input.max);
  const precision = Math.max(countDecimals(currentRaw), countDecimals(stepValue), countDecimals(input.step));

  let nextValue = currentRaw === "" ? (Number.isNaN(baseValue) ? 0 : baseValue) : Number(currentRaw) + delta;

  if (!Number.isFinite(nextValue)) {
    nextValue = Number.isNaN(baseValue) ? 0 : baseValue;
  }

  if (minValue !== null && !Number.isNaN(minValue)) {
    nextValue = Math.max(minValue, nextValue);
  }

  if (maxValue !== null && !Number.isNaN(maxValue)) {
    nextValue = Math.min(maxValue, nextValue);
  }

  input.value = formatStepperValue(nextValue, precision);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.focus();
}

function clearNumberField(targetId) {
  const input = document.querySelector(`#${targetId}`);
  if (!(input instanceof HTMLInputElement)) {
    return;
  }

  input.value = "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.focus();
}

function updatePhotoAssistUI(target) {
  const container = document.querySelector(`[data-photo-assist-container="${target}"]`);
  if (!container) {
    return;
  }

  container.outerHTML = renderPhotoAssistCard(target, state.photoAssist[target]);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

async function handlePhotoInputChange(input) {
  const target = input.dataset.photoInput;
  const file = input.files?.[0];

  if (!target || !file) {
    return;
  }

  state.photoAssist[target] = {
    ...createPhotoAssistState(),
    status: "loading",
    fileName: file.name,
  };
  updatePhotoAssistUI(target);

  try {
    const previewUrl = await readFileAsDataUrl(file);
    state.photoAssist[target] = {
      ...state.photoAssist[target],
      previewUrl,
    };
    updatePhotoAssistUI(target);

    const result = await analyzeImage({ target, file });
    state.photoAssist[target] = {
      status: "ready",
      previewUrl,
      fileName: file.name,
      result,
      applied: false,
    };
    updatePhotoAssistUI(target);
  } catch (error) {
    state.photoAssist[target] = createPhotoAssistState();
    updatePhotoAssistUI(target);
  }
}

function handleApplyPhotoResult(target) {
  const config = photoTargetConfig[target];
  const photoState = state.photoAssist[target];
  if (!config || !photoState?.result) {
    return;
  }

  const form = document.querySelector(`#${config.formId}`);
  if (!form) {
    return;
  }

  Object.entries(photoState.result.fields).forEach(([key, value]) => {
    const field = form.querySelector(`[name="${key}"]`);
    if (!field) {
      return;
    }

    field.value = value === null || value === undefined ? "" : String(value);
  });

  state.photoAssist[target] = {
    ...photoState,
    applied: true,
  };
  updatePhotoAssistUI(target);
}

function openPhotoPicker(target) {
  const input = document.querySelector(`[data-photo-input="${target}"]`);
  if (input) {
    input.click();
  }
}

function handleClick(event) {
  const tabButton = event.target.closest("[data-tab]");
  if (tabButton) {
    state.activeTab = tabButton.dataset.tab;
    renderApp();
    return;
  }

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) {
    return;
  }

  if (actionButton.dataset.action === "adjust-number") {
    adjustNumberField(actionButton.dataset.targetId, actionButton.dataset.step);
    return;
  }

  if (actionButton.dataset.action === "clear-number-field") {
    clearNumberField(actionButton.dataset.targetId);
    return;
  }

  if (actionButton.dataset.action === "delete-weight") {
    handleDeleteWeight(actionButton.dataset.date);
    return;
  }

  if (actionButton.dataset.action === "delete-meal") {
    handleDeleteMeal(actionButton.dataset.date, actionButton.dataset.mealType);
    return;
  }

  if (actionButton.dataset.action === "delete-exercise") {
    handleDeleteExercise(actionButton.dataset.createdAt);
    return;
  }

  if (actionButton.dataset.action === "open-photo-picker") {
    openPhotoPicker(actionButton.dataset.photoTarget);
    return;
  }

  if (actionButton.dataset.action === "apply-photo-result") {
    handleApplyPhotoResult(actionButton.dataset.photoTarget);
    return;
  }

  if (actionButton.dataset.action === "clear-photo-assist") {
    resetPhotoAssist(actionButton.dataset.photoTarget);
    return;
  }

  if (actionButton.dataset.action === "clear-weight-form") {
    resetFormWithToday("weight-form");
    return;
  }

  if (actionButton.dataset.action === "clear-meal-form") {
    resetFormWithToday("meal-form", { mealType: "breakfast" });
    return;
  }

  if (actionButton.dataset.action === "refresh-analysis") {
    showNotice("分析を更新しました。");
    return;
  }

  if (actionButton.dataset.action === "export-data") {
    handleExport();
  }
}

function handleChange(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) {
    return;
  }

  if (input.matches("[data-photo-input]")) {
    handlePhotoInputChange(input);
  }
}

function handleSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  event.preventDefault();

  if (form.id === "settings-form") {
    handleSettingsSubmit(form);
    return;
  }

  if (form.id === "weight-form") {
    handleWeightSubmit(form);
    return;
  }

  if (form.id === "meal-form") {
    handleMealSubmit(form);
    return;
  }

  if (form.id === "exercise-form") {
    handleExerciseSubmit(form);
  }
}

if (app) {
  app.addEventListener("click", handleClick);
  app.addEventListener("change", handleChange);
  app.addEventListener("submit", handleSubmit);
  renderApp();
}
