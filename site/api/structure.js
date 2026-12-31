// Sorts rough proposal text into the template's sections with AI. The key lives only in the project's environment
// variables, as OPENAI_API_KEY or OpenAI. lib/model.js names the first model and the backup that takes
// over when the first fails, declines or takes too long; after that the page sorts without AI. OPENAI_MODEL replaces the first one. Proposal text is never logged or stored here.
// Gemini is a second provider (GEMINI_API_KEY), used when AI_PROVIDER is gemini or the page asks for it.
import {createHash} from 'node:crypto';
import {getCache} from '@vercel/functions';
import {RULES} from '../lib/rules.js';
import {FIRST, BACKUP, EFFORT} from '../lib/model.js';

const MAX_CHARS = 60000, HOUR = 36e5, PER_HOUR = 20, PER_DAY = {openai: 60, gemini: 18};
const KINDS = ['summary', 'needs', 'scope', 'deliverables', 'timeline', 'fees', 'optional', 'payment', 'client', 'assumptions', 'exclusions', 'terms', 'next', 'other'];

const str = {type: 'string'}, list = items => ({type: 'array', items});
const obj = properties => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
const only = t => ({type: 'string', enum: [t]});
export const SCHEMA = obj({
  title: str, client: obj({name: str, position: str, company: str, email: str, phone: str, address: str}), prepared_by: obj({name: str, role: str}),
  date: str, validity: str, reference: str,
  sections: list(obj({kind: {type: 'string', enum: KINDS}, heading: str, blocks: list({anyOf: [
    obj({type: only('paragraph'), text: str}),
    obj({type: only('subheading'), text: str}),
    obj({type: only('list'), numbered: {type: 'boolean'}, items: list(str)}),
    obj({type: only('table'), columns: list(str), rows: list(obj({style: {type: 'string', enum: ['normal', 'group', 'subtotal', 'total']}, cells: list(str)}))})
  ]})})),
  left_out: list(str), unclear: list(str)
});

export {RULES};
// Uses are counted in Vercel's runtime cache, which every instance of this function shares and a new deployment keeps. It can lose
// an entry and two calls in the same moment can count as one, so each instance also keeps its own count and the higher one holds.
const mine = new Map(), day = () => new Date(Date.now() + 4 * HOUR).toISOString().slice(0, 10); // the day in Dubai
async function count(who, ip) { // the message to show when a limit is reached, or nothing
  const cache = getCache({namespace: 'proposal-ai'}), now = Date.now(), d = `day-${who}-${day()}`, h = `ip-${who}-` + createHash('sha256').update(ip).digest('hex').slice(0, 32);
  const [total, seen] = await Promise.all([cache.get(d), cache.get(h)].map(p => p.catch(() => null)));
  const all = Math.max(+total || 0, mine.get(d) || 0), own = mine.get(h) || [], was = (Array.isArray(seen) && seen.length > own.length ? seen : own).filter(t => now - t < HOUR);
  if (all >= PER_DAY[who]) return `The AI has reached its limit of ${PER_DAY[who]} uses a day for this page. It starts again at midnight, Dubai time.`;
  if (was.length >= PER_HOUR) { const m = Math.max(1, Math.ceil((was[0] + HOUR - now) / 6e4)); return `The AI has been used ${PER_HOUR} times from here in the last hour. Try again in ${m} ${m === 1 ? 'minute' : 'minutes'}.`; }
  if (mine.size > 2000) mine.clear(); was.push(now); mine.set(d, all + 1); mine.set(h, was);
  await Promise.all([cache.set(d, all + 1, {ttl: 172800}), cache.set(h, was, {ttl: 3600})].map(p => p.catch(() => {})));
}
const say = (status, error, message) => Response.json({error, message}, {status, headers: {'Cache-Control': 'no-store'}});
const env = k => (process.env[k] || '').trim();
const keys = {openai: () => env('OPENAI_API_KEY') || env('OpenAI'), gemini: () => env('GEMINI_API_KEY')};

const post = (url, headers, body, ms = 280000) => fetch(url, {method: 'POST', signal: AbortSignal.timeout(ms), headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify(body)});
const ask = {
  async openai(text, model, ms, effort) {
    const r = await post('https://api.openai.com/v1/responses', {Authorization: `Bearer ${keys.openai()}`}, {model, store: false, reasoning: {effort}, max_output_tokens: 20000,
      instructions: RULES, input: [{role: 'user', content: text}], text: {format: {type: 'json_schema', name: 'proposal', strict: true, schema: SCHEMA}}}, ms), data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const {code: c, type, param} = data && data.error || {}; console.error(model, r.status, c, type, param); // never OpenAI's message, the text or the key
      return {stop: r.status === 401 || c === 'insufficient_quota', error: [502, 'ai', r.status === 401 ? 'OpenAI did not accept the key set for this page.' : c === 'insufficient_quota' ? 'The OpenAI account has no credit left.' : r.status === 429 ? 'OpenAI is busy. Try again in a minute.' : r.status === 404 || c === 'model_not_found' ? 'The OpenAI key can\'t use the chosen model.' : 'The AI gave an error.']};
    }
    const parts = (data.output || []).filter(o => o.type === 'message').flatMap(o => o.content || []), u = data.usage || {};
    const used = [u.input_tokens, u.output_tokens];
    if (parts.some(p => p.type === 'refusal')) return {used, error: [422, 'ai', 'The AI declined this text.']};
    if (data.status !== 'completed') return {used, error: [502, 'ai', 'The AI stopped before the end.']};
    return {text: parts.filter(p => p.type === 'output_text').map(p => p.text).join(''), used};
  },
  async gemini(text) { // Google's free tier: Google may use and read what is sent, so the page masks names and contacts first
    const r = await post('https://generativelanguage.googleapis.com/v1beta/interactions', {'x-goog-api-key': keys.gemini()}, {model: env('GEMINI_MODEL') || 'gemini-helium', store: false, system_instruction: RULES, input: text,
      generation_config: {thinking_level: 'low', max_output_tokens: 30000}, response_format: {type: 'text', mime_type: 'application/json', schema: SCHEMA}}), data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = (Array.isArray(data) ? data[0] : data).error || {}, daily = /PerDay/i.test(JSON.stringify(e.details || '')) || /per day/i.test(e.message || ''); console.error('gemini', r.status, e.status || e.code, daily ? 'day' : '', r.status === 400 ? String(e.message || '').slice(0, 200) : '');
      return {error: r.status === 429 ? [429, 'limit', daily ? 'Gemini\'s free uses for today are finished.' : 'Gemini\'s free limit for this minute is reached.'] : [502, 'ai', r.status === 401 || r.status === 403 ? 'Google did not accept the key set for this page.' : r.status === 404 ? 'The Gemini key can\'t use the chosen model.' : r.status === 503 ? 'Gemini is busy. Try again in a minute.' : 'The AI gave an error.']};
    }
    const u = data.usage || {}; if (data.status !== 'completed') return {error: [502, 'ai', 'The AI stopped before the end.']};
    return {text: (data.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(p => p.type === 'text').map(p => p.text).join(''), used: [u.total_input_tokens, (u.total_output_tokens || 0) + (u.total_thought_tokens || 0)]};
  }
};

async function one(who, text, model, ms, effort) { // one model's answer: {result, used} or {error}
  let out, result; try { out = await ask[who](text, model, ms, effort); } catch (e) { console.error(model, e && e.name); return {error: [504, 'ai', e && e.name === 'TimeoutError' ? 'The AI took too long.' : 'The AI could not be reached.']}; }
  if (out.error) return out;
  try { result = JSON.parse(out.text); } catch { return {used: out.used, error: [502, 'ai', 'The AI\'s answer could not be read.']}; }
  return result && Array.isArray(result.sections) && result.sections.length ? {result, used: out.used} : {used: out.used, error: [502, 'ai', 'The AI found nothing to sort.']};
}

async function handle(req) {
  const usual = env('AI_PROVIDER') === 'gemini' && keys.gemini() ? 'gemini' : 'openai';
  if (req.method === 'GET') return Response.json({ready: !!keys[usual](), provider: usual, gemini: !!keys.gemini()}, {headers: {'Cache-Control': 'no-store'}});
  if (req.method !== 'POST') return say(405, 'method', 'Not available.');
  const origin = req.headers.get('origin'), host = req.headers.get('host') || new URL(req.url).host;
  let from = ''; try { from = new URL(origin).host; } catch {}
  if (from !== host) return say(403, 'origin', 'Open the proposal page to use this.');
  if (!keys[usual]() && !keys.gemini()) return say(503, 'off', 'Sorting with AI is not set up yet.');
  const ip = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  if (+(req.headers.get('content-length') || 0) > MAX_CHARS * 4 + 2000) return say(413, 'size', 'This text is too long to sort with AI.');
  let body; try { body = JSON.parse(await req.text()); } catch { return say(400, 'input', 'The text could not be read.'); }
  const text = body && typeof body.text === 'string' ? body.text.trim() : '';
  const who = body && body.provider === 'gemini' ? 'gemini' : usual; if (!keys[who]()) return say(503, 'off', 'Sorting with AI is not set up yet.');
  if (text.length < 20) return say(400, 'input', 'Add the proposal text first.');
  if (text.length > MAX_CHARS) return say(413, 'size', `This text is too long to sort with AI. The limit is ${MAX_CHARS.toLocaleString('en-US')} characters.`);
  const full = await count(who, ip); if (full) return say(429, 'limit', full);

  const effort = ['low', 'medium', 'high'].includes(body.effort) ? body.effort : EFFORT; // build/live.sh compares them
  const first = body.provider === 'gpt-5.4' ? 'gpt-5.4-2026-03-05' : env('OPENAI_MODEL') || FIRST;
  const tries = who === 'gemini' ? [['gemini', 280000]] : first === BACKUP ? [[first, 280000]] : [[first, 150000], [BACKUP, 125000]];
  let out; for (const [model, ms] of tries) {
    const t = Date.now(); out = await one(who, text, model, ms, effort);
    console.log(out.error ? 'failed' : 'sorted', model, ...(out.used || []), Date.now() - t + 'ms'); if (!out.error || out.stop) break;
  }
  if (out.error) return say(...out.error);
  const {result} = out;
  return Response.json({result}, {headers: {'Cache-Control': 'no-store'}});
}
export default {fetch: handle};
