// The calculations behind the tools. The same formulas as the Python code in the repositories.
const pdf = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function cdf(z) { // Abramowitz and Stegun 7.1.26, error below 1.5e-7
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + .3275911 * x), e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x);
  return z < 0 ? (1 - e) / 2 : (1 + e) / 2;
}
function kForFill(fill, demand, sigma) { // safety factor whose expected shortage per week is (1 - fill) x demand
  const target = (1 - fill) * demand / Math.max(sigma, 1e-9); let lo = -2, hi = 5;
  for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2, loss = pdf(k) - k * (1 - cdf(k)); if (loss > target) lo = k; else hi = k; }
  return hi;
}
function policy(mean, sd, lead, leadSd, fill) {
  const s = Math.sqrt((lead + 1) * sd * sd + mean * mean * leadSd * leadSd), safety = Math.max(0, kForFill(fill, mean, s) * s);
  return { sigma: s, safety, level: mean * (lead + 1) + safety };
}
function rng(seed) { let a = seed >>> 0; const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }
function simulateStock(level, mean, sd, lead, leadSd, weeks, seed) { // weekly review, order up to the level, lost sales
  const n = rng(seed), m = rng(seed + 7919), pipe = new Float64Array(weeks + 60); let on = level, served = 0, demand = 0, sum = 0; const path = [];
  for (let w = 0; w < weeks; w++) {
    on += pipe[w]; pipe[w] = 0;
    const d = Math.max(0, mean + sd * n()), s = Math.min(on, d); on -= s; served += s; demand += d; sum += on; path.push([on, d - s]);
    let open = 0; for (let k = w + 1; k < pipe.length; k++) open += pipe[k];
    pipe[w + 1 + Math.min(55, Math.max(1, Math.round(lead + leadSd * m())))] += Math.max(0, level - on - open);
  }
  return { fill: demand ? served / demand : 1, stock: sum / weeks, path };
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const SIMPLE = { // y: history up to today. h: weeks ahead
  "Last value": (y) => y.at(-1), "Four-week average": y => mean(y.slice(-4)),
  "Smoothing with half trend": (y, h) => { let best = null; for (let a = .05; a < 1; a += .05) { let l = y[0], e = 0; for (let t = 1; t < y.length; t++) { e = .98 * e + Math.abs(y[t] - l); l += a * (y[t] - l); } if (!best || e < best[0]) best = [e, l]; } const d = y.slice(-53); return Math.max(0, best[1] + h / 2 * (d.at(-1) - d[0]) / Math.max(1, d.length - 1)); },
  "Same week last year": (y, h) => y.length >= 52 ? y[y.length - 53 + h] : NaN,
  "Last year adjusted for growth": (y, h) => y.length >= 57 ? y[y.length - 53 + h] * Math.min(5, Math.max(.2, mean(y.slice(-4)) / Math.max(1e-9, mean(y.slice(-56, -52))))) : NaN };
function backtest(y, H = 4) { // every forecast uses only the weeks before it
  const first = Math.max(12, y.length - 26 - H + 1), out = [];
  for (const [name, f] of Object.entries(SIMPLE)) {
    let e = 0, s = 0, b = 0, ok = true;
    for (let t = first; t + H <= y.length; t++) { const v = f(y.slice(0, t), H), a = y[t + H - 1]; if (!isFinite(v)) { ok = false; break; } e += Math.abs(v - a); b += v - a; s += a; }
    if (ok && s > 0) out.push({ name, error: 100 * e / s, bias: 100 * b / s, next: [1, 2, 3, 4].map(h => f(y, h)) });
  }
  return { tests: y.length - H - first + 1, methods: out.sort((a, b) => a.error - b.error) };
}
function protect(items, days, budget, rule) { // items: [name, unit cost, products, spend a day, lead time, exposure]. Items that no longer fit are skipped
  const key = rule == "spend" ? i => i[3] : i => i[5] / i[3], order = [...items].sort((a, b) => key(b) - key(a)), total = items.reduce((s, i) => s + i[5], 0);
  let left = budget, got = 0; const take = [];
  for (const i of order) { const c = i[3] * days * .25; if (c <= left + 1e-9) { left -= c; got += i[5]; take.push(i); } }
  return { covered: got / total, take, spent: budget - left };
}
if (typeof module !== "undefined") module.exports = { cdf, kForFill, policy, simulateStock, backtest, protect, SIMPLE };
