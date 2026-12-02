// storage.js — 本地数据模型（localStorage）与增删改
'use strict';

import { storageGet, storageSet, todayISO, uid } from './core.js';
import { mealKcal } from './food.js';

export const STORE_KEY = 'qingyang.v1';

export function defaultState() {
  return {
    v: 1,
    profile: null,
    periods: [],
    weights: [],
    meals: [],
    exercises: [],
    settings: {
      ai: { enabled: false, endpoint: '', key: '', model: 'gpt-4o-mini' },
      onboarded: false,
    },
    createdAt: new Date().toISOString(),
  };
}

const PROFILE_DEFAULTS = {
  sex: 'female',
  age: 28,
  height: 162,
  weight: 60,
  targetWeight: 55,
  activity: 'light',
  pace: 0.5,
  cycle: 28,
  period: 5,
  luteal: 14,
  name: '',
};

export function normalize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const state = {
    ...base,
    ...raw,
    settings: { ...base.settings, ...(raw.settings || {}), ai: { ...base.settings.ai, ...(raw.settings?.ai || {}) } },
  };
  ['periods', 'weights', 'meals', 'exercises'].forEach((k) => {
    if (!Array.isArray(state[k])) state[k] = [];
  });
  if (state.profile) state.profile = { ...PROFILE_DEFAULTS, ...state.profile };
  return state;
}

export function loadState() {
  return normalize(storageGet(STORE_KEY, null));
}

export function saveState(state) {
  return storageSet(STORE_KEY, state);
}

export function isOnboarded(state) {
  return Boolean(state.profile && state.profile.height && state.profile.weight);
}

export function currentWeight(state, date = todayISO()) {
  const list = [...state.weights].filter((w) => w.date <= date).sort((a, b) => a.date.localeCompare(b.date));
  if (list.length) return list[list.length - 1].kg;
  return state.profile?.weight || null;
}

export function weightOn(state, date) {
  return state.weights.find((w) => w.date === date) || null;
}

export function addWeight(state, { date = todayISO(), kg, note = '' }) {
  const value = Math.round(Number(kg) * 10) / 10;
  if (!value || value < 20 || value > 300) throw new Error('体重数值不合理');
  const existing = state.weights.find((w) => w.date === date);
  if (existing) {
    existing.kg = value;
    existing.note = note;
  } else {
    state.weights.push({ id: uid('w'), date, kg: value, note });
  }
  state.weights.sort((a, b) => a.date.localeCompare(b.date));
  if (state.profile) state.profile.weight = currentWeight(state, date);
  return state;
}

export function removeWeight(state, id) {
  state.weights = state.weights.filter((w) => w.id !== id);
  if (state.profile) state.profile.weight = currentWeight(state) || state.profile.weight;
}

export function addPeriod(state, { start, end = null, flow = 2, note = '' }) {
  if (!start) throw new Error('请选择开始日期');
  if (end && end < start) throw new Error('结束日期不能早于开始日期');
  const period = { id: uid('p'), start, end, flow, note };
  state.periods.push(period);
  state.periods.sort((a, b) => a.start.localeCompare(b.start));
  return period;
}

export function endPeriod(state, id, end = todayISO()) {
  const p = state.periods.find((x) => x.id === id);
  if (!p) return null;
  if (end < p.start) throw new Error('结束日期不能早于开始日期');
  p.end = end;
  return p;
}

export function removePeriod(state, id) {
  state.periods = state.periods.filter((p) => p.id !== id);
}

export function mealsOn(state, date) {
  return state.meals.filter((m) => m.date === date).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}

export function exercisesOn(state, date) {
  return state.exercises.filter((e) => e.date === date);
}

export function addMeal(state, meal) {
  const items = (meal.items || []).filter((it) => it && it.name);
  if (!items.length && !meal.photoId) throw new Error('至少添加一种食物或一张照片');
  const entry = {
    id: uid('m'),
    date: meal.date || todayISO(),
    type: meal.type || 'lunch',
    time: meal.time || new Date().toTimeString().slice(0, 5),
    items,
    photoId: meal.photoId || null,
    note: meal.note || '',
    kcal: items.reduce((s, it) => s + (Number(it.kcal) || 0), 0),
  };
  state.meals.push(entry);
  return entry;
}

export function removeMeal(state, id) {
  state.meals = state.meals.filter((m) => m.id !== id);
}

export function addExercise(state, data) {
  const entry = {
    id: uid('e'),
    date: data.date || todayISO(),
    time: data.time || new Date().toTimeString().slice(0, 5),
    exerciseId: data.exerciseId,
    name: data.name,
    minutes: Math.round(Number(data.minutes) || 0),
    intensity: Number(data.intensity) || 2,
    kcal: Math.round(Number(data.kcal) || 0),
    note: data.note || '',
  };
  if (!entry.minutes) throw new Error('请填写运动时长');
  state.exercises.push(entry);
  return entry;
}

export function removeExercise(state, id) {
  state.exercises = state.exercises.filter((e) => e.id !== id);
}

export function exportData(state) {
  const payload = {
    app: 'qingyang',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    periods: state.periods,
    weights: state.weights,
    meals: state.meals,
    exercises: state.exercises,
  };
  return JSON.stringify(payload, null, 2);
}

export function importData(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('不是有效的 JSON 文件');
  }
  if (!data || typeof data !== 'object' || (!data.profile && !data.periods)) {
    throw new Error('文件内容不像本应用的备份');
  }
  const state = normalize({
    ...defaultState(),
    profile: data.profile || null,
    periods: data.periods || [],
    weights: data.weights || [],
    meals: data.meals || [],
    exercises: data.exercises || [],
  });
  state.meals.forEach((m) => { if (!m.kcal) m.kcal = mealKcal(m); });
  return state;
}

export function todayNutrition(state) {
  const meals = mealsOn(state, todayISO());
  return {
    meals,
    kcal: meals.reduce((s, m) => s + (m.kcal || 0), 0),
  };
}
