/* 대세 모글 왕국: 스테이지 1~9(혼자도 같이도)와 보스 10(다 같이)이 있는 페달 게임이에요.
   - 목표는 모두 '그 아이 자신의 기록'과 견줘요. 5초·10초·30초·1분 최고 케이던스(기록장 '미터' 칸)를 미션 시간에 맞춰 골라 써요.
     여럿이 타면 각자 몇 %인지로 바꿔 평균을 내요. 그래서 어린 아이의 90%와 큰 아이의 90%가 똑같이 셈해져요.
   - 누가 낮은지는 화면에 보이지 않아요. 순위도, 꼴찌도, 탈락도 없어요.
   - 그림은 live/kingdom-art.js, 선수 모습은 live/rider.js. 색은 rgb()로 적어요 */
(function () {
  'use strict';
  const A = window.DaeseKingdomArt, { clamp, mix, smooth, rgb, mixC, rr, poly, circ, TAU, ROLES } = A;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PINK = 'rgb(255,61,154)', SKYB = 'rgb(84,214,255)', HAN = '"Black Han Sans","Noto Sans KR",sans-serif', NOTO = '"Noto Sans KR",sans-serif', NUM = '"Barlow Condensed","Noto Sans KR",sans-serif';

  // ---------- 규칙 ----------
  const CAP = 1.1;            // 한 아이는 자기 기록의 110%까지만 셈해요 (한 명이 혼자 끌고 가지 않고, 힘든 친구는 조금 도와줄 수 있게)
  const AWAY = 5;             // 멈추거나 센서가 끊긴 지 5초가 지나면 평균에서 빠져요 (다시 돌리면 바로 들어와요)
  const GRACE = 1.5;          // 띠를 잠깐 벗어난 것은 1.5초까지 봐줘요 (센서가 늦거나 한 번 튀는 것)
  const RATIO = { 5: 1, 10: .96, 30: .82, 60: .63 };   // 기록이 모자란 아이: 5초 최고에서 어림 (팀 아이들 기록의 가운데 값)
  const SLOW = [.4, 60, 80];  // 살금살금 케이던스: 5초 최고의 40%, 평로라에서 안 넘어지게 60~80rpm 안에서
  const PAY = { stage: 10, boss: 100 };   // 땀방울 덤
  const recOf = d => { const r = d.rec || {}, b = +r[5] || +r[10] / RATIO[10] || +r[30] / RATIO[30] || +d.best / 1.04 || 130, o = {}; for (const k of [5, 10, 30, 60]) o[k] = clamp(+r[k] || b * RATIO[k], 40, 260); return o; };

  const PLACES = [
    { id: 'gc', name: '갑천누리길 펌프트랙', land: '대전', boss: '덜컹이', who: '다리 밑 돌거인' },
    { id: 'sj', name: '세종 BMX 경기장', land: '세종', boss: '뿌용이', who: '안개 도깨비' },
    { id: 'gh', name: '강화 BMX 경기장', land: '인천 강화', boss: '질퍽이', who: '갯벌 집게' },
    { id: 'yy', name: '양양 BMX 경기장', land: '강원 양양', boss: '철썩이', who: '파도 용' },
    { id: 'ng', name: '나고야 BMX 코스', land: '일본', boss: '째깍이', who: '태엽 거북' },
    { id: 'tk', name: '아리아케 어반 스포츠 파크', land: '일본', boss: '번쩍이', who: '네온 오징어' },
    { id: 'th', name: '차이낫 BMX 경기장', land: '태국', boss: '푸드덕', who: '볏짚 새' },
    { id: 'ph', name: '타가이타이 BMX 파크', land: '필리핀', boss: '이글이', who: '화산 도마뱀' },
    { id: 'us', name: '록힐 BMX 경기장', land: '미국', boss: '우르릉', who: '먹구름 들소' },
    { id: 'ld', name: '리 밸리 벨로파크', land: '영국', boss: '주룩이', who: '비옷 유령' },
    { id: 'pr', name: '생캉탱앙이블린', land: '프랑스', boss: '자물쇠 대왕', who: '모든 길을 잠근' }
  ];
  /** 스테이지: k 종류, D 견줄 기록(초), p 목표, hard 힘든 정도(1~3) */
  const STAGES = [
    { n: 1, name: '물결 넘기', c: '초급 코스', sky: 'day', amp: .55, k: 'avg', D: 30, p: .8, win: 30, hard: 1, say: '30초 동안 쉬지 않고 물결 모글을 넘어요' },
    { n: 2, name: '박자 지키기', c: '초급 코스', sky: 'day', amp: .55, k: 'band', p: .6, tol: 10, need: 30, lim: 60, hard: 1, say: '색 띠 안에서 30초를 채워요' },
    { n: 3, name: '점프 다섯 번', c: '초급 코스', sky: 'day', amp: .5, k: 'pulse', as: 'jump', D: 5, p: .8, cnt: 6, ok: 5, gap: 9, dur: 3, hard: 2, say: '점프대 앞에서 힘껏! 6번 가운데 5번을 날아요' },
    { n: 4, name: '그림자 라이더', c: '중급 코스', sky: 'dusk', amp: .75, k: 'ghost', D: 60, p: .9, win: 60, hard: 2, say: '1분 동안 그림자보다 멀리 가요' },
    { n: 5, name: '계단 오르기', c: '중급 코스', sky: 'dusk', amp: .7, k: 'steps', D: 10, list: [.5, .6, .7, .8, .9], sec: 10, hard: 2, say: '10초마다 한 계단씩 더 빠르게 올라가요' },
    { n: 6, name: '90 지키기', c: '중급 코스', sky: 'day', amp: .8, k: 'avg', D: 30, p: .9, win: 30, hard: 3, say: '30초 평균을 내 기록의 90%로 지켜요' },
    { n: 7, name: '비 오는 길', c: '고급 코스', sky: 'rain', amp: .85, k: 'slip', D: 60, p: .85, win: 60, hard: 3, say: '빗길 1분! 갑자기 늦추면 미끄러져요' },
    { n: 8, name: '맞바람', c: '고급 코스', sky: 'wind', amp: .8, k: 'pulse', as: 'gust', D: 5, p: .85, cnt: 6, ok: 5, gap: 13, dur: 5, hard: 3, say: '바람이 불면 더 세게! 6번 가운데 5번 이겨요' },
    { n: 9, name: '어제의 나', c: '고급 코스', sky: 'night', amp: .95, k: 'ghost', me: 1, D: 60, p: .95, win: 60, hard: 3, say: '밤길에서 내 1분 기록과 나란히 달려요' }
  ];
  /** 보스 미션 모음. 보스마다 몇 가지를 골라 순서를 다르게 섞어요 */
  const MISSIONS = {
    warm: { name: '바퀴 데우기', say: '살살 돌리며 몸을 풀어요', k: 'hold', D: 5, p: .4, need: 20, lim: 40, rest: 1, hard: 1 },
    band: { name: '박자 맞추기', say: '다 같이 색 띠 안으로!', k: 'band', p: .6, tol: 10, need: 15, lim: 32, hard: 1, shield: 1 },
    rocks: { name: '돌 피하기', say: '돌이 오면 힘껏 점프!', k: 'pulse', as: 'rock', D: 5, p: .78, cnt: 4, ok: 3, gap: 7, dur: 3, hard: 2 },
    sneak: { name: '살금살금', say: '쉿! 천천히만 지나가요', k: 'sneak', tol: 12, need: 15, lim: 34, rest: 1, hard: 1 },
    save: { name: '친구 구하기', say: '세 영웅이 우리를 열어요', k: 'save', D: 10, p: .85, win: 10, hard: 3 },
    tug: { name: '줄다리기', say: '다 같이 힘껏 당겨요', k: 'tug', D: 30, p: .8, win: 20, hard: 3 },
    lights: { name: '신호등', say: '초록은 빠르게, 빨강은 천천히', k: 'lights', D: 5, p: .7, lo: .5, cnt: 3, sec: 5, hard: 2 },
    all90: { name: '다 함께 90', say: '모두의 평균을 90%까지!', k: 'avg', D: 30, p: .9, win: 15, hard: 3 },
    swap: { name: '해와 달', say: '우리 편이 빛날 때 힘껏!', k: 'swap', D: 10, p: .75, cnt: 4, sec: 6, hard: 2 },
    blast: { name: '필살기', say: '지금! 있는 힘껏 5초!', k: 'blast', D: 5, p: .85, win: 5, lim: 9, hard: 3 }
  };
  const BOSS = { gc: { list: ['warm', 'band', 'rocks', 'sneak', 'save', 'tug', 'sneak', 'blast', 'lights', 'all90', 'swap', 'sneak', 'blast'], more: ['band', 'lights', 'sneak', 'rocks'], hit: 5.5, blast: 30, full: 4 } };

  const PROLOGUE = [
    { a: 'world', t: '옛날, 세상 모든 BMX 경기장에는 신나는 리듬이 살았어요.' },
    { a: 'king', t: '어느 날 자물쇠 대왕이 나타나 경기장을 모두 잠가 버렸어요.' },
    { a: 'boss', t: '갑천누리길을 지키던 돌거인 덜컹이도 마음이 잠겨 괴물이 됐어요.' },
    { a: 'team', t: '그때 페달 소리가 들려요. 모글 수호대, 출동!' }
  ];
  const ENDING = { gc: [
    { a: 'crack', t: '쩌적! 덜컹이 가슴의 자물쇠가 부서졌어요.' },
    { a: 'awake', t: '"고마워. 나는 원래 이 다리를 지키던 돌이야." 덜컹이가 친구가 됐어요.' },
    { a: 'key', t: '덜컹이가 첫 번째 열쇠를 줬어요. 열쇠 11개를 모으면 대왕을 만날 수 있어요.' },
    { a: 'next', t: '저기 세종에서 안개가 피어올라요. 다음은 누구일까요?' }
  ] };

  const CSS = `
.kg{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:rgb(10,10,20);color:rgb(244,244,250);font-family:"Noto Sans KR",sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.kg *{box-sizing:border-box}.kg [hidden]{display:none!important}
.kg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.kg button{font:700 16px "Noto Sans KR",sans-serif;border:0;border-radius:14px;cursor:pointer;min-height:44px;padding:0 16px;background:rgb(38,40,60);color:rgb(255,255,255);white-space:nowrap}
.kg button.kgP{background:${PINK};color:rgb(0,0,0);font-size:19px;min-height:54px}
.kg button:focus-visible{outline:3px solid ${SKYB};outline-offset:2px}
.kgM,.kgPl,.kgSt{position:absolute;inset:0;display:flex;flex-direction:column}
.kgTop{position:relative;z-index:1;padding:10px 12px 8px;background:linear-gradient(rgba(8,10,24,.92),rgba(8,10,24,.72));flex:none}
.kgTop h2{margin:0;font:400 clamp(21px,3.4vw,34px)/1.15 ${HAN};display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.kgTop h2 small{font:700 14px ${NOTO};color:rgb(168,174,196)}
.kgW{display:flex;gap:6px;overflow-x:auto;margin-top:8px;padding-bottom:2px;scrollbar-width:none}.kgW::-webkit-scrollbar{display:none}
.kgW span{flex:none;display:flex;align-items:center;gap:5px;height:32px;padding:0 11px;border-radius:16px;background:rgba(255,255,255,.08);color:rgb(150,156,178);font:700 13px ${NOTO}}
.kgW span.on{background:rgb(255,255,255);color:rgb(0,0,0)}
.kgA{position:relative;flex:1;min-height:0}
.kgN{position:absolute;width:66px;height:66px;margin:-33px 0 0 -33px;padding:0!important;border-radius:50%!important;border:4px solid rgb(20,22,36)!important;background:rgb(74,78,104)!important;color:rgb(206,210,228)!important;font:800 30px/1 ${NUM}!important;box-shadow:0 5px 0 rgba(0,0,0,.45)}
.kgN.ok{background:rgb(255,255,255)!important;color:rgb(20,22,36)!important}
.kgN.now{background:${PINK}!important;color:rgb(0,0,0)!important;animation:kgb 1.2s ease-in-out infinite}
.kgN.sel{outline:4px solid ${SKYB};outline-offset:3px}
.kgN.boss{width:92px;height:92px;margin:-46px 0 0 -46px;font:400 22px/1 ${HAN}!important}
.kgN i{position:absolute;left:50%;top:calc(100% + 7px);transform:translateX(-50%);font:700 13px/1.2 ${NOTO};font-style:normal;color:rgb(255,255,255);text-shadow:0 1px 3px rgb(0,0,0),0 0 6px rgb(0,0,0);white-space:nowrap}
@keyframes kgb{50%{transform:scale(1.09)}}
.kgC{position:relative;z-index:1;flex:none;display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:center;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:rgb(18,19,34);border-top:2px solid rgb(46,48,74)}
.kgC b{font:400 clamp(21px,3vw,30px)/1.15 ${HAN}}.kgC p{margin:0;font-size:15px;line-height:1.45;color:rgb(226,228,240)}.kgC p em{font-style:normal;color:rgb(160,166,188);font-size:14px}.kgC .kgP{grid-row:1/4;grid-column:2;min-width:96px}
.kgC .tg{color:${SKYB};font-weight:700}
.kgX{position:absolute;z-index:3;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));min-height:40px!important;padding:0 13px!important;background:rgba(12,13,26,.82)!important;font-size:14px!important}
.kgSt{z-index:5;background:rgb(6,6,16)}.kgSt p{position:absolute;z-index:1;left:0;right:0;bottom:0;margin:0;padding:clamp(44px,9vh,110px) clamp(18px,7vw,120px) calc(clamp(74px,12vh,104px) + env(safe-area-inset-bottom));text-align:center;font:400 clamp(23px,4.3vw,54px)/1.42 ${HAN};background:linear-gradient(rgba(6,6,16,0),rgba(6,6,16,.86) 42%);word-break:keep-all;text-wrap:balance;text-shadow:0 2px 8px rgb(0,0,0);pointer-events:none}
.kgSt div{position:absolute;z-index:2;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;gap:10px}.kgSt div button{min-height:48px}
.kgR{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(6,7,18,.74)}
.kgR>div{width:min(620px,100%);max-height:100%;overflow:auto;padding:20px 18px;border-radius:22px;background:rgb(22,23,40);border:2px solid rgb(58,60,92);text-align:center}
.kgR h3{margin:0 0 6px;font:400 clamp(30px,6vw,48px)/1.12 ${HAN};color:${PINK}}.kgR h3.w{color:rgb(255,255,255)}
.kgR p{margin:6px 0;font-size:17px;line-height:1.5}.kgR p.d{color:rgb(168,174,196);font-size:15px}
.kgR ul{list-style:none;margin:12px 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:7px;text-align:left}.kgR li{display:flex;align-items:center;gap:9px;padding:8px 11px;border-radius:13px;background:rgb(34,36,58);font-size:15px;line-height:1.3}.kgR li b{font:800 20px/1 ${NUM}}.kgR li canvas{position:static;width:28px;height:28px;flex:none}
.kgB{display:flex;gap:9px;justify-content:center;margin-top:14px;flex-wrap:wrap}.kgB button{flex:1 1 130px;max-width:260px}
@media (max-height:480px){.kgTop{padding:5px 12px}.kgW{display:none}.kgC{padding:7px 14px}.kgN{width:52px;height:52px;margin:-26px 0 0 -26px;font-size:24px!important}.kgN.boss{width:70px;height:70px;margin:-35px 0 0 -35px;font-size:18px!important}.kgN i{top:calc(100% + 2px);font-size:12px}}
@media (prefers-reduced-motion:reduce){.kgN.now{animation:none}}`;

  function mount(el, opt) {
    if (!document.getElementById('kgCss')) { const s = document.createElement('style'); s.id = 'kgCss'; s.textContent = CSS; document.head.appendChild(s); }
    const D = window.DaeseRider, place = PLACES[0], root = document.createElement('div'); root.className = 'kg'; el.appendChild(root);
    root.innerHTML = `<div class="kgM"><div class="kgTop"><h2></h2><div class="kgW"></div></div><div class="kgA"><canvas></canvas></div><div class="kgC"></div></div><div class="kgPl" hidden><canvas></canvas><button type="button" class="kgX">그만하기</button></div><div class="kgR" hidden><div></div></div><div class="kgSt" hidden><canvas></canvas><p aria-live="polite"></p><div><button type="button" class="kgSk">넘기기</button><button type="button" class="kgP">다음</button></div></div>`;
    const q = s => root.querySelector(s), MP = q('.kgM'), PL = q('.kgPl'), RS = q('.kgR'), ST = q('.kgSt'), cv = PL.querySelector('canvas'), g = cv.getContext('2d'), mc = MP.querySelector('canvas'), sc = ST.querySelector('canvas');
    let t = 0, mode = 'map', R = [], sel = null, prog = Object.assign({ done: 0, hp: 1, won: false, seen: {} }, opt.progress || {}), W = 1, H = 1, dpr = 1, S = 40, G = 400, cam = 0, pops = [], bagged = [], flash = 0, shake = 0;

    // ---------- 소리 (파일 없이 짧은 음) ----------
    let ac = null; const tone = (f, d, o) => { if (opt.mute && opt.mute()) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') return; o = o || {}; const n = ac.currentTime + (o.at || 0), os = ac.createOscillator(), v = ac.createGain(); os.type = o.type || 'triangle'; os.frequency.setValueAtTime(f, n); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, n + d); v.gain.setValueAtTime(0, n); v.gain.linearRampToValueAtTime(o.v || .12, n + .012); v.gain.exponentialRampToValueAtTime(.0008, n + d); os.connect(v).connect(ac.destination); os.start(n); os.stop(n + d + .03); } catch (e) { } };
    root.addEventListener('pointerdown', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } });
    const snd = { go: () => tone(880, .35), tick: () => tone(523, .12), ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .09 })), no: () => [392, 330].forEach((f, i) => tone(f, .25, { at: i * .14 })), jump: () => tone(330, .25, { to: 760 }), hit: () => tone(140, .35, { to: 50, type: 'sawtooth', v: .1 }), blast: () => { tone(90, 1.1, { to: 900, type: 'sawtooth', v: .08 }); tone(60, 1.2, { at: 1.1, to: 30, type: 'square', v: .1 }); }, brief: () => [440, 587].forEach((f, i) => tone(f, .18, { at: i * .12 })) };

    // ---------- 선수 ----------
    function pull() {
      const L = opt.riders() || [], keys = L.map(d => d.key);
      R = R.filter(r => keys.includes(r.key));
      L.forEach((d, i) => { let r = R.find(x => x.key === d.key); if (!r) { r = { key: d.key, ph: A.rnd(i) * 6, wh: 0, v: 0, cad: 0, cads: [], sq: 0, st: { hard: 0, band: 0, save: 0, on: 0, all: 0, jump: 0 }, off: 99, y: 0, air: 0 }; R.push(r); } r.look = D.parse(d.look) || D.base(i); r.bike = d.bike && window.DaeseBikes ? window.DaeseBikes.get(d.bike) : null; r.role = d.role == null ? i % 6 : d.role; r.h = clamp(1 + ((+d.h || 145) - 145) / 145 * 1.15, .78, 1.2); r.in = d.live === false ? 0 : Math.max(0, +d.cad || 0); r.live = d.live !== false; if (mode === 'map' || !r.rec) r.rec = recOf(d); });
      R.sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
    }
    /** 한 번 튄 값은 버리고(가운데 값) 부드럽게 */
    function feed(r, dt) {
      r.cads.push(r.in); if (r.cads.length > 5) r.cads.shift(); const m = r.cads.slice().sort((a, b) => a - b)[r.cads.length >> 1]; r.cad = mix(r.cad, m, 1 - Math.exp(-dt * 7)); if (r.cad < 1) r.cad = 0;
      r.off = r.cad > 15 ? 0 : r.off + dt; r.ph += r.cad / 60 * TAU * dt; const e = clamp(r.cad / r.rec[5], 0, 1.15); r.e = e; r.v = mix(r.v, 2.5 + e * 8.5, 1 - Math.exp(-dt * 3)); if (r.cad < 5) r.v = mix(r.v, 1.2, dt); r.wh += r.v / .25 * dt;
      if (M && M.on && inA(r)) { r.st.all += dt; if (r.cad > 15) r.st.on += dt; if (e > .8) r.st.hard += dt; }
    }
    const here = r => r.off < AWAY, frac = (r, d) => Math.min(CAP, r.cad / r.rec[d]);
    let M = null, B = null, Q = null;   // M 지금 미션, B 보스전, Q 이야기
    const inA = r => !M || !M.A || M.A.includes(r.key);
    const team = () => R.filter(r => inA(r) && here(r));
    const avg = d => { const L = team(); return L.length ? L.reduce((a, r) => a + frac(r, d), 0) / L.length : 0; };
    const slowRpm = r => clamp(r.rec[5] * SLOW[0], SLOW[1], SLOW[2]);
    const bandRpm = (r, m) => m.k === 'sneak' ? slowRpm(r) : r.rec[5] * m.p;
    const pop = (s, x, y, c, z) => pops.push({ s, x, y, c: c || 'rgb(255,255,255)', z: z || 1, t: 0 });

    // ---------- 미션 엔진: 스테이지와 보스가 같이 써요 ----------
    /** m: 미션. 돌려주는 것: o.val 지금 값, o.zone [낮은, 높은] 목표 자리, o.prog 0~1, o.left 남은 초, o.word 지금 할 일, done 'ok' | 'no' */
    function start(m, A0) {
      M = Object.assign({ on: false, T: 0, acc: 0, good: 0, i: 0, slipT: 0, o: { val: 0, zone: null, prog: 0, left: 0, word: '' }, done: '' }, { m, A: A0 || null }); M.jumps = null; M.base = m.k === 'sneak' || m.k === 'band'; M.roll = []; for (const r of R) { r.out = 0; r.need = null; }
      if (m.as === 'jump') M.jumps = [{ c: 1e6 }]; if (m.k === 'ghost') { M.gs = 0; M.ms = 0; } if (m.k === 'tug') M.pos = 0; if (m.k === 'sneak') M.wake = 0; if (m.k === 'pulse') M.next = m.gap * .8; if (m.k === 'swap' || m.k === 'save') M.seen = 1;
    }
    /** 이 아이가 지금 내야 할 케이던스 (예시 아이들과 혼자 탈 때의 목표 숫자) */
    function want(r) {
      if (!M) return 0; const m = M.m; if (!inA(r)) return slowRpm(r);
      if (m.k === 'band' || m.k === 'sneak') return bandRpm(r, m);
      if (m.k === 'pulse') return r.rec[5] * (M.hot ? m.p + .06 : .45); if (m.k === 'steps') return r.rec[m.D] * (m.list[M.i] || .9);
      if (m.k === 'lights') return r.rec[5] * (M.green ? m.p + .06 : .4); if (m.k === 'swap') return M.side === side(r) ? r.rec[m.D] * (m.p + .05) : slowRpm(r);
      if (m.k === 'blast') return r.rec[5] * 1.02; return r.rec[m.D] * m.p * (M.on ? 1.02 : 1);
    }
    const side = r => R.indexOf(r) % 2;
    function bandTick(dt, m) {
      const L = team(); let inn = 0, over = 0, dev = 0; for (const r of L) { const w = bandRpm(r, m), d = r.cad - w; dev += clamp(d / m.tol, -3, 3); if (Math.abs(d) <= m.tol) { r.out = 0; r.st.band += dt; } else r.out += dt; if (r.out < GRACE) inn++; if (d > m.tol && r.out >= GRACE) over++; }
      const n = L.length || 1; M.dev = mix(M.dev || 0, dev / n, 1 - Math.exp(-dt * 5)); return { inn: inn / n, over: over / n, n: L.length };
    }
    function tick(dt) {
      const m = M.m, o = M.o, L = team(); if (!L.length) { o.word = '페달을 돌려요'; M.idle = (M.idle || 0) + dt; return; } M.idle = 0; M.T += dt; const end = k => { if (!M.done) M.done = k; };
      if (m.k === 'avg' || m.k === 'ghost' || m.k === 'slip' || m.k === 'save') {
        const u = avg(m.D); o.zone = [m.p, 1.3]; o.val = u;
        if (!M.on) { o.word = '빠르기를 올려요'; if (u >= m.p * .94 || M.T > 9) { M.on = true; M.T = 0; snd.go(); } o.left = m.win; return; }   // 목표에 닿으면 그때부터 시간을 재요
        let k = 1; if (m.k === 'slip') { M.hist = (M.hist || []); M.hist.push([M.T, u]); while (M.hist.length && M.hist[0][0] < M.T - 1.2) M.hist.shift(); if (M.slipT > 0) { M.slipT -= dt; k = .25; } else if (M.hist[0][1] - u > .16) { M.slipT = 1.3; M.hist.length = 0; pop('미끌!', W * .35, H * .5, SKYB, 1.4); snd.no(); } }
        M.acc += u * dt * k; o.mean = M.acc / Math.max(.3, M.T); o.val = o.mean; o.left = m.win - M.T; o.prog = clamp(M.T / m.win, 0, 1); o.word = M.slipT > 0 ? '미끄러졌어요! 다시 부드럽게' : o.mean >= m.p ? '좋아요, 이대로!' : '조금만 더!';
        if (m.k === 'ghost') { M.gs += m.p * (1 + .13 * Math.sin(M.T * .55)) * dt; M.ms += u * dt; o.val = u; o.word = M.ms >= M.gs ? '앞서고 있어요!' : '따라잡아요!'; }
        if (M.T >= m.win) end((m.k === 'ghost' ? M.ms / (m.win) : o.mean) >= m.p - .005 ? 'ok' : 'no'); o.final = m.k === 'ghost' ? M.ms / Math.max(.3, M.T) : o.mean;
      } else if (m.k === 'hold') { const u = avg(m.D); M.on = true; o.val = u; o.zone = [m.p, 1.3]; if (u >= m.p) M.acc += dt; o.prog = M.acc / m.need; o.left = Math.max(0, m.need - M.acc); o.word = '살살 돌려요'; if (M.acc >= m.need) end('ok'); else if (M.T > m.lim) end('ok'); }
      else if (m.k === 'band' || m.k === 'sneak') {
        M.on = true; const b = bandTick(dt, m), sl = m.k === 'sneak'; M.acc += dt * b.inn; o.prog = M.acc / m.need; o.left = Math.max(0, m.need - M.acc); o.band = clamp(M.dev, -2.2, 2.2); o.word = b.inn > .8 ? (sl ? '쉿, 잘하고 있어요' : '딱 좋아요!') : M.dev > 0 ? '조금 천천히' : '조금 더 빠르게';
        if (sl) { M.wake = clamp(M.wake + (b.over > .34 ? dt * b.over * .34 : -dt * .2), 0, 1); if (M.wake >= 1) end('no'); } if (M.acc >= m.need) end('ok'); else if (M.T > m.lim) end('no');
      } else if (m.k === 'pulse') {
        M.on = true; M.next -= dt; const u = avg(m.D), jump = m.as === 'jump'; M.hot = M.next < m.dur; o.val = u; o.zone = [m.p, 1.3]; o.prog = M.i / m.cnt; o.pips = [M.i, m.cnt, M.res || (M.res = [])];
        if (jump) { const j = M.jumps[0], L0 = lead(); if (M.next > 3.4) j.c = L0.s + L0.v * M.next + 1.7; else M.next = Math.max(0, (j.c - 1.75 - L0.s) / Math.max(1, L0.v)); }   // 점프대가 보이기 시작하면 자리를 굳히고, 닿는 순간을 거리로 재요
        M.roll.push([t, u]); while (M.roll.length && M.roll[0][0] < t - (m.as === 'gust' ? 4.2 : 1.2)) M.roll.shift(); const mean = M.roll.reduce((a, x) => a + x[1], 0) / (M.roll.length || 1); o.word = M.hot ? '지금! 힘껏!' : '숨을 고르고 기다려요'; o.hot = M.hot; o.soon = clamp(1 - M.next / m.gap, 0, 1);
        if (M.next <= 0) { const ok = Math.max(mean, m.as === 'gust' ? 0 : u) >= m.p; M.i++; M.res.push(ok); if (ok) M.good++; if (m.as !== 'gust') for (const r of L) { r.air = ok ? .001 : 0; r.airT = jump ? clamp(7.4 / r.v, .55, 1.1) : .8; r.bonk = ok ? 0 : .5; if (ok) r.st.jump++; } if (ok) snd.jump(); else snd.no(); pop(ok ? (jump ? '날았다!' : m.as === 'gust' ? '이겼다!' : '피했다!') : '아깝다!', W * .36, H * .46, ok ? PINK : 'rgb(255,255,255)', 1.5); M.next = m.gap; M.roll = []; if (jump) { M.jumps.unshift({ c: 1e6 }); M.jumps.length = Math.min(2, M.jumps.length); } const left = m.cnt - M.i; if (M.good >= m.ok && m.as !== 'rock' || (left === 0 && M.good >= m.ok)) M.fin = ok ? 1.1 : .5, M.finK = 'ok'; else if (M.good + left < m.ok) M.fin = 1, M.finK = 'no'; } if (M.fin) { M.fin -= dt; if (M.fin <= 0) end(M.finK); } o.final = M.good; }
      else if (m.k === 'steps') {
        const u = avg(m.D), p = m.list[M.i]; M.on = true; o.val = u; o.zone = [p, 1.3]; M.st = (M.st || 0) + dt; if (M.st > 2) { M.acc += u * dt; o.val = mix(u, M.acc / (M.st - 2), .5); } o.left = m.sec + 2 - M.st; o.prog = (M.i + clamp(M.st / (m.sec + 2), 0, 1)) / m.list.length; o.pips = [M.i, m.list.length, M.res || (M.res = [])]; o.word = `${M.i + 1}번째 계단`;
        if (M.st >= m.sec + 2) { const ok = M.acc / m.sec >= p - .005; M.st = 0; M.acc = 0; if (ok) { M.res.push(true); M.i++; snd.jump(); pop('한 계단 위로!', W * .36, H * .46, PINK, 1.4); } else { M.miss = (M.miss || 0) + 1; snd.no(); pop('이 계단을 다시!', W * .36, H * .46, 0, 1.4); } if (M.i >= m.list.length) end('ok'); else if (M.miss > 1) end('no'); } o.final = M.i;
      } else if (m.k === 'lights') {
        M.on = true; const seg = Math.floor(M.T / m.sec), in0 = M.T % m.sec, u = avg(5); M.green = seg % 2 === 0; M.sig = in0; o.val = u; o.zone = M.green ? [m.p, 1.3] : [0, m.lo]; o.word = M.green ? '빠르게!' : '천천히!'; o.left = m.cnt * 2 * m.sec - M.T; o.prog = M.T / (m.cnt * 2 * m.sec); if (seg !== M.seg) { M.seg = seg; (M.green ? snd.go : snd.tick)(); }
        if (in0 > 2) { M.acc += dt; if (M.green ? u >= m.p : u <= m.lo + .06) M.good += dt; } o.final = M.good / Math.max(.1, M.acc); if (o.left <= 0) end(o.final >= .6 ? 'ok' : 'no'); }
      else if (m.k === 'tug') { const u = avg(m.D); M.on = true; o.val = u; o.zone = [m.p, 1.3]; if (M.T > 2.5) M.pos = clamp(M.pos + (u - m.p - .04 * Math.sin(M.T * 1.3)) * dt * .55, -1, 1); o.left = m.win + 2.5 - M.T; o.prog = clamp(M.T / (m.win + 2.5), 0, 1); o.word = M.pos >= 0 ? '당긴다! 계속!' : '끌려가요! 힘껏!'; o.final = u; if (M.pos >= 1 || o.left <= 0) end(M.pos >= -.02 ? 'ok' : 'no'); }
      else if (m.k === 'swap') {
        M.on = true; const seg = Math.floor(M.T / m.sec), LL = L.filter(r => R.length < 2 || side(r) === seg % 2), u = LL.length ? LL.reduce((a, r) => a + frac(r, m.D), 0) / LL.length : m.p; M.side = R.length < 2 ? (seg % 2 ? -1 : 0) : seg % 2; if (seg !== M.seg) { M.seg = seg; M.part = 0; snd.go(); } const solo1 = R.length < 2 && seg % 2; o.val = u; o.zone = solo1 ? [0, .6] : [m.p, 1.3]; o.word = M.side === 1 ? '달 편 힘껏!' : solo1 ? '잠깐 쉬어요' : '해 편 힘껏!'; o.left = m.cnt * m.sec - M.T; o.prog = M.T / (m.cnt * m.sec);
        if (M.T % m.sec > 2) { M.acc += dt; if (solo1 || u >= m.p - .02) M.good += dt; } o.final = M.good / Math.max(.1, M.acc); if (o.left <= 0) end(o.final >= .6 ? 'ok' : 'no'); }
      else if (m.k === 'blast') {   // 9초 안에서 가장 잘 나온 5초. 센서가 늦게 와도 괜찮아요
        M.on = true; const u = avg(5); M.roll.push([M.T, u, dt]); while (M.roll.length && M.roll[0][0] < M.T - m.win) M.roll.shift(); const s = M.roll.reduce((a, x) => a + x[1] * x[2], 0), d = M.roll.reduce((a, x) => a + x[2], 0); M.best = Math.max(M.best || 0, d > m.win * .96 ? s / d : 0); o.val = u; o.zone = [m.p, 1.3]; o.left = m.lim - M.T; o.prog = clamp(d > 1 ? s / d / m.p : 0, 0, 1); o.word = '있는 힘껏!!!'; o.hot = true; o.final = M.best; if (M.best >= m.p) end('ok'); else if (o.left <= 0) end('no'); }
    }
    const lead = () => R[0] || { s: 0, v: 3 };

    // ---------- 화면 크기 ----------
    function size() {
      const b = PL.hidden ? root.getBoundingClientRect() : PL.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); const big = b.width * b.height * dpr * dpr; if (big > 3.4e6) dpr *= Math.sqrt(3.4e6 / big); W = Math.max(2, Math.round(b.width)); H = Math.max(2, Math.round(b.height));
      for (const c of [cv, sc]) { if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } }
      const wide = W > H; S = B ? Math.min(W / (wide ? 15.5 : 9.6), H / (wide ? 9.2 : 15)) : Math.min(W / (wide ? 13 : 7.2), H / (wide ? 7.4 : 12)); G = H * (wide ? .8 : .7);
    }
    const V = sky => ({ W, H, S, G, cam, t, sky, amp: B ? .5 : M ? M.m.amp || .6 : .6, jumps: M && M.jumps, bridge: 1 });

    // ---------- 그리기: 경기 ----------
    const txt = (s, x, y, px, c, al, font, w, gg) => { const k = gg || g; k.font = font || `400 ${px}px ${HAN}`; k.textAlign = al || 'center'; k.textBaseline = 'middle'; let z = px; if (w) { const m = k.measureText(s).width; if (m > w) { z = px * w / m; k.font = k.font.replace(/[\d.]+px/, z + 'px'); } } k.fillStyle = c || 'rgb(255,255,255)'; k.fillText(s, x, y); return z; };
    const edge = (s, x, y, px, c, al, w, gg) => { const k = gg || g; k.font = `400 ${px}px ${HAN}`; k.textAlign = al || 'center'; k.textBaseline = 'middle'; if (w) { const m = k.measureText(s).width; if (m > w) { px *= w / m; k.font = `400 ${px}px ${HAN}`; } } k.lineJoin = 'round'; k.lineWidth = px * .2; k.strokeStyle = 'rgb(10,10,22)'; k.strokeText(s, x, y); k.fillStyle = c; k.fillText(s, x, y); return px; };
    /** i번째 선수의 자리: 세 줄로 비껴 서요 */
    function spot(i, n) { if (!B && n === 1) return { x: W * .34, lane: .55, k: 1 }; const rows = n > 4 ? 3 : n > 2 ? 2 : 1, row = i % rows, col = Math.floor(i / rows), cols = Math.ceil(n / rows), room = B ? W * (W > H ? .56 : .62) : W * .74, gap = Math.min(S * 2.15, (room - S * 1.4) / Math.max(1, cols - .3)); return { x: S * 1.35 + (cols - 1 - col) * gap + row * gap * .33, lane: .16 + row * .36, k: .86 + row * .07, row }; }
    function heroAt(r, x, lane, k, gl) {
      const s = cam + x / S, amp = B ? .5 : M ? M.m.amp || .6 : .6, J = M && M.jumps, gy = v => A.ground(v, amp, J), yb = gy(s - .46), yf = gy(s + .5); let y = (yb + yf) / 2, an = Math.atan2(yb - yf, .96), up = 0;
      if (r.air > 0) { const u = r.air, h = J ? 1.15 : 1.35; if (J) { const s0 = J[1] ? J[1].c - 1.7 : s, y0 = 1.25, y1 = 0; y = Math.max(mix(y0, y1, u), 0); void s0; } up = 4 * h * u * (1 - u); an = mix(-.42, .3, u); y = Math.max(y, J ? 0 : y); }
      const px = x, py = G + lane * S - (y + up) * S, ks = S * k; r.X = px; r.Y = py; g.save();
      g.globalAlpha = .34; g.fillStyle = 'rgb(0,0,0)'; g.beginPath(); g.ellipse(px, G + lane * S - (up ? gy(s) : y) * S + S * .02, S * .72 * k, S * .075, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      if (r.bonk > 0) { g.translate(Math.sin(t * 60) * S * .05, 0); } g.translate(px, py); g.rotate(an * .9); g.scale(ks, ks); A.hero(g, { look: r.look, bike: r.bike, role: r.role, ph: r.ph, wh: r.wh, t: t + r.ph * .01, k: clamp(r.e || 0, 0, 1), air: up > .1, sq: r.sq, h: r.h, glow: gl, tired: 0 }); g.restore();
      if (r.cad > 20 && r.e > .7 && !up) for (let i = 0; i < 3; i++) { const u = (t * 3 + i / 3 + r.ph * .01) % 1; g.fillStyle = `rgba(214,206,196,${.4 * (1 - u)})`; circ(g, px - S * k * (.6 + u * .9), py - S * .06 - u * S * .16, S * (.05 + u * .11)); g.fill(); }
    }
    const tagPx = () => clamp(Math.min(W * .024, H * .045), 13, 40);
    function tag(r, n) { const px = tagPx() * (n > 7 ? .9 : 1), c = ROLES[r.role].c; g.font = `800 ${px}px ${NUM}`; const w = g.measureText(r.key).width + px * 1.55, x = clamp(r.X, w / 2 + 2, W - w / 2 - 2), y = r.Y + px * .95; g.fillStyle = 'rgba(8,9,20,.82)'; rr(g, x - w / 2, y - px * .68, w, px * 1.36, px * .68); g.fill(); A.emblem(g, ROLES[r.role].id, x - w / 2 + px * .72, y, px * .36, rgb(c)); txt(r.key, x + px * .42, y + px * .05, px, here(r) ? 'rgb(255,255,255)' : 'rgb(150,154,172)', 'center', `800 ${px}px ${NUM}`); if (!here(r)) txt('쉬는 중', x, y + px * 1.3, px * .8, 'rgb(190,194,212)', 'center', `700 ${px * .8}px ${NOTO}`); }

    /** 위 판: 미션 이름, 지금 할 일, 큰 게이지. 멀리서도 보이게 화면 크기에 맞춰 커져요 */
    function panel() {
      const m = M.m, o = M.o, wide = W > H, ph = wide ? H * .2 : H * .17, pw = Math.min(W - 16, wide ? W * .74 : W), x = (W - pw) / 2, y = B ? (wide ? H * .085 : H * .075) : 8, pd = ph * .13, solo = R.length === 1 && !B;
      g.fillStyle = 'rgba(8,9,22,.84)'; rr(g, x, y, pw, ph, ph * .16); g.fill(); const f1 = Math.min(ph * .25, pw * .062), f2 = Math.min(ph * .27, pw * .07);
      const tx = x + pd * 1.3, ty = y + pd + f1 * .5; g.font = `400 ${f1}px ${HAN}`; const nw = g.measureText(m.name).width; txt(m.name, tx, ty, f1, 'rgb(176,182,206)', 'left'); void nw;
      // 남은 시간
      const cr = ph * .2, cx = x + pw - pd * 1.3 - cr, cy = y + pd + cr; if (o.pips) { const [i, n, res] = o.pips, pr = Math.min(ph * .085, pw * .024); for (let k = 0; k < n; k++) { const qx = x + pw - pd * 1.5 - pr - (n - 1 - k) * pr * 2.6; circ(g, qx, ty, pr); g.fillStyle = k < res.length ? (res[k] ? PINK : 'rgb(96,100,124)') : k === i ? 'rgb(255,255,255)' : 'rgb(50,53,78)'; g.fill(); } }
      else if (o.left > 0) { g.lineWidth = cr * .24; g.strokeStyle = 'rgb(54,57,84)'; circ(g, cx, cy, cr); g.stroke(); g.strokeStyle = 'rgb(255,255,255)'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, cr, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - o.prog, .001, 1)); g.stroke(); txt(String(Math.ceil(o.left)), cx, cy + cr * .06, cr * 1.1, 'rgb(255,255,255)', 'center', `800 ${cr * 1.1}px ${NUM}`); }
      // 지금 할 일 (제일 큰 글)
      const on = o.band != null ? Math.abs(o.band) <= 1 : o.zone && o.val >= o.zone[0] && o.val <= o.zone[1]; txt(o.word || '', tx, y + ph * .5, f2, o.hot ? PINK : 'rgb(255,255,255)', 'left', null, pw - pd * 3 - cr * 2.6);
      // 게이지
      const bx = tx, bw = pw - pd * 2.6, bh = ph * .2, by = y + ph - pd - bh, big = solo ? `${Math.round(R[0].cad)}` : o.band != null ? '' : `${Math.round(o.val * 100)}%`, bigW = big ? Math.min(ph * .95, pw * .24) : 0, gw = bw - bigW;
      g.fillStyle = 'rgb(44,47,72)'; rr(g, bx, by, gw, bh, bh / 2); g.fill(); g.save(); rr(g, bx, by, gw, bh, bh / 2); g.clip();
      if (o.band != null) { const X = v => bx + gw * (.5 + v / 4.6); g.fillStyle = 'rgba(84,214,255,.24)'; g.fillRect(X(-1.35), by, X(1.35) - X(-1.35), bh); g.fillStyle = SKYB; g.fillRect(X(-1), by, X(1) - X(-1), bh); g.restore(); const mx = X(o.band); g.fillStyle = on ? PINK : 'rgb(255,255,255)'; circ(g, mx, by + bh / 2, bh * .74); g.fill(); g.lineWidth = bh * .12; g.strokeStyle = 'rgb(10,10,22)'; g.stroke(); txt('느림', bx + bh * .5, by + bh / 2, bh * .62, 'rgb(190,194,214)', 'left', `700 ${bh * .62}px ${NOTO}`); txt('빠름', bx + gw - bh * .5, by + bh / 2, bh * .62, 'rgb(190,194,214)', 'right', `700 ${bh * .62}px ${NOTO}`); }
      else if (o.zone) { const X = v => bx + gw * clamp(v / 1.15, 0, 1); g.fillStyle = 'rgba(84,214,255,.3)'; g.fillRect(X(o.zone[0]), by, X(o.zone[1]) - X(o.zone[0]), bh); g.fillStyle = on ? PINK : 'rgb(240,240,250)'; g.fillRect(bx, by, X(o.val) - bx, bh); g.restore(); const lx = X(o.zone[0] > 0 ? o.zone[0] : o.zone[1]); g.fillStyle = SKYB; g.fillRect(lx - bh * .08, by - bh * .2, bh * .16, bh * 1.4); const need = solo ? `목표 ${Math.round(R[0].rec[m.D || 5] * (o.zone[0] || o.zone[1]))}` : `${Math.round((o.zone[0] || o.zone[1]) * 100)}%`; txt(need, clamp(lx, bx + bh * 1.6, bx + gw - bh * 1.6), by - bh * .66, bh * .78, SKYB, 'center', `700 ${bh * .78}px ${NOTO}`); }
      else g.restore();
      if (big) txt(big, x + pw - pd * 1.2, by + bh * .36, Math.min(ph * .46, bigW * .62), on ? PINK : 'rgb(255,255,255)', 'right', `800 ${Math.min(ph * .46, bigW * .62)}px ${NUM}`);
      if (solo && o.band == null && big) txt('rpm', x + pw - pd * 1.2, by + bh * 1.16, bh * .5, 'rgb(150,156,180)', 'right', `700 ${bh * .5}px ${NOTO}`);
      M.py = y + ph;
    }
    function popDraw() { for (const p of pops) { const u = p.t / 1.3, px = Math.min(W * .07, H * .1) * p.z * (1 + .25 * (1 - smooth(u * 5))); g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; edge(p.s, clamp(p.x, W * .2, W * .8), p.y - u * H * .07, px, p.c, 'center', W * .8); } g.globalAlpha = 1; pops = pops.filter(p => p.t < 1.3); }

    function drawStage() {
      const m = M.m, v = V(m.sky), gust = m.as === 'gust' ? (M.gustA = mix(M.gustA || 0, M.hot ? 1 : .08, .06)) : 0; A.scenery(g, v); A.track(g, v);
      // 코스 이름 표지판
      for (let i = Math.floor(cam / 60); i < (cam + W / S) / 60 + 1; i++) { const x = (i * 60 + 12 - cam) * S; if (x < -S * 3 || x > W + S * 3) continue; const y = G - S * .15; g.fillStyle = 'rgb(120,84,56)'; g.fillRect(x - S * .05, y - S * 1.5, S * .1, S * 1.5); g.fillStyle = 'rgb(246,240,222)'; rr(g, x - S * .85, y - S * 2.0, S * 1.7, S * .62, S * .1); g.fill(); txt(m.c, x, y - S * 1.68, S * .36, 'rgb(50,36,28)', 'center', null, S * 1.5); }
      const n = R.length, sp = R.map((r, i) => spot(i, n)); let order = R.map((r, i) => i).sort((a, b) => sp[a].lane - sp[b].lane);
      if (m.k === 'ghost') { const d = clamp((M.gs - M.ms) * 1.9, -3.2, 5), gx = (n === 1 ? W * .34 : S * 4.5) + d * S, gr = M.gr || (M.gr = { look: D.base(0), role: 2, ph: 0, wh: 0, rec: { 5: 100 }, h: 1, e: .8 }); gr.ph += .03 * 13 * .55; gr.wh += .5; const s = cam + gx / S, y = A.ground(s, m.amp); g.save(); g.globalAlpha = .82; g.translate(gx, G + S * .06 - y * S); g.rotate(Math.atan2(A.ground(s - .46, m.amp) - A.ground(s + .5, m.amp), .96)); g.scale(S * .98, S * .98); A.hero(g, { look: gr.look, role: 2, ph: gr.ph, wh: gr.wh, t, k: .8, h: 1.02, shadow: 1, glow: .5 }); g.restore(); edge(m.me ? '어제의 나' : '그림자', gx, G + S * .06 - y * S - S * 1.95, tagPx() * 1.1, 'rgb(214,170,255)'); }
      for (const i of order) { heroAt(R[i], sp[i].x, sp[i].lane, n === 1 ? 1 : sp[i].k, m.sky === 'night' ? .7 : 0); }
      for (const i of order) tag(R[i], n); A.weather(g, v, gust);
      if (m.k === 'pulse' && M.hot) { const u = .5 + .5 * Math.sin(t * 14); g.globalAlpha = .5 + .5 * u; edge(m.as === 'jump' ? '점프!' : '바람이다!', W * .5, M.py ? M.py + H * .075 : H * .35, Math.min(H * .11, W * .13), PINK); g.globalAlpha = 1; }
      panel(); popDraw();
    }

    // ---------- 보스전 ----------
    function bossStart() {
      const c = BOSS[place.id]; B = { c, q: c.list.slice(), hp: prog.hp, gauge: 0, st: 'intro', T: 0, seen: {}, hit: 0, throwing: 0, shield: 1, rocks: [], cages: [], time: 0, tries: 0, more: 0, log: [], bag: [] }; for (const r of R) r.st = { hard: 0, band: 0, save: 0, on: 0, all: 0, jump: 0 }; M = null; openPlay(); snd.hit();
    }
    /** 세 명 뽑기: 모두 한 번씩 뽑힐 때까지 같은 아이가 또 뽑히지 않아요. 적게 온 날은 수를 줄여요 */
    function pick() { const L = R.filter(here), n = L.length, k = n >= 6 ? 3 : n >= 3 ? 2 : 1; let bag = B.bag.filter(x => L.some(r => r.key === x)); if (bag.length < k) { const rest = L.map(r => r.key).filter(x => !bag.includes(x)).sort(() => Math.random() - .5); bag = bag.concat(rest); } const out = bag.slice(0, k); B.bag = bag.slice(k); return out; }
    function nextMission(force) {
      let id = force || B.q.shift(); if (!id) id = B.gauge >= B.c.full ? 'blast' : B.c.more[B.more++ % B.c.more.length]; if (id === 'blast' && B.gauge < B.c.full) { B.q.unshift('blast'); id = B.c.more[B.more++ % B.c.more.length]; } if (id === 'save' && R.filter(here).length < 2) id = 'lights';
      const m = MISSIONS[id]; let A0 = null; if (id === 'save') { A0 = pick(); B.cages = R.filter(r => !A0.includes(r.key)).map(r => r.key); B.open = 0; } B.id = id; start(m, A0); B.st = 'brief'; B.T = 0; B.first = !B.seen[id]; B.seen[id] = 1; B.len = B.first ? 6.5 : 4; snd.brief(); B.rocks = [];
    }
    function bossTick(dt) {
      B.T += dt; B.hit = Math.max(0, B.hit - dt * 2.5); B.time += dt; const boss = B;
      if (B.st === 'intro') { if (B.T > 3.2) nextMission(); return; }
      if (B.st === 'brief') { const c0 = Math.ceil(boss.len + 3 - B.T); if (B.T > B.len && c0 !== B.c0) { B.c0 = c0; if (c0 > 0) snd.tick(); } if (B.T >= B.len + 3) { B.st = 'play'; B.T = 0; snd.go(); } return; }   // 설명하는 동안은 시간이 안 가고 보스도 안 움직여요
      if (B.st === 'play') {
        // 구하러 간 아이의 센서가 끊기면 잡혀 있던 다른 아이가 대신 나와요
        if (B.id === 'save') for (const k of M.A.slice()) { const r = R.find(x => x.key === k); if (!r || r.off > 3.5 && M.T > 4) { const alt = R.filter(x => B.cages.includes(x.key) && here(x))[0]; if (alt) { M.A = M.A.filter(x => x !== k).concat(alt.key); B.cages = B.cages.filter(x => x !== alt.key).concat(r ? [k] : []); pop(`${alt.key} 교대!`, W * .4, H * .5, SKYB, 1.2); } } }
        tick(dt); B.shield = M.m.shield ? 1 - clamp(M.o.prog, 0, 1) : Math.max(0, B.shield - dt); if (M.m.as === 'rock') B.throwing = M.next < 1.9 ? smooth((1.9 - M.next) / .7) * (M.next < .75 ? 0 : 1) : 0; else B.throwing = 0;
        if (M.idle > 12) { finish(false); return; }
        if (M.done) { const ok = M.done === 'ok', id = B.id; B.log.push([id, ok, +(M.o.final || 0).toFixed(2)]); for (const r of R) if (ok && id === 'save' && M.A.includes(r.key)) r.st.save++;
          if (id === 'blast') { B.tries++; if (ok) { B.st = 'blast'; B.T = 0; snd.blast(); } else { B.gauge = Math.max(0, B.c.full - 1); B.q.unshift('sneak', 'blast'); after(false, '조금 모자랐어요', '숨을 고르고 한 번 더!'); } return; }
          if (id === 'save' && !ok) { B.saveN = (B.saveN || 0) + 1; if (B.saveN < 2) { B.q.unshift('save'); after(false, '문이 덜컹거려요', '다음 세 영웅이 구하러 가요'); } else { B.saveN = 0; B.open = .01; after(true, '낡은 문이 열렸어요', '모두 나왔어요'); gain(.5); } return; }
          if (ok) { snd.ok(); B.hit = 1; gain(1); if (id === 'save') B.open = .01; after(true, id === 'warm' ? '몸이 따뜻해졌어요' : id === 'sneak' ? '몰래 지나갔어요' : id === 'save' ? '친구들을 구했어요' : '성공!', id === 'sneak' ? '다리도 쉬었어요' : id === 'warm' ? '이제 시작이에요' : '필살기 힘이 모여요'); } else { snd.no(); gain(.4); after(false, '괜찮아요!', '보스도 조금 지쳤어요'); } } return; }
      if (B.st === 'after') { if (B.open) B.open = Math.min(1, B.open + dt * 1.3); if (B.T > 2.6) { if (B.open >= 1) { B.cages = []; B.open = 0; } if (B.time > 840) finish(false); else nextMission(); } return; }
      if (B.st === 'blast') { if (B.T > 2.15 && !B.done1) { B.done1 = 1; B.hit = 1; flash = 1; shake = 1; B.hp = Math.max(0, B.hp - B.c.blast / 100); B.gauge = 0; if (B.hp < .2) B.hp = 0; snd.hit(); } if (B.T > 4.2) { B.done1 = 0; if (B.hp <= 0) finish(true); else after(true, '필살기 명중!', '보스가 휘청거려요'); } return; }
    }
    function gain(k) { B.gauge = Math.min(B.c.full, B.gauge + (B.id === 'warm' ? 0 : k >= 1 ? 1 : 0)); B.hp = Math.max(.06, B.hp - B.c.hit / 100 * k); }
    function after(ok, a, b) { B.st = 'after'; B.T = 0; B.msg = [ok, a, b]; B.throwing = 0; }
    function finish(win) { prog.hp = win ? 1 : B.hp; if (win) prog.won = true; const L = R.slice(), b = B; if (opt.save) opt.save({ type: 'boss', place: place.id, win, hp: b.hp, riders: L.map(r => r.key) }); if (win) { closePlay(); story(ENDING[place.id], () => bossResult(true, L, b)); } else bossResult(false, L, b); }
    /** 아이마다 잘한 점 하나. 견주지 않고 그 아이가 한 일만 적어요 */
    function praise(r, i) { const s = r.st, L = [[s.save > 0, `친구들을 구하러 달려갔어요`], [s.hard >= 12, `힘껏 달린 시간 ${Math.round(s.hard)}초`], [s.band >= 12, `박자를 지킨 시간 ${Math.round(s.band)}초`], [s.jump >= 3, `돌을 ${s.jump}번 뛰어넘었어요`], [s.all > 20 && s.on / s.all > .93, '끝까지 페달을 멈추지 않았어요']].filter(x => x[0]); return L.length ? L[i % L.length][1] : '오늘 끝까지 함께했어요'; }

    function drawBoss() {
      const v = V('boss'); g.save(); if (shake > 0) g.translate((Math.random() - .5) * shake * S * .4, (Math.random() - .5) * shake * S * .4); A.scenery(g, v); A.track(g, v); const wide = W > H, bx = W * (wide ? .8 : .73), by = G + S * .42, bs = S * (wide ? 1.06 : .86), m = M && M.m, asleep = m && m.k === 'sneak' && B.st !== 'after', tugx = m && m.k === 'tug' ? -M.pos * S * 1.2 : 0;
      const dist = Math.max(0, 1 - B.T / 1.4), ix = B.st === 'intro' ? dist * W * .5 : 0; g.save(); g.translate(bx + ix + tugx, by + (B.st === 'intro' ? Math.abs(Math.sin(B.T * 9)) * -S * .2 * dist : 0)); g.scale(bs, bs); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 0, 2.5, .3, 0, 0, TAU); g.fill(); A.stoneGiant(g, { t: asleep ? t * .4 : t, hp: B.hp, hit: B.hit, shield: B.shield, throwing: B.throwing, sleep: asleep && M.wake < .75, stun: B.st === 'after' && B.msg[0] && B.id === 'blast', roar: B.st === 'intro' ? smooth((B.T - 1.4) * 2) : 0 }); g.restore();
      if (asleep) for (let i = 0; i < 3; i++) { const u = (t * .4 + i / 3) % 1; g.globalAlpha = 1 - u; edge('Z', bx + S * (.4 + u * 1.4), by - bs * (4.6 + u * 1.4), S * (.4 + u * .5), 'rgb(214,220,255)'); g.globalAlpha = 1; }
      // 우리에 잡힌 아이들
      const free = R.filter(r => !B.cages.includes(r.key)), caught = R.filter(r => B.cages.includes(r.key));
      if (caught.length) { const n = caught.length, cols = Math.min(n, wide ? 5 : 4), rows = Math.ceil(n / cols), cs = S * (wide ? .5 : .62), cw = cols * 2.1 + .5, ch = 2.35, ty = (M && M.py || H * .3) + H * .02; for (let q = 0; q < rows; q++) { const row = caught.slice(q * cols, q * cols + cols), w = row.length * 2.1 + .5, X = W * (wide ? .3 : .38), Y = ty + cs * (ch + .75) * (q + 1) - cs * .5; g.strokeStyle = 'rgb(120,110,150)'; g.lineWidth = Math.max(1, S * .05); g.beginPath(); g.moveTo(X, Y - cs * ch); g.lineTo(X, Math.min(H * .05, Y - cs * ch)); g.stroke(); g.save(); g.translate(X, Y); g.scale(cs, cs); A.cage(g, w, ch, 0, B.open); row.forEach((r, i) => { g.save(); g.translate(-w / 2 + 1.35 + i * 2.1, -.12); g.scale(.95, .95); A.hero(g, { look: r.look, bike: r.bike, role: r.role, ph: r.ph, wh: r.wh, t, k: .1, h: r.h }); g.restore(); }); A.cage(g, w, ch, 1, B.open); g.restore(); row.forEach((r, i) => { const px = clamp(tagPx() * .86, 12, 30); edge(r.key, X + (-w / 2 + 1.3 + i * 2.1) * cs, Y + px * .9, px, 'rgb(255,255,255)'); }); }
        for (let i = 0; i < 2; i++) { g.save(); g.translate(W * (wide ? .3 : .38) + (i ? 1 : -1) * cw * cs * .62, ty + cs * 1.1 + Math.sin(t * 2 + i) * cs * .3); g.scale(cs * 1.1, cs * 1.1); A.minion(g, { t: t + i }); g.restore(); } if (B.st === 'play') edge('곧 구하러 와요. 살살 굴려요', W * (wide ? .3 : .42), ty + cs * (ch + .75) * rows + tagPx() * 1.15, tagPx() * 1.15, 'rgb(214,220,255)'); }
      // 영웅들
      const sp = free.map((r, i) => spot(i, free.length)), ord = free.map((r, i) => i).sort((a, b) => sp[a].lane - sp[b].lane);
      if (m && m.k === 'tug' && B.st !== 'brief') { g.strokeStyle = 'rgb(20,16,30)'; g.lineWidth = S * .16; const y = G - S * .55; for (const [w, c] of [[.18, 'rgb(20,16,30)'], [.1, 'rgb(236,196,120)']]) { g.strokeStyle = c; g.lineWidth = S * w; g.beginPath(); g.moveTo(S * .6, y + S * .2); g.quadraticCurveTo(W * .45, y + S * .2 * (1 - Math.abs(M.pos)), bx + tugx - bs * 1.9, by - bs * 1.9); g.stroke(); } }
      if (B.st === 'play' && m.as === 'rock' && M.next < .78 && M.next > 0) { const u = 1 - M.next / .78; B.rk = { u }; } else if (B.rk) { B.rk.u += .045; if (B.rk.u > 2.4) B.rk = null; } for (const i of ord) { const r = free[i], lit = m && m.k === 'swap' && B.st === 'play' && M.side === side(r) ? 1 : m && m.k === 'save' ? .8 : B.st === 'blast' ? 1 : m && m.k === 'blast' ? .5 + .5 * clamp(r.e || 0, 0, 1) : 0; heroAt(r, sp[i].x - tugx * .9, sp[i].lane, sp[i].k, lit); }
      for (const i of ord) { tag(free[i], free.length); if (m && m.k === 'swap' && (B.st === 'play')) { const r = free[i], sd = side(r); sunmoon(g, r.X, r.Y - S * 2.05, S * .26, sd, M.side === sd); } }
      if (B.rk) { const u = B.rk.u, x = mix(bx - bs * 1.9, -S, u / 2.2), y = u < 1 ? mix(by - bs * 4.6, G - S * .05, u * u) : G - S * .05 - Math.abs(Math.sin((u - 1) * 5)) * S * .5; g.save(); g.translate(x, y); g.scale(S, S); A.rock(g, .55, -t); g.restore(); }
      g.restore();
      // 보스 힘과 필살기 게이지
      const hw = Math.min(W - 24, W * (wide ? .5 : .96)), hh = H * (wide ? .034 : .02), hx = (W - hw) / 2, hy = H * (wide ? .022 : .038); txt(`${place.who} ${place.boss}`, hx, hy + hh * .5 - (wide ? 0 : hh * 1.15), wide ? hh * 1.05 : hh * 1.25, 'rgb(255,255,255)', wide ? 'right' : 'left'); g.fillStyle = 'rgba(8,9,22,.85)'; rr(g, hx + (wide ? hh * .5 : 0), hy, hw, hh, hh / 2); g.fill(); B.show = mix(B.show == null ? B.hp : B.show, B.hp, .06); g.fillStyle = 'rgb(176,92,255)'; rr(g, hx + (wide ? hh * .5 : 0) + 3, hy + 3, Math.max(hh - 6, (hw - 6) * B.show), hh - 6, hh / 2); g.fill();
      { const n = B.c.full, r = clamp(Math.min(H * .034, W * .034), 11, 34), x0 = W - r * 1.5 - (n - 1) * r * 2.5, y = H - r * 1.7 - (wide ? 0 : 4); g.fillStyle = 'rgba(8,9,22,.8)'; const lw = r * 5.2; rr(g, x0 - r * 1.5 - lw, y - r * 1.35, n * r * 2.5 + r * .7 + lw, r * 2.7, r * 1.3); g.fill(); txt(B.gauge >= n ? '필살기 준비!' : '필살기', x0 - r * 1.45, y, r * (B.gauge >= n ? .82 : 1.05), B.gauge >= n ? PINK : 'rgb(255,255,255)', 'right', null, lw * .92); for (let i = 0; i < n; i++) A.emblem(g, 'bolt', x0 + i * r * 2.5, y, r * (i < B.gauge ? 1 + .08 * Math.sin(t * 6 + i) : .9), i < B.gauge ? PINK : 'rgb(66,70,98)'); }
      if (B.st === 'play') { if (m.k === 'lights') lamp(); panel(); if (m.k === 'sneak' && M.wake > .05) { const px = Math.min(H * .05, W * .05); edge(M.wake > .6 ? '보스가 깨려고 해요!' : '쉿!', bx, by - bs * 5.6, px, 'rgb(255,214,120)', 'center', W * .5); } if (m.as === 'rock' && M.hot) { g.globalAlpha = .6 + .4 * Math.sin(t * 14); edge('돌이다! 점프!', W * .4, M.py + H * .075, Math.min(H * .1, W * .11), PINK); g.globalAlpha = 1; } }
      if (B.st === 'intro' && B.T > 1.2) edge('덜컹! 덜컹!', W * .4, H * .36, Math.min(W * .1, H * .14), 'rgb(206,150,255)');
      if (B.st === 'after') { const u = smooth(B.T * 4), px = Math.min(W * .105, H * .15); g.globalAlpha = B.T > 2.2 ? (2.6 - B.T) / .4 : 1; edge(B.msg[1], W / 2, H * .3, px * (1.3 - .3 * u), B.msg[0] ? PINK : 'rgb(255,255,255)', 'center', W * .92); edge(B.msg[2], W / 2, H * .3 + px * .95, px * .5, 'rgb(255,255,255)', 'center', W * .92); g.globalAlpha = 1; }
      if (B.st === 'blast') blastDraw(free, bx, by, bs); if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); } popDraw(); if (B.st === 'brief') brief();
    }
    function sunmoon(k, x, y, r, sd, on) { k.save(); k.globalAlpha = on ? 1 : .35; if (!sd) { k.strokeStyle = 'rgb(255,206,70)'; k.lineWidth = r * .22; k.lineCap = 'round'; k.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * .6; k.moveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2); k.lineTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6); } k.stroke(); circ(k, x, y, r); k.fillStyle = 'rgb(255,206,70)'; k.fill(); } else { k.fillStyle = 'rgb(176,206,255)'; k.beginPath(); k.arc(x, y, r * 1.15, .9, TAU - .9 + .0); k.quadraticCurveTo(x - r * .5, y, x + Math.cos(.9) * r * 1.15, y + Math.sin(.9) * r * 1.15); k.fill(); } k.restore(); }
    function lamp() { const r = Math.min(H * .085, W * .08), x = W * .5, y = M.py + r * 1.5; g.fillStyle = 'rgb(20,22,36)'; rr(g, x - r * 2.4, y - r * 1.2, r * 4.8, r * 2.4, r * .5); g.fill(); g.lineWidth = r * .1; g.strokeStyle = 'rgb(90,94,120)'; g.stroke(); for (const [dx, c, on] of [[-1.15, [255, 66, 76], !M.green], [1.15, [60, 226, 120], M.green]]) { if (on) { const gr = g.createRadialGradient(x + dx * r, y, 0, x + dx * r, y, r * 2.1); gr.addColorStop(0, rgb(c, .6)); gr.addColorStop(1, rgb(c, 0)); g.fillStyle = gr; g.fillRect(x + dx * r - r * 2.1, y - r * 2.1, r * 4.2, r * 4.2); } circ(g, x + dx * r, y, r * .88); g.fillStyle = rgb(on ? c : mixC(c, [20, 22, 36], .8)); g.fill(); } }
    /** 필살기: 영웅마다 자기 무늬의 빛을 쏘고, 하나로 합쳐져 날아가요 */
    function blastDraw(L, bx, by, bs) {
      const T = B.T, ox = W * .45, oy = H * .38; g.fillStyle = `rgba(6,4,24,${.5 * smooth(T * 4) * (T > 3.4 ? clamp((4.2 - T) / .8, 0, 1) : 1)})`; g.fillRect(0, 0, W, H);
      if (T < 2.2) { L.forEach((r, i) => { const u = clamp((T - i * .05) / .9, 0, 1), c = ROLES[r.role].c, x0 = r.X || 0, y0 = (r.Y || 0) - S; if (T < 1.5) { const gr = g.createLinearGradient(x0, y0, ox, oy); gr.addColorStop(0, rgb(c, .15)); gr.addColorStop(1, rgb(c, .95)); g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = S * .16 * (1 + .3 * Math.sin(t * 20 + i)); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mix(x0, ox, .4), y0 - S * 1.5, mix(x0, ox, u), mix(y0, oy, u)); g.stroke(); A.emblem(g, ROLES[r.role].id, mix(x0, ox, u), mix(y0, oy, u) - Math.sin(u * 3.1) * S * .8, S * .4, rgb(c)); } });
        const fly = clamp((T - 1.5) / .65, 0, 1), x = mix(ox, bx, fly * fly), y = mix(oy, by - bs * 2.3, fly * fly), rad = S * (.3 + 1.05 * smooth(T / 1.5)); for (const [q, a] of [[2.3, .25], [1.5, .5]]) { const gr = g.createRadialGradient(x, y, 0, x, y, rad * q); gr.addColorStop(0, `rgba(255,61,154,${a})`); gr.addColorStop(1, 'rgba(255,61,154,0)'); g.fillStyle = gr; g.fillRect(x - rad * q, y - rad * q, rad * q * 2, rad * q * 2); } circ(g, x, y, rad); g.fillStyle = 'rgb(255,214,236)'; g.fill(); L.forEach((r, i) => { const a = t * 5 + i * TAU / L.length; A.emblem(g, ROLES[r.role].id, x + Math.cos(a) * rad * 1.15, y + Math.sin(a) * rad * 1.15, S * .24, rgb(ROLES[r.role].c)); }); edge('모글 대폭발!', W / 2, H * .15, Math.min(W * .12, H * .17), PINK, 'center', W * .9); }
      else { const u = (T - 2.15) / 1.4, x = bx, y = by - bs * 2.3; if (u < 1) { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = S * (1 + 6 * Math.sqrt(u)) * (.5 + .5 * A.rnd(i)), L2 = L[i % L.length] || { role: i % 6 }; g.globalAlpha = 1 - u; A.emblem(g, ROLES[L2.role].id, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, S * .3, rgb(ROLES[L2.role].c)); } g.globalAlpha = 1 - u; g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = S * .3 * (1 - u); circ(g, x, y, S * 5 * u); g.stroke(); g.globalAlpha = 1; } }
    }

    // ---------- 미션 설명: 화면 전체에 큰 그림 하나, 짧은 말 한 줄, 누가 하는지, 3·2·1 ----------
    function brief() {
      const m = M.m, T = B.T, cnt = T - B.len, wide = W > H, a = smooth(T * 3.5), u = Math.min(H, W * (wide ? .62 : 1.35)); g.globalAlpha = a; const bg = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, Math.max(W, H) * .75); bg.addColorStop(0, 'rgb(52,40,110)'); bg.addColorStop(1, 'rgb(10,9,28)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H * (wide ? .36 : .33)); g.scale(u / 9.4, u / 9.4); pic(g, m); g.restore(); const ty = H * (wide ? .69 : .6);
      if (cnt < 0) { edge(m.name, W / 2, ty, Math.min(W * .15, H * .15), PINK, 'center', W * .94); edge(m.say, W / 2, ty + Math.min(W * .15, H * .15) * .88, Math.min(W * .075, H * .078), 'rgb(255,255,255)', 'center', W * .94); } else { const n = Math.max(1, Math.ceil(3 - cnt)), z = 1 + .5 * (1 - smooth(((cnt % 1)) * 3)); edge(String(n), W / 2, ty + H * .03, Math.min(W * .3, H * .26) * z, PINK); }
      // 누가 해요
      const L = M.A ? R.filter(r => M.A.includes(r.key)) : null, wy = H * (wide ? .925 : .84), px = Math.min(H * .058, W * .06); if (!L) edge(R.length > 1 ? (m.k === 'swap' ? '해 편과 달 편이 번갈아' : '모두 함께') : R[0] ? R[0].key : '', W / 2, wy, px, 'rgb(190,214,255)'); else { const z = px * 1.25; g.font = `800 ${z}px ${NUM}`; const ws = L.map(r => g.measureText(r.key).width + z * 2), tot = ws.reduce((x, y) => x + y, 0) + z * .5 * (L.length - 1); let x = W / 2 - tot / 2; L.forEach((r, i) => { const c = ROLES[r.role].c; g.fillStyle = rgb(c); rr(g, x, wy - z * .8, ws[i], z * 1.6, z * .8); g.fill(); A.emblem(g, ROLES[r.role].id, x + z * .85, wy, z * .46, 'rgb(10,10,22)'); txt(r.key, x + z * 1.5, wy + z * .05, z, 'rgb(10,10,22)', 'left', `800 ${z}px ${NUM}`); x += ws[i] + z * .5; }); } g.globalAlpha = 1;
    }
    /** 미션 그림 (가운데가 0, 대략 가로 ±5, 세로 ±3) */
    function pic(k, m) {
      const H1 = (x, y, z, o) => { k.save(); k.translate(x, y); k.scale(z, z); const r = R[(o && o.i || 0) % Math.max(1, R.length)] || { look: D.base(0), role: 0, h: 1 }; A.hero(k, Object.assign({ look: r.look, bike: r.bike, role: r.role, h: r.h, ph: t * (o && o.sp || 8), wh: t * 12, t, k: .7 }, o)); k.restore(); }, giant = (x, y, z, o) => { k.save(); k.translate(x, y); k.scale(z, z); A.stoneGiant(k, Object.assign({ t, hp: B ? B.hp : 1 }, o)); k.restore(); }, K = m.k, line = y => { k.strokeStyle = 'rgba(255,255,255,.35)'; k.lineWidth = .08; k.beginPath(); k.moveTo(-5.2, y); k.lineTo(5.2, y); k.stroke(); };
      if (K === 'hold') { line(2.1); H1(-.1, 2.1, 1.9, { sp: 4, k: .2 }); for (let i = 0; i < 3; i++) { const u = (t * .6 + i / 3) % 1; k.globalAlpha *= 1 - u; k.strokeStyle = 'rgb(255,170,80)'; k.lineWidth = .14; k.beginPath(); for (let j = 0; j < 9; j++) { const y = -1.6 - u * 1.2 - j * .12; k[j ? 'lineTo' : 'moveTo'](-.9 + i * .9 + Math.sin(j * .9 + t * 3) * .12, y); } k.stroke(); k.globalAlpha /= Math.max(.001, 1 - u); } }
      else if (K === 'band') { rr(k, -4.6, -1.1, 9.2, 2.2, 1.1); k.fillStyle = 'rgb(40,43,72)'; k.fill(); k.fillStyle = SKYB; k.fillRect(-1.9, -1.1, 3.8, 2.2); const x = Math.sin(t * 1.6) * 1.35; circ(k, x, 0, .95); k.fillStyle = PINK; k.fill(); k.lineWidth = .16; k.strokeStyle = 'rgb(10,10,22)'; k.stroke(); txt('느림', -3.4, 0, .75, 'rgb(190,194,214)', 'center', `700 .75px ${NOTO}`, 0, k); txt('빠름', 3.4, 0, .75, 'rgb(190,194,214)', 'center', `700 .75px ${NOTO}`, 0, k); }
      else if (K === 'pulse') { line(2.3); const u = (t * .55) % 1, j = clamp((u - .3) / .45, 0, 1), y = 4 * 2.3 * j * (1 - j); k.save(); k.translate(mix(5, -5.4, u), 1.75); k.scale(1.3, 1.3); A.rock(k, .62, -t); k.restore(); k.save(); k.translate(-.2, 2.3 - y); k.rotate(j > 0 && j < 1 ? mix(-.35, .25, j) : 0); k.scale(1.8, 1.8); k.translate(0, 0); const r = R[0] || { look: D.base(0), role: 0 }; A.hero(k, { look: r.look, role: r.role, h: r.h, ph: t * 11, wh: t * 14, t, k: 1, air: y > .2 }); k.restore(); }
      else if (K === 'sneak') { line(2.3); giant(2.2, 2.3, .82, { t: t * .4, sleep: 1 }); for (let i = 0; i < 3; i++) { const u = (t * .4 + i / 3) % 1; k.globalAlpha *= 1 - u; edge('Z', 3.4 + u * 1.3, -1.9 - u * 1.1, .7 + u * .5, 'rgb(214,220,255)', 'center', 0, k); k.globalAlpha /= Math.max(.001, 1 - u); } H1(-3 + Math.sin(t * .6) * .5, 2.3, 1.35, { sp: 2.6, k: .05 }); edge('쉿!', -3, -1.35, 1.05, SKYB, 'center', 0, k); }
      else if (K === 'save') { line(2.3); const ca = R.filter(r => B && B.cages.includes(r.key)).slice(0, 4); k.save(); k.translate(2.5, .6); A.cage(k, 4.6, 3.1, 0); ca.forEach((r, i) => { k.save(); k.translate(-1.55 + (i % 2) * 2.2 + .35, i < 2 ? -.2 : -1.6); k.scale(.82, .82); A.hero(k, { look: r.look, role: r.role, h: r.h, ph: t * 2, wh: t, t, k: .1 }); k.restore(); }); A.cage(k, 4.6, 3.1, 1); k.restore(); (M.A || []).forEach((key, i) => H1(-4.1 + i * 1.6, 2.3 - i * .12, 1.15, { i: R.findIndex(r => r.key === key), sp: 11, k: 1, glow: .8 })); k.save(); k.translate(4.7, -2.3); k.scale(1.1, 1.1); A.minion(k, { t }); k.restore(); }
      else if (K === 'tug') { line(2.3); const x = Math.sin(t * 2) * .35; for (const [w, c] of [[.3, 'rgb(20,16,30)'], [.18, 'rgb(236,196,120)']]) { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); k.moveTo(-4.8 + x, .9); k.lineTo(2 + x, .2); k.stroke(); } giant(3.2 + x, 2.3, .8, {}); for (let i = 0; i < 3; i++) H1(-3.9 + i * 1.6 + x, 2.3, 1.2, { i, sp: 11, k: .9 }); }
      else if (K === 'lights') { rr(k, -4.3, -2.6, 8.6, 4.2, .9); k.fillStyle = 'rgb(20,22,36)'; k.fill(); k.lineWidth = .14; k.strokeStyle = 'rgb(110,114,144)'; k.stroke(); const on = (t * .6) % 1 < .5; for (const [x, c, o, s] of [[-2.1, [60, 226, 120], on, '빠르게'], [2.1, [255, 66, 76], !on, '천천히']]) { circ(k, x, -.9, 1.35); k.fillStyle = rgb(o ? c : mixC(c, [20, 22, 36], .6)); k.fill(); txt(s, x, 1.02, .78, 'rgb(255,255,255)', 'center', null, 0, k); } H1(0, 3.5, .9, { sp: on ? 13 : 3, k: on ? 1 : .1 }); }
      else if (K === 'swap') { line(2.5); const sd = (t * .5) % 1 < .5 ? 0 : 1; for (const s of [0, 1]) { const x = s ? 2.5 : -2.5; sunmoon(k, x, -1.6, .9, s, sd === s); H1(x, 2.5, 1.5, { i: s, sp: sd === s ? 12 : 2.5, k: sd === s ? 1 : .1, glow: sd === s ? 1 : 0 }); } }
      else if (K === 'blast') { const n = Math.min(6, Math.max(3, R.length)); for (let i = 0; i < n; i++) { const r = R[i % Math.max(1, R.length)] || { role: i }, a = i * TAU / n + t * .7, c = ROLES[r.role].c, x = Math.cos(a) * 3.6, y = Math.sin(a) * 2.3; k.strokeStyle = rgb(c, .75); k.lineWidth = .22; k.lineCap = 'round'; k.beginPath(); k.moveTo(x, y); k.lineTo(x * .25, y * .25); k.stroke(); A.emblem(k, ROLES[r.role].id, x, y, .6, rgb(c)); } const z = 1.25 + .18 * Math.sin(t * 9), gr = k.createRadialGradient(0, 0, 0, 0, 0, z * 2); gr.addColorStop(0, 'rgba(255,61,154,.9)'); gr.addColorStop(1, 'rgba(255,61,154,0)'); k.fillStyle = gr; k.fillRect(-3, -3, 6, 6); circ(k, 0, 0, z); k.fillStyle = 'rgb(255,214,236)'; k.fill(); A.emblem(k, 'bolt', 0, 0, .95, PINK); }
      else { const v = .62 + .36 * smooth((t * .35) % 1 * 1.5); rr(k, 2.6, -2.6, 1.7, 5, .6); k.fillStyle = 'rgb(40,43,72)'; k.fill(); k.save(); rr(k, 2.6, -2.6, 1.7, 5, .6); k.clip(); k.fillStyle = v > .9 ? PINK : 'rgb(240,240,250)'; k.fillRect(2.6, 2.4 - 5 * v, 1.7, 5 * v); k.restore(); k.fillStyle = SKYB; k.fillRect(2.2, 2.4 - 5 * .9 - .08, 2.5, .17); txt('90%', 1.25, 2.4 - 4.5, .95, SKYB, 'center', `800 .95px ${NUM}`, 0, k); line(2.4); for (let i = 0; i < Math.min(3, Math.max(1, R.length)); i++) H1(-4 + i * 1.75, 2.4, 1.3, { i, sp: 12, k: 1 }); }
    }

    // ---------- 이야기 ----------
    function story(cuts, done) { Q = { cuts, i: 0, T: 0, done }; ST.hidden = false; size(); say(); }
    function say() { Q.T = 0; ST.querySelector('p').textContent = ''; Q.shown = -1; const last = Q.i === Q.cuts.length - 1; ST.querySelector('.kgP').textContent = last ? '시작' : '다음'; if (last && Q.cuts !== PROLOGUE) ST.querySelector('.kgP').textContent = '끝'; q('.kgSk').hidden = last; }
    const endStory = () => { const d = Q && Q.done; Q = null; ST.hidden = true; if (d) d(); };
    ST.querySelector('.kgP').onclick = () => { if (!Q) return; const full = Q.cuts[Q.i].t.length; if (Q.shown < full && Q.T < full * .05) { Q.T = 99; return; } if (++Q.i >= Q.cuts.length) endStory(); else say(); }; q('.kgSk').onclick = endStory;
    function storyDraw() {
      const k = sc.getContext('2d'), c = Q.cuts[Q.i], T = Q.T; k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, W, H); const wide = W > H, s = Math.min(W / (wide ? 15 : 8.6), H / (wide ? 9.4 : 15)), gy = H * (wide ? .66 : .58), L = R.length ? R : [0, 1, 2, 3, 4].map(i => ({ look: D.base(i), role: i, h: 1, key: '' })), VV = (sky, bridge) => ({ W, H, S: s, G: gy, cam: 3 + T * .25, t, sky, amp: .5, bridge });
      const put = (x, y, z, f) => { k.save(); k.translate(x, y); k.scale(z, z); f(k); k.restore(); }, row = (o, n0) => { const n = Math.min(L.length, n0 || 11), gap = Math.min(s * 1.55, (W * .86) / n); for (let i = n - 1; i >= 0; i--) { const x = W / 2 + (i - (n - 1) / 2) * gap, b = i % 2, r = L[i]; put(x, gy + s * (.35 + b * .45), s * (o.z || 1) * (n > 7 ? .9 : 1.1), q2 => A.hero(q2, Object.assign({ look: r.look, role: r.role, h: r.h, ph: o.ride ? t * 9 + i : i, wh: o.ride ? t * 12 : 0, t: t + i * .3, k: .55 }, o))); } };
      if (c.a === 'world' || c.a === 'next' || c.a === 'key0') { worldDraw(k, c.a === 'next' ? 1 : 0, c.a === 'world'); }
      else if (c.a === 'king') { A.scenery(k, VV('night', 0)); k.fillStyle = 'rgba(40,6,70,.45)'; k.fillRect(0, 0, W, H); const u = smooth(T / 1.2); for (let i = 0; i < 7; i++) { const a = i * .9 + t * .2; k.strokeStyle = 'rgba(190,110,255,.4)'; k.lineWidth = s * .08; k.beginPath(); k.moveTo(W / 2, gy - s * 3); k.lineTo(W / 2 + Math.cos(a) * W, gy - s * 3 + Math.sin(a) * W); k.stroke(); } put(W / 2, gy + s * .6, s * 1.25 * (.7 + .3 * u), q2 => A.lockKing(q2, { t })); for (let i = 0; i < 6; i++) { const u2 = smooth(T * .8 - i * .15), x = W * (.1 + .16 * i), y = mix(-s, gy + s * (.6 + .5 * (i % 2)), u2); put(x, y, s, q2 => A.lock(q2, .42, [150, 70, 220])); } }
      else if (c.a === 'boss') { const v = VV('boss'); A.scenery(k, v); A.track(k, v); put(W * .5, gy + s * .5, s * 1.2, q2 => A.stoneGiant(q2, { t, hp: 1, roar: .5 + .5 * Math.sin(t * 3) })); edge('덜컹! 덜컹!', W * .5, gy - s * 6.3, s * .9, 'rgb(206,150,255)', 'center', W * .9, k); }
      else if (c.a === 'team') { const v = VV('dawn'); A.scenery(k, v); const u = smooth(T / .8); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * .08; k.fillStyle = 'rgba(255,255,255,.16)'; k.beginPath(); k.moveTo(W / 2, gy); k.lineTo(W / 2 + Math.cos(a) * W * 1.2, gy + Math.sin(a) * W * 1.2); k.lineTo(W / 2 + Math.cos(a + .2) * W * 1.2, gy + Math.sin(a + .2) * W * 1.2); k.fill(); } A.track(k, Object.assign(v, { amp: 0 })); k.save(); k.translate((1 - u) * -W * .5, 0); row({ glow: .35, ride: 1 }); k.restore(); edge('모글 수호대', W / 2, H * (wide ? .16 : .2), Math.min(W * .14, H * .17), PINK, 'center', W * .92, k); }
      else if (c.a === 'crack') { const v = VV('boss'); A.scenery(k, v); A.track(k, v); const u = smooth(T / 1.6); put(W / 2, gy + s * .5, s * 1.25, q2 => A.stoneGiant(q2, { t, hp: .05, good: u * .48, stun: u < .5 })); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, d = s * (1 + 5 * u); k.strokeStyle = `rgba(255,240,180,${.9 * (1 - u * .6)})`; k.lineWidth = s * .12; k.lineCap = 'round'; k.beginPath(); k.moveTo(W / 2 + Math.cos(a) * d * .5, gy - s * 2 + Math.sin(a) * d * .5); k.lineTo(W / 2 + Math.cos(a) * d, gy - s * 2 + Math.sin(a) * d); k.stroke(); } for (const sd of [-1, 1]) put(W / 2 + sd * s * 2.6 * u, gy - s * 2.2 + s * 2.2 * u * u, s, q2 => { q2.rotate(sd * u * 2); q2.beginPath(); q2.rect(sd > 0 ? 0 : -1, -1.5, 1, 3); q2.clip(); A.lock(q2, .6, [140, 60, 210]); }); }
      else if (c.a === 'awake') { const v = VV('day'); A.scenery(k, v); A.track(k, v); put(W * (wide ? .66 : .6), gy + s * .5, s * 1.15, q2 => A.stoneGiant(q2, { t, good: 1, hp: 1 })); const n = Math.min(L.length, wide ? 5 : 3); for (let i = 0; i < n; i++) put(W * (wide ? .08 : .1) + i * s * (wide ? 1.4 : 1.25), gy + s * (.35 + (i % 2) * .4), s, q2 => A.hero(q2, { look: L[i].look, role: L[i].role, h: L[i].h, ph: i, wh: 0, t: t + i, k: .3 })); hearts(k, W * .6, gy - s * 5, s); }
      else if (c.a === 'key') { const v = VV('dawn'); A.scenery(k, v); k.fillStyle = 'rgba(20,16,60,.5)'; k.fillRect(0, 0, W, H); const y = gy - s * (2.5 + .2 * Math.sin(t * 2)), rad = s * 3.4, gr = k.createRadialGradient(W / 2, y, 0, W / 2, y, rad); gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); k.fillStyle = gr; k.fillRect(W / 2 - rad, y - rad, rad * 2, rad * 2); put(W / 2, y, s * 1.5, q2 => { q2.scale(Math.cos(t * 1.4) * .25 + .75, 1); A.key(q2, 1, [255, 206, 60]); }); const n = 11, gap = Math.min(s * 1.05, W * .88 / n); for (let i = 0; i < n; i++) put(W / 2 + (i - 5) * gap, gy + s * .15, gap * .36, q2 => A.key(q2, 1, i ? [62, 66, 98] : [255, 206, 60])); }
      const full = Math.min(c.t.length, Math.floor(T / .045)); if (full !== Q.shown) { Q.shown = full; ST.querySelector('p').textContent = c.t.slice(0, full); }
    }
    function hearts(k, x, y, s) { for (let i = 0; i < 4; i++) { const u = (t * .45 + i / 4) % 1, px = x + Math.sin(u * 5 + i * 2) * s * .5 + (i - 1.5) * s * .7, py = y - u * s * 1.2, r = s * .24; k.globalAlpha = 1 - u; k.fillStyle = PINK; k.beginPath(); k.moveTo(px, py + r); k.bezierCurveTo(px - r * 1.7, py - r * .1, px - r * .8, py - r * 1.3, px, py - r * .4); k.bezierCurveTo(px + r * .8, py - r * 1.3, px + r * 1.7, py - r * .1, px, py + r); k.fill(); } k.globalAlpha = 1; }
    /** 구름 위 섬 열한 곳. open: 깨운 곳 수, all: 모두 켜진 옛날 모습 */
    function worldDraw(k, open, all) {
      const gr = k.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, all ? 'rgb(70,150,240)' : 'rgb(20,18,60)'); gr.addColorStop(1, all ? 'rgb(206,238,255)' : 'rgb(92,58,140)'); k.fillStyle = gr; k.fillRect(0, 0, W, H); const wide = W > H, P = PLACES.map((p, i) => wide ? [W * (.08 + .084 * i), H * (.36 + .17 * Math.sin(i * 1.25 + .6))] : [W * (.5 + .3 * Math.sin(i * 1.35)), H * (.6 - .05 * i)]), z = Math.min(W * (wide ? .045 : .1), H * .062);
      if (!all) for (let i = 0; i < 50; i++) { k.fillStyle = `rgba(255,255,255,${.3 + .5 * A.rnd(i + 3)})`; k.fillRect(A.rnd(i) * W, A.rnd(i + 50) * H * .7, 2, 2); } for (let i = 0; i < 9; i++) { k.fillStyle = all ? 'rgba(255,255,255,.7)' : 'rgba(150,130,210,.22)'; const x = (A.rnd(i) * W * 1.3 + t * 5) % (W * 1.3) - W * .15, y = H * (.1 + .6 * A.rnd(i + 30)); for (const q2 of [-1, 0, 1]) { circ(k, x + q2 * z * .9, y + Math.abs(q2) * z * .2, z * (.75 - .2 * Math.abs(q2))); k.fill(); } }
      k.setLineDash([z * .25, z * .3]); k.strokeStyle = all ? 'rgb(255,255,255)' : 'rgba(255,255,255,.45)'; k.lineWidth = z * .1; k.beginPath(); P.forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](p[0], p[1])); k.stroke(); k.setLineDash([]);
      P.forEach((p, i) => { const on = all || i < open, nx = !all && i === open, y = p[1] + Math.sin(t * 1.3 + i) * z * .1; k.save(); k.translate(p[0], y); if (nx || on) { const g2 = k.createRadialGradient(0, 0, 0, 0, 0, z * 2); g2.addColorStop(0, nx ? 'rgba(255,61,154,.85)' : 'rgba(255,236,140,.75)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g2; k.fillRect(-z * 2, -z * 2, z * 4, z * 4); } k.beginPath(); k.ellipse(0, 0, z, z * .42, 0, 0, TAU); k.fillStyle = on ? 'rgb(110,200,90)' : nx ? 'rgb(150,160,170)' : 'rgb(78,74,116)'; k.fill(); poly(k, [-z, 0, z, 0, z * .3, z * .9, -z * .25, z * .8]); k.fillStyle = on ? 'rgb(150,106,70)' : 'rgb(58,52,92)'; k.fill(); k.beginPath(); k.ellipse(0, 0, z, z * .42, 0, 0, Math.PI); k.fillStyle = on ? 'rgb(92,178,76)' : 'rgb(68,64,104)'; k.fill(); k.strokeStyle = on ? 'rgb(70,74,88)' : 'rgb(40,38,66)'; k.lineWidth = z * .16; k.beginPath(); k.ellipse(0, 0, z * .62, z * .2, 0, 0, TAU); k.stroke(); if (!on) { k.translate(0, -z * .55); A.lock(k, z * .32, nx ? [255, 61, 154] : [120, 90, 180]); } k.restore(); edge(p2(PLACES[i], i), p[0], y + z * 1.25, z * .42, on || nx ? 'rgb(255,255,255)' : 'rgb(170,166,206)', 'center', 0, k); });
      function p2(p) { return p.land.replace('인천 ', '').replace('강원 ', ''); }
    }

    // ---------- 지도 ----------
    const nodeAt = (i, w, h) => { const wide = w > h * 1.15, cols = wide ? 5 : 3, row = Math.floor(i / cols), c = i % cols, rows = Math.ceil(10 / cols), fx = row % 2 ? cols - 1 - c : c; if (i === 9 && !wide) return [w * .5, h * .88]; return [w * (wide ? .11 + fx * .195 : .18 + fx * .32), h * (wide ? .27 + row * .44 : .12 + row * (.76 / (rows - .6)))+ (wide ? (fx % 2 ? h * .05 : -h * .03) : (fx === 1 ? h * .025 : 0))]; };
    function map() {
      mode = 'map'; MP.hidden = false; PL.hidden = true; RS.hidden = true; M = B = null; pull(); q('.kgTop h2').innerHTML = `${esc(place.name)}<small>${esc(place.land)} · 깬 스테이지 ${prog.done}/9</small>`; q('.kgW').innerHTML = PLACES.map((p, i) => `<span class="${i ? '' : 'on'}">${i ? `${i + 1}. ${esc(p.land)}` : '1. 대전'}</span>`).join('');
      const a = q('.kgA'); a.querySelectorAll('button').forEach(b => b.remove()); const r = a.getBoundingClientRect(), now = Math.min(prog.done, 9);
      for (let i = 0; i < 10; i++) { const b = document.createElement('button'), [x, y] = nodeAt(i, r.width, r.height), boss = i === 9; b.type = 'button'; b.className = 'kgN' + (boss ? ' boss' : '') + (i < prog.done || (boss && prog.won) ? ' ok' : i === now ? ' now' : ''); b.style.left = x + 'px'; b.style.top = y + 'px'; b.innerHTML = `${boss ? '보스' : i + 1}<i>${boss ? esc(place.boss) : esc(STAGES[i].name)}</i>`; b.onclick = () => card(i); a.appendChild(b); }
      mapDraw(r.width, r.height); card(sel == null ? now : sel);
    }
    function mapDraw(w, h) {
      if (w < 2) return; const d = Math.min(window.devicePixelRatio || 1, 2), k = mc.getContext('2d'); mc.width = w * d; mc.height = h * d; k.setTransform(d, 0, 0, d, 0, 0); const gr = k.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgb(74,140,78)'); gr.addColorStop(1, 'rgb(44,98,64)'); k.fillStyle = gr; k.fillRect(0, 0, w, h); for (let i = 0; i < 130; i++) { k.fillStyle = `rgba(${i % 2 ? '150,214,120' : '24,70,44'},.3)`; circ(k, A.rnd(i) * w, A.rnd(i + 200) * h, 2 + A.rnd(i + 9) * 7); k.fill(); }
      // 갑천과 머리 위 다리
      k.strokeStyle = 'rgb(226,206,150)'; k.lineWidth = h * .2; k.beginPath(); k.moveTo(-20, h * 1.02); k.bezierCurveTo(w * .3, h * .93, w * .6, h * 1.12, w + 20, h * .99); k.stroke(); k.strokeStyle = 'rgb(72,160,214)'; k.lineWidth = h * .14; k.stroke(); k.strokeStyle = 'rgba(255,255,255,.35)'; k.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = w * (.05 + .11 * i), y = h * (.97 + .02 * Math.sin(i * 2)); k.beginPath(); k.moveTo(x, y); k.lineTo(x + 22, y - 1); k.stroke(); }
      const P = []; for (let i = 0; i < 10; i++) P.push(nodeAt(i, w, h)); const lw = Math.min(w, h) * .085; const path = () => { k.beginPath(); k.moveTo(P[0][0] - lw, P[0][1]); k.lineTo(P[0][0], P[0][1]); for (let i = 1; i < 10; i++) { const a = P[i - 1], b = P[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = Math.abs(a[0] - b[0]) < 6; if (turn) { const sd = a[0] > w / 2 ? 1 : -1; k.bezierCurveTo(a[0] + sd * lw * 1.5, a[1], b[0] + sd * lw * 1.5, b[1], b[0], b[1]); } else { k.quadraticCurveTo(m[0], m[1] + (i % 2 ? lw * .8 : -lw * .8), b[0], b[1]); } } }; k.lineCap = k.lineJoin = 'round'; for (const [q2, c] of [[1.5, 'rgba(0,0,0,.25)'], [1.22, 'rgb(244,244,250)'], [1, 'rgb(84,88,104)']]) { path(); k.strokeStyle = c; k.lineWidth = lw * q2; k.stroke(); } path(); k.setLineDash([lw * .28, lw * .5]); k.strokeStyle = 'rgba(255,255,255,.35)'; k.lineWidth = lw * .1; k.stroke(); k.setLineDash([]);
      k.save(); k.translate(w * .5, h * .5); k.rotate(w > h ? -.5 : -.32); const bw = Math.min(w, h) * .15; k.fillStyle = 'rgba(0,0,0,.2)'; k.fillRect(-w - h, bw * .25, (w + h) * 2, bw); k.fillStyle = 'rgba(190,196,208,.9)'; k.fillRect(-w - h, -bw / 2, (w + h) * 2, bw); k.strokeStyle = 'rgba(255,255,255,.9)'; k.lineWidth = bw * .05; for (const y of [-.44, .44]) { k.beginPath(); k.moveTo(-w - h, y * bw); k.lineTo(w + h, y * bw); k.stroke(); } k.setLineDash([bw * .4, bw * .4]); k.beginPath(); k.moveTo(-w - h, 0); k.lineTo(w + h, 0); k.stroke(); k.restore(); k.setLineDash([]);
    }
    const dots = n => '●'.repeat(n) + '○'.repeat(3 - n);
    function goal(m) { if (R.length !== 1) return m.k === 'band' ? `각자 자기 최고의 ${Math.round(m.p * 100)}% ±${m.tol}rpm` : m.k === 'steps' ? '팀 평균 50%에서 90%까지' : `팀 평균 ${Math.round(m.p * 100)}%`; const r = R[0]; return m.k === 'band' ? `${Math.round(r.rec[5] * m.p - m.tol)}~${Math.round(r.rec[5] * m.p + m.tol)}rpm` : m.k === 'steps' ? `${Math.round(r.rec[10] * .5)}rpm에서 ${Math.round(r.rec[10] * .9)}rpm까지` : `${Math.round(r.rec[m.D] * m.p)}rpm`; }
    function card(i) {
      sel = i; root.querySelectorAll('.kgN').forEach((b, j) => b.classList.toggle('sel', j === i)); const c = q('.kgC'), who = R.length === 1 ? R[0].key : `${R.length}명 함께`;
      if (i === 9) c.innerHTML = `<b>보스 ${esc(place.boss)}</b><p>${esc(place.who)}의 마음을 깨워 줘요. 모두 함께 도전해요</p><p><span class="tg">${esc(who)}</span> <em>· 약 7분 · 깨면 땀방울 +${PAY.boss}</em></p><button type="button" class="kgP">도전</button>`; else { const m = STAGES[i]; c.innerHTML = `<b>${m.n}. ${esc(m.name)}</b><p>${esc(m.say)}</p><p><span class="tg">${esc(who)} 목표 ${goal(m)}</span> <em>· 힘든 정도 ${dots(m.hard)} · 땀방울 +${PAY.stage}</em></p><button type="button" class="kgP">출발</button>`; }
      c.querySelector('button').onclick = () => { pull(); if (!R.length) return; if (i === 9) { mode = 'boss'; bossStart(); } else stage(i); };
    }
    function openPlay() { MP.hidden = true; PL.hidden = false; RS.hidden = true; size(); pops = []; for (const r of R) r.s = 0; cam = 0; }
    function closePlay() { PL.hidden = true; B = null; M = null; mode = 'end'; }
    let CD = 0;
    function stage(i) { mode = 'stage'; B = null; start(STAGES[i]); M.ix = i; openPlay(); CD = 4.2; }
    q('.kgX').onclick = () => { if (B) { prog.hp = B.hp; } map(); };
    const box = h => { RS.hidden = false; RS.firstElementChild.innerHTML = h; };
    function stageEnd() {
      const m = M.m, i = M.ix, ok = M.done === 'ok', fin = M.o.final; mode = 'end'; if (ok) { snd.ok(); const first = i >= prog.done; if (first) prog.done = Math.max(prog.done, i + 1); if (opt.save) opt.save({ type: 'stage', place: place.id, n: i + 1, riders: R.filter(r => r.st.all < 1 || r.st.on / r.st.all > .5).map(r => r.key) }); } else snd.no();
      const near = m.k === 'pulse' ? `${fin}번 성공했어요. ${m.ok}번이면 돼요` : m.k === 'steps' ? `${fin}계단까지 올라갔어요` : m.k === 'band' ? `${Math.round(M.acc)}초를 채웠어요. ${m.need}초면 돼요` : `${Math.round((fin || 0) * 100)}%까지 왔어요. ${Math.round(m.p * 100)}%면 돼요`;
      box(ok ? `<h3>${m.n}번 통과!</h3><p>${esc(m.name)}${R.length > 1 ? '<br>같이 탄 모두가 깼어요' : ''}</p><p>땀방울 +${PAY.stage}</p><p class="d">${i < 8 ? `${i + 2}번 ${esc(STAGES[i + 1].name)}이 열렸어요` : '보스 덜컹이가 기다려요. 세종 1번도 바로 갈 수 있어요'}</p><div class="kgB"><button type="button" data-a="map">지도</button><button type="button" class="kgP" data-a="next">${i < 8 ? '다음 스테이지' : '보스 보기'}</button></div>` : `<h3 class="w">아깝다!</h3><p>${near}</p><p class="d">숨을 고르고 다시 해 봐요. 몇 번이든 할 수 있어요</p><div class="kgB"><button type="button" data-a="map">지도</button><button type="button" class="kgP" data-a="again">다시</button></div>`); arm(a => { if (a === 'again') stage(i); else if (a === 'next') { sel = i + 1; map(); } else { sel = null; map(); } });
    }
    function bossResult(win, L, b) {
      mode = 'end'; PL.hidden = true; MP.hidden = false; B = M = null; if (win) snd.ok(); const li = L.map((r, i) => `<li><canvas data-e="${r.role}" width="56" height="56"></canvas><span><b>${esc(r.key)}</b> ${esc(ROLES[r.role].name)}<br>${esc(praise(r, i))}</span></li>`).join('');
      box(win ? `<h3>우리가 해냈다!</h3><p>덜컹이가 친구가 되고 첫 번째 열쇠를 줬어요</p><p>모두 땀방울 +${PAY.boss}</p><ul>${li}</ul><div class="kgB"><button type="button" class="kgP" data-a="map">지도</button></div>` : `<h3 class="w">오늘은 여기까지!</h3><p>덜컹이 힘이 ${Math.round(b.hp * 100)}%로 줄었어요</p><p class="d">다음 훈련 때 여기서부터 이어서 해요</p><ul>${li}</ul><div class="kgB"><button type="button" class="kgP" data-a="map">지도</button></div>`);
      RS.querySelectorAll('canvas').forEach(c => { const k = c.getContext('2d'), r = ROLES[c.dataset.e]; circ(k, 28, 28, 28); k.fillStyle = rgb(r.c); k.fill(); A.emblem(k, r.id, 28, 28, 15, 'rgb(12,12,24)'); }); arm(() => { sel = null; map(); });
    }
    function arm(f) { const at = Date.now(); RS.querySelectorAll('button').forEach(b => b.onclick = () => { if (Date.now() - at < 600) return; RS.hidden = true; f(b.dataset.a); }); }   // 결과가 뜨자마자 눌린 것은 세지 않아요
    PL.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (B && B.st === 'brief' && B.T > 1 && B.T < B.len) B.T = B.len; });   // 설명을 다 읽었으면 눌러서 3·2·1로

    // ---------- 시간 ----------
    function step(dt) {
      t += dt; pull(); for (const r of R) { feed(r, dt); if (r.air > 0) { r.air += dt / (r.airT || .8); if (r.air >= 1) r.air = 0; } r.bonk = Math.max(0, (r.bonk || 0) - dt); const x = r.X || W * .3; r.sq = clamp(.5 + .5 * Math.sin((cam + x / S) * 1.2), 0, 1) * .5; }
      for (const p of pops) p.t += dt; flash = Math.max(0, flash - dt * 1.6); shake = Math.max(0, shake - dt * 1.4); if (Q) { Q.T += dt; return; }
      if (mode === 'stage' || mode === 'boss') { const L = R.filter(here), v = L.length ? L.reduce((a, r) => a + r.v, 0) / L.length : 1.5, slow = B && B.st === 'brief' ? .15 : 1; cam += v * dt * slow; for (const r of R) r.s = cam + (r.X || W * .34) / S; if (R[0]) { R[0].v = v; } }
      if (mode === 'stage') { if (CD > 0) { const a = Math.ceil(CD - .2); CD -= dt; const b = Math.ceil(CD - .2); if (a !== b && b > 0 && b < 4) snd.tick(); if (CD <= 0) snd.go(); return; } tick(dt); if (M.done) { M.hold = (M.hold || 0) + dt; stageEnd(); } } else if (mode === 'boss') bossTick(dt);
    }
    function draw() {
      if (Q) { storyDraw(); return; } if (mode !== 'stage' && mode !== 'boss') return; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (B) drawBoss(); else { if (CD > 0) { const m = M.m; M.o.word = m.say; drawStage(); g.fillStyle = 'rgba(6,7,20,.45)'; g.fillRect(0, 0, W, H); const n = Math.ceil(CD - .2), px = Math.min(W * .13, H * .15); edge(`${m.n}. ${m.name}`, W / 2, H * .34, px, 'rgb(255,255,255)', 'center', W * .92); edge(m.say, W / 2, H * .34 + px * .95, px * .48, 'rgb(214,220,240)', 'center', W * .92); if (n > 0 && n < 4) edge(String(n), W / 2, H * .68, px * 2, PINK); } else drawStage(); }
    }
    let raf = 0, last = 0, on = false, broke = 0; function frame(ms) { if (!on) return; raf = requestAnimationFrame(frame); const gap = clamp((ms - last) / 1000, 0, .5); last = ms; for (let l = gap; l > 0; l -= .05) step(Math.min(.05, l)); try { draw(); } catch (e) { if (!broke++) console.error(e); } }
    const re = () => { if (!on) return; size(); if (mode === 'map') map(); else if (!MP.hidden) { const r = q('.kgA').getBoundingClientRect(); mapDraw(r.width, r.height); } }; window.addEventListener('resize', re); if (window.ResizeObserver) { let w0 = 0, h0 = 0; new ResizeObserver(() => { const r = root.getBoundingClientRect(); if (Math.abs(r.width - w0) > 1 || Math.abs(r.height - h0) > 1) { w0 = r.width; h0 = r.height; re(); } }).observe(root); }
    const api = { el: root, show() { if (on) return; on = true; last = performance.now(); pull(); size(); map(); raf = requestAnimationFrame(frame); if (!prog.seen.pro) { prog.seen.pro = 1; story(PROLOGUE); } }, hide() { on = false; cancelAnimationFrame(raf); }, want: key => { const r = R.find(x => x.key === key); return r && (mode === 'stage' || (B && B.st === 'play')) ? want(r) : r ? slowRpm(r) : 70; }, mode: () => mode, map, _: { step, draw, stage, story, PROLOGUE, ENDING, card, boss: () => { mode = 'boss'; bossStart(); }, get M() { return M; }, get B() { return B; }, get R() { return R; }, get Q() { return Q; }, prog, nextMission, finish, next: id => nextMission(id) } };
    return api;
  }
  window.DaeseKingdom = { mount, PLACES, STAGES, MISSIONS, BOSS, ROLES, recOf };
})();
