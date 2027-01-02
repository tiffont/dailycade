/* Dailycade: Snipe's stick, drawn the way the game draws it, in any skin. Shared by the game and the Store.
   draw(C, s, skin): C a 2D context; s = {T, B (screen points: top hand, middle of the blade), ba (the way the blade points),
   blade (half its length), hand (1 or -1), k (size), back (backhand)}; skin = one of SKINS or the same shape. */
(function(){
const SKINS={
  classic:{body:'#8fdd9b',shade:'#5fb46d',lit:'#d3f8d9',band:['#0e0f0f','#000'],grip:['#f7faf8','#e9eeec'],gripS:['#b9c1be','#a9b1ae'],tape:['#25282a','#34383a'],cap:'#f7faf8'},
  wood:{body:'#c99a5f',shade:'#9a6b38',lit:'#ecca94',band:['#0e0f0f','#000'],grip:['#f7faf8','#e9eeec'],gripS:['#b9c1be','#a9b1ae'],tape:['#25282a','#34383a'],cap:'#f7faf8'},
  carbon:{body:'#2c2f33',shade:'#16181b',lit:'#555b62',band:['#9deba8','#5fb46d'],grip:['#222427','#2e3134'],gripS:['#141618','#1c1e21'],tape:['#25282a','#34383a'],cap:'#9deba8'},
  flame:{body:'#ff8a2a',shade:'#d9481a',lit:'#ffd27a',band:['#ffe27a','#f2c14e'],grip:['#2a2224','#362c2e'],gripS:['#161213','#201a1b'],tape:['#e5484d','#b8262b'],cap:'#ffe27a'}};
function draw(C, s, skin) {
  const K = typeof skin === 'string' ? (SKINS[skin] || SKINS.classic) : (skin || SKINS.classic);
    const add = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k], k = s.k, HB = s.blade * k, hw = 9.5, he = 9.5 * (.5 + .5 * k), h0 = 17 * k, h1 = 15 * k;
    const bd = [Math.cos(s.ba), Math.sin(s.ba)], bn = [-bd[1] * s.hand, bd[0] * s.hand];      // along the blade, and toward its sole
    const heel = add([s.B.x, s.B.y], bd, -HB), sx = heel[0] - s.T.x, sy = heel[1] - s.T.y, sl = Math.hypot(sx, sy) || 1, u = [sx / sl, sy / sl], n = [-u[1] * s.hand, u[0] * s.hand];
    const butt = add([s.T.x, s.T.y], u, -44), L = sl + 44;
    const meet = (p, d, q, e) => { const c = d[0] * e[1] - d[1] * e[0]; if (Math.abs(c) < .12) return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / c; return add(p, d, t); };
    // the blade's curve: straight out of the heel, then bending a little toward the net by the toe
    const CV = HB * .27 * (s.back ? -1 : 1), sweep = x => -CV * Math.pow(Math.max(0, Math.min(1.05, (x - HB * .45) / (HB * 1.55))), 1.8), bl = (x, o) => add(add(heel, bd, x), bn, o + sweep(x));
    const top0 = bl(30 * k, -h0), sole0 = bl(20 * k, h0), run = (x0, x1, o) => { for (let i = 1; i <= 10; i++) { const t = i / 10; C.lineTo(...bl(x0 + (x1 - x0) * t, o(x0 + (x1 - x0) * t))); } };
    const topAt = x => -(h0 + (h1 - h0) * Math.min(1, x / (HB * 2))), soleAt = x => h0 + (h1 - h0) * Math.min(1, x / (HB * 2)), X1 = HB * 2;
    const in0 = add(add(heel, u, -30 * k), n, -he), out0 = add(add(heel, u, -20 * k), n, he), bt = add(butt, n, -hw), bo = add(butt, n, hw);
    const cIn = meet(in0, u, top0, bd), cOut = meet(out0, u, sole0, bd), c = C;
    const outline = () => { c.beginPath(); c.moveTo(...bt); c.lineTo(...in0); c.quadraticCurveTo(...cIn, ...top0); run(30 * k, X1 - 10 * k, topAt); c.quadraticCurveTo(...bl(X1, -h1), ...bl(X1 + 2 * k, -h1 * .2));
      c.quadraticCurveTo(...bl(X1, h1), ...bl(X1 - 16 * k, h1)); run(X1 - 16 * k, 20 * k, soleAt); c.lineTo(...sole0); c.quadraticCurveTo(...cOut, ...out0); c.lineTo(...bo); c.closePath(); };
    const quad = (o, a, b, w0, w1, x0, x1, fill) => { const q = [add(add(o, a, x0), b, w0), add(add(o, a, x1), b, w0), add(add(o, a, x1), b, w1), add(add(o, a, x0), b, w1)]; c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = fill; c.fill(); };
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; c.shadowOffsetY = 9 * (window.devicePixelRatio > 1 ? 1.5 : 1); outline(); c.fillStyle = K.body; c.fill(); c.restore();
    c.save(); outline(); c.clip();
    quad(butt, u, n, hw * .15, hw * 3, 0, L - 26 * k, K.shade); quad(butt, u, n, -hw * 2, -hw * .68, 0, L - 26 * k, K.lit);              // the shaft's shaded and lit edges
    for (const x of [L * .6, L * .6 + 15]) { quad(butt, u, n, -hw * 2, hw * .15, x, x + 9, K.band[0]); quad(butt, u, n, hw * .15, hw * 2, x, x + 9, K.band[1]); }
    const grip = Math.min(92, L * .4); for (let i = 0; i < 8; i++) { quad(butt, u, n, -hw * 2, hw * .15, grip * i / 8, grip * (i + 1) / 8 + .5, K.grip[i % 2]); quad(butt, u, n, hw * .15, hw * 2, grip * i / 8, grip * (i + 1) / 8 + .5, K.gripS[i % 2]); }
    // the blade: black tape wound over the middle, bare at the heel and the tip
    const t0 = HB * .5, t1 = HB * 1.78, m = 9, lean = 5 * k; for (let i = 0; i < m; i++) { const a = t0 + (t1 - t0) * i / m, b = t0 + (t1 - t0) * (i + 1) / m + .6, H2 = h0 * 1.4, q = [bl(a + lean, -H2), bl(b + lean, -H2), bl(b - lean, H2), bl(a - lean, H2)];
      c.beginPath(); q.forEach((p, j) => j ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = K.tape[i % 2]; c.fill(); }
    const edge = (o0, o1, fill) => { c.beginPath(); c.moveTo(...bl(HB * .3, o0)); run(HB * .3, HB * 2.1, () => o0); c.lineTo(...bl(HB * 2.1, o1)); run(HB * 2.1, HB * .3, () => o1); c.closePath(); c.fillStyle = fill; c.fill(); };
    edge(h0 * .55, h0 * 2, 'rgba(0,0,0,.28)'); edge(-h0 * 2, -h1 * .8, 'rgba(255,255,255,.28)');
    c.restore(); outline(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.2; c.stroke();
    quad(butt, u, n, -hw * 1.35, hw * 1.35, -3, 7, K.cap);
}
window.DCStick={draw,SKINS};
})();
