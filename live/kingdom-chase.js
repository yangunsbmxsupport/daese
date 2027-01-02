/* 대세 모글 왕국의 뒤에서 쫓아오는 보스. 규칙 숫자와 곳마다 다른 쫓아오는 모습이 여기에 있어요.
   1) '빠르게' 구간에서만 쫓아오고 쉬는 시간에는 멈춰요
   2) 아이끼리 견주지 않아요. 그 아이의 요즘 평균(없으면 시작 값)의 몇 %보다 이 구간 평균이 낮으면 가까워져요 (SET.chase, 관리자 화면에서 바꿔요). 출렁이며 타도 평균이 되면 안 잡혀요
   3) 잡히면 탈락이 아니라 배 속에 갇혀요. 빠르게 10초(NEED)를 채우면 나오고, 밖의 친구들이 목표만큼 공격하는 동안 1초에 HELP초씩 더 빨리 나와요
   4) 배 속에서 굴린 것도 그대로 기록되고 훈련이 돼요. 갇힌 동안만 때리는 힘이 조금 약해요 (WEAK)
   5) 배 속에는 한 번에 팀의 절반까지만 갇혀요. 밖에서 때려 줄 친구가 늘 남게
   6) 센서가 잠깐 끊기면 그 자리에 멈춰 있고, 길게 끊기면 쫓기지 않아요. 어른과 기록이 없는 아이도 안 쫓겨요 */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, rgb = (c, a) => a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`, rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
  const SET = { chase: 95, off: 70 }, NEED = 10, HELP = .6, WEAK = .8, SAFE = 4, NEAR = .5, HEAD = 6, IDLE = .65;
  /** 곳마다: [구간 이름, 모습, 색] */
  const LIST = {
    ng: ['굴러오는 강철 바퀴', 'gear', [188, 200, 222]], tk: ['네온 추격전', 'bolt', [86, 236, 255]], zj: ['쏟아지는 눈사태', 'snow', [228, 240, 255]], th: ['폭풍 추격전', 'wind', [150, 190, 255]], ph: ['흘러오는 용암', 'lava', [255, 118, 40]], id: ['밀림의 추격자', 'leaf', [92, 206, 104]],
    rt: ['뜨거운 김 추격전', 'steam', [214, 234, 240]], pm: ['협곡의 돌진', 'dust', [228, 168, 100]], hs: ['붉은 흙먼지 돌진', 'dust', [222, 92, 62]], sr: ['태풍 추격전', 'wind', [120, 222, 216]], us: ['천둥 추격전', 'bolt', [255, 226, 90]],
    md: ['뻗어 오는 덩굴', 'leaf', [156, 200, 70]], rj: ['북소리 행진', 'ring', [255, 170, 62]], st: ['굴러오는 톱날', 'gear', [222, 190, 130]], zd: ['터보 질주', 'lava', [255, 84, 60]], pd: ['바람 추격전', 'wind', [200, 238, 255]], cp: ['심해의 큰 물결', 'water', [56, 146, 226]],
    gl: ['뿔피리 돌격', 'ring', [184, 142, 255]], ld: ['불어나는 빗물', 'water', [104, 170, 250]], sa: ['돌풍 추격전', 'wind', [238, 218, 168]], pr: ['마지막 추격전', 'chain', [204, 122, 255]]
  };
  /** 몇 번째 구간에서 쫓아올지. 대륙 대왕과 파리는 세 번에 두 번, 다른 곳은 한 번 걸러 한 번. 마지막 구간은 언제나 필살기예요 */
  const on = (p, i, n) => !!LIST[p.id] && i < n - 1 && (p.king ? i % 3 !== 2 : i % 2 === 0);
  const fresh = r => { r.ch = { d: 1, in: 0, p: 0, v: null, S: 0, T: 0, safe: 0, n: 0 }; };
  /** 한 걸음. 사람은 1분 평균이 120이어도 140과 90 사이를 왔다 갔다 하며 타요. 그래서 지금 값이 아니라 '이 구간에서 지금까지의 평균'으로 봐요.
      cad 지금 회전수, avg 그 아이 평균, sp 쫓아오는 빠르기(평균의 %), hold 센서가 잠깐 끊김 → 'eat' 잡힘, 'out' 스스로 나옴
      m 지금까지 평균(처음 HEAD초는 제 평균으로 쳐 줘요), v 지난 5초쯤. 둘 중 나은 쪽이 sp%를 넘으면 안 가까워져요. 그래서 처음에 빨랐다 힘이 빠져도, 늦게 올려도 괜찮아요.
      다만 앞에서 벌어 둔 것으로 쉬지는 못해요: 지난 5초가 제 평균의 IDLE보다 느리면 가까워져요 */
  function step(r, cad, avg, sp, dt, hold) {
    const c = r.ch; if (hold) return ''; const x = cad / avg, th = sp / 100; if (c.v == null) c.v = Math.max(1, x); c.v += (x - c.v) * (1 - Math.exp(-dt / 4)); c.S += x * dt; c.T += dt; c.safe = Math.max(0, c.safe - dt); const m = (c.S + HEAD) / (c.T + HEAD);
    if (c.in) { if (x >= th || c.v >= th) c.p += dt; if (c.p >= NEED) { out(r); return 'out'; } return ''; }
    let k = clamp((Math.max(m, c.v) - th) * 1.25, -.2, .25); if (c.v < IDLE) k = Math.min(k, (c.v - IDLE) * .5 - .06); c.d = clamp(c.d + (c.safe > 0 ? Math.max(0, k) : k) * dt, 0, 1); if (c.d <= 0) { c.in = 1; c.p = 0; c.n++; return 'eat'; } return '';
  }
  function out(r) { const c = r.ch; c.in = 0; c.p = 0; c.d = 1; c.safe = SAFE; }
  const help = (r, s) => { const c = r.ch; if (!c || !c.in) return false; c.p += HELP * s; if (c.p < NEED) return false; out(r); return true; };

  /** 보스 발밑과 뒤를 채우는 모습. x 맨 앞 자리, y 바닥, S 1m 크기, lite 느린 기기 */
  function wake(g, k, c, t, x, y, S, lite) {
    const n = lite ? 7 : 12, puff = (i, sp, up, a, z) => { const u = (t * sp + i / n) % 1, px = x - u * (x + S) * (.8 + .4 * rnd(i)), py = y - S * (.1 + up * u * (.4 + rnd(i + 5))), q = S * z * (.45 + .8 * u) * (.7 + .6 * rnd(i + 9)); g.fillStyle = rgb(c, a * (1 - u)); g.beginPath(); g.arc(px, py, q, 0, TAU); g.fill(); };
    g.save();
    if (k === 'dust' || k === 'snow' || k === 'steam') { for (let i = 0; i < n + 2; i++) puff(i, k === 'steam' ? .35 : .6, k === 'dust' ? 1.6 : 2.4, k === 'dust' ? .6 : .72, k === 'snow' ? 1 : .85); if (k === 'snow') for (let i = 0; i < 3; i++) { const q = S * (.5 + .2 * i), px = x - S * (.2 + i * 1.5); g.save(); g.translate(px, y - q * .7); g.rotate(t * 5 + i); g.fillStyle = rgb(c); g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill(); g.strokeStyle = 'rgba(90,120,170,.7)'; g.lineWidth = S * .07; g.beginPath(); g.arc(0, 0, q * .6, .3, 2.2); g.stroke(); g.restore(); } }
    else if (k === 'water' || k === 'lava') { for (const [dy, a, o] of [[.55, .5, 0], [.25, .85, 1.7]]) { g.fillStyle = rgb(c, a); g.beginPath(); g.moveTo(-S, y + S * .22); for (let i = 0; i <= 16; i++) { const px = -S + (x + S * 1.6) * i / 16, e = i / 16; g.lineTo(px, y - S * (dy + .22 * Math.sin(i * 1.1 - t * 6 + o) + .55 * e * e)); } g.quadraticCurveTo(x + S * 1.3, y - S * .5, x + S * .9, y + S * .22); g.fill(); } for (let i = 0; i < n; i++) puff(i, .7, 2.2, .7, k === 'lava' ? .2 : .26); }
    else if (k === 'wind') { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = (t * .9 + i / n) % 1, px = x + S * .8 - u * (x + S * 2), py = y - S * (.2 + 3.6 * rnd(i)), w = S * (1.1 + 1.4 * rnd(i + 3)); g.strokeStyle = rgb(c, .8 * Math.sin(u * Math.PI)); g.lineWidth = S * (.07 + .1 * rnd(i + 2)); g.beginPath(); g.moveTo(px - w, py); g.quadraticCurveTo(px - w * .2, py + S * .18, px, py - S * .1); g.arc(px, py - S * .34, S * .24, Math.PI / 2, -Math.PI * .8, true); g.stroke(); } for (let i = 0; i < 4; i++) puff(i * 3, .5, 1.2, .35, .7); }
    else if (k === 'bolt') { g.lineJoin = 'bevel'; for (let i = 0; i < (lite ? 4 : 7); i++) { const b = Math.floor(t * 7 + i * 1.7), px = x - S * .2 - rnd(b + i * 31) * x, a = 1 - (t * 7 + i * 1.7) % 1; for (const [w, q] of [[.26, rgb(c, .35 * a)], [.09, rgb([255, 255, 255], a)]]) { g.strokeStyle = q; g.lineWidth = S * w; g.beginPath(); g.moveTo(px, y - S * 3.4); for (let j = 1; j < 6; j++) g.lineTo(px + (rnd(b * 7 + j) - .5) * S * 1.1, y - S * 3.4 * (1 - j / 5)); g.stroke(); } } for (let i = 0; i < 5; i++) puff(i * 2, .8, 1, .4, .5); }
    else if (k === 'gear') { for (let i = 0; i < 3; i++) { const q = S * [.95, .7, .5][i], px = x - S * [.1, 1.75, 2.9][i], m = 10; g.save(); g.translate(px, y - q * .8); g.rotate(t * 4 * (1 + i * .3)); g.fillStyle = rgb(c); g.strokeStyle = 'rgb(18,16,30)'; g.lineWidth = S * .06; g.beginPath(); for (let j = 0; j < m * 2; j++) { const a = j * Math.PI / m, e = j % 2 ? q : q * .74; g.lineTo(Math.cos(a) * e, Math.sin(a) * e); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgb(44,42,66)'; g.beginPath(); g.arc(0, 0, q * .34, 0, TAU); g.fill(); g.restore(); } for (let i = 0; i < 6; i++) puff(i * 2, 1, 1, .4, .3); }
    else if (k === 'leaf') { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const e = x + S * (.5 + .5 * Math.sin(t * 3 + i * 2)) - i * S * .5, yy = y - S * (.1 + i * .28); g.strokeStyle = rgb(c.map(v => v * (.55 + i * .13))); g.lineWidth = S * (.3 - i * .04); g.beginPath(); g.moveTo(-S, yy); for (let j = 1; j <= 8; j++) g.lineTo(-S + (e + S) * j / 8, yy - Math.sin(j * 1.2 + i - t * 4) * S * .25); g.stroke(); } for (let i = 0; i < n; i++) { const u = (t * .7 + i / n) % 1, px = x - u * (x + S), py = y - S * (.4 + 2.4 * rnd(i) * (.4 + u)); g.save(); g.translate(px, py); g.rotate(t * 5 + i); g.fillStyle = rgb(c, 1 - u * .7); g.beginPath(); g.ellipse(0, 0, S * .24, S * .1, 0, 0, TAU); g.fill(); g.restore(); } }
    else if (k === 'ring') { for (let i = 0; i < 4; i++) { const u = (t * .8 + i / 4) % 1; g.strokeStyle = rgb(c, .85 * (1 - u)); g.lineWidth = S * .22 * (1 - u * .6); g.beginPath(); g.ellipse(x - S * .3, y - S * 1.5, S * (.5 + 2.9 * u), S * (.4 + 2.2 * u), 0, -1.1, 1.1); g.stroke(); } for (let i = 0; i < 6; i++) puff(i * 2, .8, .9, .45, .6); }
    else if (k === 'chain') { for (let i = 0; i < 3; i++) { const e = x + S * (.7 + .5 * Math.sin(t * 3.4 + i * 2)), m = Math.max(4, Math.round((e + S) / S / .55)); for (let j = 0; j < m; j++) { const px = e - j * S * .55, py = y - S * (.5 + i * .95) - Math.sin(j * .7 - t * 5 + i) * S * .2; g.strokeStyle = rgb(j % 2 ? c : c.map(v => v * .6)); g.lineWidth = S * .12; g.beginPath(); g.ellipse(px, py, S * .34, S * (j % 2 ? .18 : .08), .1, 0, TAU); g.stroke(); } } for (let i = 0; i < 6; i++) puff(i * 2, .5, 1.4, .35, .8); }
    g.restore();
  }
  window.DaeseKingdomChase = { SET, LIST, NEED, HELP, WEAK, NEAR, on, fresh, step, out, help, wake };
})();
