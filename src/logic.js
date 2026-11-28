import { BASES, TRAITS, ENVS } from './data';

const byId = (list, id) => list.find((x) => x.id === id);

// ---------- 提示詞 ----------
export function buildPrompt(baseId, traitIds, envId) {
  const base = byId(BASES, baseId).text;
  const traits = traitIds.map((id) => byId(TRAITS, id).text).join(', ');
  const env = byId(ENVS, envId).text;
  return (
    `A realistic, highly detailed nature documentary style wildlife photograph of a newly discovered mutant hybrid creature. ` +
    `The creature is fundamentally ${base}, featuring the following traits: ${traits}. ` +
    `It is surviving ${env}. ` +
    `8k resolution, photorealistic, cinematic lighting, ` +
    `Unreal Engine 5 render, octane render, depth of field, award-winning wildlife photography. ` +
    `Full-bleed image filling the entire frame, no text, no letters, no captions, no logo, no watermark, no border, no frame, no magazine cover.`
  );
}

// ---------- 生存機率 ----------
const ENV_RULES = {
  desert: {
    good: ['scales', 'shell', 'chloroplast', 'endotherm', 'nightvision', 'claws', 'colorchange', 'infrared'],
    bad:  ['fur', 'slime', 'gills', 'leucism', 'jet', 'suckers'],
  },
  deepsea: {
    good: ['gills', 'glow', 'streamlined', 'slime', 'transparent', 'tentacles', 'jet', 'electric', 'echo', 'suckers', 'nightvision'],
    bad:  ['wings', 'fur', 'feathers', 'hollow', 'chloroplast', 'glide', 'silk'],
  },
  rainforest: {
    good: ['chloroplast', 'pattern', 'feathers', 'slime', 'colorchange', 'prehensile', 'compound', 'glide', 'fungal'],
    bad:  ['leucism', 'fur', 'jet'],
  },
  tundra: {
    good: ['fur', 'endotherm', 'leucism', 'feathers', 'claws', 'tusks', 'hide'],
    bad:  ['slime', 'gills', 'chloroplast', 'transparent', 'jet'],
  },
  volcano: {
    good: ['shell', 'scales', 'exo', 'crystal', 'spikes', 'hide'],
    bad:  ['fur', 'slime', 'feathers', 'leucism', 'transparent', 'fungal'],
  },
  swamp: {
    good: ['gills', 'slime', 'pattern', 'venom', 'exo', 'webbed', 'fungal', 'compound', 'acid', 'infrared', 'silk'],
    bad:  ['leucism', 'fur'],
  },
};

// 演化基底與環境的相性
const BASE_RULES = {
  fish:       { deepsea: 15, swamp: 5,  desert: -15, tundra: -5,  volcano: -15 },
  cephalopod: { deepsea: 15, swamp: 5,  desert: -15, tundra: -5,  volcano: -15 },
  amphibian:  { swamp: 15,  rainforest: 10, desert: -15, tundra: -10 },
  bird:       { deepsea: -15 },
  pterosaur:  { deepsea: -15 },
};

export function calcSurvival(baseId, traitIds, envId) {
  let score = 50;
  const notes = [];
  const rule = ENV_RULES[envId];
  const env = byId(ENVS, envId).label;

  const b = BASE_RULES[baseId]?.[envId];
  if (b) {
    score += b;
    notes.push({ good: b > 0, text: `${byId(BASES, baseId).label}在${env} ${b > 0 ? '+' : ''}${b}` });
  }
  traitIds.forEach((id) => {
    const label = byId(TRAITS, id).label;
    if (rule.good.includes(id)) { score += 10; notes.push({ good: true,  text: `${label}適合${env} +10` }); }
    if (rule.bad.includes(id))  { score -= 10; notes.push({ good: false, text: `${label}不適合${env} −10` }); }
  });

  score = Math.max(5, Math.min(95, score));
  const level = score >= 70 ? '極可能存活' : score >= 40 ? '勉強存活' : '高度滅絕風險';
  return { score, level, notes };
}

// ---------- 生圖 ----------
export async function generateImage(prompt, key, model = 'flux') {
  const seed = Math.floor(Math.random() * 1e6);
  const url =
    `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}` +
    `?model=${model}&width=1024&height=1024&seed=${seed}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await fetch(url, {
      headers: key ? { Authorization: `Bearer ${key}` } : {},
      signal: ctrl.signal,
    });
    if (!r.ok) {
      throw new Error(
        r.status === 401 ? '金鑰無效或已不支援'
        : r.status === 402 ? '額度已用完'
        : r.status === 429 ? '請求太頻繁,請稍等幾秒'
        : `生成失敗(${r.status})`
      );
    }
    return URL.createObjectURL(await r.blob());
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('生成逾時');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}