import { requireAccess } from './_access.js';

const clean = value => String(value || '').trim();
const kinds = ['top', 'bottom', 'dress', 'outer', 'acc'];
const colors = ['하얀색', '아이보리', '크림', '블랙', '회색', '차콜', '백멜란지', '네이비', '블루', '스카이블루', '코발트', '민트', '그린', '카키', '베이지', '브라운', '카멜', '노랑', '주황', '빨강', '버건디', '핑크', '라벤더', '보라', '실버'];
const seasons = ['사계절', '봄', '여름', '가을', '겨울'];
const analysisFormat = {
  type: 'json_schema',
  name: 'garment_analysis',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      clear: { type: 'boolean' },
      name: { type: 'string' },
      type: { type: 'string' },
      color: { type: 'string' },
      season: { type: 'string' },
      tags: { type: 'array', items: { type: 'string' } }
    },
    required: ['clear', 'name', 'type', 'color', 'season', 'tags'],
    additionalProperties: false
  }
};

function jpegDimensions(image) {
  const bytes = Buffer.from(image.slice(image.indexOf(',') + 1), 'base64');
  if (bytes.length < 10 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset < bytes.length - 9) {
    if (bytes[offset] !== 0xff) { offset += 1; continue; }
    const marker = bytes[offset + 1];
    const length = bytes.readUInt16BE(offset + 2);
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
    }
    if (!length || offset + length + 2 > bytes.length) return null;
    offset += length + 2;
  }
  return null;
}

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'method_not_allowed' });
  if (!requireAccess(request, response)) return;
  if (!process.env.OPENAI_API_KEY) return response.status(503).json({ error: 'analysis_not_configured' });
  const image = String(request.body?.image || '');
  const dimensions = image.startsWith('data:image/jpeg;') ? jpegDimensions(image) : null;
  if (!dimensions || dimensions.width < 200 || dimensions.height < 200 || image.length > 2000000) return response.status(400).json({ error: 'invalid_image' });
  const instructions = 'Analyze one clear garment photo for a Korean woman\'s private wardrobe. Reply only with valid JSON: {"clear":true,"name":"Korean garment name","type":"top|bottom|dress|outer|acc","color":"하얀색|아이보리|크림|블랙|회색|차콜|백멜란지|네이비|블루|스카이블루|코발트|민트|그린|카키|베이지|브라운|카멜|노랑|주황|빨강|버건디|핑크|라벤더|보라|실버","season":"사계절|봄|여름|가을|겨울","tags":["short Korean tag"]}. If there is no single clear garment, set "clear" to false and leave the other values empty. Describe only visible clothing. Never infer a person, identity, body, age, price, or brand. Use at most six tags.';
  const upstream = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', instructions, store: false, max_output_tokens: 140, text: { format: analysisFormat }, input: [{ role: 'user', content: [{ type: 'input_text', text: '사진 속 의류 한 점의 등록 태그를 제안해 주세요.' }, { type: 'input_image', image_url: image, detail: 'low' }] }] }) });
  const data = await upstream.json();
  if (!upstream.ok) { console.error('OpenAI image analysis failed', upstream.status, data?.error?.message || data); return response.status(502).json({ error: 'analysis_request_failed' }); }
  try {
    const outputText = data.output_text || (Array.isArray(data.output) ? data.output.flatMap(item => Array.isArray(item.content) ? item.content : []).map(part => part.text || '').join('') : '');
    const raw = JSON.parse(outputText || '{}');
    if (raw.clear !== true) return response.status(422).json({ error: 'unclear_garment_image' });
    return response.status(200).json({ analysis: { name: clean(raw.name).slice(0, 30), type: kinds.includes(raw.type) ? raw.type : 'top', color: colors.includes(raw.color) ? raw.color : '아이보리', season: seasons.includes(raw.season) ? raw.season : '사계절', tags: Array.isArray(raw.tags) ? raw.tags.map(clean).filter(Boolean).slice(0, 6).map(tag => tag.slice(0, 18)) : [] } });
  } catch { return response.status(502).json({ error: 'invalid_analysis_reply' }); }
}
