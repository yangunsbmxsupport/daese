/* 땀방울 상점의 부품(휠·크랭크·핸들바·장갑)과 장비 공격력이에요 (live/rider.js, live/bikes.js와 같이 받아요).
   - 공격력은 모글 왕국에서만 써요. 경기 화면의 빠르기와 훈련 기록에는 아무 영향이 없어요.
   - 부품 이름은 실제로 팔리는 BMX 레이싱 부품이에요. 로고는 안 쓰고 색과 모양은 우리가 지어요. 오로라 전용 부품은 우리가 지어낸 거예요.
   - 아이디는 '칸-이름-등급'이에요. 등급 숫자로 값이 정해지고 기록장(Code.gs)도 같은 표를 써요. 한 번 올린 아이디는 바꾸거나 지우지 말아요 (산 아이가 있어요).
   - 색은 모두 rgb 숫자로 적어요. */
(function () {
  'use strict';
  const SLOTS = [['w', '휠'], ['c', '크랭크'], ['h', '핸들바'], ['g', '장갑']];
  const PRICE = { w: [0, 300, 600, 1200, 0, 2000], c: [0, 250, 500, 900, 0, 1500], h: [0, 200, 400, 700, 0, 1000], g: [0, 150, 300, 500] };
  const ATK = { w: [0, 8, 14, 20, 0, 160], c: [0, 6, 11, 16, 0, 130], h: [0, 5, 9, 13, 0, 110], g: [0, 4, 7, 10] }, BASE = 100, BIKE = [100, 200, 320, 460, 620, 900];
  // 배지로 연 옷과 헬멧: 입은 것과 상관없이 연 것 가운데 가장 높은 것을 쳐요. 그래서 마음에 드는 옷을 입어도 손해가 없어요
  const WEAR = { tp: { 7: 8, 8: 10 }, hp: { 7: 10 } };
  // 모글 왕국에서 대륙마다 알맞은 공격력: [이름, 공격력]. 자전거 한 단계, 아프리카와 유럽은 거기에 부품까지, 파리는 오로라와 전용 부품
  const NEED = [['국내', 100], ['아시아', 200], ['오세아니아', 320], ['아프리카', 350], ['북미', 460], ['남미', 620], ['유럽', 660], ['파리', 1300]];
  // 모글 왕국을 깼을 때 그날 탄 아이마다 받는 땀방울: 대륙: [스테이지, 보스, 대륙 대왕]. 뒤로 갈수록 장비가 비싸져서 같이 커져요
  const BONUS = { 국내: [5, 50, 50], 아시아: [10, 100, 100], 오세아니아: [10, 150, 150], 아프리카: [10, 150, 150], 북미: [15, 200, 200], 남미: [20, 250, 250], 유럽: [25, 300, 300], 파리: [25, 300, 300] };
  // 부품: [아이디, 브랜드, 모델, 재질, 바탕색, 포인트 색, 재질 종류]
  const LIST = [
    ['w-answer-1', '앤서', '피나클 프로', '알루미늄 림', [196, 202, 214], [70, 76, 90], 'al'], ['w-box-2', '박스', '헥스랩 카본', '카본 림', [34, 36, 42], [235, 90, 40], 'cf'], ['w-onyx-3', '스테이스트롱', '카본 V3 · 오닉스 울트라 허브', '카본 림', [26, 27, 32], [226, 178, 60], 'cf'], ['w-aurora-5', '오로라', '빛의 휠', '오로라 전용', [30, 32, 44], null, 'x'],
    ['c-profile-1', '프로파일', '엘리트', '크로몰리', [176, 182, 194], [60, 64, 76], 'al'], ['c-shimano-2', '시마노', 'DXR', '알루미늄', [66, 72, 86], [150, 204, 236], 'al'], ['c-box-3', '박스', '원 M35', '알루미늄', [28, 29, 34], [226, 178, 60], 'al'], ['c-aurora-5', '오로라', '빛의 크랭크', '오로라 전용', [30, 32, 44], null, 'x'],
    ['h-answer-1', '앤서', '프로 크로몰리', '크로몰리', [190, 196, 208], [60, 64, 76], 'al'], ['h-answer-2', '앤서', '카본', '카본', [40, 42, 50], [150, 204, 236], 'cf'], ['h-box-3', '박스', '원 카본', '카본', [26, 27, 32], [226, 178, 60], 'cf'], ['h-aurora-5', '오로라', '빛의 핸들바', '오로라 전용', [30, 32, 44], null, 'x'],
    ['g-fly-1', '플라이', 'F-16', '장갑', [52, 56, 68], [200, 206, 218]], ['g-fox-2', '폭스', '더트포', '장갑', [196, 48, 40], [28, 28, 34]], ['g-troylee-3', '트로이리', '에어', '장갑', [24, 25, 30], [226, 178, 60]]
  ].map(([id, brand, model, mat, a, b, m]) => { const s = id[0], t = +id.slice(-1); return { id, s, t, brand, model, mat, a, b, m, x: t === 5, price: PRICE[s][t], atk: ATK[s][t] }; });
  const BY = {}; LIST.forEach(p => { BY[p.id] = p; });
  const tier = id => id ? +String(id).slice(-1) : 0, slotOf = id => BY[id] ? BY[id].s : '';
  /** 산 것 가운데 그 칸에 지금 끼운 부품. 오로라 전용은 오로라를 탈 때만 힘을 내고, 다른 자전거에서는 가장 좋은 보통 부품이 대신해요 */
  function fitted(b, s) {
    const own = (b.own || []).filter(id => slotOf(id) === s), au = tier(b.use) === 5, best = own.filter(id => au || !BY[id].x).sort((p, q) => tier(q) - tier(p))[0], f = b.fit && b.fit[s];
    const id = own.includes(f) && !(BY[f].x && !au) ? f : best; return id ? BY[id] : null;
  }
  const fits = b => { const o = {}; for (const [s] of SLOTS) o[s] = fitted(b, s); return o; };
  /** 장비 공격력을 나눠서. b: 자전거 상점 정보 { own, use, fit }, badges: 받은 배지 이름들 */
  function sum(b, badges) {
    b = b || {}; const o = { bike: BIKE[tier(b.use)] || BASE, wear: 0 }, f = fits(b), R = window.DaeseRider, top = { tp: 0, hp: 0 };
    for (const [s] of SLOTS) o[s] = f[s] ? f[s].atk : 0;
    if (R) for (const l of R.LOCKS) { const v = (WEAR[l[0]] || {})[l[1]]; if (v && (badges || []).includes(l[2])) top[l[0]] = Math.max(top[l[0]], v); }
    o.wear = top.tp + top.hp; o.all = o.bike + o.w + o.c + o.h + o.g + o.wear; return o;
  }
  /** 그 아이의 공격력 하나 (모글 왕국이 불러요). 처음 자전거와 기본 옷이면 100 */
  const atk = r => { const D = window.Daese; return D && D.bikes ? sum(D.bikes.of(r), D.look.badges(r)).all : BASE; };
  // ---------- 보스 난이도 처음 값 (여기 한 곳). 기록장에 저장한 값이 있으면 tune()으로 덮어써요 ----------
  // hp: 체력 배수 (1이면 아이 8명이 NEED만큼 갖추고 잘 탔을 때 깨지는 정도), up: 아이가 8명보다 한 명 늘 때, down: 한 명 모자랄 때 바뀌는 체력
  const HARD = { '': { hp: 1, up: .03, down: .03 }, 파리: { hp: 1.02, up: .08 } }; let saved = {};
  const KEEP = .88;   // 한 명 늘 때 커지는 체력은 그 아이가 때리는 힘의 88%까지만. 장비가 모자란 아이가 와도 팀이 손해 보지 않아요 (약한 아이부터 셈해요)
  const LIM = { hp: [.1, 5], up: [0, .125], down: [0, .125] };
  /** 저장된 난이도 { 대륙: { hp, up, down } }. 대륙 ''은 모두에게. 빠진 것, 이상한 값은 처음 값을 써요 */
  const tune = o => { saved = o && typeof o === 'object' ? o : {}; };
  function hard(name) {
    const o = {}; for (const k in LIM) for (const t of [HARD[''], saved[''], HARD[name], saved[name]]) { const v = t && t[k]; if (typeof v === 'number' && v >= LIM[k][0] && v <= LIM[k][1]) o[k] = v; } return o;
  }
  /** 보스 체력의 바탕. 모글 왕국이 여기에 미션 배수를 곱해요. name: NEED의 대륙 이름, atks: 그날 온 아이들이 때리는 공격력 */
  function bossHp(name, atks) {
    const h = hard(name), all = (NEED.find(x => x[0] === name) || NEED[0])[1] * 8 * h.hp, n = atks.length;
    return n <= 8 ? all * (1 - h.down * (8 - n)) : atks.slice().sort((a, b) => a - b).slice(0, n - 8).reduce((x, a) => x + Math.min(all * h.up, a * KEEP), all);
  }
  /** 낼 값. back(같은 칸의 쓰던 것)을 반납하면 그 값만큼 덜 내요. 반납하는 것이 더 비싸도 0 아래로는 안 가고 돌려주지 않아요 */
  function cost(id, back) {
    const s = slotOf(id), P = s ? PRICE[s] : window.DaeseBikes.PRICE, full = P[tier(id)] || 0; return { full, pay: Math.max(0, full - (back && slotOf(back) === s ? P[tier(back)] || 0 : 0)) };
  }

  // ---------- 그림 ----------
  const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, W = [255, 255, 255], K = [0, 0, 0], OUT = 'rgb(8,8,14)', T = Math.PI * 2;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const path = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); };
  const ring = (g, x, y, r, w, c) => { g.beginPath(); g.arc(x, y, r, 0, T); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  /** 둥근 관: 어두운 가장자리에서 밝은 줄까지 겹쳐 그려요 */
  function tube(g, go, w, c, shine) {
    g.lineCap = 'round'; g.lineJoin = 'round'; go(); g.lineWidth = w + 1.5; g.strokeStyle = OUT; g.stroke();
    for (const [k, v, dy] of [[1, mix(c, K, .5), 0], [.76, mix(c, K, .16), -.07], [.52, c, -.12], [.2, mix(c, W, shine), -.2]]) { g.save(); g.translate(0, w * dy); go(); g.lineWidth = w * k; g.strokeStyle = rgb(v); g.stroke(); g.restore(); }
  }
  /** 카본 결: 지금 잘라 낸 자리 안에 비스듬한 가는 줄 */
  function weave(g, x, y, w, h) { g.lineWidth = .5; for (const [c, d] of [['rgba(255,255,255,.1)', 1], ['rgba(0,0,0,.3)', -1]]) { g.strokeStyle = c; g.beginPath(); for (let i = -h; i < w + h; i += 2.2) { g.moveTo(x + i, y); g.lineTo(x + i + h * d, y + h); } g.stroke(); } }
  const neonOf = (p, L) => { const B = window.DaeseBikes, k = B.get(B.AUR, null, L); return p.s === 'h' ? k.ga : k.gb; };

  function wheel(g, x, y, p, c, back) {
    g.save(); g.translate(x, y); const deep = p.m === 'al' ? 3.4 : 6.6, R = 39;
    ring(g, 0, 0, R - 2.6, 7.4, OUT); ring(g, 0, 0, R - 2.6, 5.8, 'rgb(34,35,40)'); g.save(); g.setLineDash([1.5, 1.7]); ring(g, 0, 0, R - .6, 1.7, 'rgb(62,64,72)'); g.restore(); ring(g, 0, 0, R - 4.2, .6, 'rgb(74,77,86)');   // 타이어
    if (p.x) { g.fillStyle = 'rgba(16,18,30,.72)'; g.beginPath(); g.arc(0, 0, 32, 0, T); g.fill(); }
    const r = R - 6 - deep / 2, gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, rgb(mix(p.a, W, p.m === 'al' ? .7 : .34))); gr.addColorStop(.35, rgb(p.a)); gr.addColorStop(.62, rgb(mix(p.a, K, .42))); gr.addColorStop(1, rgb(mix(p.a, W, .28)));
    ring(g, 0, 0, r, deep + 1.2, OUT); ring(g, 0, 0, r, deep, gr);
    if (!p.x) {
      g.save(); g.lineWidth = .62; for (const [d, col] of [[1, 'rgba(150,156,170,.9)'], [-1, 'rgba(232,236,244,.95)']]) { g.strokeStyle = col; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * T / 16 + (d > 0 ? .1 : 0), h = a + d * 1.15; g.moveTo(Math.cos(h) * 4.2, Math.sin(h) * 4.2); g.lineTo(Math.cos(a) * (r - deep / 2), Math.sin(a) * (r - deep / 2)); } g.stroke(); } g.restore();   // 엇갈려 엮은 살
      if (p.m === 'cf') { g.save(); g.beginPath(); g.arc(0, 0, r + deep / 2, 0, T); g.arc(0, 0, r - deep / 2, 0, T, true); g.clip(); weave(g, -R, -R, R * 2, R * 2); g.restore(); if (p.t === 3) { ring(g, 0, 0, r - deep / 2 + .5, .9, rgb(c)); } for (const q of p.t === 3 ? [-2.62, -.52, 1.57] : [-2.35, .79]) { g.beginPath(); g.arc(0, 0, r, q - .3, q + .3); g.lineCap = 'butt'; g.lineWidth = deep * .42; g.strokeStyle = rgb(c); g.stroke(); } }
      else for (const q of [-1.57, 1.57]) { g.beginPath(); g.arc(0, 0, r, q - .3, q + .3); g.lineCap = 'butt'; g.lineWidth = deep * .5; g.strokeStyle = rgb(c); g.stroke(); }
    } else {
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * T / 5 + (back ? .4 : 0)); path(g, [3, -3.4, 12, -7, 19, -3, r - deep / 2 + 1, -9, r - deep / 2 + 1, -6, r - deep / 2 + 1, -4, r - deep / 2 + 1, -1, 19, 5, 11, 1, 3, 3.4]); g.closePath(); g.lineWidth = 1.2; g.strokeStyle = OUT; g.stroke(); const s = g.createLinearGradient(0, -6, 0, 5); s.addColorStop(0, 'rgb(92,98,124)'); s.addColorStop(1, 'rgb(30,32,46)'); g.fillStyle = s; g.fill(); path(g, [6, -2, 13, -4.6, 19, .6, r - deep / 2, -4.4]); window.DaeseBikes.glow(g, c, .7, true); g.restore(); }
      g.beginPath(); g.arc(0, 0, r, 0, T); window.DaeseBikes.glow(g, c, 1.7);
    }
    g.fillStyle = OUT; g.beginPath(); g.arc(0, 0, 7, 0, T); g.fill(); const hb = g.createRadialGradient(-2, -2.4, .5, 0, 0, 6.2), hc = p.x ? c : p.m === 'al' ? p.b : c; hb.addColorStop(0, rgb(mix(hc, W, .7))); hb.addColorStop(.5, rgb(hc)); hb.addColorStop(1, rgb(mix(hc, K, .45))); g.fillStyle = hb; g.beginPath(); g.arc(0, 0, 6, 0, T); g.fill(); ring(g, 0, 0, 3.4, .7, 'rgba(0,0,0,.4)'); g.fillStyle = 'rgb(20,20,26)'; g.beginPath(); g.arc(0, 0, 2, 0, T); g.fill();
    g.restore();
  }
  function crank(g, p, c) {
    const arm = (x, y, rot, len, far) => {   // 끝으로 갈수록 가늘어지는 팔
      g.save(); g.translate(x, y); g.rotate(rot); path(g, [-7.5, -7, -2, -8.6, 6, -7.2, 12, -5.4, 26, -4.2, len - 16, -3.8, len, -5.2, len + 7.4, -5.2, len + 7.4, 5.2, len, 5.2, len - 16, 3.8, 26, 4.2, 12, 5.4, 6, 7.2, -2, 8.6, -7.5, 7, -10.4, 4, -10.4, -4, -7.5, -7]); g.closePath();
      g.lineWidth = 1.8; g.strokeStyle = OUT; g.stroke(); const gr = g.createLinearGradient(0, -7, 0, 7), d = far ? .45 : 0; gr.addColorStop(0, rgb(mix(mix(p.a, W, .55), K, d))); gr.addColorStop(.32, rgb(mix(p.a, K, d))); gr.addColorStop(1, rgb(mix(p.a, K, .5 + d * .5))); g.fillStyle = gr; g.fill();
      if (!far) { path(g, [14, -1, 26, -1.9, len - 20, -1.9, len - 9, -1, len - 9, 1, len - 9, 1, len - 9, 1, len - 20, 1.9, 26, 1.9, 14, 1]); g.closePath(); if (p.x) { g.lineWidth = .1; path(g, [13, 0, 24, 0, len - 20, 0, len - 7, 0]); window.DaeseBikes.glow(g, c, 1.2); } else { g.fillStyle = rgb(mix(p.a, K, .55)); g.fill(); g.lineWidth = .5; g.strokeStyle = rgb(mix(p.a, W, .4), .8); g.stroke(); if (p.t > 1) { g.fillStyle = rgb(c); g.fillRect(len - 22, -1.15, 9, 2.3); } } }
      ring(g, len + .4, 0, 3, 1.5, rgb(mix(p.a, W, far ? .05 : .5))); g.fillStyle = 'rgb(12,12,18)'; g.beginPath(); g.arc(len + .4, 0, 2.3, 0, T); g.fill(); g.restore();
    };
    const X = 62, Y = 46; arm(X - 3, Y - 2, Math.PI + .5, 42, true);
    // 체인링: 톱니와 다섯 갈래 창
    g.save(); g.translate(X, Y); g.beginPath(); for (let i = 0; i < 44; i++) { const a = i * T / 44, q = T / 44; g.lineTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a + q * .25) * 29.6, Math.sin(a + q * .25) * 29.6); g.lineTo(Math.cos(a + q * .5) * 29.6, Math.sin(a + q * .5) * 29.6); g.lineTo(Math.cos(a + q * .8) * 27, Math.sin(a + q * .8) * 27); } g.closePath();
    for (let i = 0; i < 5; i++) { const a = i * T / 5 + .3, b = a + T / 5 - .34; g.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); g.arc(0, 0, 22, a, b); g.arc(0, 0, 13, b - .1, a + .1, true); g.closePath(); }
    g.lineWidth = 1.3; g.strokeStyle = OUT; g.stroke(); const rc = p.x ? [52, 56, 76] : p.t === 1 ? [140, 146, 158] : p.t === 2 ? [70, 76, 90] : [50, 51, 58], gr = g.createLinearGradient(-28, -28, 28, 28); gr.addColorStop(0, rgb(mix(rc, W, .5))); gr.addColorStop(.5, rgb(rc)); gr.addColorStop(1, rgb(mix(rc, K, .45))); g.fillStyle = gr; g.fill('evenodd');
    if (p.x) { g.beginPath(); g.arc(0, 0, 24.5, 0, T); window.DaeseBikes.glow(g, c, 1.3); } else { ring(g, 0, 0, 24.6, .7, rgb(mix(rc, W, .5), .7)); for (let i = 0; i < 5; i++) { const a = i * T / 5 + .13; g.fillStyle = rgb(p.t > 1 ? c : [60, 64, 76]); g.beginPath(); g.arc(Math.cos(a) * 17.6, Math.sin(a) * 17.6, 1.7, 0, T); g.fill(); } }
    g.restore(); arm(X, Y, .3, 66, false);
    g.fillStyle = OUT; g.beginPath(); g.arc(X, Y, 6, 0, T); g.fill(); const bc = p.x ? c : p.t > 1 ? c : [110, 116, 128], b = g.createRadialGradient(X - 2, Y - 2, .4, X, Y, 5); b.addColorStop(0, rgb(mix(bc, W, .65))); b.addColorStop(1, rgb(mix(bc, K, .2))); g.fillStyle = b; g.beginPath(); g.arc(X, Y, 4.9, 0, T); g.fill();
    g.fillStyle = 'rgb(18,18,24)'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(X + Math.cos(i * T / 6) * 2.3, Y + Math.sin(i * T / 6) * 2.3); g.closePath(); g.fill();
  }
  function bar(g, p, c) {
    const w = p.m === 'al' ? 4.6 : 6, X = 75, half = s => { g.beginPath(); g.moveTo(X, 76); g.lineTo(X + s * 9, 76); g.bezierCurveTo(X + s * 17, 76, X + s * 19, 72, X + s * 23, 62); g.lineTo(X + s * 36, 29); g.bezierCurveTo(X + s * 39, 22, X + s * 41, 20, X + s * 48, 19.4); g.lineTo(X + s * 68, 17.4); };
    const sh = p.m === 'al' ? .85 : .42;
    tube(g, () => { g.beginPath(); g.moveTo(X - 29, 46); g.lineTo(X + 29, 46); }, w * .78, p.a, sh);   // 가로대
    for (const s of [-1, 1]) tube(g, () => half(s), w, p.a, sh);
    if (p.m === 'cf') { g.save(); g.beginPath(); for (const s of [-1, 1]) { const q = X + s * 23, r = X + s * 36; g.moveTo(q - 2.6, 62); g.lineTo(r - 2.6, 29); g.lineTo(r + 2.6, 29); g.lineTo(q + 2.6, 62); g.closePath(); } g.clip(); weave(g, 30, 24, 90, 44); g.restore(); }
    for (const s of [-1, 1]) {
      if (p.x) { g.beginPath(); g.moveTo(X + s * 12, 75); g.bezierCurveTo(X + s * 18, 74, X + s * 20, 70, X + s * 23, 62); g.lineTo(X + s * 36, 29); g.bezierCurveTo(X + s * 39, 21, X + s * 42, 20, X + s * 47, 19.4); window.DaeseBikes.glow(g, c, 1.3); }
      else { g.save(); g.lineCap = 'butt'; for (const [u, v] of [[.36, .6], [.66, .7]]) { g.beginPath(); g.moveTo(X + s * (23 + 13 * u), 62 - 33 * u); g.lineTo(X + s * (23 + 13 * v), 62 - 33 * v); g.lineWidth = w * .9; g.strokeStyle = rgb(c); g.stroke(); } g.restore(); }
      // 손잡이: 골이 진 고무와 끝 마개
      const a = X + s * 49, b = X + s * 69; tube(g, () => { g.beginPath(); g.moveTo(a, 19.3); g.lineTo(b, 17.3); }, 7, [44, 45, 52], .25); g.save(); g.lineCap = 'butt'; g.lineWidth = .8; g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath(); for (let i = 1; i < 9; i++) { const q = a + (b - a) * i / 9, y = 19.3 - 2 * i / 9; g.moveTo(q, y - 3.2); g.lineTo(q, y + 3.2); } g.stroke(); g.restore();
      tube(g, () => { g.beginPath(); g.moveTo(a - s * .5, 19.3); g.lineTo(a + s * .5, 19.2); }, 8.6, p.x ? c : p.m === 'al' ? [90, 95, 108] : c, .5);
    }
    if (p.x) { g.beginPath(); g.moveTo(X - 24, 46); g.lineTo(X + 24, 46); window.DaeseBikes.glow(g, c, 1); }
    // 스템에 물리는 가운데: 미끄럼을 막는 빗금
    tube(g, () => { g.beginPath(); g.moveTo(X - 7, 76); g.lineTo(X + 7, 76); }, w * 1.25, mix(p.a, W, .12), sh); g.lineWidth = .5; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); for (let i = -6; i <= 6; i += 1.5) { g.moveTo(X + i - .8, 74); g.lineTo(X + i + .8, 78.4); } g.stroke();
  }
  /** 장갑 한 짝 (손등 쪽). 손끝이 위예요 */
  function glove(g, p, far) {
    const A = far ? mix(p.a, K, .28) : p.a, C = far ? mix(p.b, K, .28) : p.b, lit = p.t === 2 ? .24 : .3;
    const fill = (q, c, lw) => { path(g, q); g.closePath(); if (lw) { g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); } const gr = g.createLinearGradient(-14, -20, 16, 20); gr.addColorStop(0, rgb(mix(c, W, lit))); gr.addColorStop(.45, rgb(c)); gr.addColorStop(1, rgb(mix(c, K, .4))); g.fillStyle = gr; g.fill(); };
    const F = [[-10.6, -7, -.13, 20, 5.9], [-3.6, -9.6, -.04, 23, 6.2], [3.5, -9.3, .05, 21.6, 6.1], [10, -6.4, .16, 16.4, 5.5]];   // 손가락 넷: x, y, 기울기, 길이, 굵기
    fill([12, 13, 18, 9, 21, 1, 22.6, -4.6, 24.4, -10, 17.4, -12, 15, -6.4, 13, -2, 11, 1, 9, 3], A, 1.7);   // 엄지
    for (const [x, y, r, l, w] of F) { g.save(); g.translate(x, y); g.rotate(r); fill([-w / 2, 4, -w / 2 - .2, -4, -w / 2 - .1, -l + 6, -w / 2 + .2, -l + 2, -w / 2 + .6, -l - 1.6, w / 2 - .6, -l - 1.6, w / 2 - .2, -l + 2, w / 2 + .1, -l + 6, w / 2 + .2, -4, w / 2, 4], A, 1.7); g.restore(); }
    fill([-13.6, -8, -15, 0, -13.4, 10, -11.4, 21, -4, 22.6, 5, 22.6, 11.4, 21, 13.4, 13, 14.2, 2, 13, -6.4, 8, -11.6, -7, -13.4, -13.6, -8], A, 1.7);   // 손등
    for (const [x, y, r, l, w] of F) { g.save(); g.translate(x, y); g.rotate(r); fill([-w / 2 + .1, 5, -w / 2, 0, -w / 2, -l + 7, -w / 2 + .2, -l + 2.6, -w / 2 + .8, -l - 1, w / 2 - .8, -l - 1, w / 2 - .2, -l + 2.6, w / 2, -l + 7, w / 2, 0, w / 2 - .1, 5], A); g.lineWidth = .55; g.strokeStyle = 'rgba(0,0,0,.5)'; for (const t of [.42, .68]) { g.beginPath(); g.moveTo(-w / 2 + .5, -l * t); g.quadraticCurveTo(0, -l * t - 1, w / 2 - .5, -l * t); g.stroke(); }
      g.fillStyle = rgb(C); if (p.t === 1) { g.fillRect(-w / 2 + 1.5, -l * .36, w - 3, 2); } else if (p.t === 2) { for (const t of [.2, .31]) g.fillRect(-w / 2 + 1.1, -l * t - 1.3, w - 2.2, 1.7); } else { g.beginPath(); g.moveTo(-w * .27, -l * .1); g.lineTo(0, -l * .18); g.lineTo(w * .27, -l * .1); g.lineTo(w * .27, -l * .34); g.lineTo(0, -l * .42); g.lineTo(-w * .27, -l * .34); g.closePath(); g.fill(); }
      g.restore(); }
    // 손등 덧댐: 등급마다 달라요
    if (p.t === 1) { g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = rgb(C); g.beginPath(); g.moveTo(-9, -1); g.lineTo(0, 7); g.lineTo(9, -1); g.stroke(); }
    else if (p.t === 2) { g.save(); path(g, [-13.4, -8, -7, -13, 8, -11.6, 13, -6.4, 14.2, 2, 13.4, 13, 11.4, 21, 5, 22.6, -4, 22.6, -11.4, 21, -14.6, 10, -14.6, 0, -13.4, -8]); g.clip(); g.fillStyle = rgb(C); g.beginPath(); g.moveTo(-16, 13); g.lineTo(16, -7); g.lineTo(16, 2.4); g.lineTo(-16, 22.4); g.closePath(); g.fill(); g.fillStyle = 'rgba(240,240,244,.9)'; g.beginPath(); g.moveTo(-16, 10); g.lineTo(16, -10); g.lineTo(16, -8.2); g.lineTo(-16, 11.8); g.closePath(); g.fill(); g.restore(); }
    else { g.save(); path(g, [-11, -5, -5, -9.6, 5, -9.6, 11, -4.4, 10, 1, 4, 3, 0, 9, -4, 3, -10, 1, -11, -5]); g.closePath(); g.fillStyle = 'rgb(44,46,54)'; g.fill(); g.lineWidth = .9; g.strokeStyle = rgb(C); g.stroke(); g.clip(); weave(g, -12, -10, 24, 20); g.restore(); g.fillStyle = rgb(C); g.beginPath(); g.moveTo(0, -4); g.lineTo(3, -1); g.lineTo(0, 4.4); g.lineTo(-3, -1); g.closePath(); g.fill(); }
    // 손목: 조이는 끈
    fill([-11.9, 15, -11, 19, -11, 23, -10.6, 27, -4, 28.6, 4, 28.6, 10.6, 27, 11, 23, 11.4, 19, 12.6, 15, 4, 17, -4, 17, -11.9, 15], mix(A, K, .3), 1.4); g.beginPath(); g.moveTo(-9, 21.6); g.quadraticCurveTo(0, 23.4, 9.6, 21.4); g.lineWidth = 3.2; g.lineCap = 'butt'; g.strokeStyle = rgb(p.t === 2 ? mix(A, W, .1) : C); g.stroke(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(3, 20.4, 1, 3.2);
  }
  /** 부품 그림을 칸 (x, y, w, h) 안에. L: 꾸민 모습 (오로라 전용 부품의 빛 색) */
  function pic(g, p, x, y, w, h, L) {
    const s = Math.min(w / 150, h / 88); g.save(); g.translate(x + (w - 150 * s) / 2, y + (h - 88 * s) / 2); g.scale(s, s); const c = p.x ? neonOf(p, L) : p.b;
    if (p.s === 'w') { wheel(g, 98, 44, p, c, true); wheel(g, 50, 44, p, c); }
    else if (p.s === 'c') crank(g, p, c); else if (p.s === 'h') bar(g, p, c);
    else { g.save(); g.translate(99, 45); g.rotate(.16); g.scale(-1.24, 1.24); glove(g, p, true); g.restore(); g.save(); g.translate(54, 46); g.rotate(-.1); g.scale(1.3, 1.3); glove(g, p); g.restore(); }
    g.restore();
  }
  window.DaeseGear = { BIKE, SLOTS, LIST, PRICE, NEED, BONUS, BASE, WEAR, get: id => BY[id] || null, tier, slotOf, fits, sum, atk, cost, tune, hard, bossHp, pic };
})();
