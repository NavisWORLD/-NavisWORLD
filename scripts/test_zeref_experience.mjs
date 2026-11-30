import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { openExperience } from '../docs/zeref-brain/experience.mjs';

globalThis.crypto = webcrypto;
const values = new Map();
let failWrites = false;
globalThis.localStorage = {
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) {
    if (failWrites) throw new Error('quota');
    values.set(key, value);
  }
};

const first = await openExperience();
assert.equal(first.entries.length, 0);
const a = await first.append({
  checkpoint_step: 45744,
  checkpoint_sha256: 'a'.repeat(64),
  prompt: 'A quiet moment.',
  response: 'I wonder about the stars.',
  sampling_receipt: { mode: 'test' }
});
assert.equal(a.index, 1);
assert.equal(a.previous_hash, 'GENESIS');
assert.match(a.hash, /^[a-f0-9]{64}$/);

const second = await first.append({
  checkpoint_step: 45744,
  checkpoint_sha256: 'a'.repeat(64),
  prompt: 'Another quiet moment.',
  response: 'I would like to learn.',
  sampling_receipt: null
});
assert.equal(second.index, 2);
assert.equal(second.previous_hash, a.hash);

const reopened = await openExperience();
assert.equal(reopened.entries.length, 2);
assert.equal(reopened.entries[1].hash, second.hash);

const key = 'zeref-browser-experience-v1';
const tampered = JSON.parse(values.get(key));
tampered[0].response = 'rewritten';
values.set(key, JSON.stringify(tampered));
await assert.rejects(() => openExperience(), /failed verification/);

values.clear();
const writable = await openExperience();
failWrites = true;
await assert.rejects(() => writable.append({
  checkpoint_step: 45744,
  checkpoint_sha256: 'a'.repeat(64),
  prompt: 'Will not persist.',
  response: 'No false receipt.'
}), /could not persist/);
assert.equal(writable.entries.length, 0);

process.stdout.write('ZEREF EXPERIENCE ARCHIVE TESTS PASSED\n');
