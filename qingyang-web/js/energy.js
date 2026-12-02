// energy.js — BMI / BMR / TDEE / 减重目标 / 宏量营养素（纯函数）
'use strict';

import { addDays, clamp, round, todayISO } from './core.js';

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: '久坐少动', factor: 1.2, desc: '办公室工作，几乎不运动' },
  { id: 'light', label: '轻度活动', factor: 1.375, desc: '每周 1–3 次轻运动' },
  { id: 'moderate', label: '中度活动', factor: 1.55, desc: '每周 3–5 次运动' },
  { id: 'active', label: '高度活动', factor: 1.725, desc: '每周 6–7 次运动' },
  { id: 'very', label: '非常高', factor: 1.9, desc: '体力工作或每天训练' },
];

export const KCAL_PER_KG_FAT = 7700;

export function activityFactor(level) {
  if (typeof level === 'number') return level;
  return ACTIVITY_LEVELS.find((l) => l.id === level)?.factor || 1.375;
}

export function calcBMR({ sex, age, height, weight }) {
  if (!weight || !height || !age) return 0;
  const base = 10 * weight + 6.25 * height - 5 * age;
  return Math.round(base + (sex === 'male' ? 5 : -161));
}

export function bmiLabel(bmi) {
  if (bmi < 18.5) return '偏瘦';
  if (bmi < 24) return '正常';
  if (bmi < 28) return '超重';
  return '肥胖';
}

export function calcBMI(height, weight) {
  if (!height || !weight) return null;
  return round(weight / ((height / 100) ** 2), 1);
}

export function intakeFloor(sex) {
  return sex === 'male' ? 1500 : 1200;
}

/**
 * 生成每日能量计划。
 * 亏空来自目标减重速度（kg/周），并受 25% TDEE 上限与最低摄入量双重约束。
 */
export function buildPlan(profile = {}, weight = null, today = todayISO()) {
  const w = weight || profile.weight || 0;
  const bmr = calcBMR({ ...profile, weight: w });
  const factor = activityFactor(profile.activity);
  const tdee = Math.round(bmr * factor);
  const pace = clamp(Number(profile.pace) || 0.5, 0.1, 1);

  const target = Number(profile.targetWeight) || 0;
  const maintaining = target && w <= target;
  const floor = intakeFloor(profile.sex);
  const maxDeficit = Math.round(tdee * 0.25);
  const wanted = maintaining ? 0 : Math.round((pace * KCAL_PER_KG_FAT) / 7);
  const deficit = Math.min(wanted, maxDeficit);

  let intake = tdee - deficit;
  const floorApplied = intake < floor;
  if (floorApplied) intake = floor;
  intake = Math.round(intake / 10) * 10;

  const paceEff = round(((tdee - intake) * 7) / KCAL_PER_KG_FAT, 2);
  const bmi = calcBMI(profile.height, w);
  const goalWeeks = target && paceEff > 0 ? Math.max(0, (w - target) / paceEff) : 0;
  const goalDate = target && !maintaining ? addDays(today, Math.round(goalWeeks * 7)) : null;

  const proteins = Math.round(1.6 * w);
  const fats = Math.round((intake * 0.25) / 9);
  const carbs = Math.max(50, Math.round((intake - proteins * 4 - fats * 9) / 4));

  return {
    weight: w,
    bmr,
    tdee,
    deficit,
    intake,
    floor,
    floorApplied,
    maintaining,
    pace,
    paceEff,
    bmi,
    bmiLabel: bmi ? bmiLabel(bmi) : '',
    goalWeight: target,
    goalWeeks,
    goalDate,
    macros: { protein: proteins, fat: fats, carb: carbs },
    meals: {
      breakfast: Math.round((intake * 0.3) / 10) * 10,
      lunch: Math.round((intake * 0.4) / 10) * 10,
      dinner: intake - Math.round((intake * 0.3) / 10) * 10 - Math.round((intake * 0.4) / 10) * 10,
    },
  };
}

/** 今日还可摄入 = 目标 + 运动消耗 - 已摄入 */
export function remainingKcal(plan, intakeKcal, burnKcal) {
  return Math.max(0, Math.round(plan.intake + (burnKcal || 0) - (intakeKcal || 0)));
}

export function weeklyTargets(plan) {
  return {
    intake: plan.intake * 7,
    deficit: plan.deficit * 7,
    burn: Math.round((plan.deficit * 7) / 2 / 100) * 100,
  };
}
