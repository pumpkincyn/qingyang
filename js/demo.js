// demo.js — 演示数据（?demo=1），用于预览与截图，不写入本地存储
'use strict';

import { addDays, todayISO, uid } from './core.js';
import { buildMealPlan, itemFromFood } from './food.js';
import { burnKcal, findExercise } from './exercise.js';
import { buildPlan } from './energy.js';
import { defaultState } from './storage.js';

export function demoState() {
  const today = todayISO();
  const state = defaultState();
  state.profile = {
    name: '小满', sex: 'female', age: 28, height: 162,
    weight: 64.5, targetWeight: 55, activity: 'light', pace: 0.5,
    cycle: 28, period: 5, luteal: 14,
  };

  state.periods = [118, 90, 62, 34, 6].map((offset, i) => ({
    id: `demo-p${i}`,
    start: addDays(today, -offset),
    end: addDays(today, -offset + 4),
    flow: i % 3 === 2 ? 3 : 2,
    note: i === 4 ? '第一天有点痛经' : '',
  }));

  state.weights = Array.from({ length: 30 }, (_, i) => ({
    id: `demo-w${i}`,
    date: addDays(today, -29 + i),
    kg: Math.round((66.2 - i * 0.056 + Math.sin(i / 2.2) * 0.16) * 10) / 10,
  }));

  const plan = buildPlan(state.profile, 64.5, today);
  const meals = buildMealPlan(plan.intake, `${today}#0`);
  state.meals = meals.slice(0, 2).map((meal, i) => ({
    id: `demo-m${i}`,
    date: today,
    type: i === 0 ? 'breakfast' : 'lunch',
    time: i === 0 ? '07:50' : '12:20',
    items: meal.items.map((it) => ({ ...it })),
    photoId: null,
    note: '',
    kcal: meal.kcal,
  }));

  for (let d = 1; d <= 6; d += 1) {
    const date = addDays(today, -d);
    state.meals.push({
      id: `demo-mh${d}`,
      date,
      type: 'lunch',
      time: '12:10',
      items: [itemFromFood('rice', 180), itemFromFood('chicken-breast', 120), itemFromFood('stir-broccoli', 150)].filter(Boolean),
      photoId: null,
      note: '',
      kcal: 420 + d * 9,
    });
  }

  const exercisePlan = [
    ['walk', 45, 2], ['strength', 30, 2], ['run', 25, 3], ['yoga', 40, 1],
    ['walk', 50, 2], ['hiit', 20, 3], ['walk', 40, 2],
  ];
  state.exercises = exercisePlan.map(([id, minutes, intensity], i) => {
    const ex = findExercise(id);
    return {
      id: `demo-e${i}`,
      date: addDays(today, -i),
      time: i === 0 ? '18:30' : '19:10',
      exerciseId: id,
      name: ex.name,
      minutes,
      intensity,
      kcal: burnKcal({ met: ex.met, weight: 64.5, minutes, intensity }),
      note: '',
    };
  });

  state.settings.ai = { enabled: false, endpoint: '', key: '', model: 'gpt-4o-mini' };
  state.settings.onboarded = true;
  return state;
}
