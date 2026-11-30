import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { generate } from '../docs/zeref-brain/core.mjs';
import { loadHebbianState, saveHebbianState } from '../docs/zeref-brain/adaptive-state.mjs';

globalThis.crypto = webcrypto;
const values = new Map();
globalThis.localStorage = {
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) { values.set(key, value); }
};
const sha = 'a'.repeat(64);
const initial = await loadHebbianState(2, sha);
assert.equal(initial.restored, false);
assert.deepEqual(Array.from(initial.values), [0, 0, 0, 0]);

const saved = await saveHebbianState({
  dim: 2, checkpointSha256: sha,
  values: new Float32Array([0.1, 0.2, 0.3, 0.4]), previous: initial
});
assert.equal(saved.turn, 1);
const restored = await loadHebbianState(2, sha);
assert.equal(restored.restored, true);
assert.equal(restored.turn, 1);
assert.deepEqual(Array.from(restored.values), [0.1, 0.2, 0.3, 0.4]);

const changedPin = await loadHebbianState(2, 'b'.repeat(64));
assert.equal(changedPin.checkpointChanged, true);
assert.deepEqual(Array.from(changedPin.values), [0.1, 0.2, 0.3, 0.4]);

const key = 'zeref-hebbian-fast-state-v1:bb-deada969';
const tampered = JSON.parse(values.get(key));
tampered.values[0] = 99;
values.set(key, JSON.stringify(tampered));
await assert.rejects(() => loadHebbianState(2, sha), /SHA-256 verification/);

class Tensor {
  constructor(type, data, dims) { this.type = type; this.data = data; this.dims = dims; }
  dispose() {}
}
let observedInitial = null;
const ort = { Tensor };
const session = {
  async run(inputs) {
    observedInitial = Array.from(inputs.fast.data);
    return {
      nk: new Tensor('float32', new Float32Array(0), [1]),
      nv: new Tensor('float32', new Float32Array(0), [1]),
      ns: new Tensor('float32', new Float32Array(0), [1]),
      nfast: new Tensor('float32', Float32Array.from(inputs.fast.data, v => v + 1), [1, 2, 2]),
      logits: new Tensor('float32', new Float32Array([1, 0]), [1, 2])
    };
  }
};
const generated = await generate(ort, session, {
  n_layers: 1, n_heads: 1, head_dim: 1, state_width: 1,
  hebbian_dim: 2, eos_id: 0, max_seq_len: 8
}, [1], { maxNewTokens: 1, initialFastState: [4, 3, 2, 1] });
assert.deepEqual(observedInitial, [4, 3, 2, 1]);
assert.deepEqual(generated.tokenIds, [0]);
assert.deepEqual(Array.from(generated.fastState), [5, 4, 3, 2]);

process.stdout.write('ZEREF PERSISTENT HEBBIAN STATE TESTS PASSED\n');
