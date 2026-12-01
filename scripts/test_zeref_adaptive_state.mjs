import assert from 'node:assert/strict';
import { generate } from '../docs/zeref-brain/core.mjs';
import { restoreHebbianFastState, saveHebbianFastState } from '../docs/zeref-brain/adaptive-state.mjs';

// Minimal asynchronous IndexedDB test double with structured-clone semantics.
const dbs = new Map();
class Req {}
class DB {
  constructor(name) { this.name = name; this.objectStoreNames = { contains: (key) => dbs.get(name)?.has(key) || false }; }
  createObjectStore(name, options) { dbs.get(this.name).set(name, { keyPath: options.keyPath, records: new Map() }); }
  transaction(name, mode) { return new Tx(dbs.get(this.name).get(name), mode); }
  close() {}
}
class Tx {
  constructor(store, mode) { this.store = store; this.mode = mode; this.error = null; setTimeout(() => this.oncomplete?.(), 10); }
  objectStore() {
    return {
      put: (record) => {
        if (this.mode !== 'readwrite') throw new Error('readonly transaction');
        const req = new Req();
        setTimeout(() => { this.store.records.set(record[this.store.keyPath], structuredClone(record)); req.result = record[this.store.keyPath]; req.onsuccess?.(); }, 0);
        return req;
      },
      get: (key) => { const req = new Req(); setTimeout(() => { req.result = structuredClone(this.store.records.get(key)); req.onsuccess?.(); }, 0); return req; },
    };
  }
}
globalThis.indexedDB = { open(name) {
  const req = new Req();
  setTimeout(() => {
    if (!dbs.has(name)) dbs.set(name, new Map());
    const db = new DB(name); req.result = db;
    if (!db.objectStoreNames.contains('hebbian_fast_state')) req.onupgradeneeded?.({ target: { result: db } });
    req.onsuccess?.();
  }, 0);
  return req;
} };

const sessionKey = 'bb-deada969';
assert.equal((await restoreHebbianFastState()).status, 'EMPTY');
assert.equal(dbs.get('zeref_session_context_v1')?.has('conversation_transcript') || false, true);
const small = new Float32Array([0.1, 0.2, 0.3, 0.4]);
await saveHebbianFastState({ checkpointPin: 48304, stepCount: 7, fastState: small });
const restored = await restoreHebbianFastState({ expectedCheckpointPin: 48304 });
assert.equal(restored.status, 'OK');
assert.equal(restored.stepCount, 7);
assert.deepEqual(Array.from(restored.fastState), Array.from(small));
assert.equal((await restoreHebbianFastState({ sessionKey, expectedCheckpointPin: 45744 })).status, 'PIN_MISMATCH');

// 3,000,000 Float32 values occupy 12 MB.
const large = new Float32Array(3_000_000); large[0] = 1.25; large[1_500_000] = -2.5; large[2_999_999] = 3.75;
await saveHebbianFastState({ sessionKey: 'large-test', checkpointPin: 48304, stepCount: 8, fastState: large });
const largeBack = await restoreHebbianFastState({ sessionKey: 'large-test', expectedCheckpointPin: 48304 });
assert.equal(largeBack.status, 'OK');
assert.equal(largeBack.fastState.byteLength, 12_000_000);
assert.equal(largeBack.fastState[1_500_000], -2.5);

// A new restore after saving represents a reload while the IndexedDB database persists.
const afterReload = await restoreHebbianFastState({ sessionKey, expectedCheckpointPin: 48304 });
assert.equal(afterReload.status, 'OK');
assert.deepEqual(Array.from(afterReload.fastState), Array.from(small));

// Tamper with one byte and require checksum rejection.
const stored = dbs.get('zeref_session_context_v1').get('hebbian_fast_state').records.get(sessionKey);
new Uint8Array(stored.buffer)[0] ^= 0xff;
dbs.get('zeref_session_context_v1').get('hebbian_fast_state').records.set(sessionKey, stored);
assert.equal((await restoreHebbianFastState({ sessionKey, expectedCheckpointPin: 48304 })).status, 'TAMPER_DETECTED');

// Restored fast state must feed the next ONNX inference.
class Tensor { constructor(type, data, dims) { this.type = type; this.data = data; this.dims = dims; } dispose() {} }
let seen = null;
const session = { async run(inputs) {
  seen = Array.from(inputs.fast.data);
  return {
    nk: new Tensor('float32', new Float32Array(0), [1]), nv: new Tensor('float32', new Float32Array(0), [1]),
    ns: new Tensor('float32', new Float32Array(0), [1]),
    nfast: new Tensor('float32', Float32Array.from(inputs.fast.data, (v) => v + 1), [1, 2, 2]),
    logits: new Tensor('float32', new Float32Array([1, 0]), [1, 2]),
  };
} };
const generated = await generate({ Tensor }, session, {
  n_layers: 1, n_heads: 1, head_dim: 1, state_width: 1, hebbian_dim: 2, eos_id: 0, max_seq_len: 8,
}, [1], { maxNewTokens: 1, initialFastState: restored.fastState });
assert.deepEqual(seen, Array.from(small));
assert.deepEqual(Array.from(generated.fastState), Array.from(Float32Array.from(small, (v) => v + 1)));
process.stdout.write('ZEREF INDEXEDDB HEBBIAN STATE TESTS PASSED\n');
