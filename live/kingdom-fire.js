/* 모글 왕국의 계속 공격하기. 빠르게 돌리는 동안에는 캐릭터가 쉬지 않고 쏘고, 쉬는 시간에는 안 쏴요.
   1) 회전수 숫자가 아니라 그 아이의 목표를 해낸 만큼(q, 1 = 목표)으로 쏴요. 그래서 누구나 똑같이 많이 쏠 수 있어요
   2) 목표의 절반부터 쏘기 시작하고, 빠를수록 자주 쏴요. 팀 평균이 목표에 닿으면 폭풍 공격이라 세 배로 쏟아지고 더 커져요
   3) 화면에 그리는 수에는 끝(MAX)이 있어요. 느린 기기에서는 덜 그리지만 맞힌 수와 보스가 깎이는 만큼은 똑같아요
   보스 체력을 얼마나 깎을지는 kingdom.js가 정해요. 여기는 몇 발을 쏘고 어떻게 보이는지만 있어요 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, FLY = .5, SPARK = .24, MAX = [90, 44, 24], STORM = 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rgb = (c, a) => a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`, R = Math.random;
  /** 1초에 몇 발: 목표의 50%면 0.5발, 목표면 1.9발, 115%부터 3.4발 */
  const rate = q => q < .5 ? 0 : q < 1 ? .5 + (q - .5) * 2.8 : Math.min(3.4, 1.9 + (q - 1) * 10);
  const make = () => ({ L: [], n: 0, hot: 0, got: 0, w: {} }), fresh = f => { f.n = 0; f.w = {}; };
  /** 한 걸음. kids [{ key, q, x, y, z 장비 크기, c 색, id 무늬 }] x가 없으면 세기만 해요. storm 팀이 목표에 닿았나, lv 0 보통 · 1 느린 기기 · 2 아주 느린 기기 */
  function step(f, kids, dt, storm, lv) {
    f.hot += ((storm ? 1 : 0) - f.hot) * (1 - Math.exp(-dt * 2.5)); f.got = 0; let shot = 0;
    for (const s of f.L) { const u0 = s.u; s.u += dt / FLY; if (u0 < 1 && s.u >= 1) f.got++; } if (f.L.length) f.L = f.L.filter(s => s.u < 1 + SPARK / FLY);
    for (const k of kids) { let w = (f.w[k.key] == null ? R() : f.w[k.key]) + rate(k.q) * (1 + STORM * f.hot) * dt; while (w >= 1) { w--; f.n++; shot++; add(f, k, lv); } f.w[k.key] = w; }
    return shot;
  }
  function add(f, k, lv) { if (k.x == null || f.L.length >= MAX[lv || 0]) return; f.L.push({ x: k.x, y: k.y, ox: R(), oy: R() * 2 - 1, h: .5 + R() * 1.3, z: k.z * (1 + .22 * f.hot), c: k.c, id: k.id, u: 0, a: R() * TAU }); }
  /** 마무리 한 번: 모두 n발씩 한꺼번에 */
  function burst(f, kids, n, lv) { for (const k of kids) for (let i = 0; i < n; i++) { f.n++; add(f, k, lv); const s = f.L[f.L.length - 1]; if (s) s.u = -i * .22 - R() * .15; } }
  /** x, y 보스 몸 가운데, bs 보스 크기, S 1m, dir 보스가 오른쪽이면 1, emblem 무늬 그리기 */
  function draw(g, f, x, y, bs, S, dir, lv, emblem) {
    if (!f.L.length) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; const n = lv ? 3 : 5;
    for (const s of f.L) {
      if (s.u < 0) continue; const tx = x - dir * bs * (.25 + .7 * s.ox), ty = y + s.oy * bs * 1.25, P = v => [s.x + (tx - s.x) * v, s.y + (ty - s.y) * v - Math.sin(v * Math.PI) * S * s.h];
      if (s.u < 1) {
        const a = P(Math.max(0, s.u - .2)), b = P(Math.max(0, s.u - .09)), h = P(s.u), w = S * .2 * s.z; g.strokeStyle = rgb(s.c, .5); g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(h[0], h[1]); g.stroke(); g.strokeStyle = rgb([255, 255, 255], .95); g.lineWidth = w * .45; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(h[0], h[1]); g.stroke();
        g.fillStyle = rgb(s.c); g.beginPath(); g.arc(h[0], h[1], w * .95, 0, TAU); g.fill(); if (!lv) emblem(s.id, h[0], h[1], w * .8);
      } else { const v = clamp((s.u - 1) * FLY / SPARK, 0, 1), d = S * s.z * (.2 + .75 * Math.sqrt(v)); g.globalAlpha = 1 - v; g.strokeStyle = rgb(s.c); g.lineWidth = S * .1 * s.z; g.beginPath(); for (let i = 0; i < n; i++) { const a = s.a + i * TAU / n; g.moveTo(tx + Math.cos(a) * d * .45, ty + Math.sin(a) * d * .45); g.lineTo(tx + Math.cos(a) * d, ty + Math.sin(a) * d); } g.stroke(); g.globalAlpha = 1; }
    }
    g.restore();
  }
  window.DaeseKingdomFire = { rate, make, fresh, step, burst, draw, MAX };
})();
