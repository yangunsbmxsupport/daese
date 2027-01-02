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
  function limb(g, p, w0, w1, col, lit) {   // 점 세 개를 잇는 둥근 팔다리. 왼쪽 위에서 빛이 와요
    g.lineCap = g.lineJoin = 'round'; const seg = (a, b, w, c, dx, dy) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[a] + dx, p[a + 1] + dy); g.lineTo(p[b] + dx, p[b + 1] + dy); g.stroke(); };
    seg(0, 2, w0 + .024, OUT, 0, 0); seg(2, 4, w1 + .024, OUT, 0, 0); const d = mixC(col, BLACK, .42); seg(0, 2, w0, rgb(d), 0, 0); seg(2, 4, w1, rgb(d), 0, 0); seg(0, 2, w0 * .66, rgb(col), -w0 * .1, -w0 * .13); seg(2, 4, w1 * .62, rgb(col), -w1 * .12, -w1 * .1); if (lit !== 0) { seg(0, 2, w0 * .13, rgb(mixC(col, WHITE, .42), .8), -w0 * .2, -w0 * .28); seg(2, 4, w1 * .13, rgb(mixC(col, WHITE, .42), .7), -w1 * .26, -w1 * .2); }
  }
  /** o: look(꾸미기), role(영웅 번호), ph(크랭크), wh(바퀴), t, k(빠르기 0~1), air, sq(몸 접기 0~1), h(키 배율), glow, shadow(그림자 라이더), noCape, rim [r,g,b] 뒤에서 오는 빛 */
  function hero(g, o) {
    const P = window.DaeseRider.PAL, L = o.look, c = k => o.shadow ? [34, 20, 62] : P[L[k]][1], H = o.h || 1, R = ROLES[o.role % 6], t = o.t || 0, k = o.k || 0, ph = o.air ? 0 : o.ph || 0, sq = (o.sq || 0), rim = o.rim || [200, 224, 255];
    const cape = o.shadow ? [96, 40, 190] : R.c, bob = o.air ? 0 : Math.sin(ph * 2) * .012, far = .5;
    const hipX = -.2 - .05 * sq, hipY = mix(-.93, -.8, sq) - (H - 1) * .8 + bob + (o.air ? .1 : 0), shX = .16, shY = hipY - .37 * (1 + (H - 1) * .6) + sq * .06, hdX = .33, hdY = shY - .165, bx = .29, by = -.95, D = window.DaeseRider, [wM, wT, wG, wS] = o.shadow ? [0, 0, 0, 0] : D.wearOf(L), DK = [26, 27, 34], PIPE = 'rgb(246,249,255)';   // w*: 산 옷가지 등급 (live/rider.js의 wear)
    const TL = .43 * (1 + (H - 1) * .75), SL = .43 * (1 + (H - 1) * .75), foot = s => { const a = ph + (s ? Math.PI : 0); return [Math.cos(a) * .165, -.29 + Math.sin(a) * .165]; };
    g.lineCap = g.lineJoin = 'round';
    if (o.glow) { const gr = g.createRadialGradient(0, -.8, .1, 0, -.8, 1.3); gr.addColorStop(0, rgb(cape, .6 * o.glow)); gr.addColorStop(.5, rgb(cape, .2 * o.glow)); gr.addColorStop(1, rgb(cape, 0)); g.fillStyle = gr; g.fillRect(-1.3, -2.1, 2.6, 2.6); }
    // 바퀴: 타이어 블록, 림, 살
    for (const wx of [-.46, .5]) {
      circ(g, wx, -.25, .25); g.fillStyle = OUT; g.fill(); circ(g, wx, -.25, .215); g.lineWidth = .05; g.strokeStyle = o.shadow ? 'rgb(44,26,80)' : 'rgb(38,39,48)'; g.stroke(); g.setLineDash([.018, .022]); circ(g, wx, -.25, .243); g.lineWidth = .014; g.strokeStyle = o.shadow ? 'rgb(90,56,150)' : 'rgb(74,76,90)'; g.lineDashOffset = -(o.wh || 0) * .243; g.stroke(); g.setLineDash([]);
      circ(g, wx, -.25, .178); g.lineWidth = .026; g.strokeStyle = o.shadow ? 'rgb(120,70,220)' : 'rgb(176,184,202)'; g.stroke(); circ(g, wx, -.25, .184); g.lineWidth = .008; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(wx, -.25, .184, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
      g.strokeStyle = o.shadow ? 'rgba(150,100,240,.8)' : 'rgba(196,204,222,.75)'; g.lineWidth = .007; g.beginPath(); for (let i = 0; i < 12; i++) { const a = (o.wh || 0) + i * Math.PI / 6, q = a + (i % 2 ? .5 : -.5); g.moveTo(wx + Math.cos(q) * .03, -.25 + Math.sin(q) * .03); g.lineTo(wx + Math.cos(a) * .168, -.25 + Math.sin(a) * .168); } g.stroke(); circ(g, wx, -.25, .03); g.fillStyle = 'rgb(186,192,206)'; g.fill();
      if (k > .75) { g.strokeStyle = rgb(cape, (k - .75) * 2.2); g.lineWidth = .02; g.beginPath(); g.arc(wx, -.25, .262, Math.PI * .75, Math.PI * 1.35); g.stroke(); }
    }
    const pan = c('pan'), slv = c('sl'), leg = (s, d) => {
      const f = foot(s), kn = joint(hipX, hipY, f[0], f[1] - .06, TL, SL, -1), cc = mixC(pan, BLACK, d); limb(g, [hipX, hipY, kn[0], kn[1], f[0] - .03, f[1] - .08], .15, .102, cc, d ? 0 : 1);
      if (!d && !o.shadow) { g.save(); g.translate(kn[0], kn[1]); g.rotate(Math.atan2(f[1] - kn[1], f[0] - kn[0]) - Math.PI / 2); poly(g, [-.02, -.085, .075, -.06, .085, .02, .05, .115, -.01, .1]); g.fillStyle = rgb(mixC(R.c, BLACK, .2)); g.fill(); g.lineWidth = .014; g.strokeStyle = OUT; g.stroke(); poly(g, [.0, -.06, .05, -.045, .055, .01, .01, .02]); g.fillStyle = rgb(mixC(R.c, WHITE, .35)); g.fill(); g.restore(); }   // 무릎 보호대
      const sh = mixC(c('sho'), BLACK, d); g.beginPath(); g.moveTo(f[0] - .1, f[1] - .07); g.lineTo(f[0] - .02, f[1] - .1); g.lineTo(f[0] + .09, f[1] - .045); g.quadraticCurveTo(f[0] + .135, f[1] - .02, f[0] + .12, f[1] + .008); g.lineTo(f[0] - .1, f[1] + .008); g.closePath(); g.fillStyle = rgb(mixC(sh, WHITE, .1)); g.fill(); g.lineWidth = .014; g.strokeStyle = OUT; g.stroke(); g.fillStyle = d ? 'rgb(120,122,134)' : 'rgb(226,230,240)'; g.fillRect(f[0] - .1, f[1] - .004, .22, .014); rr(g, f[0] - .075, f[1] + .012, .15, .026, .008); g.fillStyle = 'rgb(52,54,66)'; g.fill();
      if (wS && !d) { const S = c('sho'), C = D.trim(S, c('shc')); poly(g, wS === 1 ? [f[0] - .09, f[1] - .066, f[0] - .055, f[1] - .08, f[0] - .055, f[1] - .008, f[0] - .09, f[1] - .008] : [f[0] - .092, f[1] - .068, f[0] - .025, f[1] - .092, f[0] + .03, f[1] - .008, f[0] - .092, f[1] - .008]); g.fillStyle = rgb(wS === 3 ? DK : C); g.fill(); g.beginPath(); if (wS === 2) { g.moveTo(f[0] - .09, f[1] - .04); g.lineTo(f[0] + .005, f[1] - .045); g.lineWidth = .016; g.strokeStyle = D.lum(C) > .8 ? 'rgb(60,64,78)' : PIPE; g.stroke(); } else if (wS === 3) { g.moveTo(f[0] - .095, f[1] + .002); g.lineTo(f[0] + .115, f[1] + .002); g.moveTo(f[0] - .03, f[1] - .085); g.lineTo(f[0] + .01, f[1] - .03); D.glowLine(g, .016, D.trim(DK, c('shc'))); } } };
    const arm = d => { const e = joint(shX, shY + .03, bx, by, .25 * H, .25 * H, 1); limb(g, [shX, shY + .03, e[0], e[1], bx, by], .105, .078, mixC(slv, BLACK, d), d ? 0 : 1); circ(g, bx, by, .048); g.fillStyle = rgb(mixC(L.glv === 10 ? [56, 58, 72] : c('glv'), BLACK, d)); g.fill(); g.lineWidth = .013; g.strokeStyle = OUT; g.stroke(); if (!d) { const GL = L.glv === 10 ? [56, 58, 72] : c('glv'); D.wearCuff(g, wT, shX, shY + .03, e[0], e[1], .88, .062, slv, c('tc')); D.wearCuff(g, wG, e[0], e[1], bx, by, .72, .054, GL, GL); } };
    leg(1, far);
    // 자전거 틀
    const BK = o.bike && o.bike.id ? o.bike.a : o.shadow ? [80, 44, 150] : c('bik'), tube = (p, w, cc) => { const ln = (dx, dy) => { g.beginPath(); g.moveTo(p[0] + dx, p[1] + dy); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] + dx, p[i + 1] + dy); g.stroke(); }; g.strokeStyle = OUT; g.lineWidth = w + .02; ln(0, 0); g.strokeStyle = rgb(mixC(cc, BLACK, .3)); g.lineWidth = w; ln(0, 0); g.strokeStyle = rgb(mixC(cc, WHITE, .28)); g.lineWidth = w * .38; ln(-w * .1, -w * .2); };
    tube([.5, -.25, .36, -.62], .036, [196, 202, 216]); tube([-.46, -.25, 0, -.29], .026, BK); tube([-.46, -.25, -.15, -.53], .026, BK); tube([0, -.29, -.16, -.56], .045, BK); tube([0, -.29, .37, -.55, -.15, -.53], .05, BK); tube([.35, -.62, .31, -.72, .34, -.9, .28, -.95], .028, [126, 132, 148]);
    g.beginPath(); g.moveTo(-.29, -.6); g.quadraticCurveTo(-.16, -.645, -.03, -.6); g.lineTo(-.05, -.575); g.lineTo(-.27, -.57); g.closePath(); g.fillStyle = 'rgb(44,45,56)'; g.fill(); g.lineWidth = .012; g.strokeStyle = OUT; g.stroke();
    { const a = ph; circ(g, 0, -.29, .078); g.fillStyle = 'rgb(58,61,74)'; g.fill(); g.lineWidth = .014; g.strokeStyle = 'rgb(150,156,172)'; g.setLineDash([.02, .014]); g.stroke(); g.setLineDash([]); tube([-Math.cos(a) * .165, -.29 - Math.sin(a) * .165, Math.cos(a) * .165, -.29 + Math.sin(a) * .165], .026, [176, 182, 198]); circ(g, 0, -.29, .022); g.fillStyle = 'rgb(230,234,244)'; g.fill(); }
    arm(far);
    // 망토: 물결 주름마다 밝기가 달라요
    if (!o.noCape) {
      const ax = shX - .07, ay = shY - .07, N = 11, len = 1.12 * H, A = [], B = [], F = []; let x = ax, y = ay;
      for (let i = 0; i <= N; i++) { const u = i / N, w1 = t * (5.5 + 5 * k) - u * 6.2, wv = Math.sin(w1) * u * (.1 + .07 * k), dir = mix(1.75, 3.02, clamp(.3 + k * .72, 0, 1)) + wv * 1.5, wd = mix(.07, .44, Math.pow(u, .62)) * (1 + .1 * Math.sin(w1 * .7)), nx = -Math.sin(dir), ny = Math.cos(dir); F.push(w1); A.push([x + nx * wd * .34, y - Math.abs(ny) * wd * .34 - .02]); B.push([x - nx * wd * .5, y + Math.abs(ny) * wd * .62 + .02]); x += Math.cos(dir) * len / N; y += Math.sin(dir) * len / N * .92; }
      const out = () => { g.beginPath(); g.moveTo(A[0][0], A[0][1]); for (let i = 1; i <= N; i++) g.lineTo(A[i][0], A[i][1]); const a = A[N], b = B[N]; for (let q = 1; q <= 4; q++) { const u = q / 4; g.quadraticCurveTo(mix(a[0], b[0], u - .125) + (q % 2 ? .09 : .05), mix(a[1], b[1], u - .125), mix(a[0], b[0], u) - (q < 4 ? .035 : 0), mix(a[1], b[1], u)); } for (let i = N - 1; i >= 0; i--) g.lineTo(B[i][0], B[i][1]); g.closePath(); };
      out(); g.lineWidth = .03; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(mixC(cape, BLACK, .3)); g.fill(); g.save(); g.clip(); const M = 5;
      for (let i = 0; i < N; i++) for (let m = 0; m < M; m++) { const u = m / M, v = (m + 1) / M, f = .5 + .5 * Math.sin(F[i] * .9 + m * 1.9 + i * .35), sh = f * .75 + .25 * (1 - u) - .12; const cc = sh > .5 ? mixC(cape, WHITE, (sh - .5) * .62) : mixC(cape, BLACK, (.5 - sh) * 1.15); g.fillStyle = rgb(cc); g.beginPath(); g.moveTo(mix(A[i][0], B[i][0], u) + .004, mix(A[i][1], B[i][1], u)); g.lineTo(mix(A[i + 1][0], B[i + 1][0], u) - .004, mix(A[i + 1][1], B[i + 1][1], u)); g.lineTo(mix(A[i + 1][0], B[i + 1][0], v) - .004, mix(A[i + 1][1], B[i + 1][1], v) + .006); g.lineTo(mix(A[i][0], B[i][0], v) + .004, mix(A[i][1], B[i][1], v) + .006); g.fill(); }
      const gs = g.createLinearGradient(ax, 0, ax - .45, 0); gs.addColorStop(0, 'rgba(0,0,0,.5)'); gs.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gs; g.fillRect(-2, -3, 4, 4); g.restore(); g.strokeStyle = rgb(mixC(cape, WHITE, .6), .8); g.lineWidth = .012; g.beginPath(); A.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + .008)); g.stroke();
    }
    leg(0, 0);
    // 몸통
    { const tp = c('top'), a = Math.atan2(shY - hipY, shX - hipX); g.save(); g.translate(hipX, hipY); g.rotate(a); const l = Math.hypot(shX - hipX, shY - hipY); g.beginPath(); g.moveTo(-.09, -.07); g.quadraticCurveTo(-.02, -.13, .1, -.12); g.quadraticCurveTo(l * .7, -.165, l + .05, -.1); g.quadraticCurveTo(l + .11, 0, l + .04, .1); g.quadraticCurveTo(l * .6, .145, .05, .11); g.quadraticCurveTo(-.09, .09, -.09, -.07); g.closePath(); const gr = g.createLinearGradient(0, -.15, 0, .15); gr.addColorStop(0, rgb(mixC(tp, WHITE, .24))); gr.addColorStop(.4, rgb(tp)); gr.addColorStop(1, rgb(mixC(tp, BLACK, .5))); g.fillStyle = gr; g.fill(); g.save(); g.clip(); if (!o.shadow) { g.fillStyle = rgb(L.tp ? c('tc') : mixC(R.c, BLACK, .05)); poly(g, [l * .42, -.2, l * .55, -.2, l * .38, .2, l * .25, .2]); g.fill(); g.fillStyle = rgb(mixC(R.c, WHITE, .2), .85); g.fillRect(l * .62, -.2, .018, .4); }
      if (wT) { const C = D.trim(tp, c('tc')); poly(g, wT === 1 ? [-.1, .05, l * .9, .07, l * .9, .2, -.1, .2] : [-.1, -.035, l * .5, .005, l, 0, l, .2, -.1, .2]); g.fillStyle = rgb(wT === 3 ? DK : wT === 2 ? mixC(C, BLACK, .12) : C); g.fill(); if (wT > 1) { g.beginPath(); g.moveTo(-.1, -.035); g.lineTo(l * .5, .005); g.lineTo(l, 0); if (wT === 3) D.glowLine(g, .03, D.trim(DK, c('tc'))); else { g.lineWidth = .02; g.strokeStyle = PIPE; g.stroke(); } } } g.restore(); g.lineWidth = .018; g.strokeStyle = OUT; g.stroke(); g.restore(); }
    arm(0);
    // 어깨 보호대와 무늬
    g.save(); g.translate(shX - .005, shY + .015); g.rotate(.5); poly(g, [-.1, -.065, .02, -.1, .11, -.055, .105, .03, .0, .075, -.095, .045]); g.fillStyle = rgb(o.shadow ? [110, 60, 210] : mixC(R.c, BLACK, .12)); g.fill(); g.lineWidth = .015; g.strokeStyle = OUT; g.stroke(); poly(g, [-.085, -.05, .02, -.083, .095, -.045, .02, -.025]); g.fillStyle = rgb(mixC(o.shadow ? [150, 90, 240] : R.c, WHITE, .5)); g.fill(); g.restore(); if (!o.shadow) emblem(g, R.id, shX + .0, shY + .03, .04, 'rgb(16,16,26)');
    // 헬멧: 풀페이스
    g.save(); g.translate(hdX, hdY); g.rotate(.1); const hc = c('hel'), h2 = o.shadow ? [130, 76, 220] : c('hc');
    g.beginPath(); g.moveTo(-.165, .02); g.bezierCurveTo(-.195, -.15, -.09, -.2, .015, -.195); g.bezierCurveTo(.11, -.19, .155, -.125, .165, -.065); g.lineTo(.195, -.005); g.lineTo(.245, .055); g.quadraticCurveTo(.25, .115, .2, .135); g.lineTo(.07, .15); g.quadraticCurveTo(.02, .155, -.01, .12); g.quadraticCurveTo(-.14, .12, -.165, .02); g.closePath();
    const hg = g.createLinearGradient(-.1, -.2, .08, .16); hg.addColorStop(0, rgb(mixC(hc, WHITE, .34))); hg.addColorStop(.35, rgb(hc)); hg.addColorStop(1, rgb(mixC(hc, BLACK, .48))); g.fillStyle = hg; g.fill(); g.save(); g.clip(); g.fillStyle = rgb(h2); poly(g, [-.2, -.03, .03, -.045, .06, -.085, -.2, -.1]); g.fill(); poly(g, [.03, .06, .26, .03, .26, .06, .05, .1]); g.fill(); g.fillStyle = 'rgba(0,0,0,.55)'; for (const q of [0, 1, 2]) { poly(g, [.13 + q * .03, .075, .145 + q * .03, .073, .14 + q * .03, .115, .125 + q * .03, .117]); g.fill(); } g.restore(); g.lineWidth = .018; g.strokeStyle = OUT; g.stroke();
    poly(g, [.045, -.08, .165, -.075, .2, .005, .175, .03, .07, .035]); g.fillStyle = 'rgb(14,15,26)'; g.fill(); { const vg = g.createLinearGradient(.06, -.06, .17, .03), v1 = o.shadow ? [255, 60, 130] : R.c; vg.addColorStop(0, rgb(mixC(v1, WHITE, .65))); vg.addColorStop(.5, rgb(v1)); vg.addColorStop(1, rgb(mixC(v1, BLACK, .6))); g.fillStyle = vg; poly(g, [.085, -.058, .155, -.054, .18, .0, .163, .014, .1, .016]); g.fill(); }
    poly(g, [-.02, -.19, .1, -.195, .3, -.175, .325, -.15, .29, -.148, .12, -.12, .02, -.14]); g.fillStyle = rgb(mixC(h2, BLACK, .1)); g.fill(); g.lineWidth = .015; g.strokeStyle = OUT; g.stroke(); g.strokeStyle = rgb(mixC(h2, WHITE, .5), .8); g.lineWidth = .009; g.beginPath(); g.moveTo(.03, -.18); g.lineTo(.29, -.165); g.stroke();
    if (wM) {   // 산 헬멧: 뒤쪽 덧댐, 반사 줄, 빛나는 챙
      const C = D.trim(hc, h2); if (wM === 1) { poly(g, [-.15, .02, -.03, .04, -.012, .1, -.1, .09]); g.fillStyle = rgb(C); g.fill(); } else { poly(g, [-.155, -.02, -.02, .0, .02, .125, -.06, .11, -.13, .065]); g.fillStyle = rgb(wM === 3 ? DK : C); g.fill(); }
      if (wM > 1) { g.beginPath(); g.moveTo(-.155, -.02); g.lineTo(-.02, .0); g.lineTo(.02, .12); g.moveTo(-.01, -.185); g.lineTo(.1, -.192); g.lineTo(.3, -.174); if (wM === 3) { g.lineTo(.32, -.152); D.glowLine(g, .018, D.trim(DK, h2)); } else { g.lineWidth = .016; g.strokeStyle = PIPE; g.stroke(); } }
    }
    g.strokeStyle = rgb(rim, .75); g.lineWidth = .013; g.beginPath(); g.arc(-.01, -.03, .158, Math.PI * 1.02, Math.PI * 1.45); g.stroke(); g.restore();
  }

  // ---------- 펌프트랙 땅 ----------
  /** 지금 그리는 곳의 꾸밈. 비어 있으면 대전 갑천이에요. 다른 곳은 live/kingdom-world.js와 대륙별 파일(live/kingdom-kr.js 등)에 있어요 */
  const now = { th: null };
  const bump = (s, c, w, h) => { const u = (s - c) / w; return u > -1 && u < 1 ? h * (.5 + .5 * Math.cos(u * Math.PI)) : 0; };
  const table = (s, c, flat, ramp, h) => { const d = Math.abs(s - c) - flat / 2; return d <= 0 ? h : d < ramp ? h * (.5 + .5 * Math.cos(d / ramp * Math.PI)) : 0; };
  /** 코스마다 모글 높이. 48m마다 되풀이돼요. jumps가 있으면 그 자리에는 점프대만 있어요 */
  function ground(s, amp, jumps) {
    if (jumps) for (const j of jumps) if (Math.abs(s - j.c) < 16) return table(s, j.c, 3.4, 2.8, 1.25);
    if (now.th && now.th.prof) { const F = now.th.prof, q = ((s % F.len) + F.len) % F.len; let y = 0; for (const b of F.L) y += b[1] ? table(q, b[0], b[1], b[2], b[3]) : bump(q, b[0], b[2], b[3]); return amp * y; }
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
  /** 그 곳의 하늘빛: 날씨(sky)마다 정한 색에 그 곳의 색을 섞어요 */
  function skyOf(name) {
    const K = SKY[name] || SKY.day, T = now.th; if (!T) return K; const C = T.kc || (T.kc = {}); if (C[name]) return C[name]; const o = Object.assign({}, K), night = name === 'night' || name === 'boss', u = T.sky || {}; if (u[name]) Object.assign(o, u[name]); else if (u.tint && !night) { o.a = mixC(K.a, u.tint[0], u.k || .4); o.b = mixC(K.b, u.tint[1], u.k || .4); }
    if (T.m) o.m = T.m.map((c, i) => mixC(c, K.m[i], night ? .72 : name === 'day' ? .12 : .42)); if (T.water) o.water = mixC(T.water, K.water, night ? .68 : name === 'day' ? .1 : .45); if (T.lawn) o.lawn = T.lawn; return C[name] = o;
  }
  /** 풍경 조각 모음. V: { W, H, S 1m 크기, G 땅 자리, cam 왼쪽 끝 거리, t, sky, amp, jumps } */
  function kit(g, V) {
    const { W, H, S, G, cam, t } = V, K = skyOf(V.sky), hz = G - S * 1.5, n = { g, V, W, H, S, G, cam, t, K, hz, sky: V.sky };
    n.air = () => {
    const sk = g.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, rgb(K.a)); sk.addColorStop(1, rgb(K.b)); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    if (K.stars) { g.fillStyle = 'rgb(255,255,255)'; for (let i = 0; i < 60; i++) { g.globalAlpha = K.stars * (.25 + .6 * Math.abs(Math.sin(t * .8 + i * 2.1))) * rnd(i + 9); g.fillRect(rnd(i) * W, rnd(i + 99) * hz * .8, 1 + rnd(i + 5) * 2, 1 + rnd(i + 5) * 2); } g.globalAlpha = 1; }
    const sunX = W * .72, sunY = hz * (V.sky === 'dusk' || V.sky === 'dawn' ? .78 : .42);
    if (K.sun) { const gr = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * .42); gr.addColorStop(0, rgb(K.sun, .95)); gr.addColorStop(.12, rgb(K.sun, .8)); gr.addColorStop(.16, rgb(K.sun, .28)); gr.addColorStop(1, rgb(K.sun, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, hz); }
    if (V.sky === 'night') { circ(g, W * .78, hz * .3, H * .045); g.fillStyle = 'rgb(255,246,214)'; g.fill(); circ(g, W * .78 - H * .018, hz * .29, H * .04); g.fillStyle = rgb(mixC(K.a, K.b, .3)); g.fill(); }
    // 구름: 한 덩어리로 이어 위는 밝고 아래는 그늘지게
    if (!K.stars) for (let i = 0; i < 6; i++) { const w = H * (.17 + .15 * rnd(i + 3)), dp = .5 + rnd(i), x = ((rnd(i) * W * 1.6 - cam * S * .03 * dp - t * (V.sky === 'wind' ? 60 : 5) * dp) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * .3, y = hz * (.12 + .42 * rnd(i + 7)), dark = V.sky === 'rain'; g.beginPath(); for (let q = 0; q < 9; q++) { const u = q / 8, r = w * (.1 + .2 * Math.sin(u * Math.PI) * (.55 + .6 * rnd(i * 11 + q))), cx = x + (u - .5) * w * 2.1, cy = y - r * .5; g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } const gr = g.createLinearGradient(0, y - w * .4, 0, y + w * .2); gr.addColorStop(0, dark ? 'rgba(128,140,162,.95)' : rgb(mixC(K.b, WHITE, .75), .96)); gr.addColorStop(1, dark ? 'rgba(72,82,104,.5)' : rgb(mixC(K.a, K.b, .62), .55)); g.fillStyle = gr; g.fill(); }
    };
    // 겹겹의 산: 멀수록 흐리고 능선에 빛이 걸려요. cap은 봉우리에 쌓인 눈 색
    const o3 = n.ridge = (par, base, hh, c, seed, step, fog, cap) => { const o = cam * S * par, n = 3, st = step / n, i0 = Math.floor(o / st), P = []; for (let i = i0 - 2; i <= i0 + Math.ceil(W / st) + 3; i++) { const b = Math.floor(i / n), f = ((i % n) + n) % n / n, h0 = rnd(b * 3 + seed), h1 = rnd((b + 1) * 3 + seed); P.push([i * st - o, base - hh * (.25 + .62 * mix(h0, h1, smooth(f)) + .2 * (rnd(i * 5 + seed) - .5))]); } g.beginPath(); g.moveTo(P[0][0], hz + S * 2); for (const q of P) g.lineTo(q[0], q[1]); g.lineTo(P[P.length - 1][0], hz + S * 2); g.closePath(); const gr = g.createLinearGradient(0, base - hh, 0, base + hh * .1); gr.addColorStop(0, rgb(mixC(c, BLACK, .08))); gr.addColorStop(1, rgb(mixC(c, K.b, fog))); g.fillStyle = gr; g.fill(); for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], d = P[i + 1]; if (b[1] < a[1] && b[1] < d[1]) { g.fillStyle = rgb(mixC(c, BLACK, .5), .26); poly(g, [b[0], b[1], d[0], d[1], d[0] + (d[0] - b[0]) * .3, d[1] + hh * .34, b[0] + (d[0] - b[0]) * .25, b[1] + hh * .3]); g.fill(); if (cap) { const z = .42, zz = .14 * (b[0] - a[0]); g.fillStyle = rgb(mixC(cap, K.b, fog * .35)); poly(g, [b[0], b[1], mix(b[0], d[0], z), mix(b[1], d[1], z), b[0] + zz * 1.4, mix(b[1], d[1], .3), b[0] + zz * .3, mix(b[1], Math.max(a[1], d[1]), .5), b[0] - zz, mix(b[1], a[1], .28), mix(b[0], a[0], z), mix(b[1], a[1], z)]); g.fill(); } g.strokeStyle = rgb(mixC(K.b, WHITE, .5), .5); g.lineWidth = Math.max(1, S * .018); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } } };
    n.peaks = () => { o3(.02, hz - S * .5, H * .3, mixC(K.m[0], K.b, .3), 1, H * .62, .7); o3(.04, hz - S * .1, H * .2, K.m[0], 23, H * .44, .55); };
    n.flats = () => { const o = cam * S * .07, st = S * 1.02, i0 = Math.floor(o / st); for (let i = i0 - 1; i < i0 + W / st + 2; i++) { if (rnd(Math.floor(i / 4) * 7 + 2) < .38) continue; const x = i * st - o, h = S * (1.5 + 1.3 * rnd(Math.floor(i / 4) + 40) + .14 * (i % 2)), w = st * .74, sd = w * .24, cb = mixC(K.m[0], K.b, .3), gr = g.createLinearGradient(0, hz - h, 0, hz + S * .2); gr.addColorStop(0, rgb(mixC(cb, K.stars ? BLACK : WHITE, .16))); gr.addColorStop(1, rgb(mixC(cb, K.b, .5))); g.fillStyle = gr; g.fillRect(x, hz - h, w, h + S * .3); g.fillStyle = rgb(mixC(cb, BLACK, .34), .55); g.fillRect(x + w - sd, hz - h, sd, h + S * .3); g.fillStyle = rgb(mixC(cb, BLACK, .2)); g.fillRect(x + w * .3, hz - h - S * .09, w * .26, S * .09); const r = S * .05; for (let b = 0; b < h / (r * 2.5) - 1; b++) for (let a = 0; a < 4; a++) { const on = rnd(i * 31 + a * 7 + b * 3) > .58; if (K.stars && !on) continue; g.fillStyle = K.stars ? `rgba(255,${200 + 40 * rnd(a + b) | 0},130,.8)` : rgb(mixC(cb, BLACK, .3), on ? .5 : .28); g.fillRect(x + w * (.07 + a * .17), hz - h + r * (1.3 + b * 2.5), w * .11, r * 1.15); } } };
    n.near = () => o3(.1, hz + S * .12, H * .1, K.m[1], 50, H * .3, .3);
    // 강
    n.river = () => { const sunX = W * .72, wy = hz, wh = S * 1.05, wg = g.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, rgb(mixC(K.water, K.b, .45))); wg.addColorStop(1, rgb(K.water)); g.fillStyle = wg; g.fillRect(0, wy, W, wh);
    g.strokeStyle = rgb(mixC(K.water, WHITE, .55), .75); g.lineWidth = Math.max(1, S * .022); g.beginPath(); for (let i = 0; i < 26; i++) { const x = ((rnd(i) * W * 1.3 - cam * S * .16 + Math.sin(t + i) * S * .1) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, y = wy + wh * (.12 + .8 * rnd(i + 60)); g.moveTo(x, y); g.lineTo(x + S * (.2 + .5 * rnd(i + 8)), y); } g.stroke();
    if (K.sun) { const gr = g.createLinearGradient(sunX - S * 2, 0, sunX + S * 2, 0); gr.addColorStop(0, rgb(K.sun, 0)); gr.addColorStop(.5, rgb(K.sun, .5)); gr.addColorStop(1, rgb(K.sun, 0)); g.fillStyle = gr; for (let i = 0; i < 9; i++) { const w = S * (.5 + 2.4 * rnd(i + 3)) * (.8 + .2 * Math.sin(t * 2 + i)); g.fillRect(sunX - w, wy + wh * (.06 + i * .1), w * 2, S * .035); } } };
    n.bank = () => o3(.24, hz + S * 1.2, S * .34, K.m[2], 90, S * 2.1, .05);
    // 갈대
    n.reeds = () => { const o = cam * S * .3, st = S * .34, i0 = Math.floor(o / st), sway = (V.sky === 'wind' ? .55 + .2 * Math.sin(t * 6) : .1 * Math.sin(t * 1.6)); g.lineWidth = Math.max(1, S * .025); for (let i = i0 - 2; i < i0 + W / st + 2; i++) { if (rnd(i + 200) < .34) continue; const x = i * st - o + rnd(i) * st, h = S * (.45 + .5 * rnd(i + 11)), y = hz + S * 1.35, tx = x + h * (sway + .1 * (rnd(i + 5) - .5)) * 1; g.strokeStyle = rgb(mixC(mixC([196, 178, 104], K.m[2], .35), BLACK, 1 - Math.max(.55, K.light))); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, tx, y - h); g.stroke(); g.save(); g.translate(tx, y - h); g.rotate(sway * 1.2); g.fillStyle = rgb(mixC([232, 216, 170], BLACK, 1 - Math.max(.6, K.light))); g.beginPath(); g.ellipse(0, -S * .07, S * .028, S * .13, 0, 0, TAU); g.fill(); g.restore(); } };
    // 머리 위 고속도로 다리
    n.bridge = () => {
      const par = .55, o = cam * S * par, dy = Math.max(H * .035, hz - S * 6.1), dh = S * .62, con = K.con, sp = S * 15;
      for (let i = Math.floor(o / sp) - 1; i < (o + W) / sp + 1; i++) { const x = i * sp - o + S * 4.5, w = S * 1.1; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, rgb(mixC(con, WHITE, .12))); gr.addColorStop(.35, rgb(con)); gr.addColorStop(1, rgb(mixC(con, BLACK, .38))); g.fillStyle = gr; g.fillRect(x, dy + dh, w, G + S - dy); poly(g, [x - S * .7, dy + dh, x + w + S * .7, dy + dh, x + w + S * .12, dy + dh + S * .6, x - S * .12, dy + dh + S * .6]); g.fill(); g.fillStyle = rgb(mixC(con, BLACK, .22), .5); for (let q = 1; q < 5; q++) g.fillRect(x, dy + dh + S * (.4 + q * 1.15), w, Math.max(1, S * .02)); }
      // 차
      for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, v = 90 + 50 * rnd(i), L = W + S * 6, x = d > 0 ? ((t * v * S / 50 + rnd(i + 4) * L - o * .2) % L + L) % L - S * 3 : W + S * 3 - (((t * v * S / 50 + rnd(i + 4) * L + o * .2) % L + L) % L), ww = S * (i === 2 ? 1.5 : .85), hh = S * (i === 2 ? .42 : .25); g.fillStyle = rgb(mixC([[232, 74, 74], [240, 240, 244], [70, 130, 220], [250, 200, 60]][i], BLACK, 1 - Math.max(.5, K.light))); rr(g, x, dy - hh - S * .03, ww, hh, S * .07); g.fill(); if (K.stars) { g.fillStyle = 'rgba(255,244,190,.9)'; circ(g, d > 0 ? x + ww : x, dy - S * .12, S * .06); g.fill(); } }
      const gr = g.createLinearGradient(0, dy, 0, dy + dh); gr.addColorStop(0, rgb(mixC(con, WHITE, .2))); gr.addColorStop(.3, rgb(con)); gr.addColorStop(1, rgb(mixC(con, BLACK, .42))); g.fillStyle = gr; g.fillRect(0, dy, W, dh); g.fillStyle = rgb(mixC(con, WHITE, .36)); g.fillRect(0, dy - S * .05, W, S * .09);
      g.fillStyle = rgb(mixC(con, WHITE, .1)); const ps = S * .8; for (let x = -((o) % ps); x < W; x += ps) g.fillRect(x, dy - S * .2, S * .05, S * .18); g.fillRect(0, dy - S * .22, W, S * .035);
      const sh = g.createLinearGradient(0, dy + dh, 0, dy + dh + S * 2); sh.addColorStop(0, 'rgba(10,12,30,.3)'); sh.addColorStop(1, 'rgba(10,12,30,0)'); g.fillStyle = sh; g.fillRect(0, dy + dh, W, S * 2);
    };
    // 잔디 둔치
    n.lawn = () => { g.fillStyle = rgb(mixC(K.lawn || [92, 164, 74], BLACK, 1 - Math.max(.42, K.light))); g.fillRect(0, hz + S * 1.3, W, H); };
    return n;
  }
  function scenery(g, V) { const n = kit(g, V); if (now.th) { now.th.scene(now.more ? now.more(n) : n); return; } n.air(); n.peaks(); n.flats(); n.near(); n.river(); n.bank(); n.reeds(); if (V.bridge !== 0) n.bridge(); n.lawn(); }
  /** 아스팔트 펌프트랙. 뒤 끝과 앞 끝 사이가 달리는 길이에요 */
  const BAND = 1.3;
  function track(g, V) {
    const { W, H, S, G, cam } = V, K = skyOf(V.sky), TR = now.th && now.th.tr || {}, N = Math.ceil(W / Math.max(4, S * .16)) + 1, dx = W / (N - 1), yb = [], L = Math.max(.5, K.light), asph = mixC(TR.road || [92, 96, 110], BLACK, 1 - L), wet = V.sky === 'rain';
    for (let i = 0; i < N; i++) yb.push(G - ground(cam + i * dx / S, V.amp, V.jumps) * S);
    const sh = V.skew || 0, path = (o, rev) => { for (let i = 0; i < N; i++) { const j = rev ? N - 1 - i : i; g.lineTo(j * dx + 0 * sh, yb[j] + o); } };
    // 앞 벽
    g.beginPath(); g.moveTo(0, H); path(BAND * S); g.lineTo(W, H); g.closePath(); const wg = g.createLinearGradient(0, G, 0, H); wg.addColorStop(0, rgb(mixC(TR.wall || [128, 102, 78], BLACK, 1 - L))); wg.addColorStop(1, rgb(mixC(TR.wall2 || [66, 50, 42], BLACK, 1 - L))); g.fillStyle = wg; g.fill();
    g.save(); g.clip(); g.fillStyle = rgb(mixC(TR.stone || [168, 138, 108], BLACK, 1 - L), .5); for (let i = 0; i < 46; i++) { const st = S * 24, x = ((rnd(i) * st - cam * S) % st + st) % st; for (let q = x; q < W; q += st) { circ(g, q, G + S * (BAND + .05 + 1.5 * rnd(i + 20)), S * (.03 + .07 * rnd(i + 2))); g.fill(); } } g.restore();
    // 길
    g.beginPath(); path(0); path(BAND * S, 1); g.closePath(); { const ag = g.createLinearGradient(0, G - S, 0, G + BAND * S); ag.addColorStop(0, rgb(mixC(asph, K.b, .3))); ag.addColorStop(1, rgb(mixC(asph, BLACK, .34))); g.fillStyle = ag; } g.fill();
    for (let i = 0; i < N - 1; i++) { const sl = clamp((yb[i] - yb[i + 1]) / dx, -1, 1); if (Math.abs(sl) < .03) continue; g.fillStyle = sl > 0 ? `rgba(255,255,255,${sl * .22})` : `rgba(0,0,0,${-sl * .34})`; g.beginPath(); g.moveTo(i * dx, yb[i]); g.lineTo((i + 1) * dx + .6, yb[i + 1]); g.lineTo((i + 1) * dx + .6, yb[i + 1] + BAND * S); g.lineTo(i * dx, yb[i] + BAND * S); g.fill(); }
    g.save(); g.beginPath(); path(0); path(BAND * S, 1); g.closePath(); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 40; i++) { const st = S * 12, x0 = ((rnd(i + 70) * st - cam * S) % st + st) % st; for (let x = x0; x < W; x += st) { const j = clamp(Math.round(x / dx), 0, N - 1); g.fillRect(x, yb[j] + BAND * S * rnd(i + 30), Math.max(1, S * .03), Math.max(1, S * .02)); } }
    if (wet) { g.fillStyle = 'rgba(190,214,240,.2)'; for (let i = 0; i < 7; i++) { const st = S * 21, x = ((rnd(i + 130) * st - cam * S) % st + st) % st, j = clamp(Math.round(x / dx), 0, N - 1); g.beginPath(); g.ellipse(x, yb[j] + BAND * S * (.3 + .5 * rnd(i)), S * .7, S * .09, 0, 0, TAU); g.fill(); } } g.restore();
    for (const [o, w, c] of [[0, .028, mixC(TR.edge || [226, 230, 240], BLACK, (1 - L) * .7)], [BAND * S, .045, mixC(TR.line || [250, 250, 255], BLACK, (1 - L) * .6)]]) { g.strokeStyle = rgb(c); g.lineWidth = Math.max(1.2, S * w); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < N; i++) g[i ? 'lineTo' : 'moveTo'](i * dx, yb[i] + o); g.stroke(); }
    // 점프대 끝선
    if (V.jumps) for (const j of V.jumps) { const x = (j.c - 1.7 - cam) * S; if (x < -S || x > W + S) continue; const y = G - 1.25 * S; g.strokeStyle = j.ok === false ? 'rgb(150,150,160)' : 'rgb(255,61,154)'; g.lineWidth = S * .09; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + BAND * S); g.stroke(); }
    // 풀
    if (TR.grass === 0) return; g.strokeStyle = rgb(mixC(TR.grass || [104, 190, 80], BLACK, 1 - L)); g.lineWidth = Math.max(1, S * .035); g.beginPath(); const st = S * .5; for (let i = Math.floor(cam * S / st) - 1; i < (cam * S + W) / st + 1; i++) { if (rnd(i + 700) < .5) continue; const x = i * st - cam * S, j = clamp(Math.round(x / dx), 0, N - 1), y = yb[j] + (BAND + .1) * S; for (const q of [-.5, 0, .5]) { g.moveTo(x + q * S * .1, y); g.lineTo(x + q * S * .22, y - S * (.13 + .1 * rnd(i))); } } g.stroke();
  }
  /** 비, 바람, 불빛처럼 맨 앞에 겹치는 것 */
  function weather(g, V, gust) {
    const { W, H, S, t } = V; g.lineCap = 'round'; if (now.th && now.air) now.air(g, V, now.th.wx);
    if (V.sky === 'rain') { g.strokeStyle = 'rgba(206,226,255,.5)'; g.lineWidth = Math.max(1, S * .02); g.beginPath(); for (let i = 0; i < 90; i++) { const u = (t * (1.5 + rnd(i)) + rnd(i + 50)) % 1, x = rnd(i + 9) * W * 1.2 - u * S * .7, y = u * H * 1.1 - H * .05; g.moveTo(x, y); g.lineTo(x - S * .09, y + S * .38); } g.stroke(); }
    if (V.sky === 'wind' && gust > .02) { g.strokeStyle = `rgba(255,255,255,${.75 * gust})`; for (let i = 0; i < 20; i++) { const u = (t * (.9 + rnd(i)) + rnd(i + 50)) % 1, x = W * (1.15 - u * 1.4), y = H * (.12 + .7 * rnd(i + 9)), l = S * (1 + 2 * rnd(i)); g.lineWidth = Math.max(1, S * (.02 + .03 * rnd(i + 3))); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .5, y - S * .15, x + l, y); g.stroke(); } g.fillStyle = `rgba(150,180,70,${gust})`; for (let i = 0; i < 9; i++) { const u = (t * (.7 + .5 * rnd(i)) + rnd(i + 80)) % 1; g.save(); g.translate(W * (1.1 - u * 1.3), H * (.2 + .55 * rnd(i + 19)) + Math.sin(t * 5 + i) * S * .3); g.rotate(t * 6 + i); g.beginPath(); g.ellipse(0, 0, S * .1, S * .045, 0, 0, TAU); g.fill(); g.restore(); } }
  }

  // ---------- 바위와 쇠: 모서리마다 빛을 다르게 받아 깎인 덩어리로 보여요 ----------
  /** p: 꼭짓점(시계 방향), col 색, o: { rim 뒤쪽 빛 색, in 안쪽 면 크기, hi 밝기, seed } */
  function chunk(g, p, col, o) {
    o = o || {}; const n = p.length / 2; let cx = 0, cy = 0, sz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2] / n; cy += p[i * 2 + 1] / n; } for (let i = 0; i < n; i++) sz = Math.max(sz, Math.hypot(p[i * 2] - cx, p[i * 2 + 1] - cy)); const k = o.in || .62, q = []; for (let i = 0; i < n; i++) q.push(mix(cx, p[i * 2], k) - sz * .07, mix(cy, p[i * 2 + 1], k) - sz * .09);
    const lo = mixC(col, [10, 6, 24], .68), hi = mixC(col, [236, 232, 255], o.hi == null ? .42 : o.hi), rim = o.rim; poly(g, p); g.lineJoin = 'round'; g.lineWidth = .07; g.strokeStyle = 'rgb(9,8,18)'; g.stroke(); g.fillStyle = rgb(lo); g.fill();
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], ay = p[i * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1]; let nx = by - ay, ny = ax - bx; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d; if (nx * ((ax + bx) / 2 - cx) + ny * ((ay + by) / 2 - cy) < 0) { nx = -nx; ny = -ny; } const f = clamp(.5 + .5 * (nx * -.5 + ny * -.86), 0, 1), e = f * f; let c2 = mixC(lo, hi, e); if (rim && nx > .15) c2 = mixC(c2, rim, nx * .62); g.fillStyle = rgb(c2); poly(g, [ax, ay, bx, by, q[j * 2], q[j * 2 + 1], q[i * 2], q[i * 2 + 1]]); g.fill(); }
    poly(g, q); const gr = g.createLinearGradient(cx - sz * .5, cy - sz * .6, cx + sz * .5, cy + sz * .6); gr.addColorStop(0, rgb(mixC(col, hi, .42))); gr.addColorStop(1, rgb(mixC(col, lo, .5))); g.fillStyle = gr; g.fill(); g.lineWidth = .012; g.strokeStyle = rgb(hi, .5); g.stroke();
    if (o.seed != null) { g.save(); g.clip(); g.strokeStyle = rgb(lo, .75); g.lineWidth = .022; for (let i = 0; i < 3; i++) { const a = rnd(o.seed + i) * 6.28, x = cx + Math.cos(a) * sz * .4, y = cy + Math.sin(a) * sz * .4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(o.seed + i + 9) - .5) * sz * .7, y + rnd(o.seed + i + 5) * sz * .45); g.lineTo(x + (rnd(o.seed + i + 19) - .5) * sz * .9, y + rnd(o.seed + i + 25) * sz * .8); g.stroke(); } g.restore(); }
  }
  const boulder = (cx, cy, rx, ry, n, seed) => { const p = []; for (let i = 0; i < n; i++) { const a = -Math.PI * .8 + (i + (rnd(seed + i) - .5) * .5) * TAU / n, q = .86 + .24 * rnd(seed + i * 3 + 1); p.push(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); } return p; };
  const lighter = (g, f) => { const c = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = c; };
  const halo = (g, x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgb(c, a)); gr.addColorStop(.4, rgb(c, a * .35)); gr.addColorStop(1, rgb(c, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  /** 빛나는 금 */
  function seam(g, p, w, c, a) { const ln = () => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,4,14,.9)'; g.lineWidth = w * 1.9; ln(); lighter(g, () => { g.strokeStyle = rgb(c, .22 * a); g.lineWidth = w * 5; ln(); g.strokeStyle = rgb(c, .9 * a); g.lineWidth = w * 1.1; ln(); g.strokeStyle = rgb(mixC(c, WHITE, .8), a); g.lineWidth = w * .4; ln(); }); }
  function chain(g, p, r, c) { let L = 0; const S2 = []; for (let i = 2; i < p.length; i += 2) { const d = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); S2.push(d); L += d; } const n = Math.max(1, Math.round(L / (r * 1.5))); for (let q = 0; q <= n; q++) { let d = L * q / n, i = 0; while (i < S2.length - 1 && d > S2[i]) { d -= S2[i]; i++; } const u = clamp(d / (S2[i] || 1), 0, 1), x = mix(p[i * 2], p[i * 2 + 2], u), y = mix(p[i * 2 + 1], p[i * 2 + 3], u), a = Math.atan2(p[i * 2 + 3] - p[i * 2 + 1], p[i * 2 + 2] - p[i * 2]); g.save(); g.translate(x, y); g.rotate(a); const w = q % 2 ? r * .5 : r * .16; for (const [lw, cc] of [[r * .52, 'rgb(8,8,16)'], [r * .3, rgb(mixC(c, BLACK, .25))], [r * .1, rgb(mixC(c, WHITE, .5))]]) { g.lineWidth = lw; g.strokeStyle = cc; g.beginPath(); g.ellipse(0, lw < r * .2 ? -r * .06 : 0, r, w, 0, 0, TAU); g.stroke(); } g.restore(); } }

  /** 무쇠 자물쇠. 열쇠 구멍에서 빛이 나요 (가운데가 몸통 가운데, r = 폭의 반) */
  function lock(g, r, c, dim) {
    g.save(); g.scale(r, r); g.lineCap = 'round'; for (const [w, cc] of [[.44, 'rgb(8,8,16)'], [.3, 'rgb(112,118,140)'], [.1, 'rgb(212,218,236)']]) { g.lineWidth = w; g.strokeStyle = cc; g.beginPath(); g.moveTo(-.55, -.5); g.lineTo(-.55, -.95); g.arc(0, -.95, .55, Math.PI, 0); g.lineTo(.55, -.5); g.stroke(); }
    const ir = mixC([70, 72, 92], c, .34); chunk(g, [-.95, -.5, -.75, -.66, .75, -.66, .95, -.5, .95, .6, .62, .95, -.62, .95, -.95, .6], ir, { in: .78, hi: .5 }); for (const [x, y] of [[-.68, -.4], [.68, -.4], [-.6, .68], [.6, .68]]) { circ(g, x, y, .08); g.fillStyle = 'rgb(190,196,216)'; g.fill(); }
    if (!dim) lighter(g, () => halo(g, 0, .1, 1.3, c, .75)); g.fillStyle = dim ? 'rgb(14,12,24)' : rgb(mixC(c, WHITE, .72)); circ(g, 0, -.04, .22); g.fill(); poly(g, [-.1, .05, .1, .05, .18, .5, -.18, .5]); g.fill(); g.restore();
  }
  function key(g, r, c) {
    g.save(); g.scale(r, r); const P1 = [-.16, -.15, .16, -.15, .16, .92, .0, 1.12, -.16, .92], dk = mixC(c, BLACK, .4); for (const y of [.42, .72]) chunk(g, [.1, y - .1, .5, y - .1, .56, y, .5, y + .12, .1, y + .12], c, { hi: .7, in: .6 }); chunk(g, P1, c, { hi: .7, in: .5 }); const ring = [], m = 8; for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + (i + .5) * TAU / m; ring.push(Math.cos(a) * .58, -.62 + Math.sin(a) * .58); } chunk(g, ring, c, { hi: .75, in: .74 }); circ(g, -.02, -.65, .26); g.fillStyle = rgb(dk); g.fill(); g.lineWidth = .05; g.strokeStyle = 'rgb(9,8,18)'; g.stroke(); emblem(g, 'bolt', -.02, -.65, .17, rgb(mixC(c, WHITE, .7))); g.restore();
  }
  function rock(g, r, a) { g.save(); g.rotate(a || 0); chunk(g, boulder(0, 0, r, r * .95, 8, 31), [120, 116, 142], { seed: 7, rim: [190, 90, 255] }); g.restore(); lighter(g, () => halo(g, 0, 0, r * 1.9, [176, 80, 255], .3)); }

  /** 방어막: 육각형 무늬. s 0~1 */
  function shield(g, t, s) { if (!(s > .02)) return; const cx = -.1, cy = -2.7; g.save(); lighter(g, () => { const gr = g.createRadialGradient(cx, cy, 1.6, cx, cy, 3.1); gr.addColorStop(0, 'rgba(60,140,255,0)'); gr.addColorStop(.86, `rgba(70,170,255,${.3 * s})`); gr.addColorStop(1, 'rgba(70,170,255,0)'); g.fillStyle = gr; circ(g, cx, cy, 3.1); g.fill(); g.save(); circ(g, cx, cy, 2.9); g.clip(); g.lineWidth = .03; for (let r = -6; r <= 6; r++) for (let q = -5; q <= 5; q++) { const x = cx + (q + (r & 1) * .5) * .98, y = cy + r * .85, d = Math.hypot(x - cx, y - cy); if (d > 3.2) continue; g.strokeStyle = `rgba(150,214,255,${s * clamp((d - .6) / 2.6, 0, 1) * (.35 + .4 * Math.max(0, Math.sin(t * 3 - d * 2 + q)))})`; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * .55, y + Math.sin(a) * .55); } g.stroke(); } g.restore(); g.strokeStyle = `rgba(170,224,255,${.9 * s})`; g.lineWidth = .05; circ(g, cx, cy, 2.95); g.stroke(); }); g.restore(); }

  // ---------- 보스 1: 바위 군주 그라논 (1 = 1m, 발이 y 0, 왼쪽을 봐요. 키는 5.3m쯤) ----------
  /** o: t, hp 0~1, hit 0~1 맞은 순간, shield 0~1, stun, throwing 0~1, good(깨어남 0~1), roar 0~1, sleep 0~1 */
  function stoneGiant(g, o) {
    const t = o.t, gd = clamp(o.good || 0, 0, 1), hit = o.hit || 0, st = o.stun ? 1 : 0, sl = o.sleep ? 1 : 0, ro = o.roar || 0, hp = o.hp == null ? 1 : o.hp, dm = 1 - hp, br = Math.sin(t * (sl ? .9 : 1.7)), en = mixC([186, 74, 255], [90, 236, 220], gd), eye = mixC([255, 62, 150], [130, 244, 255], gd), rim = mixC([196, 84, 240], [255, 226, 160], gd), base = mixC(mixC([96, 94, 122], [142, 146, 156], gd), WHITE, hit * .7), dk = mixC(base, [30, 22, 54], .36), ck = (p, c, s, h) => chunk(g, p, c || base, { rim, seed: s, hi: h }), pw = (sl ? .35 : 1) * (.75 + .25 * Math.sin(t * 4)) * (st ? .55 : 1);
    g.save(); g.translate(hit * .28 + (ro ? Math.sin(t * 50) * .03 * ro : 0), 0); const low = .5 * sl + .35 * st, ty = low + br * .035, th = o.throwing || 0;
    const leg = (x, s, c) => { ck(boulder(x * .92, -1.38 + low * .45, .5, .5, 7, s), c, s); ck([x - .42, -1.05 + low * .3, x + .36, -1.1 + low * .3, x + .46, -.5, x + .3, -.2, x - .36, -.2, x - .5, -.55], c, s + 1); ck([x - .78, -.12, x - .62, -.38, x - .1, -.46, x + .42, -.36, x + .5, 0, x - .74, 0], c, s + 2); };
    leg(.85, 11, dk);
    // 먼 쪽 팔
    const arm = (sx, sy, r, big, s, c, hold) => { g.save(); g.translate(sx, sy); g.rotate(r); ck([-.42 * big, .2, .4 * big, .12, .46 * big, .95, -.38 * big, 1.05], c, s); seam(g, [-.3 * big, 1.06, .0, 1.12, .36 * big, 1.0], .045, en, pw); g.rotate(r * .15 + (hold ? -.25 * hold : .12)); ck([-.5 * big, 1.12, .44 * big, 1.02, .68 * big, 1.5, .6 * big, 2.1, -.48 * big, 2.2, -.7 * big, 1.65], c, s + 1); ck([-.72 * big, 1.5, -.95 * big, 1.25, -.6 * big, 1.9], c, s + 5); ck(boulder(0, 2.52, .6 * big, .46 * big, 8, s + 2), c, s + 2); for (let i = 0; i < 3; i++) ck(boulder(-.42 * big + i * .36 * big, 2.86, .22 * big, .24 * big, 6, s + 20 + i), c); seam(g, [-.1, 1.35, -.2, 1.62, .06, 1.78, -.04, 2.02], .05, en, pw); if (hold > .2) { g.save(); g.translate(0, 3.5); rock(g, .62 * hold, t); g.restore(); } g.restore(); };
    g.save(); g.translate(0, ty); arm(1.62, -3.95, -.16 + br * .03 - ro * .5 - .1 * sl, .86, 40, dk, 0); g.restore();
    leg(-.8, 17, base);
    // 등에 솟은 돌기둥
    g.save(); g.translate(0, ty); for (const [x, y, a, h, w, s] of [[1.35, -4.0, .62, 1.15, .34, 61], [.72, -4.3, .3, 1.5, .36, 62], [.05, -4.35, .02, 1.25, .34, 63], [-.95, -4.2, -.42, 1.1, .32, 64]]) { g.save(); g.translate(x, y); g.rotate(a); ck([-w, .3, -w * .8, -h * .55, -.06, -h, w * .55, -h * .62, w, .3], mixC(dk, base, .4), s); g.restore(); }
    // 몸통: 뒤에서 새어 나오는 빛, 배, 가슴 판 여러 장
    lighter(g, () => halo(g, 0, -3.0, 2.5, en, (.28 + .3 * dm) * pw)); ck(boulder(.03, -1.78, .92, .42, 8, 71), dk, 71); ck([-.82, -2.0, -.9, -2.5, .0, -2.72, .95, -2.5, .86, -1.98, .05, -1.8], base, 72); seam(g, [-.85, -2.56, -.2, -2.66, .4, -2.62, .95, -2.5], .055, en, pw);
    ck([-1.05, -2.62, -1.72, -3.3, -1.62, -4.05, -.8, -4.42, .5, -4.5, 1.5, -4.2, 1.82, -3.4, 1.2, -2.6, .1, -2.42], dk, 73); ck([-1.1, -2.78, -1.58, -3.35, -1.45, -3.98, -.55, -4.05, -.2, -3.3, -.42, -2.62], base, 74, .5); ck([1.12, -2.76, 1.68, -3.4, 1.42, -4.02, .42, -4.12, .1, -3.3, .36, -2.6], mixC(base, dk, .4), 75); ck([-.58, -4.06, .44, -4.12, .1, -3.4, -.2, -3.38], dk, 76);
    seam(g, [-.34, -2.5, -.22, -3.28, -.56, -3.98], .05, en, pw); seam(g, [.3, -2.5, .1, -3.3, .44, -4.02], .05, en, pw);
    if (gd < .97) { const a = pw * (1 - gd); if (dm > .12) seam(g, [-1.5, -3.5, -1.1, -3.35, -1.15, -3.05, -.8, -2.9], .05, en, a); if (dm > .3) seam(g, [1.55, -3.6, 1.15, -3.45, 1.1, -3.1, .75, -2.95], .055, en, a); if (dm > .5) seam(g, [-.9, -3.95, -.95, -3.6, -.6, -3.4], .06, en, a); if (dm > .7) seam(g, [.95, -4.0, .8, -3.7, .5, -3.6], .06, en, a); if (dm > .85) seam(g, [-.6, -2.4, -.3, -2.2, -.4, -1.95, .1, -1.85], .07, en, a); }
    // 가슴의 자물쇠와 쇠사슬, 깨어나면 번개 모양 심장
    if (gd < .5) { const q = 1 - gd * 2; chain(g, [-1.5, -3.95, -.75, -3.45, 0, -3.1], .1, [118, 122, 146]); chain(g, [1.45, -4.0, .75, -3.5, 0, -3.1], .1, [118, 122, 146]); chain(g, [-1.1, -2.5, -.5, -2.8, 0, -3.1], .1, [118, 122, 146]); chain(g, [1.15, -2.5, .55, -2.8, 0, -3.1], .1, [118, 122, 146]); g.save(); g.translate(0, -3.08); g.scale(q, q); lock(g, .46, [196, 84, 255], sl); g.restore(); } else { lighter(g, () => halo(g, 0, -3.1, 1.3, en, .8 * gd)); ck(boulder(0, -3.1, .4, .44, 6, 88), mixC(en, WHITE, .3), null, .9); emblem(g, 'bolt', 0, -3.12, .24, 'rgb(20,60,70)'); }
    // 머리: 낮게 숙인 투구 같은 얼굴
    g.save(); g.translate(-.5 + .05 * st, -4.42 + .3 * sl + .28 * st - ro * .12); g.rotate(-.1 * ro - .22 * sl - .2 * st + br * .012); for (const [sg, s] of [[1, 81], [-1, 82]]) { const hx = sg > 0 ? .36 : -.42; ck([hx - .17, -.28, hx + sg * .3 - .1, -.62, hx + sg * .5, -1.12, hx + sg * .62, -.62, hx + .2, -.2], mixC(base, [226, 220, 210], .3), s, .6); }
    const jaw = .1 + .2 * ro; ck([-.5, .18 + jaw, -.32, .5 + jaw, .18, .54 + jaw, .44, .2 + jaw], dk, 83); if (ro > .05 || !sl) { poly(g, [-.5, .12, .42, .12, .36, .28 + jaw, -.38, .28 + jaw]); g.fillStyle = 'rgb(10,6,20)'; g.fill(); if (ro > .05) lighter(g, () => halo(g, -.05, .25, .7, eye, .7 * ro)); g.fillStyle = rgb(mixC(base, WHITE, .35)); for (let i = 0; i < 5; i++) { const x = -.42 + i * .18; poly(g, [x, .12, x + .14, .12, x + .07, .25]); g.fill(); } }
    ck([-.62, -.1, -.5, -.42, .0, -.58, .46, -.42, .56, -.05, .44, .18, -.04, .14, -.5, .2], base, 84, .5); poly(g, [-.52, -.12, -.04, -.02, .42, -.13, .36, .04, .06, .08, -.1, .08, -.46, .05]); g.fillStyle = 'rgb(8,5,18)'; g.fill();
    if (!sl) { const hh = mix(1, .35, st) * (t % 4.1 < .1 ? .15 : 1); lighter(g, () => { halo(g, -.3, -.01, .42, eye, .9); halo(g, .24, -.02, .38, eye, .8); }); g.fillStyle = rgb(mixC(eye, WHITE, .55)); poly(g, [-.44, -.06 * hh, -.14, .01, -.18, .055 * hh, -.4, .035 * hh]); g.fill(); poly(g, [.1, .01, .36, -.07 * hh, .33, .035 * hh, .14, .055 * hh]); g.fill(); } else { g.strokeStyle = rgb(eye, .5); g.lineWidth = .03; g.beginPath(); g.moveTo(-.42, .02); g.lineTo(-.16, .035); g.moveTo(.12, .035); g.lineTo(.34, .02); g.stroke(); }
    ck([-.66, -.14, -.44, -.36, -.02, -.24, .4, -.38, .58, -.12, .1, -.02, -.1, -.02], mixC(base, WHITE, .1), 85, .6); g.restore();
    // 가까운 어깨: 부서진 고속도로 조각을 걸쳤어요
    arm(-1.72, -4.0, .16 - br * .03 + ro * .55 + th * 2.35 + .12 * sl, 1, 50, base, th); ck(boulder(-1.72, -4.02, .78, .56, 8, 91), base, 91, .5); g.save(); g.translate(-1.78, -4.3); g.rotate(-.34); ck([-.85, .1, -.95, -.18, -.2, -.34, .85, -.26, .98, .02, .8, .16], mixC([58, 60, 76], WHITE, hit * .6), 92, .3); g.strokeStyle = 'rgb(236,238,246)'; g.lineWidth = .05; g.setLineDash([.26, .18]); g.beginPath(); g.moveTo(-.78, -.07); g.lineTo(.82, -.1); g.stroke(); g.setLineDash([]); g.restore();
    if (gd > .3) { g.globalAlpha = (gd - .3) / .7; for (let i = 0; i < 26; i++) { const a = [[-2.3, -4.4], [-1.3, -4.55], [.6, -4.55], [1.3, -4.25], [-.9, -2.65], [1.0, -1.3], [-1.1, -.5]][i % 7]; g.fillStyle = i % 3 ? 'rgb(104,176,92)' : 'rgb(150,212,112)'; circ(g, a[0] + (rnd(i) - .5) * .7, a[1] + (rnd(i + 40) - .5) * .18, .05 + .07 * rnd(i + 9)); g.fill(); } g.globalAlpha = 1; }
    g.restore();
    // 떠다니는 돌조각과 불티
    if (gd < .9 && !sl) for (let i = 0; i < 7; i++) { const a = t * .5 + i * .9, x = Math.cos(a) * (2.5 + .3 * (i % 3)), y = -2.6 + Math.sin(a * 1.3 + i) * 1.9; g.save(); g.translate(x, y); g.rotate(a * 2); chunk(g, boulder(0, 0, .11 + .05 * (i % 2), .1, 5, i + 3), dk, { rim }); g.restore(); }
    shield(g, t, o.shield);
    g.restore();
  }

  // ---------- 잠금의 왕 락시온: 쇠사슬 망토를 두른 빈 갑옷 (발이 y 0, 키 6m쯤) ----------
  function lockKing(g, o) {
    const t = o.t, en = [214, 80, 255], ir = [66, 62, 92], rim = [226, 120, 255], ck = (p, c, h) => chunk(g, p, c || ir, { rim, hi: h == null ? .4 : h }), b = Math.sin(t * 1.4) * .05; lighter(g, () => halo(g, 0, -3.6, 4.6, en, .4));
    // 망토
    const N = 13; g.beginPath(); g.moveTo(-1.2, -4.5); g.bezierCurveTo(-2.3, -3.6, -2.5, -1.6, -3.1, -.2); for (let i = 0; i <= N; i++) { const u = i / N, x = mix(-3.1, 3.1, u); g.lineTo(x, (i % 2 ? .05 : -.42) + Math.sin(t * 2 + i) * .06); } g.bezierCurveTo(2.5, -1.6, 2.3, -3.6, 1.2, -4.5); g.closePath(); const cg = g.createLinearGradient(-3, 0, 3, 0); cg.addColorStop(0, 'rgb(18,10,34)'); cg.addColorStop(.35, 'rgb(62,26,98)'); cg.addColorStop(.5, 'rgb(20,12,38)'); cg.addColorStop(.68, 'rgb(74,30,116)'); cg.addColorStop(1, 'rgb(22,12,40)'); g.fillStyle = cg; g.fill(); g.strokeStyle = 'rgb(206,110,255)'; g.lineWidth = .035; g.stroke(); g.strokeStyle = 'rgba(8,4,18,.7)'; g.lineWidth = .07; for (const q of [-.62, -.34, .3, .6]) { g.beginPath(); g.moveTo(q * 1.5, -4.2); g.quadraticCurveTo(q * 3, -2, q * 4.4, -.2); g.stroke(); }
    g.translate(0, b); ck([-.7, -1.1, .7, -1.1, .52, -2.4, -.52, -2.4]); ck([-.95, -2.35, .95, -2.35, 1.3, -3.6, .9, -4.35, -.9, -4.35, -1.3, -3.6], null, .5); ck([-.72, -2.6, 0, -2.45, .72, -2.6, .86, -3.5, 0, -3.95, -.86, -3.5], [92, 84, 124], .5); for (const s of [-1, 1]) { const m = p => { const r = []; for (let i = 0; i < p.length; i += 2) r.push(p[i] * s, p[i + 1]); return r; }; ck(m([1.05, -4.55, 1.9, -4.5, 2.3, -3.95, 1.95, -3.6, 1.0, -3.7])); ck(m([1.3, -4.45, 1.7, -5.35, 1.85, -4.45]), [120, 108, 156], .6); ck(m([1.85, -4.35, 2.5, -4.95, 2.2, -4.05]), [120, 108, 156], .6); ck(m([1.55, -3.6, 2.15, -3.7, 2.35, -2.6, 1.8, -2.5])); ck(m([1.75, -2.5, 2.4, -2.6, 2.5, -1.9, 2.1, -1.55, 1.75, -1.8]), [88, 80, 120]); }
    g.save(); g.translate(0, -3.15); lock(g, .5, en); g.restore(); chain(g, [-1.9, -3.9, -1.0, -3.4, -.45, -3.1], .12, [130, 126, 160]); chain(g, [1.9, -3.9, 1.0, -3.4, .45, -3.1], .12, [130, 126, 160]);
    // 투구와 왕관, 얼굴은 열쇠 구멍 하나
    ck([-.5, -4.3, -.66, -5.05, -.42, -5.6, .42, -5.6, .66, -5.05, .5, -4.3, 0, -4.1], [78, 72, 108], .55); for (const [x, h] of [[-.52, .62], [-.27, .9], [0, 1.25], [.27, .9], [.52, .62]]) ck([x - .13, -5.5, x - .05, -5.5 - h * .7, x, -5.5 - h, x + .05, -5.5 - h * .7, x + .13, -5.5], [176, 150, 96], .8); ck([-.64, -5.38, .64, -5.38, .6, -5.62, -.6, -5.62], [176, 150, 96], .8); lighter(g, () => halo(g, 0, -4.9, 1.2, [255, 70, 170], .95)); g.fillStyle = 'rgb(255,214,240)'; circ(g, 0, -5.0, .16); g.fill(); poly(g, [-.07, -4.92, .07, -4.92, .15, -4.5, -.15, -4.5]); g.fill();
    for (let i = 0; i < 4; i++) { const a = t * .35 + i * TAU / 4, x = Math.cos(a) * 3.3, y = -3.4 + Math.sin(a) * 1.1; g.save(); g.translate(x, y); g.rotate(Math.sin(a) * .3); g.scale(.7 + .2 * Math.sin(a), .7 + .2 * Math.sin(a)); lock(g, .36, en); g.restore(); } g.translate(0, -b);
  }
  /** 부하: 쇠사슬을 끌고 떠다니는 자물쇠 */
  function minion(g, o) { const t = o.t; g.save(); g.translate(0, Math.sin(t * 2.4) * .1); g.rotate(Math.sin(t * 1.7) * .1); for (const s of [-1, 1]) chain(g, [s * .2, .35, s * (.32 + .05 * Math.sin(t * 3 + s)), .75, s * (.2 + .14 * Math.sin(t * 3 + s + 1)), 1.1], .075, [110, 112, 140]); lock(g, .42, [255, 70, 150]); g.restore(); }
  /** 우리 창살. part 0 = 뒤, 1 = 앞. open 0~1이면 열려요 (폭 w, 높이 h, 바닥이 y 0) */
  function cage(g, w, h, part, open) {
    const a = 1 - (open || 0), n = Math.max(4, Math.round(w / .55)); g.save(); g.globalAlpha *= a; g.lineCap = 'butt'; if (!part) { const gr = g.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, 'rgba(60,20,100,.75)'); gr.addColorStop(1, 'rgba(14,8,30,.85)'); g.fillStyle = gr; g.fillRect(-w / 2, -h, w, h); }
    for (let i = 0; i <= n; i++) { const x = -w / 2 + .06 + (w - .12) * i / n; for (const [lw, c, d] of [[.11, 'rgb(8,8,16)', 0], [.07, part ? 'rgb(112,112,140)' : 'rgb(50,46,74)', 0], [.018, part ? 'rgb(206,206,230)' : 'rgb(80,74,112)', -.014]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + d, -h); g.stroke(); } }
    if (part) { for (const y of [.02, -h]) chunk(g, [-w / 2 - .14, y - .12, w / 2 + .14, y - .12, w / 2 + .1, y + .12, -w / 2 - .1, y + .12], [84, 82, 112], { in: .9 }); g.translate(0, -.34); lock(g, .24, [255, 80, 160]); } g.restore();
  }
  window.DaeseKingdomArt = { now, kit, skyOf, shield, limb, chunk, boulder, seam, chain, halo, lighter, minion, cage, clamp, mix, smooth, rgb, mixC, rr, poly, circ, rnd, TAU, ROLES, emblem, hero, ground, scenery, track, weather, BAND, SKY, stoneGiant, rock, lock, key, lockKing };
})();
