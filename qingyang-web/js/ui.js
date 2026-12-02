// ui.js — 应用外壳、首页与派生数据
'use strict';

import { addDays, fmtDate, greeting, todayISO } from './core.js';
import { buildPlan } from './energy.js';
import { buildMealPlan, summarizeMeals } from './food.js';
import { weekSummary, weeklyPlan } from './exercise.js';
import { PHASE_META, status as periodStatus } from './period.js';
import { currentWeight, mealsOn } from './storage.js';
import {
  cardHead, emptyState, esc, icon, kcal, kvRow, progressBar, ringSvg, sparkline,
} from './widgets.js';
import { periodView } from './ui-period.js';
import { dietView } from './ui-diet.js';
import { exerciseView } from './ui-exercise.js';
import { mineView } from './ui-mine.js';

const TABS = [
  ['home', '首页', 'home'],
  ['period', '周期', 'calendar'],
  ['diet', '饮食', 'diet'],
  ['exercise', '运动', 'activity'],
  ['mine', '我的', 'user'],
];

export function derive(state, today = todayISO(), planOffset = 0) {
  const profile = state.profile || {};
  const weight = currentWeight(state, today) || profile.weight || 0;
  const plan = state.profile ? buildPlan(profile, weight, today) : null;
  const pstat = periodStatus(state.periods || [], today, { cycle: profile.cycle, luteal: profile.luteal });
  const meals = mealsOn(state, today);
  const consumed = meals.reduce((s, m) => s + (m.kcal || 0), 0);
  const exercises = state.exercises.filter((e) => e.date === today);
  const burned = exercises.reduce((s, e) => s + (e.kcal || 0), 0);
  const week = weekSummary(state.exercises || [], today);
  const series = state.weights.filter((w) => w.date <= today).slice(-30);
  const planMeals = plan ? buildMealPlan(plan.intake, `${today}#${planOffset}`) : [];
  const macros = summarizeMeals(meals);
  const prev = [...state.weights].filter((w) => w.date <= addDays(today, -7)).pop();
  const delta7 = prev && weight ? Math.round((weight - prev.kg) * 10) / 10 : null;
  const startWeight = state.weights.length ? state.weights[0].kg : weight;
  const ex = plan ? weeklyPlan(plan, weight)[0].items[0] : null;

  return {
    today, profile, weight, plan, pstat, meals, consumed, burned, week, series,
    planMeals, macros, delta7, startWeight, suggestedExercise: ex,
    remaining: plan ? Math.max(0, plan.intake + burned - consumed) : 0,
  };
}

export function renderApp(state, ui) {
  const d = derive(state, ui.today || todayISO(), ui.planOffset || 0);
  const view = ui.route === 'period' ? periodView(state, d, ui)
    : ui.route === 'diet' ? dietView(state, d, ui)
      : ui.route === 'exercise' ? exerciseView(state, d, ui)
        : ui.route === 'mine' ? mineView(state, d, ui)
          : homeView(state, d, ui);

  return `<div class="phone">
    <header class="topbar">
      <div class="brand"><span class="brand-mark">${icon('leaf', 17)}</span><span>轻氧</span></div>
      <span class="topbar-date">${fmtDate(d.today, { withWeek: true })}</span>
    </header>
    ${ui.demo ? '<div class="demo-banner">演示模式 · 数据不会保存</div>' : ''}
    <main class="view">${view}</main>
    <nav class="tabbar">${TABS.map(([key, label, ico]) => `<button data-action="go" data-value="${key}" class="tab ${ui.route === key ? 'active' : ''}" aria-current="${ui.route === key ? 'page' : 'false'}">${icon(ico, 23)}<span>${label}</span></button>`).join('')}</nav>
  </div>`;
}

export function homeView(state, d, ui) {
  const p = d.plan;
  const phase = PHASE_META[d.pstat.phase] || PHASE_META.unknown;
  const total = (p?.intake || 0) + d.burned;
  const percent = total ? Math.min(100, (d.consumed / total) * 100) : 0;
  const name = d.profile.name ? `，${esc(d.profile.name)}` : '';

  return `<section class="card hero">
    <div class="hero-top">
      <div><p class="hero-date">${fmtDate(d.today, { withWeek: true })}</p><h1>${greeting()}${name}</h1></div>
      <span class="phase-chip" style="--pc:${phase.color}"><i></i>${phase.label}</span>
    </div>
    <div class="hero-main">
      <div class="ring-wrap">${ringSvg({ percent, size: 138, stroke: 12 })}<div class="ring-center"><b>${kcal(d.remaining)}</b><span>还可摄入 kcal</span></div></div>
      <div class="hero-stats">
        <div><b>${kcal(d.consumed)}</b><span>已摄入</span></div>
        <div><b>${kcal(d.burned)}</b><span>运动消耗</span></div>
        <div><b>${p ? kcal(p.intake) : '--'}</b><span>目标</span></div>
      </div>
    </div>
  </section>

  <div class="quick-grid">
    <button class="quick" data-action="open-weight">${icon('scale', 21)}<span>记体重</span></button>
    <button class="quick" data-action="open-meal" data-value="auto">${icon('camera', 21)}<span>拍一餐</span></button>
    <button class="quick" data-action="open-exercise">${icon('activity', 21)}<span>记运动</span></button>
    <button class="quick" data-action="go" data-value="period">${icon('calendar', 21)}<span>记经期</span></button>
  </div>

  <section class="card cycle-card" data-action="go" data-value="period">
    ${cardHead('月经周期', `<span class="link">详情${icon('chevron', 14)}</span>`)}
    ${d.pstat.logged ? `
      <div class="cycle-line"><b>周期第 ${d.pstat.cycleDay} 天</b><span class="phase-chip" style="--pc:${phase.color}"><i></i>${phase.label}</span></div>
      <div class="cycle-strip">${cycleStrip(d)}</div>
      ${kvRow('下次月经', d.pstat.nextStart ? fmtDate(d.pstat.nextStart) : '—', d.pstat.daysToNext != null ? `${Math.max(0, d.pstat.daysToNext)} 天后` : '')}
      ${kvRow('排卵日', d.pstat.ovulation ? fmtDate(d.pstat.ovulation) : '—', d.pstat.daysToOvulation != null ? `${d.pstat.daysToOvulation >= 0 ? `${d.pstat.daysToOvulation} 天后` : '已过'}` : '')}
    ` : `${emptyState('记录第一次经期，开始预测排卵与下次月经', '只需要开始日期')}`}
  </section>

  <section class="card weight-card" data-action="open-weight">
    ${cardHead('体重', `<span class="link">记录${icon('chevron', 14)}</span>`)}
    <div class="weight-main">
      <b>${d.weight ? (Math.round(d.weight * 10) / 10) : '--'}</b><span>kg</span>
      ${d.delta7 != null ? `<span class="delta ${d.delta7 <= 0 ? 'down' : 'up'}">${d.delta7 > 0 ? '+' : ''}${d.delta7} kg / 7天</span>` : ''}
    </div>
    ${d.plan ? progressBar(weightProgress(d), '#5b8def') : ''}
    <div class="weight-meta"><span>起始 ${d.startWeight} kg</span><span>目标 ${d.plan?.goalWeight || '--'} kg</span></div>
    ${sparkline(d.series.map((w) => w.kg), { color: '#5b8def', height: 54 })}
  </section>

  <section class="card">
    ${cardHead('今日建议', `<span class="link" data-action="go" data-value="diet">调整${icon('chevron', 14)}</span>`)}
    <div class="coach-list">
      ${d.planMeals.map((m) => `<div class="coach-row">
        <span class="coach-type">${m.icon} ${m.label}</span>
        <span class="coach-name">${esc(m.name)}</span>
        <b>${kcal(m.kcal)}</b><em>kcal</em>
      </div>`).join('')}
    </div>
    ${d.suggestedExercise ? `<div class="coach-ex">
      <span>${icon('activity', 15)} 建议运动</span>
      <b>${d.suggestedExercise.name} ${d.suggestedExercise.minutes} 分钟</b>
      <em>约 ${d.suggestedExercise.kcal} kcal</em>
    </div>` : ''}
  </section>`;
}

export function cycleStrip(d) {
  const today = d.today;
  const days = [];
  for (let i = -3; i <= 11; i += 1) {
    const iso = addDays(today, i);
    let cls = '';
    if (iso === d.pstat.ovulation) cls = 'ovu';
    else if (iso >= d.pstat.fertileStart && iso <= d.pstat.fertileEnd) cls = 'fertile';
    else if (d.pstat.nextStart && iso >= d.pstat.nextStart && iso <= addDays(d.pstat.nextStart, d.pstat.avgPeriod - 1)) cls = 'pred';
    if (iso === today) cls += ' today';
    days.push(`<div class="day-chip ${cls}"><span>${['日', '一', '二', '三', '四', '五', '六'][new Date(`${iso}T00:00:00`).getDay()]}</span><b>${Number(iso.slice(8))}</b></div>`);
  }
  return days.join('');
}

function weightProgress(d) {
  const start = d.startWeight;
  const target = d.plan?.goalWeight || start;
  if (!start || !target || start <= target) return 0;
  return Math.max(0, Math.min(100, ((start - d.weight) / (start - target)) * 100));
}
