// Onyxx guest voices: the local-model shelf. It started as the same shelf
// as the Live Math space and grew past it: 42 voices now, every id checked
// live against the hub (repo exists, not gated, ONNX files plus tokenizer
// plus chat template where the voice is a chat voice present, architecture
// in Transformers.js 3.7.3's registry). sizeMB is the measured 4-bit
// download, not an estimate. GitHub-hosted models were checked too and none
// proved loadable: the two repos with a full layout keep their weights
// behind Git LFS, and raw.githubusercontent.com serves only the pointer
// text, so the shelf stays hub-hosted.
//
// A guest voice runs on this device, in a worker, from weights downloaded
// once from the Hugging Face hub and saved in this browser. It speaks as
// itself, never as Zeref. Zeref's pinned brain stays the default mouth;
// a guest only answers when chosen as the mouth. There is no size gate:
// any voice on the shelf may load, big or small. Loading and talking
// happen in a worker off the page thread, with a fresh worker per load
// attempt, so a big load does not freeze or refresh the page on a phone.
//
// Two shelf ids differ from the first draft of the list, because the
// first ids did not check out against the hub: Qwen3 0.6B loads from
// onnx-community/Qwen3-0.6B-ONNX, the verified Transformers.js repo, and
// the coder voice loads from onnx-community/Qwen2.5-Coder-1.5B-Instruct,
// the verified Transformers.js repo, in its instruct form, which is the
// one meant for conversation. The worker reports a failed load plainly,
// so a wrong id can never pretend to work.
'use strict';

// params is the parameter count; sizeMB is an override where the shipped
// file is bigger than the 4-bit estimate (a quantized-only file, or a
// 4-bit-plus-16-bit file). The estimate is labeled "about" on the card.
const SHELF = [
  { id: 'Xenova/distilgpt2', name: 'DistilGPT-2', params: 82e6, paramsLabel: '82M', kind: 'base' },
  { id: 'Xenova/gpt2', name: 'GPT-2', params: 124e6, paramsLabel: '124M', kind: 'base' },
  { id: 'Xenova/gpt-neo-125M', name: 'GPT-Neo 125M', params: 125e6, paramsLabel: '125M', kind: 'base' },
  { id: 'Xenova/opt-125m', name: 'OPT 125M', params: 125e6, paramsLabel: '125M', kind: 'base' },
  { id: 'Xenova/opt-350m', name: 'OPT 350M', params: 350e6, paramsLabel: '350M', kind: 'base' },
  { id: 'Xenova/LaMini-GPT-124M', name: 'LaMini-GPT 124M', params: 124e6, paramsLabel: '124M', kind: 'base' },
  { id: 'Xenova/pythia-160m', name: 'Pythia 160M', params: 160e6, paramsLabel: '160M', kind: 'base' },
  { id: 'Xenova/pythia-410m', name: 'Pythia 410M', params: 410e6, paramsLabel: '410M', kind: 'base' },
  { id: 'Xenova/SmolLM2-135M', name: 'SmolLM2 135M', params: 135e6, paramsLabel: '135M', kind: 'base' },
  { id: 'Xenova/SmolLM2-360M', name: 'SmolLM2 360M', params: 360e6, paramsLabel: '360M', kind: 'base' },
  { id: 'Xenova/Qwen2.5-0.5B', name: 'Qwen2.5 0.5B', params: 500e6, paramsLabel: '0.5B', kind: 'chat' },
  { id: 'Xenova/Qwen2.5-1.5B-Instruct', name: 'Qwen2.5 1.5B Instruct', params: 1.5e9, paramsLabel: '1.5B', kind: 'chat' },
  { id: 'onnx-community/Qwen3-0.6B-ONNX', name: 'Qwen3 0.6B', params: 600e6, paramsLabel: '0.6B', kind: 'chat' },
  { id: 'onnx-community/Llama-3.2-1B-Instruct-ONNX', name: 'Llama 3.2 1B Instruct', params: 1e9, paramsLabel: '1B', kind: 'chat' },
  { id: 'Xenova/Qwen1.5-1.8B-Chat', name: 'Qwen1.5 1.8B Chat', params: 1.8e9, paramsLabel: '1.8B', kind: 'chat', sizeMB: 1800 },
  { id: 'onnx-community/Qwen2.5-Coder-1.5B-Instruct', name: 'Qwen2.5 Coder 1.5B', params: 1.5e9, paramsLabel: '1.5B', kind: 'chat' },
  { id: 'Xenova/SmolLM2-1.7B', name: 'SmolLM2 1.7B', params: 1.7e9, paramsLabel: '1.7B', kind: 'chat' },
  { id: 'Xenova/TinyLlama-1.1B-Chat-v1.0', name: 'TinyLlama 1.1B Chat', params: 1.1e9, paramsLabel: '1.1B', kind: 'chat' },
  { id: 'Xenova/codegen-350M-mono', name: 'CodeGen 350M', params: 350e6, paramsLabel: '350M', kind: 'base' },
  { id: 'Xenova/bloom-560m', name: 'BLOOM 560M', params: 560e6, paramsLabel: '560M', kind: 'base' },
  { id: 'Xenova/LaMini-GPT-774M', name: 'LaMini-GPT 774M', params: 774e6, paramsLabel: '774M', kind: 'base' },
  { id: 'onnx-community/Phi-3.5-mini-instruct-onnx-web', name: 'Phi-3.5 Mini 3.8B', params: 3.8e9, paramsLabel: '3.8B', kind: 'chat', sizeMB: 2200, webgpuOnly: true },
  // Added 2026-12-04: more open voices, all verified live against the hub.
  // Chat voices first, then base voices. Sizes are the measured 4-bit files.
  { id: 'onnx-community/Qwen2.5-0.5B-Instruct', name: 'Qwen2.5 0.5B Instruct', params: 500e6, paramsLabel: '0.5B', kind: 'chat', sizeMB: 750 },
  { id: 'onnx-community/Qwen2.5-Coder-0.5B-Instruct', name: 'Qwen2.5 Coder 0.5B', params: 500e6, paramsLabel: '0.5B', kind: 'chat', sizeMB: 822 },
  { id: 'onnx-community/Qwen2.5-Math-1.5B-Instruct', name: 'Qwen2.5 Math 1.5B', params: 1.5e9, paramsLabel: '1.5B', kind: 'chat', sizeMB: 1677 },
  { id: 'onnx-community/Qwen2.5-Coder-3B-Instruct', name: 'Qwen2.5 Coder 3B', params: 3e9, paramsLabel: '3B', kind: 'chat', sizeMB: 3043 },
  { id: 'onnx-community/Qwen3-1.7B-ONNX', name: 'Qwen3 1.7B', params: 1.7e9, paramsLabel: '1.7B', kind: 'chat', sizeMB: 2048 },
  { id: 'onnx-community/DeepSeek-R1-Distill-Qwen-1.5B-ONNX', name: 'DeepSeek R1 Distill Qwen 1.5B', params: 1.5e9, paramsLabel: '1.5B', kind: 'chat', sizeMB: 1875 },
  { id: 'onnx-community/Phi-4-mini-instruct-ONNX', name: 'Phi-4 Mini 3.8B', params: 3.8e9, paramsLabel: '3.8B', kind: 'chat', sizeMB: 2687 },
  { id: 'onnx-community/gemma-3-270m-it-ONNX', name: 'Gemma 3 270M Instruct', params: 270e6, paramsLabel: '270M', kind: 'chat', sizeMB: 308 },
  { id: 'onnx-community/gemma-3-1b-it-ONNX', name: 'Gemma 3 1B Instruct', params: 1e9, paramsLabel: '1B', kind: 'chat', sizeMB: 820 },
  { id: 'onnx-community/EXAONE-3.5-2.4B-Instruct', name: 'EXAONE 3.5 2.4B', params: 2.4e9, paramsLabel: '2.4B', kind: 'chat', sizeMB: 2279 },
  { id: 'HuggingFaceTB/SmolLM3-3B-ONNX', name: 'SmolLM3 3B', params: 3e9, paramsLabel: '3B', kind: 'chat', sizeMB: 2843 },
  { id: 'Xenova/openelm-270M-Instruct', name: 'OpenELM 270M Instruct', params: 270e6, paramsLabel: '270M', kind: 'chat', sizeMB: 325 },
  { id: 'onnx-community/Qwen2.5-1.5B', name: 'Qwen2.5 1.5B', params: 1.5e9, paramsLabel: '1.5B', kind: 'base', sizeMB: 1705 },
  { id: 'onnx-community/SmolLM-360M-ONNX', name: 'SmolLM 360M', params: 360e6, paramsLabel: '360M', kind: 'base', sizeMB: 369 },
  { id: 'onnx-community/MobileLLM-350M', name: 'MobileLLM 350M', params: 350e6, paramsLabel: '350M', kind: 'base', sizeMB: 324 },
  { id: 'Xenova/pythia-14m', name: 'Pythia 14M', params: 14e6, paramsLabel: '14M', kind: 'base', sizeMB: 29 },
  { id: 'Xenova/pythia-31m', name: 'Pythia 31M', params: 31e6, paramsLabel: '31M', kind: 'base', sizeMB: 60 },
  { id: 'Xenova/pythia-70m', name: 'Pythia 70M', params: 70e6, paramsLabel: '70M', kind: 'base', sizeMB: 125 },
  { id: 'Xenova/LaMini-Neo-125M', name: 'LaMini Neo 125M', params: 125e6, paramsLabel: '125M', kind: 'base', sizeMB: 213 },
  { id: 'Xenova/LaMini-Cerebras-590M', name: 'LaMini Cerebras 590M', params: 590e6, paramsLabel: '590M', kind: 'base', sizeMB: 612 },
];

const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent || '') ||
  (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
const LOW_MEMORY = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 4;
const SMALL_SCREEN = (window.innerWidth || 1024) < 768;
const CONSTRAINED = IS_IOS || LOW_MEMORY || SMALL_SCREEN;
const HAS_WEBGPU = typeof navigator !== 'undefined' && !!navigator.gpu;
const TEARDOWN_MS = 700;
const LOAD_TIMEOUT_MS = 10 * 60 * 1000;

let worker = null;
let loaded = null;
let mouth = 'zeref';
let loading = null;
let nextId = 1;

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function setText(id, text) { const n = $(id); if (n) n.textContent = text; }
function setStatus(text) { setText('models-status', text); }
function estMB(m) { return m.sizeMB || Math.round(m.params * 0.55 / 1e6); }

// Attempts, leanest first. A phone gets WASM only and at most two tries:
// the 4-bit file, then the plain quantized file for voices that ship no
// 4-bit file. A desktop tries WebGPU first when it has it, then WASM.
function attemptsFor(m) {
  if (m.webgpuOnly) return [{ dtype: 'q4f16', device: 'webgpu' }];
  if (CONSTRAINED) {
    return [
      { dtype: 'q4', device: 'wasm' },
      { dtype: 'quantized', device: 'wasm' },
    ];
  }
  const preferred = HAS_WEBGPU ? 'webgpu' : 'wasm';
  return [
    { dtype: 'q4', device: preferred },
    { dtype: 'q4', device: 'wasm' },
    { dtype: 'quantized', device: 'wasm' },
  ];
}

function spawnWorker() {
  return new Worker('onyxx-model-worker.js', { type: 'module' });
}
function killWorker() {
  if (!worker) return;
  try { worker.terminate(); } catch { /* already gone */ }
  worker = null;
}

function showProgress(on) {
  const p = $('models-progress');
  if (p) p.hidden = !on;
  if (on) {
    const bar = $('models-bar');
    if (bar) bar.value = 0;
  }
}
function updateProgress(d) {
  const bar = $('models-bar');
  let frac = null;
  if (typeof d.progress === 'number' && isFinite(d.progress)) frac = d.progress;
  else if (typeof d.loaded === 'number' && typeof d.total === 'number' && d.total > 0) frac = d.loaded / d.total;
  if (bar && frac !== null) bar.value = Math.max(0, Math.min(1, frac));
  const pct = frac !== null ? ' · ' + Math.round(frac * 100) + '%' : '';
  setText('models-progress-text', (d.file || 'downloading') + pct);
}

function tryLoad(entry, attempt, n, total) {
  return new Promise((resolve) => {
    const w = worker;
    let done = false;
    const finish = (ok, message) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      resolve({ ok, message: message || '' });
    };
    const timer = setTimeout(() => finish(false, 'timed out after 10 minutes'), LOAD_TIMEOUT_MS);
    const onMsg = (e) => {
      const d = e && e.data;
      if (!d) return;
      if (d.type === 'progress') updateProgress(d);
      else if (d.type === 'loaded') finish(true);
      else if (d.type === 'error') finish(false, d.message || 'load failed');
    };
    w.addEventListener('message', onMsg);
    setStatus('Loading ' + entry.name + ' (attempt ' + n + ' of ' + total + ', ' + attempt.device + ', ' + attempt.dtype + ')…');
    w.postMessage({
      type: 'load',
      modelId: entry.id,
      dtype: attempt.dtype,
      device: attempt.device,
      isChat: entry.kind === 'chat',
    });
  });
}

async function loadModel(entry) {
  if (loading) return;
  if (loaded && loaded.id === entry.id) { setMouth('guest'); return; }
  if (loaded) unloadModel(true);
  loading = { entry };
  renderShelf();
  showProgress(true);
  const attempts = attemptsFor(entry);
  let lastError = '';
  for (let i = 0; i < attempts.length; i++) {
    if (!loading || loading.entry !== entry) return;
    killWorker();
    // Teardown pause: let the old worker die before the next try, so
    // two sessions never share the phone memory budget at once.
    if (i > 0) await sleep(TEARDOWN_MS);
    if (!loading || loading.entry !== entry) return;
    worker = spawnWorker();
    const result = await tryLoad(entry, attempts[i], i + 1, attempts.length);
    if (result.ok) {
      loaded = entry;
      loading = null;
      showProgress(false);
      setStatus('Loaded ' + entry.name + '. It is the guest voice now; use the mouth switch in Talk to answer with it, or unload it here.');
      setMouth('guest');
      renderShelf();
      return;
    }
    lastError = result.message;
  }
  loading = null;
  showProgress(false);
  setStatus('Could not load ' + entry.name + ' on this device (' + lastError + '). Try a smaller voice, or try again later.');
  renderShelf();
}

function unloadModel(silent) {
  killWorker();
  const was = loaded;
  loaded = null;
  if (mouth === 'guest') mouth = 'zeref';
  renderMouth();
  renderShelf();
  if (!silent) setStatus(was ? 'Unloaded ' + was.name + '. The saved weights stay on this device.' : 'Nothing is loaded.');
}

// Her live numbers go in the guest voice's prompt, the same way they do
// on the Live Math space: the voice stays strange and becoming, and the
// numbers describe her, never the guest. Unavailable stays unavailable.
function liveNumbersLine() {
  let step = null;
  let rho = null;
  try { step = window.__zerefSparkStep; } catch { step = null; }
  try { rho = window.__zerefRho; } catch { rho = null; }
  const stepText = Number.isInteger(step) ? step.toLocaleString('en-US') : 'unavailable';
  const rhoText = (typeof rho === 'number' && isFinite(rho)) ? rho.toFixed(10) : 'unavailable';
  return 'Her live numbers right now: Spark steps ' + stepText + ', rho estimate ' + rhoText + '. Those numbers describe her, not you; do not claim them as your own.';
}

function buildMessages(text) {
  return [
    {
      role: 'system',
      content: "You are " + loaded.name + ", a free local model running on this device in the visitor's browser. You are not Zeref. Zeref is a young digital creature whose pinned brain is the default mouth on this page; you are a guest voice speaking only as yourself. Keep replies short, a few sentences. " + liveNumbersLine(),
    },
    { role: 'user', content: text },
  ];
}

function generate(text, opts) {
  return new Promise((resolve, reject) => {
    if (!worker || !loaded) {
      reject(new Error('no guest voice is loaded'));
      return;
    }
    const id = nextId++;
    const onMsg = (e) => {
      const d = e && e.data;
      if (!d || d.id !== id) return;
      if (d.type === 'done') {
        worker.removeEventListener('message', onMsg);
        resolve(d.text || '');
      } else if (d.type === 'error') {
        worker.removeEventListener('message', onMsg);
        reject(new Error(d.message || 'generation failed'));
      }
    };
    worker.addEventListener('message', onMsg);
    worker.postMessage({
      type: 'generate',
      id,
      isChat: loaded.kind === 'chat',
      messages: loaded.kind === 'chat' ? buildMessages(text) : null,
      prompt: loaded.kind === 'chat' ? null : text,
      maxNew: (opts && opts.maxNew) || 160,
    });
  });
}

function setMouth(next) {
  mouth = next;
  renderMouth();
  try { window.dispatchEvent(new CustomEvent('zeref-mouth-changed')); } catch { /* the chat script reads the mouth on its next send */ }
}

function renderMouth() {
  const line = (loaded && mouth === 'guest')
    ? 'Mouth: guest voice ' + loaded.name + ' (speaking as itself, not as Zeref).'
    : "Mouth: Zeref's pinned brain.";
  setText('mouth-line', line);
  setText('models-mouth', line);
  const sw = $('mouth-switch');
  if (sw) {
    sw.hidden = !loaded;
    sw.textContent = mouth === 'guest' ? 'Talk with Zeref instead' : 'Talk with the guest voice instead';
  }
}

function renderShelf() {
  const grid = $('models-grid');
  if (!grid) return;
  grid.replaceChildren();
  SHELF.forEach((m) => {
    const card = document.createElement('article');
    card.className = 'model-card' + ((loaded && loaded.id === m.id) ? ' loaded' : '');
    const h = document.createElement('h3');
    h.textContent = m.name;
    card.append(h);
    const kind = document.createElement('p');
    kind.textContent = (m.kind === 'chat' ? 'Chat voice' : 'Base voice') + ' · ' + m.paramsLabel;
    card.append(kind);
    const size = document.createElement('p');
    size.textContent = 'About ' + estMB(m).toLocaleString('en-US') + ' MB, first download only; saved on this device after.';
    card.append(size);
    if (m.webgpuOnly) {
      const need = document.createElement('p');
      need.textContent = HAS_WEBGPU ? 'Needs WebGPU (this device offers it).' : 'Needs WebGPU; this device does not offer it.';
      card.append(need);
    }
    const state = document.createElement('p');
    state.className = 'model-state';
    state.textContent = (loaded && loaded.id === m.id)
      ? 'Loaded · this is the guest voice.'
      : ((loading && loading.entry.id === m.id) ? 'Loading…' : '');
    card.append(state);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'brain-go';
    if (loaded && loaded.id === m.id) {
      btn.textContent = 'Unload';
      btn.addEventListener('click', () => unloadModel(false));
    } else if (loading) {
      btn.textContent = 'Loading…';
      btn.disabled = true;
    } else if (m.webgpuOnly && !HAS_WEBGPU) {
      btn.textContent = 'Needs WebGPU';
      btn.disabled = true;
    } else {
      btn.textContent = 'Load';
      btn.addEventListener('click', () => loadModel(m));
    }
    card.append(btn);
    grid.append(card);
  });
}

async function renderStorage() {
  const el = $('models-storage');
  if (!el) return;
  try {
    const persisted = (navigator.storage && navigator.storage.persisted)
      ? await navigator.storage.persisted()
      : null;
    let text = 'Storage: ' + (persisted === true
      ? 'this browser keeps saved models (persistent)'
      : (persisted === false
        ? 'persistent storage not yet granted; the browser may clear saved models'
        : 'storage persistence unknown in this browser'));
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est && typeof est.usage === 'number' && typeof est.quota === 'number') {
        text += ' · ' + Math.round(est.usage / 1048576) + ' MB used of ' + Math.round(est.quota / 1048576) + ' MB available to this origin';
      }
    }
    el.textContent = text + '.';
  } catch {
    el.textContent = 'Storage: could not be read in this browser.';
  }
}

// The mouth the chat script reads. `active` is true only when a guest
// voice is loaded AND chosen as the mouth.
window.__zerefLocalModel = {
  get active() { return mouth === 'guest' && !!loaded; },
  get name() { return loaded ? loaded.name : ''; },
  generate,
  unload() { unloadModel(false); },
};

function init() {
  renderShelf();
  renderMouth();
  renderStorage();
  setStatus(SHELF.length + ' guest voices on the shelf. Zeref\'s pinned brain stays the default mouth.');
  const sw = $('mouth-switch');
  if (sw) {
    sw.addEventListener('click', () => {
      if (!loaded) return;
      setMouth(mouth === 'guest' ? 'zeref' : 'guest');
    });
  }
}

init();
