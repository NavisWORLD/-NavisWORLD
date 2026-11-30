// Persistent browser-side RAWRPHOS Hebbian fast state.
// This stores the model's own returned 32x32 fast-weight matrix between turns.
// It does not create synthetic updates: only an actual ONNX inference can advance it.
const SCHEMA = 'zeref-hebbian-fast-state/v1';
const QBEAST_ID = 'bb-deada969';
const KEY = 'zeref-hebbian-fast-state-v1:' + QBEAST_ID;
const GENESIS = 'GENESIS';
const SHA_RE = /^[a-f0-9]{64}$/;

async function digest(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('');
}

function bodyOf(state) {
  return {
    schema: state.schema,
    qbeast_id: state.qbeast_id,
    hebbian_dim: state.hebbian_dim,
    turn: state.turn,
    checkpoint_sha256: state.checkpoint_sha256,
    previous_sha256: state.previous_sha256,
    values: state.values
  };
}

function validShape(state, dim) {
  return !!state && state.schema === SCHEMA && state.qbeast_id === QBEAST_ID &&
    state.hebbian_dim === dim && Number.isSafeInteger(state.turn) && state.turn >= 0 &&
    SHA_RE.test(state.checkpoint_sha256 || '') &&
    (state.previous_sha256 === GENESIS || SHA_RE.test(state.previous_sha256 || '')) &&
    Array.isArray(state.values) && state.values.length === dim * dim &&
    state.values.every((v) => Number.isFinite(v)) && SHA_RE.test(state.sha256 || '');
}

export async function loadHebbianState(dim, checkpointSha256) {
  if (!Number.isInteger(dim) || dim < 1 || !SHA_RE.test(checkpointSha256 || '')) throw new Error('invalid Hebbian state identity');
  let raw;
  try { raw = localStorage.getItem(KEY); }
  catch { throw new Error('browser storage is unavailable; adaptive state cannot be restored safely'); }
  if (!raw) return { values: new Float32Array(dim * dim), turn: 0, sha256: GENESIS, restored: false };
  let state;
  try { state = JSON.parse(raw); } catch { throw new Error('persisted Hebbian state is not valid JSON'); }
  if (!validShape(state, dim)) throw new Error('persisted Hebbian state has an incompatible shape or schema');
  if (await digest(bodyOf(state)) !== state.sha256) throw new Error('persisted Hebbian state failed SHA-256 verification');
  // Checkpoint changes are allowed only when the Hebbian dimensions stay identical.
  // Preserve the learned matrix and record the checkpoint that last advanced it.
  return {
    values: Float32Array.from(state.values),
    turn: state.turn,
    sha256: state.sha256,
    restored: true,
    previousCheckpointSha256: state.checkpoint_sha256,
    checkpointChanged: state.checkpoint_sha256 !== checkpointSha256
  };
}

export async function saveHebbianState({ dim, checkpointSha256, values, previous }) {
  if (!Number.isInteger(dim) || dim < 1 || !SHA_RE.test(checkpointSha256 || '')) throw new Error('invalid Hebbian state identity');
  const nextValues = Array.from(values || []);
  if (nextValues.length !== dim * dim || !nextValues.every(Number.isFinite)) throw new Error('ONNX returned an invalid Hebbian fast-state matrix');
  const prior = previous || { turn: 0, sha256: GENESIS };
  const state = {
    schema: SCHEMA,
    qbeast_id: QBEAST_ID,
    hebbian_dim: dim,
    turn: prior.turn + 1,
    checkpoint_sha256: checkpointSha256,
    previous_sha256: prior.sha256,
    values: nextValues
  };
  state.sha256 = await digest(bodyOf(state));
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { throw new Error('browser storage could not persist the updated Hebbian state'); }
  return { turn: state.turn, sha256: state.sha256, values: Float32Array.from(nextValues) };
}
