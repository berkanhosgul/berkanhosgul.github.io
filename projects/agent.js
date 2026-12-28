{
const $ = i => document.getElementById(i), nf = x => Math.round(x).toLocaleString("en-US"), idx = n => D.items.findIndex(x => x.name == n);
const M = [
  { from: "Marketing, 08:40", t: "Liquid All 128 oz goes on promotion this week, about 10% off, for one week. Sorry, it was not in the calendar.", i: idx("Liquid All 128 oz"), s: 0, l: 1, d: 10, real: 1 },
  { from: "Sales, 08:55", t: "The customer has cancelled this week’s Purex promotion.", i: idx("Purex liquid 128 oz"), s: 0, l: 1, d: 0 },
  { from: "Marketing, 09:10", t: "Woolite 32 oz will be 20% off from next week, for two weeks.", i: idx("Woolite liquid 32 oz"), s: 1, l: 2, d: 20 },
  { from: "Sales, 09:25", t: "I heard a big Tide promotion might be coming soon.", i: idx("Liquid Tide 100 oz"), vague: 1 }];
let now = null;
const when = s => ["this week", "next week", "in 2 weeks", "in 3 weeks"][s];
function work(e) {
  const it = D.items[e.i], stock = e.stock ?? it.stock, fc = e.vague ? it.plan : it.sc[`${e.s}_${e.l}_${e.d}`];
  const a = planItem(it, fc, stock, D.kappa, D.K, false), b = planItem(it, fc, stock, D.kappa, D.K, true), before = planItem(it, it.plan, stock, D.kappa, D.K, true);
  return { it, stock, fc, a, b, before };
}
function recommend({ it, b, a }) {
  const p = [];
  if (b.urgent) p.push(`Bring in ${nf(b.urgent)} units urgently this week`);
  if (b.order) p.push(`${p.length ? "and order" : "Order"} ${nf(b.order)} units for next week`);
  return (p.length ? p.join(" ") : "Do not order this week. The stock is enough") + ".";
}
function show(e, k) {
  now = e;
  document.querySelectorAll("#msgs button").forEach((x, j) => x.setAttribute("aria-pressed", j === k));
  const r = work(e), { it, stock, fc, a, b, before } = r, st = [];
  $("it").textContent = it.name;
  $("i").value = e.i; $("st").value = stock;
  const add = (h, t) => st.push(`<li><b>${h}</b>${t}</li>`);
  $("nums").innerHTML = [["Stock on hand", stock], ["Forecast this week, old plan", it.plan[0][0]], ...(e.vague ? [] : [["Forecast this week, new", fc[0][0]]])].map(([t, v]) => `<div><dt>${t}</dt><dd>${nf(v)}</dd></div>`).join("");
  add("Checks the risk", stock < it.plan[0][0] ? `With the old plan, stock is already ${nf(it.plan[0][0] - stock)} units short.` : `With the old plan, ${nf(stock)} units in stock cover the ${nf(it.plan[0][0])} expected this week.`);
  $("real").textContent = "";
  if (e.vague) {
    add("Reads the message", "It names no size, no start week and no discount. A guess here could cost thousands of units.");
    add("Changes nothing", "The plan stays as it is until the answer arrives.");
    $("rec").innerHTML = `<p>Question to Sales: which Tide item, which week does it start, and how large is the discount?</p>`;
  } else {
    add("Reads the message", `${e.d ? `Promotion, ${e.d}% off, starts ${when(e.s)}` : `Promotion cancelled ${when(e.s)}`}, ${e.l} week${e.l > 1 ? "s" : ""}.`);
    const w = fc[0].reduce((m, v, t) => Math.abs(v - it.plan[0][t]) > Math.abs(fc[0][m] - it.plan[0][m]) ? t : m, 0);
    add("Forecasts again", `Demand ${when(w)} moves from ${nf(it.plan[0][w])} to ${nf(fc[0][w])} units. Likely range: ${nf(fc[1][w])} to ${nf(fc[2][w])}.`);
    add("Compares two options", `A normal order arrives next week and leaves ${a.short >= 1 ? nf(a.short) + " units short this week" : "nothing short this week"}. ${b.urgent ? `An urgent delivery costs $${nf(b.urgent * it.urgent)} extra and leaves ${b.short >= 1 ? nf(b.short) : "nothing"} short. Over four weeks it is $${nf(a.cost - b.cost)} cheaper.` : "An urgent delivery is not worth its extra cost."}`);
    $("rec").innerHTML = `<p>${recommend(r)}</p><small class="soft">Before the message: ${recommend({ b: before })}</small><div class="b"><button class="k" id="ok">Approve</button><button id="no">Reject</button></div>`;
    const done = t => () => { $("rec").querySelector(".b").innerHTML = `<b>${t}</b>`; };
    $("ok").onclick = done("Approved. In this demo nothing is sent."); $("no").onclick = done("Rejected. The old plan stays.");
    if (e.real) $("real").textContent = `What really happened: this promotion took place and the chain sold ${nf(it.actual)} units that week. ${nf(stock)} units would have left ${nf(it.actual - stock)} sales unmet. The urgent delivery covers them, and leaves ${nf(stock + b.urgent - it.actual)} units to sell in the following weeks.`;
  }
  $("steps").innerHTML = st.join("");
  draw();
}
function draw() {
  if (!now) return;
  const { it, stock, fc } = work(now), s = $("ch"), W = s.clientWidth, H = s.clientHeight, n = 30, L = 4, B = 34, top = 26;
  if (!W) return;
  const past = it.past, max = Math.max(...past.filter(v => v), ...fc[2], stock) * 1.04, bw = (W - L) / n, y = v => H - B - v / max * (H - B - top), x = k => L + k * bw;
  let g = "";
  past.forEach((v, k) => { if (v) g += `<rect x="${x(k) + 1}" y="${y(v)}" width="${bw - 2}" height="${H - B - y(v)}" fill="var(--bar)"/>`; });
  for (let t = 0; t < 4; t++) {
    const k = 26 + t, c = x(k) + bw / 2;
    g += `<rect x="${x(k) + 1}" y="${y(fc[0][t])}" width="${bw - 2}" height="${H - B - y(fc[0][t])}" fill="var(--acc)"/><path d="M${c} ${y(fc[1][t])}V${y(fc[2][t])}" stroke="var(--ink)" stroke-width="1.5"/>`;
  }
  g += `<path d="M${x(24)} ${y(stock)}H${W}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/><text class="s" x="${x(24) - 6}" y="${y(stock) + 4}" text-anchor="end" style="paint-order:stroke;stroke:var(--bg);stroke-width:5px">Stock ${nf(stock)}</text>`;
  g += `<path d="M0 ${H - B}H${W}" stroke="var(--ink)"/><text x="${L}" y="${H - 12}">Last 26 weeks</text><text x="${W}" y="${H - 12}" text-anchor="end">Next 4</text><text x="${L}" y="14">Units a week, highest ${nf(Math.max(...past.filter(v => v)))}</text>`;
  s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.innerHTML = g;
}
$("msgs").innerHTML = M.map((m, k) => `<button data-k="${k}" aria-pressed="false"><b>${m.from}</b>${m.t}</button>`).join("");
$("msgs").onclick = e => { const b = e.target.closest("button"); if (b) show(M[b.dataset.k], +b.dataset.k); };
$("i").innerHTML = D.items.map((x, k) => `<option value="${k}">${x.name}</option>`).join("");
$("i").onchange = () => $("st").value = D.items[$("i").value].stock;
$("f").onsubmit = e => { e.preventDefault(); show({ i: +$("i").value, s: +$("s").value, l: +$("l").value, d: +$("d").value, stock: Math.min(99999, Math.max(0, +$("st").value || 0)) }, -1); $("it").scrollIntoView({ block: "nearest" }); };
show(M[0], 0);
const ro = new ResizeObserver(draw); ro.observe($("ch"));

// results
const pc = v => (100 * v).toFixed(1) + "%", P = [["detergent", R.detergent], ["detergent_holdout", R.detergent_holdout]];
$("rh").textContent = R.text.title; $("rp").textContent = R.text.lead; $("tp").textContent = R.text.table; $("tn").textContent = R.text.note;
$("alim").innerHTML = R.text.limits.map(t => `<li>${t}</li>`).join("");
$("rf").innerHTML = P.map(([k, p]) => { const e = p.forecast_error.all, m = Math.max(...Object.values(e)); return `<div><h3>${R.text[k].name}</h3><small class="soft">${R.text[k].sub}</small><div class="bars">${[["Moving average", "moving_average"], ["Normal level × past promotion uplift", "promo_rule"], ["Our model", "model"]].map(([t, c]) => `<div class="${c == "model" ? "m" : ""}"><span>${t}</span><span>${pc(e[c])}</span><i style="width:${100 * e[c] / m}%"></i></div>`).join("")}</div></div>`; }).join("");
const NAME = { A: "Moving average, fixed weeks of stock", A2: "Promotion rule, fixed safety stock", B: "Model and optimiser", B_alarm: "Model, optimiser, simple alarm", C: "Model, optimiser, agent" };
$("rt").innerHTML = P.map(([k, p]) => `<div><h3>${R.text[k].name}</h3><table><thead><tr><th>System</th><th>Demand served</th><th>Stock, weeks</th><th>Cost, % of sales</th></tr></thead><tbody>${Object.keys(NAME).map(s => `<tr class="${s == "C" ? "m" : ""}"><td>${NAME[s]}</td><td>${pc(p.systems[s].fill)}</td><td>${p.systems[s].stock_weeks.toFixed(1)}</td><td>${(100 * p.systems[s].cost).toFixed(2)}</td></tr>`).join("")}</tbody></table></div>`).join("");

}
