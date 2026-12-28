// I personaggi di Pallino, con le stesse griglie 13x13 e gli stessi colori dell'app.
(function () {
  const C = {
    chick: { name: "Chick", body: "#FFC531", shade: "#FF9F1C", grid: ["......r.v....", ".....rovs....", "....yyyyyy...", "...yyyyyyyy..", "..yyyyyyykyy.", "..yyyyyyycyoo", ".yyyyyyyyyyo.", ".yywwwyyyyyy.", ".yywwwwyyyyy.", "..yywwwyyyy..", "...yyyyyyy...", ".....p..p....", "....pp.pp...."] },
    cat: { name: "Cat", body: "#FF8A65", shade: "#FFB59A", grid: [".............", "..y.......y..", "..yy.....yy..", "..yyyyyyyyy..", ".yyyyyyyyyyy.", ".yykyyyyykyy.", ".ycyyyoyyycy.", "..yyyyyyyyy..", "...wwwwwww...", "..ywwwwwwwy.y", "..ywwwwwwwyy.", "..yyyyyyyyy..", "..pp.....pp.."] },
    whale: { name: "Whale", body: "#38BDF8", shade: "#BAE6FD", grid: [".............", "........s.s..", ".........s...", "......yyyy...", "....yyyyyyyy.", "...yyyyyyykyy", "y.yyyyyyyyyyy", "yyyyyyyyyycyy", ".yyywwwwwwwww", "yy..wwwwwwww.", ".....wwwwww..", ".............", "............."] },
    dog: { name: "Dog", body: "#F0B878", shade: "#A0653A", grid: [".............", ".......yyy...", "......yyyyy..", ".....wwyykyy.", ".....wwyyyyyn", "......wyyyc..", "y.....yoo....", "y...yyyyy....", ".y.yyyyyyy...", "..yyyyyyyy...", "..yyyyyyyy...", "..yyy..yyy...", "..pp...pp...."] },
    reindeer: { name: "Reindeer", body: "#BE8456", shade: "#F0D6B2", accent: "#8C5C37", grid: ["......a..a...", ".....aa.aa...", "......aaaa...", "......yyyyy..", "......yyykyy.", "......ycyyyyr", "......hhhhy..", ".ayyyyyhhyy..", "..yyyyyyyy...", "..wwwwwwyy...", "..yyyyyyyy...", "..yy....yy...", "..aa....aa..."] },
    elf: { name: "Elf", body: "#40BE78", shade: "#1E8C5C", grid: ["..........b..", ".........ww..", "......wwww...", "...wwwwwww...", "..hhhhhhhhh..", "f.ffkfffkff.f", "..fcfffffcf..", "...fffffff...", "..yhyhyhyhy..", ".fyyyyyyyyyf.", "..ddddbdddd..", "...yy...yy...", "..www...www.."] },
    santa: { name: "Santa", body: "#E23A3A", shade: "#B0242C", grid: ["......yyyx...", ".....yyyy....", "....yyyyyy...", "..xxxxxxxxx..", "..ffkfffkff..", "..fcffrffcf..", "..xxxxxxxxx..", ".y.xxxxxxx.y.", ".yyyyxxxyyyy.", ".yyyyyxyyyyy.", ".dddddbddddd.", "..yyyy.yyyy..", "..ddd...ddd.."] }
  };
  const FIXED = { o: "#FF6B57", r: "#FF6B57", v: "#8B5CF6", s: "#38BDF8", c: "#FF8FB1", k: "#1E2148", n: "#1E2148", d: "#1E2148", h: "#E83E3E", x: "#FFFFFF", f: "#FFD3B2", b: "#FFC531" };

  function hsv(h, s, v) {
    const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
    return "rgb(" + f(5) + "," + f(3) + "," + f(1) + ")";
  }
  function color(d, c, skin) {
    const main = d.ch === "y", low = "wpa".includes(d.ch);
    if (main || low) {
      if (skin === "gold") {
        if (low) return "#B87708";
        const g = d.x - d.y;
        return g === 1 || g === 2 || (g === -4 && d.y % 2 === 0) ? "#FFF1B0" : "#E8A917";
      }
      if (skin === "rainbow") return hsv(d.x / 13, main ? 0.55 : 0.8, main ? 1 : 0.95);
      return main ? c.body : d.ch === "a" ? c.accent : c.shade;
    }
    return FIXED[d.ch];
  }
  // L'ordine in cui compaiono i pallini, come nell'app: dai piedi in su, la cresta per ultima.
  for (const c of Object.values(C)) {
    c.dots = [];
    c.grid.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== ".") c.dots.push({ x, y, ch, key: ("rvs".includes(ch) ? 1000 : 0) + (12 - y) * 20 + (x * 7 + y * 13) % 11 });
    }));
    [...c.dots].sort((a, b) => a.key - b.key).forEach((d, i) => { d.order = i / c.dots.length; });
  }

  function fit(canvas) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return { w, h, dpr };
  }
  function circle(ctx, x, y, r, fill) {
    if (r <= 0) return;
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  function eye(ctx, x, y, r) {
    circle(ctx, x, y, r * 1.12, FIXED.k);
    circle(ctx, x + r * 0.3, y - r * 0.35, r * 0.32, "#fff");
  }
  // o: skin, grown da 0 a 1, ghost (colore delle ombre), hop in pallini, fall in secondi.
  function draw(ctx, id, cell, ox, oy, o = {}) {
    const c = C[id], grown = o.grown ?? 1, r = cell * 0.42;
    for (const d of c.dots) {
      let x = ox + (d.x + 0.5) * cell, y = oy + (d.y + 0.5 - (o.hop || 0)) * cell, s = 1;
      const isEye = d.ch === "k", age = Math.max(0, (grown - d.order) * c.dots.length), on = isEye || age > 0;
      if (o.ghost && !on) circle(ctx, x, oy + (d.y + 0.5) * cell, r, o.ghost);
      if (!on) continue;
      if (!isEye && grown < 1) s = Math.min(1, 0.35 + age);
      if (o.fall) {
        const t = Math.max(0, o.fall - ((d.x * 5 + d.y * 3) % 9) * 0.03);
        x += t * cell * 7; y += 26 * t * t * cell; s *= Math.max(0, 1 - t * 0.6);
      }
      if (isEye) eye(ctx, x, y, r * s); else circle(ctx, x, y, r * s, color(d, c, o.skin));
    }
  }
  window.Pallino = { C, draw, fit, color, circle, eye };
})();
