// Same cost as agentic_fmcg/inventory.py, for one item: tries every pattern of order weeks and keeps the cheapest.
// Lead time one week: what is ordered in week t lands in week t+1. Only an urgent delivery lands this week.
function planItem(it, fc, stock, kappa, K, urgentAllowed) {
  const T = 4, [m, lo, hi] = fc, sd = m.map((_, t) => (hi[t] - lo[t]) / 2.56);
  const ss = m.map((_, t) => t == 0 ? it.z * Math.max(0, hi[0] - m[0]) / 1.28 : kappa * Math.hypot(sd[t], sd[Math.min(t + 1, T - 1)]) / Math.SQRT2 + it.floor + (it.early ? m[Math.min(t + 1, T - 1)] : 0));
  const run = (E, Q) => {
    let I = stock + E, cost = E * it.urgent, short0 = 0, S = [];
    for (let t = 0; t < T; t++) {
      if (t) I += Q[t - 1];
      const B = Math.max(0, m[t] - I);
      I = Math.max(0, I - m[t]);
      if (!t) short0 = B;
      S.push(I);
      cost += it.h * I + it.p * B + it.p * .25 * Math.max(0, ss[t] - I) + (Q[t] > 0 ? K : 0);
    }
    return { cost, short: short0, stock: S };
  };
  const E0 = urgentAllowed ? [0, Math.max(0, m[0] - stock), Math.max(0, m[0] + ss[0] - stock)] : [0];
  let best = null;
  for (const E of E0) for (let y = 0; y < 8; y++) for (let f = 0; f < 27; f++) {
    const Q = [0, 0, 0, 0], mode = [f % 3, (f / 3 | 0) % 3, f / 9 | 0];
    let I = Math.max(0, stock + E - m[0]);
    for (let t = 1; t < T; t++) {
      if (y >> (t - 1) & 1) {
        let end = t; while (end + 1 < T && !(y >> end & 1)) end++;
        // enough to reach the demand (mode 0) or the safety stock (mode 1: end of cover, 2: every week) until the next order
        let need = 0, cum = 0;
        for (let k = t; k <= end; k++) { cum += m[k]; if (mode[t - 1] == 2) need = Math.max(need, cum + ss[k]); }
        if (mode[t - 1] < 2) need = cum + (mode[t - 1] ? ss[end] : 0);
        Q[t - 1] = Math.max(it.moq, need - I);
      }
      I = Math.max(0, I + Q[t - 1] - m[t]);
    }
    const r = run(E, Q);
    if (!best || r.cost < best.cost - 1e-9) best = { ...r, urgent: Math.round(E), order: Math.round(Q[0]), Q };
  }
  return best;
}
if (typeof module !== "undefined") module.exports = { planItem };
