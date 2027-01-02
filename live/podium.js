/* 시상대: 경기가 끝나면 1·2·3위가 시상대에 서서 메달을 받고, 같이 달린 아이들이 모두 옆에서 손뼉을 쳐요 (race.js가 불러요)
   - 메달은 3위, 2위, 1위 차례로 걸어 줘요. 마지막에는 모두 같이 손을 들어요
   - 메달을 못 받은 아이는 순위를 안 적고, 그 아이가 잘한 것 하나를 적어요. 서는 차례도 순위가 아니라 달린 자리 차례예요
   - 색은 rgb()로만 적어요 (다른 팀 화면을 만들 때 분홍만 그 팀 색으로 바뀌게) */
(() => {
  'use strict';
  const D = window.DaeseRider, { rgb, mixC, rr, PAL, tube, crown, topMark, helMark, star, lum } = D;
  const OUT = 'rgb(10,10,16)', LW = .024, WHITE = [255, 255, 255], BLACK = [0, 0, 0], FACE = [238, 190, 152];
  const METAL = { 1: [255, 205, 60], 2: [206, 214, 228], 3: [222, 142, 84] }, NAME = { 1: '금메달', 2: '은메달', 3: '동메달' };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const NUM = '"Barlow Condensed","Noto Sans KR",sans-serif', HAN = '"Black Han Sans","Noto Sans KR",sans-serif';

  /** 두 토막 팔: 어깨에서 손까지, 팔꿈치는 바깥쪽 아래로 */
  function arm(g, sx, sy, hx, hy, la, lb, sd, W, cc, pat, pcol, glove) {
    let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || .001; const m = la + lb - .004; if (d > m) { dx *= m / d; dy *= m / d; d = m; hx = sx + dx; hy = sy + dy; }
    const a = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - a * a)), mx = sx + dx / d * a, my = sy + dy / d * a, nx = -dy / d * h, ny = dx / d * h;
    const f = (nx * sd + ny * .35) >= 0 ? 1 : -1, ex = mx + nx * f, ey = my + ny * f;
    tube(g, sx, sy, ex, ey, .078 * W, .062 * W, cc, pat, pcol); tube(g, ex, ey, hx, hy, .06 * W, .046 * W, cc, pat === '|' ? pat : null, pcol, .06);
    tube(g, mix(ex, hx, .78), mix(ey, hy, .78), hx, hy, .05 * W, .056 * W, glove); return [ex, ey, hx, hy];
  }
  /** 몸의 자리: 발바닥이 0, 위로 갈수록 작아져요 */
  const body = h => { const H = h || 1; return { H, HW: 1 + (H - 1) * .6, hip: -.8 * H, sh: -1.2 * H, k: .92 * (1 + (H - 1) * .25) }; };
  const headTop = h => { const b = body(h); return b.sh - .06 * b.H - .42 * b.k; };

  /** 메달과 목줄. (x, y)는 목 뒤, r은 사람 크기, w는 목줄 벌린 너비(거는 동안 헬멧을 지나가게 벌려요) */
  function medal(g, x, y, r, n, w) {
    g.save(); g.translate(x, y); g.scale(r, r); g.lineJoin = g.lineCap = 'round'; const c = METAL[n];
    w = w || .125; for (const [lw, col] of [[.075, OUT], [.05, 'rgb(255,61,154)'], [.014, 'rgb(255,255,255)']]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, .29); g.lineTo(w, 0); g.stroke(); }
    const gr = g.createLinearGradient(-.09, .27, .09, .45); gr.addColorStop(0, rgb(mixC(c, WHITE, .65))); gr.addColorStop(.45, rgb(c)); gr.addColorStop(1, rgb(mixC(c, BLACK, .3)));
    g.beginPath(); g.arc(0, .36, .1, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = .02; g.strokeStyle = OUT; g.stroke();
    g.beginPath(); g.arc(0, .36, .074, 0, 7); g.lineWidth = .01; g.strokeStyle = rgb(mixC(c, BLACK, .35)); g.stroke();
    star(g, 0, .36, .052); g.fillStyle = rgb(mixC(c, BLACK, .42)); g.fill(); g.restore();
  }

  /** 앞을 보고 선 아이. look 옷, h 키, up 손들기 0~1, clap 손뼉(초), med 걸린 메달 */
  function stand(g, o) {
    const L = o.look, c = k => PAL[L[k]][1], { H, HW, hip, sh, k } = body(o.h), pan = c('pan'), pc = c('pc'), slv = c('sl'), SC = c('slc'), GL = L.glv === 10 ? [30, 30, 38] : c('glv'), up = o.up || 0, hop = o.hop || 0, [wM, wT, wG, wS] = D.wearOf(L), DK = [26, 27, 34];   // w*: 산 옷가지 등급
    g.save(); g.lineCap = g.lineJoin = 'round'; g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(0, 0, .26 * HW * (1 - hop), .045, 0, 0, 7); g.fill(); g.translate(0, -hop);
    const PB = L.pp === 2 ? [[.24, .042], [.44, .042]] : L.pp === 3 ? [[.1, .048], [.36, .048], [.62, .048], [.88, .048]] : L.pp === 4 ? [[.12, .085]] : null;
    for (const sd of [-1, 1]) {
      const cc = L.pp === 5 && sd > 0 ? pc : pan, kx = sd * .112 * HW, ky = hip * .53, ax = sd * .118 * HW;
      tube(g, sd * .088 * HW, hip + .02, kx, ky, .098 * HW, .072 * HW, cc, L.pp === 1 ? sd * .6 : null, pc, .06); tube(g, kx, ky, ax, -.1, .07 * HW, .05 * HW, cc, L.pp === 1 ? sd * .6 : PB, pc);
      const S = c('sho'); rr(g, ax - .068, -.105, .136, .1, .045); g.lineWidth = LW * 1.6; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(S); g.fill(); rr(g, ax - .068, -.035, .136, .035, .014); g.fillStyle = rgb(c('shc')); g.fill();   // 신발 앞코와 밑창
      g.strokeStyle = rgb(c('shc')); g.lineWidth = .013; g.beginPath(); g.moveTo(ax - .03, -.082); g.lineTo(ax + .03, -.082); g.stroke();
      if (wS) { const C = D.trim(S, c('shc')); if (wS > 1) { rr(g, ax - .05, -.1, .1, .05, .02); g.fillStyle = rgb(wS === 3 ? DK : C); g.fill(); } g.beginPath(); g.moveTo(ax - (wS > 1 ? .05 : .036), wS === 3 ? -.03 : -.066); g.lineTo(ax + (wS > 1 ? .05 : .036), wS === 3 ? -.03 : -.066); if (wS === 3) { g.moveTo(ax - .03, -.078); g.lineTo(ax + .03, -.078); D.glowLine(g, .018, D.trim(DK, c('shc'))); } else { g.lineWidth = .022; g.strokeStyle = wS === 1 ? rgb(C) : lum(C) > .8 ? 'rgb(60,64,78)' : 'rgb(246,249,255)'; g.stroke(); } }
    }
    g.save(); g.translate(0, hip); g.scale(HW, H); g.translate(0, .98);
    { const gr = g.createLinearGradient(-.18, 0, .18, 0), P5 = L.pp === 5 ? pc : pan; gr.addColorStop(0, rgb(mixC(pan, BLACK, .34))); gr.addColorStop(.3, rgb(mixC(pan, WHITE, .08))); gr.addColorStop(.49, rgb(mixC(pan, BLACK, .08))); gr.addColorStop(.51, rgb(mixC(P5, BLACK, .08))); gr.addColorStop(1, rgb(mixC(P5, BLACK, .4)));
      g.beginPath(); g.moveTo(-.15, -1.1); g.bezierCurveTo(-.2, -1.02, -.2, -.94, -.17, -.9); g.quadraticCurveTo(0, -.86, .17, -.9); g.bezierCurveTo(.2, -.94, .2, -1.02, .15, -1.1); g.closePath(); g.lineWidth = LW * 2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = gr; g.fill(); }
    const torso = () => { g.beginPath(); g.moveTo(-.17, -1.02); g.bezierCurveTo(-.18, -1.14, -.25, -1.24, -.262, -1.345); g.bezierCurveTo(-.262, -1.43, -.17, -1.462, -.08, -1.475); g.lineTo(.08, -1.475); g.bezierCurveTo(.17, -1.462, .262, -1.43, .262, -1.345); g.bezierCurveTo(.25, -1.24, .18, -1.14, .17, -1.02); g.quadraticCurveTo(0, -.975, -.17, -1.02); g.closePath(); };
    torso(); g.lineWidth = LW * 2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(c('top')); g.fill(); g.save(); torso(); g.clip(); g.fillStyle = rgb(c('tc')); topMark(g, L.tp, clamp(HW / H, 1, 1.4)); D.wearTop(g, wT, c('top'), c('tc'));
    { const gr = g.createLinearGradient(-.27, 0, .27, 0); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(.26, 'rgba(0,0,0,0)'); gr.addColorStop(.38, 'rgba(255,255,255,.1)'); gr.addColorStop(.72, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.38)'); g.fillStyle = gr; g.fillRect(-.3, -1.5, .6, .56); g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(0, -1.465, .17, .06, 0, 0, 7); g.fill(); } D.wearTop(g, wT, c('top'), c('tc'), true);
    g.restore(); g.restore();
    if (o.med) medal(g, 0, sh - .05 * H, .55 + .45 * H, o.med);
    // 팔: 내리기, 손뼉, 들기 사이를 부드럽게
    const SB = L.slp === 1 ? [[.5, .06]] : L.slp === 2 ? [[.3, .035], [.62, .035]] : L.slp === 3 ? [[.3, .036], [.55, .036], [.8, .036], [1.05, .036]] : L.slp === 4 ? '|' : null;
    const cl = o.clap == null ? 0 : 1 - up, open = Math.abs(Math.sin((o.clap || 0) * 7)), wav = Math.sin((o.ph || 0) * 5) * .05 * up;
    for (const sd of [-1, 1]) {
      const sx = sd * .222 * HW, sy = sh + .005, hx = mix(mix(sd * .33 * HW, sd * (.03 + .11 * open), cl), sd * .42 * HW + wav, up), hy = mix(mix(hip + .11 * H, sh + .2 * H, cl), sh - .43 * H, up);
      const [ex, ey, px, py] = arm(g, sx, sy, hx, hy, .28 * H, .26 * H, sd, HW, slv, SB, SC, GL); D.wearCuff(g, wT, sx, sy, ex, ey, .86, .06 * HW, slv, c('tc')); D.wearCap(g, wT, sx, sy, ex, ey, .078 * HW, slv, c('tc')); D.wearCuff(g, wG, ex, ey, px, py, .74, .05 * HW, GL, GL);
    }
    // 헬멧 앞모습: 얼굴 자리를 열어서 웃는 눈이 보여요
    const hel = c('hel'), HT = rgb(c('hc')); g.save(); g.translate(0, sh - .06 * H + (o.bow || 0) * .05); g.scale(k, k); g.translate(0, 1.44);
    const hl = () => { g.beginPath(); g.moveTo(-.135, -1.46); g.bezierCurveTo(-.2, -1.5, -.215, -1.6, -.205, -1.68); g.bezierCurveTo(-.19, -1.82, -.09, -1.86, 0, -1.86); g.bezierCurveTo(.09, -1.86, .19, -1.82, .205, -1.68); g.bezierCurveTo(.215, -1.6, .2, -1.5, .135, -1.46); g.quadraticCurveTo(0, -1.405, -.135, -1.46); g.closePath(); };
    hl(); g.lineWidth = LW * 2.1; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(hel); g.fill(); g.save(); hl(); g.clip(); g.fillStyle = HT; helMark(g, L.hp); D.wearHel(g, wM, hel, c('hc'));
    { const gr = g.createRadialGradient(-.07, -1.76, .02, 0, -1.66, .26); gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(.35, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = gr; g.fillRect(-.24, -1.9, .48, .5); } D.wearHel(g, wM, hel, c('hc'), true); g.restore();
    rr(g, -.158, -1.722, .316, .15, .062); g.lineWidth = LW * 1.5; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(FACE); g.fill();
    g.fillStyle = 'rgba(0,0,0,.16)'; rr(g, -.158, -1.722, .316, .035, .03); g.fill(); g.fillStyle = 'rgba(255,120,120,.4)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * .112, -1.602, .026, .015, 0, 0, 7); g.fill(); }
    const blink = o.glad || ((o.ph || 0) % 3.4) < .13;
    for (const sd of [-1, 1]) if (blink) { g.lineWidth = .02; g.strokeStyle = OUT; g.beginPath(); g.arc(sd * .065, -1.625, .03, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } else { g.fillStyle = OUT; g.beginPath(); g.ellipse(sd * .065, -1.642, .02, .028, 0, 0, 7); g.fill(); g.fillStyle = 'rgb(255,255,255)'; g.beginPath(); g.arc(sd * .065 - .006, -1.653, .008, 0, 7); g.fill(); }
    g.lineWidth = .018; g.strokeStyle = 'rgba(0,0,0,.55)'; for (const x of [-.055, 0, .055]) { g.beginPath(); g.moveTo(x, -1.522); g.lineTo(x, -1.482); g.stroke(); }   // 턱 바람구멍
    g.beginPath(); g.moveTo(-.215, -1.722); g.lineTo(-.15, -1.838); g.quadraticCurveTo(0, -1.878, .15, -1.838); g.lineTo(.215, -1.722); g.quadraticCurveTo(0, -1.768, -.215, -1.722); g.closePath(); g.lineWidth = LW * 1.6; g.strokeStyle = OUT; g.stroke(); g.fillStyle = wM === 3 ? rgb(DK) : HT; g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-.1, -1.79, .2, .012);   // 챙
    if (wM) { g.beginPath(); if (wM === 1) { g.moveTo(-.1, -1.812); g.quadraticCurveTo(0, -1.836, .1, -1.812); g.lineWidth = .026; g.strokeStyle = rgb(D.trim(c('hc'), hel)); g.stroke(); } else { g.moveTo(-.2, -1.735); g.lineTo(-.145, -1.832); g.quadraticCurveTo(0, -1.87, .145, -1.832); g.lineTo(.2, -1.735); if (wM === 3) D.glowLine(g, .02, D.trim(DK, c('hc'))); else { g.lineWidth = .02; g.strokeStyle = lum(c('hc')) > .8 ? 'rgb(60,64,78)' : 'rgb(246,249,255)'; g.stroke(); } } }
    if (L.hp === 7) { star(g, 0, -1.805, .05); g.lineWidth = .014; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(hel); g.fill(); }
    if (L.hat) { g.translate(0, .02); crown(g); } g.restore(); g.restore();
  }

  /** 메달 걸어 주는 어른: 시상대 뒤에서 걸어와요. hx, hy는 메달 목줄 자리 (없으면 손을 내려요) */
  function giver(g, o) {
    const { H, HW, hip, sh } = body(1.06), T = [34, 38, 62], J = [255, 61, 154], sw = Math.sin(o.walk * 9) * .1 * o.go;
    g.save(); g.lineCap = g.lineJoin = 'round';
    for (const sd of [-1, 1]) { tube(g, sd * .09, hip + .02, sd * .1 + sd * sw * .5, hip * .5, .095, .075, T); tube(g, sd * .1 + sd * sw * .5, hip * .5, sd * .1 + sd * sw, -.06, .074, .055, T); rr(g, sd * .1 + sd * sw - .07, -.07, .14, .07, .03); g.fillStyle = OUT; g.fill(); }
    g.save(); g.translate(0, hip); g.scale(HW, H); g.translate(0, .98); g.beginPath(); g.moveTo(-.185, -.93); g.bezierCurveTo(-.19, -1.14, -.25, -1.24, -.262, -1.345); g.bezierCurveTo(-.262, -1.43, -.17, -1.462, -.08, -1.475); g.lineTo(.08, -1.475); g.bezierCurveTo(.17, -1.462, .262, -1.43, .262, -1.345); g.bezierCurveTo(.25, -1.24, .19, -1.14, .185, -.93); g.closePath(); g.lineWidth = LW * 2; g.strokeStyle = OUT; g.stroke();
    { const gr = g.createLinearGradient(-.27, 0, .27, 0); gr.addColorStop(0, rgb(mixC(J, BLACK, .4))); gr.addColorStop(.35, rgb(J)); gr.addColorStop(1, rgb(mixC(J, BLACK, .45))); g.fillStyle = gr; g.fill(); }
    g.lineWidth = .016; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(0, -1.45); g.lineTo(0, -.93); g.stroke(); g.restore();
    // 얼굴: 메달 받는 아이 쪽을 봐요
    const s = o.side * .03, y = sh - .25; g.beginPath(); g.ellipse(0, y, .125, .145, 0, 0, 7); g.lineWidth = LW * 2; g.strokeStyle = OUT; g.stroke(); g.fillStyle = rgb(FACE); g.fill();
    g.lineWidth = .018; g.strokeStyle = OUT; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * .045 + s, y + .01, .02, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.beginPath(); g.arc(s, y + .045, .035, .25, Math.PI - .25); g.stroke();
    g.beginPath(); g.moveTo(-.135, y - .035); g.bezierCurveTo(-.14, y - .2, .14, y - .2, .135, y - .035); g.quadraticCurveTo(0, y - .075, -.135, y - .035); g.closePath(); g.lineWidth = LW * 1.6; g.strokeStyle = OUT; g.stroke(); g.fillStyle = 'rgb(244,244,248)'; g.fill();
    rr(g, o.side > 0 ? -.03 : -.17, y - .07, .2, .04, .02); g.stroke(); g.fillStyle = 'rgb(255,61,154)'; g.fill(); g.restore();
  }
  function giverArms(g, o) {
    const { H, HW, hip, sh } = body(1.06), J = [255, 61, 154];
    for (const sd of [-1, 1]) { const rest = [sd * .32, hip + .14], to = o.hands ? o.hands[sd > 0 ? 1 : 0] : rest, x = mix(rest[0], to[0], o.reach), y = mix(rest[1], to[1], o.reach); arm(g, sd * .22 * HW, sh, x, y, .33 * H, .31 * H, sd, HW, J, null, J, FACE); }
  }

  /** 아이마다 잘한 것 하나 */
  const good = r => r.king ? '스타트왕!' : r.gapped ? '첫 점프 성공!' : r.jumps > 0 ? `점프 ${r.jumps}번!` : r.mans > 0 ? `매뉴얼 ${r.mans}번!` : r.fin ? '완주!' : `최고 ${Math.round(r.top)}rpm!`;

  const T0 = 1.5, STEP = 2.7, LOW = { 2: .42, 3: .28 }, AT = { 2: -1.06, 1: 0, 3: 1.06 }, HOLD = 6, LAST = 1.1, SIDE = .46;
  /** 시상식 하나. P: 달린 자리 차례의 아이들 [{ key, look, h, col, rank, fin, jumps, mans, gapped, king, top }], name 경기장 이름, on(무슨 일) 소리 낼 때 */
  function make(P, name, on) {
    const won = [3, 2, 1].map(n => P.find(r => r.fin && r.rank === n)).filter(Boolean), rest = P.filter(r => !won.includes(r)), all = T0 + won.length * STEP + LAST, end = all + HOLD, champ = won.find(r => r.rank === 1);
    // 1위 시상대는 키가 작은 아이가 서도 머리가 가장 높게 올려요
    const BLOCK = { 1: Math.max(.68, ...won.filter(r => r !== champ && champ).map(r => LOW[r.rank] - headTop(r.h) + headTop(champ.h) + .16)), 2: LOW[2], 3: LOW[3] };
    let t = 0, hit = 0, party = false, bits = [], last = 0;
    const fling = (n, x, y, vx, vy) => { for (let i = 0; i < n && bits.length < 260; i++) bits.push({ x: x + (Math.random() - .5) * .5, y, vx: (Math.random() - .5) * vx, vy: -vy * (.5 + Math.random() * .6), c: PAL[[0, 3, 5, 2, 7, 10][i % 6]][1], a: Math.random() * 6, s: .05 + Math.random() * .04 }); };
    return {
      get t() { return t; }, all, end, won, rest,
      /** 다 끝났으면 true */
      step(dt) {
        t += dt; const n = clamp(Math.floor((t - T0 - STEP * .62) / STEP) + 1, 0, won.length);
        while (hit < n) { const r = won[hit++]; fling(36, AT[r.rank], -BLOCK[r.rank] - 2, 3.4, 3); on('medal', r.rank); }
        if (!party && t >= all) { party = true; on('all'); }
        if (party && t < end - 2 && t - last > .12) { last = t; fling(5, (Math.random() - .5) * 8, -4.6, 1, 0); }
        for (const b of bits) { b.vy += 4 * dt; b.vy = Math.min(b.vy, 1.5); b.vx *= 1 - .8 * dt; b.x += (b.vx + Math.sin(t * 3 + b.a) * .25) * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.y < .8);
        return t >= end;
      },
      draw(g, W, H) {
        // 넓은 화면은 양옆에, 세로로 긴 화면은 앞줄에 서요. 더 크게 보이는 쪽을 골라요
        const nL = Math.ceil(rest.length / 2), side = Math.max(nL, 1), w1 = rest.length ? 2 * (1.62 + SIDE + .47 * (side - .5)) : 4, sA = Math.min(H / 4.25, W / w1), sB = Math.min(H / 6.65, W / Math.max(3.4, (rest.length - 1) * .5 + SIDE * 2)), row = rest.length > 0 && sB > sA * 1.08, sc = row ? sB : sA;
        const labH = .66, y0 = row ? (H - sc * 6.65) * .5 + sc * 3.48 : H - sc * (labH + .08) - (H - sc * 4.25) * .35, cx = W / 2, gap = row ? Math.min(.62, (W / sc - SIDE * 2) / Math.max(1, rest.length - 1)) : Math.min(.66, (W / sc / 2 - 1.62 - SIDE) / (side - .5)), fs = (px, f, w) => { g.font = `${w || 400} ${px}px ${f}`; };
        const txt = (s, x, y, px, col, f, w, max) => { fs(px, f || HAN, w); const q = g.measureText(s).width; if (max && q > max) { px *= max / q; fs(px, f || HAN, w); } g.fillStyle = col; g.fillText(s, x, y); return Math.min(q, max || q); };
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        // 밤하늘과 조명, 관중석
        const sky = g.createLinearGradient(0, 0, 0, y0); sky.addColorStop(0, 'rgb(8,10,26)'); sky.addColorStop(1, 'rgb(44,40,88)'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 46; i++) { const k = .5 + (i % 3) * .4; g.globalAlpha = .2 + .25 * k; g.fillStyle = 'rgb(220,225,255)'; g.fillRect((i * 137.5) % 1000 / 1000 * W, (i * 71.3) % 100 / 100 * y0 * .5, k * 1.6, k * 1.6); } g.globalAlpha = 1;
        const yS = y0 - sc * 1.95, hS = sc * 1.3; g.fillStyle = 'rgb(24,26,50)'; g.fillRect(0, yS, W, hS);
        for (let i = 0, n = Math.min(520, Math.round(W / sc * 46)); i < n; i++) { const r0 = i % 5, x = ((i * 61.803) % 100) / 100 * W, c = [[196, 200, 214], [120, 130, 158], [84, 92, 122], [164, 150, 138]][(i * 7) % 4], y = yS + hS * (.12 + r0 * .2) - Math.abs(Math.sin(t * (party ? 7 : 3) + i)) * sc * .04; g.fillStyle = rgb(mixC(c, [24, 26, 50], .55)); g.beginPath(); g.arc(x, y, sc * .055, 0, 7); g.fill(); g.fillRect(x - sc * .07, y + sc * .05, sc * .14, sc * .1); }
        // 바닥과 광고판
        const fl = g.createLinearGradient(0, y0 - sc * .7, 0, H); fl.addColorStop(0, 'rgb(38,42,66)'); fl.addColorStop(1, 'rgb(16,18,32)'); g.fillStyle = fl; g.fillRect(0, y0 - sc * .35, W, H); g.fillStyle = 'rgb(18,20,36)'; g.fillRect(0, y0 - sc * .72, W, sc * .4); g.fillStyle = 'rgb(255,61,154)'; g.fillRect(0, y0 - sc * .72, W, sc * .035);
        g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, to] of [[-.34, -.1], [.34, .1]]) { const X = cx + x * W, TX = cx + to * W + Math.sin(t * .7 + x * 9) * sc * .2, gr = g.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, 'rgba(190,205,255,.2)'); gr.addColorStop(1, 'rgba(190,205,255,.03)'); g.fillStyle = gr; g.beginPath(); g.moveTo(X - sc * .08, -4); g.lineTo(X + sc * .08, -4); g.lineTo(TX + sc * 1.1, y0); g.lineTo(TX - sc * 1.1, y0); g.closePath(); g.fill(); } g.restore();
        { const gr = g.createRadialGradient(cx, y0, 0, cx, y0, sc * 3); gr.addColorStop(0, 'rgba(200,212,255,.22)'); gr.addColorStop(1, 'rgba(200,212,255,0)'); g.save(); g.translate(0, y0 * .8); g.scale(1, .2); g.fillStyle = gr; g.restore(); }
        // 지금 누구 차례인지
        const i = Math.floor((t - T0) / STEP), now = t >= T0 && i < won.length ? won[i] : null, u = now ? (t - T0) / STEP - i : 0, yT = y0 - sc * 2.92;
        { const who = now || (t >= T0 && !party ? won[won.length - 1] : null), head = who ? `${who.rank}위 ${NAME[who.rank]}` : party ? '모두 잘 달렸어요!' : '시상식', col = who ? rgb(METAL[who.rank]) : 'rgb(255,255,255)'; txt(name, cx, yT - sc * .35, sc * .17, 'rgb(180,186,206)', '"Noto Sans KR",sans-serif', 700, W * .9); txt(head, cx, yT, sc * .34, col, HAN, 400, W * .94); }
        const at = (x, y, k, f) => { g.save(); g.translate(cx + x * sc, y0 + y * sc); g.scale(sc * k, sc * k); f(); g.restore(); };
        const ok = r => t >= T0 + won.indexOf(r) * STEP + STEP * .62, lift = ease((t - all) / .5);
        // 메달 걸어 주는 어른: 오른쪽에서 걸어와 아이 뒤에 서서, 머리 위로 목에 걸어 줘요 (얼굴을 안 가려요)
        const spot = r => ({ x: AT[r.rank], y: -BLOCK[r.rank] - Math.max(0, headTop(1.06) - headTop(r.h) + .3) }), out = { x: W / sc / 2 + .6, y: 0 };
        const hand = (v, r) => { if (v.med) medal(g, cx + v.med.x * sc, y0 + v.med.y * sc, v.med.r * sc, r.rank, v.med.w); at(v.x, v.y, 1, () => giverArms(g, v)); };
        let gv = null;
        if (won.length && t > .2 && t < all + .3) {
          // 걷기: 들어오기, 옆 아이 뒤로 옮기기, 다 걸어 주고 나가기
          const a = t < T0 || !now ? (t < T0 ? out : spot(won[won.length - 1])) : i ? spot(won[i - 1]) : out, b = t < T0 ? spot(won[0]) : now ? spot(now) : out, k = now && i ? ease(u / .32) : t < T0 + STEP ? ease((t - .2) / 2.1) : ease((t - all + 1.35) / 1.5);
          gv = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), side: -1, walk: t, go: k > 0 && k < 1 ? 1 : 0, reach: 0 };
          if (now) {   // u: 0.3 머리 위로 들기, 0.46~0.62 목에 걸기, 그 뒤로 손을 내려요
            const h = body(now.h), r = .55 + .45 * h.H, y1 = -BLOCK[now.rank] + headTop(now.h) - .1, y2 = -BLOCK[now.rank] + h.sh - .05 * h.H, up = ease((u - .3) / .14), dn = ease((u - .46) / .16), wd = mix(.125, .27, ease((u - .36) / .1)) - .145 * ease((u - .56) / .06), on1 = u < .62;
            const m = { x: gv.x, y: u > .46 ? mix(y1, y2, dn) : mix(gv.y - 1.08, y1, up), r, w: wd }; if (on1) gv.med = m; gv.reach = on1 ? 1 : 1 - ease((u - .62) / .12);
            const wide = on1 ? wd : mix(.125, .3, ease((u - .62) / .08)); gv.hands = [-1, 1].map(sd => [m.x - gv.x + sd * wide * r, (on1 ? m.y : y2) - gv.y]);
          }
          gv.front = now && u >= .3 && u < .75; at(gv.x, gv.y, 1, () => giver(g, gv)); if (!gv.front) hand(gv, now);   // 걷는 동안과 다 걸어 준 뒤에는 팔도 아이들 뒤에
        }
        // 시상대
        for (const n of [2, 3, 1]) {
          const h = BLOCK[n], X = cx + AT[n] * sc, w = 1.04 * sc, y = y0 - h * sc, r = won.find(q => q.rank === n), lit = r && (ok(r) || r === now), m = METAL[n], gr = g.createLinearGradient(0, y, 0, y0); gr.addColorStop(0, lit ? rgb(mixC(m, [30, 32, 52], .55)) : 'rgb(62,68,98)'); gr.addColorStop(1, 'rgb(34,37,60)');
          g.fillStyle = gr; g.fillRect(X - w / 2, y, w, h * sc); g.fillStyle = rgb(mixC(m, WHITE, lit ? .15 : 0), lit ? 1 : .6); g.fillRect(X - w / 2, y - sc * .02, w, sc * .055);
          txt(String(n), X, y + h * sc * .5 + sc * (.07 + h * .2), sc * (.2 + h * .55), lit ? rgb(mixC(m, WHITE, .3)) : 'rgb(150,156,182)', NUM, 800);
        }
        // 아이들: 바깥쪽부터
        const spots = rest.map((r, j) => row ? { r, x: (j - (rest.length - 1) / 2) * gap, y: 2.5, k: .88 } : { r, x: (j < nL ? -1 : 1) * (1.72 + gap * (.5 + (j < nL ? nL - 1 - j : j - nL)) - .1), y: 0, k: .88 });
        const person = (r, x, y, k, j, medl) => at(x, y, k, () => stand(g, { look: r.look, h: r.h, up: medl == null ? lift : Math.max(lift, medl), clap: medl != null && !won.includes(r) ? t + j * .37 : t > T0 && medl == null ? t + j * .37 : won.includes(r) && now && now !== r && !ok(r) ? t + j * .37 : null, ph: t + j * 1.3, glad: party || (medl || 0) > .2 || (medl == null && t > T0), med: won.includes(r) && ok(r) ? r.rank : 0, bow: r === now ? ease((u - .3) / .14) - ease((u - .62) / .12) : 0, hop: party ? Math.max(0, Math.sin(t * 6 + (won.includes(r) ? 0 : j * 1.7))) * .09 * lift : 0 }));
        for (const r of won) { const tk = T0 + won.indexOf(r) * STEP + STEP * .74; person(r, AT[r.rank], -BLOCK[r.rank], 1, won.indexOf(r), ease((t - tk) / .25) * (1 - (t < all ? ease((t - tk - STEP * .3) / .3) : 0))); }
        spots.forEach((s, j) => person(s.r, s.x, s.y, s.k, j + 3, null));
        if (gv && gv.front) hand(gv, now);
        // 이름과 잘한 것
        const lab = (r, x, y, wd, big, sub, col, fit) => { const px = sc * big; fs(px, NUM, 800); const q = Math.min(wd, g.measureText(r.key).width + px * .5), X = cx + x * sc, Y = y0 + y * sc; rr(g, X - q / 2, Y, q, px * 1.14, px * .2); g.fillStyle = 'rgb(28,30,40)'; g.fill(); g.fillStyle = rgb(r.col); g.fillRect(X - q / 2 + px * .15, Y + px * 1.04, q - px * .3, px * .1); txt(r.key, X, Y + px * .89, px, 'rgb(255,255,255)', NUM, 800, wd - px * .3); txt(sub, X, Y + px * 1.14 + sc * .19, sc * (big > .25 ? .175 : .14 * fit), col, '"Noto Sans KR",sans-serif', 700, wd); };
        for (const r of won) lab(r, AT[r.rank], .07, sc * 1.02, .27, `${r.fin.toFixed(1)}초`, ok(r) ? rgb(METAL[r.rank]) : 'rgb(225,228,240)');
        fs(sc * .14, '"Noto Sans KR",sans-serif', 700); const fit = Math.min(1, ...spots.map(s => sc * gap * .94 / g.measureText(good(s.r)).width));   // 글자 크기는 모두 똑같이
        for (const s of spots) lab(s.r, s.x, s.y + .07, sc * gap * .96, Math.min(.22, gap * .42), good(s.r), 'rgb(225,228,240)', fit);
        for (const b of bits) { g.save(); g.translate(cx + b.x * sc, y0 + b.y * sc); g.rotate(b.a + t * 4); g.fillStyle = rgb(b.c); g.fillRect(-b.s * sc / 2, -b.s * sc * .3 * Math.abs(Math.cos(t * 6 + b.a)) - 1, b.s * sc, b.s * sc * .6 * Math.abs(Math.cos(t * 6 + b.a)) + 2); g.restore(); }
        g.textAlign = 'start';
      }
    };
  }
  // ---------- 시상식 소리: 소리 파일 없이 여기서 만들어요 (가락도 직접 지었어요) ----------
  /** 메달 거는 '짠'(1·2·3위)과 마지막 팡파르('all')를 숫자 줄로 만들어요. sr 1초에 몇 칸 */
  function sound(kind, sr) {
    const all = kind === 'all', len = all ? 4.4 : kind === 1 ? 2.6 : 1.8, N = Math.round(len * sr), out = new Float32Array(N), hz = n => 440 * Math.pow(2, (n - 69) / 12);
    /** 나팔: 톱니 물결 두 개를 살짝 어긋나게 겹치고, 불기 시작할 때 밝아졌다가 부드러워지게 */
    const brass = (at, n, dur, vol) => {
      const f = hz(n), a = Math.round(at * sr), L = Math.min(N - a, Math.round((dur + .3) * sr)); let p1 = .1, p2 = .6, y1 = 0, y2 = 0;
      const saw = (p, d) => { let v = 2 * p - 1; if (p < d) { const x = p / d; v -= x + x - x * x - 1; } else if (p > 1 - d) { const x = (p - 1) / d; v -= x * x + x + x + 1; } return v; };
      for (let i = 0; i < L; i++) {
        const t = i / sr, vib = 1 + .004 * Math.sin(t * 34) * Math.min(1, Math.max(0, t - .25) * 4), d1 = f * 1.0025 * vib / sr, d2 = f * .9975 * vib / sr;
        p1 += d1; if (p1 >= 1) p1--; p2 += d2; if (p2 >= 1) p2--;
        const env = Math.min(1, t / .022) * (.72 + .28 * Math.exp(-t * 7)) * (t > dur ? Math.exp(-(t - dur) * 16) : 1), cut = Math.min(.9, 6.28 * (f * 1.6 + 2600 * Math.min(1, t / .04) * (.45 + .55 * Math.exp(-t * 5))) / sr), x = saw(p1, d1) + saw(p2, d2);
        y1 += (x - y1) * cut; y2 += (y1 - y2) * cut; out[a + i] += y2 * env * vol * .5;
      }
    };
    /** 반짝이는 종 */
    const bell = (at, n, vol) => { const f = hz(n) * 6.28318 / sr, a = Math.round(at * sr), L = Math.min(N - a, Math.round(1.3 * sr)); for (let i = 0; i < L; i++) { const t = i / sr; out[a + i] += (Math.sin(f * i) * Math.exp(-t * 4.5) + .35 * Math.sin(f * 2.76 * i) * Math.exp(-t * 11)) * Math.min(1, t / .003) * vol; } };
    /** 심벌즈 */
    const cym = (at, vol, dec) => { const a = Math.round(at * sr); let q1 = 0, q2 = 0; for (let i = 0; a + i < N; i++) { const x = Math.random() * 2 - 1, h = x - q1, v = h - q2; q1 = x; q2 = h; out[a + i] += v * Math.exp(-i / sr * dec) * vol * .4; } };
    /** 큰북 */
    const drum = (at, n, vol) => { const a = Math.round(at * sr), L = Math.min(N - a, Math.round(.8 * sr)); let p = 0; for (let i = 0; i < L; i++) { const t = i / sr; p += hz(n) * (1 + .5 * Math.exp(-t * 30)) * 6.28318 / sr; out[a + i] += Math.sin(p) * Math.exp(-t * 6) * Math.min(1, t / .002) * vol; } };
    const chord = (at, L, dur, vol) => L.forEach(n => brass(at, n, dur, vol / Math.sqrt(L.length)));
    if (all) {
      // 솔 도 미 레 미 파 솔, 그리고 파 솔 도
      [[0, 67, 64, .18], [.2, 72, 67, .18], [.4, 76, 72, .34], [.78, 74, 71, .16], [.96, 76, 72, .34], [1.34, 77, 74, .18], [1.54, 79, 76, .5]].forEach(([t, a, b, d]) => { brass(t, a, d, .42); brass(t, b, d, .3); });
      [[0, 48], [.4, 48], [.96, 43], [1.54, 48]].forEach(([t, n]) => { drum(t, n, .4); brass(t, n, .3, .3); });
      chord(2.12, [53, 65, 69, 72, 77], .2, .9); chord(2.36, [55, 67, 71, 74, 79], .2, .9); chord(2.62, [48, 60, 67, 72, 76, 84], 1.15, 1.1);
      drum(2.12, 41, .45); drum(2.36, 43, .45); drum(2.62, 48, .6); cym(1.54, .22, 3); cym(2.62, .4, 2); [84, 88, 91, 96].forEach((n, i) => bell(2.66 + i * .09, n, .14));
    } else {
      const L = { 3: [48, 60, 64, 67, 72], 2: [53, 65, 69, 72, 77], 1: [48, 60, 67, 72, 76, 79] }[kind], top = L[L.length - 1], g = kind === 1 ? .26 : .13;
      if (kind === 1) { chord(0, [55, 67, 71, 74], .09, .7); chord(.13, [55, 67, 71, 74], .09, .75); } else chord(0, L.slice(1, 4), .08, .6);   // 1위는 '짜자잔', 2·3위는 '짜잔'
      chord(g, L, kind === 1 ? 1.15 : .6, 1); drum(g, L[0], .5); cym(g, kind === 1 ? .34 : .2, kind === 1 ? 2.4 : 4); [0, 4, 7, 12].slice(0, kind === 1 ? 4 : 3).forEach((d, i) => bell(g + .05 + i * .08, top + (kind === 1 ? [5, 9, 12, 17][i] : d + 12), .13));
    }
    // 크기를 맞추고, 끝은 부드럽게
    let m = 0; for (let i = 0; i < N; i++) { out[i] = Math.tanh(out[i] * 1.1); m = Math.max(m, Math.abs(out[i])); } const F = Math.round(.25 * sr); for (let i = 0; i < N; i++) out[i] *= .8 / (m || 1) * Math.min(1, (N - i) / F); return out;
  }
  window.DaesePodium = { make, stand, sound, NAME };
})();
