// sheets.js — 底部弹层：记体重/记餐/记运动/记经期/个人资料/设置
'use strict';

import { addDays, escapeHtml as esc, fmtKcal, todayISO } from './core.js';
import { ACTIVITY_LEVELS } from './energy.js';
import { CATS, MEAL_META, FOODS, searchFoods } from './food.js';
import { EXERCISES, INTENSITY, burnKcal, findExercise } from './exercise.js';
import { icon, segmented } from './widgets.js';

function field(label, inner, hint = '') {
  return `<label class="field"><span>${label}</span>${inner}${hint ? `<em class="hint">${hint}</em>` : ''}</label>`;
}

function sheetHead(title, sub = '') {
  return `<div class="sheet-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
    <button type="button" class="icon-btn" data-action="close-sheet" aria-label="关闭">${icon('close', 20)}</button></div>`;
}

export function weightSheet(state, today = todayISO()) {
  const current = state.weights.find((w) => w.date === today)?.kg
    || state.profile?.weight || '';
  return `<form class="sheet-form" data-form="weight">
    ${sheetHead('记录体重', '建议晨起空腹、排空后称重')}
    <div class="sheet-body">
      ${field('日期', `<input type="date" name="date" value="${today}" max="${today}" required>`)}
      ${field('体重（kg）', `<input type="number" name="kg" step="0.1" min="20" max="300" inputmode="decimal" value="${current}" placeholder="例如 64.5" required>`)}
      ${field('备注', '<input type="text" name="note" maxlength="40" placeholder="可选，例如：经期第 2 天">')}
    </div>
    <div class="sheet-foot"><button class="btn btn-primary" type="submit">保存</button></div>
  </form>`;
}

export function mealSheet(draft, state, { aiReady = false } = {}) {
  const total = draft.items.reduce((s, it) => s + (Number(it.kcal) || 0), 0);
  const typeButtons = Object.entries(MEAL_META)
    .map(([key, meta]) => `<button type="button" class="${draft.type === key ? 'active' : ''}" data-action="meal-type" data-value="${key}">${meta.icon} ${meta.label}</button>`)
    .join('');
  const items = draft.items.length
    ? `<ul class="item-list">${draft.items.map((it, i) => `<li>
        <div class="item-main"><b>${esc(it.name)}</b><span>${it.grams} g · ${Math.round(it.kcal)} kcal</span></div>
        <div class="stepper">
          <button type="button" data-action="adjust-item" data-index="${i}" data-delta="-10" aria-label="减少 10 克">−</button>
          <button type="button" data-action="adjust-item" data-index="${i}" data-delta="10" aria-label="增加 10 克">＋</button>
          <button type="button" class="danger" data-action="del-item" data-index="${i}" aria-label="删除">${icon('trash', 16)}</button>
        </div></li>`).join('')}</ul>`
    : '<p class="muted small">还没有添加食物。可以拍照，或从下方食物库选择。</p>';

  const photoBlock = draft.photoDataUrl
    ? `<div class="photo-preview"><img src="${draft.photoDataUrl}" alt="餐食照片">
        <div class="photo-actions">
          ${aiReady ? `<button type="button" class="btn btn-soft btn-sm" data-action="ai-recognize">${icon('leaf', 16)} AI 识别热量</button>` : ''}
          <button type="button" class="btn btn-ghost btn-sm" data-action="meal-photo-clear">移除照片</button>
        </div></div>`
    : `<label class="photo-add"><input type="file" accept="image/*" capture="environment" data-role="meal-photo" hidden>
        <span class="photo-ico">${icon('camera', 26)}</span><b>拍照计算热量</b>
        <em>拍下这一餐，再从食物库选择 / 调整分量</em></label>`;

  return `<form class="sheet-form" data-form="meal">
    ${sheetHead('记录这一餐', `${draft.date} · 热量合计 ${total} kcal`)}
    <div class="sheet-body">
      <div class="seg meal-seg">${typeButtons}</div>
      ${photoBlock}
      ${items}
      <div class="search-box">
        <input type="search" data-role="food-search" value="${esc(draft.query)}" placeholder="搜索食物，如 鸡胸肉 / 米饭" autocomplete="off">
      </div>
      <div class="chips">${CATS.map((c) => `<button type="button" class="chip ${draft.cat === c ? 'active' : ''}" data-action="food-cat" data-cat="${c}">${c}</button>`).join('')}</div>
      <div id="food-results" class="food-results">${foodResults(draft)}</div>
      ${field('备注', `<input type="text" name="note" maxlength="40" value="${esc(draft.note || '')}" placeholder="可选，例如：外食、聚餐">`)}
    </div>
    <div class="sheet-foot sheet-foot-split">
      <div class="foot-total"><b>${total}</b> kcal</div>
      <button class="btn btn-primary" type="submit">保存这一餐</button>
    </div>
  </form>`;
}

export function foodResults(draft) {
  const list = draft.cat ? FOODS.filter((f) => f.cat === draft.cat) : searchFoods(draft.query || '', 40);
  if (!list.length) return '<p class="muted small">没有找到，换个关键词试试。</p>';
  return list.map((f) => `<button type="button" class="food-row" data-action="add-food" data-id="${f.id}">
    <span class="food-name">${esc(f.name)}<em>${f.cat}</em></span>
    <span class="food-kcal">${Math.round(f.kcal)} kcal<em>/100g · 一份 ${f.portion}g</em></span>
  </button>`).join('');
}

export function exerciseSheet(draft, weight) {
  const kcal = burnKcal({ met: findExercise(draft.exerciseId).met, weight, minutes: draft.minutes, intensity: draft.intensity });
  const groups = [...new Set(EXERCISES.map((e) => e.group))];
  const grid = groups.map((group) => `<div class="ex-group"><span class="ex-group-label">${group}</span>
    <div class="ex-grid">${EXERCISES.filter((e) => e.group === group).map((e) => `<button type="button" class="ex-item ${draft.exerciseId === e.id ? 'active' : ''}" data-action="pick-exercise" data-id="${e.id}">
      <b>${e.name}</b><span>MET ${e.met}</span></button>`).join('')}</div></div>`).join('');

  return `<form class="sheet-form" data-form="exercise">
    ${sheetHead('记录运动', '热量 = MET × 体重 × 时长 × 强度系数，为估算值')}
    <div class="sheet-body">
      ${grid}
      <div class="row">
        ${field('时长（分钟）', `<input type="number" name="minutes" min="1" max="300" inputmode="numeric" value="${draft.minutes}" data-live="exercise" required>`)}
        ${field('强度', `<select name="intensity" data-live="exercise">${INTENSITY.map((i) => `<option value="${i.id}" ${draft.intensity === i.id ? 'selected' : ''}>${i.label}</option>`).join('')}</select>`)}
      </div>
      ${field('日期', `<input type="date" name="date" value="${draft.date}" max="${todayISO()}" required>`)}
      ${field('备注', '<input type="text" name="note" maxlength="40" placeholder="可选，例如：晚饭后快走">')}
      <div class="burn-preview">预计消耗 <b id="exercise-kcal">${kcal}</b> kcal</div>
    </div>
    <div class="sheet-foot sheet-foot-split">
      <div class="foot-total"><b id="exercise-kcal-foot">${kcal}</b> kcal</div>
      <button class="btn btn-primary" type="submit">保存记录</button>
    </div>
  </form>`;
}

export function periodSheet(today = todayISO()) {
  return `<form class="sheet-form" data-form="period">
    ${sheetHead('记录经期', '只填开始日期也可以，结束后再补结束日期')}
    <div class="sheet-body">
      <div class="row">
        ${field('开始日期', `<input type="date" name="start" value="${today}" max="${today}" required>`)}
        ${field('结束日期', `<input type="date" name="end" max="${today}">`)}
      </div>
      ${field('经量', `<select name="flow">
        <option value="1">偏少</option><option value="2" selected>正常</option><option value="3">偏多</option>
      </select>`)}
      ${field('备注', '<input type="text" name="note" maxlength="40" placeholder="可选，例如：痛经、情绪波动">')}
    </div>
    <div class="sheet-foot"><button class="btn btn-primary" type="submit">保存</button></div>
  </form>`;
}

export function daySheet(state, iso, pstat) {
  const periods = state.periods || [];
  const avg = pstat.avgPeriod || 5;
  const covering = periods.find((p) => {
    const end = p.end || addDays(p.start, avg - 1);
    return iso >= p.start && iso <= end;
  });
  const startedHere = periods.find((p) => p.start === iso);
  let phaseText = '';
  if (startedHere) phaseText = '经期开始';
  else if (iso === pstat.ovulation) phaseText = '预测排卵日';
  else if (pstat.fertileStart && iso >= pstat.fertileStart && iso <= pstat.fertileEnd) phaseText = '预测易孕期';
  else if (pstat.nextStart && iso >= pstat.nextStart && iso <= addDays(pstat.nextStart, avg - 1)) phaseText = '预测经期';
  const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(`${iso}T00:00:00`).getDay()];
  const isFuture = iso > todayISO();

  return `<div class="sheet-form">
    ${sheetHead(`${Number(iso.slice(5, 7))}月${Number(iso.slice(8, 10))}日 · ${weekday}`, phaseText)}
    <div class="sheet-body">
      ${isFuture ? '<p class="muted small">这是未来的日期，不能记录经期，但可以看到预测。</p>'
    : covering ? `<p class="muted small">这一天在 ${coverdingText(covering)} 的经期内。</p>`
      : '<p class="muted small">这一天没有记录经期。</p>'}
      <div class="stack">
        ${!isFuture && !startedHere ? `<button type="button" class="btn btn-primary" data-action="day-start" data-value="${iso}">从这一天开始经期</button>` : ''}
        ${!isFuture && covering && !covering.end && iso >= covering.start ? `<button type="button" class="btn btn-soft" data-action="day-end" data-value="${covering.id}" data-iso="${iso}">设为经期结束日</button>` : ''}
        ${startedHere ? `<button type="button" class="btn btn-danger-ghost" data-action="remove-period" data-value="${startedHere.id}">删除这一次经期记录</button>` : ''}
      </div>
    </div>
    <div class="sheet-foot"><button type="button" class="btn btn-ghost" data-action="close-sheet">关闭</button></div>
  </div>`;
}

function coverdingText(period) {
  const end = period.end || '未结束';
  return `${period.start.slice(5)} – ${end === '未结束' ? end : end.slice(5)}`;
}

export function profileSheet(profile = {}, { onboarding = false } = {}) {
  const p = {
    sex: 'female', age: 28, height: 162, weight: 60, targetWeight: 55,
    activity: 'light', pace: 0.5, cycle: 28, period: 5, luteal: 14, name: '', ...profile,
  };
  const title = onboarding ? '先建立你的健康档案' : '个人资料';
  const sub = onboarding ? '这些数据只保存在本机，用于计算热量与周期预测' : '';
  return `<form class="sheet-form ${onboarding ? 'onboard' : ''}" data-form="profile">
    ${onboarding ? `<div class="sheet-head"><div><h2>${title}</h2><p>${sub}</p></div></div>` : sheetHead(title, sub)}
    <div class="sheet-body">
      ${field('称呼（可选）', `<input type="text" name="name" maxlength="12" value="${esc(p.name)}" placeholder="怎么称呼你">`)}
      <div class="row">
        ${field('性别', `<select name="sex"><option value="female" ${p.sex === 'female' ? 'selected' : ''}>女</option><option value="male" ${p.sex === 'male' ? 'selected' : ''}>男</option></select>`)}
        ${field('年龄', `<input type="number" name="age" min="12" max="90" value="${p.age}" required>`)}
      </div>
      <div class="row">
        ${field('身高（cm）', `<input type="number" name="height" min="120" max="220" inputmode="decimal" value="${p.height}" required>`)}
        ${field('当前体重（kg）', `<input type="number" name="weight" step="0.1" min="20" max="300" inputmode="decimal" value="${p.weight}" required>`)}
      </div>
      <div class="row">
        ${field('目标体重（kg）', `<input type="number" name="targetWeight" step="0.1" min="20" max="300" inputmode="decimal" value="${p.targetWeight}" required>`)}
        ${field('减重速度（kg/周）', `<select name="pace">
          <option value="0.25" ${p.pace === 0.25 ? 'selected' : ''}>稳健 0.25</option>
          <option value="0.5" ${p.pace === 0.5 ? 'selected' : ''}>标准 0.5</option>
          <option value="0.75" ${p.pace === 0.75 ? 'selected' : ''}>较快 0.75</option>
        </select>`)}
      </div>
      ${field('日常活动水平', `<select name="activity">${ACTIVITY_LEVELS.map((a) => `<option value="${a.id}" ${p.activity === a.id ? 'selected' : ''}>${a.label} · ${a.desc}</option>`).join('')}</select>`)}
      <details class="advanced" ${onboarding ? '' : 'open'}>
        <summary>周期参数（不确定就用默认值）</summary>
        <div class="row">
          ${field('平均周期（天）', `<input type="number" name="cycle" min="18" max="60" value="${p.cycle}">`)}
          ${field('经期长度（天）', `<input type="number" name="period" min="1" max="15" value="${p.period}">`)}
          ${field('黄体期（天）', `<input type="number" name="luteal" min="8" max="18" value="${p.luteal}">`)}
        </div>
      </details>
    </div>
    <div class="sheet-foot"><button class="btn btn-primary" type="submit">${onboarding ? '开始使用' : '保存'}</button></div>
  </form>`;
}

export function aiSheet(settings) {
  const ai = settings.ai || {};
  return `<form class="sheet-form" data-form="ai">
    ${sheetHead('拍照识别（可选）', '接入支持图片的 OpenAI 兼容接口，自动识别食物与热量')}
    <div class="sheet-body">
      <label class="switch-row">
        <span><b>启用 AI 识别</b><em>关闭时仍可拍照并从食物库手动记录</em></span>
        <input type="checkbox" name="enabled" ${ai.enabled ? 'checked' : ''}>
      </label>
      ${field('接口地址', `<input type="url" name="endpoint" value="${esc(ai.endpoint || '')}" placeholder="https://api.openai.com/v1">`)}
      ${field('API Key', `<input type="password" name="key" value="${esc(ai.key || '')}" placeholder="sk-...">`)}
      ${field('模型', `<input type="text" name="model" value="${esc(ai.model || 'gpt-4o-mini')}" placeholder="gpt-4o-mini">`)}
      <p class="note">${icon('lock', 14)} Key 只保存在本机 localStorage；识别时照片会上传到该接口。接口需允许浏览器跨域（CORS），否则请关闭此功能。</p>
    </div>
    <div class="sheet-foot sheet-foot-split">
      <button type="button" class="btn btn-ghost" data-action="close-sheet">取消</button>
      <button class="btn btn-primary" type="submit">保存设置</button>
    </div>
  </form>`;
}

export function confirmSheet({ title, text, confirmText = '确认', danger = false, action, value = '' }) {
  return `<div class="sheet-form">
    ${sheetHead(title)}
    <div class="sheet-body"><p class="confirm-text">${text}</p></div>
    <div class="sheet-foot sheet-foot-split">
      <button type="button" class="btn btn-ghost" data-action="close-sheet">取消</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="${action}" data-value="${value}">${confirmText}</button>
    </div>
  </div>`;
}

export function segmentedSheet(items, active, { action = 'seg', label = '' } = {}) {
  return `${label ? `<div class="field-label">${label}</div>` : ''}${segmented(items, active, action)}`;
}

export function kcalLabel(n) {
  return `${fmtKcal(n)} kcal`;
}
