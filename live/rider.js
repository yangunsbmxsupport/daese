/* 대세 선수 캐릭터: 뒤에서 본 BMX 선수 그림과 캐릭터 꾸미기예요. 단체 경주(live/race.js)와 아이 정보가 같이 써요.
   - 꾸민 모습은 글자 11개짜리 짧은 줄로 기록장 아이정보 '꾸미기' 칸에 남아요 (예: L301013aa33). 그래서 폰에서 고른 모습이 노트북 경주에도 나와요.
   - 색은 모두 rgb()로 적어요 (RAW FLOW 밝은 화면 만들 때 # 색은 뒤집혀서 옷 색이 바뀌어요). */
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
    ['보라', [150, 70, 255]], ['연두', [186, 255, 50]], ['검정', [38, 38, 42]], ['회색', [150, 156, 168]], ['남색', [24, 36, 112]], ['민트', [64, 230, 180]], ['연분홍', [255, 176, 208]], ['밤색', [130, 74, 40]]
  ];
  const TOPS = ['없음', '가로줄', '세로줄', '사선', '반반', '체크', '브이'], HELS = ['없음', '한 줄', '두 줄', '반반', '위아래', '사선', '체크'];
  // 모습 한 벌: 옷 색·무늬·무늬 색, 헬멧 색·무늬·무늬 색, 장갑, 바지, 신발, 자전거
  const KEYS = ['top', 'tp', 'tc', 'hel', 'hp', 'hc', 'glv', 'pan', 'sho', 'bik'], MAXV = { tp: TOPS.length, hp: HELS.length };
  const pack = o => 'L' + KEYS.map(k => o[k].toString(36)).join('');
  function parse(s) { if (!/^L[0-9a-z]{10}$/.test(s || '')) return null; const o = {}; for (let i = 0; i < KEYS.length; i++) { const v = parseInt(s[i + 1], 36); if (v >= (MAXV[KEYS[i]] || PAL.length)) return null; o[KEYS[i]] = v; } return o; }
  /** 아직 안 꾸민 아이의 모습: 0~11번이 서로 다 달라요 */
  const KITS = 12;
  function base(i) { const red = i === 11, c = red ? 3 : i % KITS, t = red ? 5 : c === 3 ? 10 : 3; return { top: c, tp: red ? 1 : 0, tc: t, hel: c, hp: 1, hc: t, glv: 10, pan: 10, sho: 3, bik: red ? 5 : 3 }; }

  // ---------- 선수 그림 (뒤에서 본 모습, 1 = 1m, 바닥이 y 0) ----------
  const SKIN = [232, 184, 150], BLACK = [0, 0, 0], WHITE = [255, 255, 255];
  function limb(g, pts, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function draw(g, o) {
    const L = o.look, c = k => PAL[L[k]][1], col = c('top'), hel = c('hel'), C = rgb(col), S = rgb(mixC(col, BLACK, .28)), TC = rgb(c('tc')), HC = rgb(hel), HS = rgb(mixC(hel, BLACK, .28)), HT = rgb(c('hc')), BK = rgb(c('bik'));
    const pan = c('pan'), P = rgb(mixC(pan, BLACK, .08)), P2 = rgb(mixC(pan, BLACK, .36)), P3 = rgb(mixC(pan, WHITE, .16)), SH = rgb(c('sho')), GL = rgb(L.glv === 10 ? [22, 22, 28] : c('glv'));
    const sn = Math.sin(o.ph), hard = o.air ? 0 : clamp((o.cad - 60) / 80, 0, 1), sway = sn * .045 * (.35 + hard), tilt = -sn * .075 * hard;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = 'rgb(8,8,12)';
    // 자전거: 페달을 세게 밟을수록 좌우로 흔들려요
    g.save(); g.rotate(tilt);
    limb(g, [-.35, -1.0, .35, -1.0], .06, line); limb(g, [-.35, -1.0, .35, -1.0], .034, 'rgb(205,208,216)');      // 핸들
    limb(g, [-.16, -.99, -.1, -.74, .1, -.74, .16, -.99], .03, BK);
    rr(g, -.062, -.53, .124, .53, .06); g.fillStyle = 'rgb(16,16,20)'; g.fill();                                    // 뒷바퀴
    rr(g, -.022, -.505, .044, .48, .022); g.fillStyle = 'rgb(58,58,66)'; g.fill();
    g.strokeStyle = 'rgb(92,92,102)'; g.lineWidth = .012;
    for (let i = 0; i < 5; i++) { const y = -((i + (o.roll % 1)) / 5) * .5 - .01; g.beginPath(); g.moveTo(-.05, y); g.lineTo(.05, y - .02); g.stroke(); }
    for (const sd of [-1, 1]) { limb(g, [sd * .088, -.25, sd * .05, -.66], .058, line); limb(g, [sd * .088, -.25, sd * .05, -.66], .038, BK); }   // 뒤 삼각대
    limb(g, [-.1, -.26, .1, -.26], .05, 'rgb(170,174,184)');
    limb(g, [0, -.62, 0, -.74], .045, BK);
    rr(g, -.075, -.79, .15, .07, .035); g.fillStyle = 'rgb(18,18,22)'; g.fill();                                     // 안장
    g.restore();
    // 다리: 크랭크가 도는 대로 좌우 번갈아
    const lift = o.air ? .1 : 0, hipY = -.98 - lift * .2;
    const legs = [-1, 1].map(sd => { const a = o.air ? (sd > 0 ? .25 : -.25) : o.ph + (sd > 0 ? 0 : Math.PI); return { sd, fy: -.3 + .165 * Math.sin(a), up: -Math.sin(a), fx: sd * .165 }; }).sort((a, b) => b.up - a.up);
    for (const l of legs) {
      const hx = l.sd * .1 + sway, kx = l.sd * (.215 + .035 * Math.max(0, l.up)) + sway * .5, ky = (hipY + l.fy) / 2 - .075 - .05 * l.up;
      limb(g, [hx, hipY, kx, ky], .225, line); limb(g, [kx, ky, l.fx, l.fy - .07], .172, line);
      rr(g, l.fx - .082, l.fy - .115, .164, .15, .05); g.fillStyle = line; g.fill();
      limb(g, [kx, ky, l.fx, l.fy - .07], .128, P2); limb(g, [hx, hipY, kx, ky], .18, P);
      limb(g, [hx + l.sd * .05, hipY + .02, kx + l.sd * .045, ky, l.fx + l.sd * .03, l.fy - .12], .03, C);          // 바지 옆줄 (옷 색)
      rr(g, l.fx - .06, l.fy - .095, .12, .115, .04); g.fillStyle = SH; g.fill();                                    // 신발
      g.fillStyle = 'rgb(30,30,36)'; g.fillRect(l.fx - .06, l.fy - .005, .12, .03);
    }
    g.save(); g.translate(sway, -lift * .5);
    // 팔: 팔꿈치를 벌린 자세
    for (const sd of [-1, 1]) {
      const a = [sd * .25, -1.37, sd * .43, -1.2, sd * .36 - sway + tilt, -1.03 + sd * .35 * tilt + lift * .5], up = L.tp === 4 && sd > 0 ? TC : C;
      limb(g, a, .185, line); limb(g, [a[4], a[5], a[4] + sd * .02, a[5] + .005], .2, line);
      limb(g, [a[2], a[3], a[4], a[5]], .115, L.tp === 4 && sd > 0 ? rgb(mixC(c('tc'), BLACK, .28)) : S); limb(g, [a[0], a[1], a[2], a[3]], .14, up);
      if (L.tp && L.tp !== 4) limb(g, [mix(a[2], a[4], .2), mix(a[3], a[5], .2), mix(a[2], a[4], .36), mix(a[3], a[5], .36)], .125, TC);
      limb(g, [mix(a[2], a[4], .78), mix(a[3], a[5], .78), a[4] + sd * .02, a[5] + .005], .15, GL);                  // 장갑 (손목까지 크게)
    }
    // 엉덩이
    g.beginPath(); g.ellipse(0, -.96, .2, .135, 0, 0, 7); g.fillStyle = line; g.fill();
    g.beginPath(); g.ellipse(0, -.96, .175, .112, 0, 0, 7); g.fillStyle = P; g.fill();
    g.beginPath(); g.ellipse(0, -.985, .12, .05, 0, 0, 7); g.fillStyle = P3; g.fill();
    // 등: 옷 색이 가장 크게 보이는 곳
    const back = () => { g.beginPath(); g.moveTo(-.165, -.99); g.bezierCurveTo(-.21, -1.12, -.315, -1.25, -.3, -1.38); g.bezierCurveTo(-.27, -1.49, -.12, -1.5, 0, -1.5); g.bezierCurveTo(.12, -1.5, .27, -1.49, .3, -1.38); g.bezierCurveTo(.315, -1.25, .21, -1.12, .165, -.99); g.quadraticCurveTo(0, -.945, -.165, -.99); g.closePath(); };
    back(); g.lineWidth = .05; g.strokeStyle = line; g.stroke(); g.fillStyle = C; g.fill();
    g.save(); back(); g.clip(); g.fillStyle = TC;
    if (L.tp === 1) for (let i = 0; i < 3; i++) g.fillRect(-.4, -1.45 + i * .17, .8, .085);
    else if (L.tp === 2) for (let i = -2; i < 3; i++) g.fillRect(i * .13 - .03, -1.6, .06, .8);
    else if (L.tp === 3) { g.beginPath(); g.moveTo(-.4, -1.3); g.lineTo(.1, -1.6); g.lineTo(.4, -1.6); g.lineTo(-.4, -1.08); g.closePath(); g.fill(); g.beginPath(); g.moveTo(.4, -1.3); g.lineTo(.4, -1.13); g.lineTo(0, -.9); g.lineTo(-.24, -.9); g.closePath(); g.fill(); }
    else if (L.tp === 4) g.fillRect(0, -1.6, .5, .8);
    else if (L.tp === 5) for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) if ((x + y) & 1) g.fillRect(-.36 + x * .12, -1.52 + y * .12, .12, .12);
    if (L.tp === 6) for (const y of [-1.34, -1.14]) { g.beginPath(); g.moveTo(-.4, y - .16); g.lineTo(0, y + .1); g.lineTo(.4, y - .16); g.lineTo(.4, y - .06); g.lineTo(0, y + .2); g.lineTo(-.4, y - .06); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.26)'; g.beginPath(); g.moveTo(-.34, -1.3); g.quadraticCurveTo(-.17, -1.15, -.13, -.94); g.lineTo(-.34, -.94); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(.34, -1.3); g.quadraticCurveTo(.17, -1.15, .13, -.94); g.lineTo(.34, -.94); g.closePath(); g.fill();
    // 등에 이니셜: 무늬가 있으면 옷 색으로 둘러서 잘 읽히게
    if (o.name) { g.save(); g.scale(.01, .01); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + (o.name.length > 3 ? 15 : 21) + 'px "Barlow Condensed","Noto Sans KR",sans-serif'; if (L.tp) { g.strokeStyle = C; g.lineWidth = 7; g.strokeText(o.name, 0, -123, 42); } g.fillStyle = inkOn(col); g.fillText(o.name, 0, -123, 42); g.restore(); }
    g.restore();
    // 헬멧 (풀페이스 뒷모습): 둥근 뒤통수, 고글 끈, 위로 살짝 보이는 챙
    g.save(); g.translate(sway * .5, -.01);
    g.fillStyle = line; g.beginPath(); g.moveTo(-.15, -1.78); g.lineTo(-.185, -1.885); g.quadraticCurveTo(0, -1.95, .185, -1.885); g.lineTo(.15, -1.78); g.closePath(); g.fill();
    g.fillStyle = HT; g.beginPath(); g.moveTo(-.13, -1.79); g.lineTo(-.158, -1.87); g.quadraticCurveTo(0, -1.925, .158, -1.87); g.lineTo(.13, -1.79); g.closePath(); g.fill();
    const hl = () => { g.beginPath(); g.moveTo(-.135, -1.46); g.bezierCurveTo(-.2, -1.5, -.215, -1.6, -.205, -1.68); g.bezierCurveTo(-.19, -1.82, -.09, -1.86, 0, -1.86); g.bezierCurveTo(.09, -1.86, .19, -1.82, .205, -1.68); g.bezierCurveTo(.215, -1.6, .2, -1.5, .135, -1.46); g.quadraticCurveTo(0, -1.425, -.135, -1.46); g.closePath(); };
    hl(); g.lineWidth = .05; g.strokeStyle = line; g.stroke(); g.fillStyle = HC; g.fill();
    g.save(); hl(); g.clip();
    // 뒤통수: 점이나 얼굴 높이의 넓은 띠를 넣으면 얼굴처럼 보여서 안 넣어요
    g.fillStyle = HT;
    if (L.hp === 1) { g.beginPath(); g.moveTo(-.062, -1.9); g.lineTo(.062, -1.9); g.lineTo(.03, -1.4); g.lineTo(-.03, -1.4); g.closePath(); g.fill(); }
    else if (L.hp === 2) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * .035, -1.9); g.lineTo(sd * .095, -1.9); g.lineTo(sd * .06, -1.4); g.lineTo(sd * .022, -1.4); g.closePath(); g.fill(); }
    else if (L.hp === 3) g.fillRect(0, -1.95, .3, .6);
    else if (L.hp === 4) g.fillRect(-.3, -1.95, .6, .26);
    else if (L.hp === 5) { g.beginPath(); g.moveTo(-.1, -1.9); g.lineTo(.06, -1.9); g.lineTo(.22, -1.55); g.lineTo(.22, -1.4); g.lineTo(.12, -1.4); g.closePath(); g.fill(); }
    else if (L.hp === 6) for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) if ((x + y) & 1) g.fillRect(-.22 + x * .11, -1.9 + y * .11, .11, .11);
    g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.moveTo(-.24, -1.9); g.lineTo(-.13, -1.88); g.quadraticCurveTo(-.1, -1.66, -.15, -1.4); g.lineTo(-.24, -1.4); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(.24, -1.9); g.lineTo(.13, -1.88); g.quadraticCurveTo(.1, -1.66, .15, -1.4); g.lineTo(.24, -1.4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-.098, -1.79, .022, .045, .45, 0, 7); g.fill();
    g.strokeStyle = 'rgb(18,18,24)'; g.lineWidth = .034; g.beginPath(); g.moveTo(-.24, -1.69); g.quadraticCurveTo(0, -1.72, .24, -1.69); g.stroke();
    g.fillStyle = HS; g.beginPath(); g.moveTo(-.24, -1.53); g.quadraticCurveTo(0, -1.47, .24, -1.53); g.lineTo(.24, -1.4); g.lineTo(-.24, -1.4); g.closePath(); g.fill();
    g.restore(); g.restore(); g.restore();
  }

  // ---------- 캐릭터 꾸미기 ----------
  const CSS = `
.rdE.rdE{width:min(820px,100%);max-height:100%;overflow:hidden;display:flex;flex-direction:column;gap:10px;background:rgb(18,18,22);color:rgb(244,244,244);border-radius:18px;padding:14px;font:15px/1.35 "Noto Sans KR",system-ui,sans-serif;text-align:left}
.rdE *{box-sizing:border-box}.rdE button{font:700 15px/1.1 "Noto Sans KR",sans-serif;cursor:pointer;color:rgb(244,244,244);background:rgb(40,40,46);border:1px solid rgb(80,80,80);border-radius:12px;min-height:44px;padding:0 12px;margin:0;width:auto}
.rdE [hidden]{display:none!important}
.rdH{flex:none;display:flex;align-items:center;gap:8px}.rdH h2{flex:1;margin:0;font:400 24px/1.1 "Black Han Sans","Noto Sans KR",sans-serif;color:inherit}
.rdWho{flex:none;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.rdE .rdWho button{flex:none;min-height:40px;font:800 19px/1 "Barlow Condensed","Noto Sans KR",sans-serif}.rdE .rdWho button.on{background:rgb(244,244,244);color:rgb(0,0,0);border-color:rgb(244,244,244)}
.rdM{flex:0 1 460px;min-height:0;display:grid;grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(190px,38%) 1fr;gap:12px}
.rdP{position:relative;min-height:0;border-radius:14px;overflow:hidden;background:rgb(44,40,88)}.rdP canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.rdC{min-height:0;overflow-y:auto;min-width:0;padding:0 5px 5px}
.rdT{display:flex;gap:2px;border-bottom:2px solid rgb(60,60,68);margin-bottom:10px}.rdE .rdT button{flex:1;min-width:0;padding:0 2px;background:none;border:0;border-bottom:3px solid transparent;border-radius:0;margin-bottom:-2px;color:rgb(166,166,166);font-size:16px;white-space:nowrap}.rdE .rdT button.on{color:rgb(255,255,255);border-bottom-color:rgb(255,255,255)}
.rdC h3{margin:10px 0 6px;font:700 14px/1.2 "Noto Sans KR",sans-serif;color:rgb(166,166,166)}
.rdN{display:flex;flex-wrap:wrap;gap:6px}.rdE .rdN button{padding:0 11px}.rdE .rdN button.on{background:rgb(244,244,244);color:rgb(0,0,0);border-color:rgb(244,244,244)}
.rdS{display:grid;grid-template-columns:repeat(8,1fr);gap:7px}.rdE .rdS button{min-height:0;aspect-ratio:1;max-height:56px;width:100%;padding:0;border:2px solid rgb(90,90,98)}.rdE .rdS button.on{border-color:rgb(18,18,22);outline:3px solid rgb(255,255,255)}
.rdF{flex:none;display:flex;gap:8px;flex-wrap:wrap}.rdF i{flex:1}.rdE .rdF .go{background:rgb(255,61,154);border-color:rgb(255,61,154);color:rgb(0,0,0);padding:0 20px}.rdE button:disabled{opacity:.35}
.rdL{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;gap:6px}.rdE .rdL button{min-height:38px;background:rgba(0,0,0,.66);font-size:14px;padding:0 10px}
@media (max-width:640px) and (min-height:481px){.rdE.rdE{height:100%;padding:12px}.rdM{flex:1 1 0;grid-template-columns:none;grid-template-rows:minmax(150px,1fr) auto}.rdC{max-height:46vh}.rdE .rdF button{padding:0 11px}}
@media (max-height:480px){.rdE.rdE{height:100%;padding:8px;gap:6px}.rdM{flex:1 1 0}.rdH h2{font-size:19px}.rdE button{min-height:36px}.rdE .rdWho button{min-height:34px}.rdE .rdS button{max-height:36px}}`;
  const PARTS = [['옷', 'top', 'tp', 'tc', TOPS], ['헬멧', 'hel', 'hp', 'hc', HELS], ['장갑', 'glv'], ['바지', 'pan'], ['신발', 'sho'], ['자전거', 'bik']];
  /** host 안에 꾸미기 창을 그려요. o: { keys 이니셜들, key 처음 아이, look(key) 지금 모습, size(key) 키 배율, set(key, 줄) 저장, pick(key)?, move(key, ±1)?, close() } */
  function editor(host, o) {
    if (!document.getElementById('rdCss')) { const st = document.createElement('style'); st.id = 'rdCss'; st.textContent = CSS; document.head.appendChild(st); }
    let key = o.key, part = 0, L = Object.assign({}, o.look(key)), undo = [], raf = 0, last = 0, ph = 0, done = false;
    host.innerHTML = `<div class="rdE" role="dialog" aria-label="캐릭터 꾸미기"><div class="rdH"><h2>캐릭터 꾸미기</h2></div><div class="rdWho"${o.keys.length > 1 ? '' : ' hidden'}></div><div class="rdM"><div class="rdP"><canvas aria-hidden="true"></canvas>${o.move ? '<div class="rdL"><button type="button" data-m="-1">◀ 옆 레인</button><button type="button" data-m="1">옆 레인 ▶</button></div>' : ''}</div><div class="rdC"></div></div><div class="rdF"><button type="button" data-a="rnd">마음대로</button><button type="button" data-a="undo">되돌리기</button><i></i><button type="button" class="go" data-a="ok">다 됐어요</button></div></div>`;
    const el = host.firstChild, q = s => el.querySelector(s), cv = q('canvas'), g = cv.getContext('2d'), who = q('.rdWho'), cc = q('.rdC');
    const sw = (k, h) => `<h3>${h}</h3><div class="rdS">${PAL.map((p, i) => `<button type="button" data-c="${k}" data-v="${i}" class="${L[k] === i ? 'on' : ''}" aria-pressed="${L[k] === i}" aria-label="${p[0]}" title="${p[0]}" style="background:${rgb(p[1])}"></button>`).join('')}</div>`;
    function paint() {
      const p = PARTS[part];
      who.innerHTML = o.keys.map(k => `<button type="button" data-k="${esc(k)}" class="${k === key ? 'on' : ''}">${esc(k)}</button>`).join('');
      cc.innerHTML = `<div class="rdT">${PARTS.map((x, i) => `<button type="button" data-p="${i}" class="${i === part ? 'on' : ''}">${x[0]}</button>`).join('')}</div>` + sw(p[1], p[0] + ' 색')
        + (p[2] ? `<h3>무늬</h3><div class="rdN">${p[4].map((n, i) => `<button type="button" data-c="${p[2]}" data-v="${i}" class="${L[p[2]] === i ? 'on' : ''}" aria-pressed="${L[p[2]] === i}">${n}</button>`).join('')}</div>` + (L[p[2]] || p[2] === 'hp' ? sw(p[3], p[2] === 'hp' ? '무늬와 챙 색' : '무늬 색') : '') : '');
      q('[data-a="undo"]').disabled = !undo.length;

    }
    function put(n, back) { if (!back) { undo.push(L); if (undo.length > 30) undo.shift(); } L = n; o.set(key, pack(L)); paint(); }
    const rnd = n => Math.floor(Math.random() * n);
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.k) { key = d.k; if (o.pick) o.pick(key); L = Object.assign({}, o.look(key)); undo = []; const x = who.scrollLeft; paint(); who.scrollLeft = x; }
      else if (d.p) { part = +d.p; paint(); }
      else if (d.c) { if (L[d.c] !== +d.v) put(Object.assign({}, L, { [d.c]: +d.v })); }
      else if (d.m) o.move(key, +d.m);
      else if (d.a === 'undo') { if (undo.length) put(undo.pop(), true); }
      else if (d.a === 'rnd') {   // 옷·헬멧은 무늬 색이 바탕과 다르게
        const top = rnd(PAL.length), hel = Math.random() < .5 ? top : rnd(PAL.length), other = c => { let v; do v = rnd(PAL.length); while (Math.abs(lum(PAL[v][1]) - lum(PAL[c][1])) < .22); return v; };
        put({ top, tp: rnd(TOPS.length), tc: other(top), hel, hp: rnd(HELS.length), hc: other(hel), glv: rnd(PAL.length), pan: Math.random() < .5 ? 10 : rnd(PAL.length), sho: rnd(PAL.length), bik: rnd(PAL.length) });
      } else if (d.a === 'ok') close();
    };
    const esK = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', esK, true);
    function close() { if (done) return; done = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', esK, true); host.innerHTML = ''; o.close(); }
    function frame(ms) {
      if (done || !document.contains(el)) { done = true; document.removeEventListener('keydown', esK, true); return; }
      raf = requestAnimationFrame(frame); const dt = clamp((ms - last) / 1000, 0, .1); last = ms; ph = (ph + dt * 7) % 6.2832;
      const r = cv.parentNode.getBoundingClientRect(), dp = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dp), h = Math.round(r.height * dp); if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const H = h * .62, sz = mix(1.08, clamp(o.size ? o.size(key) : 1, .74, 1.3), .4), foot = h - (o.move ? 54 * dp : 14 * dp), sc = Math.min((foot - 10 * dp) / 2.3, w / 1.15), sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, 'rgb(20,22,52)'); sky.addColorStop(1, 'rgb(70,62,128)'); g.fillStyle = sky; g.fillRect(0, 0, w, H); g.fillStyle = 'rgb(150,112,78)'; g.fillRect(0, H, w, h - H);
      g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(w / 2, foot, sc * .4, sc * .08, 0, 0, 7); g.fill();
      g.save(); g.translate(w / 2, foot); g.scale(sc * sz, sc * sz); draw(g, { look: L, name: key, ph, cad: 95, roll: ph, air: false }); g.restore();
    }
    paint(); raf = requestAnimationFrame(frame);
    const on = who.querySelector('.on'); if (on && on.scrollIntoView) who.scrollLeft = Math.max(0, on.offsetLeft - who.clientWidth / 2);
    return { close };
  }
  window.DaeseRider = { draw, PAL, TOPS, HELS, KITS, KEYS, pack, parse, base, editor, rgb, mixC, lum, inkOn, rr, SKIN };
})();
