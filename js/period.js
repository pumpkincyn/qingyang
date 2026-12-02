// period.js — 月经周期统计与预测（纯函数，可单元测试）
'use strict';

import { addDays, diffDays, mean, median, round, stddev, todayISO } from './core.js';

export const DEFAULTS = { cycle: 28, period: 5, luteal: 14 };

export function sortPeriods(periods = []) {
  return [...periods]
    .filter((p) => p && p.start)
    .sort((a, b) => a.start.localeCompare(b.start));
}

function startList(periods) {
  return sortPeriods(periods).map((p) => p.start);
}

/** 单次经期长度（天）；未结束的返回 null */
export function periodLength(period) {
  if (!period || !period.start || !period.end) return null;
  const n = diffDays(period.start, period.end) + 1;
  return n >= 1 ? n : null;
}

export function cycleStats(periods = []) {
  const ps = sortPeriods(periods);
  const starts = ps.map((p) => p.start);
  const cycles = [];
  for (let i = 1; i < starts.length; i += 1) {
    const d = diffDays(starts[i - 1], starts[i]);
    if (d >= 15 && d <= 90) cycles.push(d);
  }
  const recent = cycles.slice(-6);
  const lengths = ps.map(periodLength).filter(Boolean);

  return {
    count: ps.length,
    cycles,
    recentCycles: recent,
    avgCycle: recent.length ? Math.round(mean(recent)) : null,
    medianCycle: recent.length ? Math.round(median(recent)) : null,
    minCycle: cycles.length ? Math.min(...cycles) : null,
    maxCycle: cycles.length ? Math.max(...cycles) : null,
    cycleSd: recent.length > 1 ? round(stddev(recent), 1) : 0,
    avgPeriod: lengths.length ? Math.round(mean(lengths)) : DEFAULTS.period,
    lastStart: starts.length ? starts[starts.length - 1] : null,
    lastPeriod: ps.length ? ps[ps.length - 1] : null,
  };
}

/** 预测：下次月经、排卵日、易孕窗口、未来若干周期 */
export function predict(periods = [], today = todayISO(), opts = {}) {
  const stats = cycleStats(periods);
  const cycle = stats.avgCycle || opts.cycle || DEFAULTS.cycle;
  const luteal = opts.luteal || DEFAULTS.luteal;
  const lastStart = stats.lastStart;

  if (!lastStart) {
    return {
      stats, hasData: false, cycle, luteal, nextStart: null, ovulation: null,
      fertileStart: null, fertileEnd: null, daysToNext: null, overdue: 0,
      cyclesAhead: [], confidence: 'none',
    };
  }

  let nextStart = addDays(lastStart, cycle);
  let overdue = 0;
  if (today > nextStart) {
    const missed = Math.ceil(diffDays(nextStart, today) / cycle);
    overdue = diffDays(nextStart, today);
    nextStart = addDays(nextStart, missed * cycle);
  }
  const ovulation = addDays(nextStart, -luteal);
  const fertileStart = addDays(ovulation, -5);
  const fertileEnd = addDays(ovulation, 1);

  const cyclesAhead = Array.from({ length: 6 }, (_, i) => {
    const start = addDays(nextStart, i * cycle);
    return { start, end: addDays(start, stats.avgPeriod - 1), ovulation: addDays(start, -luteal) };
  });

  let confidence = 'low';
  if (stats.count >= 3 && stats.cycleSd <= 2) confidence = 'high';
  else if (stats.count >= 2) confidence = 'medium';

  return {
    stats, hasData: true, cycle, luteal, nextStart, ovulation, fertileStart,
    fertileEnd, daysToNext: diffDays(today, nextStart), overdue, cyclesAhead, confidence,
  };
}

export function isInPeriod(periods, iso, fallbackLength = DEFAULTS.period) {
  return sortPeriods(periods).some((p) => {
    if (!p.start) return false;
    if (iso < p.start) return false;
    const end = p.end || addDays(p.start, (fallbackLength || DEFAULTS.period) - 1);
    return iso <= end;
  });
}

/** 某一天的阶段：menstrual / follicular / ovulatory / luteal / unknown */
export function phaseOn(periods, iso, today = todayISO(), opts = {}) {
  const stats = cycleStats(periods);
  const pred = predict(periods, today, opts);
  const inPeriod = isInPeriod(periods, iso, stats.avgPeriod);

  if (inPeriod) {
    const p = sortPeriods(periods).find((item) => {
      const end = item.end || addDays(item.start, stats.avgPeriod - 1);
      return iso >= item.start && iso <= end;
    });
    return { phase: 'menstrual', periodStart: p?.start || null };
  }
  if (!pred.hasData) return { phase: 'unknown' };

  const ovulation = pred.ovulation;
  if (iso >= pred.fertileStart && iso <= pred.fertileEnd) {
    return { phase: iso === ovulation ? 'ovulatory' : 'fertile', ovulation };
  }
  // 按当前周期位置判断卵泡期/黄体期
  const lastStart = stats.lastStart;
  const cycleDay = diffDays(lastStart, iso) + 1;
  const ovuDay = pred.cycle - pred.luteal;
  return { phase: cycleDay <= ovuDay ? 'follicular' : 'luteal', ovulation };
}

export const PHASE_META = {
  menstrual: { label: '月经期', color: '#f4728f', tip: '注意保暖，补充铁和蛋白质，运动以舒缓为主。' },
  follicular: { label: '卵泡期', color: '#7c9ef8', tip: '精力回升，适合力量训练和稍高强度有氧。' },
  ovulatory: { label: '排卵期', color: '#f0a13a', tip: '受孕概率最高；训练状态通常较好，注意补水。' },
  fertile: { label: '易孕期', color: '#f0b34a', tip: '易孕窗口，注意避孕或备孕安排。' },
  luteal: { label: '黄体期', color: '#9c8cf5', tip: '食欲可能上升，优先高蛋白高纤维，控制精制糖。' },
  unknown: { label: '待记录', color: '#9aa7b6', tip: '记录一次经期，即可开始预测。' },
};

/** 首页/周期页用的整体状态 */
export function status(periods = [], today = todayISO(), opts = {}) {
  const stats = cycleStats(periods);
  const pred = predict(periods, today, opts);
  const inPeriod = isInPeriod(periods, today, stats.avgPeriod);
  const phase = phaseOn(periods, today, today, opts).phase;

  let periodDay = null;
  let periodStart = null;
  if (inPeriod) {
    const p = sortPeriods(periods).filter((item) => {
      const end = item.end || addDays(item.start, stats.avgPeriod - 1);
      return today >= item.start && today <= end;
    }).pop();
    if (p) {
      periodStart = p.start;
      periodDay = diffDays(p.start, today) + 1;
    }
  }

  return {
    ...pred,
    stats,
    phase,
    phaseLabel: PHASE_META[phase]?.label || '待记录',
    logged: stats.count > 0,
    cycleDay: stats.lastStart ? diffDays(stats.lastStart, today) + 1 : null,
    inPeriod,
    periodDay,
    periodStart,
    daysToOvulation: pred.ovulation ? diffDays(today, pred.ovulation) : null,
    avgPeriod: stats.avgPeriod,
  };
}
