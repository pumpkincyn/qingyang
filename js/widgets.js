// widgets.js — 与业务无关的 UI 小组件（图标、圆环、迷你图、进度条）
'use strict';

import { escapeHtml, fmtKcal, WEEK_CN, weekdayOf } from './core.js';

export const esc = escapeHtml;
export const kcal = fmtKcal;

const ICONS = {
  home: '<path d="M4 10.5 12 3.5l8 7"/><path d="M6 9.5V20a1 1 0 0 0 1 1h4v-6h2v6h4a1 1 0 0 0 1-1V9.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  diet: '<path d="M3 11.5h18a9 9 0 0 1-18 0Z"/><path d="M8 11.5V9a4 4 0 0 1 8 0v2.5"/><path d="M7 20h10"/>',
  activity: '<path d="M3 12h3.5L9 6l4.5 12L16 12h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-3.8 3.4-5.8 7.5-5.8s7.5 2 7.5 5.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l1 13h9l1-13"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v3h16v-3"/>',
  upload: '<path d="M12 15V3m0 0 4 4m-4-4L8 7"/><path d="M4 17v3h16v-3"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/>',
  check: '<path d="M4 12.5 9.5 18 20 6"/>',
  flame: '<path d="M12 3s5 5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2.5 1.5 3.5 1.5 3.5S12 9 12 3Z"/>',
  leaf: '<path d="M4 20C4 11 9 4 20 4c0 11-7 16-16 16Z"/><path d="M4 20 14 10"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12a4 4 0 0 1 8 0M12 8v1"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2H4.5L6 16Z"/><path d="M10 20h4"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
};

export function icon(name, size = 22) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function ringSvg({ percent = 0, size = 132, stroke = 11, color = '#17c3a2', track = 'rgba(23,195,162,.16)', rounded = true } = {}) {
  const p = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (c * p) / 100;
  return `<svg class="ring-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
      stroke-linecap="${rounded ? 'round' : 'butt'}" stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}"
      transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

export function progressBar(percent, color = '#17c3a2') {
  const p = Math.max(0, Math.min(100, percent));
  return `<div class="progress" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%;background:${color}"></i></div>`;
}

export function sparkline(values, { color = '#5b8def', height = 56 } = {}) {
  if (!values || values.length < 2) return '<div class="spark-empty">记录两次以上即可看到趋势</div>';
  const w = 300;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 6;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * w,
    pad + (1 - (v - min) / span) * (height - pad * 2),
  ]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const area = `${d} L${w},${height} L0,${height} Z`;
  const gid = `g${Math.random().toString(36).slice(2, 7)}`;
  return `<svg class="spark" viewBox="0 0 ${w} ${height}" width="100%" height="${height}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".28"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="3.2" fill="${color}"/>
  </svg>`;
}

export function cardHead(title, right = '') {
  return `<div class="card-head"><h3>${title}</h3>${right}</div>`;
}

export function kvRow(label, value, sub = '') {
  return `<div class="kv-row"><span>${label}</span><b>${value}${sub ? `<em>${sub}</em>` : ''}</b></div>`;
}

export function segmented(items, active, action = 'seg') {
  return `<div class="seg" role="tablist">${items.map(([value, label]) => `<button type="button" role="tab" class="${value === active ? 'active' : ''}" data-action="${action}" data-value="${value}">${label}</button>`).join('')}</div>`;
}

export function weekdayShort(iso) {
  return WEEK_CN[weekdayOf(iso)];
}

export function emptyState(text, sub = '') {
  return `<div class="empty"><div class="empty-ico">${icon('leaf', 26)}</div><p>${esc(text)}</p>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
}

export function macroBars(macros, targets) {
  const rows = [
    { key: 'p', label: '蛋白质', color: '#5b8def', unit: 'g' },
    { key: 'f', label: '脂肪', color: '#f2a93b', unit: 'g' },
    { key: 'c', label: '碳水', color: '#17c3a2', unit: 'g' },
  ];
  return `<div class="macro-bars">${rows.map((r) => {
    const value = Math.round(macros[r.key] || 0);
    const target = targets?.[r.key] || 0;
    const pct = target ? Math.min(100, (value / target) * 100) : 0;
    return `<div class="macro-row">
      <div class="macro-label"><span>${r.label}</span><b>${value}${r.unit}<em>/${target}${r.unit}</em></b></div>
      ${progressBar(pct, r.color)}
    </div>`;
  }).join('')}</div>`;
}

export function barChart(days, { max = 0, color = '#17c3a2', target } = {}) {
  const peak = max || Math.max(1, ...days.map((x) => x.kcal || x.minutes || 0));
  return `<div class="bars">${days.map((day) => {
    const value = day.kcal ?? day.minutes ?? 0;
    const h = Math.max(3, Math.round((value / peak) * 100));
    const isToday = day.isToday;
    return `<div class="bar-col ${isToday ? 'today' : ''}">
      <div class="bar-track"><div class="bar-fill" style="height:${h}%;background:${isToday ? color : `${color}88`}"></div>${target ? `<div class="bar-target" style="bottom:${Math.min(100, (target / peak) * 100)}%"></div>` : ''}</div>
      <span>${day.label}</span>
    </div>`;
  }).join('')}</div>`;
}

export function fmtNumber(n) {
  return (Math.round(n * 10) / 10).toString();
}
