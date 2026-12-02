// food.js — 食物营养库、三餐模板与食谱生成（纯函数）
'use strict';

import { hashSeed, round } from './core.js';

/** 每 100g（液体每 100ml）营养参考值；portion 为常用一份的克数 */
export const FOODS = [
  // 主食
  { id: 'rice', name: '米饭', cat: '主食', kcal: 116, p: 2.6, f: 0.3, c: 25.9, portion: 150 },
  { id: 'brown-rice', name: '糙米饭', cat: '主食', kcal: 111, p: 2.7, f: 0.8, c: 23, portion: 150 },
  { id: 'congee', name: '白粥', cat: '主食', kcal: 46, p: 1.1, f: 0.2, c: 9.9, portion: 300 },
  { id: 'millet-congee', name: '小米粥', cat: '主食', kcal: 46, p: 1.4, f: 0.7, c: 8.4, portion: 300 },
  { id: 'mantou', name: '馒头', cat: '主食', kcal: 223, p: 7, f: 1.1, c: 47, portion: 100 },
  { id: 'whole-bread', name: '全麦面包', cat: '主食', kcal: 246, p: 9.4, f: 4.2, c: 45, portion: 60 },
  { id: 'bread', name: '白面包', cat: '主食', kcal: 283, p: 8.3, f: 4.2, c: 58, portion: 60 },
  { id: 'oats', name: '燕麦片', cat: '主食', kcal: 377, p: 15, f: 6.7, c: 66, portion: 40 },
  { id: 'sweet-potato', name: '红薯', cat: '主食', kcal: 86, p: 1.6, f: 0.1, c: 20, portion: 150 },
  { id: 'corn', name: '玉米', cat: '主食', kcal: 112, p: 4, f: 1.2, c: 22, portion: 150 },
  { id: 'potato', name: '土豆', cat: '主食', kcal: 77, p: 2, f: 0.2, c: 17, portion: 150 },
  { id: 'pasta', name: '意面（熟）', cat: '主食', kcal: 158, p: 5.8, f: 0.9, c: 30, portion: 200 },
  { id: 'noodles', name: '面条（熟）', cat: '主食', kcal: 110, p: 3.9, f: 0.4, c: 23, portion: 200 },
  { id: 'baozi', name: '包子（猪肉）', cat: '主食', kcal: 227, p: 8.3, f: 6, c: 34, portion: 100 },
  { id: 'dumpling', name: '饺子（猪肉白菜）', cat: '主食', kcal: 240, p: 9, f: 9, c: 30, portion: 200 },
  { id: 'fried-rice', name: '蛋炒饭', cat: '主食', kcal: 180, p: 6, f: 6, c: 25, portion: 300 },
  { id: 'beef-noodle', name: '牛肉面', cat: '主食', kcal: 120, p: 6, f: 3, c: 18, portion: 400 },
  // 蛋白质
  { id: 'egg', name: '鸡蛋', cat: '蛋白质', kcal: 144, p: 13.3, f: 8.8, c: 2.8, portion: 50 },
  { id: 'egg-white', name: '鸡蛋白', cat: '蛋白质', kcal: 60, p: 11.6, f: 0.1, c: 3.1, portion: 30 },
  { id: 'chicken-breast', name: '鸡胸肉', cat: '蛋白质', kcal: 133, p: 19.4, f: 5, c: 2.5, portion: 100 },
  { id: 'chicken-thigh', name: '鸡腿肉', cat: '蛋白质', kcal: 181, p: 16, f: 13, c: 0, portion: 100 },
  { id: 'beef-lean', name: '瘦牛肉', cat: '蛋白质', kcal: 106, p: 20, f: 2.3, c: 1.2, portion: 100 },
  { id: 'pork-loin', name: '猪里脊', cat: '蛋白质', kcal: 155, p: 20, f: 7.9, c: 0.7, portion: 100 },
  { id: 'salmon', name: '三文鱼', cat: '蛋白质', kcal: 139, p: 17.2, f: 7.8, c: 0, portion: 100 },
  { id: 'shrimp', name: '虾', cat: '蛋白质', kcal: 93, p: 18.6, f: 0.8, c: 2.8, portion: 100 },
  { id: 'tofu', name: '嫩豆腐', cat: '蛋白质', kcal: 84, p: 6.6, f: 3.6, c: 3.4, portion: 150 },
  { id: 'tofu-firm', name: '北豆腐', cat: '蛋白质', kcal: 116, p: 12.2, f: 4.8, c: 2, portion: 150 },
  { id: 'soy-milk', name: '无糖豆浆', cat: '蛋白质', kcal: 31, p: 3, f: 1.6, c: 1.2, portion: 300 },
  { id: 'tuna', name: '金枪鱼罐头', cat: '蛋白质', kcal: 189, p: 29, f: 8, c: 0, portion: 80 },
  { id: 'edamame', name: '毛豆', cat: '蛋白质', kcal: 131, p: 13, f: 5, c: 10, portion: 100 },
  // 奶与蛋
  { id: 'milk', name: '全脂牛奶', cat: '奶与蛋', kcal: 65, p: 3.3, f: 3.6, c: 4.9, portion: 250 },
  { id: 'milk-low', name: '低脂牛奶', cat: '奶与蛋', kcal: 46, p: 3.4, f: 1.5, c: 4.8, portion: 250 },
  { id: 'yogurt', name: '无糖酸奶', cat: '奶与蛋', kcal: 62, p: 3.5, f: 3.2, c: 4.7, portion: 150 },
  { id: 'greek-yogurt', name: '希腊酸奶', cat: '奶与蛋', kcal: 97, p: 9, f: 5, c: 4, portion: 150 },
  { id: 'cheese', name: '奶酪', cat: '奶与蛋', kcal: 328, p: 25, f: 24, c: 4, portion: 20 },
  // 蔬菜
  { id: 'broccoli', name: '西兰花', cat: '蔬菜', kcal: 34, p: 4.1, f: 0.6, c: 4.3, portion: 150 },
  { id: 'spinach', name: '菠菜', cat: '蔬菜', kcal: 28, p: 2.6, f: 0.3, c: 4.5, portion: 150 },
  { id: 'lettuce', name: '生菜', cat: '蔬菜', kcal: 15, p: 1.3, f: 0.3, c: 2, portion: 100 },
  { id: 'tomato', name: '番茄', cat: '蔬菜', kcal: 20, p: 0.9, f: 0.2, c: 4, portion: 150 },
  { id: 'cucumber', name: '黄瓜', cat: '蔬菜', kcal: 16, p: 0.8, f: 0.2, c: 2.9, portion: 150 },
  { id: 'carrot', name: '胡萝卜', cat: '蔬菜', kcal: 39, p: 1, f: 0.2, c: 8.8, portion: 100 },
  { id: 'pepper', name: '青椒', cat: '蔬菜', kcal: 22, p: 1, f: 0.2, c: 5.4, portion: 100 },
  { id: 'mushroom', name: '蘑菇', cat: '蔬菜', kcal: 20, p: 2.7, f: 0.1, c: 4.1, portion: 100 },
  { id: 'asparagus', name: '芦笋', cat: '蔬菜', kcal: 22, p: 2.2, f: 0.1, c: 4.9, portion: 100 },
  { id: 'cabbage', name: '白菜', cat: '蔬菜', kcal: 17, p: 1.5, f: 0.1, c: 3.2, portion: 150 },
  { id: 'onion', name: '洋葱', cat: '蔬菜', kcal: 40, p: 1.1, f: 0.2, c: 9, portion: 100 },
  { id: 'pumpkin', name: '南瓜', cat: '蔬菜', kcal: 26, p: 0.7, f: 0.1, c: 6.5, portion: 150 },
  { id: 'bokchoy', name: '小白菜', cat: '蔬菜', kcal: 15, p: 1.5, f: 0.3, c: 2.7, portion: 150 },
  // 水果
  { id: 'apple', name: '苹果', cat: '水果', kcal: 53, p: 0.2, f: 0.2, c: 13.5, portion: 150 },
  { id: 'banana', name: '香蕉', cat: '水果', kcal: 93, p: 1.4, f: 0.2, c: 22, portion: 100 },
  { id: 'blueberry', name: '蓝莓', cat: '水果', kcal: 57, p: 0.7, f: 0.3, c: 14.5, portion: 100 },
  { id: 'orange', name: '橙子', cat: '水果', kcal: 47, p: 0.8, f: 0.2, c: 11, portion: 150 },
  { id: 'strawberry', name: '草莓', cat: '水果', kcal: 32, p: 1, f: 0.2, c: 7, portion: 150 },
  { id: 'kiwi', name: '猕猴桃', cat: '水果', kcal: 61, p: 0.8, f: 0.6, c: 14.5, portion: 100 },
  { id: 'watermelon', name: '西瓜', cat: '水果', kcal: 31, p: 0.6, f: 0.1, c: 7.5, portion: 200 },
  { id: 'grape', name: '葡萄', cat: '水果', kcal: 45, p: 0.5, f: 0.2, c: 10, portion: 100 },
  { id: 'pear', name: '梨', cat: '水果', kcal: 51, p: 0.4, f: 0.2, c: 13.3, portion: 150 },
  // 家常菜
  { id: 'tomato-egg', name: '番茄炒蛋', cat: '家常菜', kcal: 105, p: 6.5, f: 7, c: 4.5, portion: 200 },
  { id: 'stir-broccoli', name: '清炒西兰花', cat: '家常菜', kcal: 60, p: 3.5, f: 4, c: 4, portion: 150 },
  { id: 'kungpao', name: '宫保鸡丁', cat: '家常菜', kcal: 190, p: 13, f: 12, c: 8, portion: 150 },
  { id: 'yuxiang', name: '鱼香肉丝', cat: '家常菜', kcal: 190, p: 10, f: 13, c: 9, portion: 150 },
  { id: 'mapo-tofu', name: '麻婆豆腐', cat: '家常菜', kcal: 150, p: 9, f: 11, c: 4, portion: 200 },
  { id: 'steamed-fish', name: '清蒸鱼', cat: '家常菜', kcal: 110, p: 18, f: 4, c: 1, portion: 150 },
  { id: 'braised-pork', name: '红烧肉', cat: '家常菜', kcal: 350, p: 10, f: 32, c: 5, portion: 100 },
  { id: 'white-chicken', name: '白切鸡', cat: '家常菜', kcal: 180, p: 20, f: 10, c: 1, portion: 100 },
  { id: 'stir-greens', name: '炒青菜', cat: '家常菜', kcal: 65, p: 2.5, f: 5, c: 4, portion: 150 },
  { id: 'potato-shreds', name: '酸辣土豆丝', cat: '家常菜', kcal: 120, p: 2, f: 7, c: 13, portion: 150 },
  { id: 'egg-custard', name: '鸡蛋羹', cat: '家常菜', kcal: 70, p: 6, f: 4, c: 2, portion: 150 },
  { id: 'seaweed-soup', name: '紫菜蛋花汤', cat: '家常菜', kcal: 25, p: 1.5, f: 1, c: 2, portion: 300 },
  { id: 'wintermelon-soup', name: '冬瓜排骨汤', cat: '家常菜', kcal: 45, p: 3, f: 3, c: 1, portion: 300 },
  // 零食饮品
  { id: 'latte', name: '拿铁', cat: '零食饮品', kcal: 37, p: 1.7, f: 1.7, c: 3.4, portion: 350 },
  { id: 'americano', name: '美式咖啡', cat: '零食饮品', kcal: 2, p: 0.1, f: 0, c: 0, portion: 350 },
  { id: 'milk-tea', name: '奶茶（全糖）', cat: '零食饮品', kcal: 80, p: 1, f: 3, c: 12, portion: 500 },
  { id: 'cola', name: '可乐', cat: '零食饮品', kcal: 43, p: 0, f: 0, c: 10.8, portion: 330 },
  { id: 'nuts', name: '混合坚果', cat: '零食饮品', kcal: 600, p: 20, f: 50, c: 20, portion: 20 },
  { id: 'dark-choco', name: '黑巧克力', cat: '零食饮品', kcal: 550, p: 8, f: 40, c: 35, portion: 15 },
  { id: 'chips', name: '薯片', cat: '零食饮品', kcal: 540, p: 6, f: 34, c: 53, portion: 30 },
  { id: 'cake', name: '蛋糕', cat: '零食饮品', kcal: 350, p: 5, f: 15, c: 50, portion: 80 },
  { id: 'icecream', name: '冰淇淋', cat: '零食饮品', kcal: 210, p: 3.5, f: 11, c: 25, portion: 100 },
  { id: 'protein-powder', name: '蛋白粉', cat: '零食饮品', kcal: 380, p: 75, f: 5, c: 8, portion: 30 },
  // 快餐
  { id: 'burger', name: '汉堡（牛肉）', cat: '快餐', kcal: 250, p: 13, f: 11, c: 25, portion: 200 },
  { id: 'fried-chicken', name: '炸鸡', cat: '快餐', kcal: 280, p: 20, f: 18, c: 8, portion: 150 },
  { id: 'pizza', name: '披萨', cat: '快餐', kcal: 266, p: 11, f: 10, c: 33, portion: 200 },
  { id: 'sushi', name: '寿司（三文鱼）', cat: '快餐', kcal: 150, p: 6, f: 3, c: 25, portion: 200 },
  { id: 'malatang', name: '麻辣烫（素）', cat: '快餐', kcal: 90, p: 4, f: 5, c: 7, portion: 400 },
  { id: 'sandwich', name: '三明治', cat: '快餐', kcal: 230, p: 9, f: 9, c: 28, portion: 150 },
];

export const CATS = ['主食', '蛋白质', '奶与蛋', '蔬菜', '水果', '家常菜', '零食饮品', '快餐'];
export const FOOD_MAP = new Map(FOODS.map((f) => [f.id, f]));

export const MEAL_META = {
  breakfast: { label: '早餐', icon: '🌅', split: 0.3 },
  lunch: { label: '午餐', icon: '☀️', split: 0.4 },
  dinner: { label: '晚餐', icon: '🌙', split: 0.3 },
  snack: { label: '加餐', icon: '🍎', split: 0 },
};

/** 三餐模板：items 为 [foodId, 克数] */
export const MEAL_TEMPLATES = {
  breakfast: [
    { name: '燕麦蓝莓奶碗', items: [['oats', 50], ['milk-low', 250], ['blueberry', 50], ['egg', 50]] },
    { name: '全麦鸡蛋三明治', items: [['whole-bread', 70], ['egg', 50], ['tomato', 80], ['lettuce', 50], ['milk-low', 200]] },
    { name: '小米粥配鸡蛋青菜', items: [['millet-congee', 300], ['egg', 50], ['spinach', 100], ['whole-bread', 40]] },
    { name: '红薯希腊酸奶碗', items: [['sweet-potato', 200], ['greek-yogurt', 150], ['nuts', 15], ['egg', 50]] },
    { name: '包子豆浆套餐', items: [['baozi', 100], ['soy-milk', 300], ['egg', 50], ['cucumber', 100]] },
    { name: '全麦鸡肉卷', items: [['whole-bread', 60], ['chicken-breast', 80], ['lettuce', 50], ['tomato', 80], ['milk-low', 200]] },
    { name: '香蕉燕麦粥', items: [['oats', 45], ['milk-low', 250], ['banana', 100], ['nuts', 10]] },
  ],
  lunch: [
    { name: '米饭 + 番茄炒蛋 + 西兰花', items: [['rice', 200], ['tomato-egg', 200], ['stir-broccoli', 150]] },
    { name: '糙米饭 + 宫保鸡丁 + 紫菜汤', items: [['brown-rice', 200], ['kungpao', 150], ['seaweed-soup', 300]] },
    { name: '牛肉面 + 焯青菜', items: [['beef-noodle', 400], ['bokchoy', 150]] },
    { name: '鸡胸沙拉配红薯', items: [['chicken-breast', 120], ['lettuce', 100], ['tomato', 100], ['cucumber', 100], ['nuts', 10], ['sweet-potato', 200]] },
    { name: '饺子 + 凉拌黄瓜', items: [['dumpling', 250], ['cucumber', 150]] },
    { name: '三文鱼糙米碗', items: [['salmon', 100], ['brown-rice', 200], ['broccoli', 150], ['tomato', 100], ['yogurt', 150]] },
    { name: '鸡胸意面', items: [['pasta', 200], ['chicken-breast', 100], ['tomato', 150], ['onion', 50], ['cheese', 15]] },
  ],
  dinner: [
    { name: '清蒸鱼 + 米饭 + 炒青菜', items: [['steamed-fish', 150], ['rice', 150], ['stir-greens', 200]] },
    { name: '鸡胸 + 红薯 + 西兰花', items: [['chicken-breast', 120], ['sweet-potato', 200], ['broccoli', 200], ['yogurt', 150]] },
    { name: '虾仁豆腐 + 米饭', items: [['shrimp', 100], ['tofu', 200], ['bokchoy', 150], ['rice', 100], ['orange', 150]] },
    { name: '鸡蛋羹 + 全麦面包 + 鸡胸', items: [['egg-custard', 200], ['whole-bread', 60], ['chicken-breast', 80], ['cucumber', 150]] },
    { name: '牛肉意面', items: [['pasta', 200], ['beef-lean', 80], ['tomato', 150], ['onion', 50], ['yogurt', 150]] },
    { name: '寿司 + 三文鱼 + 毛豆', items: [['sushi', 200], ['salmon', 60], ['cucumber', 100], ['edamame', 100]] },
    { name: '冬瓜排骨汤 + 米饭 + 青菜', items: [['wintermelon-soup', 300], ['rice', 150], ['stir-greens', 150]] },
  ],
};

export function getFood(id) {
  return FOOD_MAP.get(id) || null;
}

export function searchFoods(query = '', limit = 40) {
  const q = query.trim().toLowerCase();
  if (!q) return FOODS.slice(0, limit);
  const scored = FOODS.map((f) => {
    const name = f.name.toLowerCase();
    let score = 0;
    if (name === q) score = 100;
    else if (name.startsWith(q)) score = 80;
    else if (name.includes(q)) score = 60;
    else if (f.cat.includes(q)) score = 30;
    else if (f.id.includes(q)) score = 20;
    return { f, score };
  }).filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score || a.f.name.localeCompare(b.f.name));
  return scored.slice(0, limit).map((x) => x.f);
}

export function itemFromFood(foodId, grams) {
  const food = getFood(foodId);
  if (!food) return null;
  const g = Number(grams) || 0;
  const k = g / 100;
  return {
    foodId: food.id,
    name: food.name,
    grams: Math.round(g),
    kcal: Math.round(food.kcal * k),
    p: round(food.p * k, 1),
    f: round(food.f * k, 1),
    c: round(food.c * k, 1),
  };
}

export function mealTotals(items = []) {
  return items.reduce((acc, it) => {
    acc.kcal += Number(it.kcal) || 0;
    acc.p += Number(it.p) || 0;
    acc.f += Number(it.f) || 0;
    acc.c += Number(it.c) || 0;
    return acc;
  }, { kcal: 0, p: 0, f: 0, c: 0 });
}

export function mealKcal(meal) {
  return (meal.items || []).reduce((sum, it) => sum + (Number(it.kcal) || 0), 0);
}

export function scaleTemplate(template, targetKcal) {
  const base = template.items.reduce((sum, [id, g]) => {
    const food = getFood(id);
    return sum + (food ? (food.kcal * g) / 100 : 0);
  }, 0);
  const factor = base > 0 ? targetKcal / base : 1;
  const items = template.items.map(([id, g]) => {
    const grams = Math.max(10, Math.round((g * factor) / 5) * 5);
    return itemFromFood(id, grams);
  }).filter(Boolean);
  const totals = mealTotals(items);
  return { name: template.name, items, ...totals, target: targetKcal };
}

export function buildMealPlan(intakeKcal, seedStr = '') {
  const breakfast = Math.round((intakeKcal * 0.3) / 10) * 10;
  const lunch = Math.round((intakeKcal * 0.4) / 10) * 10;
  const dinner = intakeKcal - breakfast - lunch;
  return ['breakfast', 'lunch', 'dinner'].map((type) => {
    const list = MEAL_TEMPLATES[type];
    const tpl = list[hashSeed(`${seedStr}-${type}`) % list.length];
    const target = type === 'breakfast' ? breakfast : type === 'lunch' ? lunch : dinner;
    return { type, ...MEAL_META[type], ...scaleTemplate(tpl, target) };
  });
}

/** 从照片记录得到的一餐营养汇总 */
export function summarizeMeals(meals = []) {
  return meals.reduce((acc, meal) => {
    acc.kcal += Number(meal.kcal) || 0;
    const t = mealTotals(meal.items);
    acc.p += t.p;
    acc.f += t.f;
    acc.c += t.c;
    return acc;
  }, { kcal: 0, p: 0, f: 0, c: 0 });
}
