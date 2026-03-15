import { defaultSettings, storageKeys } from "./config.js";

function parseJson(rawValue, fallbackValue) {
  if (!rawValue) {
    return fallbackValue;
  }

  try {
    return JSON.parse(rawValue);
  } catch (error) {
    return fallbackValue;
  }
}

function saveItem(storageKey, value) {
  localStorage.setItem(storageKey, JSON.stringify(value));
}

export function loadCollection(key) {
  return parseJson(localStorage.getItem(storageKeys[key]), []);
}

export function loadSettings() {
  return {
    ...defaultSettings,
    ...parseJson(localStorage.getItem(storageKeys.settings), {}),
  };
}

export function saveSettings(settings) {
  const normalizedSettings = {
    ...defaultSettings,
    ...settings,
  };

  saveItem(storageKeys.settings, normalizedSettings);
  return normalizedSettings;
}

export function loadWeights() {
  const weights = parseJson(localStorage.getItem(storageKeys.weights), []);
  return Array.isArray(weights) ? weights : [];
}

export function upsertWeight(entry) {
  const weights = loadWeights();
  const index = weights.findIndex((weight) => weight.date === entry.date);
  const nextEntry = {
    ...entry,
    createdAt: entry.createdAt || new Date().toISOString(),
  };

  if (index >= 0) {
    weights[index] = {
      ...weights[index],
      ...nextEntry,
      createdAt: weights[index].createdAt || nextEntry.createdAt,
    };
  } else {
    weights.push(nextEntry);
  }

  saveItem(storageKeys.weights, weights);
  return loadWeights();
}

export function deleteWeight(date) {
  const nextWeights = loadWeights().filter((entry) => entry.date !== date);
  saveItem(storageKeys.weights, nextWeights);
  return loadWeights();
}

export function loadMeals() {
  const meals = parseJson(localStorage.getItem(storageKeys.meals), []);
  return Array.isArray(meals) ? meals : [];
}

export function upsertMeal(entry) {
  const meals = loadMeals();
  const index = meals.findIndex((meal) => meal.date === entry.date && meal.mealType === entry.mealType);
  const nextEntry = {
    ...entry,
    createdAt: entry.createdAt || new Date().toISOString(),
  };

  if (index >= 0) {
    meals[index] = {
      ...meals[index],
      ...nextEntry,
      createdAt: meals[index].createdAt || nextEntry.createdAt,
    };
  } else {
    meals.push(nextEntry);
  }

  saveItem(storageKeys.meals, meals);
  return loadMeals();
}

export function deleteMeal(date, mealType) {
  const nextMeals = loadMeals().filter((entry) => !(entry.date === date && entry.mealType === mealType));
  saveItem(storageKeys.meals, nextMeals);
  return loadMeals();
}

export function loadExercises() {
  const exercises = parseJson(localStorage.getItem(storageKeys.exercises), []);
  return Array.isArray(exercises) ? exercises : [];
}

export function addExercise(entry) {
  const exercises = loadExercises();
  const nextEntry = {
    ...entry,
    createdAt: entry.createdAt || new Date().toISOString(),
  };

  exercises.push(nextEntry);
  saveItem(storageKeys.exercises, exercises);
  return loadExercises();
}

export function deleteExercise(createdAt) {
  const nextExercises = loadExercises().filter((entry) => entry.createdAt !== createdAt);
  saveItem(storageKeys.exercises, nextExercises);
  return loadExercises();
}

export function exportData() {
  return {
    settings: loadSettings(),
    weights: loadWeights(),
    meals: loadMeals(),
    exercises: loadExercises(),
  };
}
