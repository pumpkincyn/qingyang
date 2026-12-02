// vision.js — 可选的 AI 拍照识别（OpenAI 兼容视觉接口）
'use strict';

export const VISION_PROMPT = [
  '你是专业营养师。请识别这张餐食照片中的所有食物，估算可食部分重量与热量。',
  '只返回一个 JSON 对象，不要任何解释或 Markdown 代码块，格式：',
  '{"items":[{"name":"食物名（中文）","grams":重量克数,"kcal":热量千卡,"protein":蛋白质克,"fat":脂肪克,"carb":碳水克}]}',
  '注意：中式菜肴按常见做法估算；看不清的食物不要编造；最多 10 项。',
].join('\n');

export function aiReady(ai) {
  return Boolean(ai && ai.enabled && (ai.endpoint || '').trim() && (ai.key || '').trim());
}

function extractJSON(text) {
  const cleaned = String(text || '').replace(/```(?:json)?/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('识别结果不是 JSON');
    return JSON.parse(match[0]);
  }
}

function normalizeItems(parsed) {
  const list = Array.isArray(parsed) ? parsed : parsed?.items;
  if (!Array.isArray(list)) throw new Error('识别结果缺少 items');
  return list.map((it) => {
    const name = String(it?.name || '').trim();
    const kcal = Number(it?.kcal);
    const grams = Number(it?.grams) || 100;
    if (!name || !Number.isFinite(kcal) || kcal <= 0) return null;
    return {
      name,
      grams: Math.round(grams),
      kcal: Math.round(kcal),
      p: Math.round((Number(it.protein) || 0) * 10) / 10,
      f: Math.round((Number(it.fat) || 0) * 10) / 10,
      c: Math.round((Number(it.carb) || 0) * 10) / 10,
    };
  }).filter(Boolean).slice(0, 10);
}

export async function analyzeMealPhoto(dataUrl, ai) {
  if (!aiReady(ai)) throw new Error('请先在「我的 → 拍照识别」中启用并填写接口');
  const base = ai.endpoint.trim().replace(/\/+$/, '');
  const url = /\/chat\/completions$/.test(base) ? base : `${base}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.key.trim()}` },
      body: JSON.stringify({
        model: (ai.model || 'gpt-4o-mini').trim(),
        temperature: 0.2,
        max_tokens: 800,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: VISION_PROMPT },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        }],
      }),
    });
    if (!res.ok) throw new Error(`识别服务返回 ${res.status}`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('识别服务没有返回内容');
    const items = normalizeItems(extractJSON(content));
    if (!items.length) throw new Error('没有识别出食物，请手动添加');
    return items;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('识别超时，请稍后再试');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
