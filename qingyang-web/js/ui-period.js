// ui-period.js — 周期页：状态、日历、历史记录
'use strict';

import { addDays, diffDays, fmtDate, monthGrid, monthLabel, todayISO } from './core.js';
import { PHASE_META } from './period.js';
import { cardHead, emptyState, icon, progressBar } from './widgets.js';

function ranges(state, avgPeriod) {
  return (state.periods || []).map((p) => ({
    id: p.id,
    start: p.start,
    end: p.end || addDays(p.start, Math.max(1, avgPeriod) - 1),
    open: !p.end,
    flow: p.flow,
  }));
}

function dayClass(iso, state, d, inMonth) {
  const cls = [];
  const avg = d.pstat.avgPeriod || 5;
  const actual = ranges(state, avg).some((r) => iso >= r.start && iso <= r.end);
  if (actual) cls.push('period');
  else if ((d.pstat.cyclesAhead || []).some((c) => iso >= c.start && iso <= c.end)) cls.push('pred');
  if (d.pstat.fertileStart && iso >= d.pstat.fertileStart && iso <= d.pstat.fertileEnd) cls.push('fertile');
  if (iso === d.pstat.ovulation) cls.push('ovu');
  if (iso === d.today) cls.push('today');
  if (!inMonth) cls.push('outside');
  return cls.join(' ');
}

export function periodView(state, d, ui) {
  const today = d.today || todayISO();
  const now = new Date(`${today}T00:00:00`);
  const year = ui.calYear || now.getFullYear();
  const month = ui.calMonth ?? now.getMonth();
  const phase = PHASE_META[d.pstat.phase] || PHASE_META.unknown;
  const st = d.pstat;
  const openPeriod = [...(state.periods || [])].reverse().find((p) => !p.end);
  const confidence = { high: '高', medium: '中', low: '低', none: '—' }[st.confidence] || '—';
  const cells = monthGrid(year, month).map((c) => {
    const cls = dayClass(c.iso, state, d, c.inMonth);
    return `<button type="button" class="cal-cell ${cls}" data-action="open-day" data-value="${c.iso}" aria-label="${c.iso}">
      <span>${c.day}</span>${c.iso === st.ovulation ? '<i></i>' : ''}
    </button>`;
  }).join('');

  const history = [...(state.periods || [])].sort((a, b) => b.start.localeCompare(a.start)).slice(0, 12);

  return `<section class="card period-hero" style="--pc:${phase.color}">
    <div class="ph-top">
      <span class="ph-label"><i></i>${phase.label}</span>
      <span class="ph-confidence">可信度 ${confidence}</span>
    </div>
    <h2>${st.logged ? `周期第 ${st.cycleDay} 天` : '还没有经期记录'}</h2>
    <p>${st.logged ? phase.tip : '记录一次经期开始日期，即可预测排卵日、易孕期和下次月经。'}</p>
    ${st.overdue > 0 ? `<div class="ph-alert">按平均周期推算已推迟 ${st.overdue} 天，可能受压力、作息影响；如持续异常建议咨询医生。</div>` : ''}
    <div class="ph-grid">
      <div><span>下次月经</span><b>${st.nextStart ? fmtDate(st.nextStart) : '—'}</b><em>${st.nextStart ? `${Math.max(0, st.daysToNext)} 天后` : '待记录'}</em></div>
      <div><span>排卵日</span><b>${st.ovulation ? fmtDate(st.ovulation) : '—'}</b><em>${st.ovulation ? (st.daysToOvulation >= 0 ? `${st.daysToOvulation} 天后` : '已过') : '待预测'}</em></div>
      <div><span>易孕期</span><b>${st.fertileStart ? `${fmtDate(st.fertileStart, { short: true })} – ${fmtDate(st.fertileEnd, { short: true })}` : '—'}</b><em>排卵前 5 天至后 1 天</em></div>
      <div><span>平均周期</span><b>${st.stats.avgCycle ? `${st.stats.avgCycle} 天` : '默认 28 天'}</b><em>${st.stats.count >= 2 ? `范围 ${st.stats.minCycle}–${st.stats.maxCycle} 天` : '记录 2 次后更准'}</em></div>
    </div>
  </section>

  <section class="card calendar-card">
    ${cardHead('周期日历', `<span class="link">${st.logged ? `${st.stats.count} 次记录` : ''}</span>`)}
    <div class="cal-head">
      <button class="icon-btn" data-action="cal-prev" aria-label="上个月">${icon('chevron', 18)}</button>
      <b>${monthLabel(year, month)}</b>
      <button class="icon-btn cal-next" data-action="cal-next" aria-label="下个月">${icon('chevron', 18)}</button>
    </div>
    <div class="cal-week">${['一', '二', '三', '四', '五', '六', '日'].map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="cal-grid">${cells}</div>
    <div class="legend">
      <span><i class="lg period"></i>经期</span>
      <span><i class="lg pred"></i>预测经期</span>
      <span><i class="lg fertile"></i>易孕期</span>
      <span><i class="lg ovu"></i>排卵日</span>
    </div>
  </section>

  <div class="period-actions">
    <button class="btn btn-primary" data-action="period-start-today">${icon('plus', 18)} 今天开始经期</button>
    ${openPeriod ? `<button class="btn btn-soft" data-action="period-end-today" data-value="${openPeriod.id}">结束经期</button>` : `<button class="btn btn-ghost" data-action="open-period">补记经期</button>`}
  </div>

  <section class="card">
    ${cardHead('周期统计', `<span class="link" data-action="open-period">补记${icon('plus', 14)}</span>`)}
    <div class="stat-grid">
      <div class="stat-cell"><b>${st.stats.avgCycle || 28}</b><span>平均周期（天）</span></div>
      <div class="stat-cell"><b>${st.stats.avgPeriod}</b><span>平均经期（天）</span></div>
      <div class="stat-cell"><b>${st.stats.count}</b><span>已记录次数</span></div>
      <div class="stat-cell"><b>${st.stats.cycleSd}</b><span>周期波动（天）</span></div>
    </div>
    <p class="note">预测基于近 6 个周期的平均值与 14 天黄体期，仅供参考，不能作为避孕依据。</p>
  </section>

  <section class="card">
    ${cardHead('经期记录')}
    ${history.length ? `<ul class="list">${history.map((p) => {
    const len = p.end ? diffDays(p.start, p.end) + 1 : null;
    return `<li class="list-item">
        <div><b>${fmtDate(p.start)}${p.end ? ` – ${fmtDate(p.end)}` : ' 至今'}</b>
          <span>${len ? `持续 ${len} 天` : '进行中'} · 经量${['', '偏少', '正常', '偏多'][p.flow] || '正常'}${p.note ? ` · ${p.note}` : ''}</span></div>
        <button class="icon-btn danger" data-action="remove-period" data-value="${p.id}" aria-label="删除">${icon('trash', 17)}</button>
      </li>`;
  }).join('')}</ul>` : emptyState('还没有经期记录', '点上方「今天开始经期」即可记录')}
  </section>`;
}
