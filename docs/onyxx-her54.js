const RECEIPT_URL = "https://raw.githubusercontent.com/NavisWORLD/The-beast-box-/emeth/phase2-her54-sensorium/live/zeref_pin_weights.json";
const POLL_MS = 30000;
const FRESH_MS = 10 * 60 * 1000;
let lastReceipt = null;

const el = (id) => document.getElementById(id);
const fmt = (v, digits = 5) => Number.isFinite(Number(v)) ? Number(v).toFixed(digits) : "Unavailable";
const setText = (id, value) => { el(id).textContent = value; };

function drawBars(values) {
  const root = el("polarity-bars");
  root.replaceChildren();
  if (!Array.isArray(values) || values.length !== 8 || values.some(v => !Number.isFinite(Number(v)))) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No verified eight-entity polarity snapshot.";
    root.append(empty);
    return;
  }
  const scale = Math.max(1, ...values.map(v => Math.abs(Number(v))));
  values.forEach((value, index) => {
    const v = Number(value);
    const bar = document.createElement("div");
    bar.className = "bar";
    const valueLabel = document.createElement("span");
    valueLabel.className = "bar-value";
    valueLabel.textContent = v.toFixed(3);
    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill" + (v < 0 ? " negative" : "");
    fill.style.height = Math.round(Math.abs(v) / scale * 100) + "%";
    track.append(fill);
    const label = document.createElement("span");
    label.className = "bar-label";
    label.textContent = "E" + (index + 1);
    bar.append(valueLabel, track, label);
    root.append(bar);
  });
}

function render(data, networkFailure = false) {
  const m = data.measurement || {};
  const phase = data.phase2 || {};
  drawBars(m.polarity_snapshot_8);
  setText("energy", fmt(m.energy_delta));
  setText("energy-detail", "Last mean " + fmt(m.energy_last_500_mean) + " | limit " + fmt(m.energy_gate_limit, 2));
  setText("breathing", fmt(m.breathing_last_1000_mean));
  setText("h54", fmt(m.H54_final));
  setText("h8", fmt(m.H8_final));
  setText("condition", fmt(m.condition54_max_abs));
  setText("gates", phase.status === "PASS" ? "6 / 6 PASS" : "Not verified");\n  const matrix = phase.python_matrix;\n  if (matrix && typeof matrix === "object" && ["3.10", "3.11", "3.12"].every(v => matrix[v] && matrix[v].conclusion === "success")) {\n    setText("matrix", "3 versions PASS");\n    setText("matrix-detail", ["3.10", "3.11", "3.12"].map(v => v + ": " + matrix[v].passed + " passed").join(" | "));\n  } else {\n    setText("matrix", "Not verified");\n    setText("matrix-detail", "Separate Product CI matrix receipt required");\n  }
  if (data.run_url) {
    const a = document.createElement("a");
    a.href = data.run_url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = data.run_id || "Unavailable";
    el("run").replaceChildren(a);
  } else setText("run", data.run_id || "Unavailable");
  setText("commit", data.commit || "Unavailable");
  setText("timestamp", data.generated_at_utc || "Unavailable");
  setText("source", data.source || "Unavailable");
  setText("receipt-status", data.title || "HER54 receipt loaded");
  const age = Date.now() - Date.parse(data.generated_at_utc || "");
  const fresh = !networkFailure && Number.isFinite(age) && age >= 0 && age < FRESH_MS;
  el("fresh-dot").className = "dot " + (fresh ? "fresh" : "offline");
  setText("fresh-label", fresh ? "RECEIPT FRESH · " + Math.floor(age / 1000) + "s old" : "OFFLINE - last known receipt");
  setText("offline-note", fresh ? "Receipt timestamp is within the 10 minute freshness window. Values are static measurements, not animated." : "OFFLINE - last known receipt. Timestamp is outside the freshness window. No simulated motion or fabricated values are shown.");
}

async function poll() {
  try {
    const response = await fetch(RECEIPT_URL, {cache: "no-store"});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (data.schema !== "onyxx-her54-receipt/v1") throw new Error("Unexpected receipt schema");
    lastReceipt = data;
    render(data);
  } catch {
    el("fresh-dot").className = "dot offline";
    setText("fresh-label", "OFFLINE - last known receipt");
    setText("offline-note", "OFFLINE - last known receipt. Network or receipt validation failed. No simulated motion or fabricated values are shown.");
    if (lastReceipt) render(lastReceipt, true);
    else setText("receipt-status", "No receipt available yet.");
  }
}

poll();
setInterval(poll, POLL_MS);
