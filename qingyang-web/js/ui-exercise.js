// ui-exercise.js — 运动页：今日消耗、每周建议、近 7 天与历史
'use strict';

import { fmtDate } from './core.js';
import { fmtMinutes, weekSummary, weeklyMinuteGoal, weeklyPlan } from './exercise.js';
import { barChart, cardHead, emptyState, icon, progressBar } from './widgets.js';

export function exerciseView(state, d, ui) {
  const plan = d.plan;
  const week = d.week;
  const goalMin = plan ? weeklyMinuteGoal(plan) : 150;
  const pct = Math.min(100, (week.totalMinutes / goalMin) * 100);
  const suggestions = plan ? weeklyPlan(plan, d.weight) : [];
  const todaySug = suggestions[0] || { items: [] };
  const otherSug = suggestions.slice(1);
  const history = [...state.exercises]
    .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')))
    .slice(0, 15);

  const chartDays = week.days.map((day) => {
    const dd = new Date(`${day.date}T00:00:00`);
    return { ...day, label: day.date === d.today ? '今天' : `${dd.getMonth() + 1}/${dd.getDate()}` };
  });

  return `<div class="page-head"><h2>运动</h2><p>用 MET 估算每次消耗，动起来就算数</p></div>

  <section class="card sport-hero">
    <div class="sport-top">
      <div><span>今日消耗</span><b>${d.burned}</b><em>kcal</em></div>
      <div><span>今日运动</span><b>${d.exercises?.length ?? state.exercises.filter((e) => e.date === d.today).length}</b><em>次</em></div>
    </div>
    <div class="week-goal">
      <div class="week-goal-label"><span>本周运动</span><b>${week.totalMinutes} / ${goalMin} 分钟</b></div>
      ${progressBar(pct, '#5b8def')}
      <div class="week-goal-meta"><span>${week.activeDays} 天有运动</span><span>消耗 ${week.totalKcal} kcal</span></div>
    </div>
    <button class="btn btn-primary btn-block" data-action="open-exercise">${icon('plus', 18)} 记录一次运动</button>
  </section>

  <section class="card">
    ${cardHead('今天这样动', `<span class="link">${plan ? `每周 ${goalMin} 分钟` : ''}</span>`)}
    ${todaySug.items.length ? `<div class="suggest-list">
      ${todaySug.items.map((it) => `<div class="suggest-row">
        <span class="suggest-ico">${icon('activity', 18)}</span>
        <div><b>${it.name} · ${it.minutes} 分钟</b><span>${it.tip || ''} · 约 ${it.kcal} kcal</span></div>
        <button class="mini-link" data-action="open-exercise" data-value="${it.id}" data-minutes="${it.minutes}">记录</button>
      </div>`).join('')}
    </div>` : emptyState('完善档案后生成运动建议')}
    ${otherSug.length ? `<details class="week-plan"><summary>本周其余安排</summary>
      ${otherSug.map((day) => `<div class="week-plan-row"><span>${day.day}</span>${day.items.map((it) => `<em>${it.name} ${it.minutes}′</em>`).join('')}</div>`).join('')}
    </details>` : ''}
  </section>

  <section class="card">
    ${cardHead('近 7 天运动量', `<span class="link">${fmtMinutes(week.totalMinutes)}</span>`)}
    ${barChart(chartDays, { color: '#5b8def' })}
    <div class="chart-legend"><span><i class="lg blue"></i>分钟</span></div>
  </section>

  <section class="card">
    ${cardHead('运动记录')}
    ${history.length ? `<ul class="list">${history.map((e) => `<li class="list-item">
      <div><b>${e.name} · ${e.minutes} 分钟</b>
        <span>${fmtDate(e.date)} ${e.time || ''} · 强度${['', '轻松', '适中', '偏累'][e.intensity] || '适中'} · ${e.kcal} kcal</span></div>
      <button class="icon-btn danger" data-action="remove-exercise" data-value="${e.id}" aria-label="删除">${icon('trash', 17)}</button>
    </li>`).join('')}</ul>` : emptyState('还没有运动记录', '从上面的建议开始，或手动记录')}
  </section>`;
}
