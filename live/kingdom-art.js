/* 모글 왕국 그림: 옆에서 본 영웅(선수 + 망토), 펌프트랙과 갑천 풍경, 보스, 이야기 장면. live/kingdom.js가 써요.
   - 영웅·보스·대왕은 모두 대세에서 새로 만든 그림이에요. 이름난 만화나 영화의 모습을 따라 그리지 않아요.
   - 선수 옷 색은 live/rider.js의 꾸미기와 같아서, 경기 화면의 자기 캐릭터가 그대로 영웅이 돼요.
   - 색은 모두 rgb()로 적어요 (다른 팀 사이트를 만들 때 안 바뀌게). */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rgb = (c, a) => a == null || a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], BLACK = [0, 0, 0], WHITE = [255, 255, 255], OUT = 'rgb(12,12,20)', TAU = Math.PI * 2;
  const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function rr(g, x, y, w, h, r) { g.beginPath(); r = Math.min(r, w / 2, h / 2); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  const poly = (g, p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); };
  const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); };

  // ---------- 영웅 여섯 가지 힘 ----------
  const ROLES = [
    { id: 'bolt', name: '번개', c: [255, 214, 40], say: '보스를 번쩍 때려요' },
    { id: 'rock', name: '바위', c: [255, 138, 50], say: '돌을 대신 막아요' },
    { id: 'echo', name: '메아리', c: [178, 120, 255], say: '박자를 맞춰 줘요' },
    { id: 'drop', name: '샘물', c: [70, 200, 255], say: '지친 친구를 일으켜요' },
    { id: 'wind', name: '바람', c: [80, 226, 160], say: '모두를 밀어 줘요' },
    { id: 'star', name: '별빛', c: [255, 120, 190], say: '보스를 멈칫하게 해요' }
  ];
  function emblem(g, id, x, y, r, c) {
    g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.lineWidth = .24;
    if (id === 'bolt') { poly(g, [.2, -1, -.55, .15, -.08, .15, -.2, 1, .55, -.2, .08, -.2]); g.fill(); }
    else if (id === 'rock') { poly(g, [-.5, -.75, .45, -.8, .9, -.1, .6, .75, -.55, .8, -.9, .05]); g.fill(); g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over'; }
    else if (id === 'echo') { circ(g, -.55, 0, .2); g.fill(); for (const q of [.55, 1, 1.42]) { g.beginPath(); g.arc(-.6, 0, q, -.72, .72); g.stroke(); } }
    else if (id === 'drop') { g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(.25, -.45, .75, -.05, .75, .32); g.arc(0, .32, .75, 0, Math.PI); g.bezierCurveTo(-.75, -.05, -.25, -.45, 0, -1); g.fill(); }
    else if (id === 'wind') { for (const [yy, l] of [[-.5, .55], [0, .9], [.5, .35]]) { g.beginPath(); g.moveTo(-.9, yy); g.lineTo(l - .3, yy); g.arc(l - .3, yy - .24, .24, Math.PI / 2, -Math.PI * .8, true); g.stroke(); } }
    else { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? .44 : 1; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }
    g.restore();
  }

  // ---------- 옆에서 본 영웅 (1 = 1m, 바닥이 y 0, 오른쪽을 봐요) ----------
  /** 두 마디 관절: a와 b 사이에 l1, l2 길이의 무릎·팔꿈치 자리 */
  function joint(ax, ay, bx, by, l1, l2, dir) {
    const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), .05, l1 + l2 - .001), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), a = Math.atan2(dy, dx) + dir * q;
    return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1];
  }
  function limb(g, p, w0, w1, col) {   // 점 세 개를 잇는 둥근 팔다리
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = OUT; g.lineWidth = w0 + .035; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); g.lineWidth = w1 + .035; g.beginPath(); g.moveTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.stroke();
    g.strokeStyle = rgb(col); g.lineWidth = w0; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); g.lineWidth = w1; g.beginPath(); g.moveTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.stroke();
  }
  /** o: look(꾸미기), role(영웅 번호), ph(크랭크), wh(바퀴), t, k(빠르기 0~1), air, sq(몸 접기 0~1), h(키 배율), tired, glow, shadow(그림자 라이더), noCape */
  function hero(g, o) {
    const P = window.DaeseRider.PAL, L = o.look, c = k => o.shadow ? [60, 34, 96] : P[L[k]][1], H = o.h || 1, R = ROLES[o.role % 6], t = o.t || 0, k = o.k || 0, ph = o.air ? 0 : o.ph || 0, ti = o.tired ? 1 : 0, sq = (o.sq || 0);
    const cape = o.shadow ? [110, 50, 190] : R.c, bob = o.air || ti ? 0 : Math.sin(ph * 2) * .012;
    const hipX = -.2 - .05 * sq, hipY = mix(-.93, -.8, sq) - (H - 1) * .8 + bob + ti * .2 + (o.air ? .1 : 0), shX = .16 + .05 * ti, shY = hipY - .37 * (1 + (H - 1) * .6) + sq * .06 + ti * .12, hdX = .33 + ti * .07, hdY = shY - .17 + ti * .12, bx = .29, by = -.95;
    const TL = .43 * (1 + (H - 1) * .75), SL = .43 * (1 + (H - 1) * .75), foot = s => { const a = ph + (s ? Math.PI : 0); return [Math.cos(a) * .165, -.29 + Math.sin(a) * .165]; };
    g.lineCap = g.lineJoin = 'round';
    if (o.glow) { const gr = g.createRadialGradient(0, -.8, .1, 0, -.8, 1.25); gr.addColorStop(0, rgb(cape, .55 * o.glow)); gr.addColorStop(1, rgb(cape, 0)); g.fillStyle = gr; g.fillRect(-1.3, -2.1, 2.6, 2.5); }
    // 바퀴
    const tyre = o.shadow ? [40, 24, 70] : [28, 28, 34];
    for (const wx of [-.46, .5]) {
      circ(g, wx, -.25, .25); g.fillStyle = OUT; g.fill(); circ(g, wx, -.25, .235); g.fillStyle = rgb(tyre); g.fill(); circ(g, wx, -.25, .185); g.fillStyle = o.shadow ? 'rgb(90,50,150)' : 'rgb(198,206,220)'; g.fill(); circ(g, wx, -.25, .165); g.fillStyle = o.shadow ? 'rgb(36,20,64)' : 'rgb(54,58,72)'; g.fill();
      g.strokeStyle = o.shadow ? 'rgb(130,80,200)' : 'rgb(170,178,194)'; g.lineWidth = .012; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (o.wh || 0) + i * Math.PI / 3; g.moveTo(wx, -.25); g.lineTo(wx + Math.cos(a) * .17, -.25 + Math.sin(a) * .17); } g.stroke(); circ(g, wx, -.25, .035); g.fillStyle = 'rgb(200,204,214)'; g.fill();
    }
    // 먼 쪽 다리와 팔
    const pan = c('pan'), slv = c('sl'), leg = (s, d) => { const f = foot(s), kn = joint(hipX, hipY, f[0], f[1] - .06, TL, SL, -1), cc = mixC(pan, BLACK, d); limb(g, [hipX, hipY, kn[0], kn[1], f[0] - .03, f[1] - .07], .145, .105, cc); rr(g, f[0] - .1, f[1] - .075, .22, .085, .035); g.fillStyle = rgb(mixC(c('sho'), BLACK, d)); g.fill(); g.lineWidth = .018; g.strokeStyle = OUT; g.stroke(); rr(g, f[0] - .07, f[1] + .01, .15, .025, .01); g.fillStyle = 'rgb(20,20,26)'; g.fill(); };
    const arm = d => { const e = joint(shX, shY + .03, bx, by, .25 * H, .25 * H, 1); limb(g, [shX, shY + .03, e[0], e[1], bx, by], .1, .08, mixC(slv, BLACK, d)); circ(g, bx, by, .052); g.fillStyle = rgb(mixC(L.glv === 10 ? [40, 40, 50] : c('glv'), BLACK, d)); g.fill(); g.lineWidth = .016; g.strokeStyle = OUT; g.stroke(); };
    leg(1, .42);
    // 자전거 틀
    const BK = o.bike && o.bike.id ? o.bike.a : c('bik'), tube = (p, w, cc) => { for (const [q, s] of [[w + .03, OUT], [w, rgb(cc)]]) { g.strokeStyle = s; g.lineWidth = q; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); } };
    tube([.5, -.25, .36, -.62], .035, [210, 214, 224]); tube([-.46, -.25, 0, -.29], .03, BK); tube([-.46, -.25, -.15, -.53], .03, BK); tube([0, -.29, -.16, -.56], .045, BK); tube([0, -.29, .37, -.55, -.15, -.53], .05, BK); tube([.35, -.62, .31, -.72, .34, -.9, .28, -.95], .03, [120, 126, 140]);
    rr(g, -.27, -.62, .22, .05, .025); g.fillStyle = 'rgb(34,34,42)'; g.fill();
    { const a = ph; tube([-Math.cos(a) * .165, -.29 - Math.sin(a) * .165, Math.cos(a) * .165, -.29 + Math.sin(a) * .165], .03, [170, 176, 190]); circ(g, 0, -.29, .075); g.fillStyle = 'rgb(70,74,88)'; g.fill(); g.lineWidth = .016; g.strokeStyle = OUT; g.stroke(); }
    arm(.35);
    // 망토: 빠를수록 뒤로 펄럭여요
    if (!o.noCape) {
      const ax = shX - .1, ay = shY - .05, N = 7, len = .98 * H, top = [], bot = []; let x = ax, y = ay;
      for (let i = 0; i <= N; i++) { const u = i / N, wv = Math.sin(t * (5 + 5 * k) - u * 4.2) * u * (.1 + .08 * k), dir = mix(1.62, 2.95, clamp(.28 + k * .75, 0, 1)) + wv * 1.3, wd = mix(.1, .34, Math.sqrt(u)); top.push(x + Math.sin(dir) * 0 - Math.cos(dir - Math.PI / 2) * wd * .35, y - Math.abs(Math.sin(dir - Math.PI / 2)) * wd * .35 - wd * .22); bot.push(x + wd * .12, y + wd * .78); x += Math.cos(dir) * len / N; y += Math.sin(dir) * len / N * .9; }
      const p = top.slice(); for (let i = N; i >= 0; i--) p.push(bot[i * 2], bot[i * 2 + 1]);
      g.beginPath(); g.moveTo(top[0], top[1]); for (let i = 1; i <= N; i++) g.lineTo(top[i * 2], top[i * 2 + 1]); const ex = (top[N * 2] + bot[N * 2]) / 2 - .05, ey = (top[N * 2 + 1] + bot[N * 2 + 1]) / 2; g.quadraticCurveTo(ex, ey, bot[N * 2], bot[N * 2 + 1]); for (let i = N - 1; i >= 0; i--) g.lineTo(bot[i * 2], bot[i * 2 + 1]); g.closePath();
      g.lineWidth = .05; g.strokeStyle = OUT; g.stroke(); const gr = g.createLinearGradient(ax, ay, x, y + .3); gr.addColorStop(0, rgb(mixC(cape, BLACK, .3))); gr.addColorStop(.45, rgb(cape)); gr.addColorStop(1, rgb(mixC(cape, WHITE, .22))); g.fillStyle = gr; g.fill();
      g.save(); g.clip(); g.strokeStyle = rgb(mixC(cape, BLACK, .34), .6); g.lineWidth = .025; for (const q of [.33, .68]) { g.beginPath(); for (let i = 0; i <= N; i++) g[i ? 'lineTo' : 'moveTo'](mix(top[i * 2], bot[i * 2], q), mix(top[i * 2 + 1], bot[i * 2 + 1], q)); g.stroke(); } g.restore();
      if (!o.shadow) { const i = 4; emblem(g, R.id, (top[i * 2] + bot[i * 2]) / 2, (top[i * 2 + 1] + bot[i * 2 + 1]) / 2, .1, 'rgba(255,255,255,.95)'); }
    }
    leg(0, 0);
    // 몸통
    { const tp = c('top'), a = Math.atan2(shY - hipY, shX - hipX); g.save(); g.translate(hipX, hipY); g.rotate(a); const l = Math.hypot(shX - hipX, shY - hipY); rr(g, -.1, -.125, l + .19, .25, .11); g.fillStyle = rgb(tp); g.fill(); g.save(); g.clip(); g.fillStyle = rgb(mixC(tp, BLACK, .22)); g.fillRect(-.2, .05, l + .5, .2); if (!o.shadow && L.tp) { g.fillStyle = rgb(c('tc')); g.fillRect(l * .45, -.2, .075, .4); } g.restore(); g.lineWidth = .024; g.strokeStyle = OUT; g.stroke(); g.restore(); }
    arm(0);
    // 망토 고리와 헬멧
    circ(g, shX - .02, shY - .07, .045); g.fillStyle = o.shadow ? 'rgb(200,150,255)' : 'rgb(255,255,255)'; g.fill(); g.lineWidth = .016; g.strokeStyle = OUT; g.stroke();
    g.save(); g.translate(hdX, hdY); g.rotate(.12 + ti * .45); const hc = c('hel'), h2 = o.shadow ? [150, 90, 230] : c('hc');
    g.beginPath(); g.moveTo(-.17, .03); g.bezierCurveTo(-.2, -.17, -.08, -.215, .02, -.21); g.bezierCurveTo(.13, -.205, .175, -.12, .175, -.06); g.lineTo(.235, .07); g.quadraticCurveTo(.235, .135, .17, .14); g.lineTo(.02, .145); g.quadraticCurveTo(-.15, .14, -.17, .03); g.closePath();
    g.lineWidth = .045; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(hc); g.fill(); g.save(); g.clip(); g.fillStyle = rgb(h2); g.beginPath(); g.moveTo(-.2, -.06); g.quadraticCurveTo(-.02, -.02, .03, -.25); g.lineTo(-.04, -.25); g.quadraticCurveTo(-.08, -.1, -.2, -.12); g.closePath(); g.fill(); g.restore();
    poly(g, [.06, -.075, .18, -.07, .225, .035, .1, .045]); g.fillStyle = 'rgb(20,22,34)'; g.fill(); if (!ti) { g.fillStyle = o.shadow ? 'rgb(255,90,140)' : 'rgba(150,220,255,.9)'; poly(g, [.105, -.05, .175, -.045, .19, 0, .12, .005]); g.fill(); }
    poly(g, [.0, -.2, .12, -.2, .3, -.19, .3, -.155, .13, -.115]); g.fillStyle = rgb(h2); g.fill(); g.lineWidth = .02; g.strokeStyle = OUT; g.stroke(); g.restore();
    if (ti) { for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3; emblem(g, 'star', hdX + Math.cos(a) * .24, hdY - .3 + Math.sin(a) * .06, .055, 'rgb(255,230,120)'); } }
  }

  // ---------- 펌프트랙 땅 ----------
  const bump = (s, c, w, h) => { const u = (s - c) / w; return u > -1 && u < 1 ? h * (.5 + .5 * Math.cos(u * Math.PI)) : 0; };
  const table = (s, c, flat, ramp, h) => { const d = Math.abs(s - c) - flat / 2; return d <= 0 ? h : d < ramp ? h * (.5 + .5 * Math.cos(d / ramp * Math.PI)) : 0; };
  /** 코스마다 모글 높이. 48m마다 되풀이돼요. jumps가 있으면 그 자리에는 점프대만 있어요 */
  function ground(s, amp, jumps) {
    if (jumps) for (const j of jumps) if (Math.abs(s - j.c) < 16) return table(s, j.c, 3.4, 2.8, 1.25);
    const q = ((s % 48) + 48) % 48; return amp * (bump(q, 5, 2.6, .62) + bump(q, 10.2, 2.6, .7) + bump(q, 15.4, 2.6, .62) + table(q, 24, 2.4, 2.6, .95) + bump(q, 32.5, 2.2, .78) + bump(q, 37, 2.2, .78) + bump(q, 43.4, 3, .9));
  }

  // ---------- 갑천누리길 풍경: 산, 아파트, 강, 갈대, 머리 위 고속도로 다리 ----------
  const SKY = {
    day: { a: [84, 178, 255], b: [214, 240, 255], m: [[126, 178, 214], [84, 154, 132], [58, 132, 92]], water: [92, 176, 226], con: [186, 192, 204], sun: [255, 246, 200], light: 1 },
    dusk: { a: [78, 66, 158], b: [255, 168, 116], m: [[150, 110, 158], [110, 84, 124], [72, 72, 92]], water: [214, 132, 138], con: [166, 142, 152], sun: [255, 214, 140], light: .86 },
    rain: { a: [66, 78, 104], b: [148, 164, 184], m: [[108, 124, 148], [82, 104, 118], [60, 88, 88]], water: [104, 128, 152], con: [132, 140, 154], light: .8 },
    wind: { a: [110, 176, 206], b: [226, 234, 214], m: [[142, 172, 176], [118, 152, 112], [98, 134, 74]], water: [122, 170, 184], con: [178, 184, 190], light: .96 },
    night: { a: [8, 10, 34], b: [40, 44, 96], m: [[30, 36, 74], [20, 28, 56], [14, 24, 42]], water: [26, 40, 92], con: [70, 76, 104], light: .5, stars: 1 },
    boss: { a: [28, 10, 52], b: [146, 52, 116], m: [[86, 40, 102], [56, 28, 78], [36, 22, 56]], water: [96, 44, 110], con: [98, 82, 118], light: .68, stars: .5 },
    dawn: { a: [88, 148, 236], b: [255, 222, 176], m: [[168, 168, 208], [112, 150, 148], [76, 136, 104]], water: [176, 190, 222], con: [196, 190, 200], sun: [255, 250, 216], light: 1 }
  };
  /** V: { W, H, S 1m 크기, G 땅 자리, cam 왼쪽 끝 거리, t, sky, amp, jumps, lamps } */
  function scenery(g, V) {
    const { W, H, S, G, cam, t } = V, K = SKY[V.sky] || SKY.day, hz = G - S * 1.5;
    const sk = g.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, rgb(K.a)); sk.addColorStop(1, rgb(K.b)); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    if (K.stars) { g.fillStyle = 'rgb(255,255,255)'; for (let i = 0; i < 60; i++) { g.globalAlpha = K.stars * (.25 + .6 * Math.abs(Math.sin(t * .8 + i * 2.1))) * rnd(i + 9); g.fillRect(rnd(i) * W, rnd(i + 99) * hz * .8, 1 + rnd(i + 5) * 2, 1 + rnd(i + 5) * 2); } g.globalAlpha = 1; }
    const sunX = W * .72, sunY = hz * (V.sky === 'dusk' || V.sky === 'dawn' ? .78 : .42);
    if (K.sun) { const gr = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * .42); gr.addColorStop(0, rgb(K.sun, .95)); gr.addColorStop(.12, rgb(K.sun, .8)); gr.addColorStop(.16, rgb(K.sun, .28)); gr.addColorStop(1, rgb(K.sun, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, hz); }
    if (V.sky === 'night') { circ(g, W * .78, hz * .3, H * .045); g.fillStyle = 'rgb(255,246,214)'; g.fill(); circ(g, W * .78 - H * .018, hz * .29, H * .04); g.fillStyle = rgb(mixC(K.a, K.b, .3)); g.fill(); }
    // 구름
    if (!K.stars) for (let i = 0; i < 5; i++) { const w = H * (.14 + .1 * rnd(i + 3)), x = ((rnd(i) * W * 1.6 - cam * S * .03 - t * (V.sky === 'wind' ? 60 : 6) * (.6 + rnd(i))) % (W * 1.5) + W * 1.5) % (W * 1.5) - W * .25, y = hz * (.14 + .34 * rnd(i + 7)); g.fillStyle = V.sky === 'rain' ? 'rgba(70,80,100,.75)' : 'rgba(255,255,255,.72)'; for (const [dx, dy, q] of [[-.5, .05, .3], [-.15, -.1, .42], [.25, -.03, .36], [.58, .08, .24]]) { circ(g, x + dx * w, y + dy * w, q * w); g.fill(); } }
    // 산과 아파트
    const ridge = (par, base, hh, c, seed, step) => { g.fillStyle = rgb(c); g.beginPath(); g.moveTo(0, hz + S); const o = cam * S * par, i0 = Math.floor(o / step); for (let i = i0 - 1; i <= i0 + Math.ceil(W / step) + 2; i++) { const x = i * step - o, y = base - hh * (.35 + .65 * rnd(i * 3 + seed)); if (i === i0 - 1) g.lineTo(x, y); const nx = x + step, ny = base - hh * (.35 + .65 * rnd((i + 1) * 3 + seed)); g.bezierCurveTo(x + step * .5, y, nx - step * .5, ny, nx, ny); } g.lineTo(W, hz + S); g.closePath(); g.fill(); };
    ridge(.03, hz - S * .2, H * .26, K.m[0], 1, H * .5);
    { const o = cam * S * .06, st = S * 1.15, i0 = Math.floor(o / st); for (let i = i0 - 1; i < i0 + W / st + 2; i++) { if (rnd(i * 7 + 2) < .45) continue; const x = i * st - o, h = S * (1.1 + 1.5 * rnd(i + 40)), w = st * .72; g.fillStyle = rgb(mixC(K.m[0], K.b, .35)); g.fillRect(x, hz - h, w, h + S * .3); g.fillStyle = K.stars ? 'rgba(255,224,140,.6)' : rgb(mixC(K.m[0], WHITE, .5), .6); const r = S * .09; for (let a = 0; a < 3; a++) for (let b = 0; b < h / (r * 2.6) - 1; b++) if (!K.stars || rnd(i * 31 + a * 7 + b) > .45) g.fillRect(x + w * (.16 + a * .27), hz - h + r * (1 + b * 2.6), w * .14, r); } }
    ridge(.1, hz + S * .1, H * .12, K.m[1], 50, H * .24);
    // 강
    const wy = hz, wh = S * 1.05, wg = g.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, rgb(mixC(K.water, K.b, .45))); wg.addColorStop(1, rgb(K.water)); g.fillStyle = wg; g.fillRect(0, wy, W, wh);
    g.strokeStyle = rgb(mixC(K.water, WHITE, .55), .75); g.lineWidth = Math.max(1, S * .022); g.beginPath(); for (let i = 0; i < 26; i++) { const x = ((rnd(i) * W * 1.3 - cam * S * .16 + Math.sin(t + i) * S * .1) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, y = wy + wh * (.12 + .8 * rnd(i + 60)); g.moveTo(x, y); g.lineTo(x + S * (.2 + .5 * rnd(i + 8)), y); } g.stroke();
    ridge(.24, hz + S * 1.15, S * .28, K.m[2], 90, S * 1.6);
    // 갈대
    { const o = cam * S * .3, st = S * .34, i0 = Math.floor(o / st), sway = (V.sky === 'wind' ? .55 + .2 * Math.sin(t * 6) : .1 * Math.sin(t * 1.6)); g.lineWidth = Math.max(1, S * .025); for (let i = i0 - 2; i < i0 + W / st + 2; i++) { if (rnd(i + 200) < .34) continue; const x = i * st - o + rnd(i) * st, h = S * (.45 + .5 * rnd(i + 11)), y = hz + S * 1.35, tx = x + h * (sway + .1 * (rnd(i + 5) - .5)) * 1; g.strokeStyle = rgb(mixC(mixC([196, 178, 104], K.m[2], .35), BLACK, 1 - Math.max(.55, K.light))); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, tx, y - h); g.stroke(); g.save(); g.translate(tx, y - h); g.rotate(sway * 1.2); g.fillStyle = rgb(mixC([232, 216, 170], BLACK, 1 - Math.max(.6, K.light))); g.beginPath(); g.ellipse(0, -S * .07, S * .035, S * .12, 0, 0, TAU); g.fill(); g.restore(); } }
    // 머리 위 고속도로 다리
    if (V.bridge !== 0) {
      const par = .55, o = cam * S * par, dy = Math.max(H * .035, hz - S * 6.1), dh = S * .62, con = K.con, sp = S * 15;
      for (let i = Math.floor(o / sp) - 1; i < (o + W) / sp + 1; i++) { const x = i * sp - o + S * 4.5, w = S * 1.1; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, rgb(mixC(con, WHITE, .12))); gr.addColorStop(.35, rgb(con)); gr.addColorStop(1, rgb(mixC(con, BLACK, .38))); g.fillStyle = gr; g.fillRect(x, dy + dh, w, G + S - dy); poly(g, [x - S * .7, dy + dh, x + w + S * .7, dy + dh, x + w + S * .12, dy + dh + S * .6, x - S * .12, dy + dh + S * .6]); g.fill(); g.fillStyle = rgb(mixC(con, BLACK, .22), .5); for (let q = 1; q < 5; q++) g.fillRect(x, dy + dh + S * (.4 + q * 1.15), w, Math.max(1, S * .02)); }
      // 차
      for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, v = 90 + 50 * rnd(i), L = W + S * 6, x = d > 0 ? ((t * v * S / 50 + rnd(i + 4) * L - o * .2) % L + L) % L - S * 3 : W + S * 3 - (((t * v * S / 50 + rnd(i + 4) * L + o * .2) % L + L) % L), ww = S * (i === 2 ? 1.5 : .85), hh = S * (i === 2 ? .42 : .25); g.fillStyle = rgb(mixC([[232, 74, 74], [240, 240, 244], [70, 130, 220], [250, 200, 60]][i], BLACK, 1 - Math.max(.5, K.light))); rr(g, x, dy - hh - S * .03, ww, hh, S * .07); g.fill(); if (K.stars) { g.fillStyle = 'rgba(255,244,190,.9)'; circ(g, d > 0 ? x + ww : x, dy - S * .12, S * .06); g.fill(); } }
      const gr = g.createLinearGradient(0, dy, 0, dy + dh); gr.addColorStop(0, rgb(mixC(con, WHITE, .2))); gr.addColorStop(.3, rgb(con)); gr.addColorStop(1, rgb(mixC(con, BLACK, .42))); g.fillStyle = gr; g.fillRect(0, dy, W, dh); g.fillStyle = rgb(mixC(con, WHITE, .36)); g.fillRect(0, dy - S * .05, W, S * .09);
      g.fillStyle = rgb(mixC(con, WHITE, .1)); const ps = S * .8; for (let x = -((o) % ps); x < W; x += ps) g.fillRect(x, dy - S * .2, S * .05, S * .18); g.fillRect(0, dy - S * .22, W, S * .035);
      const sh = g.createLinearGradient(0, dy + dh, 0, dy + dh + S * 2); sh.addColorStop(0, 'rgba(10,12,30,.3)'); sh.addColorStop(1, 'rgba(10,12,30,0)'); g.fillStyle = sh; g.fillRect(0, dy + dh, W, S * 2);
    }
    // 잔디 둔치
    g.fillStyle = rgb(mixC([92, 164, 74], BLACK, 1 - Math.max(.42, K.light))); g.fillRect(0, hz + S * 1.3, W, H);
  }
  /** 아스팔트 펌프트랙. 뒤 끝과 앞 끝 사이가 달리는 길이에요 */
  const BAND = 1.05;
  function track(g, V) {
    const { W, H, S, G, cam } = V, K = SKY[V.sky] || SKY.day, N = Math.ceil(W / Math.max(4, S * .16)) + 1, dx = W / (N - 1), yb = [], L = Math.max(.5, K.light), asph = mixC([92, 96, 110], BLACK, 1 - L), wet = V.sky === 'rain';
    for (let i = 0; i < N; i++) yb.push(G - ground(cam + i * dx / S, V.amp, V.jumps) * S);
    const sh = V.skew || 0, path = (o, rev) => { for (let i = 0; i < N; i++) { const j = rev ? N - 1 - i : i; g.lineTo(j * dx + 0 * sh, yb[j] + o); } };
    // 앞 벽
    g.beginPath(); g.moveTo(0, H); path(BAND * S); g.lineTo(W, H); g.closePath(); const wg = g.createLinearGradient(0, G, 0, H); wg.addColorStop(0, rgb(mixC([128, 102, 78], BLACK, 1 - L))); wg.addColorStop(1, rgb(mixC([66, 50, 42], BLACK, 1 - L))); g.fillStyle = wg; g.fill();
    g.save(); g.clip(); g.fillStyle = rgb(mixC([168, 138, 108], BLACK, 1 - L), .5); for (let i = 0; i < 46; i++) { const st = S * 24, x = ((rnd(i) * st - cam * S) % st + st) % st; for (let q = x; q < W; q += st) { circ(g, q, G + S * (BAND + .05 + 1.5 * rnd(i + 20)), S * (.03 + .07 * rnd(i + 2))); g.fill(); } } g.restore();
    // 길
    g.beginPath(); path(0); path(BAND * S, 1); g.closePath(); g.fillStyle = rgb(asph); g.fill();
    for (let i = 0; i < N - 1; i++) { const sl = clamp((yb[i] - yb[i + 1]) / dx, -1, 1); if (Math.abs(sl) < .03) continue; g.fillStyle = sl > 0 ? `rgba(255,255,255,${sl * .22})` : `rgba(0,0,0,${-sl * .34})`; g.beginPath(); g.moveTo(i * dx, yb[i]); g.lineTo((i + 1) * dx + .6, yb[i + 1]); g.lineTo((i + 1) * dx + .6, yb[i + 1] + BAND * S); g.lineTo(i * dx, yb[i] + BAND * S); g.fill(); }
    g.save(); g.beginPath(); path(0); path(BAND * S, 1); g.closePath(); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 40; i++) { const st = S * 12, x0 = ((rnd(i + 70) * st - cam * S) % st + st) % st; for (let x = x0; x < W; x += st) { const j = clamp(Math.round(x / dx), 0, N - 1); g.fillRect(x, yb[j] + BAND * S * rnd(i + 30), Math.max(1, S * .03), Math.max(1, S * .02)); } }
    if (wet) { g.fillStyle = 'rgba(190,214,240,.2)'; for (let i = 0; i < 7; i++) { const st = S * 21, x = ((rnd(i + 130) * st - cam * S) % st + st) % st, j = clamp(Math.round(x / dx), 0, N - 1); g.beginPath(); g.ellipse(x, yb[j] + BAND * S * (.3 + .5 * rnd(i)), S * .7, S * .09, 0, 0, TAU); g.fill(); } } g.restore();
    for (const [o, w, c] of [[0, .05, mixC([236, 238, 246], BLACK, (1 - L) * .7)], [BAND * S, .085, mixC([250, 250, 255], BLACK, (1 - L) * .6)]]) { g.strokeStyle = rgb(c); g.lineWidth = Math.max(1.2, S * w); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < N; i++) g[i ? 'lineTo' : 'moveTo'](i * dx, yb[i] + o); g.stroke(); }
    // 점프대 끝선
    if (V.jumps) for (const j of V.jumps) { const x = (j.c - 1.7 - cam) * S; if (x < -S || x > W + S) continue; const y = G - 1.25 * S; g.strokeStyle = j.ok === false ? 'rgb(150,150,160)' : 'rgb(255,61,154)'; g.lineWidth = S * .09; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + BAND * S); g.stroke(); }
    // 풀
    g.strokeStyle = rgb(mixC([104, 190, 80], BLACK, 1 - L)); g.lineWidth = Math.max(1, S * .035); g.beginPath(); const st = S * .5; for (let i = Math.floor(cam * S / st) - 1; i < (cam * S + W) / st + 1; i++) { if (rnd(i + 700) < .5) continue; const x = i * st - cam * S, j = clamp(Math.round(x / dx), 0, N - 1), y = yb[j] + (BAND + .1) * S; for (const q of [-.5, 0, .5]) { g.moveTo(x + q * S * .1, y); g.lineTo(x + q * S * .22, y - S * (.13 + .1 * rnd(i))); } } g.stroke();
  }
  /** 비, 바람, 불빛처럼 맨 앞에 겹치는 것 */
  function weather(g, V, gust) {
    const { W, H, S, t } = V; g.lineCap = 'round';
    if (V.sky === 'rain') { g.strokeStyle = 'rgba(206,226,255,.5)'; g.lineWidth = Math.max(1, S * .02); g.beginPath(); for (let i = 0; i < 90; i++) { const u = (t * (1.5 + rnd(i)) + rnd(i + 50)) % 1, x = rnd(i + 9) * W * 1.2 - u * S * .7, y = u * H * 1.1 - H * .05; g.moveTo(x, y); g.lineTo(x - S * .09, y + S * .38); } g.stroke(); }
    if (V.sky === 'wind' && gust > .02) { g.strokeStyle = `rgba(255,255,255,${.75 * gust})`; for (let i = 0; i < 20; i++) { const u = (t * (.9 + rnd(i)) + rnd(i + 50)) % 1, x = W * (1.15 - u * 1.4), y = H * (.12 + .7 * rnd(i + 9)), l = S * (1 + 2 * rnd(i)); g.lineWidth = Math.max(1, S * (.02 + .03 * rnd(i + 3))); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .5, y - S * .15, x + l, y); g.stroke(); } g.fillStyle = `rgba(150,180,70,${gust})`; for (let i = 0; i < 9; i++) { const u = (t * (.7 + .5 * rnd(i)) + rnd(i + 80)) % 1; g.save(); g.translate(W * (1.1 - u * 1.3), H * (.2 + .55 * rnd(i + 19)) + Math.sin(t * 5 + i) * S * .3); g.rotate(t * 6 + i); g.beginPath(); g.ellipse(0, 0, S * .1, S * .045, 0, 0, TAU); g.fill(); g.restore(); } }
  }

  // ---------- 보스 1: 다리 밑 돌거인 덜컹이 (1 = 1m, 발이 y 0, 왼쪽을 봐요) ----------
  /** o: t, hp 0~1, hit 0~1 맞은 순간, shield 0~1, stun, throwing 0~1, good(깨어남 0~1), roar */
  function stoneGiant(g, o) {
    const t = o.t, gd = o.good || 0, hit = o.hit || 0, st = o.stun ? 1 : 0, br = Math.sin(t * (st ? 1.2 : 2)) * .05, eye = mixC([255, 60, 170], [110, 230, 255], gd), crack = mixC([190, 70, 255], [120, 240, 200], gd), con = mixC(mixC([122, 122, 142], [172, 178, 188], gd), WHITE, hit * .6), dk = mixC(con, BLACK, .34), lt = mixC(con, WHITE, .24), asp = mixC([62, 62, 80], WHITE, hit * .6);
    g.lineJoin = g.lineCap = 'round'; const block = (x, y, w, h, r, a, c) => { g.save(); g.translate(x, y); g.rotate(a || 0); rr(g, -w / 2, -h / 2, w, h, r); g.lineWidth = .13; g.strokeStyle = OUT; g.stroke(); const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, rgb(mixC(c || con, WHITE, .24))); gr.addColorStop(.5, rgb(c || con)); gr.addColorStop(1, rgb(mixC(c || con, BLACK, .36))); g.fillStyle = gr; g.fill(); g.restore(); };
    const zig = (p, w) => { const a = .55 + .45 * Math.sin(t * 5); g.strokeStyle = rgb(crack, .35 + .2 * a); g.lineWidth = w * 2.4; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); g.strokeStyle = rgb(mixC(crack, WHITE, .4 * a)); g.lineWidth = w; g.stroke(); };
    g.save(); g.translate(0, st * .25); const th = o.throwing || 0;
    // 다리와 뒤쪽 팔
    block(-.75, -.55, .95, 1.1, .2, .04, dk); block(.85, -.55, .95, 1.1, .2, -.04, dk); block(-.95, -.14, 1.25, .34, .12, 0, asp); block(.72, -.14, 1.25, .34, .12, 0, asp);
    const R = st ? .5 : Math.sin(t * 2 + 1) * .1; g.save(); g.translate(1.55, -3.45 + br); g.rotate(-.35 + R); block(.2, .75, .75, 1.25, .25, 0, dk); block(.25, 1.85, 1.0, .95, .28, .1, con); g.restore();
    // 몸: 다리 기둥처럼 위가 넓은 콘크리트
    g.save(); g.translate(0, br); poly(g, [-1.15, -1, 1.2, -1, 1.55, -2.5, 1.95, -3.9, -1.9, -3.9, -1.5, -2.5]); g.lineWidth = .15; g.strokeStyle = OUT; g.stroke(); const gr = g.createLinearGradient(-1.9, 0, 1.9, 0); gr.addColorStop(0, rgb(lt)); gr.addColorStop(.45, rgb(con)); gr.addColorStop(1, rgb(dk)); g.fillStyle = gr; g.fill();
    g.strokeStyle = rgb(dk, .8); g.lineWidth = .05; for (const y of [-1.7, -2.45, -3.2]) { g.beginPath(); g.moveTo(-1.42 + (y + 3.2) * .13, y); g.lineTo(1.45 - (y + 3.2) * .1, y); g.stroke(); }
    // 어깨 위의 펌프트랙 모글: 이 거인이 삼킨 길
    g.beginPath(); g.moveTo(-2.25, -3.72); for (let i = 0; i <= 40; i++) { const u = i / 40, x = mix(-2.25, 2.3, u); g.lineTo(x, -4.02 - .3 * (.5 - .5 * Math.cos(u * TAU * 3))); } g.lineTo(2.3, -3.72); g.closePath(); g.lineWidth = .14; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(asp); g.fill(); g.strokeStyle = 'rgb(240,240,250)'; g.lineWidth = .05; g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; g[i ? 'lineTo' : 'moveTo'](mix(-2.2, 2.25, u), -4.0 - .3 * (.5 - .5 * Math.cos(u * TAU * 3))); } g.stroke();
    // 금: 힘이 빠질수록 늘어요
    const dm = 1 - (o.hp == null ? 1 : o.hp); if (gd < .95) { zig([.2, -1.1, .05, -1.6, .4, -2], .06); if (dm > .2) zig([-1.2, -2.6, -.75, -2.3, -.85, -1.8], .06); if (dm > .4) zig([1.5, -3.5, 1.05, -3.1, 1.2, -2.6, .85, -2.3], .07); if (dm > .6) zig([-.2, -3.75, -.5, -3.5, -.35, -3.2], .07); if (dm > .8) zig([-1.6, -3.6, -1.2, -3.2, -1.35, -2.85], .08); }
    // 가슴의 자물쇠 (깨어나면 사라져요)
    if (gd < .5) { g.save(); g.translate(.05, -1.95); g.scale(1 - gd * 2, 1 - gd * 2); lock(g, .42, [140, 60, 210]); g.restore(); } else { g.globalAlpha = gd; emblem(g, 'star', .05, -1.9, .34, 'rgb(255,236,140)'); g.globalAlpha = 1; }
    // 얼굴
    const bl = !st && !o.sleep && (t % 3.7) < .13, ey = -3.02; for (const [x, w] of [[-.95, .62], [.1, .55]]) { rr(g, x - w / 2, ey - .28, w, .56, .16); g.fillStyle = 'rgb(20,12,34)'; g.fill(); if (bl) continue; if (o.sleep) { g.strokeStyle = rgb(mixC(eye, BLACK, .2)); g.lineWidth = .09; g.beginPath(); g.arc(x, ey - .06, .17, .25, Math.PI - .25); g.stroke(); continue; } if (st) { g.strokeStyle = rgb(eye); g.lineWidth = .09; g.beginPath(); g.moveTo(x - .14, ey - .12); g.lineTo(x + .14, ey + .12); g.moveTo(x + .14, ey - .12); g.lineTo(x - .14, ey + .12); g.stroke(); continue; } const gl = g.createRadialGradient(x - .05, ey, 0, x - .05, ey, .5); gl.addColorStop(0, rgb(eye, .75)); gl.addColorStop(1, rgb(eye, 0)); g.fillStyle = gl; g.fillRect(x - .6, ey - .55, 1.2, 1.1); circ(g, x - .06, ey + .02, .16); g.fillStyle = rgb(mixC(eye, WHITE, .35)); g.fill(); circ(g, x - .1, ey - .03, .06); g.fillStyle = 'rgb(255,255,255)'; g.fill(); }
    if (!st && !o.sleep) { g.strokeStyle = OUT; g.lineWidth = .17; g.beginPath(); const q = mix(1, -1, gd); g.moveTo(-1.32, ey - .42 - .14 * q); g.lineTo(-.68, ey - .42 + .1 * q); g.moveTo(-.16, ey - .42 + .1 * q); g.lineTo(.42, ey - .42 - .14 * q); g.stroke(); }
    const op = Math.max(o.roar || 0, th * .7); if (gd > .5) { g.strokeStyle = OUT; g.lineWidth = .1; g.beginPath(); g.arc(-.43, ey + .42, .34, .25, Math.PI - .25); g.stroke(); } else { rr(g, -.98, ey + .42, 1.1, .16 + op * .5, .1); g.fillStyle = 'rgb(20,10,30)'; g.fill(); g.lineWidth = .07; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(lt); for (let i = 0; i < 4; i++) { g.fillRect(-.9 + i * .26, ey + .42, .16, .12); } }
    // 이끼
    g.fillStyle = gd > .4 ? 'rgb(120,206,90)' : 'rgb(84,120,84)'; for (const [x, y, q] of [[-1.5, -3.78, .2], [-1.25, -3.72, .16], [1.25, -3.76, .22], [1.6, -3.72, .15]]) { circ(g, x, y, q); g.fill(); } g.restore();
    // 앞쪽 팔과 던질 돌
    g.save(); g.translate(-1.7, -3.5 + br); g.rotate(st ? .35 : mix(.3 + Math.sin(t * 2) * .1, 2.5, th)); block(-.1, .75, .8, 1.3, .26, 0, con); block(-.15, 1.95, 1.12, 1.05, .3, -.1, lt); g.fillStyle = rgb(dk); for (const y of [1.75, 2.0, 2.25]) { rr(g, -.72, y - .03, .5, .07, .03); g.fill(); } if (th > .15) { g.save(); g.translate(-.2, 2.85); rock(g, .5 * Math.min(1, th * 1.6), t); g.restore(); } g.restore();
    g.restore();
    if (gd > .6) for (let i = 0; i < 3; i++) { const a = t * .9 + i * 2.1; g.save(); g.translate(Math.cos(a) * 2.6, -4.6 + Math.sin(a * 1.7) * .4); g.fillStyle = ['rgb(255,160,210)', 'rgb(255,226,120)', 'rgb(160,220,255)'][i]; const f = Math.abs(Math.sin(t * 9 + i)); g.scale(.3 + .7 * f, 1); g.beginPath(); g.ellipse(-.14, 0, .14, .2, .4, 0, TAU); g.ellipse(.14, 0, .14, .2, -.4, 0, TAU); g.fill(); g.restore(); }
    if (o.shield > .01) { const s = o.shield; g.save(); g.translate(0, -2.3); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(190,110,255,${(.75 - i * .2) * s})`; g.lineWidth = .12 - i * .03; g.beginPath(); g.ellipse(0, 0, 2.9 + i * .16 + Math.sin(t * 4 + i) * .05, 2.75 + i * .16, 0, 0, TAU); g.stroke(); } g.fillStyle = `rgba(170,90,255,${.16 * s})`; g.beginPath(); g.ellipse(0, 0, 2.9, 2.75, 0, 0, TAU); g.fill(); g.restore(); }
  }
  function rock(g, r, a) { g.save(); g.rotate((a || 0) * 4); poly(g, [-.9 * r, -.3 * r, -.3 * r, -.95 * r, .55 * r, -.8 * r, r, .05 * r, .6 * r, .8 * r, -.35 * r, .9 * r, -.95 * r, .4 * r]); g.lineWidth = .1; g.strokeStyle = OUT; g.stroke(); g.fillStyle = 'rgb(134,130,152)'; g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; poly(g, [-.5 * r, -.3 * r, 0, -.7 * r, .4 * r, -.5 * r, 0, -.1 * r]); g.fill(); g.restore(); }
  function lock(g, r, c) { g.strokeStyle = OUT; g.lineWidth = r * .5; g.beginPath(); g.arc(0, -r * .75, r * .55, Math.PI, 0); g.lineTo(r * .55, -r * .2); g.moveTo(-r * .55, -r * .75); g.lineTo(-r * .55, -r * .2); g.stroke(); g.strokeStyle = 'rgb(206,210,224)'; g.lineWidth = r * .26; g.stroke(); rr(g, -r, -r * .5, r * 2, r * 1.6, r * .3); g.lineWidth = r * .2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(c); g.fill(); g.fillStyle = 'rgb(20,12,34)'; circ(g, 0, r * .15, r * .24); g.fill(); poly(g, [-r * .11, r * .2, r * .11, r * .2, r * .2, r * .75, -r * .2, r * .75]); g.fill(); }
  function key(g, r, c) { for (const [w, s] of [[.42, OUT], [.22, rgb(c)]]) { g.strokeStyle = s; g.lineWidth = r * w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(-r * .55, 0, r * .42, 0, TAU); g.moveTo(-r * .13, 0); g.lineTo(r * 1.1, 0); g.lineTo(r * 1.1, r * .36); g.moveTo(r * .72, 0); g.lineTo(r * .72, r * .28); g.stroke(); } }
  /** 자물쇠 대왕: 온 세상 경기장을 잠근 커다란 자물쇠. 쇠사슬 망토를 둘렀어요 (발이 y 0) */
  function lockKing(g, o) {
    const t = o.t, y = Math.sin(t * 1.5) * .12; g.save(); g.translate(0, y); g.lineJoin = g.lineCap = 'round';
    const cape = g.createLinearGradient(0, -3.6, 0, 0); cape.addColorStop(0, 'rgb(86,34,140)'); cape.addColorStop(1, 'rgb(26,10,52)'); g.beginPath(); g.moveTo(-1.1, -3.3); for (let i = 0; i <= 6; i++) g.lineTo(-2.3 + i * .1 + (i ? 0 : 0) + Math.sin(t * 2 + i) * .08 - .1 * i, -2.8 + i * .5); for (let i = 0; i < 7; i++) g.quadraticCurveTo(-2.3 + i * .72, .25, -1.95 + i * .68, Math.sin(t * 3 + i) * .1 - .15); g.lineTo(2.3, -2.6); g.lineTo(1.1, -3.3); g.closePath(); g.lineWidth = .12; g.strokeStyle = OUT; g.stroke(); g.fillStyle = cape; g.fill();
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { g.save(); g.translate(sd * (1.25 + i * .14), -3.05 + i * .46); g.rotate(sd * (.3 + (i % 2) * 1.2)); g.strokeStyle = OUT; g.lineWidth = .2; g.beginPath(); g.ellipse(0, 0, .1, .2, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgb(188,192,210)'; g.lineWidth = .09; g.stroke(); g.restore(); }
    g.save(); g.translate(0, -2.05); for (const [w, c] of [[.62, OUT], [.38, 'rgb(176,180,200)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-.75, -.7); g.lineTo(-.75, -1.25); g.arc(0, -1.25, .75, Math.PI, 0); g.lineTo(.75, -.7); g.stroke(); }
    rr(g, -1.35, -.8, 2.7, 2.3, .45); g.lineWidth = .16; g.strokeStyle = OUT; g.stroke(); const gr = g.createLinearGradient(-1.3, -.8, 1.3, 1.5); gr.addColorStop(0, 'rgb(255,206,84)'); gr.addColorStop(.5, 'rgb(214,140,40)'); gr.addColorStop(1, 'rgb(122,66,30)'); g.fillStyle = gr; g.fill();
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * .95, -.5); g.quadraticCurveTo(sd * .5, -.42, sd * .25, -.05); g.quadraticCurveTo(sd * .75, .1, sd * .95, -.5); g.fillStyle = 'rgb(24,10,30)'; g.fill(); circ(g, sd * .6, -.2, .12); g.fillStyle = 'rgb(255,70,90)'; g.fill(); }
    circ(g, 0, .45, .3); g.fillStyle = 'rgb(24,10,30)'; g.fill(); poly(g, [-.14, .5, .14, .5, .3, 1.15, -.3, 1.15]); g.fill();
    g.restore();
    poly(g, [-.85, -4.15, -1.0, -4.95, -.48, -4.55, 0, -5.15, .48, -4.55, 1.0, -4.95, .85, -4.15]); g.lineWidth = .13; g.strokeStyle = OUT; g.stroke(); g.fillStyle = 'rgb(120,126,150)'; g.fill(); for (const x of [-.45, 0, .45]) { circ(g, x, -4.36, .09); g.fillStyle = 'rgb(190,90,255)'; g.fill(); } g.restore();
  }
  /** 부하 철컥이: 날개 달린 작은 자물쇠 (가운데가 0, 키 1m쯤) */
  function minion(g, o) {
    const t = o.t; g.save(); g.translate(0, Math.sin(t * 6) * .06); const f = Math.sin(t * 22) * .35;
    for (const sd of [-1, 1]) { g.save(); g.translate(sd * .34, -.15); g.rotate(sd * (.5 + f)); g.beginPath(); g.ellipse(sd * .28, 0, .32, .14, 0, 0, TAU); g.lineWidth = .05; g.strokeStyle = OUT; g.stroke(); g.fillStyle = 'rgb(206,190,255)'; g.fill(); g.restore(); }
    for (const sd of [-1, 1]) { g.strokeStyle = OUT; g.lineWidth = .1; g.beginPath(); g.moveTo(sd * .15, .4); g.lineTo(sd * .2, .62 + Math.sin(t * 9 + sd) * .05); g.stroke(); }
    lock(g, .4, [112, 76, 176]); for (const sd of [-1, 1]) { circ(g, sd * .18, -.02, .11); g.fillStyle = 'rgb(255,255,255)'; g.fill(); circ(g, sd * .18 - .03, .01, .055); g.fillStyle = 'rgb(20,10,30)'; g.fill(); } g.restore();
  }
  /** 우리 창살. part 0 = 뒤, 1 = 앞. open 0~1이면 열려요 (폭 w, 높이 h, 바닥이 y 0) */
  function cage(g, w, h, part, open) {
    const c = part ? 'rgb(160,150,196)' : 'rgb(74,66,104)'; g.globalAlpha *= 1 - (open || 0); g.lineCap = 'round';
    if (!part) { rr(g, -w / 2, -h, w, h, .2); g.fillStyle = 'rgba(30,14,60,.45)'; g.fill(); }
    for (let x = -w / 2 + .05, n = Math.max(4, Math.round(w / .5)), i = 0; i <= n; i++) { const q = x + (w - .1) * i / n; g.strokeStyle = OUT; g.lineWidth = .1; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, -h); g.stroke(); g.strokeStyle = c; g.lineWidth = .05; g.stroke(); }
    if (part) { for (const y of [0, -h]) { rr(g, -w / 2 - .1, y - .09, w + .2, .18, .08); g.fillStyle = 'rgb(110,96,150)'; g.fill(); g.lineWidth = .05; g.strokeStyle = OUT; g.stroke(); } g.save(); g.translate(0, -.2); lock(g, .24, [255, 178, 60]); g.restore(); } g.globalAlpha /= Math.max(.001, 1 - (open || 0));
  }
  window.DaeseKingdomArt = { minion, cage, clamp, mix, smooth, rgb, mixC, rr, poly, circ, rnd, TAU, ROLES, emblem, hero, ground, scenery, track, weather, BAND, SKY, stoneGiant, rock, lock, key, lockKing };
})();
