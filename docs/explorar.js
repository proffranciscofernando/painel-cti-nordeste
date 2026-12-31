// Map, change between years, comparison, relations and data tabs. Uses the helpers defined in index.html.
const EXTRA = {
  gasto_ct_nominal_mi: ["Gasto estadual em C&T (R$ milhões correntes)", 1], artigos_nucleo: ["Artigos, revistas do núcleo", 0],
  artigos_todos: ["Artigos, todas as fontes", 0], bolsas_capes: ["Bolsas CAPES", 0]
};
const CURTO = { gasto_ct_pct_despesa: "C&T, % da despesa", gasto_ct_real_hab: "C&T por habitante", gasto_ct_real_mi: "C&T, R$ milhões", artigos_nucleo_100mil_hab: "Artigos do núcleo por 100 mil",
  artigos_todos_100mil_hab: "Todos os artigos por 100 mil", colab_internacional_pct: "Coautoria internacional", bolsas_capes_100mil_hab: "Bolsas CAPES por 100 mil" };
const TABS = ["geral", "comparar", "relacoes", "dados"];
const START = { uf: "PB", ind: "gasto_ct_pct_despesa", ano: "2025", de: "2020", ca: "PB", cb: "PE", cano: "2025", rx: "gasto_ct_real_hab", ry: "artigos_nucleo_100mil_hab", rano: "2025", mo: "", di: "", du: "", da: "" };

function explorer(D, V, U, rank, drawOverview) {
  let tab = "geral", M = null;
  const Y0 = D.anos[0], Y1 = D.anos.at(-1), pct = k => /pct/.test(k), nome = u => D.estados[u];
  const mix = (s, c = "--accent", base = "--surface") => `color-mix(in srgb, var(${c}) ${Math.round(s)}%, var(${base}))`;
  const median = l => [...l].sort((a, b) => a - b)[(l.length - 1) / 2];
  const width = (id, min) => Math.max(min, $(id).clientWidth);
  const table = (head, body) => { const t = document.createElement("table"), h = t.createTHead().insertRow(), b = t.createTBody();
    head.forEach(c => { const x = document.createElement("th"); x.textContent = c; x.scope = "col"; h.append(x) }); body(b); return t };

  function map() {
    const k = $("ind").value, a = +$("ano").value, uf = $("uf").value, d = IND[k][1];
    $("tmapa").textContent = `Mapa, ${a}`;
    if (!M) return;
    const vals = U.map(u => V[k][u][a]), lo = Math.min(...vals), hi = Math.max(...vals), share = v => 12 + 78 * (hi > lo ? (v - lo) / (hi - lo) : 1);
    const s = el("svg", { class: "map", viewBox: `-4 -4 ${M.largura + 8} ${M.altura + 8}` });
    [...U.filter(u => u !== uf), uf].forEach(u => {
      const p = el("path", { d: M.estados[u].d, fill: mix(share(V[k][u][a])), stroke: u === uf ? "var(--ink)" : "var(--ink2)", "stroke-width": u === uf ? 2.5 : .7, "stroke-linejoin": "round", class: "uf" }, s);
      tip(p, `${nome(u)}, ${a}\n${fmt(V[k][u][a], d)}\n${rank(k, a).indexOf(u) + 1}º de 9`); p.setAttribute("role", "button"); p.setAttribute("aria-pressed", u === uf);
      p.onclick = () => { $("uf").value = u; update() }; p.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.onclick(); document.querySelector("#mapa [aria-pressed=true]").focus() } };
    });
    U.forEach(u => el("text", { x: M.estados[u].x, y: M.estados[u].y + 4, "text-anchor": "middle", class: u === uf ? "on" : "" }, s, u));
    $("mapa").replaceChildren(s);
    $("lmapa").replaceChildren(fmt(lo, d), Object.assign(document.createElement("i"), { className: "ramp", style: `background:linear-gradient(90deg,${mix(12)},${mix(90)})` }), fmt(hi, d));
  }

  function change() {
    const k = $("ind").value, d = IND[k][1], uf = $("uf").value, [a, b] = [+$("de").value, +$("ano").value].sort((x, y) => x - y);
    $("tmud").textContent = a === b ? "Mudança entre dois anos" : `Mudança de ${a} a ${b}`;
    $("lmud").hidden = a === b; $("ldea").textContent = a; $("lateb").textContent = b;
    if (a === b) { $("mudanca").textContent = "Escolha um ano diferente do que está no filtro principal."; return }
    const diff = u => pct(k) ? V[k][u][b] - V[k][u][a] : 100 * (V[k][u][b] / V[k][u][a] - 1), dd = pct(k) ? d : 0;
    const sign = v => { const t = fmt(Math.abs(v), dd); return (/[1-9]/.test(t) ? v > 0 ? "+" : "−" : "") + t + (pct(k) ? " p.p." : "%") };
    const list = [...U].sort((x, y) => diff(y) - diff(x)), W = width("mudanca", 300), L = 112, R = 76, h = 30, max = nice(Math.max(...U.flatMap(u => [V[k][u][a], V[k][u][b]]))), x = v => L + v / max * (W - L - R);
    const s = el("svg", { viewBox: `0 0 ${W} ${list.length * h + 22}` });
    [0, .5, 1].forEach(f => { el("line", { x1: x(max * f), x2: x(max * f), y1: 0, y2: list.length * h, stroke: "var(--grid)" }, s); el("text", { x: x(max * f), y: list.length * h + 16, "text-anchor": "middle" }, s, fmt(max * f, max < 4 ? 2 : max < 20 ? 1 : 0)) });
    list.forEach((u, i) => { const y = i * h + h / 2, on = u === uf, c = on ? "var(--accent)" : "var(--mid)", p = V[k][u][a], q = V[k][u][b];
      el("text", { x: L - 10, y: y + 4, "text-anchor": "end", class: on ? "on" : "" }, s, nome(u).replace("Rio Grande do Norte", "R. G. do Norte"));
      el("line", { x1: x(p), x2: x(q), y1: y, y2: y, stroke: c, "stroke-width": 2 }, s);
      el("circle", { cx: x(p), cy: y, r: 4.5, fill: "var(--surface)", stroke: c, "stroke-width": 2 }, s); el("circle", { cx: x(q), cy: y, r: 5.5, fill: c }, s);
      el("text", { x: W, y: y + 4, "text-anchor": "end", class: on ? "on" : "" }, s, sign(diff(u)));
      tip(el("rect", { x: 0, y: i * h, width: W, height: h, class: "hit" }, s), `${nome(u)}\n${a}: ${fmt(p, d)}\n${b}: ${fmt(q, d)}\nMudança: ${sign(diff(u))}`) });
    $("mudanca").replaceChildren(s);
  }

  function compare() {
    const A = $("ca").value, B = $("cb").value, a = +$("cano").value;
    $("lca").textContent = nome(A); $("lcb").textContent = nome(B);
    $("multiplos").replaceChildren(...Object.keys(IND).map(k => {
      const d = IND[k][1], c = document.createElement("section"), h = document.createElement("h3"), n = document.createElement("p"); c.className = "card"; h.textContent = IND[k][0]; n.className = "note";
      const va = V[k][A][Y1], vb = V[k][B][Y1], tie = fmt(va, d) === fmt(vb, d);
      n.textContent = tie ? `${Y1}: os dois com ${fmt(va, d)}.` : `${Y1}: ${A} ${fmt(va, d)}, ${B} ${fmt(vb, d)}.`;
      const med = y => median(U.map(u => V[k][u][y])), W = 320, H = 170, L = 38, R = 30, T = 8, F = 22, max = nice(Math.max(...D.anos.flatMap(y => [V[k][A][y], V[k][B][y], med(y)])));
      const X = y => L + (y - Y0) / (Y1 - Y0) * (W - L - R), Y = v => H - F - v / max * (H - T - F), s = el("svg", { viewBox: `0 0 ${W} ${H}` });
      [0, .5, 1].forEach(f => { el("line", { x1: L, x2: W - R, y1: Y(max * f), y2: Y(max * f), stroke: "var(--grid)" }, s); el("text", { x: L - 6, y: Y(max * f) + 4, "text-anchor": "end" }, s, fmt(max * f, max < 4 ? 2 : max < 20 ? 1 : 0)) });
      D.anos.forEach(y => el("text", { x: X(y), y: H - 5, "text-anchor": "middle" }, s, y));
      const line = (f, col, w, dash) => el("path", { d: "M" + D.anos.map(y => X(y) + "," + Y(f(y))).join("L"), fill: "none", stroke: col, "stroke-width": w, "stroke-linejoin": "round", "stroke-dasharray": dash || "none" }, s);
      line(med, "var(--mid)", 1.5, "4 3"); line(y => V[k][B][y], "var(--warm)", 2.25); line(y => V[k][A][y], "var(--accent)", 2.25);
      let ya = Y(va), yb = Y(vb); if (Math.abs(ya - yb) < 13) { const m = (ya + yb) / 2, up = ya <= yb ? -6.5 : 6.5; ya = m + up; yb = m - up }
      el("text", { x: W - R + 6, y: ya + 4, class: "on" }, s, A); el("text", { x: W - R + 6, y: yb + 4, class: "on" }, s, B);
      const step = X(Y0 + 1) - X(Y0);
      D.anos.forEach(y => tip(el("rect", { x: X(y) - step / 2, y: T, width: step, height: H - T - F, class: "hit" }, s), `${y}\n${nome(A)}: ${fmt(V[k][A][y], d)}\n${nome(B)}: ${fmt(V[k][B][y], d)}\nMediana dos nove: ${fmt(med(y), d)}`));
      c.append(h, n, s); return c }));
    $("tpos").textContent = `Posição entre os nove estados, ${a}`;
    const keys = Object.keys(IND), pos = Object.fromEntries(keys.map(k => [k, rank(k, a)]));
    const t = table(["Estado", ...keys.map(k => CURTO[k])], b => U.forEach(u => { const r = b.insertRow(); r.className = u === A || u === B ? "on" : ""; r.insertCell().textContent = nome(u);
      keys.forEach(k => { const p = pos[k].indexOf(u) + 1, c = r.insertCell(); c.textContent = p + "º"; c.style.background = mix(65 * (9 - p) / 8); c.title = fmt(V[k][u][a], IND[k][1]) }) }));
    t.className = "heat"; $("posicoes").replaceChildren(t);
  }

  function relate() {
    const kx = $("rx").value, ky = $("ry").value, a = +$("rano").value, dx = IND[kx][1], dy = IND[ky][1];
    const W = width("dispersao", 300), H = Math.min(440, Math.max(320, W * .5)), L = 46, R = 24, T = 30, B = 44, mx = nice(Math.max(...U.map(u => V[kx][u][a])) * 1.04), my = nice(Math.max(...U.map(u => V[ky][u][a])) * 1.04);
    const X = v => L + v / mx * (W - L - R), Y = v => H - B - v / my * (H - T - B), s = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "bar" }), f = m => m < 4 ? 2 : m < 20 ? 1 : 0;
    [0, .25, .5, .75, 1].forEach(q => { el("line", { x1: L, x2: W - R, y1: Y(my * q), y2: Y(my * q), stroke: "var(--grid)" }, s); el("text", { x: L - 6, y: Y(my * q) + 4, "text-anchor": "end" }, s, fmt(my * q, f(my))); el("text", { x: X(mx * q), y: H - B + 18, "text-anchor": "middle" }, s, fmt(mx * q, f(mx))) });
    el("text", { x: 0, y: 12 }, s, "↑ " + IND[ky][0]); el("text", { x: W - R, y: H - 6, "text-anchor": "end" }, s, IND[kx][0] + " →");
    const gx = X(median(U.map(u => V[kx][u][a]))), gy = Y(median(U.map(u => V[ky][u][a])));
    el("line", { x1: gx, x2: gx, y1: T, y2: H - B, stroke: "var(--mid)", "stroke-dasharray": "4 3" }, s); el("line", { x1: L, x2: W - R, y1: gy, y2: gy, stroke: "var(--mid)", "stroke-dasharray": "4 3" }, s);
    const pts = U.map(u => ({ u, x: X(V[kx][u][a]), y: Y(V[ky][u][a]) })), taken = [];
    pts.forEach(p => el("circle", { cx: p.x, cy: p.y, r: 6, fill: "var(--accent)", stroke: "var(--surface)", "stroke-width": 2 }, s));
    pts.forEach(p => { const spots = [[10, 4, "start"], [-10, 4, "end"], [0, -11, "middle"], [0, 20, "middle"]].map(([ox, oy, an]) => ({ x: p.x + ox, y: p.y + oy, an, cx: p.x + ox + (an === "start" ? 8 : an === "end" ? -8 : 0), cy: p.y + oy - 4 }));
      const free = q => taken.every(o => Math.abs(o.cx - q.cx) > 18 || Math.abs(o.cy - q.cy) > 13) && pts.every(o => o === p || Math.abs(o.x - q.cx) > 15 || Math.abs(o.y - q.cy) > 12);
      const q = spots.find(free) || spots[0]; taken.push(q); el("text", { x: q.x, y: q.y, "text-anchor": q.an, class: "on" }, s, p.u) });
    pts.forEach(p => tip(el("circle", { cx: p.x, cy: p.y, r: 14, class: "hit" }, s), `${nome(p.u)}, ${a}\n${IND[kx][0]}: ${fmt(V[kx][p.u][a], dx)}\n${IND[ky][0]}: ${fmt(V[ky][p.u][a], dy)}`));
    $("dispersao").replaceChildren(s);
  }
  const E = {}; D.areas.forEach(r => (E[r.area] ??= {})[r.uf] = r);
  function matrix() {
    const o = $("mo").value, area = x => AREA[x] || x, list = Object.keys(E).sort((x, y) => (o ? (E[y][o]?.especializacao ?? -1) - (E[x][o]?.especializacao ?? -1) : 0) || area(x).localeCompare(area(y), "pt-BR"));
    const t = table(["Área", ...U], b => list.forEach(x => { const r = b.insertRow(); r.insertCell().textContent = area(x);
      U.forEach(u => { const v = E[x][u], c = r.insertCell(); if (!v) return; const l = Math.log2(v.especializacao); c.textContent = fmt(v.especializacao, 2); c.title = `${area(x)}, ${nome(u)}: ${fmt(v.artigos, 0)} artigos`; c.style.background = mix(Math.min(1, Math.abs(l) / 2) * 65, l > 0 ? "--accent" : "--warm") }) }));
    t.className = "heat"; $("matriz").replaceChildren(t);
  }

  const ALL = { ...IND, ...EXTRA };
  const chosen = () => D.indicadores.filter(r => (!$("di").value || r.indicador === $("di").value) && (!$("du").value || r.uf === $("du").value) && (!$("da").value || r.ano === +$("da").value));
  function data() {
    const list = chosen(); $("ndados").textContent = `${fmt(list.length, 0)} de ${fmt(D.indicadores.length, 0)} valores.`;
    $("lista").replaceChildren(table(["Indicador", "Estado", "Ano", "Valor"], b => list.forEach(r => { const w = b.insertRow(); [ALL[r.indicador][0], nome(r.uf), r.ano, fmt(r.valor, ALL[r.indicador][1])].forEach(c => w.insertCell().textContent = c) })));
  }
  function save_csv(name, head, rows) {
    const cell = v => typeof v === "number" ? String(v).replace(".", ",") : /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
    const u = URL.createObjectURL(new Blob(["\ufeff" + [head, ...rows].map(r => r.map(cell).join(";")).join("\r\n") + "\r\n"], { type: "text/csv" })), a = document.createElement("a");
    a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  }

  const DRAW = { geral: () => { drawOverview(); map(); change() }, comparar: compare, relacoes: () => { relate(); matrix() }, dados: data };
  function save() { const q = new URLSearchParams(); for (const k in START) if ($(k).value !== START[k]) q.set(k, $(k).value); const h = (tab !== "geral" || q.size ? "#" + tab : "") + (q.size ? "?" + q : ""); history.replaceState(null, "", location.pathname + location.search + h) }
  function update() { DRAW[tab](); save() }
  function show(t) { tab = t; TABS.forEach(k => { const on = k === t, b = $("aba-" + k); $(k).hidden = !on; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1 }); update() }
  function restore() {
    const [t, q] = location.hash.slice(1).split("?"), p = new URLSearchParams(q || "");
    for (const k in START) { const v = p.get(k); $(k).value = v !== null && [...$(k).options].some(o => o.value === v) ? v : START[k] }
    for (const [x, y] of PAIRS) if ($(x).value === $(y).value) { $(x).value = START[x]; $(y).value = START[y] }
    show(TABS.includes(t) ? t : "geral");
  }
  // Two selects that must differ: choosing the other one's value swaps them.
  const PAIRS = [["ca", "cb"], ["rx", "ry"]], last = {};
  const opt = (id, v, t) => $(id).append(new Option(t, v)), years = [...D.anos].reverse();
  ["ca", "cb"].forEach(i => U.forEach(u => opt(i, u, nome(u)))); ["rx", "ry"].forEach(i => { for (const k in IND) opt(i, k, IND[k][0]) }); ["de", "cano", "rano"].forEach(i => years.forEach(y => opt(i, y, y)));
  opt("mo", "", "Nome da área"); U.forEach(u => opt("mo", u, nome(u))); opt("di", "", "Todos"); for (const k in ALL) opt("di", k, ALL[k][0]); opt("du", "", "Todos"); U.forEach(u => opt("du", u, nome(u))); opt("da", "", "Todos"); years.forEach(y => opt("da", y, y));
  for (const k in START) $(k).onchange = update;
  PAIRS.flatMap(([x, y]) => [[x, y], [y, x]]).forEach(([x, y]) => { $(x).onfocus = $(x).onpointerdown = () => last[x] = $(x).value; $(x).onchange = () => { if ($(x).value === $(y).value) $(y).value = last[x] && last[x] !== $(x).value ? last[x] : [...$(y).options].find(o => o.value !== $(x).value).value; last[x] = $(x).value; update() } });
  TABS.forEach((t, i) => { const b = $("aba-" + t); b.onclick = () => show(t); b.onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { const n = TABS[(i + s + TABS.length) % TABS.length]; show(n); $("aba-" + n).focus() } } });
  $("csv").onclick = () => save_csv("cti_nordeste_indicadores.csv", ["uf", "ano", "indicador", "valor"], chosen().map(r => [r.uf, String(r.ano), r.indicador, r.valor]));
  $("csvareas").onclick = () => save_csv("cti_nordeste_areas.csv", ["uf", "area", "artigos", "especializacao"], D.areas.map(r => [r.uf, AREA[r.area] || r.area, r.artigos, r.especializacao]));
  let z; addEventListener("resize", () => { clearTimeout(z); z = setTimeout(() => DRAW[tab](), 150) }); addEventListener("hashchange", restore);
  restore();
  fetch("mapa.json").then(r => { if (!r.ok) throw 0; return r.json() }).then(m => { M = m; if (tab === "geral") map() }).catch(() => $("mapa").textContent = "Não foi possível carregar o mapa.");
}
