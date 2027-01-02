/* 땀방울 상점의 부품(휠·크랭크·핸들바)과 옷가지(헬멧·옷·장갑·신발), 장비 공격력이에요 (live/rider.js, live/bikes.js와 같이 받아요).
   - 공격력은 모글 왕국에서만 써요. 경기 화면의 빠르기와 훈련 기록에는 아무 영향이 없어요.
   - 헬멧·옷·장갑·신발은 꾸미기에서 고른 색 그대로 보이고, 산 것은 등급만큼 티가 나요 (rider.js의 wear*). 색 고르기는 공짜예요.
   - 이름은 실제로 팔리는 물건이에요. 로고는 안 쓰고 색과 모양은 우리가 지어요. 오로라 전용 부품은 우리가 지어낸 거예요.
   - 아이디는 '칸-이름-등급'이에요. 등급 숫자로 값이 정해지고 기록장(Code.gs)도 같은 표를 써요. 한 번 올린 아이디는 바꾸거나 지우지 말아요 (산 아이가 있어요).
   - 색은 모두 rgb 숫자로 적어요. */
(function () {
  'use strict';
  const SLOTS = [['w', '휠'], ['c', '크랭크'], ['h', '핸들바'], ['m', '헬멧'], ['t', '옷'], ['g', '장갑'], ['s', '신발']], WORN = 'mtgs';
  const PRICE = { w: [0, 300, 600, 1200, 0, 2000], c: [0, 250, 500, 900, 0, 1500], h: [0, 200, 400, 700, 0, 1000], g: [0, 150, 300, 500] }; PRICE.m = PRICE.t = PRICE.s = PRICE.g;
  const ATK = { w: [0, 8, 14, 20, 0, 160], c: [0, 6, 11, 16, 0, 130], h: [0, 5, 9, 13, 0, 110], g: [0, 4, 7, 10] }, BASE = 100, BIKE = [100, 200, 320, 460, 620, 900]; ATK.m = ATK.t = ATK.s = ATK.g;
  // 배지로 연 옷과 헬멧의 공격력. 무엇을 입든 연 것 가운데 가장 높은 것으로 쳐서, 마음에 드는 옷을 입어도 손해가 없어요.
  // 산 옷이나 헬멧과 겹쳐 더하지 않고, 둘 가운데 높은 하나만 세요
  const WEAR = { tp: { 7: 8, 8: 10 }, hp: { 7: 10 } };
  // 모글 왕국에서 대륙마다 알맞은 공격력: [이름, 공격력]. 자전거 한 단계, 아프리카와 유럽은 거기에 부품까지, 파리는 오로라와 전용 부품
  const NEED = [['국내', 100], ['아시아', 200], ['오세아니아', 320], ['아프리카', 360], ['북미', 460], ['남미', 620], ['유럽', 680], ['파리', 1250]];
  // 모글 왕국을 깼을 때 그날 탄 아이마다 받는 땀방울: 대륙: [스테이지, 보스, 대륙 대왕]. 뒤로 갈수록 장비가 비싸져서 같이 커져요
  const BONUS = { 국내: [5, 50, 50], 아시아: [10, 100, 100], 오세아니아: [10, 150, 150], 아프리카: [10, 150, 150], 북미: [15, 200, 200], 남미: [20, 250, 250], 유럽: [25, 300, 300], 파리: [25, 300, 300] };
  // 부품: [아이디, 브랜드, 모델, 재질, 바탕색, 포인트 색, 재질 종류]
  const LIST = [
    ['w-answer-1', '앤서', '피나클 프로', '알루미늄 림', [196, 202, 214], [70, 76, 90], 'al'], ['w-box-2', '박스', '헥스랩 카본', '카본 림', [34, 36, 42], [235, 90, 40], 'cf'], ['w-onyx-3', '스테이스트롱', '카본 V3 · 오닉스 울트라 허브', '카본 림', [26, 27, 32], [226, 178, 60], 'cf'], ['w-aurora-5', '오로라', '빛의 휠', '오로라 전용', [30, 32, 44], null, 'x'],
    ['c-profile-1', '프로파일', '엘리트', '크로몰리', [176, 182, 194], [60, 64, 76], 'al'], ['c-shimano-2', '시마노', 'DXR', '알루미늄', [66, 72, 86], [150, 204, 236], 'al'], ['c-box-3', '박스', '원 M35', '알루미늄', [28, 29, 34], [226, 178, 60], 'al'], ['c-aurora-5', '오로라', '빛의 크랭크', '오로라 전용', [30, 32, 44], null, 'x'],
    ['h-answer-1', '앤서', '프로 크로몰리', '크로몰리', [190, 196, 208], [60, 64, 76], 'al'], ['h-answer-2', '앤서', '카본', '카본', [40, 42, 50], [150, 204, 236], 'cf'], ['h-box-3', '박스', '원 카본', '카본', [26, 27, 32], [226, 178, 60], 'cf'], ['h-aurora-5', '오로라', '빛의 핸들바', '오로라 전용', [30, 32, 44], null, 'x'],
    ['g-fly-1', '플라이', 'F-16', '장갑', [52, 56, 68], [200, 206, 218]], ['g-fox-2', '폭스', '더트포', '장갑', [196, 48, 40], [28, 28, 34]], ['g-troylee-3', '트로이리', '에어', '장갑', [24, 25, 30], [226, 178, 60]],
    ['m-kenny-1', '케니', '엘리트', '풀페이스 헬멧'], ['m-bell-2', '벨', '생션 2', '풀페이스 헬멧'], ['m-troylee-3', '트로이리', 'D4 카본', '카본 헬멧'],
    ['t-fly-1', '플라이', 'F-16', '긴팔 저지'], ['t-fox-2', '폭스', '플렉스에어', '긴팔 저지'], ['t-troylee-3', '트로이리', '스프린트 울트라', '긴팔 저지'],
    ['s-vans-1', '반스', '올드스쿨 프로', '평페달 신발'], ['s-fiveten-2', '파이브텐', '헬캣 프로', '클릿 신발'], ['s-shimano-3', '시마노', 'GE900', '클릿 신발']
  ].map(([id, brand, model, mat, a, b, m]) => { const s = id[0], t = +id.slice(-1); return { id, s, t, brand, model, mat, a, b, m, x: t === 5, price: PRICE[s][t], atk: ATK[s][t] }; });
  const BY = {}; LIST.forEach(p => { BY[p.id] = p; });
  const tier = id => id ? +String(id).slice(-1) : 0, slotOf = id => BY[id] ? BY[id].s : '';
  /** 산 것 가운데 그 칸에 지금 끼운 부품. 오로라 전용은 오로라를 탈 때만 힘을 내고, 다른 자전거에서는 가장 좋은 보통 부품이 대신해요 */
  function fitted(b, s) {
    const own = (b.own || []).filter(id => slotOf(id) === s), au = tier(b.use) === 5, best = own.filter(id => au || !BY[id].x).sort((p, q) => tier(q) - tier(p))[0], f = b.fit && b.fit[s];
    const id = own.includes(f) && !(BY[f].x && !au) ? f : best; return id ? BY[id] : null;
  }
  const fits = b => { const o = {}; for (const [s] of SLOTS) o[s] = fitted(b, s); return o; };
  /** 경기 캐릭터에 그릴 등급 네 자리: 헬멧·옷·장갑·신발 (0이면 안 산 것). live/rider.js가 look.wear로 받아요 */
  const wear = b => { const f = fits(b || {}); return [...WORN].map(s => f[s] ? f[s].t : 0).join(''); };
  /** 배지로 연 헬멧(m)과 옷(t)의 공격력. 안 받았으면 0 */
  function gifts(badges) {
    const o = { m: 0, t: 0 }, R = window.DaeseRider; if (R) for (const l of R.LOCKS) { const v = (WEAR[l[0]] || {})[l[1]], s = l[0] === 'hp' ? 'm' : 't'; if (v && (badges || []).includes(l[2])) o[s] = Math.max(o[s], v); } return o;
  }
  /** 장비 공격력을 칸마다 나눠서. b: 자전거 상점 정보 { own, use, fit }, badges: 받은 배지 이름들 */
  function sum(b, badges) {
    b = b || {}; const o = { bike: BIKE[tier(b.use)] || BASE }, f = fits(b), w = gifts(badges); o.all = o.bike;
    for (const [s] of SLOTS) { o[s] = Math.max(f[s] ? f[s].atk : 0, w[s] || 0); o.all += o[s]; } return o;
  }
  /** 보통 부품과 옷가지로 아직 더 올릴 수 있는 공격력. ok: 지금 살 수 있는 칸인지 */
  const room = (o, ok) => SLOTS.reduce((a, [s]) => a + (ok(s) ? Math.max(0, ATK[s][3] - o[s]) : 0), 0);
  /** 그 아이의 공격력 하나 (모글 왕국이 불러요). 처음 자전거와 기본 옷이면 100 */
  const atk = r => { const D = window.Daese; return D && D.bikes ? sum(D.bikes.of(r), D.look.badges(r)).all : BASE; };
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
  /** 고른 색 두 가지 (b가 색이면 그 색). 둘이 비슷하면 안 보여서 둘째 색을 밝거나 어둡게 바꿔요 */
  function duo(L, a, b) {
    const P = window.DaeseRider.PAL, c = k => Array.isArray(k) ? k : P[L && L[k]] ? P[L[k]][1] : [150, 156, 168], A = c(a), B = c(b), lum = v => v[0] * .3 + v[1] * .59 + v[2] * .11, far = Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]); return [A, far > 110 ? B : lum(A) > 120 ? [30, 31, 38] : [236, 238, 244]];
  }
  /** 면 하나: 테두리, 위에서 비치는 빛 */
  function face(g, q, c, o) {
    o = o || {}; path(g, q); g.closePath(); if (o.line !== 0) { g.lineWidth = o.line || 1.8; g.lineJoin = 'round'; g.strokeStyle = OUT; g.stroke(); }
    const gr = g.createLinearGradient(...(o.dir || [-20, -38, 14, 36])); gr.addColorStop(0, rgb(mix(c, W, o.hi == null ? .32 : o.hi))); gr.addColorStop(.42, rgb(c)); gr.addColorStop(1, rgb(mix(c, K, o.lo == null ? .45 : o.lo))); g.fillStyle = gr; g.fill();
  }
  const poly = (g, q, c) => { g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); };
  const inside = (g, q, f) => { g.save(); path(g, q); g.closePath(); g.clip(); f(); g.restore(); };

  /** 풀페이스 헬멧 옆모습 (오른쪽이 앞) */
  function helmet(g, t, A, B) {
    const shell = [-27, 30, -35, 26, -38, 14, -39, 2, -40, -22, -24, -39, -2, -39, 14, -39, 27, -33, 32, -20, 33, -17, 32, -14, 28, -13.6, 18, -12.6, 11, -11, 8, -6, 5, 0, 7, 6, 13, 8.4, 24, 12, 38, 8, 45, 12, 50, 16, 49, 25, 43, 30, 36, 35, 22, 36, 8, 35, -4, 34, -18, 34, -27, 30];
    // 속: 얼굴 자리와 고글
    path(g, [2, -16, 14, -20, 30, -19, 36, -14, 38, -4, 38, 6, 36, 14, 22, 16, 8, 14, 2, 10, -2, 2, -2, -8, 2, -16]); g.closePath(); g.fillStyle = 'rgb(16,17,23)'; g.fill();
    face(g, [10, -12, 20, -15, 30, -15, 35, -12, 38, -6, 38, 2, 35, 7, 26, 10, 16, 8, 11, 4, 7, 0, 7, -8, 10, -12], [44, 47, 58], { line: 1.2, hi: .2 });
    const le = g.createLinearGradient(14, -10, 34, 6); le.addColorStop(0, 'rgb(196,214,236)'); le.addColorStop(.5, 'rgb(84,104,140)'); le.addColorStop(1, 'rgb(38,46,70)'); path(g, [15, -9, 22, -11.6, 30, -11.4, 33.4, -9, 35.4, -4, 35, 1, 32.6, 4.4, 25, 6.6, 18, 5, 14, 2, 12, -2, 12.4, -6.6, 15, -9]); g.closePath(); g.fillStyle = le; g.fill(); poly(g, [18, -9.6, 22, -10.6, 18.6, 4, 15.6, 2.4], 'rgba(255,255,255,.4)');
    face(g, shell, A);
    inside(g, shell, () => {
      if (t === 1) { path(g, [-44, 8, -24, -2, -8, -16, 4, -42, 12, -42, 12, -42, 12, -42, 4, -14, -12, 8, -44, 20]); g.closePath(); g.fillStyle = rgb(B); g.fill(); }
      else if (t === 2) { path(g, [-44, 4, -26, 8, -10, 6, 2, -4, 10, -2, 10, 6, 14, 9, 26, 14, 42, 8, 56, 14, 56, 40, -44, 40, -44, 4, -44, 4, -44, 4, -44, 4]); g.closePath(); g.fillStyle = rgb(B); g.fill(); path(g, [-44, -3, -26, 2, -10, 0, 3, -10, 3, -10, 3, -6.6, 3, -6.6, -10, 3.4, -26, 5.4, -44, .6]); g.closePath(); g.fillStyle = rgb(mix(B, W, .35)); g.fill(); poly(g, [-20, -44, -11, -44, -19, -14, -30, -12], rgb(B)); poly(g, [-7, -44, -3, -44, -10, -18, -15, -17], rgb(B)); }
      else {
        path(g, [-44, 12, -30, 14, -12, 10, 0, -2, 10, 4, 14, 9, 26, 13, 42, 8, 56, 14, 56, 40, -44, 40, -44, 12, -44, 12, -44, 12]); g.closePath(); g.save(); g.fillStyle = 'rgb(38,40,47)'; g.fill(); g.clip(); weave(g, -44, -6, 100, 46); g.restore();   // 아래쪽 카본
        for (const d of [0, 7.5]) { path(g, [-44, 7 - d * 1.5, -28, 9 - d * 1.5, -12, 4 - d * 1.4, 2, -12 - d * 1.2, 8, -24 - d, 12, -34 - d, 14, -44 - d, 17, -44 - d, 14, -30 - d, 10, -18 - d, 3, -6.6 - d * 1.2, -11, 8.4 - d * 1.4, -28, 13 - d * 1.5, -44, 11 - d * 1.5]); g.closePath(); g.fillStyle = d ? rgb(mix(B, W, .3)) : rgb(B); g.fill(); }
      }
      const sh = g.createLinearGradient(0, 4, 0, 38); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = sh; g.fillRect(-50, 0, 110, 44);
      const li = g.createRadialGradient(-12, -28, 1, -12, -28, 24); li.addColorStop(0, 'rgba(255,255,255,.55)'); li.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = li; g.fillRect(-50, -46, 80, 50);
    });
    // 공기 구멍: 턱 앞과 옆, 뒤
    const hole = (x, y, w, h, r) => { g.save(); g.translate(x, y); g.rotate(r || 0); path(g, [-w, -h, 0, -h, 0, -h, w, -h * .5, w, h * .5, w, h, 0, h, 0, h, -w * .7, h, -w, h * .4, -w, -h * .4, -w, -h]); g.closePath(); g.fillStyle = 'rgb(10,11,16)'; g.fill(); g.lineWidth = .7; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke(); g.restore(); };
    hole(39, 19, 5.4, 2.5, -.1); hole(37, 26, 4.6, 1.9, -.24); hole(20, 23, 6.2, t > 1 ? 2.6 : 2, .12); if (t > 1) { hole(18.6, 29.4, 5, 1.6, .06); hole(-31, 2, 2, 6, .1); } if (t > 2) hole(-29, 17, 1.9, 4.6, -.2);
    if (t > 1) for (const [x, y] of t > 2 ? [[-22, -29], [-10, -33], [2, -33.6]] : [[-16, -31.6], [-1, -33.6]]) hole(x, y, 4, 1.5, -.22 + (x + 22) * .012);
    g.lineWidth = 2.2; g.strokeStyle = 'rgb(20,21,27)'; g.beginPath(); g.moveTo(-26, 31); g.bezierCurveTo(-8, 36, 24, 37, 40, 31.4); g.stroke();   // 밑테
    // 챙
    const far = t === 1 ? 57 : t === 2 ? 62 : 66, pk = [4, -33, 14, -40.5, 34, -43, far, -40, far + 2, -38.6, far + 1, -35, far - 2, -34, 46, -31, 36, -26, 28, -18.6, 20, -22, 10, -24, 4, -33];
    face(g, pk, t === 3 ? [40, 42, 50] : B, { dir: [10, -42, 30, -18], lo: .5 }); inside(g, pk, () => { if (t === 3) { weave(g, 0, -46, 74, 30); poly(g, [far - 15, -46, far - 8, -46, far - 14, -28, far - 21, -28], rgb(B)); } else poly(g, [30, -46, 36, -46, 27, -16, 21, -16], rgb(A)); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.moveTo(24, -20); g.quadraticCurveTo(38, -32, far + 2, -36.4); g.lineTo(far, -30); g.lineTo(28, -14); g.fill(); });
    g.fillStyle = OUT; g.beginPath(); g.arc(11, -28.6, 3, 0, T); g.fill(); g.fillStyle = 'rgb(150,156,168)'; g.beginPath(); g.arc(11, -28.6, 2, 0, T); g.fill();
  }
  /** 긴팔 저지 앞모습 */
  function jersey(g, t, A, B) {
    const body = [-15, -36, -21, -33, -26, -30, -28, -24, -25, -8, -23, 10, -24, 36, -12, 40, 12, 40, 24, 36, 23, 10, 25, -8, 28, -24, 26, -30, 21, -33, 15, -36, 9, -30, -9, -30, -15, -36];
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1); const arm = [20, -33.4, 30, -31, 36, -24, 40, -12, 46, 2, 54, 16, 60, 27, 58, 31.6, 53, 34.6, 48.6, 34.6, 41, 24, 31, 10, 24, -6, 22, -16, 20, -24, 20, -33.4];
      face(g, arm, mix(A, K, .1), { dir: s < 0 ? [52, 20, 24, -10] : [20, -20, 54, 20] }); inside(g, arm, () => {
        const band = (x, y, w, c) => { g.save(); g.translate(x, y); g.rotate(1.02); g.fillStyle = rgb(c); g.fillRect(-w / 2, -20, w, 40); g.restore(); };
        if (t === 1) band(39, -2, 7, B); else if (t === 2) { band(35, -10, 5, B); band(40.6, 0, 5, B); band(46.2, 10, 5, B); } else { path(g, [20, -36, 32, -33, 40, -24, 45, -10, 50, 2, 58, 16, 64, 28, 64, 28, 58, 28, 54, 22, 46, 10, 36, -6, 20, -26]); g.closePath(); g.fillStyle = rgb(B); g.fill(); path(g, [22, -24, 34, -6, 44, 10, 53, 24, 53, 24, 51.6, 25.6, 51.6, 25.6, 42, 12, 32, -4, 21, -20]); g.closePath(); g.fillStyle = rgb(mix(B, W, .5)); g.fill(); }
        g.lineWidth = 1.3; g.strokeStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(25, -6); g.quadraticCurveTo(34, -9, 38, -16); g.moveTo(35, 14); g.quadraticCurveTo(41, 10, 46, 4); g.moveTo(33, 10); g.quadraticCurveTo(37, 9, 41, 5); g.stroke(); band(55, 30.6, 5.4, [28, 29, 36]);
      }); g.restore();
    }
    face(g, body, A, { dir: [-22, -30, 20, 36] });
    inside(g, body, () => {
      if (t === 1) { poly(g, [-34, -40, 34, -40, 34, -23, 0, -4, -34, -23], rgb(B)); poly(g, [-34, -19, 0, 0, 34, -19, 34, -15.4, 0, 3.6, -34, -15.4], rgb(mix(B, W, .4))); }
      else if (t === 2) { poly(g, [-34, 16, 34, -22, 34, -6, -34, 32], rgb(B)); poly(g, [-34, 11, 34, -27, 34, -24, -34, 14], rgb(mix(B, W, .45))); poly(g, [-34, 35, 34, -3, 34, -.4, -34, 37.6], rgb(B)); }
      else {
        for (const s of [-1, 1]) { g.save(); g.scale(s, 1); path(g, [30, -36, 22, -20, 14, -4, 14, 12, 14, 26, 18, 36, 20, 44, 34, 44, 34, 44, 34, 44, 34, 20, 34, -10, 30, -36]); g.closePath(); g.fillStyle = rgb(mix(A, K, .5)); g.fill(); g.restore(); }   // 옆 그물
        g.save(); g.globalAlpha = .5; g.fillStyle = 'rgba(0,0,0,.5)'; for (let y = -20; y < 40; y += 3) for (const s of [-1, 1]) for (let x = 15.6; x < 28; x += 3) { g.beginPath(); g.arc(s * (x + (y % 2 ? 1.5 : 0)), y, .7, 0, T); g.fill(); } g.restore();
        for (const [y, c] of [[-20, B], [-9.6, mix(B, W, .45)], [.8, B]]) poly(g, [-15, y, 0, y + 9, 15, y, 15, y + 6.4, 0, y + 15.4, -15, y + 6.4], rgb(c));
        for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.lineWidth = 1.5; g.strokeStyle = rgb(B); path(g, [29, -37, 20.6, -20, 14, -4, 14, 12, 14, 26, 18, 36, 20, 44]); g.stroke(); g.restore(); }
      }
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-20, 24); g.quadraticCurveTo(-10, 27, -4, 34); g.moveTo(21, 18); g.quadraticCurveTo(12, 24, 9, 33); g.moveTo(-23, -10); g.quadraticCurveTo(-16, -8, -12, -2); g.moveTo(23, -12); g.quadraticCurveTo(17, -9, 13, -4); g.stroke(); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-30, 35.4, 60, 1);
    });
    path(g, [-14, -36, -10, -38.6, 10, -38.6, 14, -36, 10, -26, 4, -24, 0, t === 3 ? -25 : -22.6, -4, -24, -10, -26, -14, -36]); g.closePath(); g.fillStyle = OUT; g.fill(); path(g, [-10.6, -36, -8, -37.4, 8, -37.4, 10.6, -36, 7.4, -31.6, 4, -30, 0, -29.6, -4, -30, -7.4, -31.6, -10.6, -36]); g.closePath(); g.fillStyle = 'rgb(44,46,56)'; g.fill();
    g.lineWidth = 2.6; g.strokeStyle = rgb(t === 1 ? mix(A, K, .2) : B); g.beginPath(); g.moveTo(-12.4, -36.4); g.bezierCurveTo(-9, -28, -4, -26, 0, -26); g.bezierCurveTo(4, -26, 9, -28, 12.4, -36.4); g.stroke();
  }
  /** 신발 한 짝 옆모습 (오른쪽이 앞코). 1 낮은 평평한 신발, 2 끈 위에 띠, 3 돌려 조이는 다이얼 */
  function shoe(g, t, A, B, dark) {
    if (dark) { A = mix(A, K, .32); B = mix(B, K, .32); } const up = t === 1 ? -19 : t === 2 ? -23 : -25, D = { dir: [-16, -24, 10, 16], hi: .36 };
    const sole = [-37, 8, -39, 14, -39, 19, -36, 21, -20, 22.4, 20, 22.6, 38, 21, 44, 19.6, 47, 14, 44, 9, 30, 12, -20, 12, -37, 8], upper = [-36, 12, -38, 2, -37, -8, -35, up + 1, -32, up - 3, -20, up - 2, -14, up + 2, -8, up + 8, 4, -9, 14, -5, 26, -2, 40, 0, 45, 6, 45, 13, 30, 16, -20, 16, -36, 12];
    path(g, [-32, up - 1, -28, up - 5, -20, up - 5, -14, up + 1, -18, up + 5, -28, up + 4, -32, up - 1]); g.closePath(); g.fillStyle = 'rgb(20,21,27)'; g.fill();
    face(g, sole, t === 3 ? [46, 48, 56] : B, { hi: .2, lo: .35 }); face(g, upper, A, D);
    inside(g, upper, () => {
      path(g, [26, -4, 32, 2, 33, 8, 31, 18, 52, 18, 52, 18, 52, -6, 52, -6, 40, -8, 26, -4]); g.closePath(); g.fillStyle = rgb(mix(A, K, .26)); g.fill();   // 앞코
      if (t === 1) { path(g, [-40, 6, -24, 8, -12, 4, 0, -3, 8, -7, 12, -6, 15, -3.4, 4, 3, -10, 10, -24, 13, -40, 11]); g.closePath(); g.fillStyle = rgb(B); g.fill(); }
      else if (t === 2) { poly(g, [-42, -12, -24, -12, -16, 16, -42, 16], rgb(mix(A, K, .3))); for (const x of [-6, 2, 10]) poly(g, [x, -8, x + 4.6, -8, x - 2, 16, x - 6.6, 16], rgb(B)); }
      else { g.save(); g.beginPath(); g.moveTo(-44, -10); g.lineTo(-22, -10); g.lineTo(-10, 16); g.lineTo(-44, 16); g.closePath(); g.fillStyle = 'rgb(38,40,47)'; g.fill(); g.clip(); weave(g, -44, -12, 40, 30); g.restore(); path(g, [-22, -12, -14, 2, -6, 8, 28, 6, 28, 6, 28, 9.4, 28, 9.4, -4, 12, -16, 6, -26, -10]); g.closePath(); g.fillStyle = rgb(B); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(14 + i * 4, 0 + j * 3.4 + i * .5, .9, 0, T); g.fill(); } }
      const li = g.createLinearGradient(0, -8, 0, 4); li.addColorStop(0, 'rgba(255,255,255,.2)'); li.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = li; g.fillRect(-40, -30, 90, 34);
    });
    // 끈, 띠, 다이얼
    if (t < 3) { g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = -13 + i * 6.2, y = up + 5.5 + i * (t === 1 ? 2.6 : 3.3); for (const [w, c] of [[3.2, OUT], [1.9, 'rgb(240,241,245)']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x - 1.4, y - 1); g.lineTo(x - 4, y + 6.4); g.stroke(); } } }
    if (t === 2) face(g, [-17, -19, -8, -19, 2, -13, 6, -9, 7, -6, 5, -3, 2, -2, -8, -5, -17, -9, -24, -10, -26, -14, -23, -19, -17, -19], B, { line: 1.3, hi: .3 });
    if (t === 3) { face(g, [-14, -18, -6, -16, 4, -12, 12, -8, 12, -4, 10, 0, 6, 0, -4, -2, -14, -6, -24, -7, -26, -12, -22, -17, -14, -18], [50, 53, 62], { line: 1.3, hi: .22 }); for (const [r, c] of [[6.6, OUT], [5.6, rgb(B)], [3.8, rgb(mix(B, K, .45))], [1.6, 'rgb(230,232,238)']]) { g.fillStyle = c; g.beginPath(); g.arc(-4, -9.6, r, 0, T); g.fill(); } g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 10; i++) { const a = i * T / 10; g.beginPath(); g.moveTo(-4 + Math.cos(a) * 4, -9.6 + Math.sin(a) * 4); g.lineTo(-4 + Math.cos(a) * 5.4, -9.6 + Math.sin(a) * 5.4); g.stroke(); } g.lineWidth = .9; g.strokeStyle = 'rgba(235,238,244,.85)'; g.beginPath(); g.moveTo(2, -8); g.lineTo(18, -1); g.lineTo(10, 1); g.lineTo(25, 2.6); g.stroke(); }
    // 밑창 결
    g.fillStyle = 'rgba(0,0,0,.34)'; if (t === 1) g.fillRect(-37, 15.6, 82, 1.1); else for (let i = 0; i < 15; i++) if (t === 2 || i < 5 || i > 9) g.fillRect(-35 + i * 5.3, 18, 2.6, 4);
    if (t === 3) { g.fillStyle = 'rgb(176,182,194)'; g.fillRect(8, 20.4, 10, 3.4); }   // 클릿
  }
  /** 헬멧·옷·신발: 꾸미기에서 고른 두 색으로 그려요 */
  function worn(g, p, L) {
    const go = (x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
    if (p.s === 'm') { const [A, B] = duo(L, 'hel', 'hc'); go(66, 47, 1, () => helmet(g, p.t, A, B)); }
    else if (p.s === 't') { const [A, B] = duo(L, 'top', 'tc'); go(75, 43.5, 1, () => jersey(g, p.t, A, B)); }
    else { const [A, B] = duo(L, 'sho', 'shc'); go(88, 32, .96, () => shoe(g, p.t, A, B, true)); go(64, 56, 1.18, () => shoe(g, p.t, A, B)); }
  }
  /** 부품 그림을 칸 (x, y, w, h) 안에. L: 꾸민 모습 (입는 것의 색, 오로라 전용 부품의 빛 색) */
  function pic(g, p, x, y, w, h, L) {
    const s = Math.min(w / 150, h / 88); g.save(); g.translate(x + (w - 150 * s) / 2, y + (h - 88 * s) / 2); g.scale(s, s); const c = p.x ? neonOf(p, L) : p.b;
    if (p.s === 'w') { wheel(g, 98, 44, p, c, true); wheel(g, 50, 44, p, c); }
    else if (p.s === 'c') crank(g, p, c); else if (p.s === 'h') bar(g, p, c);
    else if (WORN.includes(p.s) && p.s !== 'g') worn(g, p, L);
    else { if (L) { const [a, b] = duo(L, 'glv', p.b); p = Object.assign({}, p, { a, b }); } g.save(); g.translate(99, 45); g.rotate(.16); g.scale(-1.24, 1.24); glove(g, p, true); g.restore(); g.save(); g.translate(54, 46); g.rotate(-.1); g.scale(1.3, 1.3); glove(g, p); g.restore(); }
    g.restore();
  }
  window.DaeseGear = { BIKE, SLOTS, LIST, PRICE, NEED, BONUS, BASE, WEAR, WORN, room, gifts, get: id => BY[id] || null, tier, slotOf, fits, wear, sum, atk, cost, pic };
})();
