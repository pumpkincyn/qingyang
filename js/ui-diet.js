// ui-diet.js — 饮食页：记录、每日食谱建议、近 7 天统计
'use strict';

import { addDays, fmtDate } from './core.js';
import { MEAL_META } from './food.js';
import { barChart, cardHead, esc, icon, macroBars, progressBar, ringSvg, segmented } from './widgets.js';

function weekData(state, today) {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const iso = addDays(today, -i);
    const kcal = state.meals.filter((m) => m.date === iso).reduce((s, m) => s + (m.kcal || 0), 0);
    const d = new Date(`${iso}T00:00:00`);
    days.push({
      date: iso,
      kcal,
      label: iso === today ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`,
      isToday: iso === today,
    });
  }
  return days;
}

export function dietView(state, d, ui) {
  const tab = ui.dietTab || 'log';
  const plan = d.plan;
  const pct = plan ? Math.min(100, (d.consumed / (plan.intake + d.burned || 1)) * 100) : 0;
  const planByType = Object.fromEntries(d.planMeals.map((m) => [m.type, m]));

  const summary = `<section class="card diet-summary">
    <div class="diet-ring">${ringSvg({ percent: pct, size: 104, stroke: 9, color: '#17c3a2' })}<div class="ring-center small"><b>${d.remaining}</b><span>剩余 kcal</span></div></div>
    <div class="diet-stats">
      <div><b>${d.consumed}</b><span>已摄入</span></div>
      <div><b>${plan ? plan.intake : '--'}</b><span>热量目标</span></div>
      <div><b>${d.burned}</b><span>运动抵扣</span></div>
    </div>
    ${plan ? macroBars(d.macros, plan.macros) : ''}
  </section>`;

  const log = `${summary}
    ${Object.entries(MEAL_META).map(([type, meta]) => {
    const list = d.meals.filter((m) => m.type === type);
    if (type === 'snack' && !list.length) return '';
    const sum = list.reduce((s, m) => s + (m.kcal || 0), 0);
    const target = planByType[type];
    return `<section class="card meal-card">
      <div class="meal-head">
        <div class="meal-title"><span class="meal-ico">${meta.icon}</span><b>${meta.label}</b>${list.length ? `<em>${list.length} 条</em>` : ''}</div>
        <div class="meal-right"><b>${sum}</b><span>kcal</span>
          <button class="round-btn" data-action="open-meal" data-value="${type}" aria-label="添加${meta.label}">${icon('plus', 18)}</button>
        </div>
      </div>
      ${list.length ? `<ul class="meal-items">${list.map((m) => `<li>
        <div><b>${m.items.length ? esc(m.items.map((it) => it.name).slice(0, 3).join('、')) + (m.items.length > 3 ? ' 等' : '') : '仅照片记录'}</b>
          <span>${m.time || ''} · ${Math.round(m.kcal)} kcal${m.photoId ? ' · 已拍照' : ''}</span></div>
        <button class="icon-btn danger" data-action="remove-meal" data-value="${m.id}" aria-label="删除">${icon('trash', 16)}</button>
      </li>`).join('')}</ul>` : `<p class="muted small">还没有记录${meta.label}</p>`}
      ${target ? `<div class="meal-foot"><span>建议 ${target.kcal} kcal · ${esc(target.name)}</span>
        <button class="mini-link" data-action="apply-plan" data-value="${type}">采用建议</button></div>` : ''}
    </section>`;
  }).join('')}
    <button class="btn btn-ghost btn-block" data-action="open-meal" data-value="snack">${icon('plus', 16)} 加餐 / 零食</button>`;

  const planView = `<div class="plan-hint">${icon('leaf', 15)} 按每日 ${plan ? plan.intake : 0} kcal 与 3:4:3 比例生成，可点「采用」直接记入今天。</div>
    ${d.planMeals.map((m) => `<section class="card plan-card">
      <div class="plan-head"><div><span class="meal-ico">${m.icon}</span><b>${m.label} · ${esc(m.name)}</b></div><em>${m.kcal} / ${m.target} kcal</em></div>
      <ul class="ingredients">${m.items.map((it) => `<li><span>${esc(it.name)}</span><em>${it.grams} g</em><b>${it.kcal}</b></li>`).join('')}</ul>
      <div class="plan-foot">
        <span>蛋白 ${Math.round(m.p)}g · 脂肪 ${Math.round(m.f)}g · 碳水 ${Math.round(m.c)}g</span>
        <button class="btn btn-soft btn-sm" data-action="apply-plan" data-value="${m.type}">采用</button>
      </div>
    </section>`).join('')}
    <button class="btn btn-ghost btn-block" data-action="reroll-plan">${icon('activity', 16)} 换一套食谱</button>
    <p class="note">食谱为参考搭配，可按口味替换同类食物（主食换主食、蛋白换蛋白）。</p>`;

  const days = weekData(state, d.today);
  const avg = Math.round(days.reduce((s, x) => s + x.kcal, 0) / days.length);
  const stats = `<section class="card">
      ${cardHead('近 7 天摄入', `<span class="link">平均 ${avg} kcal</span>`)}
      ${barChart(days, { color: '#17c3a2', target: plan ? plan.intake : 0 })}
      <div class="chart-legend"><span><i class="lg green"></i>每日摄入</span><span><i class="lg dash"></i>目标线</span></div>
      <ul class="list compact">${days.slice().reverse().map((day) => `<li class="list-item">
        <div><b>${fmtDate(day.date, { withWeek: true })}</b><span>${day.kcal} kcal</span></div>
        <b class="${day.kcal > (plan?.intake || 0) ? 'over' : 'ok'}">${day.kcal - (plan?.intake || 0) > 0 ? '+' : ''}${day.kcal - (plan?.intake || 0)}</b>
      </li>`).join('')}</ul>
    </section>
    <section class="card">
      ${cardHead('营养结构')}
      ${plan ? macroBars(d.macros, plan.macros) : ''}
      <p class="note">蛋白质目标按每公斤体重 1.6 g 估算；减脂期保证蛋白质有助于保留肌肉。</p>
    </section>`;

  return `<div class="page-head"><h2>饮食</h2><p>记录每餐，看得见的能量差</p></div>
    ${segmented([['log', '记录'], ['plan', '建议食谱'], ['stats', '统计']], tab, 'diet-tab')}
    ${tab === 'plan' ? planView : tab === 'stats' ? stats : log}`;
}
