// Public, open-license knowledge retrieval for Zeref's local browser brain.
// This is separate from the pinned neural checkpoint: approved training changes arrive
// through the existing pin-refresh path; these passages provide sourced reference context.
const BANK_URL = 'https://raw.githubusercontent.com/NavisWORLD/The-beast-box-/main/apps/beastbox-cloud/public/knowledge-bank/bank.json';
const MAX_PASSAGES = 3;
const MAX_PASSAGE_CHARS = 280;
const CACHE_MS = 5 * 60 * 1000;
let cachedBank = null;
let cachedAt = 0;
let pending = null;

const STOP = new Set(['about','after','again','also','and','are','because','been','being','between','could','does','each','from','have','here','into','just','more','most','only','other','over','same','some','such','than','that','their','them','then','there','these','they','this','those','through','under','very','want','what','when','where','which','while','with','would','your']);
function tokens(value) {
  return String(value || '').toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu)?.filter(t => !STOP.has(t)) || [];
}
function excerpt(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= MAX_PASSAGE_CHARS) return text;
  const head = text.slice(0, MAX_PASSAGE_CHARS);
  const stop = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  return (stop > 100 ? head.slice(0, stop + 1) : head.replace(/\s+\S*$/, '')).trim();
}
function validateBank(value) {
  if (!value || !Array.isArray(value.entries) || !Number.isInteger(value.count) || value.entries.length !== value.count) {
    throw new Error('knowledge bank shape or count is invalid');
  }
  const entries = value.entries.filter(e =>
    e && typeof e.id === 'string' && typeof e.title === 'string' &&
    typeof e.text === 'string' && typeof e.source === 'string' &&
    typeof e.license === 'string' && e.license.trim()
  );
  if (!entries.length) throw new Error('knowledge bank has no provenance-complete entries');
  return entries;
}
export async function loadKnowledgeBank({ force = false } = {}) {
  if (!force && cachedBank && Date.now() - cachedAt < CACHE_MS) return cachedBank;
  if (pending) return pending;
  pending = (async () => {
    const response = await fetch(BANK_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error('knowledge bank HTTP ' + response.status);
    const parsed = await response.json();
    const entries = validateBank(parsed);
    cachedBank = { entries, count: entries.length, declaredCount: parsed.count };
    cachedAt = Date.now();
    return cachedBank;
  })();
  try { return await pending; } finally { pending = null; }
}
export function retrieveKnowledge(bank, query, { k = MAX_PASSAGES } = {}) {
  if (!bank?.entries?.length) return [];
  const terms = [...new Set(tokens(query))];
  if (!terms.length) return [];
  const docs = bank.entries.map(entry => ({
    entry,
    words: tokens(entry.title + ' ' + entry.text),
  }));
  const df = new Map();
  for (const term of terms) df.set(term, docs.reduce((n, d) => n + (d.words.includes(term) ? 1 : 0), 0));
  const scored = docs.map(({ entry, words }) => {
    const freq = new Map();
    for (const word of words) freq.set(word, (freq.get(word) || 0) + 1);
    let score = 0;
    for (const term of terms) {
      const n = df.get(term) || 0;
      if (!n) continue;
      const tf = freq.get(term) || 0;
      if (!tf) continue;
      const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      score += idf * (tf * 2.2) / (tf + 1.2);
    }
    return { entry, score };
  }).filter(x => x.score >= 1.5)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
  return scored.slice(0, k).map(({ entry, score }) => ({
    id: entry.id, domain: entry.domain || 'general', title: entry.title,
    excerpt: excerpt(entry.text), source: entry.source, license: entry.license,
    version: entry.version ?? null, score: Number(score.toFixed(3)),
  }));
}
export function formatKnowledgeContext(hits, query = '') {
  const used = Array.isArray(hits) ? hits : [];
  const asciiIntent = /\\b(ascii|draw|drawing|sketch|diagram|text art)\\b/i.test(String(query));
  const guidance = asciiIntent
    ? 'Task skill: the user asked for text-based art. Create the requested picture with printable ASCII characters, preserve spacing in a code block, make it recognizable, and follow requested edits. Do not replace the drawing with a description.'
    : 'Conversation skill: answer the user\'s actual request directly, use the recent conversation for continuity, and distinguish sourced facts from uncertainty.';
  const notes = used.map(h => '[' + h.title + ' | ' + h.id + ' | ' + h.source + ' | ' + h.license + '] ' + h.excerpt);
  return [guidance, ...notes].join('\\n');
}
export function knowledgeReceipt(hits) {
  return (Array.isArray(hits) ? hits : []).map(h => h.title + ' · ' + h.id + ' · ' + h.source + ' · ' + h.license);
}
export function invalidateKnowledgeBank() {
  cachedBank = null;
  cachedAt = 0;
}
