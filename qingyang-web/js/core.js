// core.js — 纯工具函数：日期、数字、存储、提示。无业务状态。
'use strict';

const DAY_MS = 86400000;
export const WEEK_CN = ['日', '一', '二', '三', '四', '五', '六'];

export function pad2(n) {
  return String(n).padStart(2, '0');
}

// 以 UTC 零点解释 YYYY-MM-DD，避免夏令时/时区导致的跨天误差
export function utcOf(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function isoOf(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayISO(date = new Date()) {
  return isoOf(date);
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, n) {
  return new Date(utcOf(iso) + n * DAY_MS).toISOString().slice(0, 10);
}

export function diffDays(from, to) {
  return Math.round((utcOf(to) - utcOf(from)) / DAY_MS);
}

export function weekdayOf(iso) {
  return new Date(utcOf(iso)).getUTCDay();
}

export function fmtDate(iso, { withWeek = false, short = false } = {}) {
  const d = parseISO(iso);
  if (short) return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const base = `${d.getMonth() + 1}月${d.getDate()}日`;
  return withWeek ? `${base} 周${WEEK_CN[weekdayOf(iso)]}` : base;
}

export function weekdayLabel(iso) {
  return `周${WEEK_CN[weekdayOf(iso)]}`;
}

export function monthLabel(year, month) {
  return `${year}年${month + 1}月`;
}

// 周一开头的 6×7 日历格子
export function monthGrid(year, month) {
  const firstISO = `${year}-${pad2(month + 1)}-01`;
  const offset = (weekdayOf(firstISO) + 6) % 7;
  const start = addDays(firstISO, -offset);
  return Array.from({ length: 42 }, (_, i) => {
    const iso = addDays(start, i);
    const d = parseISO(iso);
    return { iso, day: d.getDate(), inMonth: d.getMonth() === month };
  });
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function round(n, digits = 0) {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

export function mean(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

export function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function stddev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((sum, x) => sum + (x - m) ** 2, 0) / (arr.length - 1));
}

export function uid(prefix = '') {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

export function fmtKcal(n) {
  return Math.round(n || 0).toLocaleString('zh-CN');
}

export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function storageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.warn('storageGet failed', key, err);
    return fallback;
  }
}

export function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('storageSet failed', key, err);
    return false;
  }
}

export function storageSizeKb(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? Math.round((raw.length * 2) / 1024) : 0;
  } catch {
    return 0;
  }
}

let toastTimer = null;
export function toast(message, ms = 1800) {
  const node = document.getElementById('toast');
  if (!node) return;
  node.textContent = message;
  node.hidden = false;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.classList.remove('show');
    setTimeout(() => { node.hidden = true; }, 220);
  }, ms);
}

export function vibrate(ms = 10) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

export function isNarrow() {
  return window.matchMedia('(max-width: 420px)').matches;
}
