/* 대세 선수 캐릭터: 뒤에서 본 BMX 선수 그림과 캐릭터 꾸미기예요. 경기 화면(live/race.js)와 아이 정보가 같이 써요.
   - 꾸민 모습은 글자 20개짜리 짧은 줄로 기록장 아이정보 '꾸미기' 칸에 남아요. 그래서 폰에서 고른 모습이 노트북 경기 화면에도 나와요.
   - 색은 모두 rgb()로 적어요. 다른 팀 사이트를 만들 때 이 파일은 rgb(255,61,154)만 그 팀 색으로 바뀌고 나머지는 그대로예요 (tools/make-team-site.js). */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const rgb = (c, a) => a == null || a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lum = c => (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255;
  const inkOn = c => lum(c) > .47 ? 'rgb(0,0,0)' : 'rgb(255,255,255)';
  // 색 번호는 기록장에 남으니 순서를 바꾸지 말고 뒤에만 더해요
  const PAL = [
    ['분홍', [255, 61, 154]], ['노랑', [255, 217, 26]], ['파랑', [44, 98, 255]], ['하양', [246, 246, 246]], ['초록', [18, 176, 84]], ['빨강', [232, 28, 36]], ['하늘', [84, 220, 255]], ['주황', [255, 132, 20]],
    ['보라', [150, 70, 255]], ['연두', [186, 255, 50]], ['검정', [38, 38, 42]], ['회색', [150, 156, 168]], ['남색', [24, 36, 112]], ['민트', [64, 230, 180]], ['연분홍', [255, 176, 208]], ['밤색', [130, 74, 40]],
    ['금색', [255, 190, 40]], ['은색', [200, 210, 224]]
  ];
  const TOPS = ['없음', '가로줄', '세로줄', '사선', '반반', '체크', '브이', '별', '번개'], HELS = ['없음', '한 줄', '두 줄', '반반', '위아래', '사선', '체크', '별'], SLPS = ['없음', '한 줄', '두 줄', '줄무늬', '세로줄'], PANS = ['없음', '옆줄', '두 줄', '줄무늬', '무릎 띠', '짝짝이'], HATS = ['없음', '왕관'], WLS = ['없음', '빛나는 바퀴'], FXS = ['없음', '별가루', '불꽃', '무지개'];
  // 모습 한 벌: 옷 색·무늬·무늬 색, 헬멧 색·무늬·무늬 색, 장갑, 바지, 신발, 자전거
  const KEYS = ['top', 'tp', 'tc', 'hel', 'hp', 'hc', 'glv', 'pan', 'sho', 'bik', 'sl', 'slp', 'slc', 'pp', 'pc', 'shc', 'hat', 'wl', 'fx', 'gf1', 'gf2', 'gw1', 'gw2'], MAXV = { gf1: 12, gf2: 36, gw1: 12, gw2: 36, tp: TOPS.length, hp: HELS.length, slp: SLPS.length, pp: PANS.length, hat: HATS.length, wl: WLS.length, fx: FXS.length };
  // 배지를 딴 아이만 고르는 꾸미기: [칸, 번호, 배지 이름, 꾸미기 이름]. 칸이 '색'이면 모든 색 고르기에 나와요.
  // 1등이나 순위로 받는 배지는 넣지 않아요. 어려도 꾸준히 하면 받는 배지만 넣어요.
  // 비밀이에요: 아직 못 딴 건 화면 어디에도 안 보이고, 사용법에도 적지 않아요. 배지 이름은 board/index.html의 BADGES와 같아야 해요
  const LOCKS = [
    ['tp', 7, '기록 10', '별 무늬 옷'], ['tp', 8, '연속왕', '번개 무늬 옷'], ['hp', 7, '훈련 10일', '별 무늬 헬멧'], ['색', 16, '훈련 30일', '금색'], ['색', 17, '웨이트 완주', '은색'],
    ['wl', 1, '포도농부', '빛나는 바퀴'], ['fx', 1, '정답 100', '별가루 꼬리'], ['fx', 2, '네 구간 신기록', '불꽃 꼬리'], ['fx', 3, '스타트힐 100번', '무지개 꼬리'], ['hat', 1, '개근상', '왕관']
  ];
  const lockOf = (k, v) => LOCKS.find(x => x[1] === v && (x[0] === k || (x[0] === '색' && !MAXV[k])));
  // 오로라 자전거의 빛 색 gf(프레임)·gw(바퀴)는 0~400이라 글자 두 개씩으로 남겨요
  const glows = o => { for (const k of ['gf', 'gw']) o[k] = o[k + 1] == null ? 140 : Math.min(400, o[k + 1] * 36 + o[k + 2]); return o; };
  const pack = o => 'L' + KEYS.map(k => (k[0] === 'g' && k[2] > 0 ? k[2] === '1' ? Math.floor((o[k.slice(0, 2)] ?? 140) / 36) : (o[k.slice(0, 2)] ?? 140) % 36 : o[k]).toString(36)).join('');
/** 기록장의 짧은 줄을 모습으로. 나중에 칸이 늘어도 앞 칸은 그대로 읽고, 모자란 칸은 기본값으로 채워요 */
  function parse(s) {
    if (!/^L[0-9a-z]{10,40}$/.test(s || '')) return null; const o = {};
    for (let i = 0; i < KEYS.length && i + 1 < s.length; i++) { const v = parseInt(s[i + 1], 36); if (v >= (MAXV[KEYS[i]] || PAL.length)) return null; o[KEYS[i]] = v; }
    return Object.assign({ gf: 140, gw: 140, sl: o.top, slp: 0, slc: o.tc, pp: 1, pc: o.top, shc: 3, hat: 0, wl: 0, fx: 0 }, glows(o));
  }
  /** 아직 안 꾸민 아이의 모습: 검은 옷(8번부터는 흰 옷)에 헬멧과 팔 띠만 포인트 색. 0~11번이 서로 다 달라요 */
  const ACC = [5, 6, 1, 4, 7, 8, 0, 3, 2, 5, 4, 7], KITS = 12;
  function base(i) { i = ((i % KITS) + KITS) % KITS; const a = ACC[i], w = i > 7, t = w ? 3 : 10; return { top: t, tp: 0, tc: a, hel: a, hp: 1, hc: t, glv: 10, pan: 10, sho: 11, bik: 11, sl: t, slp: 1, slc: a, pp: 0, pc: a, shc: 3, hat: 0, wl: 0, fx: 0, gf: 140, gw: 140 }; }

  // ---------- 선수 그림 (뒤에서 본 모습, 1 = 1m, 바닥이 y 0) ----------
  const SKIN = [232, 184, 150], BLACK = [0, 0, 0], WHITE = [255, 255, 255];
  function limb(g, pts, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * .46 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
  const RAIN = [[255, 70, 70], [255, 150, 40], [255, 225, 60], [70, 220, 110], [70, 170, 255], [170, 100, 255]];
  /** 달릴 때 뒤에 남는 꼬리. x, y = 바퀴 자리(화면), sc = 1m 크기, k = 빠르기 0~1 */
  function trail(g, o) {
    const { x, y, sc, t, k } = o;
    if (o.fx === 3) { for (let i = 0; i < 6; i++) { const dx = (i - 2.5) * .05 * sc, wv = Math.sin(t * 9 + i * .5) * .03 * sc; g.strokeStyle = rgb(RAIN[i], .85); g.lineWidth = sc * .052; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x + dx, y - sc * .2); g.quadraticCurveTo(x + dx + wv, y, x + dx * 1.9 + wv * 2, y + sc * .34 * k); g.stroke(); } return; }
    for (let i = 0; i < 7; i++) {
      const u = (t * (o.fx === 2 ? 2.8 : 1.7) + i / 7) % 1, sd = i % 2 ? 1 : -1, px = x + sd * sc * (.04 + u * (.16 + (i % 3) * .07)) * (o.fx === 2 ? .6 : 1.3), py = y - sc * (o.fx === 2 ? .02 + u * .42 : .04 + Math.sin(u * 2.6) * .34) * k, r = sc * (o.fx === 2 ? .12 : .085) * (1 - u * .75);
      if (o.fx === 2) { g.fillStyle = u < .35 ? `rgba(255,232,110,${.95 * (1 - u)})` : `rgba(255,96,20,${.95 * (1 - u)})`; g.beginPath(); g.moveTo(px - r, py); g.quadraticCurveTo(px - r, py - r * 1.3, px, py - r * 2.4); g.quadraticCurveTo(px + r, py - r * 1.3, px + r, py); g.quadraticCurveTo(px, py + r, px - r, py); g.fill(); }
      else { g.fillStyle = i % 3 ? `rgba(255,236,120,${1 - u * .7})` : `rgba(255,255,255,${1 - u * .7})`; star(g, px, py, r); g.fill(); }
    }
  }
  /** 오로라가 지나간 자리에 남는 옅은 바퀴 빛. c = 빛 색 */
  function streak(g, o) {
    const { x, y, sc, k, c } = o, h = sc * (.16 + .34 * k); if (sc < 9) return;
    for (const [w, a] of [[.13, .2], [.055, .5]]) { const gr = g.createLinearGradient(0, y - sc * .06, 0, y + h); gr.addColorStop(0, rgb(c, a)); gr.addColorStop(1, rgb(c, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w * sc * .7, y - sc * .06); g.lineTo(x + w * sc * .7, y - sc * .06); g.lineTo(x + w * sc * 1.5, y + h); g.lineTo(x - w * sc * 1.5, y + h); g.closePath(); g.fill(); }
  }
  const OUT = 'rgb(10,10,16)', W0 = .024;
  /** 둥근 팔다리 한 토막: a에서 b까지, 굵기 ra에서 rb. 옆이 어둡고 가운데가 밝아서 둥글게 보여요. pat: [가로띠 자리들] 또는 '|' */
  function tube(g, ax, ay, bx, by, ra, rb, cc, pat, pcol, deep) {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || .001, r = Math.max(ra, rb); g.save(); g.translate(ax, ay); g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    g.beginPath(); g.moveTo(-ra, 0); g.bezierCurveTo(-ra * 1.04, len * .35, -rb * 1.04, len * .7, -rb, len); g.arc(0, len, rb, Math.PI, 0, true); g.bezierCurveTo(rb * 1.04, len * .7, ra * 1.04, len * .35, ra, 0); g.arc(0, 0, ra, 0, Math.PI, true); g.closePath();
    g.lineWidth = W0 * 2; g.strokeStyle = OUT; g.stroke();
    const k = deep || 0, edge = typeof pat === 'number', sh = (q, a, b) => mixC(mixC(q, BLACK, a), WHITE, b), G = q => { const gr = g.createLinearGradient(-r, 0, r, 0); gr.addColorStop(0, rgb(sh(q, .34 + k, 0))); gr.addColorStop(.38, rgb(sh(q, k, .1 * (1 - k * 2)))); gr.addColorStop(.62, rgb(sh(q, .05 + k, 0))); gr.addColorStop(1, rgb(sh(q, .42 + k, 0))); return gr; };
    g.fillStyle = G(cc); g.fill();
    if (pat) { g.clip(); g.fillStyle = edge ? rgb(sh(pcol, .06 + k, 0)) : G(pcol); if (pat === '|') g.fillRect(-r * .28, -ra, r * .56, len + ra + rb); else if (typeof pat === 'number') g.fillRect(pat * r - r * .24, -ra, r * .48, len + ra + rb); else for (const [u, w] of pat) g.fillRect(-r * 1.3, len * u, r * 2.6, w); }
    g.restore();
  }
  /** 옷 무늬 (몸통 자리에, 지금 색으로). tall: 별이 안 눌려 보이게 세로로 늘리는 만큼 */
  function topMark(g, tp, tall) {
    if (tp === 1) for (let i = 0; i < 3; i++) g.fillRect(-.4, -1.43 + i * .15, .8, .075);
    else if (tp === 2) for (let i = -2; i < 3; i++) g.fillRect(i * .115 - .027, -1.6, .054, .8);
    else if (tp === 3) { g.beginPath(); g.moveTo(-.4, -1.3); g.lineTo(.1, -1.6); g.lineTo(.4, -1.6); g.lineTo(-.4, -1.08); g.closePath(); g.fill(); g.beginPath(); g.moveTo(.4, -1.3); g.lineTo(.4, -1.13); g.lineTo(0, -.9); g.lineTo(-.24, -.9); g.closePath(); g.fill(); }
    else if (tp === 4) g.fillRect(0, -1.6, .5, .8);
    else if (tp === 5) { for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) if ((x + y) & 1) g.fillRect(-.33 + x * .11, -1.5 + y * .11, .11, .11); }
    else if (tp === 6) for (const y of [-1.39, -1.19]) { g.beginPath(); g.moveTo(-.4, y - .16); g.lineTo(0, y + .1); g.lineTo(.4, y - .16); g.lineTo(.4, y - .06); g.lineTo(0, y + .2); g.lineTo(-.4, y - .06); g.closePath(); g.fill(); }
    else if (tp === 7) for (const [x, y, r] of [[0, -1.235, .118], [-.18, -1.33, .05], [.18, -1.33, .05]]) { g.save(); g.translate(x, y); g.scale(1, tall); star(g, 0, 0, r); g.fill(); g.restore(); }   // 별: 가운데 크게 하나, 어깨에 작게 둘
    else if (tp === 8) { g.beginPath(); g.moveTo(.2, -1.56); g.lineTo(-.16, -1.22); g.lineTo(.0, -1.22); g.lineTo(-.14, -.92); g.lineTo(.22, -1.29); g.lineTo(.06, -1.29); g.lineTo(.32, -1.56); g.closePath(); g.fill(); }
  }
  /** 헬멧 무늬 1~6 (별은 따로 그려요) */
  function helMark(g, hp) {
    if (hp === 1) { g.beginPath(); g.moveTo(-.062, -1.9); g.lineTo(.062, -1.9); g.lineTo(.03, -1.4); g.lineTo(-.03, -1.4); g.closePath(); g.fill(); }
    else if (hp === 2) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * .035, -1.9); g.lineTo(sd * .095, -1.9); g.lineTo(sd * .06, -1.4); g.lineTo(sd * .022, -1.4); g.closePath(); g.fill(); }
    else if (hp === 3) g.fillRect(0, -1.95, .3, .6);
    else if (hp === 4) g.fillRect(-.3, -1.95, .6, .26);
    else if (hp === 5) { g.beginPath(); g.moveTo(-.1, -1.9); g.lineTo(.06, -1.9); g.lineTo(.22, -1.55); g.lineTo(.22, -1.4); g.lineTo(.12, -1.4); g.closePath(); g.fill(); }
    else if (hp === 6) { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!((x + y) & 1)) g.fillRect(-.225 + x * .09, -1.89 + y * .09, .09, .09); }
  }
  /** 왕관: 멀리서도 보이게 헬멧 위에 */
  function crown(g) {
    g.beginPath(); g.moveTo(-.15, -1.85); g.lineTo(-.185, -2.06); g.lineTo(-.085, -1.96); g.lineTo(0, -2.1); g.lineTo(.085, -1.96); g.lineTo(.185, -2.06); g.lineTo(.15, -1.85); g.quadraticCurveTo(0, -1.81, -.15, -1.85); g.closePath();
    g.lineWidth = .045; g.strokeStyle = OUT; g.stroke(); g.fillStyle = 'rgb(255,205,50)'; g.fill();
    g.fillStyle = 'rgb(255,61,154)'; for (const x of [-.08, 0, .08]) { g.beginPath(); g.arc(x, -1.885, .02, 0, 7); g.fill(); }
  }
  // ---------- 산 옷가지가 티 나게 (등급 1·2·3, 비쌀수록 눈에 띄어요) ----------
  // look.wear는 '헬멧·옷·장갑·신발' 등급 네 자리예요 (live/gear.js의 wear). 아이가 고른 색과 무늬는 그대로 두고 그 위에 얹어요.
  // 1 포인트 색 덧댐, 2 짙은 옆판과 반사 줄, 3 카본 판과 빛나는 줄. 금색과 은색은 배지로 받는 색이라 안 써요
  const wearOf = L => { const w = L.wear || ''; return [+w[0] || 0, +w[1] || 0, +w[2] || 0, +w[3] || 0]; };
  /** 바탕색 위에서 눈에 띄는 색: 고른 무늬 색이 잘 보이면 그대로, 비슷하면 하양이나 검정 */
  const trim = (base, want) => Math.abs(base[0] - want[0]) + Math.abs(base[1] - want[1]) + Math.abs(base[2] - want[2]) > 190 ? want : lum(base) > .5 ? [30, 31, 40] : [250, 250, 252];
  /** 빛나는 줄의 색: 어두운 색은 하얀 빛으로 */
  const lit = c => lum(c) < .2 ? [225, 240, 255] : mixC(c, WHITE, .12);
  /** 지금 길을 따라 빛나는 줄. w = 가운데 굵기. 작게 그릴 때는 두 겹만 (여럿이 달려도 가볍게) */
  const GLOW = [[4.6, .3, 0], [2.3, .95, .08], [.8, 1, .8]], GLOW2 = [[4.2, .42, 0], [1.9, 1, .16]], GLOW1 = [[2.6, 1, .3]]; let few = false;
  function glowLine(g, w, c, tiny) { const q = lit(c); for (const [k, a, m] of !few ? GLOW : tiny ? GLOW1 : GLOW2) { g.lineWidth = w * k; g.strokeStyle = rgb(mixC(q, WHITE, m), a); g.stroke(); } }
  const both = (g, f) => { for (const sd of [-1, 1]) { g.save(); g.scale(sd, 1); f(sd); g.restore(); } };
  const shape = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
  /** 옷 몸통 (등이나 가슴 자리, 오려 둔 안쪽에). late: 그늘을 입힌 뒤에 얹는 줄 */
  function wearTop(g, t, A, B, late) {
    if (!t) return; const C = trim(A, B), D = t === 3 ? [26, 27, 34] : mixC(A, BLACK, lum(A) > .3 ? .55 : .0), DK = t === 2 && lum(A) <= .3 ? mixC(A, WHITE, .3) : D;
    const side = () => { g.beginPath(); g.moveTo(.3, -1.27); g.lineTo(.225, -1.27); g.quadraticCurveTo(.13, -1.17, .105, -.97); g.lineTo(.3, -.97); g.closePath(); }, yoke = () => { g.beginPath(); g.moveTo(.06, -1.52); g.lineTo(.13, -1.4); g.quadraticCurveTo(.17, -1.33, .31, -1.3); g.lineTo(.31, -1.52); g.closePath(); };
    if (!late) both(g, () => {
      if (t > 1) { side(); g.fillStyle = rgb(DK); g.fill(); } yoke(); g.fillStyle = rgb(t === 3 ? D : C); g.fill();
    });
    if (!late || t < 2) return; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * .06, -1.52); g.lineTo(s * .13, -1.4); g.quadraticCurveTo(s * .17, -1.33, s * .31, -1.3); g.moveTo(s * .235, -1.28); g.quadraticCurveTo(s * .13, -1.17, s * .105, -.97); }
    if (t === 3) glowLine(g, .02, trim(D, B)); else { g.lineWidth = .02; g.strokeStyle = 'rgb(246,249,255)'; g.stroke(); }
  }
  /** 헬멧 (뒤통수 자리, 오려 둔 안쪽에) */
  function wearHel(g, t, A, B, late) {
    if (!t) return; const C = trim(A, B), D = [26, 27, 34], wing = () => { g.beginPath(); g.moveTo(.24, -1.8); g.quadraticCurveTo(.13, -1.68, .1, -1.4); g.lineTo(.24, -1.4); g.closePath(); };
    if (!late) both(g, () => {
      if (t === 1) { shape(g, [.24, -1.6, .15, -1.53, .1, -1.4, .24, -1.4]); g.fillStyle = rgb(C); } else { wing(); g.fillStyle = rgb(t === 3 ? D : C); } g.fill();
    });
    if (!late || t < 2) return; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * .205, -1.76); g.quadraticCurveTo(s * .13, -1.66, s * .1, -1.4); }
    if (t === 3) glowLine(g, .02, trim(D, B)); else { g.lineWidth = .02; g.strokeStyle = 'rgb(246,249,255)'; g.stroke(); }
  }
  /** 헬멧 챙 (머리 너머로 보여요). 2 조금 크고 반사 테, 3 더 크고 빛나는 테 */
  function wearPeak(g, t, A, B) {
    if (t < 2) return; const D = [26, 27, 34], w = t === 3 ? .235 : .2, h = t === 3 ? -1.925 : -1.895, m = t === 3 ? -2.005 : -1.965, rim = () => { g.beginPath(); g.moveTo(-.165, -1.74); g.lineTo(-w, h); g.quadraticCurveTo(0, m, w, h); g.lineTo(.165, -1.74); };
    rim(); g.closePath(); g.lineWidth = W0 * 2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(t === 3 ? D : trim(A, B)); g.fill();
    g.beginPath(); for (const x of [-.09, 0, .09]) { g.moveTo(x * .8, -1.85); g.lineTo(x, (h + m) / 2 + .05); } g.lineWidth = .022; g.strokeStyle = t === 3 ? 'rgb(74,77,92)' : 'rgba(0,0,0,.45)'; g.stroke();
    rim(); if (t === 3) glowLine(g, .02, trim(D, B)); else { g.lineWidth = .02; g.strokeStyle = 'rgb(246,249,255)'; g.stroke(); }
  }
  /** 어깨 덮개: 위팔 맨 위. 2 포인트 색과 반사 줄, 3 카본 판과 빛나는 줄 */
  function wearCap(g, t, ax, ay, bx, by, r, A, B) {
    if (t < 2) return; const D = [26, 27, 34], n = t === 3 ? 1.5 : 1.22, l = t === 3 ? r * 1.75 : r * 1.25; g.save(); g.translate(ax, ay); g.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2);
    g.beginPath(); g.moveTo(-r * n, l); g.quadraticCurveTo(-r * n, -r * .9, 0, -r * (n - .1)); g.quadraticCurveTo(r * n, -r * .9, r * n, l); g.quadraticCurveTo(0, l * .72, -r * n, l); g.closePath(); g.lineWidth = W0 * 1.6; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(t === 3 ? D : trim(A, B)); g.fill();
    g.beginPath(); g.moveTo(-r * n * .92, l * .86); g.quadraticCurveTo(0, l * .56, r * n * .92, l * .86); if (t === 3) glowLine(g, .022, trim(D, B)); else { g.lineWidth = .018; g.strokeStyle = lum(trim(A, B)) > .8 ? 'rgb(60,64,78)' : 'rgb(246,249,255)'; g.stroke(); } g.restore();
  }
  /** 장갑 손목과 소매 끝의 띠: a에서 b로 가는 팔의 u 자리에. r = 팔 굵기 */
  function wearCuff(g, t, ax, ay, bx, by, u, r, A, B) {
    if (!t) return; const C = trim(A, B), w = r * [0, 2.25, 2.6, 2.9][t], h = r * [0, .5, .85, 1.1][t]; g.save(); g.translate(mix(ax, bx, u), mix(ay, by, u)); g.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2);
    rr(g, -w / 2, -h / 2, w, h, r * .25); if (!few) { g.lineWidth = W0 * 1.4; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = rgb(t === 3 ? [26, 27, 34] : C); g.fill(); if (t > 1) { g.beginPath(); g.moveTo(-w * .46, 0); g.lineTo(w * .46, 0); if (t === 2) { g.lineWidth = h * .3; g.strokeStyle = lum(C) > .8 ? 'rgb(60,64,78)' : 'rgb(246,249,255)'; g.stroke(); } else glowLine(g, h * .24, trim([26, 27, 34], B), true); } g.restore();
  }
  /** 신발 뒤꿈치. (x, y) = 밑창 윗선 가운데 */
  function wearShoe(g, t, x, y, A, B) {
    if (!t) return; const C = trim(A, B); g.save(); g.translate(x, y);
    if (t === 1) { rr(g, -.017, -.085, .034, .078, .008); g.fillStyle = rgb(C); g.fill(); }
    else { shape(g, [-.044, -.11, .044, -.11, .036, -.012, -.036, -.012]); g.fillStyle = rgb(t === 3 ? [26, 27, 34] : C); g.fill(); if (!few) { g.lineWidth = .012; g.strokeStyle = OUT; g.stroke(); } g.beginPath(); if (t === 2) { g.moveTo(-.036, -.062); g.lineTo(.036, -.062); g.lineWidth = .018; g.strokeStyle = lum(C) > .8 ? 'rgb(60,64,78)' : 'rgb(246,249,255)'; g.stroke(); } else { g.moveTo(-.05, .008); g.lineTo(.05, .008); g.moveTo(0, -.095); g.lineTo(0, -.03); glowLine(g, .02, trim([26, 27, 34], B), true); } }
    g.restore();
  }
  function draw(g, o) {
    const M0 = g.getTransform ? g.getTransform() : null; few = !!M0 && Math.hypot(M0.a, M0.b) < 130;
    const L = o.look, [wM, wT, wG, wS] = wearOf(L), c = k => PAL[L[k]][1], col = c('top'), slv = c('sl'), hel = c('hel'), pan = c('pan'), pc = c('pc'), TC = rgb(c('tc')), HT = rgb(c('hc'));
    const H = o.h || 1, HW = 1 + (H - 1) * .6, HIP0 = 1 + (H - 1) * .62;   // 키: 자전거와 바퀴는 누구나 같은 크기이고 몸만 커지고 작아져요 (통째로 줄이면 뒤에 선 것처럼 보여요)
    // man 0~1: 매뉴얼 (엉덩이를 뒷바퀴 위로 낮게 빼고 팔을 펴서 앞바퀴를 무릎 높이까지만 들어요), sq 0~1: 펌핑 (꼭대기에서 몸을 접고 내려가며 펴요)
    // push 0~1: 피니시 밀기 (앞바퀴는 똑바로 두고, 몸을 깊이 숙이며 엉덩이를 뒤로 낮게 빼고 팔을 쭉 펴서 자전거를 앞으로 밀어요)
    const mn = o.man || 0, pu = o.push || 0, sq = (o.sq || 0) * (1 - pu), HIP = HIP0 - .03 * H - .27 * H * mn - .14 * sq - .25 * H * pu, BY = -.92 - .16 * mn * clamp((H - .7) * 4, .3, 1) - .03 * pu, BW = 1 - .14 * pu;   // BY 핸들 높이, BW 핸들 너비 (앞으로 밀면 멀어져서 조금 작아 보여요)
    const TS = 1 - .36 * (1 - pu) - .6 * pu - .1 * sq + .04 * mn;   // 실제 레이싱처럼 몸을 앞으로 깊이 숙여서, 뒤에서 보면 등이 짧아 보이고 머리는 어깨 너머로 보여요
    const lift = o.air ? .1 : 0, sn = Math.sin(o.ph), hard = o.air || mn > .2 || pu > .2 ? 0 : clamp((o.cad - 60) / 80, 0, 1), sway = sn * .022 * (.35 + hard), tilt = -sn * .05 * hard;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.bike && o.bike.gb) { const gr = g.createRadialGradient(0, -.24, .03, 0, -.24, .56); gr.addColorStop(0, rgb(o.bike.gb, .62)); gr.addColorStop(.45, rgb(o.bike.gb, .26)); gr.addColorStop(1, rgb(o.bike.gb, 0)); g.fillStyle = gr; g.fillRect(-.56, -.8, 1.12, 1.12); }   // 오로라: 바퀴 둘레로 번지는 빛
    const part = (...a) => tube(g, ...a);
    // 자전거 앞쪽: 핸들. 페달을 세게 밟을수록 자전거가 좌우로 조금 흔들려요
    const bike = f => { g.save(); g.rotate(tilt); f(); g.restore(); }, BK = o.bike && o.bike.id ? o.bike.a : c('bik'), BK2 = o.bike && o.bike.id ? o.bike.b : BK, GA = o.bike && o.bike.ga, GB = o.bike && o.bike.gb, GL = L.glv === 10 ? [30, 30, 38] : c('glv');
    if (mn > .05) {   // 매뉴얼: 살짝 들어 올린 앞바퀴. 똑바로 두니까 뒷바퀴 위, 다리 사이로만 보여요
      const y = -.5 * mn; g.save(); g.globalAlpha *= clamp(mn * 2.5, 0, 1); g.translate(0, y);
      for (const [w, cc] of [[.05, OUT], [.028, rgb(BK)]]) for (const sd of [-1, 1]) limb(g, [sd * .062, -.5, sd * .062, -.24], w, cc);
      rr(g, -.046, -.5, .092, .5, .046); g.fillStyle = 'rgb(18,18,22)'; g.fill(); rr(g, -.017, -.48, .034, .46, .017); g.fillStyle = 'rgb(62,62,70)'; g.fill(); g.restore();
    }
    bike(() => { limb(g, [-.45 * BW, BY, .45 * BW, BY], .05, OUT); limb(g, [-.45 * BW, BY, .45 * BW, BY], .026, 'rgb(190,194,204)'); limb(g, [-.17, BY + .01, -.08, BY + .26, .08, BY + .26, .17, BY + .01], .024, rgb(GA || mixC(BK2, BLACK, .2))); });
    // 팔: 어깨에서 팔꿈치를 조금 벌려 핸들까지
    const SB = L.slp === 1 ? [[.5, .06]] : L.slp === 2 ? [[.3, .035], [.62, .035]] : L.slp === 3 ? [[.3, .036], [.55, .036], [.8, .036], [1.05, .036]] : L.slp === 4 ? '|' : null, SC = c('slc');
    for (const sd of [-1, 1]) {
      const sx = sd * .215 * HW + sway, sy = -HIP - .385 * TS * H - lift * .5, hx = sd * .385 * BW - tilt * 1.06, hy = BY - .015 + sd * tilt * .32;
      const ex = mix(sd * (.43 + .05 * sq) * mix(1, HW, .6) + sway * .6, (sx + hx) / 2 + sd * .05, Math.max(mn, pu)), ey = mix(mix(sy, hy, .3), (sy + hy) / 2 + .03, Math.max(mn, pu));   // 팔꿈치를 옆으로 벌려요
      part(ex, ey, hx, hy, .06 * HW, .046 * HW, slv, L.slp === 3 ? [[.3, .034], [.55, .034]] : L.slp === 4 ? SB : null, SC, .14);
      part(mix(ex, hx, .72), mix(ey, hy, .72), hx, hy + .012, .054, .056, GL); wearCuff(g, wG, ex, ey, hx, hy, .7, .052, GL, GL);
      part(sx, sy, ex, ey, .083 * HW, .066 * HW, slv, SB, SC); wearCuff(g, wT, sx, sy, ex, ey, .86, .06 * HW, slv, c('tc')); wearCap(g, wT, sx, sy, ex, ey, .083 * HW, slv, c('tc'));
    }
    // 다리: 옆에서 본 실제 다리 길이로 무릎 자리를 셈해서, 무릎이 자전거 옆에 붙어 위아래로 곧게 움직여요
    const TH = .435 * H, SHN = .435 * H, hipH = HIP + lift * .3, PB = L.pp === 2 ? [[.24, .042], [.44, .042]] : L.pp === 3 ? [[.1, .048], [.36, .048], [.62, .048], [.88, .048]] : L.pp === 4 ? [[.12, .085]] : null;
    const legs = [-1, 1].map(sd => {
      const a0 = o.ph + (sd > 0 ? 0 : Math.PI), lv = sd > 0 ? .15 : Math.PI - .15, a = o.air || mn > .5 || pu > .4 ? lv : a0, fx = .24 + .26 * mn + .32 * pu + .17 * Math.cos(a), fy = .3 - .17 * Math.sin(a) + .075 + lift * .5;   // 발목: 앞뒤, 높이
      const dx = fx, dy = fy - hipH, d = clamp(Math.hypot(dx, dy), .1, TH + SHN - .002), b = Math.acos(clamp((TH * TH + d * d - SHN * SHN) / (2 * TH * d), -1, 1)), q = Math.atan2(dy, dx) + b;
      return { sd, far: TH * Math.cos(q), ky: -(hipH + TH * Math.sin(q)), fy: -fy, up: fy };
    }).sort((a, b) => b.up - a.up);
    for (const l of legs) {
      const sd = l.sd, hx = sd * .088 * HW + sway, kx = sd * (.104 + .012 * clamp(l.far, 0, .4) / .4) + sway * .3, ky = l.ky - l.far * .1, ax = sd * .118, ay = l.fy, cc = L.pp === 5 && sd > 0 ? pc : pan;
      bike(() => { limb(g, [sd * .05, -.3, sd * .07, ay + .09], .04, OUT); limb(g, [sd * .05, -.3, sd * .07, ay + .09], .022, 'rgb(150,154,164)'); rr(g, sd > 0 ? .07 : -.185, ay + .075, .115, .035, .012); g.fillStyle = 'rgb(58,60,70)'; g.fill(); });   // 크랭크, 페달
      part(hx, -hipH + .03, kx, ky, .098 * HW, .07 * HW, cc, L.pp === 1 ? sd * .6 : null, pc, .1);                               // 허벅지: 무늬는 늘 보이는 종아리에만 넣어요 (무릎이 앞으로 가면 짧아 보여요)
      part(kx, ky, ax, ay, .069 * HW, .043 * HW, cc, L.pp === 1 ? sd * .6 : PB, pc);                  // 종아리
      // 신발: 뒤꿈치와 밑창
      const S = c('sho'), sy = ay + .072; part(ax, ay + .012, ax, sy - .028, .043, .047, S); g.fillStyle = OUT; rr(g, ax - .064, sy - .012, .128, .04, .012); g.fill(); g.fillStyle = rgb(c('shc')); rr(g, ax - .052, sy - .006, .104, .025, .008); g.fill(); wearShoe(g, wS, ax, sy, S, c('shc'));
    }
    // 자전거 뒤쪽: 프레임, 안장, 뒷바퀴. 앞으로 밀면 자전거가 몸보다 앞으로 나가요
    bike(() => {
      g.translate(0, -.04 * pu); g.scale(1 - .07 * pu, 1 - .07 * pu);
      if (L.wl || GB) { g.fillStyle = GB ? rgb(GB, .17) : 'rgba(200,130,255,.15)'; for (const q of [.062, .045, .03, .016]) { rr(g, -.05 - q, -.515 - q, .1 + q * 2, .515 + q * 1.5, .05 + q); g.fill(); } }
      rr(g, -.05, -.515, .1, .515, .05); g.fillStyle = 'rgb(18,18,22)'; g.fill(); rr(g, -.018, -.495, .036, .475, .018); g.fillStyle = 'rgb(62,62,70)'; g.fill();
      g.strokeStyle = 'rgb(96,96,106)'; g.lineWidth = .011; for (let i = 0; i < 6; i++) { const y = -((i + (o.roll % 1)) / 6) * .48 - .012; g.beginPath(); g.moveTo(-.04, y); g.lineTo(.04, y - .018); g.stroke(); }
      if (L.wl || GB) { g.lineWidth = .024; g.strokeStyle = GB ? rgb(mixC(GB, WHITE, .3)) : 'rgb(220,170,255)'; rr(g, -.05, -.515, .1, .512, .05); g.stroke(); }
      for (const sd of [-1, 1]) { limb(g, [sd * .07, -.255, sd * .04, -.58], .058, OUT); limb(g, [sd * .07, -.255, sd * .04, -.58], .039, rgb(sd < 0 ? BK : mixC(BK, BLACK, .22))); }
      if (GA) { g.beginPath(); for (const sd of [-1, 1]) { g.moveTo(sd * .07, -.255); g.lineTo(sd * .04, -.58); } for (const [w, a] of [[.11, .14], [.065, .3]]) { g.lineWidth = w; g.strokeStyle = rgb(GA, a); g.stroke(); } g.lineWidth = .026; g.strokeStyle = rgb(mixC(GA, WHITE, .35)); g.stroke(); }
      limb(g, [-.078, -.258, .078, -.258], .036, 'rgb(160,164,174)'); rr(g, -.062, -.625, .124, .055, .026); g.fillStyle = 'rgb(34,34,40)'; g.fill(); g.lineWidth = .018; g.strokeStyle = OUT; g.stroke();   // 안장: 누구나 제일 아래. 아이들은 늘 서서 타요
    });
    g.save(); g.translate(sway, -lift * .5);
    // 헬멧 (풀페이스 뒷모습): 둥근 뒤통수, 고글 끈, 위로 살짝 보이는 챙
    { const k = .9 * (1 + (H - 1) * .25); g.save(); g.translate(sway * .4, -HIP - .33 * TS * H); g.scale(k, k); g.translate(0, 1.46); }
    g.fillStyle = OUT; g.beginPath(); g.moveTo(-.15, -1.78); g.lineTo(-.185, -1.885); g.quadraticCurveTo(0, -1.95, .185, -1.885); g.lineTo(.15, -1.78); g.closePath(); g.fill();
    g.fillStyle = HT; g.beginPath(); g.moveTo(-.13, -1.79); g.lineTo(-.165, -1.874); g.quadraticCurveTo(0, -1.932, .165, -1.874); g.lineTo(.13, -1.79); g.closePath(); g.fill();
    wearPeak(g, wM, hel, c('hc'));
    const hl = () => { g.beginPath(); g.moveTo(-.135, -1.46); g.bezierCurveTo(-.2, -1.5, -.215, -1.6, -.205, -1.68); g.bezierCurveTo(-.19, -1.82, -.09, -1.86, 0, -1.86); g.bezierCurveTo(.09, -1.86, .19, -1.82, .205, -1.68); g.bezierCurveTo(.215, -1.6, .2, -1.5, .135, -1.46); g.quadraticCurveTo(0, -1.425, -.135, -1.46); g.closePath(); };
    hl(); g.lineWidth = W0 * 2.1; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(hel); g.fill();
    g.save(); hl(); g.clip();
    // 뒤통수: 점이나 얼굴 높이의 넓은 띠를 넣으면 얼굴처럼 보여서 안 넣어요
    g.fillStyle = HT;
    helMark(g, L.hp); wearHel(g, wM, hel, c('hc'));
    { const gr = g.createRadialGradient(-.07, -1.74, .02, 0, -1.66, .25); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(.3, 'rgba(255,255,255,.04)'); gr.addColorStop(.62, 'rgba(0,0,0,.1)'); gr.addColorStop(1, 'rgba(0,0,0,.52)'); g.fillStyle = gr; g.fillRect(-.24, -1.9, .48, .5); }
    g.strokeStyle = 'rgb(18,18,24)'; g.lineWidth = .032; g.beginPath(); g.moveTo(-.24, -1.69); g.quadraticCurveTo(0, -1.72, .24, -1.69); g.stroke();
    if (L.hp === 7) { star(g, 0, -1.685, .112); g.lineWidth = .026; g.strokeStyle = rgb(hel); g.stroke(); g.fillStyle = HT; g.fill(); }   // 별: 등에 가리지 않게 고글 끈 위에 크게
    g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.moveTo(-.24, -1.5); g.quadraticCurveTo(0, -1.45, .24, -1.5); g.lineTo(.24, -1.4); g.lineTo(-.24, -1.4); g.closePath(); g.fill(); wearHel(g, wM, hel, c('hc'), true);
    g.restore();
    if (L.hat) crown(g);
    g.restore(); g.restore();
    g.save(); g.translate(sway, -lift * .5);
    g.save(); g.translate(0, -HIP); g.scale(HW * (1 + .05 * sq + .1 * pu), H * TS); g.translate(0, 1);   // 몸통: 엉덩이에서 위로
    // 엉덩이: 안장 바로 위. 숙이면 카메라에 가장 가까워서 등보다 덜 눌려 보여요
    const hips = () => { const gr = g.createLinearGradient(-.18, 0, .18, 0), P = pan, P5 = L.pp === 5 ? pc : pan; gr.addColorStop(0, rgb(mixC(P, BLACK, .36))); gr.addColorStop(.28, rgb(mixC(P, WHITE, .1))); gr.addColorStop(.49, rgb(mixC(P, BLACK, .1))); gr.addColorStop(.51, rgb(mixC(P5, BLACK, .1))); gr.addColorStop(.72, rgb(mixC(P5, WHITE, .05))); gr.addColorStop(1, rgb(mixC(P5, BLACK, .42)));
      g.beginPath(); g.moveTo(-.145, -1.09); g.bezierCurveTo(-.205, -1.02, -.2, -.895, -.1, -.876); g.quadraticCurveTo(0, -.868, .1, -.876); g.bezierCurveTo(.2, -.89, .205, -1.02, .145, -1.09); g.closePath(); g.lineWidth = W0 * 2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = gr; g.fill();
      g.lineWidth = .014; g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(-.17, -.985); g.quadraticCurveTo(0, -.935, .17, -.985); g.moveTo(0, -.958); g.lineTo(0, -.872); g.stroke(); };   // 허리 덧댄 천 바느질 자국: 한 가지 색으로 입어도 바지로 보여요
    g.save(); g.translate(0, -1); g.scale(1.06 + .08 * pu, (1 + .1 * pu) / TS); g.translate(0, 1); hips(); g.restore();
    // 등: 옷 색이 가장 크게 보이는 곳
    const back = () => { g.beginPath(); g.moveTo(-.163, -1.03); g.bezierCurveTo(-.18, -1.14, -.262, -1.24, -.272, -1.345); g.bezierCurveTo(-.272, -1.43, -.17, -1.462, -.08, -1.475); g.lineTo(.08, -1.475); g.bezierCurveTo(.17, -1.462, .272, -1.43, .272, -1.345); g.bezierCurveTo(.262, -1.24, .18, -1.14, .163, -1.03); g.quadraticCurveTo(0, -.985, -.163, -1.03); g.closePath(); };
    back(); g.lineWidth = W0 * 2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(col); g.fill();
    g.save(); back(); g.clip(); g.fillStyle = TC;
    topMark(g, L.tp, clamp(HW / (H * TS), 1, 1.6)); wearTop(g, wT, col, c('tc'));
    { const gr = g.createLinearGradient(-.27, 0, .27, 0); gr.addColorStop(0, 'rgba(0,0,0,.36)'); gr.addColorStop(.26, 'rgba(0,0,0,0)'); gr.addColorStop(.36, 'rgba(255,255,255,.12)'); gr.addColorStop(.5, 'rgba(0,0,0,.05)'); gr.addColorStop(.72, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = gr; g.fillRect(-.3, -1.5, .6, .54); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, -1.47, .17, .05, 0, 0, 7); g.fill(); g.fillRect(-.3, -1.045, .6, .016); } wearTop(g, wT, col, c('tc'), true);
    g.restore(); g.restore(); g.restore();
  }

  // ---------- 마음대로 ----------
  // 어울리는 색 묶음: [옷, 포인트, 바지]. 아무 색이나 섞으면 안 예뻐서, 한 벌에 색은 이 셋에 검정·하양까지만 써요
  const MIX = [[0, 3, 10], [10, 0, 10], [3, 0, 10], [0, 10, 10], [2, 3, 3], [2, 1, 12], [12, 6, 12], [3, 2, 12], [10, 6, 10], [6, 3, 12], [6, 12, 12], [5, 3, 10], [10, 5, 10], [3, 5, 3], [5, 1, 10], [1, 10, 10], [10, 1, 10], [1, 2, 12], [4, 3, 10], [3, 4, 10], [10, 9, 10], [9, 10, 10], [7, 10, 10], [3, 7, 10], [12, 7, 12], [8, 3, 10], [3, 8, 10], [8, 9, 10], [13, 12, 12], [10, 13, 10], [14, 3, 3], [3, 14, 11], [14, 12, 12], [11, 5, 10], [11, 2, 12], [15, 3, 3], [16, 10, 10], [10, 16, 10], [5, 16, 10], [12, 16, 12], [17, 2, 12], [10, 17, 10]];
  /** 한 벌을 통째로 어울리게 골라요. 자전거와 특별 꾸미기는 그대로 둬요. can(칸, 번호): 고를 수 있는지 */
  function random(L, can) {
    const one = a => a[Math.floor(Math.random() * a.length)], ok = (k, a) => one(a.filter(v => !can || can(k, v))), far = (v, c) => Math.abs(lum(PAL[v][1]) - lum(PAL[c][1])) > .2;
    let m; do m = one(MIX); while ((can && !m.every(v => can('top', v))) || (m[0] === L.top && m[1] === L.tc));
    const [a, b, n] = m, tp = ok('tp', [0, 1, 2, 3, 4, 5, 6, 7, 8]), busy = tp === 1 || tp === 2 || tp === 5, sw = Math.random() < .4, hel = sw ? b : a, sl = !busy && Math.random() < .25 ? b : a, pc = far(b, n) ? b : far(a, n) ? a : n === 3 ? 10 : 3;   // 무늬가 센 옷에는 나머지를 얌전하게
    const sho = one([10, 3, b]);
    return Object.assign({}, L, { top: a, tp, tc: b, hel, hp: ok('hp', busy ? [0, 1, 2, 4] : [1, 2, 3, 4, 5, 6, 7]), hc: sw ? a : b, glv: one([b, 10]), pan: n, pp: one(busy ? [0, 1] : tp === 4 ? [0, 1, 4, 5] : [0, 1, 1, 2, 3, 4]), pc, sl, slp: one(busy ? [0, 0, 1] : [0, 1, 2, 3, 4]), slc: sl === b ? a : b, sho, shc: sho === 3 ? (b === 3 ? 10 : b) : 3 });
  }

  // ---------- 캐릭터 꾸미기 ----------
  const CSS = `
.rdE.rdE{color-scheme:dark;width:min(820px,100%);max-height:100%;overflow:hidden;display:flex;flex-direction:column;gap:10px;background:rgb(18,18,22);color:rgb(244,244,244);border-radius:18px;padding:14px;font:15px/1.35 "Noto Sans KR",system-ui,sans-serif;text-align:left;touch-action:manipulation}
.rdE *{box-sizing:border-box}.rdH,.rdP,.rdF{touch-action:pinch-zoom}html:has(.rdE){overflow:hidden}.rdE button{font:700 15px/1.1 "Noto Sans KR",sans-serif;cursor:pointer;color:rgb(244,244,244);background:rgb(40,40,46);border:1px solid rgb(80,80,80);border-radius:12px;min-height:44px;padding:0 12px;margin:0;width:auto}
.rdE [hidden]{display:none!important}
.rdH{flex:none;display:flex;align-items:center;gap:8px}.rdH h2{flex:1;margin:0;font:400 24px/1.1 "Black Han Sans","Noto Sans KR",sans-serif;color:inherit}
.rdWho{flex:none;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.rdE .rdWho button{flex:none;min-height:40px;font:800 19px/1 "Barlow Condensed","Noto Sans KR",sans-serif}.rdE .rdWho button.on{background:rgb(244,244,244);color:rgb(0,0,0);border-color:rgb(244,244,244)}
.rdM{flex:0 1 460px;min-height:0;display:grid;grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(190px,38%) 1fr;gap:12px}
.rdP{position:relative;min-height:0;border-radius:14px;overflow:hidden;background:rgb(44,40,88)}.rdP canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.rdC{min-height:0;overflow-y:auto;overscroll-behavior:contain;min-width:0;padding:0 5px 5px}.rdC>.rdT:first-child{position:sticky;top:0;z-index:2;background:rgb(18,18,22)}
.rdT{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;border-bottom:2px solid rgb(60,60,68);margin-bottom:10px}.rdE .rdT button{flex:1 0 auto;min-width:0;padding:0 5px;background:none;border:0;border-bottom:3px solid transparent;border-radius:0;margin:0;color:rgb(166,166,166);font-size:16px;white-space:nowrap}.rdE .rdT button.on{color:rgb(255,255,255);border-bottom-color:rgb(255,255,255)}
.rdC h3{margin:10px 0 6px;font:700 14px/1.2 "Noto Sans KR",sans-serif;color:rgb(166,166,166)}
.rdN{display:flex;flex-wrap:wrap;gap:6px}.rdE .rdN button{padding:0 11px}.rdE .rdN button.on{background:rgb(244,244,244);color:rgb(0,0,0);border-color:rgb(244,244,244)}
.rdS{display:grid;grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:6px}.rdE .rdS button{min-height:0;aspect-ratio:1;max-height:56px;width:100%;padding:0;border:2px solid rgb(90,90,98)}.rdE .rdS button.on{border-color:rgb(18,18,22);outline:3px solid rgb(255,255,255)}
.rdE button em{display:inline-block;margin-left:5px;padding:2px 5px;border-radius:6px;background:rgb(255,61,154);color:rgb(0,0,0);font:800 11px/1.1 "Noto Sans KR",sans-serif}.rdE .rdS button{position:relative}.rdE .rdS em{position:absolute;right:-4px;top:-5px;margin:0;padding:2px 3px;font-size:9px}.rdE .rdT em{width:8px;height:8px;padding:0;border-radius:50%;margin-left:3px;vertical-align:top}
.rdB{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:14px 14px calc(14px + var(--sb,0px));background:rgba(0,0,0,.72)}.rdB.rdB{background:rgba(0,0,0,.72);width:auto;max-height:none;border-radius:0}.rdB canvas{position:static;inset:auto;display:block;width:min(300px,100%);height:auto;aspect-ratio:600/300;margin:0 auto 4px;border-radius:12px;background:rgb(84,90,110)}.rdB>div{width:min(420px,100%);max-height:100%;overflow:auto;background:rgb(18,18,22);color:rgb(244,244,244);border-radius:20px;padding:20px;text-align:center;font:16px/1.45 "Noto Sans KR",system-ui,sans-serif}.rdB i{display:block;font:normal 54px/1.1 sans-serif}.rdB h2{margin:8px 0 4px;font:400 25px/1.25 "Black Han Sans","Noto Sans KR",sans-serif;color:inherit}.rdB p{margin:0 0 16px;color:rgb(190,190,196)}.rdB button{display:block;width:100%;min-height:52px;margin-top:8px;border-radius:14px;border:1px solid rgb(80,80,80);background:rgb(40,40,46);color:rgb(244,244,244);font:700 17px/1.1 "Noto Sans KR",sans-serif;cursor:pointer}.rdB .go{background:rgb(255,61,154);border-color:rgb(255,61,154);color:rgb(0,0,0)}.rdB button:disabled{opacity:.4}.rdB input{display:block;width:100%;height:72px;margin:0 0 10px;padding:0 0 0 .5em;border-radius:14px;border:2px solid rgb(90,90,98);background:rgb(0,0,0);color:rgb(255,255,255);font:800 44px/1 "Barlow Condensed","Noto Sans KR",sans-serif;letter-spacing:.5em;text-align:center}.rdB input:focus{outline:0;border-color:rgb(255,255,255)}.rdB input.hide{-webkit-text-security:disc}.rdB .bad{min-height:23px;margin:0 0 6px;color:rgb(255,210,60);font-weight:700}
.rdF{flex:none;display:flex;gap:8px;flex-wrap:wrap}.rdF i{flex:1}.rdE .rdF .go{background:rgb(255,61,154);border-color:rgb(255,61,154);color:rgb(0,0,0);padding:0 20px}.rdE button:disabled{opacity:.35}
.rdQ{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;justify-content:space-between;padding:6px;pointer-events:none;color:rgb(150,214,255);font-size:14px;line-height:1.3;word-break:keep-all}.rdQ span{min-width:0;padding:7px 10px;border-radius:10px;background:rgba(10,11,18,.82)}.rdQ.nar span{max-width:33%}.rdE .rdQ button{flex:none;pointer-events:auto;min-height:36px;font-size:14px;padding:0 10px}.rdK{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(10,11,18,.82)}.rdK p{flex:1 1 0;word-break:keep-all;margin:0;min-width:0}.rdE .rdK p b{display:block;color:rgb(255,255,255);font:700 16px/1.2 "Noto Sans KR",sans-serif}.rdK p span{font-size:13px;color:rgb(190,190,196)}.rdE .rdK button{flex:0 0 auto;background:rgb(244,244,244);color:rgb(0,0,0);border-color:rgb(244,244,244)}.rdE .rdK button:disabled{opacity:1;background:rgb(58,60,70);border-color:rgb(58,60,70);color:rgb(214,214,220)}
.rdE svg{width:.72em;height:.96em;margin-right:.28em;vertical-align:-.1em;color:rgb(84,190,255)}.rdC p{margin:0 0 8px;font-size:13px;color:rgb(166,166,166)}.rdC .rdD{margin:0;font-size:16px;color:rgb(244,244,244)}.rdD b{font:800 28px/1.1 "Barlow Condensed","Noto Sans KR",sans-serif}
.rdG{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:8px;margin-bottom:10px}.rdE .rdG button{display:flex;flex-direction:column;align-items:stretch;gap:2px;padding:6px 8px 8px;text-align:left;font-weight:400;border:2px solid rgb(60,60,68)}.rdE .rdG button.on{border-color:rgb(255,255,255)}.rdE .rdG canvas{position:static;inset:auto;display:block;width:100%;height:auto;aspect-ratio:300/176;border-radius:8px;background:rgb(84,90,110)}.rdG b{margin-top:5px;font:700 17px/1.2 "Noto Sans KR",sans-serif}.rdG span{font-size:13px;line-height:1.25;color:rgb(190,190,196)}.rdG dl,.rdX dl{display:grid;grid-template-columns:auto 1fr;gap:1px 8px;margin:4px 0;font-size:13px;line-height:1.35}.rdG dt,.rdX dt{color:rgb(190,190,196)}.rdG dd,.rdX dd{margin:0;letter-spacing:.04em;color:rgb(255,217,26);white-space:nowrap}.rdG s,.rdX s{text-decoration:none;color:rgb(84,84,94)}.rdE .rdG em{margin:auto 0 0;padding:0;background:none;color:rgb(244,244,244);font:700 15px/1.2 "Noto Sans KR",sans-serif}.rdE .rdG em.now,.rdE .rdX em.now{color:rgb(120,200,255)}
.rdX{border:2px solid rgb(60,60,68);border-radius:12px;padding:10px 12px 4px;margin-bottom:10px}.rdX1{display:flex;align-items:center;justify-content:space-between;gap:10px}.rdX em{font:700 17px/1.2 "Noto Sans KR",sans-serif;white-space:nowrap}.rdX label{display:block;margin:0 0 6px;font:700 15px/1.2 "Noto Sans KR",sans-serif}.rdX input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:40px;margin:2px 0 0;padding:0;border:0;background:none;touch-action:pan-y;cursor:pointer}.rdX input::-webkit-slider-runnable-track{height:16px;border-radius:8px;background:RAINBOW}.rdX input::-moz-range-track{height:16px;border-radius:8px;background:RAINBOW}.rdX input::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-7px;border-radius:50%;background:rgb(255,255,255);border:3px solid rgb(18,18,22);box-shadow:0 0 0 2px rgb(255,255,255)}.rdX input::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:rgb(255,255,255);border:3px solid rgb(18,18,22)}.rdX input:focus{outline:0}.rdX input:focus-visible{outline:2px solid rgb(255,255,255);border-radius:8px}
.rdA{margin:0 0 10px}.rdA p{margin:6px 0 0}.rdA ol{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:6px 0 0;padding:0}.rdA li{padding:5px 0 4px;border-radius:6px;background:rgb(34,34,40);color:rgb(166,166,166);text-align:center;font:700 12px/1.15 "Noto Sans KR",sans-serif;white-space:nowrap}.rdA li b{display:block;font:800 17px/1.1 "Barlow Condensed","Noto Sans KR",sans-serif}.rdA li.ok{background:rgb(70,72,84);color:rgb(255,255,255)}.rdA li.nx{background:rgb(20,52,78);color:rgb(150,212,255)}.rdU{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 6px}.rdE .rdU button{min-width:0;min-height:48px;padding:3px 0;border:2px solid transparent;background:rgb(40,40,46);color:rgb(190,190,196);font-size:14px;line-height:1.2;white-space:nowrap}.rdU b{display:block;font:800 21px/1.05 "Barlow Condensed","Noto Sans KR",sans-serif;color:rgb(244,244,244)}.rdU b.z{color:rgb(130,130,138)}.rdE .rdU button.on{border-color:rgb(255,255,255);color:rgb(255,255,255)}.rdE .rdV{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:40px;margin:0 0 6px;padding:0 2px;border:0;background:none;color:rgb(244,244,244);font-size:14px;font-weight:400;line-height:1.3;text-align:left;word-break:keep-all}.rdV span{flex:none;color:rgb(166,166,166);font-size:13px}.rdC .rdO{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0 10px;margin:0 0 6px}.rdO i{font-style:normal;font-size:13px;color:rgb(166,166,166)}.rdC .rdG3{grid-template-columns:repeat(3,1fr);gap:6px}.rdE .rdG3 button{padding:5px 6px 7px}.rdG3 b{font-size:15px}.rdC .rdG3 span{display:none}.rdG dd.n{color:rgb(244,244,244);font-weight:700;letter-spacing:0}.rdE .rdN em{background:none;color:inherit;padding:0;font-size:13px}.rdE em small{display:block;margin-top:2px;font-size:13px;font-weight:400;color:rgb(190,190,196)}
.rdW{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 14px}.rdB .rdW button{margin:0;border:2px solid rgb(70,70,78);background:rgb(34,34,40)}.rdB .rdW button.on{border-color:rgb(255,255,255);background:rgb(58,60,72)}.rdW>button{padding:10px 6px}.rdW>button b{display:block;font-size:16px;line-height:1.25}.rdW>button span{display:block;margin:4px 0 6px;font-size:13px;line-height:1.3;font-weight:400;color:rgb(190,190,196)}.rdB input[hidden]{display:none}.rdB .rdW button svg{display:inline-block;width:.72em;height:.96em;margin:0 .28em 0 0;vertical-align:-.1em;color:rgb(84,190,255)}.rdB .say{word-break:keep-all}.rdB .rdP canvas{width:150px}.rdP{padding:14px 16px!important}.rdP h2{font-size:22px;margin-top:4px}.rdP .say{margin-bottom:10px;color:rgb(244,244,244)}.rdB .rdW p{grid-column:1/-1;margin:2px 0 0;font-size:15px;word-break:keep-all}.rdP input{height:56px!important;font-size:36px!important;margin-bottom:6px!important}.rdP .rdW{margin-bottom:10px}.rdB .rdW button em{display:block;padding:0;background:none;color:rgb(255,255,255);font:700 18px/1.2 "Noto Sans KR",sans-serif}.rdW h3{grid-column:1/-1;margin:4px 0 -2px;font-size:14px;font-weight:700;text-align:left}.rdW div{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}.rdB .rdW div button{width:auto;min-height:44px;padding:0 12px;font-size:15px}.rdB .rdW i{display:inline;margin-left:4px;font:400 13px/1 "Noto Sans KR",sans-serif;color:rgb(190,190,196)}
@media (min-height:481px){@container (max-width:640px){.rdE.rdE{height:100%;padding:12px}.rdM{flex:1 1 0;grid-template-columns:none;grid-template-rows:minmax(150px,42fr) minmax(0,58fr)}.rdE .rdF button{padding:0 11px}}}
@media (max-height:480px){.rdB canvas{display:none}.rdE.rdE{height:100%;padding:8px;gap:6px}.rdM{flex:1 1 0}.rdH h2{font-size:19px}.rdE button{min-height:36px}.rdE .rdWho button{min-height:34px}.rdE .rdS button{max-height:36px}}`;
  // [탭, 색 칸, 무늬 칸, 둘째 색 칸, 무늬 이름들, 둘째 색 이름, 색 칸 이름]
  const PARTS = [['옷', 'top', 'tp', 'tc', TOPS, '무늬 색'], ['소매', 'sl', 'slp', 'slc', SLPS, '무늬 색'], ['바지', 'pan', 'pp', 'pc', PANS, '무늬 색'], ['헬멧', 'hel', 'hp', 'hc', HELS, '무늬와 챙 색'], ['장갑', 'glv'], ['신발', 'sho', '', 'shc', null, '밑창 색'], ['자전거', 'bike'], ['특별', 'sp']];
  const EXTRA = [['hat', '헬멧 위', HATS], ['wl', '바퀴', WLS], ['fx', '달릴 때 꼬리', FXS]];
  /** 빛 색 막대의 바탕: 고를 수 있는 색을 그대로 늘어놓아요 */
  const BAR = () => { const B = window.DaeseBikes; if (!B || !B.neon) return 'rgb(120,120,130)'; const a = []; for (let n = 0; n <= B.HUES; n += 20) a.push(`${rgb(B.neon(n))} ${n / B.HUES * 100}%`); return `linear-gradient(90deg,${a.join(',')})`; };
  function css() { if (!document.getElementById('rdCss')) { const st = document.createElement('style'); st.id = 'rdCss'; st.textContent = CSS.replace(/RAINBOW/g, BAR()); document.head.appendChild(st); } }
  /** host 안에 꾸미기 창을 그려요. o.bikes(없어도 돼요): { of(key) → { own, use, got, left, ready }, buy(key, 자전거, 번호, 새로) → Promise, ride(key, 자전거), pin 비밀번호를 묻는지 }. o: { keys 이니셜들, key 처음 아이, look(key) 지금 모습, size(key) 키 배율, set(key, 줄) 저장, pick(key)?, move(key, ±1)?, close() } */
  function editor(host, o) {
    css(); host.style.containerType = 'inline-size';
    let key = o.key, part = 0, L = Object.assign({}, o.look(key)), undo = [], raf = 0, last = 0, ph = 0, done = false, see = null, kind = 'a', ofs = 0, more = false, tryOn = {}, tip = '', low = 0;   // tryOn: 미리보기로 고른 것 { b 자전거, w·c·h·m·t·g·s }. 꾸미기를 닫거나 다른 아이로 바꾸면 사라지고, 사거나 저장되지 않아요
    host.innerHTML = `<div class="rdE" role="dialog" aria-label="캐릭터 꾸미기"><div class="rdH"><h2>캐릭터 꾸미기</h2></div><div class="rdWho"${o.keys.length > 1 ? '' : ' hidden'}></div><div class="rdM"><div class="rdP"><canvas aria-hidden="true"></canvas><div class="rdQ" hidden></div><div class="rdK" hidden></div></div><div class="rdC"></div></div><div class="rdF"><button type="button" data-a="rnd">마음대로</button><button type="button" data-a="undo">되돌리기</button><i></i><button type="button" class="go" data-a="ok">다 됐어요</button></div></div>`;
    const el = host.firstChild, q = s => el.querySelector(s), cv = q('canvas'), g = cv.getContext('2d'), who = q('.rdWho'), cc = q('.rdC');
    // o.badges(이니셜): 한 번이라도 받은 배지 이름들. o.fresh(이니셜): 그 가운데 꾸미기 창에서 아직 안 본 것 (NEW). o.seen(이니셜): 봤다고 남기기
    let fresh = new Set();
    const has = l => !!(o.badges && (o.badges(key) || []).includes(l[2]));
    const state = (k, v) => { const l = lockOf(k, v); return !l || has(l) || L[k] === v ? 1 : 0; };   // 못 딴 건 아예 안 보여요
    const isNew = (k, v) => { const l = lockOf(k, v); return !!l && fresh.has(l[2]); }, tag = (k, v) => isNew(k, v) ? '<em>NEW</em>' : '';
    const partNew = x => x[1] === 'sp' ? EXTRA.some(e => e[2].some((n, i) => isNew(e[0], i))) : !!(x[2] && x[4].some((n, i) => isNew(x[2], i))) || (x[1] === 'top' && PAL.some((n, i) => isNew('top', i)));
    function meet() { fresh = new Set(o.fresh ? o.fresh(key) : []); if (fresh.size) { const i = PARTS.findIndex(partNew); if (i >= 0) part = i; if (o.seen) o.seen(key); } }
    // ---------- 자전거 상점 ----------
    const BS = window.DaeseBikes, bk = k => o.bikes ? o.bikes.of(k) : { own: [], use: '', got: 0, left: 0, ready: false }, N = n => Math.floor(n).toLocaleString('ko-KR');
    const GR = window.DaeseGear, item = id => GR && GR.get(id) || BS.get(id, PAL[L.bik][1], L), isP = k => !!(k && k.s), slot = id => GR ? GR.slotOf(id) : '',
      pay = (k, back) => GR && k.id ? GR.cost(k.id, back) : { full: k.price, pay: k.price }, backs = (k, b) => GR && k.id && b.parts ? b.own.filter(x => slot(x) === slot(k.id)).sort((x, y) => GR.tier(y) - GR.tier(x)) : [], least = (k, b) => pay(k, backs(k, b)[0]).pay,   // backs: 반납할 수 있는 것, 비싼 것부터
      wearing = () => o.badges && o.badges(key) || [];
    /** 미리보기로 고른 것까지 다 끼고 입은 모습. 공격력과 사기는 이것이 아니라 늘 진짜 가진 것(bk)으로 셈해요 */
    const virt = k => { const b = bk(k), P = Object.keys(tryOn).filter(s => s !== 'b'); return Object.assign({}, b, { use: 'b' in tryOn ? tryOn.b : b.use, own: (b.own || []).concat(P.map(s => tryOn[s])), fit: P.reduce((f, s) => Object.assign(f, { [s]: tryOn[s] }), Object.assign({}, b.fit)) }); };
    /** 지금 자전거(미리보기면 그 자전거)에 끼운 부품까지 얹어서 */
    const dress = v => { const k = BS.get(v.use, PAL[L.bik][1], L); return GR ? Object.assign({}, k, { fit: GR.fits(v) }) : k; };
    /** 고른 것을 미리보기에 남겨요. 이미 쓰는 것이면 미리보기에서 빼요. 오로라 전용 부품은 오로라에만 껴져서 자전거도 맞춰 줘요 */
    function wearTry(id) {
      const k = item(id), b = bk(key), s = isP(k) ? k.s : 'b'; tip = ''; if (on1(k, b)) delete tryOn[s]; else tryOn[s] = id;
      if (k.x && isP(k) && tryOn[s] && virt(key).use !== BS.AUR) { if (b.use === BS.AUR) delete tryOn.b; else tryOn.b = BS.AUR; tip = '오로라에 끼운 모습이에요'; }
      if (s === 'b' && virt(key).use !== BS.AUR) { const X = ['w', 'c', 'h'].filter(q => tryOn[q] && item(tryOn[q]).x); X.forEach(q => delete tryOn[q]); if (X.length) tip = '오로라 전용 부품은 뺐어요'; }
    }
    /** 산 것이나 이제 쓰는 것은 미리보기에서 빼요 */
    const tidy = () => { const b = bk(key); for (const s of Object.keys(tryOn)) if (on1(item(tryOn[s]), b)) delete tryOn[s]; };
    const kindOf = id => { const k = BS.get(id); return k.x ? 'x' : k.carbon ? 'c' : 'a'; }, isBike = () => PARTS[part][1] === 'bike', BIKEP = 'wch', wornAt = () => GR && { glv: 'g', hel: 'm', top: 't', sho: 's' }[PARTS[part][1]] || '', onShop = () => !!BS && (isBike() || !!wornAt() && isP(item(see))), slotNow = () => kind[0] === 'p' ? kind[1] : '', DROP = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 0C6 0 0 7 0 10.5A5.5 5.5 0 0 0 6 16A5.5 5.5 0 0 0 12 10.5C12 7 6 0 6 0Z" fill="currentColor"/></svg>';
    const stars = k => `<dl>${BS.STAT.map((t, i) => `<dt>${t}</dt><dd aria-label="별 ${k.stars[i]}개">${'★'.repeat(k.stars[i])}<s>${'★'.repeat(5 - k.stars[i])}</s></dd>`).join('')}</dl>`;
    const TELL = { m: ['헬멧', '은', '쓰기'], t: ['옷', '은', '입기'], g: ['장갑', '은', '끼기'], s: ['신발', '은', '신기'] },   // 입는 것: 이름, 토씨, 단추 말
      sells = (s, b) => b.parts && (!TELL[s] || s === 'g' || (b.slots || '').includes(s)),   // 기록장이 아직 모르는 칸은 구경만 해요
      given = s => GR && GR.gifts(wearing())[s] || 0;   // 배지로 받은 옷이나 헬멧의 공격력
    const on1 = (k, b) => isP(k) ? (GR.fits(b)[k.s] || {}).id === k.id : b.use === k.id;
    const word = (k, b) => { if (on1(k, b)) return isP(k) ? '쓰는 중' : '타는 중'; if (!k.id || b.own.includes(k.id)) return isP(k) ? TELL[k.s] ? '내 것' : '내 부품' : '내 자전거'; const m = least(k, b), f = pay(k).full; return DROP + N(f) + (m && m < f ? `<small>반납하면 ${N(m)}</small>` : ''); };
    /** 칸을 열 때 골라져 있는 것: 미리보기로 고른 것, 없으면 지금 쓰는 것 */
    function aim() {
      if (!BS) { see = ''; return; } const w = wornAt(); if (w) { see = tryOn[w] || ''; return; }
      const v = virt(key), s = slotNow(); if (isBike() && s && GR) { see = (GR.fits(v)[s] || { id: v.use }).id; return; } see = v.use; kind = kindOf(see);
    }
    /** 땀방울과 내 공격력 한 줄 */
    const wallet = b => { const s = GR && GR.sum(b, wearing()); return `<p class="rdD rdO">${b.ready ? `<span>${DROP}<b>${N(b.left)}</b> 땀방울</span>` : ''}${s ? `<span>공격력 <b>${N(s.all)}</b></span>` : ''}</p>`; };
    /** 자전거와 부품 세 칸 (입는 것은 저마다의 칸에서 사요): 어디서 공격력이 얼마나 붙었는지 보이고, 누르면 바로 그 칸을 골라요 */
    const strip = b => { if (!GR) return ''; const s = GR.sum(b, wearing()), now = slotNow(), on = [...GR.WORN].reduce((a, k) => a + s[k], 0); return `<div class="rdU">${[['', '자전거']].concat(GR.SLOTS.filter(x => BIKEP.includes(x[0]))).map(([k, n]) => `<button type="button" data-kind="${k ? 'p' + k : 'b'}" class="${now === k ? 'on' : ''}" aria-pressed="${now === k}">${n}<b class="${k && !s[k] ? 'z' : ''}">${k ? '+' + s[k] : s.bike}</b></button>`).join('')}</div>${on ? `<p>공격력 ${N(s.all)}에는 입은 것 +${on}도 들어 있어요.</p>` : ''}`; };
    /** 다음 대륙에는 무엇이면 되는지 한 줄. 누르면 대륙마다 알맞은 공격력이 펴져요 */
    function power(b) {
      if (!GR) return ''; const s = GR.sum(b, wearing()), nx = GR.NEED.findIndex(x => x[1] > s.all), x = GR.NEED[nx]; let tip = '모든 대륙에 알맞은 공격력이에요';
      if (x) { const t = [0, 1, 2, 3, 4, 5].find(t => t > GR.tier(b.use) && GR.BIKE[t] + s.all - s.bike >= x[1]); const room = GR.room(s, x => sells(x, b)), part3 = GR.room(s, x => BIKEP.includes(x) && sells(x, b)), gap = x[1] - s.all; tip = nx === GR.NEED.length - 1 ? (s.bike === GR.BIKE[5] ? '전용 부품 세 가지를 다 끼우면 파리예요' : '파리에는 오로라와 전용 부품이 필요해요') : gap <= room ? `${gap <= part3 ? '부품으로' : '부품이나 입는 것으로'} ${gap} 더 올리면 ${x[0]}에 닿아요` : t ? `땀방울 ${N(BS.PRICE[t])}짜리 자전거면 ${x[0]}에 닿아요` : `${x[0]}까지 ${gap} 남았어요`; }
      return `<button type="button" class="rdV" data-a="need" aria-expanded="${more}">${tip}<span>대륙별 ${more ? '▴' : '▾'}</span></button>${more ? `<div class="rdA"><ol>${GR.NEED.map((n, i) => `<li class="${s.all >= n[1] ? 'ok' : i === nx ? 'nx' : ''}">${n[0]}<b>${N(n[1])}</b></li>`).join('')}</ol><p>공격력은 모글 왕국에서만 써요. 모자라도 팀이 함께 때리니까 같이 갈 수 있어요.</p></div>` : ''}`;
    }
    const atkRow = k => GR ? `<dt>공격력</dt><dd class="n">${isP(k) ? '+' + k.atk : GR.BIKE[GR.tier(k.id)]}</dd>` : '';
    const pcard = (k, b) => `<button type="button" data-b="${k.id}" class="${see === k.id ? 'on' : ''}" aria-pressed="${see === k.id}"><canvas width="300" height="176" aria-hidden="true"${k.x ? ' style="background:rgb(22,24,44)"' : ''}></canvas><b>${esc(k.brand)}</b><span>${esc(k.model)}</span><dl>${atkRow(k)}</dl><em class="${on1(k, b) ? 'now' : ''}">${word(k, b)}</em></button>`;
    const cards = (b, s) => GR.LIST.filter(k => k.s === s).map(k => pcard(k, b)).join('');
    /** 배지로 받은 것이 있으면, 산 것과 더해지지 않는다고 알려 줘요 */
    const gave = s => given(s) ? `<p>배지로 받은 ${TELL[s][0]}이 이미 +${given(s)}이에요. 산 ${TELL[s][0]}과 더하지 않고 높은 쪽만 세요.</p>` : '';
    /** 꾸미기의 헬멧·옷·장갑·신발 칸 위쪽: 공격력이 붙는 것을 여기서도 바로 사요 */
    const worn = s => { if (!BS) return ''; const b = bk(key); return `${wallet(b)}<div class="rdG rdG3">${cards(b, s)}</div>${gave(s)}`; };
    function shop() {
      if (!BS) return '<p>자전거를 받지 못했어요. 인터넷을 확인하고 다시 열어 주세요</p>';
      const b = bk(key), L1 = BS.LIST.filter(k => !k.x && k.carbon === (kind === 'c')).sort((x, y) => b.own.includes(y.id) - b.own.includes(x.id) || x.price - y.price), list = kind === 'a' ? [BS.get('', PAL[L.bik][1])].concat(L1) : L1;
      const s = GR ? slotNow() : '', say = b.ready ? '땀방울은 페달을 오래 돌릴수록 모여요. 1분에 10개쯤이에요.' : '땀방울 상점은 곧 열려요. 지금은 구경만 할 수 있어요.', tab = (k, n) => `<button type="button" data-kind="${k}" class="${kind === k ? 'on' : ''}">${n}</button>`;
      return `${wallet(b)}${b.ready ? '' : `<p>${say}</p>`}${strip(b)}${power(b)}${s ? `<div class="rdG">${cards(b, s)}</div><p>오로라 전용 부품은 오로라를 탈 때만 힘을 내요.</p>` : `<div class="rdT rdAC">${tab('a', '알루미늄')}${tab('c', '카본')}${BS.has(BS.AUR) ? tab('x', '오로라') : ''}</div>${kind === 'x' ? aurora(b) : `<div class="rdG">${list.map(k => `<button type="button" data-b="${k.id}" class="${see === k.id ? 'on' : ''}" aria-pressed="${see === k.id}"><canvas width="300" height="176" aria-hidden="true"></canvas><b>${esc(k.brand)}</b><span>${esc(k.model)}</span>${stars(k).replace('</dl>', atkRow(k) + '</dl>')}<em class="${b.use === k.id ? 'now' : ''}">${word(k, b)}</em></button>`).join('')}</div>`}`}<p>${b.ready ? say : ''}${GR && b.parts ? `<br>살 때 가진 ${s ? '것을' : '자전거를'} 반납하면 그 값만큼 덜 내요.` : ''}${s ? '' : `<br>무게 별이 많으면 ${BS.ZONE[0]}. 단단함은 ${BS.ZONE[1]}. 안정감은 ${BS.ZONE[2]}. 별 하나 차이는 아주 작아요. 단단함과 안정감은 게임에서 정한 점수예요.`}</p>`;
    }
    /** 오로라: 별과 빛 색 막대 둘 */
    function aurora(b) {
      const k = BS.get(BS.AUR, null, L), own = b.own.includes(k.id), bar = (c, n) => `<label>${n}<input type="range" min="0" max="${BS.HUES}" step="1" value="${L[c]}" data-g="${c}" aria-label="${n}"></label>`;
      return `<div class="rdX">${bar('gf', '프레임 빛 색')}${bar('gw', '바퀴 빛 색')}<div class="rdX1">${stars(k).replace('</dl>', atkRow(k) + '</dl>')}<em class="${b.use === k.id ? 'now' : ''}">${word(k, b)}</em></div><p>${own ? '막대를 밀면 빛 색이 바뀌어요.' : '색은 사기 전에도 바꿔 볼 수 있어요.'} 어떤 색을 골라도 밝게 빛나요.</p></div>`;
    }
    /** 미리보기 중이라고 알려 주는 줄 (그림 위쪽에): 안 산 것이 몇 개인지와, 한 번에 내 것으로 돌아가는 단추 */
    function note() {
      const d = q('.rdQ'), T = Object.values(tryOn), own = bk(key).own, n = T.filter(id => id && !own.includes(id)).length; d.hidden = !T.length; d.classList.toggle('nar', !isBike()); d.innerHTML = T.length ? `<span>${tip || (n ? `안 산 것 ${n}개 미리보기` : '미리보기')}</span><button type="button" data-a="mine">내 것으로</button>` : '';
    }
    /** 고른 자전거 이름과 단추 (미리보기 위에) */
    function desk() {
      note();
      const d = q('.rdK'); d.hidden = !onShop(); if (d.hidden) { d.innerHTML = ''; return; }
      const b = bk(key), k = item(see), own = !k.id || b.own.includes(k.id), lack = least(k, b) - b.left, go = backs(k, b).length ? '사기' : `${DROP}${N(pay(k).full)} 내고 사기`;
      if (isP(k)) {
        const on = on1(k, b), no = k.x && b.use !== BS.AUR, need = k.x && !b.own.includes(BS.AUR), shut = !b.ready || !sells(k.s, b);
        d.innerHTML = `<p><b>${esc(k.brand)} ${esc(k.model)}</b><span>${esc(k.mat)}, 공격력\u00a0+${k.atk}</span></p><button type="button" data-a="${own ? 'ride' : 'buy'}"${on || no && own || need || (!own && (lack > 0 || shut)) ? ' disabled' : ''}>${on ? '쓰는 중' : need ? '오로라부터 사요' : own ? (no ? '오로라 탈 때만 써요' : TELL[k.s] ? `이 ${TELL[k.s][0]} ${TELL[k.s][2]}` : '이 부품 끼우기') : shut ? '곧 열려요' : lack > 0 ? `${DROP}${N(lack)} 더 모으면 돼요` : go}</button>`; return;
      }
      d.innerHTML = `<p><b>${esc(k.brand)}${k.x ? '' : ' ' + esc(k.model)}</b><span>${k.x ? esc(k.model) : k.carbon ? '카본' : '알루미늄'}${k.g ? `, 프레임 ${N(k.g)} g` : ''}</span></p><button type="button" data-a="${own ? 'ride' : 'buy'}"${b.use === k.id || (!own && (lack > 0 || !b.ready)) ? ' disabled' : ''}>${b.use === k.id ? '타는 중' : own ? '이 자전거 타기' : !b.ready ? '곧 열려요' : lack > 0 ? `${DROP}${N(lack)} 더 모으면 돼요` : go}</button>`;
    }
    /** 사기 창. 같은 칸에 산 것이 있으면 반납하고 차액만 낼지, 그대로 가지고 전액을 낼지 꼭 고르게 해요 */
    function buy(id) {
      const k = item(id), b = bk(key), who1 = key, pt = isP(k), L0 = backs(k, b), on = x => pt ? (GR.fits(b)[k.s] || {}).id === x : b.use === x, nm1 = x => { const i = item(x); return esc(i.brand + (i.x && !pt ? '' : ' ' + i.model)); }, tell = pt && TELL[k.s], what = tell ? tell[0] + tell[1] : pt ? '부품은' : '자전거는', tail = `${tell && given(k.s) >= k.atk ? `받은 ${tell[0]}이 +${given(k.s)}이라 공격력은 그대로예요.<br>` : ''}산 것은 되돌릴 수 없어요.`;
      let back = L0.find(on) || L0[0], way = L0.length ? '' : 'all';
      const cost = w => pay(k, w === 'back' ? back : '').pay, opt = (w, t, d) => { const c = cost(w), n = c - b.left; return `<button type="button" data-w="${w}" class="${way === w ? 'on' : ''}" aria-pressed="${way === w}"${n > 0 ? ' disabled' : ''}><b>${t}</b><span>${d}</span><em>${n > 0 ? `${N(n)}개 모자라요` : DROP + N(c)}</em></button>`; };
      const pick = L0.length ? {
        html: () => opt('back', '반납하고 사기', `${nm1(back)}<br>내고 차액만`) + opt('all', '전액 내고 사기', `${pt ? '쓰던' : '가진'} ${what}<br>그대로 내 것`) + (L0.length > 1 ? `<h3>반납할 ${pt ? '것' : '자전거'}</h3><div>${L0.map(x => `<button type="button" data-w="${x}" class="${way !== 'all' && back === x ? 'on' : ''}" aria-pressed="${way !== 'all' && back === x}">${nm1(x)} <i>${N(pay(item(x)).full)}</i></button>`).join('')}</div>` : ''),
        click: w => { if (w === 'back' || w === 'all') way = w; else { back = w; way = cost('back') > b.left ? '' : 'back'; } }, ok: () => !!way,
        say: () => !way ? '' : (way === 'back' ? `${nm1(back)} ${what} 반납해요.${GR.tier(back) > GR.tier(id) ? '<br>돌려받는 땀방울은 없어요.' : ''}${back === BS.AUR && b.own.some(x => slot(x) && GR.tier(x) === 5) ? '<br>오로라 전용 부품도 못 쓰게 돼요.' : ''}<br>` : '') + `사고 나면 ${N(b.left - cost(way))}개가 남아요.<br>${tail}`,
        go: () => way ? way === 'back' ? '반납하고 사기' : '전액 내고 사기' : '먼저 골라 주세요'
      } : null;
      lock(host, { key, has: true, free: !o.bikes.pin, head: `${k.brand} ${k.model}`, pick, say: pick ? '어떻게 살까요?' : `땀방울 ${N(cost('all'))}개를 내고 사요.<br>사고 나면 ${N(b.left - cost('all'))}개가 남아요.<br>${tail}`, go: '사기', pic: g2 => { if (k.x) { g2.fillStyle = 'rgb(22,24,44)'; g2.fillRect(0, 0, 600, 300); } if (pt) GR.pic(g2, k, 16, 12, 568, 276, L); else BS.fit(g2, k, 16, 12, 568, 276); },
        check: (pin, first) => o.bikes.buy(who1, id, pin, first, way === 'back' ? back : ''), ok: () => { if (done) return; paint(); if (o.changed) o.changed(); } });
    }
    const at = (k, v) => `data-c="${k}" data-v="${v}" class="${L[k] === v ? 'on' : ''}" aria-pressed="${L[k] === v}"`;
    const sw = (k, h) => `<h3>${h}</h3><div class="rdS">${PAL.map((p, i) => !state(k, i) ? '' : `<button type="button" ${at(k, i)} aria-label="${p[0]}" title="${p[0]}" style="background:${i > 15 ? `linear-gradient(135deg,${rgb(mixC(p[1], WHITE, .65))},${rgb(p[1])} 45%,${rgb(mixC(p[1], BLACK, .35))})` : rgb(p[1])}">${tag(k, i)}</button>`).join('')}</div>`;
    const nm = (k, h, N) => `<h3>${h}</h3><div class="rdN">${N.map((n, i) => !state(k, i) ? '' : `<button type="button" ${at(k, i)}>${n}${GR && (GR.WEAR[k] || {})[i] ? `<em>공격력 +${GR.WEAR[k][i]}</em>` : ''}${tag(k, i)}</button>`).join('')}</div>`;
    const anyX = () => EXTRA.some(x => x[2].some((n, i) => i && state(x[0], i)));
    function paint() {
      tidy(); const p = PARTS[part];
      who.innerHTML = o.keys.map(k => `<button type="button" data-k="${esc(k)}" class="${k === key ? 'on' : ''}">${esc(k)}</button>`).join('');
      const tx = (cc.querySelector('.rdT') || {}).scrollLeft || 0;
      cc.innerHTML = `<div class="rdT">${PARTS.map((x, i) => x[1] === 'sp' && !anyX() ? '' : `<button type="button" data-p="${i}" class="${i === part ? 'on' : ''}">${x[0]}${partNew(x) ? '<em></em>' : ''}</button>`).join('')}</div>`
        + (p[1] === 'bike' ? shop() : p[1] === 'sp' ? EXTRA.map(x => nm(x[0], x[1], x[2])).join('') : (wornAt() ? worn(wornAt()) : '') + sw(p[1], BS && wornAt() ? `${p[0]} 색. ${p[0]}을 사도 이 색은 그대로예요` : p[0] + ' 색')
        + (p[2] ? nm(p[2], '무늬', p[4]) + (L[p[2]] || p[2] === 'hp' ? sw(p[3], p[5]) : '') : p[3] ? sw(p[3], p[5]) : ''));
      cc.querySelector('.rdT').scrollLeft = tx;
      q('[data-a="undo"]').disabled = !undo.length; desk();
      if (BS) cc.querySelectorAll('.rdG canvas').forEach(c => { const g2 = c.getContext('2d'); if (!g2) return; const k = item(c.parentNode.dataset.b); if (isP(k)) GR.pic(g2, k, 6, 5, 288, 166, L); else BS.fit(g2, k, 6, 4, 288, 168, true); });

    }
    function put(n, back) { if (!back) { undo.push(L); if (undo.length > 30) undo.shift(); } L = n; o.set(key, pack(L)); paint(); }
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.k) { if (o.may && !o.may(d.k)) { close(); o.ask(d.k); return; } key = d.k; tryOn = {}; tip = ''; if (PARTS[part][1] === 'sp') part = 0; if (o.pick) o.pick(key); L = Object.assign({}, o.look(key)); undo = []; meet(); if (isBike()) { aim(); } else see = ''; const x = who.scrollLeft; paint(); who.scrollLeft = x; }
      else if (d.p) { part = +d.p; tip = ''; if (isBike()) kind = 'b'; aim(); paint(); cc.scrollTop = 0; }
      else if (d.kind) { const old = kind; kind = d.kind; tip = ''; if (kind === 'x') { see = BS.AUR; wearTry(see); } else if (kind === 'b' || kind[0] === 'p') { aim(); } else see = virt(key).use; const x = old[0] === 'p' || kind[0] === 'p'; paint(); if (x) cc.scrollTop = 0; }
      else if (d.b != null) { const s = slot(d.b); if (s && tryOn[s] === d.b) { delete tryOn[s]; tip = ''; aim(); } else { see = d.b; wearTry(see); } const y = cc.scrollTop; paint(); cc.scrollTop = y; }
      else if (d.a === 'ride') { o.bikes && o.bikes.ride(key, see); const y = cc.scrollTop; paint(); cc.scrollTop = y; if (o.changed) o.changed(); }
      else if (d.a === 'buy') buy(see);
      else if (d.a === 'mine') { tryOn = {}; tip = ''; aim(); const y = cc.scrollTop; paint(); cc.scrollTop = y; }
      else if (d.a === 'need') { more = !more; const y = cc.scrollTop; paint(); cc.scrollTop = y; }
      else if (d.c) {
        const v = +d.v, n = { [d.c]: v }; if (L[d.c] === v) return;
        if (d.c === 'top') { if (L.sl === L.top) n.sl = v; if (L.pc === L.top && L.pan !== v) n.pc = v; }   // 소매와 바지 줄이 옷과 같은 색이었으면 같이 바뀌어요
        const N = Object.assign({}, L, n);
        for (const [a, p, b] of [['top', 'tp', 'tc'], ['sl', 'slp', 'slc'], ['pan', 'pp', 'pc'], ['hel', 'hp', 'hc']]) if (N[p] && N[a] === N[b] && (a in n || p in n)) N[b] = L[a] !== N[a] ? L[a] : lum(PAL[N[a]][1]) > .47 ? 10 : 3;   // 무늬가 바탕과 같은 색이 되면 안 보여서, 무늬 색을 바꿔 줘요
        put(N);
      }
      else if (d.a === 'undo') { if (undo.length) put(undo.pop(), true); }
      else if (d.a === 'rnd') put(random(L, (k, v) => state(k, v) > 0));
      else if (d.a === 'ok') close();
    };
    // 빛 색 막대: 미는 동안은 그림만 바꾸고, 손을 떼면 남겨요
    let from = null;
    el.addEventListener('input', e => { const c = e.target.dataset && e.target.dataset.g; if (!c) return; if (!from) from = L; L = Object.assign({}, L, { [c]: +e.target.value }); });
    el.addEventListener('change', e => { const c = e.target.dataset && e.target.dataset.g; if (!c || !from) return; const n = L; L = from; from = null; const y = cc.scrollTop; put(n); cc.scrollTop = y; const i = cc.querySelector(`[data-g="${c}"]`); if (i) i.focus({ preventScroll: true }); });
    const esK = e => { if (e.key === 'Escape') { e.stopPropagation(); const b = host.querySelector('.rdB'); if (b) b.querySelector('[data-a="x"]').click(); else close(); } };
    document.addEventListener('keydown', esK, true);
    function close() { if (done) return; done = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', esK, true); host.innerHTML = ''; o.close(); }
    function frame(ms) {
      if (done || !document.contains(el)) { done = true; document.removeEventListener('keydown', esK, true); return; }
      raf = requestAnimationFrame(frame); const dt = clamp((ms - last) / 1000, 0, .1); last = ms; ph = (ph + dt * 7) % 6.2832;
      const r = cv.parentNode.getBoundingClientRect(), dp = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dp), h = Math.round(r.height * dp); if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const v = virt(key), qh = q('.rdQ').offsetHeight, kh = q('.rdK').offsetHeight;   // 알림 줄과 이름 단추 자리는 비워 둬요
      if (isBike() && BS) {   // 자전거 칸에서는 옆에서 본 자전거를
        const sb = dress(v), nt = sb.id === BS.AUR, top = (8 + qh) * dp, bot = (kh + 6) * dp, sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, nt ? 'rgb(18,20,40)' : 'rgb(104,112,136)'); sky.addColorStop(1, nt ? 'rgb(34,36,58)' : 'rgb(62,68,86)'); g.fillStyle = sky; g.fillRect(0, 0, w, h); ofs += dt * 2.2;
        BS.fit(g, sb, 10 * dp, top, w - 20 * dp, Math.max(20, h - top - bot), false, ofs); return;
      }
      low += (kh - low) * Math.min(1, dt * 12); if (Math.abs(kh - low) < .5) low = kh; const look = Object.assign({}, L, { wear: GR ? GR.wear(v) : '' }), H = h * .62 - low * dp * .6, sz = mix(1.08, clamp(o.size ? o.size(key) : 1, .74, 1.3), .4), M = L.hat || GR && (GR.fits(v).m || {}).t === 3 ? 2.25 : 2.05, foot = h - (14 + low) * dp, sc = Math.min((foot - 10 * dp) / M, w / 1.15), sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, 'rgb(20,22,52)'); sky.addColorStop(1, 'rgb(70,62,128)'); g.fillStyle = sky; g.fillRect(0, 0, w, H); g.fillStyle = 'rgb(150,112,78)'; g.fillRect(0, H, w, h - H);
      const zm = wornAt(), near = zm === 'g' || zm === 's', R = near ? Math.min(w * .17, (foot - 52 * dp) * .42) : 0, cx = R > 20 * dp ? w * .58 : w / 2;   // 장갑과 신발은 작아서, 옆에 동그랗게 크게도 보여 줘요
      g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(cx, foot, sc * .4, sc * .08, 0, 0, 7); g.fill();
      if (L.fx) trail(g, { fx: L.fx, t: ms / 1000, x: cx, y: foot, sc: sc * sz, k: 1 });
      const rb = BS && BS.get(v.use, PAL[L.bik][1], L); if (rb && rb.gb) streak(g, { x: cx, y: foot, sc: sc * sz, k: .5, c: rb.gb });
      g.save(); g.translate(cx, foot); g.scale(sc * sz, sc * sz); draw(g, { look, bike: rb, ph, cad: 95, roll: ph, air: false }); g.restore();
      if (R <= 20 * dp) return;
      const X = R + 8 * dp, Y = foot - R + 4 * dp, z = R / (zm === 'g' ? .19 : .3);
      g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.fillStyle = 'rgb(84,80,132)'; g.fill(); g.clip(); g.translate(X, Y); g.scale(z, z); g.translate(zm === 'g' ? .385 : 0, zm === 'g' ? .93 : .25); draw(g, { look, bike: rb, ph, cad: 95, roll: ph, air: false }); g.restore();
      g.beginPath(); g.arc(X, Y, R, 0, 7); g.lineWidth = 2 * dp; g.strokeStyle = 'rgb(244,244,244)'; g.stroke();
    }
    if (o.part === 'bike') part = PARTS.findIndex(x => x[1] === 'bike'); meet(); kind = 'b'; aim(); paint(); raf = requestAnimationFrame(frame);
    const onB = () => { if (!document.contains(el)) { window.removeEventListener('daese-bikes', onB); return; } if (isBike() || wornAt()) { const y = cc.scrollTop; paint(); cc.scrollTop = y; } }; window.addEventListener('daese-bikes', onB);   // 기록장에서 땀방울이 새로 왔어요
    const on = who.querySelector('.on'); if (on && on.scrollIntoView) who.scrollLeft = Math.max(0, on.offsetLeft - who.clientWidth / 2);
    return { close };
  }
  /**
   * 꾸미기 비밀번호 4자리. 처음이면(o.has 거짓) 정하고, 이미 있으면 맞혀요. 맞고 틀린 건 기록장이 가려요.
   * o: { key, has, check(번호, 새로 정하기) → Promise (틀리면 { kind, left, min }로 거절), ok(), close() }
   */
  const PIN_MSG = { sweat: e => `땀방울이 ${(e.need || 0).toLocaleString('ko-KR')}개 모자라요`, action: () => '땀방울 상점은 아직 안 열렸어요. 관리자에게 말해요', pinBad: e => `번호가 달라요. ${e.left}번 더 해 볼 수 있어요`, pinWait: e => `여러 번 틀렸어요. ${e.min}분 뒤에 다시 해요`, pinDay: () => '오늘은 너무 많이 틀렸어요. 내일 다시 해요', pinEasy: () => '너무 쉬운 번호예요. 다른 번호로 해요', net: () => '인터넷이 안 돼요. 잠시 뒤에 다시 해요' };
  function lock(host, o) {
    css(); let has = !!o.has, busy = false; const el = document.createElement('div'); el.className = 'rdB'; host.querySelectorAll('.rdB').forEach(x => x.remove());
    function paint(msg) {
      el.innerHTML = `<div role="dialog"${has && o.pick ? ' class="rdP"' : ''} aria-label="${o.head ? '자전거 사기' : '꾸미기 비밀번호'}">${o.pic ? '<canvas width="600" height="300" aria-hidden="true"></canvas>' : ''}<h2>${has && o.head ? esc(o.head) : `${esc(o.key)} ${has ? '비밀번호' : '비밀번호 정하기'}`}</h2><p class="say">${has ? o.say ? o.say + (o.free || o.pick ? '' : `<br>${esc(o.key)} 비밀번호를 넣어 주세요.`) : '내 캐릭터는 나만 꾸밀 수 있어요' : '숫자 4자리를 정하면 나만 꾸밀 수 있어요<br>다른 데서 쓰는 번호는 쓰지 마세요'}</p>${has && o.pick ? '<div class="rdW"></div>' : ''}<input type="text" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="숫자 4자리" class="${has ? 'hide' : ''}"${o.free ? ' hidden' : ''}><p class="bad" role="status">${msg || ''}</p><button type="button" class="go" data-a="ok"${o.free ? '' : ' disabled'}>${has ? o.go || '들어가기' : '이 번호로 정하기'}</button><button type="button" data-a="x">닫기</button>${has && !o.free && !o.pick ? '<p style="margin:12px 0 0;font-size:14px">비밀번호를 잊어버렸으면 관리자에게 말해요</p>' : ''}</div>`; chose();
      const inp = el.querySelector('input'), go = el.querySelector('.go'), pic = el.querySelector('canvas'), g2 = pic && pic.getContext('2d'); if (g2) o.pic(g2);
      inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); go.disabled = busy || !can(); };
      inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') send(); else if (e.key === 'Escape') out(); };
      if (!o.free) inp.focus({ preventScroll: true });
    }
    /** 번호를 다 넣었고, 고를 것이 있으면 골랐는지 */
    const can = () => (o.free || el.querySelector('input').value.length === 4) && (!has || !o.pick || o.pick.ok());
    function chose() {
      const w = el.querySelector('.rdW'), go = el.querySelector('.go'); if (!w) return; w.innerHTML = o.pick.html() + (o.pick.ok() ? `<p>${o.pick.say()}${o.free ? '' : `<br>${esc(o.key)} 비밀번호를 넣어 주세요.`}</p>` : ''); go.textContent = o.pick.go(); go.disabled = busy || !can();
    }
    function out() { el.remove(); if (o.close) o.close(); }
    function send() {
      const inp = el.querySelector('input'), go = el.querySelector('.go'), bad = el.querySelector('.bad'), pin = inp.value;
      if (busy || !can()) return; busy = true; go.disabled = inp.disabled = true; bad.textContent = '확인하는 중…';
      o.check(pin, !has).then(() => { el.remove(); o.ok(); }, e => {
        busy = false; if (!el.isConnected) return;
        if (e && e.kind === 'pinNew') { has = false; paint('비밀번호가 지워졌어요. 새로 정해요'); return; }
        if (e && e.kind === 'pinTaken') { has = true; paint('이미 정한 비밀번호가 있어요'); return; }
        paint((PIN_MSG[e && e.kind] || (() => (e && e.message) || '지금은 안 돼요. 잠시 뒤에 다시 해요'))(e));
      });
    }
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { if (!busy) { o.pick.click(b.dataset.w); chose(); } } else if (b.dataset.a === 'ok') send(); else out(); };
    host.appendChild(el); paint(); return { close: out };
  }
  /** 배지를 받았을 때: 무슨 배지인지 알려 주고, 새 꾸미기가 열렸으면 아래 단추로 꾸미기 창에 바로 가요. o: { key, e 그림, badge 이름, open() } */
  function gift(host, o) {
    css(); const l = LOCKS.find(x => x[2] === o.badge), el = document.createElement('div'); el.className = 'rdB'; host.querySelectorAll('.rdB').forEach(x => x.remove());
    el.innerHTML = `<div role="dialog" aria-label="새 배지"><i>${esc(o.e || '🏅')}</i><h2>${esc(o.key)}, ${esc(o.badge)} 배지를 받았어요!</h2><p>${l ? '새 꾸미기도 하나 생겼어요' : '배지 화면에서 볼 수 있어요'}</p>${l ? '<button type="button" class="go" data-a="go">캐릭터 꾸미기</button>' : ''}<button type="button" data-a="x">닫기</button></div>`;
    el.onclick = e => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); if (b && b.dataset.a === 'go') o.open(); };
    host.appendChild(el); return !!l;
  }
  window.DaeseRider = { tube, crown, topMark, wearOf, wearTop, wearHel, wearPeak, wearCuff, wearCap, wearShoe, trim, glowLine, helMark, star, gift, lock, draw, trail, streak, LOCKS, lockOf, PAL, TOPS, HELS, KITS, KEYS, pack, parse, base, random, editor, rgb, mixC, lum, inkOn, rr, SKIN };
})();
