// ui-mine.js — 我的：档案、计划、数据管理、关于；首次使用的引导页
'use strict';

import { fmtDate, storageSizeKb } from './core.js';
import { STORE_KEY } from './storage.js';
import { cardHead, esc, icon, kvRow } from './widgets.js';
import { profileSheet } from './sheets.js';

export function onboardingView(state) {
  return `<div class="onboarding">
    <div class="onboard-brand"><span class="brand-mark big">${icon('leaf', 24)}</span>轻氧</div>
    <h1>周期、饮食与运动，<br>放在一个轻量的地方</h1>
    <p class="onboard-sub">不注册、不上传，所有数据只留在这台手机。先填 30 秒，开始你的计划。</p>
    ${profileSheet(state.profile || {}, { onboarding: true })}
    <p class="tiny">数据保存在浏览器本地，可在「我的」里导出备份</p>
  </div>`;
}

export function mineView(state, d, ui) {
  const p = state.profile || {};
  const plan = d.plan;
  const ai = state.settings?.ai || {};
  const initial = (p.name || (p.sex === 'male' ? '他' : '她')).slice(0, 1);
  const localKb = storageSizeKb(STORE_KEY);
  const goalDate = plan?.goalDate ? fmtDate(plan.goalDate) : '—';

  return `<div class="page-head"><h2>我的</h2><p>数据只保存在这台设备</p></div>

  <section class="card profile-card">
    <div class="avatar">${esc(initial)}</div>
    <div class="profile-info">
      <b>${esc(p.name || '未署名')}</b>
      <span>${p.sex === 'male' ? '男' : '女'} · ${p.age} 岁 · ${p.height} cm · 当前 ${d.weight} kg</span>
    </div>
    <button class="btn btn-soft btn-sm" data-action="open-profile">${icon('edit', 15)} 编辑</button>
  </section>

  <section class="card">
    ${cardHead('我的计划', `<span class="link" data-action="open-profile">调整${icon('chevron', 14)}</span>`)}
    <div class="stat-grid">
      <div class="stat-cell"><b>${plan?.bmi ?? '--'}</b><span>BMI · ${plan?.bmiLabel || ''}</span></div>
      <div class="stat-cell"><b>${plan?.bmr ?? '--'}</b><span>基础代谢 kcal</span></div>
      <div class="stat-cell"><b>${plan?.tdee ?? '--'}</b><span>每日消耗 kcal</span></div>
      <div class="stat-cell"><b>${plan?.intake ?? '--'}</b><span>每日摄入目标</span></div>
    </div>
    ${kvRow('每周热量亏空', `${plan ? plan.deficit * 7 : '--'} kcal`)}
    ${kvRow('目标体重', `${plan?.goalWeight ?? '--'} kg`)}
    ${kvRow('按当前速度预计', `${goalDate} 达成`)}
    ${plan?.floorApplied ? '<p class="note">投入目标已触发最低摄入保护线（女 1200 / 男 1500 kcal），减重速度会慢于设定值，这是更安全的做法。</p>' : ''}
  </section>

  <section class="card">
    ${cardHead('最近体重', `<span class="link" data-action="open-weight">记录${icon('plus', 14)}</span>`)}
    ${state.weights.length ? `<ul class="list">${[...state.weights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((w) => `<li class="list-item">
      <div><b>${w.kg} kg</b><span>${fmtDate(w.date, { withWeek: true })}${w.note ? ` · ${esc(w.note)}` : ''}</span></div>
      <button class="icon-btn danger" data-action="remove-weight" data-value="${w.id}" aria-label="删除">${icon('trash', 16)}</button>
    </li>`).join('')}</ul>` : '<p class="muted small">还没有体重记录，点上方「记录」。</p>'}
  </section>

  <section class="card">
    ${cardHead('设置')}
    <ul class="settings">
      <li><button data-action="open-ai"><span><b>拍照识别（AI）</b><em>${ai.enabled ? '已启用' : '未启用 · 可选'}</em></span>${icon('chevron', 18)}</button></li>
      <li><button data-action="export-data"><span><b>导出数据</b><em>生成 JSON 备份</em></span>${icon('download', 18)}</button></li>
      <li><button data-action="import-data"><span><b>导入数据</b><em>从 JSON 恢复</em></span>${icon('upload', 18)}</button></li>
      <li><button data-action="clear-data" class="danger"><span><b>清空所有数据</b><em>不可恢复，请先导出</em></span>${icon('trash', 18)}</button></li>
    </ul>
  </section>

  <section class="card">
    ${cardHead('关于与安装')}
    <p class="about">轻氧 v1.0 · 经期与减重助手</p>
    <p class="note">安装到手机：用 Safari / Chrome 打开本页 → 分享或菜单 → 「添加到主屏幕」，即可全屏离线使用。</p>
    <p class="note">当前占用：数据 ${localKb} KB · 照片另存于浏览器本地数据库，可在清空数据时一并删除。</p>
    <p class="note">所有预测（排卵、下次月经、热量消耗）均为统计估算，不构成医疗建议，也不能替代避孕措施。</p>
  </section>

  <p class="tiny center">Made for a lighter, steadier you.</p>`;
}
