/* Keys: → Space next · ← back · N notes (local copy only) · F full screen · D dark theme · Home / End */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const stage = $("#stage"), slides = $$(".s"), modal = $("#modal"), tip = $("#tip"), frame = $("#demo");
  const SECT = [["Background", 0], ["Question", 4], ["Design", 5], ["Method", 7], ["Live demo", 14], ["Results", 15], ["Conclusions", 19], ["References", 22]];
  let cur = -1, step = 0, k = 1, dark = false; const PICK = {};
  const nav = $("#shell nav"); SECT.forEach(([n, i]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = () => go(i); nav.append(b); });
  const fit = () => { k = Math.min(innerWidth / 1056, innerHeight / 594); stage.style.transform = `translate(-50%,-50%) scale(${k})`; };
  const maxStep = s => s.dataset.pick ? 4 : Math.max(0, ...$$("[data-step]", s).map(e => +e.dataset.step));
  const inDemo = () => slides[cur].dataset.hook === "demo";
  function paint() { const s = slides[cur]; $$("[data-step]", s).forEach(e => e.classList.toggle("show", +e.dataset.step <= step)); if (s.dataset.pick) PICK[s.dataset.pick](s, step); }
  function go(i, end) {
    i = Math.max(0, Math.min(slides.length - 1, i)); if (i === cur) return; if (cur >= 0) slides[cur].classList.remove("on"); stage.classList.remove("in-trial"); if (!modal.hidden) close();
    cur = i; const s = slides[cur]; step = end ? maxStep(s) : 0; s.classList.add("on"); tip.hidden = true;
    if (s.dataset.hook === "demo") { if (!frame.src) frame.src = "demo/index.html"; else frame.contentWindow.postMessage({ reset: 1 }, "*"); }
    paint(); $("#shell .count").textContent = s.dataset.n === "Demo" ? "Demo" : s.dataset.n + " / 22"; let a = 0; SECT.forEach(([, j], x) => { if (cur >= j) a = x; }); $$("button", nav).forEach((b, x) => b.setAttribute("aria-current", String(x === a)));
    const n = $("#notes"); if (n) n.textContent = (window.NOTES || {})[s.dataset.n] || ""; history.replaceState(null, "", "#" + s.dataset.n.toLowerCase()); if (document.activeElement) document.activeElement.blur();
  }
  function close() { modal.hidden = true; $(".body", modal).innerHTML = ""; }
  const next = () => step < maxStep(slides[cur]) ? (step++, paint()) : go(cur + 1), prev = () => step > 0 ? (step--, paint()) : go(cur - 1, true);
  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  const theme = () => { dark = !dark; stage.classList.toggle("g100", dark); };
  const notes = () => { const n = $("#notes"); if (n && window.NOTES) n.hidden = !n.hidden; };
  function open(html) { $(".body", modal).innerHTML = html; modal.hidden = false; }
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const key = e.key, l = key.toLowerCase();
    if (!modal.hidden) { if (["Escape", " ", "ArrowRight", "ArrowLeft", "PageDown", "PageUp"].includes(key)) { e.preventDefault(); close(); } return; }
    if (e.target.tagName === "BUTTON" && (key === " " || key === "Enter")) return;
    if (inDemo()) { if (key.length === 1 || /^(Arrow|Page|Enter|Escape)/.test(key)) { e.preventDefault(); if (!e.repeat) frame.contentWindow.postMessage({ press: key }, "*"); } return; }
    if (key === "ArrowRight" || key === " " || key === "PageDown") { e.preventDefault(); next(); } else if (key === "ArrowLeft" || key === "PageUp") { e.preventDefault(); prev(); }
    else if (key === "Home") go(0); else if (key === "End") go(slides.length - 1); else if (l === "f") full(); else if (l === "d") theme(); else if (l === "n") notes();
  });
  addEventListener("message", e => { if (e.source !== frame.contentWindow || !e.data) return; const m = e.data.demo; if (m === "next") go(cur + 1); else if (m === "prev") go(cur - 1, true); else if (m === "f") full(); else if (m === "n") notes(); else if (m === "d") theme(); else if (m === "trial" || m === "card") stage.classList.toggle("in-trial", m === "trial" && inDemo()); });
  $("#bPrev").onclick = prev; $("#bNext").onclick = next; $("#bFull").onclick = full; $("#bTheme").onclick = theme; $(".x", modal).onclick = close; modal.onclick = e => { if (e.target === modal) close(); };
  addEventListener("resize", fit); const byHash = () => { const i = slides.findIndex(s => "#" + s.dataset.n.toLowerCase() === location.hash); go(i < 0 ? 0 : i); }; addEventListener("hashchange", byHash);
  $$(".pick").forEach(p => $$(".list button", p).forEach((b, i) => b.onclick = () => { step = i; paint(); }));

  /* tooltip on chart marks */
  stage.addEventListener("pointermove", e => { const t = e.target.closest && e.target.closest("[data-tip]"); if (!t) { tip.hidden = true; return; } const r = stage.getBoundingClientRect(); tip.textContent = t.dataset.tip; tip.style.left = (e.clientX - r.left) / k + "px"; tip.style.top = (e.clientY - r.top) / k + "px"; tip.hidden = false; });

  /* hypotheses */
  PICK.hyp = (s, i) => { $$(".list button", s).forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); const d = $("template", s).content.children[i], [a, b] = d.children; $(".panel", s).innerHTML = `<p class="lab">H${i + 1} · ${d.dataset.k}</p><p class="h4" style="margin-top:8px">${a.innerHTML}</p><p class="lab" style="margin-top:auto">Why we expect it</p><p class="h3">${b.innerHTML}</p>`; };

  /* gallery */
  const short = p => { const n = p.artist.replace(" (Wikimedia Commons)", ""); return ["Gogo1968", "Bjørn som tegner"].includes(n) ? n : n.split(" ").pop(); };
  const label = { realist: "Realist", expressionist: "Expressionist, recognisable subject", abstract: "Expressionist, abstract" }, gal = $("#gal"), GH = Math.min(112, ...[SET.slice(0, 8), SET.slice(8)].map(l => (992 - 7 * 12) / l.reduce((a, p) => a + p.ratio, 0)));      /* both rows share one height and fit the grid */
  [["Realist", "--real", SET.slice(0, 8)], ["Expressionist: 4 recognisable, 4 abstract", "--exp", SET.slice(8)]].forEach(([n, c, l]) => { gal.insertAdjacentHTML("beforeend", `<p class="gh"><i style="background:var(${c})"></i>${n}</p><div class="gr"></div>`); const g = gal.lastElementChild;
    l.forEach(p => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Enlarge " + p.title); b.innerHTML = `<img src="img/${p.id}.jpg" alt="${p.title}" style="height:${GH}px;width:${GH * p.ratio}px"><span>${short(p)}</span>`; b.onclick = () => open(`<div class="view"><img src="img/${p.id}.jpg" alt=""><div><span class="tag ${p.style === "realist" ? "c" : "p"}">${label[p.style].split(",")[0]}</span><h3 class="h4">${p.title}</h3><p class="h3">${p.artist}</p><p class="b2">${p.year}</p><p class="lab" style="margin-top:auto">${lic(p)}</p></div></div>`); g.append(b); }); });
  function lic(p) { const v = /CC BY-SA (\d\.\d)/.exec(p.license); return (v ? `<a href="https://creativecommons.org/licenses/by-sa/${v[1]}/" target="_blank" rel="noopener">${p.license}</a>` : p.license) + `, <a href="${p.source}" target="_blank" rel="noopener">Wikimedia Commons</a>, resized`; }
  $("#credits").onclick = () => open(`<div class="credits"><h3 class="h4">Image credits</h3>${SET.map(p => `<p><b>${p.artist.replace(" (Wikimedia Commons)", "")}</b>, ${p.title}, ${p.year}. ${lic(p)}</p>`).join("")}</div>`);
  $$(".mini").forEach(m => { for (let n = 1; n <= 7; n++) m.insertAdjacentHTML("beforeend", `<b>${n}</b>`); });

  /* charts: hypothetical means [T1, T2, T3] on the 1–7 liking scale; the same invented numbers as in the PowerPoint file */
  const DATA = [{ n: "Interpretive", r: [5.2, 5.1, 5.1], e: [3.4, 4.5, 4.3] }, { n: "Perceptual", r: [5.2, 5.1, 5.1], e: [3.4, 4.0, 3.6] }, { n: "Viewing only", r: [5.2, 5.2, 5.1], e: [3.4, 3.5, 3.4] }], SE = .15, T = ["T1", "T2", "T3"];
  const add = (p, t, a, x) => { const n = document.createElementNS("http://www.w3.org/2000/svg", t); for (const i in a) n.setAttribute(i, a[i]); if (x != null) n.textContent = x; p.append(n); return n; };
  const fmt = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1), err = (g, x, a, b) => { add(g, "line", { x1: x, x2: x, y1: a, y2: b, class: "eb" }); [a, b].forEach(y => add(g, "line", { x1: x - 5, x2: x + 5, y1: y, y2: y, class: "eb" })); };
  { const g = $("#f1"), W = 304, y = v => 296 - (v - 1) * 42;
    add(g, "text", { x: 0, y: 14 }, "Mean liking, 1–7");
    DATA.forEach((d, i) => { const x0 = 24 + i * (W + 28), xs = [x0 + 48, x0 + 152, x0 + 256]; add(g, "text", { x: x0, y: 40 - 4, class: "ti", style: "font-weight:600" }, i < 2 ? d.n + " RET" : d.n);
      for (let v = 1; v <= 7; v++) { add(g, "line", { x1: x0, x2: x0 + W, y1: y(v), y2: y(v), class: v === 1 ? "ax" : "grid" }); add(g, "text", { x: x0 - 8, y: y(v) + 5, "text-anchor": "end" }, v); }
      T.forEach((t, j) => add(g, "text", { x: xs[j], y: 320, "text-anchor": "middle", class: "st" }, t)); if (i === 0) add(g, "text", { x: x0, y: 342 }, "T1 before, T2 right after, T3 one week after treatment");
      [["r", "lr", "fr", -5], ["e", "le", "fe", 5]].forEach(([q, lc, fc, o]) => { const h = add(g, "g", { "data-step": 3 - i }); add(h, "polyline", { points: d[q].map((v, j) => xs[j] + o + "," + y(v)).join(" "), class: lc });
        d[q].forEach((v, j) => { const b = j ? h : g, a = { class: fc, "data-tip": `${d.n}, ${q === "e" ? "expressionist" : "realist"}, ${T[j]}: ${v.toFixed(1)}` }; err(b, xs[j] + o, y(v + SE), y(v - SE)); q === "e" ? add(b, "circle", { cx: xs[j] + o, cy: y(v), r: 5, ...a }) : add(b, "rect", { x: xs[j] + o - 5, y: y(v) - 5, width: 10, height: 10, ...a }); }); }); }); }
  { const g = $("#f2"), y = v => 208 - v * 128;
    [["e", "Expressionist paintings", 48, 560, 72, "fe", "fe2"], ["r", "Realist paintings", 664, 320, 40, "fr", "fr2"]].forEach(([q, t, x0, w, bw, c1, c2]) => { add(g, "text", { x: x0, y: 18, class: "ti", style: "font-weight:600" }, t);
      [-.5, 0, .5, 1].forEach(v => { add(g, "line", { x1: x0, x2: x0 + w, y1: y(v), y2: y(v), class: v ? "grid" : "ax" }); add(g, "text", { x: x0 - 8, y: y(v) + 5, "text-anchor": "end" }, v ? fmt(v) : "0"); });
      DATA.forEach((d, i) => { const cx = x0 + w / 3 * (i + .5); [1, 2].forEach(j => { const v = Math.round((d[q][j] - d[q][0]) * 10) / 10, h = j === 2 ? add(g, "g", { "data-step": 1 }) : g, bx = cx + (j === 1 ? -bw - 1 : 1), top = y(Math.max(v, 0)), H = Math.max(2, Math.abs(v) * 128);
          add(h, "rect", { x: bx, y: top, width: bw, height: H, class: j === 1 ? c1 : c2, "data-tip": `${d.n}, ${q === "e" ? "expressionist" : "realist"}, ${T[j]} − T1: ${v ? fmt(v) : "0.0"}` }); err(h, bx + bw / 2, y(v + .12), y(v - .12)); if (q === "e") add(h, "text", { x: bx + bw / 2, y: y(Math.max(v, 0) + .12) - 8, "text-anchor": "middle", class: "ti", style: "font-weight:600" }, v ? fmt(v) : "0.0"); });
        add(g, "text", { x: cx, y: 300, "text-anchor": "middle", class: "st" }, d.n); }); }); }
  { const g = $("#f3"), m = add(add(g, "defs", {}), "marker", { id: "ah", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, orient: "auto", markerUnits: "userSpaceOnUse" }); add(m, "path", { d: "M0,0 L10,5 L0,10 z", style: "fill:var(--text-primary)" });
    const box = (x, y, a, b) => { add(g, "rect", { x, y, width: 160, height: 72, style: "fill:var(--layer-02);stroke:var(--border-strong)" }); add(g, "text", { x: x + 80, y: y + 32, "text-anchor": "middle", class: "st", style: "font-weight:600" }, a); add(g, "text", { x: x + 80, y: y + 54, "text-anchor": "middle" }, b); }, ar = (a, b, c, d, w) => add(g, "line", { x1: a, y1: b, x2: c, y2: d, style: `stroke:var(--text-primary);stroke-width:${w}`, "marker-end": "url(#ah)" });
    box(0, 184, "Evaluation type", "interp. vs. perceptual"); box(144, 24, "Δ Understanding", "felt, 1–7"); box(288, 184, "Δ Liking", "1–7"); ar(80, 182, 172, 99, 3); ar(276, 99, 368, 182, 3); ar(162, 220, 285, 220, 1.5);
    add(g, "text", { x: 112, y: 136, "text-anchor": "end", class: "ti" }, "a > 0"); add(g, "text", { x: 336, y: 136, class: "ti" }, "b > 0"); add(g, "text", { x: 224, y: 208, "text-anchor": "middle", class: "ti" }, "c′ < c"); }
  const DASH = ["", "10 7", "2 7"];
  { const g = $("#f4"), x = z => 40 + (z + 2) * 80, y = v => 236 - v * 104; [0, .5, 1, 1.5, 2].forEach(v => { add(g, "line", { x1: 40, x2: 360, y1: y(v), y2: y(v), class: v ? "grid" : "ax" }); add(g, "text", { x: 32, y: y(v) + 5, "text-anchor": "end" }, v.toFixed(1)); }); [-2, -1, 0, 1, 2].forEach(z => add(g, "text", { x: x(z), y: 256, "text-anchor": "middle" }, z > 0 ? "+" + z : z < 0 ? "−" + -z : "0"));
    add(g, "text", { x: 200, y: 280, "text-anchor": "middle", class: "st" }, "Art expertise (z-score)"); add(g, "text", { x: 0, y: 12 }, "Gain in liking, scale points"); [["Interpretive", 1.5, .7], ["Perceptual", .8, .4], ["Viewing only", .1, .1]].forEach(([n, a, b], i) => { add(g, "line", { x1: x(-2), x2: x(2), y1: y(a), y2: y(b), class: "le", "stroke-dasharray": DASH[i], "stroke-linecap": i === 2 ? "round" : "butt" }); add(g, "text", { x: 370, y: y(b) + 5, class: "st" }, n); }); }
  const V = [3.4, 3.5, 3.4], ALT = [[[3.4, 4.5, 4.3], [3.4, 4, 3.6], V, "Making sense of a work drives the gain, and it lasts."], [[3.4, 4.45, 4.25], [3.4, 4.35, 4.15], V, "Any active evaluation works. Meaning is not the key."], [[3.4, 4.3, 4.1], [3.4, 4.2, 4], [3.4, 4.1, 3.9], "Seeing the works again is enough. Belke et al. would not be replicated."], [[3.4, 4.5, 3.5], [3.4, 4, 3.4], [3.4, 3.5, 3.3], "A short-lived state, not a change in taste."], [[3.4, 3.5, 3.5], [3.4, 3.4, 3.4], [3.4, 3.3, 3.3], "The effect does not hold with controlled styles and a larger sample."]];
  { const g = $("#f5"), y = v => 232 - (v - 1) * 36, xs = [56, 232, 408]; for (let v = 1; v <= 7; v++) { add(g, "line", { x1: 24, x2: 432, y1: y(v), y2: y(v), class: v === 1 ? "ax" : "grid" }); add(g, "text", { x: 14, y: y(v) + 5, "text-anchor": "end" }, v); } T.forEach((t, j) => add(g, "text", { x: xs[j], y: 256, "text-anchor": "middle", class: "st" }, t));
    const L = DATA.map((d, i) => ({ p: add(g, "polyline", { class: "le", "stroke-dasharray": DASH[i], "stroke-linecap": i === 2 ? "round" : "butt" }), t: add(g, "text", { x: 440, class: "st" }, d.n) })); let now = ALT[4].slice(0, 3), raf = 0;
    const draw = a => { now = a; a.forEach((l, i) => L[i].p.setAttribute("points", l.map((v, j) => xs[j] + "," + y(v)).join(" "))); let last = -99; a.map((l, i) => [y(l[2]) + 5, i]).sort((p, q) => p[0] - q[0]).forEach(([yy, i]) => { last = Math.max(yy, last + 20); L[i].t.setAttribute("y", last); }); };
    PICK.alt = (s, i) => { $$(".list button", s).forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); $("#altText").textContent = ALT[i][3]; const from = now, to = ALT[i].slice(0, 3), t0 = performance.now(); cancelAnimationFrame(raf); if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) return draw(to);
      const f = t => { const u = Math.min(1, Math.max(0, (t - t0) / 240)), e = 1 - (1 - u) ** 3; draw(to.map((l, a) => l.map((v, b) => from[a][b] + (v - from[a][b]) * e))); if (u < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }; }
  fit(); byHash();
})();
