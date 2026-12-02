// app.js — 入口：状态、路由、事件委托与业务动作
'use strict';

import { todayISO, toast, uid } from './core.js';
import { derive, renderApp } from './ui.js';
import { onboardingView } from './ui-mine.js';
import {
  aiSheet, confirmSheet, daySheet, exerciseSheet, foodResults, mealSheet,
  periodSheet, profileSheet, weightSheet,
} from './sheets.js';
import {
  STORE_KEY, addExercise, addMeal, addPeriod, addWeight, defaultState, endPeriod,
  exportData, importData, isOnboarded, loadState, removeExercise, removeMeal,
  removePeriod, removeWeight, saveState,
} from './storage.js';
import { burnKcal, findExercise } from './exercise.js';
import { getFood, itemFromFood } from './food.js';
import { aiReady, analyzeMealPhoto } from './vision.js';
import { clearPhotos, compressImage, deletePhoto, savePhoto } from './photo.js';
import { demoState } from './demo.js';

const ROUTES = new Set(['home', 'period', 'diet', 'exercise', 'mine']);
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo') === '1';

const appEl = document.getElementById('app');
const sheetEl = document.getElementById('sheet');
const importInput = document.getElementById('import-file');

let state = demo ? demoState() : loadState();
const ui = {
  route: readRoute(),
  today: todayISO(),
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  dietTab: 'log',
  planOffset: 0,
  demo,
};
let draft = null;

function readRoute() {
  const value = window.location.hash.replace(/^#\/?/, '');
  return ROUTES.has(value) ? value : 'home';
}

function setRoute(route) {
  ui.route = route;
  try {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/${route}`);
  } catch {
    window.location.hash = `#/${route}`;
  }
}

function commit({ scroll = true } = {}) {
  if (!demo) saveState(state);
  render({ keepScroll: scroll });
}

function render({ keepScroll = true, routeChanged = false } = {}) {
  const y = window.scrollY;
  appEl.innerHTML = isOnboarded(state) ? renderApp(state, ui) : onboardingView(state);
  if (routeChanged) window.scrollTo(0, 0);
  else window.scrollTo(0, y);
}

/* ---------------- 弹层 ---------------- */

function openSheet(html) {
  sheetEl.innerHTML = `<div class="sheet-backdrop" data-action="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  sheetEl.hidden = false;
  document.body.classList.add('sheet-open');
}

function closeSheet() {
  sheetEl.hidden = true;
  sheetEl.innerHTML = '';
  document.body.classList.remove('sheet-open');
  draft = null;
}

function isSheetOpen() {
  return !sheetEl.hidden;
}

/* ---------------- 记餐 ---------------- */

function guessMealType() {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

function newMealDraft(type) {
  draft = {
    type: type && type !== 'auto' ? type : guessMealType(),
    items: [],
    photoDataUrl: null,
    photoId: null,
    query: '',
    cat: '',
    note: '',
  };
}

function openMealSheet() {
  openSheet(mealSheet(draft, state, { aiReady: aiReady(state.settings.ai) }));
}

function refreshFoodResults() {
  const box = sheetEl.querySelector('#food-results');
  if (box) box.innerHTML = foodResults(draft);
  sheetEl.querySelectorAll('[data-cat]').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.cat === draft.cat);
  });
}

function adjustItem(index, delta) {
  const item = draft.items[index];
  if (!item) return;
  const grams = Math.max(10, item.grams + delta);
  if (item.foodId) {
    draft.items[index] = itemFromFood(item.foodId, grams);
  } else {
    const ratio = grams / (item.grams || 1);
    draft.items[index] = {
      ...item,
      grams,
      kcal: Math.round(item.kcal * ratio),
      p: Math.round((item.p || 0) * ratio * 10) / 10,
      f: Math.round((item.f || 0) * ratio * 10) / 10,
      c: Math.round((item.c || 0) * ratio * 10) / 10,
    };
  }
  openMealSheet();
}

function saveMeal() {
  if (!draft) return;
  if (!draft.items.length && !draft.photoDataUrl) {
    toast('至少添加一种食物，或拍一张照片');
    return;
  }
  const entry = {
    date: ui.today,
    type: draft.type,
    items: draft.items,
    note: draft.note,
    photoId: draft.photoId,
  };
  if (draft.photoDataUrl && !draft.photoId) {
    const photoId = uid('ph');
    entry.photoId = photoId;
    savePhoto(photoId, draft.photoDataUrl, { date: ui.today, mealType: draft.type }).catch(() => {});
  }
  addMeal(state, entry);
  closeSheet();
  commit();
  toast('这一餐已记录');
}

async function runVision() {
  if (!draft?.photoDataUrl) {
    toast('先拍一张照片');
    return;
  }
  toast('AI 识别中，大约 5–15 秒…', 20000);
  try {
    const items = await analyzeMealPhoto(draft.photoDataUrl, state.settings.ai);
    draft.items.push(...items);
    toast(`识别到 ${items.length} 种食物，可继续调整分量`);
  } catch (err) {
    toast(err.message || '识别失败');
  }
  openMealSheet();
}

/* ---------------- 运动 ---------------- */

function openExerciseSheet(prefill = {}) {
  draft = {
    exerciseId: prefill.exerciseId || 'walk',
    minutes: prefill.minutes || 30,
    intensity: prefill.intensity || 2,
    date: prefill.date || ui.today,
    note: prefill.note || '',
  };
  openSheet(exerciseSheet(draft, state.profile?.weight || state.weights.at(-1)?.kg || 60));
}

function updateExercisePreview() {
  if (!draft) return;
  const form = sheetEl.querySelector('form[data-form="exercise"]');
  if (!form) return;
  const minutes = Number(form.querySelector('[name="minutes"]')?.value) || 0;
  const intensity = Number(form.querySelector('[name="intensity"]')?.value) || 2;
  const weight = state.profile?.weight || 60;
  const kcal = burnKcal({ met: findExercise(draft.exerciseId).met, weight, minutes, intensity });
  const a = document.getElementById('exercise-kcal');
  const b = document.getElementById('exercise-kcal-foot');
  if (a) a.textContent = String(kcal);
  if (b) b.textContent = String(kcal);
}

function saveExercise(fd) {
  if (!draft) return;
  const ex = findExercise(draft.exerciseId);
  const minutes = Number(fd.get('minutes')) || 0;
  const intensity = Number(fd.get('intensity')) || 2;
  const date = String(fd.get('date') || ui.today);
  const weight = state.profile?.weight || 60;
  const kcal = burnKcal({ met: ex.met, weight, minutes, intensity });
  addExercise(state, {
    date, exerciseId: ex.id, name: ex.name, minutes, intensity, kcal,
    note: String(fd.get('note') || '').trim(),
  });
  closeSheet();
  commit();
  toast(`已记录，消耗约 ${kcal} kcal`);
}

/* ---------------- 经期 ---------------- */

function startPeriod(iso) {
  if (iso > ui.today) {
    toast('不能记录未来的经期');
    return;
  }
  if (state.periods.some((p) => p.start === iso)) {
    toast('这一天已经记录过经期开始');
    return;
  }
  if (state.periods.some((p) => !p.end)) {
    toast('还有一次经期未结束，请先结束它');
    return;
  }
  addPeriod(state, { start: iso });
  closeSheet();
  commit();
  toast('已记录，开始按你的周期做预测');
}

function endPeriodAt(id, iso) {
  const target = state.periods.find((p) => p.id === id);
  if (!target) return;
  try {
    endPeriod(state, id, iso);
    closeSheet();
    commit();
    toast('已更新经期结束日');
  } catch (err) {
    toast(err.message);
  }
}

function removePeriodConfirm(id) {
  openSheet(confirmSheet({
    title: '删除这条经期记录？',
    text: '删除后预测会重新计算，无法恢复。',
    confirmText: '删除',
    danger: true,
    action: 'confirm-remove-period',
    value: id,
  }));
}

/* ---------------- 资料与设置 ---------------- */

function saveProfile(fd) {
  const num = (key) => Number(String(fd.get(key) || '').replace(',', '.'));
  const profile = {
    name: String(fd.get('name') || '').trim().slice(0, 12),
    sex: fd.get('sex') === 'male' ? 'male' : 'female',
    age: num('age'),
    height: num('height'),
    weight: num('weight'),
    targetWeight: num('targetWeight'),
    activity: String(fd.get('activity') || 'light'),
    pace: num('pace') || 0.5,
    cycle: num('cycle') || 28,
    period: num('period') || 5,
    luteal: num('luteal') || 14,
  };
  if (!(profile.age >= 12 && profile.age <= 90)) return toast('年龄请填 12–90');
  if (!(profile.height >= 120 && profile.height <= 220)) return toast('身高请填 120–220 cm');
  if (!(profile.weight >= 30 && profile.weight <= 300)) return toast('体重请填 30–300 kg');
  if (!(profile.targetWeight >= 30 && profile.targetWeight <= 300)) return toast('目标体重请填 30–300 kg');
  state.profile = { ...(state.profile || {}), ...profile };
  state.settings.onboarded = true;
  addWeight(state, { date: ui.today, kg: profile.weight });
  closeSheet();
  commit({ scroll: false });
  toast(ui.demo ? '演示模式：不会保存' : '已保存');
}

function saveAiSettings(fd) {
  const enabled = fd.get('enabled') === 'on';
  const ai = {
    enabled,
    endpoint: String(fd.get('endpoint') || '').trim(),
    key: String(fd.get('key') || '').trim(),
    model: String(fd.get('model') || 'gpt-4o-mini').trim() || 'gpt-4o-mini',
  };
  if (enabled && (!ai.endpoint || !ai.key)) {
    toast('启用 AI 识别需要填写接口地址和 Key');
    return;
  }
  state.settings.ai = ai;
  closeSheet();
  commit();
  toast('设置已保存');
}

function exportFile() {
  const blob = new Blob([exportData(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `qingyang-${ui.today}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('已导出 JSON 备份');
}

async function importFile(file) {
  try {
    const text = await file.text();
    state = importData(text);
    commit({ scroll: false });
    ui.route = 'home';
    setRoute('home');
    render({ routeChanged: true });
    toast('数据已导入');
  } catch (err) {
    toast(err.message || '导入失败');
  }
}

function clearDataConfirm() {
  openSheet(confirmSheet({
    title: '清空所有数据？',
    text: '档案、经期、体重、饮食、运动记录和照片都会删除，且无法恢复。建议先导出备份。',
    confirmText: '全部清空',
    danger: true,
    action: 'confirm-clear',
  }));
}

async function clearAll() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
  try { await clearPhotos(); } catch { /* ignore */ }
  state = defaultState();
  ui.route = 'home';
  setRoute('home');
  closeSheet();
  render({ routeChanged: true });
  toast('已清空所有数据');
}

function adoptPlan(type) {
  const d = derive(state, ui.today, ui.planOffset);
  const meal = d.planMeals.find((m) => m.type === type);
  if (!meal) {
    toast('暂时没有可用的建议');
    return;
  }
  addMeal(state, { date: ui.today, type, items: meal.items.map((it) => ({ ...it })) });
  commit();
  toast(`已按建议记录${meal.label}`);
}

/* ---------------- 事件 ---------------- */

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const { action, value } = el.dataset;
  const index = Number(el.dataset.index);
  const delta = Number(el.dataset.delta);

  switch (action) {
    case 'go':
      setRoute(value);
      render({ routeChanged: true });
      break;
    case 'close-sheet':
      closeSheet();
      break;
    case 'open-weight':
      openSheet(weightSheet(state, ui.today));
      break;
    case 'open-meal':
      newMealDraft(value);
      openMealSheet();
      break;
    case 'meal-type':
      if (draft) { draft.type = value; openMealSheet(); }
      break;
    case 'meal-photo-clear':
      if (draft) { draft.photoDataUrl = null; draft.photoId = null; openMealSheet(); }
      break;
    case 'add-food': {
      const food = getFood(el.dataset.id);
      if (!food || !draft) return;
      draft.items.push(itemFromFood(food.id, food.portion));
      openMealSheet();
      break;
    }
    case 'adjust-item':
      if (draft) adjustItem(index, Number.isFinite(delta) ? delta : 10);
      break;
    case 'del-item':
      if (draft) { draft.items.splice(index, 1); openMealSheet(); }
      break;
    case 'food-cat':
      if (draft) {
        draft.cat = draft.cat === el.dataset.cat ? '' : el.dataset.cat;
        draft.query = '';
        openMealSheet();
      }
      break;
    case 'ai-recognize':
      runVision();
      break;
    case 'save-meal':
      saveMeal();
      break;
    case 'open-exercise':
      openExerciseSheet({ exerciseId: value || undefined, minutes: Number(el.dataset.minutes) || undefined });
      break;
    case 'pick-exercise':
      if (draft) { draft.exerciseId = el.dataset.id; openExerciseSheet(draft); }
      break;
    case 'open-period':
      openSheet(periodSheet(ui.today));
      break;
    case 'period-start-today':
      startPeriod(ui.today);
      break;
    case 'period-end-today':
      endPeriodAt(value, ui.today);
      break;
    case 'open-day':
      openSheet(daySheet(state, value, derive(state, ui.today).pstat));
      break;
    case 'day-start':
      startPeriod(value);
      break;
    case 'day-end':
      endPeriodAt(value, el.dataset.iso);
      break;
    case 'remove-period':
      removePeriodConfirm(value);
      break;
    case 'confirm-remove-period':
      removePeriod(state, value);
      closeSheet();
      commit();
      toast('已删除该条经期记录');
      break;
    case 'cal-prev': {
      let m = ui.calMonth - 1;
      let y = ui.calYear;
      if (m < 0) { m = 11; y -= 1; }
      ui.calMonth = m;
      ui.calYear = y;
      render();
      break;
    }
    case 'cal-next': {
      let m = ui.calMonth + 1;
      let y = ui.calYear;
      if (m > 11) { m = 0; y += 1; }
      ui.calMonth = m;
      ui.calYear = y;
      render();
      break;
    }
    case 'diet-tab':
      ui.dietTab = value;
      render();
      break;
    case 'reroll-plan':
      ui.planOffset += 1;
      render();
      break;
    case 'apply-plan':
      adoptPlan(value);
      break;
    case 'open-profile':
      openSheet(profileSheet(state.profile || {}));
      break;
    case 'open-ai':
      openSheet(aiSheet(state.settings));
      break;
    case 'export-data':
      exportFile();
      break;
    case 'import-data':
      importInput?.click();
      break;
    case 'clear-data':
      clearDataConfirm();
      break;
    case 'confirm-clear':
      clearAll();
      break;
    case 'remove-meal': {
      const meal = state.meals.find((m) => m.id === value);
      if (meal?.photoId) deletePhoto(meal.photoId).catch(() => {});
      removeMeal(state, value);
      commit();
      toast('已删除该条记录');
      break;
    }
    case 'remove-exercise':
      removeExercise(state, value);
      commit();
      toast('已删除该条记录');
      break;
    case 'remove-weight':
      removeWeight(state, value);
      commit();
      toast('已删除该条体重记录');
      break;
    default:
      break;
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  const fd = new FormData(form);
  switch (form.dataset.form) {
    case 'weight': {
      try {
        addWeight(state, {
          date: String(fd.get('date') || ui.today),
          kg: Number(fd.get('kg')),
          note: String(fd.get('note') || '').trim(),
        });
        closeSheet();
        commit();
        toast('体重已记录');
      } catch (err) {
        toast(err.message);
      }
      break;
    }
    case 'exercise':
      saveExercise(fd);
      break;
    case 'period': {
      try {
        addPeriod(state, {
          start: String(fd.get('start') || ''),
          end: String(fd.get('end') || '') || null,
          flow: Number(fd.get('flow')) || 2,
          note: String(fd.get('note') || '').trim(),
        });
        closeSheet();
        commit();
        toast('经期已记录');
      } catch (err) {
        toast(err.message);
      }
      break;
    }
    case 'profile':
      saveProfile(fd);
      break;
    case 'ai':
      saveAiSettings(fd);
      break;
    case 'meal':
      saveMeal();
      break;
    default:
      break;
  }
});

document.addEventListener('input', (event) => {
  const el = event.target;
  if (el.matches('[data-role="food-search"]') && draft) {
    draft.query = el.value;
    draft.cat = '';
    refreshFoodResults();
    return;
  }
  if (el.matches('[data-live="exercise"]')) {
    updateExercisePreview();
    return;
  }
  if (el.matches('form[data-form="meal"] [name="note"]') && draft) {
    draft.note = el.value;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isSheetOpen()) {
    closeSheet();
    return;
  }
  if (event.key === 'Enter' && event.target.matches('[data-role="food-search"]')) {
    event.preventDefault();
  }
});

document.addEventListener('change', async (event) => {
  const el = event.target;
  if (el.matches('[data-role="meal-photo"]')) {
    const file = el.files?.[0];
    if (!file) return;
    try {
      draft.photoDataUrl = await compressImage(file);
      draft.photoId = null;
      openMealSheet();
    } catch (err) {
      toast('图片处理失败，请换一张试试');
      console.warn(err);
    }
    return;
  }
  if (el.id === 'import-file') {
    const file = el.files?.[0];
    if (file) await importFile(file);
    el.value = '';
  }
});

window.addEventListener('hashchange', () => {
  const route = readRoute();
  if (route !== ui.route) {
    ui.route = route;
    render({ routeChanged: true });
  }
});

/* ---------------- 启动 ---------------- */

function tickDay() {
  const now = todayISO();
  if (now !== ui.today) {
    ui.today = now;
    render();
  }
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(window.location.protocol)) return;
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW 注册失败', err));
}

render();
tickDay();
setInterval(tickDay, 60000);
registerSW();

if (demo) {
  console.info('演示模式已开启：所有修改只存在内存中。');
}
