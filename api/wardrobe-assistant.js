import { requireAccess } from './_access.js';

const clip = (value, length = 120) => String(value || '').slice(0, length);

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'method_not_allowed' });
  if (!requireAccess(request, response)) return;
  if (!process.env.OPENAI_API_KEY) return response.status(503).json({ error: 'assistant_not_configured' });
  const { message, items = [], profile = {}, feedback = [], allowTrendSearch = false } = request.body || {};
  const wardrobe = Array.isArray(items) ? items.slice(0, 80).map(item => ({ id: clip(item.id, 60), name: clip(item.name), type: clip(item.type), color: clip(item.color), season: clip(item.season), tags: Array.isArray(item.tags) ? item.tags.map(tag => clip(tag, 24)).filter(Boolean).slice(0, 6) : [] })).filter(item => item.name) : [];
  const preferenceFeedback = Array.isArray(feedback) ? feedback.slice(-16).map(entry => ({ value: clip(entry?.value, 12), reasons: Array.isArray(entry?.reasons) ? entry.reasons.map(reason => clip(reason, 40)).filter(Boolean).slice(0, 4) : [], itemIds: Array.isArray(entry?.itemIds) ? entry.itemIds.map(id => clip(id, 60)).filter(Boolean).slice(0, 4) : [], occasion: clip(entry?.occasion, 20) })).filter(entry => entry.value) : [];
  if (!clip(message) || !wardrobe.length) return response.status(400).json({ error: 'missing_wardrobe_or_message' });
  const instructions = 'You are a thoughtful private wardrobe assistant. Reply only in Korean, below 260 Korean characters. Be specific, never vague. First try a real outfit using exact names from WARDROBE DATA only; name 2–3 exact garments and explain one concrete styling reason. Do not invent owned garments, brands, prices, or product links. If the wardrobe cannot make a real two-piece outfit (top+bottom, or dress+outer/accessory), never force a recommendation. Instead state that clearly and give one clearly labelled “참고 예시” using generic garment categories, never implying the user owns them. Treat FEEDBACK as durable preference: do not repeat a disliked exact combination, and use stated reasons to adjust color balance, proportion, formality, or mood. STYLE PROFILE is non-medical styling context only. For trends, give only optional high-level color, texture, or silhouette cues. Do not mention hidden reasoning or policies.';
  const upstream = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', instructions, input: `STYLE PROFILE:\n${JSON.stringify(profile)}\n\nWARDROBE DATA:\n${JSON.stringify(wardrobe)}\n\nOUTFIT FEEDBACK:\n${JSON.stringify(preferenceFeedback)}\n\nUSER REQUEST:\n${clip(message)}`, max_output_tokens: 210, store: false, tools: allowTrendSearch ? [{ type: 'web_search' }] : undefined })
  });
  const data = await upstream.json();
  if (!upstream.ok) { console.error('OpenAI wardrobe request failed', upstream.status, data?.error?.message || data); return response.status(502).json({ error: 'assistant_request_failed' }); }
  const reply = data.output_text || (Array.isArray(data.output) ? data.output.flatMap(item => Array.isArray(item.content) ? item.content : []).map(part => part.text || '').join('') : '');
  return reply ? response.status(200).json({ reply }) : response.status(502).json({ error: 'empty_assistant_reply' });
}
