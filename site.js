(function () {
  const { C, draw, fit, color, circle, eye } = window.Pallino;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Ogni disegno gira solo quando si vede. Con "riduci movimento" si ridisegna solo quando serve.
  function loop(el, frame) {
    let on = false, raf = 0;
    const tick = now => { raf = 0; frame(now); if (on && !still) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(tick);
    }, { rootMargin: "80px" }).observe(el);
    if (still) addEventListener("resize", () => frame(performance.now()));
    return () => { if (still) frame(performance.now()); };
  }

  // Entrate
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
  }), { threshold: 0.12 });
  $$(".rise, #code").forEach(el => seen.observe(el));

  // 1. Il Pallino grande: si costruisce, si scansa dal puntatore, al clic scappa e poi torna.
  (function () {
    const canvas = $("#big"), ctx = canvas.getContext("2d"), PAD = 1.4;
    const ps = C.chick.dots.map(d => ({ d, x: 0, y: 0, vx: 0, vy: 0 }));
    let born = performance.now() + 150, last = 0, ptr = null, gone = 0;
    addEventListener("pointermove", e => { ptr = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY }; }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { ptr = null; });
    $("#poke").addEventListener("click", () => {
      if (still || gone) return;
      gone = performance.now();
      ps.forEach(p => { p.vx = 4 + Math.random() * 10; p.vy = -6 - Math.random() * 9; });
    });
    loop(canvas, now => {
      const { w, h, dpr } = fit(canvas), box = canvas.getBoundingClientRect(), cell = Math.min(w, h) / (13 + PAD * 2);
      const ox = (w - cell * 13) / 2, oy = (h - cell * 13) / 2, dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      ctx.clearRect(0, 0, w, h);
      if (gone && now - gone > 1300) { gone = 0; born = now; ps.forEach(p => { p.x = p.y = p.vx = p.vy = 0; }); }
      const grown = still ? 1.2 : Math.min(1.2, (now - born) / 2300);
      const px = ptr && ((ptr.x - box.left) * dpr - ox) / cell, py = ptr && ((ptr.y - box.top) * dpr - oy) / cell;
      const breath = still || grown < 1.2 ? 0 : Math.sin(now / 520) * 0.12;
      for (const p of ps) {
        const hx = p.d.x + 0.5, hy = p.d.y + 0.5, isEye = p.d.ch === "k";
        if (gone) p.vy += 42 * dt;
        else {
          if (ptr) {
            const dx = hx + p.x - px, dy = hy + p.y - py, q = Math.hypot(dx, dy) || 0.01;
            if (q < 2.4) { const f = (2.4 - q) * 90 * dt; p.vx += dx / q * f; p.vy += dy / q * f; }
          }
          p.vx += (-p.x * 90 - p.vx * 11) * dt; p.vy += (-p.y * 90 - p.vy * 11) * dt;
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const age = isEye ? 1 : Math.max(0, Math.min(1, (grown - p.d.order) * 9));
        if (!gone && age < 1) circle(ctx, ox + hx * cell, oy + hy * cell, cell * 0.42, "#6365FD");
        if (!age) continue;
        const drop = (1 - age) * (1 - age) * -2.2;
        const x = ox + (hx + p.x) * cell, y = oy + (hy + p.y + drop - breath * (1 - p.d.y / 13)) * cell;
        if (isEye) eye(ctx, x, y, cell * 0.42); else circle(ctx, x, y, cell * 0.42 * (0.3 + 0.7 * age), color(p.d, C.chick));
      }
    });
  })();

  // 2. Una sessione vera, di 25 secondi. Il colore del personaggio sale sullo sfondo mentre cresce.
  (function () {
    const LEN = 25000, root = $("#try"), canvas = $("#grow"), ctx = canvas.getContext("2d");
    const time = $("#clock"), say = $("#say"), go = $("#go"), fill = $("#fill"), nest = $("#nest");
    let who = "chick", state = "ready", start = 0, since = 0, skin = "", bits = [], reached = 0;
    const put = (s, text, label) => { state = s; since = performance.now(); say.textContent = text; go.textContent = label; root.dataset.state = s; };
    const clock = ms => { const t = "00:" + String(Math.ceil(ms / 1000)).padStart(2, "0"); if (time.textContent !== t) time.textContent = t; };
    function paint(canvas, id, skin) { const f = fit(canvas); draw(canvas.getContext("2d"), id, f.w / 13, 0, 0, { skin }); }
    function hatch() {
      const n = Math.random() * 100, name = C[who].name.toLowerCase();
      skin = n < 3 ? "rainbow" : n < 13 ? "gold" : "";
      put("done", skin === "rainbow" ? "Super rare! A rainbow " + name : skin ? "Rare! A golden " + name : "Pallino has grown!", "Grow another");
      clock(0);
      bits = Array.from({ length: still ? 0 : 60 }, (_, i) => ({ a: Math.random() * 6.3, v: 5 + Math.random() * 11, s: 0.12 + Math.random() * 0.2, c: ["#FFC531", "#FF6B57", "#8B5CF6", "#38BDF8", "#34D399"][i % 5] }));
      const slot = $("li:not(.full)", nest);
      if (slot) {
        slot.className = "full";
        const c = document.createElement("canvas");
        c.setAttribute("role", "img"); c.setAttribute("aria-label", (skin + " " + name).trim());
        slot.append(c); paint(c, who, skin);
      }
      $("#count").textContent = $$("li.full", nest).length + "/6";
    }
    go.addEventListener("click", () => {
      if (state === "run") { put("fled", "You quit, and he ran away!", "Try again"); redraw(); return; }
      skin = ""; bits = []; reached = 0; start = performance.now(); clock(LEN);
      put("run", "Focus, Pallino is growing", "Stop"); redraw();
    });
    $$("#who input").forEach(i => i.addEventListener("change", () => {
      who = i.value; root.style.setProperty("--who", C[who].body); skin = ""; bits = []; clock(LEN);
      put("ready", "Ready when you are", "Start"); redraw();
    }));
    $$("#who canvas").forEach(c => paint(c, c.dataset.id));
    const redraw = loop(canvas, now => {
      const { w, h } = fit(canvas), cell = Math.min(w, h) / 15.5, ox = (w - cell * 13) / 2, oy = (h - cell * 13) / 2 + cell * 0.6;
      const p = state === "run" ? Math.min(1, (now - start) / LEN) : state === "done" ? 1 : 0, t = Math.max(0, now - since) / 1000;
      if (state === "run") reached = Math.max(0, p);
      ctx.clearRect(0, 0, w, h);
      if (state === "fled" && t < 1.4 && !still) draw(ctx, who, cell, ox, oy, { grown: reached, fall: t + 0.01 });
      else draw(ctx, who, cell, ox, oy, { grown: p, skin, ghost: "#E9EAF2", hop: state === "done" && !still ? Math.abs(Math.sin(t * 5)) * 0.9 * Math.max(0, 1 - t / 6) : 0 });
      if (state === "done") for (const b of bits) circle(ctx, w / 2 + Math.cos(b.a) * b.v * cell * Math.min(t, 1.2), h / 2 + (Math.sin(b.a) * b.v * t + 7 * t * t) * cell, b.s * cell * Math.max(0, 1.6 - t), b.c);
      fill.style.transform = "scaleY(" + p + ")";
    });
    setInterval(() => {
      if (state !== "run") return;
      const left = LEN - (performance.now() - start);
      if (left <= 0) hatch(); else clock(left);
      redraw();
    }, 100);
  })();

  // 3. Il muro dei personaggi: al clic diventano dorati, poi arcobaleno.
  $$(".tile[data-id]").forEach((b, i) => {
    const canvas = $("canvas", b), ctx = canvas.getContext("2d"), id = b.dataset.id, label = $("strong", b), base = label.textContent;
    const skins = ["", "gold", "rainbow"];
    let k = 0, hop = -9e9, over = false;
    b.addEventListener("pointerenter", e => { over = e.pointerType !== "touch"; });
    b.addEventListener("pointerleave", () => { over = false; });
    const again = loop(canvas, now => {
      const { w, h } = fit(canvas), cell = Math.min(w, h) / 14.5, t = (now - hop) / 1000;
      ctx.clearRect(0, 0, w, h);
      const up = still ? 0 : t < 0.9 ? Math.abs(Math.sin(t * 7)) * 0.9 : over ? Math.abs(Math.sin(now / 170)) * 0.55 : Math.max(0, Math.sin(now / 620 + i * 1.7)) * 0.16;
      draw(ctx, id, cell, (w - cell * 13) / 2, h - cell * 13.2, { skin: skins[k], hop: up });
    });
    b.addEventListener("click", () => {
      k = (k + 1) % 3; hop = performance.now();
      label.textContent = k === 1 ? "Golden " + base.toLowerCase() : k === 2 ? "Rainbow " + base.toLowerCase() : base;
      again();
    });
  });

  // 4. Dove vive: puntando un nome compare la sua schermata.
  const places = $$("#places li");
  const show = li => places.forEach(o => { const on = o === li; o.classList.toggle("on", on); $("button", o).setAttribute("aria-pressed", on); });
  places.forEach(li => { const b = $("button", li); ["pointerenter", "focus", "click"].forEach(ev => b.addEventListener(ev, () => show(li))); });

  // 6. Il pulcino com'è scritto nel codice: lettere che diventano pallini.
  const code = $("#code");
  C.chick.grid.forEach((row, y) => [...row].forEach((ch, x) => {
    const s = document.createElement("span");
    s.textContent = ch;
    if (ch !== ".") {
      s.className = "kv".includes(ch) ? "dot deep" : "dot";
      s.style.setProperty("--c", color({ x, y, ch }, C.chick));
      s.style.setProperty("--d", (12 - y) * 90 + x * 14 + "ms");
    }
    code.append(s);
  }));

  // 7. Tutti in fila per salutare.
  const crowd = $("#crowd"), cx = crowd.getContext("2d"), all = Object.keys(C);
  loop(crowd, now => {
    const { w, h, dpr } = fit(crowd), n = w / dpr < 700 ? 4 : 7, slot = w / n, cell = Math.min(slot / 14, h / 14);
    cx.clearRect(0, 0, w, h);
    all.slice(0, n).forEach((id, i) => draw(cx, id, cell, slot * i + (slot - cell * 13) / 2, h - cell * (id === "whale" ? 11 : 13), { hop: still ? 0 : Math.max(0, Math.sin(now / 260 - i * 0.7)) * 0.9 }));
  });
})();
