import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');

await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, 'server'), { recursive: true });
await mkdir(resolve(dist, 'client', 'assets'), { recursive: true });
await mkdir(resolve(dist, 'client', 'demo'), { recursive: true });

await Promise.all([
  cp(resolve(root, 'index.html'), resolve(dist, 'client', 'index.html')),
  cp(resolve(root, 'styles.css'), resolve(dist, 'client', 'styles.css')),
  cp(resolve(root, 'app.js'), resolve(dist, 'client', 'app.js')),
  cp(resolve(root, 'manifest.webmanifest'), resolve(dist, 'client', 'manifest.webmanifest')),
  cp(resolve(root, 'assets'), resolve(dist, 'client', 'assets'), { recursive: true }),
  cp(resolve(root, 'demo'), resolve(dist, 'client', 'demo'), { recursive: true })
]);

const worker = `const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8' }
});

const text = value => String(value || '').slice(0, 120);

async function wardrobeAssistant(request, env) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!env.OPENAI_API_KEY) return json({ error: 'assistant_not_configured' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid_json' }, 400); }
  const message = text(body.message);
  const items = Array.isArray(body.items) ? body.items.slice(0, 80).map(item => ({
    name: text(item.name), type: text(item.type), color: text(item.color), season: text(item.season)
  })).filter(item => item.name) : [];
  if (!message || !items.length) return json({ error: 'missing_wardrobe_or_message' }, 400);
  const trendQuestion = /트렌드|유행|이번 시즌|요즘|현재/.test(message) && body.allowTrendSearch === true;
  const instructions = [
    'You are a thoughtful private wardrobe assistant. Reply only in Korean, below 260 Korean characters.',
    'Use only garments explicitly listed in WARDROBE DATA. Never invent owned garments, brands, prices, or links.',
    'If the wardrobe cannot make a real two-piece outfit, state that clearly and offer one clearly labelled “참고 예시”.'
  ].join(' ');
  const upstream = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.OPENAI_API_KEY },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || 'gpt-4.1-mini',
      instructions,
      input: 'WARDROBE DATA:\\n' + JSON.stringify(items) + '\\n\\nUSER REQUEST:\\n' + message,
      max_output_tokens: 210,
      store: false,
      tools: trendQuestion ? [{ type: 'web_search' }] : undefined
    })
  });
  const data = await upstream.json();
  if (!upstream.ok) return json({ error: 'assistant_request_failed' }, 502);
  const reply = data.output_text || (data.output || []).flatMap(output => output.content || []).filter(part => part.type === 'output_text').map(part => part.text).join('');
  return reply ? json({ reply }) : json({ error: 'empty_assistant_reply' }, 502);
}

const garmentTypes = ['top', 'bottom', 'dress', 'outer', 'acc'];
const garmentColors = ['하얀색', '아이보리', '크림', '블랙', '회색', '차콜', '백멜란지', '네이비', '블루', '스카이블루', '코발트', '민트', '그린', '카키', '베이지', '브라운', '카멜', '노랑', '주황', '빨강', '버건디', '핑크', '라벤더', '보라', '실버'];
const garmentSeasons = ['사계절', '봄', '여름', '가을', '겨울'];

function readOutput(data) {
  return data.output_text || (data.output || []).flatMap(output => output.content || []).filter(part => part.type === 'output_text').map(part => part.text).join('');
}

function cleanAnalysis(value) {
  const tags = Array.isArray(value?.tags) ? value.tags.map(tag => String(tag || '').trim()).filter(Boolean).slice(0, 6).map(tag => tag.slice(0, 18)) : [];
  return {
    name: text(value?.name).slice(0, 30),
    type: garmentTypes.includes(value?.type) ? value.type : 'top',
    color: garmentColors.includes(value?.color) ? value.color : '아이보리',
    season: garmentSeasons.includes(value?.season) ? value.season : '사계절',
    tags
  };
}

async function analyzeGarment(request, env) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!env.OPENAI_API_KEY) return json({ error: 'analysis_not_configured' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid_json' }, 400); }
  const image = String(body.image || '');
  if (!image.startsWith('data:image/') || image.length > 2000000) return json({ error: 'invalid_image' }, 400);
  const instructions = 'Analyze one clear garment photo. Reply only with valid JSON: {"clear":true,"name":"Korean garment name","type":"top|bottom|dress|outer|acc","color":"하얀색|아이보리|크림|블랙|회색|차콜|백멜란지|네이비|블루|스카이블루|코발트|민트|그린|카키|베이지|브라운|카멜|노랑|주황|빨강|버건디|핑크|라벤더|보라|실버","season":"사계절|봄|여름|가을|겨울","tags":["short Korean tag"]}.';
  const upstream = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.OPENAI_API_KEY },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || 'gpt-4.1-mini', instructions, store: false, max_output_tokens: 140,
      input: [{ role: 'user', content: [{ type: 'input_text', text: '사진 속 의류 한 점의 등록 태그를 제안해 주세요.' }, { type: 'input_image', image_url: image, detail: 'low' }] }]
    })
  });
  const data = await upstream.json();
  if (!upstream.ok) return json({ error: 'analysis_request_failed' }, 502);
  const raw = readOutput(data).trim();
  const fence = String.fromCharCode(96).repeat(3);
  const cleaned = raw.startsWith(fence) ? raw.slice(raw.indexOf('\\n') + 1).replace(new RegExp(fence + '$'), '').trim() : raw;
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed.clear === false) return json({ error: 'unclear_garment_image' }, 422);
    return json({ analysis: cleanAnalysis(parsed) });
  }
  catch { return json({ error: 'invalid_analysis_reply' }, 502); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/wardrobe-assistant') return wardrobeAssistant(request, env);
    if (url.pathname === '/api/analyze-garment') return analyzeGarment(request, env);
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404 && !url.pathname.includes('.')) {
      response = await env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    }
    return response;
  }
};
`;

await writeFile(resolve(dist, 'server', 'index.js'), worker, 'utf8');
console.log('Built static Sites bundle in dist/');
