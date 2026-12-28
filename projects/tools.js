{
const $ = i => document.getElementById(i), n0 = x => Math.round(x).toLocaleString("en-US"), n1 = x => x.toFixed(1), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const usd = v => v >= 1e6 ? `$${(v / 1e6).toFixed(1)} million` : v >= 1e4 ? `$${n0(v / 1e3)},000` : `$${n0(v)}`;
const nums = a => a.map(([t, v, m]) => `<div${m ? ' class="m"' : ""}><dt>${t}</dt><dd>${v}</dd></div>`).join("");
const bars = (rows, fmt, hot) => { const m = Math.max(...rows.map(r => r[1])); return rows.map(([t, v]) => `<div class="${t == hot ? "m" : ""}"><span>${t}</span><span>${fmt(v)}</span><i style="width:${100 * v / m}%"></i></div>`).join(""); };
const key = a => a.map(([t, c, d]) => `<li><i style="border-color:${c};border-top-style:${d || "solid"}"></i>${t}</li>`).join("");
const INK = "var(--ink)", ACC = "var(--acc)", GREY = "var(--soft)";
const NAMES = { LightGBM: "Machine learning model", "Theta (smoothing with half trend)": "Smoothing with half trend", "Average of model and Theta": "Average of model and smoothing" }, nm = k => NAMES[k] || k;

// tooltips
const tip = $("tip"), show = (e, t) => { tip.hidden = false; tip.textContent = t; const r = tip.getBoundingClientRect(); tip.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, e.clientX + 14)) + "px"; tip.style.top = Math.max(6, e.clientY - r.height - 12) + "px"; }, hide = () => { tip.hidden = true; };

// line chart: series = [{v, c, w, d}], labels for x, tooltip text for one index
function lines(svg, series, { lab, text, zero, marks = [], fmt = n0 }) {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
  const all = series.flatMap(s => s.v), hi = Math.max(...all) * 1.03, lo = zero ? 0 : Math.max(0, Math.min(...all) - .25 * (hi - Math.min(...all))), n = series[0].v.length, L = 4, B = 26, T = 24;
  const x = i => L + i / (n - 1) * (W - 2 * L), y = v => H - B - (v - lo) / (hi - lo) * (H - B - T);
  let g = "";
  for (const q of [0, .5, 1]) { const v = lo + q * (hi / 1.03 - lo); g += `<path d="M0 ${y(v)}H${W}" stroke="${q ? "var(--line)" : INK}"/>`; }
  for (const i of marks) g += `<rect x="${x(i) - Math.max(2, W / n / 2)}" y="${T}" width="${Math.max(4, W / n)}" height="${H - B - T}" fill="${ACC}" opacity=".28"/>`;
  for (const s of series) g += `<path d="M${s.v.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}" fill="none" stroke="${s.c}" stroke-width="${s.w || 2}" stroke-dasharray="${s.d || ""}" stroke-linejoin="round"/>`;
  for (const q of [0, .5, 1]) { const v = lo + q * (hi / 1.03 - lo); g += `<text class="o" x="${L}" y="${y(v) - 5}">${fmt(v)}</text>`; }
  g += `<text x="${L}" y="${H - 6}">${esc(lab(0))}</text><text x="${W - L}" y="${H - 6}" text-anchor="end">${esc(lab(n - 1))}</text><path class="cur" d="" stroke="${INK}"/>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g;
  svg.onpointermove = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left - L) / (W - 2 * L) * (n - 1)))); svg.querySelector(".cur").setAttribute("d", `M${x(i)} ${T}V${H - B}`); show(e, text(i)); };
  svg.onpointerleave = () => { svg.querySelector(".cur")?.setAttribute("d", ""); hide(); };
}

// forecast
const T = FC.turkey, best = T.best_simple, day = s => new Date(s + "T00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
$("fl").textContent = `On Turkish card spending, the model’s error is ${Math.round(T.against_best_simple[0])}% lower than the best of five simple methods. On store sales in Ecuador it is ${Math.round(FC.ecuador.against_best_simple[0])}% lower.`;
$("fs").innerHTML = Object.keys(FC.weekly).sort().map(k => `<option${k == "Health and cosmetics" ? " selected" : ""}>${k}</option>`).join("");
$("fk").innerHTML = key([["Actual", INK], ["Machine learning model", ACC], [best, GREY, "dashed"]]);
function forecast() {
  const k = $("fs").value, n = +$("fp").value, [w, a, m, s, l] = FC.weekly[k].map(v => v.slice(-n)), err = f => 100 * f.reduce((t, v, i) => t + Math.abs(v - a[i]), 0) / a.reduce((x, y) => x + y, 0), bias = f => 100 * (f.reduce((x, y) => x + y, 0) / a.reduce((x, y) => x + y, 0) - 1), sg = v => (v >= .05 ? "+" : v <= -.05 ? "−" : "") + Math.abs(v).toFixed(1) + "%";
  $("fn").innerHTML = nums([["Error, model", n1(err(m)) + "%", 1], ["Error, last year adjusted", n1(err(s)) + "%"], ["Error, last value", n1(err(l)) + "%"], ["Bias, model", sg(bias(m))]]);
  lines($("fc"), [{ v: s, c: GREY, d: "4 4", w: 1.6 }, { v: m, c: ACC, w: 2.6 }, { v: a, c: INK, w: 2 }], { lab: i => day(w[i]), fmt: v => n0(v) + " million TL", text: i => `Week of ${day(w[i])}\nActual ${n0(a[i])}\nModel ${n0(m[i])}\nSimple method ${n0(s[i])}` });
  const o = err(l) < err(s) ? [err(l), "the last known value"] : [err(s), "last year adjusted for growth"], d = o[0] - err(m), b = bias(m);
  $("fy").textContent = `${Math.abs(d) < .1 ? `Here the model is only as good as ${o[1]}.` : d > 0 ? `The model is better here: ${n1(d)} points less error than ${o[1]}.` : `A simple method is better here: ${o[1]} has ${n1(-d)} points less error. A planner should keep it for this sector.`} ${Math.abs(b) > 5 ? `The model forecasts ${b > 0 ? "too much" : "too little"} on average, so it needs a correction.` : "The model has little bias."}`;
}
$("fs").onchange = $("fp").onchange = forecast;
$("fr").textContent = `The first bar chart covers ${T.weeks} weeks and ${T.series} sectors, the second ${FC.ecuador.weeks} weeks and ${FC.ecuador.series} pairs of store and product family. Against the best simple method the gain is ${T.against_best_simple[0]}% in Türkiye (90% range ${T.against_best_simple[1]} to ${T.against_best_simple[2]}%) and ${FC.ecuador.against_best_simple[0]}% in Ecuador (${FC.ecuador.against_best_simple[1]} to ${FC.ecuador.against_best_simple[2]}%). The model wins in ${T.groups_better_than_best_simple} of ${Object.keys(T.by_group).length} Turkish sectors and in all ${FC.ecuador.groups_better_than_best_simple} product families.`;
$("fb").innerHTML = [["turkey", "Türkiye, card spending"], ["ecuador", "Ecuador, consumer goods in 54 stores"]].map(([c, t]) => `<div><h3>${t}</h3><small class="soft">Forecast error, four weeks ahead</small><div class="bars">${bars(Object.entries(FC[c].methods).filter(([k]) => !k.startsWith("Average")).map(([k, v]) => [nm(k), v.error]).sort((a, b) => a[1] - b[1]), v => n1(v) + "%", nm("LightGBM"))}</div></div>`).join("");
const example = () => { const r = rng(5); return Array.from({ length: 104 }, (_, t) => Math.round(1200 + 3 * t + 260 * Math.sin(2 * Math.PI * (t + 8) / 52) + 70 * r() + (t % 13 == 6 ? 520 : 0))).join("\n"); };
function own() {
  const lines_ = $("ot").value.split(/[\n;\t]+|,\s+|\s+/).map(s => s.trim()).filter(Boolean), y = lines_.map(s => +(/^-?\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, "") : s.replace(",", "."))), bad = y.findIndex(v => !isFinite(v) || v < 0);
  if (bad >= 0) return $("or").innerHTML = `<p>“${esc(lines_[bad].slice(0, 30))}” is not a sales number. Remove it and try again.</p>`;
  if (y.length < 24) return $("or").innerHTML = `<p>${y.length} weeks found. The test needs at least 24, and 60 or more to compare with last year.</p>`;
  const r = backtest(y.slice(-520)); if (!r.methods.length) return $("or").innerHTML = "<p>There are no sales in the test weeks, so the error cannot be calculated.</p>";
  const b = r.methods[0];
  $("or").innerHTML = `<h3>${esc(b.name)} works best on your sales</h3><p style="margin-top:6px">Next four weeks: <b>${b.next.map(n0).join(", ")}</b></p><div class="scroll"><table><thead><tr><th>Method</th><th>Error</th><th>Bias</th></tr></thead><tbody>${r.methods.map((m, i) => `<tr${i ? "" : ' class="m"'}><td>${m.name}</td><td>${n1(m.error)}%</td><td>${m.bias > 0 ? "+" : ""}${n1(m.bias)}%</td></tr>`).join("")}</tbody></table></div><p style="margin-top:10px"><small class="soft">Tested on your last ${r.tests} weeks, four weeks ahead. If the forecast you use today has a higher error than the best line here, it costs you effort without adding accuracy.</small></p>`;
}
$("og").onclick = own; $("oe").onclick = () => { $("ot").value = example(); own(); };
$("or").innerHTML = `<p class="soft">The result appears here.</p>`;

// stock
const slider = (box, defs, run) => { $(box).insertAdjacentHTML("beforeend", defs.map(([id, t, a, b, s, v]) => `<label for="${id}"><span>${t}<output id="${id}o"></output></span><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`).join("")); const f = () => { defs.forEach(d => $(d[0] + "o").textContent = d[6](+$(d[0]).value)); run(); }; defs.forEach(d => $(d[0]).oninput = f); return f; };
const V = IN.value.cases, vr = V.reliable, vu = V.unreliable, span = b => { const a = [vr, vu].flatMap(c => Object.values(c).map(x => x["LightGBM needs less stock than, %"][b][0])); return [Math.round(Math.min(...a)), Math.round(Math.max(...a))]; }, sw = span("same weeks for every item"), lv = span("last value");
$("sl").textContent = `On real store demand, stock that follows a good forecast served customers as well as the best “same weeks for every item” rule with ${sw[0]}% to ${sw[1]}% less stock. Try the calculation for one item first.`;
const stock = slider("sf", [["s1", "Average demand a week", 100, 5000, 100, 1000, n0], ["s2", "Demand varies by", 5, 100, 5, 35, v => v + "%"], ["s3", "Lead time", 1, 8, 1, 2, v => v + (v > 1 ? " weeks" : " week")], ["s4", "Deliveries early or late by", 0, 2, .1, .5, v => v.toFixed(1) + " weeks"], ["s5", "Share of demand to serve", 90, 99.5, .5, 98, v => v.toFixed(1) + "%"], ["s6", "Your rule today", 1, 12, .5, 4, v => v + " weeks of stock"]], () => {
  const [m, cv, L, ls, f, c] = [1, 2, 3, 4, 5, 6].map(i => +$("s" + i).value), sd = m * cv / 100, p = policy(m, sd, L, ls, f / 100), run = lev => { let F = 0, S = 0, k = 30, r; for (let i = 0; i < k; i++) { r = simulateStock(lev, m, sd, L, ls, 52, 40 + i); F += r.fill / k; S += r.stock / k; } return [F, S, simulateStock(lev, m, sd, L, ls, 52, 40)]; }, a = run(p.level), b = run(m * c);
  $("sn").innerHTML = nums([["Order up to", n0(p.level), 1], ["of which safety stock", n0(p.safety)], ["In weeks of demand", n1(p.level / m)], ["Demand served, simulated", (100 * a[0]).toFixed(1) + "%"]]);
  lines($("sc"), [{ v: b[2].path.map(x => x[0]), c: GREY, d: "4 4", w: 1.6 }, { v: a[2].path.map(x => x[0]), c: ACC, w: 2.6 }], { zero: 1, lab: i => "Week " + (i + 1), text: i => `Week ${i + 1}\nCalculated level: ${n0(a[2].path[i][0])} in stock, ${n0(a[2].path[i][1])} short\nYour rule: ${n0(b[2].path[i][0])} in stock, ${n0(b[2].path[i][1])} short` });
  const less = 100 * (1 - a[1] / b[1]);
  $("sy").textContent = `Your rule of ${c} weeks serves ${(100 * b[0]).toFixed(1)}% of demand with ${n0(b[1])} units in stock on average. The calculated level serves ${(100 * a[0]).toFixed(1)}% with ${n0(a[1])}. ${b[0] < a[0] - .005 ? "Your rule holds too little stock for this item." : less > 3 ? `That is ${n0(less)}% less stock.` : less < -3 ? "Your rule already holds less stock for nearly the same service." : "The two are about the same."}`;
});
$("sk").innerHTML = key([["Stock at the end of the week, calculated level", ACC], ["Your rule", GREY, "dashed"]]);
const RL = { "same weeks for every item": "Same weeks for every item", "fixed level, own variability": "Fixed level, safety stock per item", "last value": "Follows the last known value", Theta: "Follows a smoothing forecast", LightGBM: "Follows the machine learning forecast" };
const rows = c => Object.entries(RL).map(([k, t]) => [t, c["weeks of stock"][k]]).sort((a, b) => a[1] - b[1]);
$("rx").textContent = `One year, ${IN.value.pairs} pairs of store and product family, average lead time of two weeks. Every rule is tuned to serve the same share of demand, so only the stock differs.`;
function rules() { const c = V[$("rt2").value][$("rt1").value], g = c["LightGBM needs less stock than, %"]["same weeks for every item"]; $("rb").innerHTML = bars(rows(c), v => v.toFixed(2) + " weeks", RL.LightGBM); $("ry").innerHTML = `<b>${n1(g[0])}% less stock</b> than the best same-weeks rule (90% range ${n1(g[1])} to ${n1(g[2])}%). A weak forecast or a safety stock formula alone brings little or nothing.`; }
$("rt1").onchange = $("rt2").onchange = rules; rules();
const RC = Object.values(IN.robust.cases).flatMap(c => Object.values(c).map(x => x["one target against target by class, %"][0])), yr = Object.values(IN.robust["each year at 98%, one target against same weeks, %"]["1 week, reliable"]);
$("sm").innerHTML = [`Product classes (ABC and XYZ) with their own service targets did not help. One target for all items needed the same stock or up to ${Math.round(Math.max(...RC))}% less.`, `The gain from a safety stock formula alone depends on the year. Over three test years it saved ${Math.round(yr[0])}% in the year of the earthquake and ${Math.round(yr[1])}% in the next, and needed ${Math.round(-yr[2])}% more in the calm one.`, "The data has no stock, price or lead time. Lead times are assumed and stock is counted in units.", "Distances are straight lines, and the cost of a warehouse is not included. The map shows where, not how many."].map(t => `<li>${t}</li>`).join("");
function map(n) {
  document.querySelectorAll("#mp button").forEach((b, i) => b.setAttribute("aria-pressed", i + 1 == n));
  const p = IN.plans[n - 1], s = $("map"), W = s.clientWidth, H = s.clientHeight, C = IN.city; $("mn").innerHTML = nums([["Average distance per unit", n0(p.km) + " km", 1], ["Less than with one", n0(100 * (1 - p.km / IN.plans[0].km)) + "%"]]); $("my").textContent = `Best ${n > 1 ? "cities" : "city"}: ${p.sites.join(", ")}.`; if (!W) return;
  const la = Object.values(C).map(c => c[0]), lo = Object.values(C).map(c => c[1]), k = Math.min((W - 90) / (Math.max(...lo) - Math.min(...lo)), (H - 60) / (Math.max(...la) - Math.min(...la))), X = c => W / 2 + (C[c][1] - (Math.max(...lo) + Math.min(...lo)) / 2) * k, Y = c => H / 2 - (C[c][0] - (Math.max(...la) + Math.min(...la)) / 2) * k;
  let g = Object.keys(C).map(c => `<path d="M${X(c)} ${Y(c)}L${X(p.to[c])} ${Y(p.to[c])}" stroke="var(--bar)" stroke-width="1.5"/>`).join("");
  g += Object.keys(C).sort((a, b) => C[b][2] - C[a][2]).map(c => `<circle data-c="${c}" cx="${X(c)}" cy="${Y(c)}" r="${4 + 34 * Math.sqrt(C[c][2])}" fill="${p.sites.includes(c) ? ACC : INK}" stroke="var(--bg)" stroke-width="2"/>`).join("");
  g += p.sites.map(c => `<text class="k o" x="${X(c)}" y="${Y(c) - 10 - 34 * Math.sqrt(C[c][2])}" text-anchor="middle">${c}</text>`).join("");
  s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.innerHTML = g; s.onpointermove = e => { const c = e.target.dataset?.c; c ? show(e, `${c}\n${n1(100 * C[c][2])}% of demand\nserved from ${p.to[c]}`) : hide(); }; s.onpointerleave = hide;
}
let mapN = 2; $("mp").innerHTML = IN.plans.map((_, i) => `<button>${i + 1}</button>`).join(""); $("mp").onclick = e => { const b = e.target.closest("button"); if (b) map(mapN = +b.textContent); };

// supply risk
const RB = RS.robust, cases = Object.entries(RB.cases), cv = (c, r) => 100 * c[r]["covered with 25% of the cost"], hard = RB.cases["outage as long as the lead time, large differences"];
$("kl").textContent = `In ${RB["cheap but critical items"].chains} of ${RB.chains} real supply chains, an item with less than 5% of the spend can stop at least half of the product value. A list sorted by spend hides it.`;
$("kf").innerHTML = `<label>Real supply chain<select id="k0">${RS.chains.map((c, i) => `<option value="${i}">${c.name}</option>`).join("")}</select></label>`;
let kd = null;
const risk = slider("kf", [["k1", "One item is missing for", 5, 60, 5, 20, v => v + " working days"], ["k2", "Budget for protection", 0, 100, 5, 25, v => v + "% of full cost"]], () => {
  const c = RS.chains[$("k0").value], days = +$("k1").value, full = c.items.reduce((s, i) => s + i[3] * days * .25, 0), B = full * $("k2").value / 100, a = protect(c.items, days, B, "exposure"), b = protect(c.items, days, B, "spend"), tot = c.items.reduce((s, i) => s + i[3], 0), top = [...c.items].sort((x, y) => y[5] - x[5] || x[3] - y[3]);
  $("kn").innerHTML = nums([["Worst single outage", usd(top[0][5] * c.value * days)], ["Budget a year", usd(B)], ["Risk covered, exposure per money first", n0(100 * a.covered) + "%", 1], ["Risk covered, largest spend first", n0(100 * b.covered) + "%"]]);
  $("ky").innerHTML = `Item ${esc(top[0][0].replace("Part_", ""))} costs <b>$${top[0][1].toFixed(2)}</b> and ${top[0][2] == c.products ? `all ${c.products} products need it` : `${top[0][2]} of ${c.products} products need it`}. If it is missing for ${days} days, <b>${usd(top[0][5] * c.value * days)}</b> of product cannot be made. Keeping ${days} days of it in stock costs about ${usd(top[0][3] * days * .25)} a year.`;
  $("kt").innerHTML = `<thead><tr><th>Item</th><th>Unit cost</th><th>Lead time, days</th><th>Share of spend</th><th>Product value stopped</th><th>Protected</th></tr></thead><tbody>${top.slice(0, 8).map(i => `<tr><td>${esc(i[0].replace("Part_", "Item "))}</td><td>$${i[1].toFixed(2)}</td><td>${n0(i[4])}</td><td>${(100 * i[3] / tot).toFixed(1)}%</td><td>${n0(100 * i[5])}%</td><td>${a.take.includes(i) ? "Yes" : "No"}</td></tr>`).join("")}</tbody>`;
  kd = { c, a, tot, days };
  const s = $("kc"), W = s.clientWidth, H = s.clientHeight; if (!W) return; const L = 44, Bm = 40, Tm = 14, lx = v => Math.log10(Math.max(1e-5, v)), x = v => L + (lx(v) + 5) / 5 * (W - L - 12), y = v => H - Bm - v * (H - Bm - Tm);
  let g = [0, .5, 1].map(v => `<path d="M${L} ${y(v)}H${W}" stroke="${v ? "var(--line)" : INK}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${100 * v}%</text>`).join("") + [[1e-4, "0.01%"], [1e-3, "0.1%"], [1e-2, "1%"], [.1, "10%"], [1, "100%"]].map(([v, t]) => `<text x="${x(v)}" y="${H - 22}" text-anchor="${v == 1 ? "end" : "middle"}">${t}</text>`).join("") + `<text x="${L}" y="${H - 4}">Share of buying cost</text><text class="k o" x="${L + 4}" y="${y(1) + 18}">Product value stopped</text>`;
  g += c.items.map((i, k) => `<circle data-k="${k}" cx="${x(i[3] / tot)}" cy="${y(i[5])}" r="6" fill="${a.take.includes(i) ? ACC : "var(--bar)"}" stroke="var(--bg)" stroke-width="1.5"/>`).join("");
  s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.innerHTML = g; s.onpointermove = e => { const k = e.target.dataset?.k; if (k == null) return hide(); const i = c.items[k]; show(e, `${i[0].replace("Part_", "Item ")}\nUnit cost $${i[1].toFixed(2)}, ${(100 * i[3] / tot).toFixed(2)}% of spend\nStops ${n0(100 * i[5])}% of product value\n${i[2]} products, lead time ${n0(i[4])} days`); }; s.onpointerleave = hide;
});
$("k0").onchange = risk;
$("kx").textContent = `The tool treats every item as equally likely to fail. The test below drops that: failure rates differ a lot between items, and each outage lasts as long as the item’s own lead time. The planner does not know the rates. With a quarter of the full budget, the ranking still covers ${n0(cv(hard, "exposure per money"))}% of the risk, against ${n0(cv(hard, "largest spend first"))}% for a list sorted by spend. Knowing every failure rate in advance would raise it to ${n0(cv(hard, "best possible, failure rates known"))}%.`;
$("kb").innerHTML = [["same outage for every item, every item fails equally often", "Every item alike"], ["outage as long as the lead time, large differences", "Different failure rates and lead times"]].map(([k, t]) => `<div><h3>${t}</h3><small class="soft">Risk covered with 25% of the budget, median of ${RB.chains} chains</small><div class="bars">${bars([["Exposure per money first", "exposure per money"], ["Most products first", "most products first"], ["Largest spend first", "largest spend first"]].map(([n, r]) => [n, cv(RB.cases[k], r)]), v => n0(v) + "%", "Exposure per money first")}</div></div>`).join("");

// agent, other assumptions
const AS = { "": "As in the pilot", _service1: "A lost sale costs only its margin", _service5: "A lost sale costs five margins", _urgent25: "Urgent delivery costs 25% extra", _calm: "No late orders, complete calendar", _rough: "Twice as many late orders and surprises" }, gain = (x, o) => 100 * (1 - x.cost.C / x.cost[o]), all = Object.values(AG).flatMap(g => Object.values(g)), sgn = v => Math.abs(v) < .5 ? "0%" : `${v > 0 ? "−" : "+"}${Math.abs(v).toFixed(0)}%`;
$("ax").textContent = `Six sets of assumptions, each system tuned again for each of them. The table shows the cost of planning with the agent, compared with the same system without it, with a simple alarm, and with a promotion rule and fixed safety stock. It is cheaper than the system without an agent in ${all.filter(x => gain(x, "B") > .5).length} of ${all.length} cases, and cheaper than the simple alarm in ${all.filter(x => gain(x, "B_alarm") > .5).length}.`;
$("ab").innerHTML = [["detergent", "Pilot 1: 20 detergents"], ["detergent_holdout", "Pilot 2: 20 other detergents"]].map(([k, t]) => `<div><h3>${t}</h3><div class="scroll"><table><thead><tr><th>Assumption</th><th>No agent</th><th>Simple alarm</th><th>Promotion rule</th></tr></thead><tbody>${Object.entries(AS).filter(([a]) => AG[k][a]).map(([a, n]) => `<tr><td>${n}</td>${["B", "B_alarm", "A2"].map(o => `<td>${sgn(gain(AG[k][a], o))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`).join("");

// home
$("wb").innerHTML = bars(rows(vr["98.0%"]), v => v.toFixed(2) + " weeks", RL.LightGBM);
$("worth").textContent = `The projects connect here. I let the stock level of ${IN.value.pairs} pairs of store and product family follow different forecasts for a year. The machine learning forecast has ${Math.round(FC.ecuador.against_last_value[0])}% less error than the last known value, and it needs ${lv[0]}% to ${lv[1]}% less stock to serve the same demand.`;
$("wn").textContent = "Average weeks of stock needed to serve 98% of demand. Real demand, assumed lead time of two weeks.";
const spark = (h) => `<svg viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true">${h}</svg>`, sp = (v, lo, hi) => "M" + v.map((x, i) => `${(i / (v.length - 1) * 300).toFixed(1)} ${(104 - (x - lo) / (hi - lo) * 98).toFixed(1)}`).join("L");
const wk = FC.weekly["Clothing and accessories"].map(v => v.slice(-70)), al = [...wk[1], ...wk[2]], lo = Math.min(...al), hi = Math.max(...al), det = RS.chains[0], dt = det.items.reduce((s, i) => s + i[3], 0), sim = simulateStock(policy(1000, 350, 2, .5, .98).level, 1000, 350, 2, .5, 60, 9).path.map(x => x[0]), path = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" vector-effect="non-scaling-stroke"/>`;
const L4 = D.items[0], bar4 = [...L4.past.slice(-20).map(v => v || 0), ...L4.sc["0_1_10"][0]], mx = Math.max(...bar4), g1 = R.detergent.forecast_error.all, g2 = R.detergent_holdout.forecast_error.all, ct = e => Math.round(100 * (1 - e.model / e.promo_rule));
$("qs").innerHTML = [["forecast", "What will we sell in four weeks?", `${Math.round(T.against_best_simple[0])}% and ${Math.round(FC.ecuador.against_best_simple[0])}% less forecast error than the best simple method`, "Turkish card spending in 18 sectors, and store sales in Ecuador. You can test your own sales too.", spark(path(sp(wk[1], lo, hi), INK, 2) + path(sp(wk[2], lo, hi), ACC, 2.5))],
  ["stock", "How much stock is enough, and where should it stand?", `${sw[0]}% to ${sw[1]}% less stock for the same service`, "When the stock level follows a good forecast. A safety stock formula alone did not manage it every year.", spark(path(sp(sim, 0, Math.max(...sim)), ACC, 2.5) + path("M0 104H300", INK, 1))],
  ["risk", "Which small item can stop the factory?", `$${det.items.reduce((a, i) => i[5] > a[5] || (i[5] == a[5] && i[3] < a[3]) ? i : a)[1].toFixed(2)} item, needed by all ${det.products} detergent products`, `Real supply chain data. The ranking covers ${n0(cv(hard, "exposure per money"))}% of the risk with a quarter of the budget.`, spark(det.items.map(i => `<ellipse cx="${(290 + 55 * Math.log10(Math.max(1e-5, i[3] / dt))).toFixed(1)}" cy="${(100 - 92 * i[5]).toFixed(1)}" rx="4.5" ry="4.5" fill="${i[5] >= .5 ? ACC : "var(--bar)"}"/>`).join(""))],
  ["agent", "Who reacts when the plan breaks?", `An agent that forecasts again, costs the options and asks a person`, `My graduation project. Its forecast has ${ct(g1)}% and ${ct(g2)}% less error than a promotion rule, on two groups of real products.`, spark(bar4.map((v, i) => `<rect x="${i * 12.5 + 1}" y="${104 - 98 * v / mx}" width="10.5" height="${98 * v / mx}" fill="${i > 19 ? ACC : "var(--bar)"}"/>`).join(""))]
].map(([v, q, b, t, g]) => `<button class="q" data-v="${v}"><h2>${q}</h2><span><b>${b}</b><span class="soft">${t}</span></span>${g}</button>`).join("");

// one page, five views
const views = ["home", "forecast", "stock", "risk", "agent"], redraw = { forecast, stock: () => { stock(); map(mapN); }, risk };
function go(v, top) {
  if (!views.includes(v)) v = "home"; hide();
  views.forEach(x => $(x).hidden = x != v); document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-current", b.dataset.v == v)); redraw[v]?.();
  if (top) { scrollTo(0, 0); document.querySelector(`nav [data-v=${v}]`).scrollIntoView({ inline: "center", block: "nearest" }); }
  try { if (top) history.replaceState(null, "", "#" + v); } catch {}
}
let cur = location.hash.slice(1); addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) go(cur = b.dataset.v, true); });
addEventListener("hashchange", () => go(cur = location.hash.slice(1), true)); stock(); risk(); go(cur);
let w0 = innerWidth; addEventListener("resize", () => { if (innerWidth != w0) { w0 = innerWidth; redraw[views.find(x => !$(x).hidden)]?.(); } });
document.fonts?.ready.then(() => redraw[views.find(x => !$(x).hidden)]?.());
}
