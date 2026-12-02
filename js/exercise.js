// exercise.js — 运动 MET 库、热量估算、每周建议（纯函数）
'use strict';

import { round } from './core.js';

/** MET 值参考 Compendium of Physical Activities；热量为估算值 */
export const EXERCISES = [
  { id: 'walk', name: '快走', met: 4.3, group: '有氧', tip: '约 5.5 km/h，能说话但略喘' },
  { id: 'walk-slow', name: '散步', met: 3.0, group: '有氧', tip: '餐后 20 分钟，帮助控血糖' },
  { id: 'run', name: '慢跑', met: 7.0, group: '有氧', tip: '约 7 km/h' },
  { id: 'run-fast', name: '跑步（8 km/h）', met: 8.3, group: '有氧', tip: '注意膝踝负荷，隔天进行' },
  { id: 'bike', name: '骑行', met: 6.8, group: '有氧', tip: '通勤或动感单车' },
  { id: 'swim', name: '游泳', met: 6.0, group: '有氧', tip: '关节友好，适合大体重' },
  { id: 'rope', name: '跳绳', met: 11.0, group: '有氧', tip: '短间歇：60 秒跳 + 60 秒休息' },
  { id: 'hiit', name: 'HIIT', met: 8.0, group: '有氧', tip: '20 分钟即可，每周 1–2 次' },
  { id: 'elliptical', name: '椭圆机', met: 5.0, group: '有氧', tip: '低冲击，可长时间' },
  { id: 'rowing', name: '划船机', met: 7.0, group: '有氧', tip: '全身参与，注意核心收紧' },
  { id: 'stairs', name: '爬楼梯', met: 8.0, group: '有氧', tip: '下楼改电梯，保护膝盖' },
  { id: 'dance', name: '舞蹈', met: 5.0, group: '有氧', tip: '跟练视频 30 分钟' },
  { id: 'badminton', name: '羽毛球', met: 5.5, group: '有氧', tip: '双打强度适中' },
  { id: 'pingpong', name: '乒乓球', met: 4.0, group: '有氧', tip: '适合日常活动量补充' },
  { id: 'hike', name: '徒步', met: 5.3, group: '有氧', tip: '周末 1 小时以上' },
  { id: 'strength', name: '力量训练', met: 5.0, group: '力量', tip: '深蹲/硬拉/推拉，每周 2–3 次' },
  { id: 'squat', name: '自重训练', met: 4.5, group: '力量', tip: '深蹲、俯卧撑、臀桥循环' },
  { id: 'core', name: '核心训练', met: 4.0, group: '力量', tip: '平板支撑、死虫式' },
  { id: 'yoga', name: '瑜伽', met: 2.8, group: '拉伸', tip: '经期和睡前友好' },
  { id: 'pilates', name: '普拉提', met: 3.2, group: '拉伸', tip: '改善体态与核心稳定' },
  { id: 'stretch', name: '拉伸/八段锦', met: 2.5, group: '拉伸', tip: '每天 10 分钟' },
  { id: 'basketball', name: '篮球', met: 6.5, group: '有氧', tip: '半场对抗约 40 分钟' },
  { id: 'baduanjin', name: '八段锦', met: 3.0, group: '拉伸', tip: '晨起一套约 15 分钟' },
  { id: 'housework', name: '家务/拖地', met: 3.3, group: '日常', tip: '也算活动量，别小看' },
];

export const INTENSITY = [
  { id: 1, label: '轻松', factor: 0.85 },
  { id: 2, label: '适中', factor: 1.0 },
  { id: 3, label: '偏累', factor: 1.15 },
];

export function findExercise(id) {
  return EXERCISES.find((e) => e.id === id) || EXERCISES[0];
}

export function burnKcal({ met, weight, minutes, intensity = 2 }) {
  if (!met || !weight || !minutes) return 0;
  const factor = INTENSITY.find((i) => i.id === Number(intensity))?.factor || 1;
  return Math.round(met * weight * (minutes / 60) * factor);
}

export function estimate({ exerciseId, weight, minutes, intensity }) {
  const ex = findExercise(exerciseId);
  return {
    exercise: ex,
    kcal: burnKcal({ met: ex.met, weight, minutes, intensity }),
  };
}

/**
 * 每周运动建议：以 150–300 分钟中等强度为底，叠加 2 次力量训练。
 * 若饮食亏空较大，额外增加有氧时长提示。
 */
export function weeklyPlan(plan, weight) {
  const extra = plan.deficit > 450 ? 60 : 0;
  const days = [
    { day: '今天', items: [
      { id: 'walk', minutes: 40 + extra },
      { id: 'stretch', minutes: 10 },
    ] },
    { day: '明天', items: [{ id: 'strength', minutes: 30 }, { id: 'walk', minutes: 20 }] },
    { day: '本周内', items: [{ id: 'run', minutes: 25 }, { id: 'yoga', minutes: 20 }] },
    { day: '本周内', items: [{ id: 'hiit', minutes: 20 }, { id: 'stretch', minutes: 10 }] },
    { day: '周末', items: [{ id: 'hike', minutes: 60 }] },
  ];
  return days.map((d) => ({
    day: d.day,
    items: d.items.map((it) => {
      const ex = findExercise(it.id);
      return {
        ...it,
        name: ex.name,
        kcal: burnKcal({ met: ex.met, weight, minutes: it.minutes, intensity: 2 }),
        tip: ex.tip,
      };
    }),
  }));
}

export function weekSummary(exercises = [], todayISO) {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(`${todayISO}T00:00:00`);
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const list = exercises.filter((e) => e.date === iso);
    days.push({
      date: iso,
      minutes: list.reduce((sum, e) => sum + (Number(e.minutes) || 0), 0),
      kcal: list.reduce((sum, e) => sum + (Number(e.kcal) || 0), 0),
    });
  }
  const totalMinutes = days.reduce((s, d) => s + d.minutes, 0);
  const totalKcal = days.reduce((s, d) => s + d.kcal, 0);
  return { days, totalMinutes, totalKcal, activeDays: days.filter((d) => d.minutes > 0).length };
}

export function weeklyMinuteGoal(plan) {
  return plan.deficit > 450 ? 240 : 180;
}

export function fmtMinutes(min) {
  return min >= 60 ? `${Math.floor(min / 60)} 小时 ${min % 60 ? `${min % 60} 分` : ''}`.trim() : `${min} 分钟`;
}

export function roundKcal(n) {
  return round(n, 0);
}
