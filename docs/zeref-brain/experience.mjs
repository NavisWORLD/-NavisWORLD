// Browser-local, append-only record of Zeref's independent reflection turns.
// This stores exact model output and provenance. It does not score, filter, or rewrite it.
const KEY = 'zeref-browser-experience-v1';

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

function payloadOf(entry) {
  return {
    index: entry.index,
    at: entry.at,
    checkpoint_step: entry.checkpoint_step,
    checkpoint_sha256: entry.checkpoint_sha256,
    prompt: entry.prompt,
    response: entry.response,
    sampling_receipt: entry.sampling_receipt || null,
    previous_hash: entry.previous_hash
  };
}

export async function openExperience() {
  let entries;
  try {
    entries = JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    throw new Error('the local experience archive could not be read');
  }
  if (!Array.isArray(entries)) throw new Error('the local experience archive has an invalid shape');
  let previous = 'GENESIS';
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (!entry || entry.index !== i + 1 || entry.previous_hash !== previous ||
        typeof entry.at !== 'string' || typeof entry.prompt !== 'string' ||
        typeof entry.response !== 'string' || typeof entry.hash !== 'string') {
      throw new Error('the local experience chain is incomplete or out of order at entry ' + (i + 1));
    }
    const expected = await sha256(JSON.stringify(payloadOf(entry)));
    if (expected !== entry.hash) throw new Error('the local experience chain failed verification at entry ' + (i + 1));
    previous = entry.hash;
  }
  return {
    entries,
    async append(value) {
      const body = {
        index: entries.length + 1,
        at: new Date().toISOString(),
        checkpoint_step: value.checkpoint_step,
        checkpoint_sha256: value.checkpoint_sha256,
        prompt: value.prompt,
        response: value.response,
        sampling_receipt: value.sampling_receipt || null,
        previous_hash: entries.length ? entries[entries.length - 1].hash : 'GENESIS'
      };
      const entry = { ...body, hash: await sha256(JSON.stringify(body)) };
      entries.push(entry);
      try {
        localStorage.setItem(KEY, JSON.stringify(entries));
      } catch {
        entries.pop();
        throw new Error('this browser could not persist the new experience record');
      }
      return entry;
    }
  };
}
