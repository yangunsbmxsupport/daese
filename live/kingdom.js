/* 대세 모글 왕국: 스테이지 1~9와 보스가 있는 페달 게임이에요. 모두 팀이 함께 도전해요.
   - 진도는 팀 전체에 하나예요. 아이 MIN명(team-config의 kingdomMin, 대세는 8명) 이상이 함께 타야 깨져요. 모자란 날은 연습이에요.
   - 목표는 모두 '그 아이 자신의 기록'과 견줘요. 5초·10초·30초·1분 최고 케이던스(기록장 '미터' 칸)를 미션 시간에 맞춰 골라 써요.
     각자 몇 %인지로 바꿔 평균을 내요. 그래서 어린 아이의 90%와 큰 아이의 90%가 똑같이 셈해져요.
   - 보스는 아이마다 자기 장비 공격력만큼 때리고, 때린 힘이 모두 쌓여 체력이 줄어요 (FIGHT). 스테이지 목표는 장비와 상관없어요.
   - 누가 낮은지, 누구 장비가 모자란지는 화면에 보이지 않아요. 순위도 탈락도 없어요.
   - 그림은 live/kingdom-art.js, 선수 모습은 live/rider.js. 색은 rgb()로 적어요
   - 곳마다 다른 풍경·보스·스테이지·이야기는 live/kingdom-world.js와 대륙별 파일(live/kingdom-kr.js …)에 있어요.
   - 대륙별 파일은 무거워서, 그 경기장을 열 때만 받아요 (파일 이름과 판 번호는 live/kingdom-places.js의 FILES). 보스를 이기면 다음 경기장 것을 미리 받아 둬요 */
(function () {
  'use strict';
  const A = window.DaeseKingdomArt, { clamp, mix, smooth, rgb, mixC, rr, poly, circ, TAU, ROLES } = A;
  const Wd = window.DaeseKingdomWorld || { T: {}, has: id => id === 'gc', boss: (g, id, o) => A.stoneGiant(g, o), shot: (g, id, r, a) => A.rock(g, r, a) };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PINK = 'rgb(255,61,154)', SKYB = 'rgb(84,214,255)', HAN = '"Black Han Sans","Noto Sans KR",sans-serif', NOTO = '"Noto Sans KR",sans-serif', NUM = '"Barlow Condensed","Noto Sans KR",sans-serif';

  // ---------- 규칙 ----------
  const CAP = 1.1;            // 한 아이는 자기 기록의 110%까지만 셈해요 (한 명이 혼자 끌고 가지 않고, 힘든 친구는 조금 도와줄 수 있게)
  const AWAY = 5;             // 멈추거나 센서가 끊긴 지 5초가 지나면 평균에서 빠져요 (다시 돌리면 바로 들어와요)
  const HOLD = 3;             // 센서 연결이 끊기면 3초 동안은 마지막 케이던스로 이어 주고, 더 길면 바로 평균에서 빼요 (팀도 그 아이도 손해 보지 않게)
  const GRACE = 1.5;          // 띠를 잠깐 벗어난 것은 1.5초까지 봐줘요 (센서가 늦거나 한 번 튀는 것)
  const RATIO = { 5: 1, 10: .96, 30: .82, 60: .63 };   // 기록이 모자란 아이: 5초 최고에서 어림 (팀 아이들 기록의 가운데 값)
  const SLOW = [.4, 60, 80];  // 살금살금 케이던스: 5초 최고의 40%, 평로라에서 안 넘어지게 60~80rpm 안에서
  const MIN = Math.max(1, +(window.DAESE_TEAM || {}).kingdomMin || 8);   // 스테이지는 이만큼의 아이가 함께 타야 깨져요 (어른은 세지 않아요)
  const BMIN = Math.max(1, +(window.DAESE_TEAM || {}).kingdomBossMin || 1);   // 보스는 적은 인원도 도전할 수 있어요. 때리는 사람이 적은 만큼 더 어려워요
  /** 보스전 셈: 아이마다 때린 힘 = 자기 장비 공격력 × 이번 미션에서 굴린 정도(자기 기록 기준, 최대 1.15). 모두 더한 만큼 보스 체력이 줄어요.
      보스 체력 = 그곳 기준 공격력(PLACES의 atk) × 기준 인원 men × HP.
      체력은 8명(men)이 기준이고, 아이 한 명이 늘거나 줄 때마다 국내는 3%, 아시아부터는 8%(per)씩 커지거나 작아져요 (국내 11명 109%, 아시아 11명 124%).
      장비가 아주 약한 아이도 그곳 기준의 30%(low)는 때려요. 체력이 늘어나는 몫(24%)보다 커서, 누가 와도 팀에 도움이 돼요.
      곳마다 더 어렵거나 쉽게 하려면 live/kingdom-places.js의 hp 배수를 바꿔요.
      못 이긴 도전도 헛되지 않아요. 끝까지 탄 도전마다 약점을 하나 찾아 다음 공격이 learn만큼 세져요 (최대 learnMax번).
      그래서 꾸준히 도전하면 이겨요. 새 장비를 갖추거나 미션을 더 잘하면 더 빨리 이겨요.
      난이도는 atk와 HP만 바꾸면 돼요. HIT 미션 성공 한 번, MISS 실패해도 들어가는 비율, BLAST 필살기 한 번, LIMIT 제한 시간(초, 미션 설명이 나오는 동안은 멈춰요). 시간이 다 되면 보스가 달아나고, 다음에는 체력이 꽉 찬 채로 나와요 */
  const FIGHT = { base: 100, men: 8, per: .03, low: .3, learn: .05, learnMax: 10, HP: 180, HIT: 4.5, MISS: .4, BLAST: 74, LIMIT: 360 };
  const recOf = d => { const r = d.rec || {}, b = +r[5] || +r[10] / RATIO[10] || +r[30] / RATIO[30] || +d.best / 1.04 || 130, o = {}; for (const k of [5, 10, 30, 60]) o[k] = clamp(+r[k] || b * RATIO[k], 40, 260); return o; };

  /** 받침에 맞는 조사 */
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 === 0 ? b : a); };
  /** 경기장 그림 받기: 지금 가려는 곳의 파일만, 한 번만 받아요. 못 받으면 다음에 다시 받을 수 있게 지워 둬요 */
  const HERE = ((document.currentScript || {}).src || 'live/').replace(/[^/]*$/, ''), GOT = {};
  const file = f => GOT[f] || (GOT[f] = new Promise((ok, no) => { const e = document.createElement('script'); e.src = HERE + f; e.async = false; e.dataset.kg = '1'; e.onload = ok; e.onerror = () => { delete GOT[f]; e.remove(); no(new Error(f)); }; document.head.appendChild(e); }));
  const files = L => Promise.all(L.map(file)), early = p => { if (p && !Wd.has(p.id)) files(p.files).catch(() => { }); };
  const DR = window.DaeseKingdomDrill, CH = window.DaeseKingdomChase, FI = window.DaeseKingdomFire, LGS = window.DaeseKingdomLegs, { REGIONS, PLACES } = window.DaeseKingdomPlaces;   // 경기장 자료는 live/kingdom-places.js
  /** 평로라에서 아이가 할 수 있는 건 페달뿐이에요. 그래서 할 일(say)은 언제나 '빠르게 · 천천히 · 그대로' 세 낱말로만 적어요.
      넘기·당기기·부수기는 캐릭터가 알아서 해요 (more). 새 미션을 만들 때도 이 규칙을 지켜요 */
  const CUE = { fast: ['빠르게!', [255, 61, 154]], slow: ['천천히', [84, 214, 255]], same: ['그대로', [255, 255, 255]], more: ['더 빠르게!', [255, 61, 154]], good: ['좋아요, 그대로!', [255, 226, 110]], nice: ['좋아요!', [255, 226, 110]] };
  /** 보스전에서는 분홍이 보스 체력 하나뿐이에요. 그래서 '빠르게'는 하양, '그대로'는 어두운 판에 흰 글자로 바꿔요 */
  const CUEB = { fast: [255, 255, 255], more: [255, 255, 255], slow: [84, 214, 255], same: [52, 58, 96], good: [255, 226, 110], nice: [255, 226, 110] }, YEL = 'rgb(255,226,110)';
  /** 두 팀: 골드는 언제나 왼쪽, 보라는 언제나 오른쪽. 하늘색은 '천천히'라서 팀 색으로 쓰지 않아요 */
  const TEAM = [{ n: '골드 팀', c: [255, 186, 46] }, { n: '보라 팀', c: [186, 132, 255] }], GRAY = [168, 174, 200];
  /** 여기 적힌 것은 스테이지마다 하나뿐인 '큰 미션'이에요. 앞의 몸풀기와 뒤의 마무리, 기르는 힘은 live/kingdom-legs.js가 붙여요.
      k 종류, D 견줄 기록(초), p 목표, hard 힘든 정도(1~3), ramp 천천히 올릴 시간(초. 이 동안은 셈하지 않아요) */
  const STAGES = [
    { n: 1, name: '웨이브 런', c: '초급 코스', sky: 'day', amp: .55, k: 'avg', D: 30, p: .8, win: 30, hard: 1, say: '빠르게 올린 뒤 30초 그대로' },
    { n: 2, name: '리듬 존', c: '초급 코스', sky: 'day', amp: .55, k: 'band', p: .6, tol: 10, need: 30, lim: 60, hard: 1, say: '같은 속도로 30초 그대로' },
    { n: 3, name: '큰 모글 넘기', c: '초급 코스', sky: 'day', amp: .5, k: 'pulse', as: 'jump', D: 5, p: .8, cnt: 5, ok: 4, gap: 12, dur: 5, hard: 2, say: '큰 모글이 오면 5초 빠르게', more: '캐릭터가 알아서 넘어요' },
    { n: 4, name: '그림자 라이더', c: '중급 코스', sky: 'dusk', amp: .75, k: 'ghost', D: 60, p: .9, win: 60, hard: 2, say: '그림자보다 빠르게 1분' },
    { n: 5, name: '스텝 업', c: '중급 코스', sky: 'dusk', amp: .7, k: 'steps', D: 10, list: [.5, .6, .7, .8, .9], sec: 10, hard: 2, say: '10초마다 조금씩 더 빠르게' },
    { n: 6, name: '페이스 유지', c: '중급 코스', sky: 'day', amp: .8, k: 'avg', D: 30, p: .9, win: 30, hard: 3, say: '1번보다 더 빠르게, 30초 그대로' },
    { n: 7, name: '빗길 질주', c: '고급 코스', sky: 'rain', amp: .85, k: 'slip', D: 30, p: .85, win: 30, hard: 3, say: '빠르게 올린 뒤 30초 그대로', more: '갑자기 느려지면 미끄러져요' },
    { n: 8, name: '맞바람 길', c: '고급 코스', sky: 'wind', amp: .8, k: 'pulse', as: 'gust', D: 5, p: .85, cnt: 5, ok: 4, gap: 15, dur: 7, hard: 3, f: 'turn', say: '바람이 불면 7초 빠르게' },
    { n: 9, name: '어제의 나', c: '고급 코스', sky: 'night', amp: .95, k: 'ghost', me: 1, D: 60, p: .95, win: 60, hard: 3, say: '어제의 나보다 빠르게 1분' }
  ];
  /** 그곳 난이도(up)만큼 목표를 높여요. 쉬는 미션과 리듬 미션은 그대로. 97%를 넘지 않아요 */
  const tune = (m, up, give) => { const o = Object.assign({}, m), d = (up || 0) - (give || 0) / 100; if (o.p && !o.rest && o.k !== 'band') o.p = clamp(o.p + d, .4, .97); if (o.list) o.list = o.list.map(x => clamp(x - (give || 0) / 100, .3, .97)); if (o.tol) o.tol = Math.max(5, o.tol + (give || 0)); return o; };
  /** 보스 미션 모음. 보스마다 몇 가지를 골라 순서를 다르게 섞어요 */
  const MISSIONS = {
    warm: { name: '몸풀기', say: '20초 동안 천천히', k: 'hold', D: 5, p: .4, need: 20, lim: 40, rest: 1, hard: 1 },
    band: { name: '리듬 맞추기', say: '같은 속도로 15초 그대로', more: '파란 칸에 머물면 방어막이 깨져요', k: 'band', p: .6, tol: 10, need: 15, lim: 32, hard: 1, shield: 1 },
    rocks: { name: '굴러오는 바위', say: '바위가 오면 5초 빠르게', more: '캐릭터가 알아서 넘어요', k: 'pulse', as: 'rock', D: 5, p: .78, cnt: 3, ok: 2, gap: 12, dur: 5, hard: 2 },
    sneak: { name: '잠든 보스', say: '15초 동안 천천히', more: '빠르면 보스가 깨요', k: 'sneak', tol: 12, need: 15, lim: 34, rest: 1, hard: 1 },
    save: { name: '친구 구하기', say: '뽑힌 친구만 빠르게, 나머지는 천천히', more: '빠르게 돌리면 감옥 문이 열려요', k: 'save', D: 10, p: .85, win: 10, hard: 3 },
    tug: { name: '사슬 줄다리기', say: '모두 20초 동안 빠르게', more: '사슬은 캐릭터가 당겨요', k: 'tug', D: 30, p: .8, win: 20, hard: 3 },
    lights: { name: '빨랐다 느렸다', say: '7초 빠르게, 7초 천천히', k: 'lights', D: 5, p: .7, lo: .5, cnt: 2, sec: 7, ramp: 3, hard: 2 },
    all90: { name: '최고 속도', say: '빠르게 올린 뒤 15초 그대로', k: 'avg', D: 30, p: .9, win: 15, hard: 3 },
    swap: { name: '번갈아 달리기', say: '우리 팀 차례엔 빠르게, 아니면 천천히', k: 'swap', D: 10, p: .75, cnt: 4, sec: 8, ramp: 3, hard: 2 },
    blast: { name: '필살기', say: '10초 동안 점점 더 빠르게', more: '필살기는 캐릭터가 쏴요', k: 'blast', D: 5, p: .85, win: 5, lim: 10, hard: 3 }
  };
  /** 그곳의 스테이지, 보스 미션 순서, 이야기 */
  const themeOf = p => Wd.T[p.id] || null, stagesOf = p => { const T = themeOf(p); return T && T.stages ? T.stages.map((m, i) => Object.assign({ n: i + 1 }, m)) : STAGES; };
  const bossOf = p => { const T = themeOf(p); return T && T.list ? { list: T.list, more: T.more, full: T.full || 5 } : BOSS.gc; }, endOf = p => { const T = themeOf(p); return T && T.end || ENDING.gc; };
  const BOSS = { gc: { list: ['warm', 'band', 'rocks', 'sneak', 'save', 'tug', 'lights', 'sneak', 'blast', 'save', 'swap', 'sneak', 'all90', 'band', 'rocks', 'sneak', 'blast'], more: ['band', 'save', 'sneak', 'rocks', 'lights'], full: 5 } };

  const PROLOGUE = [
    { a: 'world', t: '세계의 BMX 트랙은 하나의 길로 이어져 있었다.' },
    { a: 'king', t: '어느 밤, 잠금의 왕 락시온이 모든 트랙에 자물쇠를 채웠다.' },
    { a: 'boss', t: '트랙을 지키던 수호자들은 사슬에 묶여 괴물이 됐다. 첫 번째는 갑천의 바위 군주, 그라논.' },
    { a: 'team', t: '길을 되찾을 수 있는 건 페달을 멈추지 않는 사람들뿐. 모글 수호대, 출격!' }
  ];
  const ENDING = { gc: [
    { a: 'crack', t: '마지막 일격. 그라논의 가슴을 묶은 자물쇠가 부서진다.' },
    { a: 'awake', t: '"고맙다. 나는 이 다리를 지키던 바위였다." 그라논이 깨어났다.' },
    { a: 'key', t: '그라논이 열쇠 조각을 건넨다. 국내의 네 조각이 모이면 첫 번째 대륙 열쇠가 된다.' },
    { a: 'next', t: '세종 쪽 하늘에 짙은 안개가 피어오른다. 다음 군주가 기다린다.' }
  ] };

  const CSS = `
.kg{position:relative;color-scheme:dark;flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:rgb(10,10,20);color:rgb(244,244,250);font-family:"Noto Sans KR",sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.kg *{box-sizing:border-box}.kg [hidden]{display:none!important}
.kg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.kg button{font:700 16px "Noto Sans KR",sans-serif;border:0;border-radius:14px;cursor:pointer;min-height:44px;padding:0 16px;background:rgb(38,40,60);color:rgb(255,255,255);white-space:nowrap}
.kg button:disabled{opacity:.45;cursor:default}.kg button.kgP{background:${PINK};color:rgb(0,0,0);font-size:19px;min-height:54px}
.kg button:focus-visible{outline:3px solid ${SKYB};outline-offset:2px}
.kgM,.kgPl,.kgSt{position:absolute;inset:0;display:flex;flex-direction:column}
.kgTop{position:relative;z-index:1;padding:10px 12px 8px;background:linear-gradient(rgba(8,10,24,.92),rgba(8,10,24,.72));flex:none}
.kgTop h2{margin:0;font:400 clamp(21px,3.4vw,34px)/1.15 ${HAN};display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.kgTop h2 small{font:700 14px ${NOTO};color:rgb(168,174,196)}
.kgW{display:flex;gap:6px;overflow-x:auto;margin-top:8px;padding-bottom:2px;scrollbar-width:none}.kgW::-webkit-scrollbar{display:none}
.kg .kgW button{flex:none;min-height:38px;padding:0 13px;border-radius:19px;background:rgba(255,255,255,.1);color:rgb(178,184,204);font-size:14px}
.kg .kgW button.on{background:rgb(255,255,255);color:rgb(0,0,0)}
.kgA{position:relative;flex:1;min-height:0}
.kgN{position:absolute;width:66px;height:66px;margin:-33px 0 0 -33px;padding:0!important;border-radius:50%!important;border:4px solid rgb(20,22,36)!important;background:rgb(74,78,104)!important;color:rgb(206,210,228)!important;font:800 30px/1 ${NUM}!important;box-shadow:0 5px 0 rgba(0,0,0,.45)}
.kgN.ok{background:rgb(255,255,255)!important;color:rgb(20,22,36)!important}
.kgN.now{background:${PINK}!important;color:rgb(0,0,0)!important;animation:kgb 1.2s ease-in-out infinite}
.kgN.sel{outline:4px solid ${SKYB};outline-offset:3px}
.kgN.boss{width:92px;height:92px;margin:-46px 0 0 -46px;font:400 22px/1 ${HAN}!important}
.kgN i{position:absolute;left:50%;top:calc(100% + 12px);transform:translateX(-50%);font:700 13px/1.2 ${NOTO};font-style:normal;color:rgb(255,255,255);text-shadow:0 1px 3px rgb(0,0,0),0 0 6px rgb(0,0,0);white-space:nowrap}
s.kgS{text-decoration:none;color:rgb(255,206,84);letter-spacing:1px}s.kgS u{text-decoration:none;color:rgb(140,146,176)}.kgN i s.kgS{display:block;font-size:15px;line-height:1.1}.kgN i s.kgS u{color:rgb(226,230,246)}.kgC b s.kgS{font:700 20px ${NOTO}}
.kgR p.kgSk{margin:10px 0 4px;font-size:19px;color:rgb(206,210,228)}.kgR p.kgSk b{display:block;font-size:clamp(44px,11vw,64px);line-height:1.05;color:${PINK}}.kgSb{height:12px;margin:6px auto 10px;max-width:420px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}.kgSb i{display:block;height:100%;border-radius:6px;background:${PINK}}.kgR p.kgS3{margin:2px 0;font-size:clamp(34px,8vw,54px);line-height:1.1}.kgR ul.kgG{grid-template-columns:1fr;margin:10px 0}.kgG s.kgS{font-size:24px;line-height:1}.kgG li span{display:flex;flex:1;justify-content:space-between;align-items:baseline;gap:4px 12px;flex-wrap:wrap;color:rgb(206,210,228)}.kg .kgG li b{font:700 17px/1.3 ${NOTO};color:rgb(255,255,255)}
@keyframes kgb{50%{transform:scale(1.09)}}
.kgC{position:relative;z-index:1;flex:none;display:grid;box-sizing:border-box;align-content:center;grid-template-columns:1fr auto;gap:4px 14px;align-items:center;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:rgb(18,19,34);border-top:2px solid rgb(46,48,74)}
.kgC b{font:400 clamp(21px,3vw,30px)/1.15 ${HAN}}.kgC p{margin:0;font-size:15px;line-height:1.45;color:rgb(226,228,240)}.kgC p em{font-style:normal;color:rgb(160,166,188);font-size:14px}.kgC .kgP{grid-row:1/5;grid-column:2;min-width:96px}
.kgC .tg{color:${SKYB};font-weight:700}
.kgN>u{position:absolute;left:calc(100% + 9px);top:50%;transform:translateY(-50%);padding:4px 9px;border-radius:99px;background:rgba(8,9,22,.86);color:${SKYB};font:800 13px/1.3 ${NOTO};text-decoration:none;white-space:nowrap}.kgN>u.l{left:auto;right:calc(100% + 9px)}.kgX{position:absolute;z-index:3;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));min-height:40px!important;padding:0 13px!important;background:rgba(12,13,26,.82)!important;font-size:14px!important}
.kgSt{z-index:5;background:rgb(6,6,16)}.kgSt p{position:absolute;z-index:1;left:0;right:0;bottom:0;margin:0;padding:clamp(44px,9vh,110px) clamp(18px,7vw,120px) calc(clamp(74px,12vh,104px) + env(safe-area-inset-bottom));text-align:center;font:400 clamp(23px,4.3vw,54px)/1.42 ${HAN};background:linear-gradient(rgba(6,6,16,0),rgba(6,6,16,.86) 42%);word-break:keep-all;text-wrap:balance;text-shadow:0 2px 8px rgb(0,0,0);pointer-events:none}
.kgSt div{position:absolute;z-index:2;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;gap:10px}.kgSt div button{min-height:48px}.kgSt div .kgP{margin-left:auto}
.kgR{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(6,7,18,.74)}
.kgR>div{width:min(620px,100%);max-height:100%;overflow:auto;padding:20px 18px;border-radius:22px;background:rgb(22,23,40);border:2px solid rgb(58,60,92);text-align:center}
.kgR h3{margin:0 0 6px;font:400 clamp(30px,6vw,48px)/1.12 ${HAN};color:${PINK}}.kgR h3.w{color:rgb(255,255,255)}
.kgR p{margin:6px 0;font-size:17px;line-height:1.5}.kgR p.u{color:${SKYB};font-weight:700}.kgR p.d{color:rgb(168,174,196);font-size:15px}
.kgR ul{list-style:none;margin:12px 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:7px;text-align:left}.kgR li{display:flex;align-items:center;gap:9px;padding:8px 11px;border-radius:13px;background:rgb(34,36,58);font-size:15px;line-height:1.3}.kgR li b{font:800 20px/1 ${NUM}}.kgR li canvas{position:static;width:28px;height:28px;flex:none}
.kg .kgBk{display:none;min-height:36px;padding:0 12px;border-radius:12px;font-size:14px;margin-right:4px}body.clean .kg .kgBk{display:inline-block}.kg .kgAd.lo{background:none;border-color:rgb(72,75,112);color:rgb(170,174,205)}.kg .kgAd{margin-left:auto;min-height:38px;padding:0 14px;border-radius:19px;font-size:14px}.kg .kgSe{width:100%;min-height:48px;margin:8px 0 10px;padding:0 12px;border-radius:13px;border:2px solid rgb(72,75,112);background:rgb(34,36,58);color:rgb(255,255,255);font:700 17px ${NOTO}}
.kgE3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:6px}.kg .kgE3 button{min-height:50px;padding:0 4px}.kg .kgE3 button.on{background:${PINK};color:rgb(0,0,0)}
.kg .kgGr{margin:18px 0 6px;font:800 17px/1.3 ${NOTO};color:${SKYB};text-align:left}.kgK{display:grid;grid-template-columns:1fr 50px 76px 50px;gap:6px;align-items:center;padding:9px 0;border-top:1px solid rgb(52,54,82);text-align:left}.kgK b{display:block;font-size:17px}.kgK small{display:block;font-size:13px;line-height:1.35;color:rgb(168,174,196)}.kgK output{text-align:center;font:800 19px/1.15 ${NOTO}}.kgK output.ch{color:${SKYB}}.kg .kgK button{min-height:48px;padding:0;font-size:24px}.kg .kgCl{background:rgb(255,255,255);color:rgb(0,0,0)}.kg .kgK button:disabled{opacity:.3}.kgLo{font-size:15px!important;color:rgb(206,210,226)}
.kgL{list-style:none;margin:10px 0 0;padding:0;text-align:left}.kgL li{background:none!important;border-radius:0!important;padding:9px 4px!important;border-top:1px solid rgb(52,54,82);display:grid!important;grid-template-columns:1fr auto;gap:0 12px!important;align-items:baseline!important}.kgL b{font-size:17px}.kgL li.on b{color:${PINK}}.kgL li.op{cursor:pointer}.kgL u{grid-row:2;text-decoration:none;text-align:right;font-size:14px;color:rgb(168,174,196)}.kgL u.go{color:rgb(255,255,255);font-weight:700}.kgL span{grid-row:2;font-size:14px;color:rgb(168,174,196)}.kgL em{font-style:normal;font-size:15px;text-align:right}.kgL i{font-style:normal;font-weight:700;color:${SKYB}}
.kgB{display:flex;gap:9px;justify-content:center;margin-top:14px;flex-wrap:wrap}.kgB button{flex:1 1 130px;max-width:260px}
@media (max-height:680px){.kgN{width:54px;height:54px;margin:-27px 0 0 -27px;font-size:25px!important}.kgN.boss{width:78px;height:78px;margin:-39px 0 0 -39px;font-size:19px!important}.kgN i{top:calc(100% + 7px);line-height:1.15}}
@media (max-height:480px){.kgTop{padding:5px 12px}.kgW{display:none}.kgC{padding:7px 14px}.kgN{width:52px;height:52px;margin:-26px 0 0 -26px;font-size:24px!important}.kgN.boss{width:70px;height:70px;margin:-35px 0 0 -35px;font-size:18px!important}.kgN i{top:calc(100% + 2px);font-size:12px}}
/* 폰을 가로로: 아래 칸을 오른쪽으로 옮겨서 지도가 납작해지지 않게 */
@media (max-height:480px) and (min-width:560px){.kgM{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) min(250px,36%)}.kgTop{grid-area:1/1}.kgA{grid-area:2/1}.kgW{display:flex;margin-top:4px}.kg .kgW button{min-height:34px}.kgC{grid-area:1/2/3/3;min-height:0!important;grid-template-columns:minmax(0,1fr);gap:6px;overflow-y:auto;border-top:0;border-left:2px solid rgb(46,48,74);padding-right:calc(14px + env(safe-area-inset-right))}.kgC .kgP{grid-area:auto;width:100%;margin-top:4px}.kgX{left:auto;right:calc(6px + env(safe-area-inset-right));bottom:auto;top:6px;padding:0 11px!important;font-size:13px!important}}
.kgA.sm .kgN{width:48px;height:48px;margin:-24px 0 0 -24px;border-width:3px!important;font-size:23px!important}.kgA.sm .kgN.boss{width:68px;height:68px;margin:-34px 0 0 -34px;font-size:18px!important}.kgA.sm.xs .kgN.boss{width:58px;height:58px;margin:-29px 0 0 -29px;font-size:16px!important}.kgA.sm .kgN i{top:calc(100% + 4px);font-size:12px;line-height:1.1}.kgA.sm .kgN i s.kgS{font-size:13px;line-height:1}
.kgA.sm.tn .kgN{width:38px;height:38px;margin:-19px 0 0 -19px;font-size:19px!important}.kgA.sm.tn .kgN.boss{width:50px;height:50px;margin:-25px 0 0 -25px;font-size:15px!important}.kgA.sm.tn .kgN i{top:calc(100% + 2px);font-size:11.5px}.kgA.sm.ns .kgN i s.kgS{display:none}
@media (max-width:479.9px){.kgM{overflow-y:auto}.kgA{min-height:238px}.kgC{gap:2px 12px;padding:10px 14px calc(10px + env(safe-area-inset-bottom))}.kgC p{grid-column:1/-1;font-size:14px}.kgC p em{font-size:13px}.kg .kgC .kgP{grid-row:1;min-height:46px;min-width:92px;font-size:18px;margin-bottom:4px}.kg .kgAd{min-height:32px;padding:0 12px;font-size:13px}.kgTop h2{gap:4px 10px}}
@media (prefers-reduced-motion:reduce){.kgN.now{animation:none}}`;

  function mount(el, opt) {
    if (!document.getElementById('kgCss')) { const s = document.createElement('style'); s.id = 'kgCss'; s.textContent = CSS; document.head.appendChild(s); }
    const D = window.DaeseRider, root = document.createElement('div'); root.className = 'kg'; el.appendChild(root);
    root.innerHTML = `<div class="kgM"><div class="kgTop"><h2></h2><div class="kgW"></div></div><div class="kgA"><canvas></canvas></div><div class="kgC"></div></div><div class="kgPl" hidden><canvas></canvas><button type="button" class="kgX">그만하기</button></div><div class="kgR" hidden><div></div></div><div class="kgSt" hidden><canvas></canvas><p aria-live="polite"></p><div><button type="button" class="kgSk">넘기기</button><button type="button" class="kgP">다음</button></div></div>`;
    const q = s => root.querySelector(s), MP = q('.kgM'), PL = q('.kgPl'), RS = q('.kgR'), ST = q('.kgSt'), cv = PL.querySelector('canvas'), g = cv.getContext('2d'), mc = MP.querySelector('canvas'), sc = ST.querySelector('canvas');
    let t = 0, mode = 'map', R = [], sel = null, W = 1, H = 1, dpr = 1, fine = 1, S = 40, G = 400, cam = 0, pops = [], bagged = [], flash = 0, shake = 0;

    // ---------- 경기장과 진도: 곳마다 따로. 앞 경기장의 보스를 이기면 다음이 열려요 ----------
    /** opt.progress: { places: { gc: { done, won, tries, best } … }, seen: { pro, sj … }, bag, log }. 예전처럼 한 곳의 { done, won … }만 줘도 돼요 */
    const all = Object.assign({ places: {}, seen: {}, bag: [], log: {} }, opt.progress || {}), at = p => PLACES.indexOf(p), progOf = p => all.places[p.id] || (all.places[p.id] = { done: 0, won: false, tries: 0, best: 0 }), openTo = p => !!opt.openAll || at(p) === 0 || progOf(PLACES[at(p) - 1]).won;
    if (opt.progress && opt.progress.done != null) Object.assign(progOf(PLACES.find(p => p.id === opt.place) || PLACES[0]), { done: opt.progress.done, won: !!opt.progress.won, tries: opt.progress.tries || 0, best: opt.progress.best || 0 });
    let place = PLACES.find(p => p.id === (opt.place || all.cur) && openTo(p)) || PLACES.filter(openTo).find(p => !progOf(p).won) || PLACES[0], prog = progOf(place), th = themeOf(place); const look = () => { A.now.th = th; };
    /** 경기장 그림이 있으면 바로, 없으면 받은 뒤에 f를 해요 */
    let wait = false; function need(p, f, back) {
      if (Wd.has(p.id)) { wait = false; f(); return; } wait = true; const end = g => { if (wait && on !== false) { wait = false; g(); } };
      box(`<h3 class="w">${esc(p.name)}</h3><p>경기장을 여는 중이에요</p>`);
      files(p.files).then(() => end(() => { RS.hidden = true; f(); }), () => end(() => { wait = !back; box(`<h3 class="w">${esc(p.name)}</h3><p>경기장을 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요</p><div class="kgB">${back ? '<button type="button" data-a="no">닫기</button>' : ''}<button type="button" class="kgP" data-a="again">다시 받기</button></div>`); arm(a => { if (a === 'again') need(p, f, back); }); }));
    }
    function go(p, quiet) { if (openTo(p)) need(p, () => go1(p, quiet), 1); }
    function go1(p, quiet) { if (p.id === 'pr') PLACES.forEach(early); /* 마지막 이야기에 수호자가 모두 나와요 */ place = p; all.cur = p.id; prog = progOf(p); th = themeOf(p); look(); sel = null; if (quiet) return; map(); if (th && th.intro && !all.seen[p.id]) { all.seen[p.id] = 1; if (opt.save) opt.save({ type: 'seen', place: p.id }); story(th.intro); } }
    const giant = (g, o) => th ? Wd.boss(g, place.id, o) : A.stoneGiant(g, o), missile = (g, r, a) => th ? Wd.shot(g, place.id, r, a) : A.rock(g, r, a), HAND = () => th && th.hand || [-1.9, -4.6];
    look();

    // ---------- 소리 (파일 없이 짧은 음) ----------
    let ac = null; const tone = (f, d, o) => { if (opt.mute && opt.mute()) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') return; o = o || {}; const n = ac.currentTime + (o.at || 0), os = ac.createOscillator(), v = ac.createGain(); os.type = o.type || 'triangle'; os.frequency.setValueAtTime(f, n); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, n + d); v.gain.setValueAtTime(0, n); v.gain.linearRampToValueAtTime(o.v || .12, n + .012); v.gain.exponentialRampToValueAtTime(.0008, n + d); os.connect(v).connect(ac.destination); os.start(n); os.stop(n + d + .03); } catch (e) { } };
    for (const ev of ['pointerdown', 'pointerup', 'click']) root.addEventListener(ev, () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => { }); } } catch (e) { } });   // 아이폰은 손을 뗄 때에야 소리를 켤 수 있어요
    const snd = { go: () => tone(880, .35), slow: () => tone(440, .4, { to: 330 }), tick: () => tone(523, .12), ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .09 })), no: () => [392, 330].forEach((f, i) => tone(f, .25, { at: i * .14 })), jump: () => tone(330, .25, { to: 760 }), hit: () => tone(140, .35, { to: 50, type: 'sawtooth', v: .1 }), pew: () => tone(520 + Math.random() * 260, .09, { to: 210, v: .03 }), thud: () => tone(120, .16, { to: 52, type: 'sawtooth', v: .04 }), blast: () => { tone(90, 1.1, { to: 900, type: 'sawtooth', v: .08 }); tone(60, 1.2, { at: 1.1, to: 30, type: 'square', v: .1 }); }, brief: () => [440, 587].forEach((f, i) => tone(f, .18, { at: i * .12 })) };

    // ---------- 선수 ----------
    let solo = false; function pull(dt) {
      const L = opt.riders(dt) || [], keys = L.map(d => d.key);
      R = R.filter(r => keys.includes(r.key));
      L.forEach((d, i) => { let r = R.find(x => x.key === d.key); if (!r) { r = { key: d.key, gone: d.live === false ? 99 : 0, none: d.live === false, ph: A.rnd(i) * 6, wh: 0, v: 0, cad: 0, cads: [], sq: 0, st: { hard: 0, band: 0, save: 0, on: 0, all: 0, jump: 0 }, off: 99, y: 0, air: 0 }; R.push(r); } r.look = Object.assign(D.parse(d.look) || D.base(i), { wear: d.wear || '' }); r.bike = d.bike && window.DaeseBikes ? window.DaeseBikes.get(d.bike) : null; r.role = d.role == null ? i % 6 : d.role; r.h = clamp(1 + ((+d.h || 145) - 145) / 145 * 1.15, .78, 1.2); r.in = d.live === false ? (r.gone > HOLD ? 0 : r.in || 0) : Math.max(0, +d.cad || 0); r.live = d.live !== false; r.old = !!d.adult; r.atk = Math.max(1, +d.atk || FIGHT.base); if (mode === 'map' || !r.rec) { r.rec = recOf(d); r.base = DR.fillBase(d); r.now = d.now || null; r.fresh = 0; } });
      R.sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
      if (mode !== 'stage' && mode !== 'boss') solo = R.some(r => r.old && !r.none) && !R.some(r => !r.old && !r.none); for (const r of R) r.adult = r.old && !solo;   // 아이가 하나도 없으면 어른끼리 연습할 수 있어요 (깬 기록은 아이들이 탈 때만)
    }
    /** 한 번 튄 값은 버리고(가운데 값) 부드럽게 */
    function feed(r, dt) {
      r.cads.push(r.in); if (r.cads.length > 5) r.cads.shift(); const m = r.cads.slice().sort((a, b) => a - b)[r.cads.length >> 1]; r.cad = mix(r.cad, m, 1 - Math.exp(-dt * 7)); if (r.cad < 1) r.cad = 0; r.cs = mix(r.cs || 0, r.cad, 1 - Math.exp(-dt * (r.cad > (r.cs || 0) ? 7 : .7)));   r.cm = mix(r.cm || 0, r.cad, 1 - Math.exp(-dt / 1.2));   // cm: 지난 2초쯤 평균. cs: 잠깐 처진 것은 천천히 반영해요. 공격 모습에만 써요
      r.gone = r.live ? 0 : (r.gone || 0) + dt; if (r.gone > HOLD) { r.cad = 0; r.cads.length = 0; }
      r.off = r.gone > HOLD ? 99 : r.cad > 15 ? 0 : r.off + dt; r.ph += r.cad / 60 * TAU * dt; const e = clamp(r.cad / r.rec[5], 0, 1.15); r.e = e; r.v = mix(r.v, 2.5 + e * 8.5, 1 - Math.exp(-dt * 3)); if (r.cad < 5) r.v = mix(r.v, 1.2, dt); r.wh += r.v / .25 * dt;
      r.none = r.gone > HOLD; if (M && M.on && inA(r)) { if (r.gone > 0) M.lost = 1;   // 미션 중에 센서가 끊기면 목표를 3%만큼 봐줘요
        r.st.all += dt; if (r.cad > 15) r.st.on += dt; if (B && !r.adult) mark(r, dt, M.m); if (e > .8) r.st.hard += dt; }
    }
    // ---------- 함께 탄 아이 수: 중간에 센서가 끊겨도, 탄 시간이 셋 중 하나를 넘으면 함께 탄 거예요 ----------
    let ses = { T: 0, on: {} }; const newSes = () => { ses = { T: 0, on: {} }; }, ride = dt => { ses.T += dt; for (const r of R) if (!r.old && r.cad > 15) ses.on[r.key] = (ses.on[r.key] || 0) + dt; };
    const rode = () => Object.keys(ses.on).filter(k => ses.on[k] >= Math.min(90, ses.T * .34)), kids = () => R.filter(r => !r.adult && !r.none).length;
    const gear = r => clamp(Math.sqrt(r.atk / place.atk), .75, 1.7);   // 장비가 좋을수록 공격이 크고 화려해요
    /** 이 아이가 이번 미션에서 굴린 정도 0~1.15 */
    const skill = r => B && B.cages.includes(r.key) ? 1 : r.qT > .5 ? clamp(r.qS / r.qT, 0, 1.15) : here(r) ? .6 : 0;
    /** 난이도: 관리자가 바꾼 숫자(opt.levels)가 있으면 그것, 없으면 처음 값. 스테이지나 보스를 시작할 때마다 새로 읽어요
        hp 보스 체력 %(처음 값 = 100), per 아이 1명마다 바뀌는 체력 %, lim 제한 시간(분), give 미션 여유(%와 rpm. 크면 쉬워요) */
    const LV0 = p => ({ hp: 100, per: Math.round((p.per || FIGHT.per) * 100), lim: DR.TIMED[p.id] || FIGHT.LIMIT / 60, give: 0 });
    const levelOf = p => Object.assign(LV0(p), ((opt.levels && opt.levels()) || {})[p.id] || {});
    let lv, LEG, STG; const levels = () => { lv = levelOf(place); const S9 = stagesOf(place); LEG = S9.map((m, i) => { const o = LGS.of(place.id, S9, i, at(place), place.r !== 'kr', 1); o.L = o.L.map(x => tune(x, 0, lv.give)); return o; }); STG = LEG.map(o => o.L[1]); }; levels();
    const hpMax = () => place.atk * (place.hp || 1) * lv.hp / 100 * FIGHT.men * FIGHT.HP * Math.max(.3, 1 + lv.per / 100 * (kids() - FIGHT.men));
    /** 팀이 때린 힘의 합. 아이마다 따로 셈해서 그대로 더해요 */
    const strike = k => R.filter(r => !r.adult).reduce((a, r) => a + Math.max(r.atk, place.atk * FIGHT.low) * skill(r) * k, 0) * know();
    const know = () => 1 + FIGHT.learn * Math.min(FIGHT.learnMax, prog.tries || 0);   // 지난 도전에서 찾은 약점
    function mark(r, dt, m) { let e; const w = want(r); if (m.k === 'pulse' && !M.hot || m.k === 'swap' && M.side !== side(r) && R.length > 1 || M.up) return; if (m.k === 'sneak') e = r.cad <= slowRpm(r) + m.tol * 1.15 && r.cad > 15 ? 1 : .6; else if (m.k === 'band') e = Math.abs(r.cm - bandRpm(r, m)) <= tolOf(r, m) ? 1 : r.cad > 15 ? .6 : 0; else if (m.k === 'hold' || m.k === 'lights' && !M.green) e = r.cad > 15 ? 1 : 0; else if (m.k === 'pulse') { r.pk = Math.max(r.pk || 0, r.cad / (r.rec[5] * m.p)); e = r.pk; } else e = r.cad / (r.rec[m.D] * m.p); void w; r.qS += Math.min(1.15, e) * dt; r.qT += dt; }
    const here = r => r.off < AWAY, frac = (r, d) => Math.min(CAP, r.cad / r.rec[d]);
    let M = null, B = null, Q = null, LG = null;   // M 지금 미션, B 보스전, Q 이야기, LG 스테이지의 목표 셋
    const inA = r => !M || !M.A || M.A.includes(r.key);
    const team = () => R.filter(r => inA(r) && here(r));
    const avg = d => { const L = team(); return L.length ? L.reduce((a, r) => a + frac(r, d), 0) / L.length : 0; };
    const slowRpm = r => clamp(r.rec[5] * SLOW[0], SLOW[1], SLOW[2]);
    const bandRpm = (r, m) => m.k === 'sneak' ? slowRpm(r) : r.rec[5] * m.p;
    const pop = (s, x, y, c, z) => pops.push({ s, x, y, c: c || 'rgb(255,255,255)', z: z || 1, t: 0 });

    // ---------- 미션 엔진: 스테이지와 보스가 같이 써요 ----------
    /** m: 미션. 돌려주는 것: o.val 지금 값, o.zone [낮은, 높은] 목표 자리, o.prog 0~1, o.left 남은 초, o.cue 지금 할 일 [{ c: fast·slow·same, l: 누가 }], o.sec 그 일이 바뀔 때까지 남은 초, o.nx 바로 다음 할 일(3초 전부터 알려 줘요), done 'ok' | 'no' */
    function start(m, A0) {
      M = Object.assign({ on: false, T: 0, acc: 0, good: 0, i: 0, slipT: 0, o: { val: 0, zone: null, prog: 0, left: 0 }, done: '' }, { m, A: A0 || null }); M.jumps = null; M.base = m.k === 'sneak' || m.k === 'band'; M.roll = []; for (const r of R) { r.out = 0; r.qS = r.qT = r.pk = 0; }
      if (m.as === 'jump') M.jumps = [{ c: 1e6 }]; if (m.k === 'ghost') { M.gs = 0; M.ms = 0; } if (m.k === 'tug') M.pos = 0; if (m.k === 'sneak') M.wake = 0; if (m.k === 'pulse') M.next = m.gap * .8; if (m.k === 'swap' || m.k === 'save') M.seen = 1; if (m.k === 'swap') split();
    }
    /** 이 아이가 지금 내야 할 케이던스 (예시 아이들과 혼자 탈 때의 목표 숫자) */
    function want(r) {
      if (B && B.iv) return ivGoal(r, B.i) || r.rec[30] * .87; if (LG && LG.st !== 'play') return slowRpm(r);
      if (!M) return 0; const m = M.m; if (!inA(r)) return slowRpm(r);
      if (m.k === 'band' || m.k === 'sneak') return bandRpm(r, m);
      if (m.k === 'pulse') return r.rec[5] * (M.hot ? m.p + .06 : .45); if (m.k === 'steps') return r.rec[m.D] * (m.list[M.i] || .9);
      if (m.k === 'lights') return r.rec[5] * (M.green ? m.p + .06 : .4); if (m.k === 'swap') return M.side === side(r) ? r.rec[m.D] * (m.p + .05) : slowRpm(r);
      if (m.k === 'blast') return r.rec[5] * 1.02; return r.rec[m.D] * m.p * (M.on ? 1.02 : 1);
    }
    /** 두 팀은 그날 내내 같아요. 늦게 온 아이는 적은 쪽으로 가고, 너무 기울면 한 명만 옮겨요 */
    const side = r => { const s = all.team && all.team.m[r.key]; return s == null ? R.indexOf(r) % 2 : s; };
    function split() {
      const d = new Date().toDateString(); if (!all.team || all.team.d !== d) all.team = { d, m: {} }; const m = all.team.m, L = R.filter(r => !r.none), of = s => L.filter(r => m[r.key] === s);
      for (const r of R) if (m[r.key] == null) m[r.key] = of(1).length < of(0).length ? 1 : 0;
      for (let i = 0; i < 9; i++) { const a = of(0), b = of(1); if (Math.abs(a.length - b.length) < 3 && (L.length < 2 || a.length && b.length)) break; const big = a.length > b.length ? a : b; m[big[big.length - 1].key] = big === a ? 1 : 0; }
    }
    // ---------- 게이지: 어느 미션이든 100% = 지금 미션의 목표. 셈은 그대로이고, 보여 줄 때만 목표로 나눠요 ----------
    const goalP = m => m.k === 'steps' ? (m.list[Math.min(M.i, m.list.length - 1)] || .9) - .03 : m.p - (m.k === 'swap' ? .02 : m.k === 'pulse' || m.k === 'lights' || m.k === 'tug' || m.k === 'blast' ? 0 : M.lost ? .03 : .005);
    /** 모두 쉬는 때: 게이지도 쉬고 '천천히'만 크게 보여 줘요 */
    const resting = m => m.k === 'hold' || m.k === 'sneak' || m.k === 'lights' && !M.green || m.k === 'pulse' && !M.hot || m.k === 'swap' && R.length < 2 && M.side < 0;
    /** 아이마다: r.kv 내 게이지(1 = 목표를 꽉 채움, null = 쉬는 때), r.kh 너무 빨라요 */
    function meter(dt) {
      const m = M.m, o = M.o, rs = resting(m), gp = goalP(m), D1 = m.k === 'lights' || m.k === 'blast' ? 5 : m.D || 5, duo = m.k === 'swap' && R.length > 1, key = [m.k, M.i, M.hot, M.green, M.side].join(), L = []; if (key !== M.key) { M.key = key; M.fs = 0; M.gk = false; M.gt = 0; M.gs = null; } M.fs += dt;
      for (const r of R) {
        if (!here(r) || r.none) { r.kv = null; r.kh = false; r.kt = 0; continue; }
        if (rs || !inA(r) || duo && M.side !== side(r)) { const hi = m.k === 'sneak' ? slowRpm(r) + m.tol : r.rec[5] * (m.k === 'lights' ? m.lo + .06 : .72); r.kt = r.cad > 15 && r.cm > hi ? (r.kt || 0) + dt : 0; r.kh = r.kt > (M.fs < 4 ? 3 : 1); r.kv = null; continue; }
        let v; if (m.k === 'band') { const w = bandRpm(r, m), tol = tolOf(r, m), d = r.cm - w; v = d > tol ? 1 + (d - tol) / w : Math.min(1, r.cm / (w - tol)); r.kh = d > tol; } else { v = Math.min(r.cm / r.rec[D1], CAP) / gp; r.kh = false; } r.kv = r.kv == null ? v : mix(r.kv, v, 1 - Math.exp(-dt * 6)); L.push(v);
      }
      if (rs || !o.zone && m.k !== 'band') { o.g = null; return; } const n = L.length || 1, un = L.reduce((a, v) => a + v, 0) / n, hot = m.k === 'band' && o.cue && o.cue[0].c === 'slow'; let v = m.k === 'band' ? hot ? 1 + Math.max(.06, L.reduce((a, x) => a + Math.max(0, x - 1), 0) / n) : L.reduce((a, x) => a + Math.min(1, x), 0) / n : o.val / gp;
      if (!Number.isFinite(v)) v = 0; M.gs = M.gs == null ? v : mix(M.gs, v, 1 - Math.exp(-dt * 6)); o.g = M.gs; const ok = !hot && v >= (M.gk ? .985 : .999) && (m.k === 'band' || un >= (M.gk ? .93 : .97)); M.gt = ok !== M.gk ? M.gt + dt : 0; if (M.gt > .6) { M.gk = ok; M.gt = 0; }
      if (M.gn == null || (M.gnT = (M.gnT || 0) + dt) > .3) { M.gnT = 0; M.gn = Math.floor(M.gs * 100 + .2); }
    }
    /** 지금 이름표에 채울 만큼. 2분 보스처럼 쉬지 않는 보스도 같은 모양이에요 */
    const fillOf = r => B && B.iv ? B.st === 'play' && !r.adult && here(r) && !(B.skin[B.i] === 'chase' && inB(r)) ? r.qn >= .97 ? Math.max(1, r.q5) : Math.min(.99, r.q5 || 0) : null : M && !M.done && (B ? B.st === 'play' : LG && LG.st === 'play') && here(r) ? r.kv : null;
    /** 가운데에 띄울 낱말: 모자라면 '더 빠르게!', 게이지가 꽉 차면 '좋아요, 그대로!' */
    const wordOf = (c, duo) => c === 'slow' ? 'slow' : M.m.k === 'blast' ? M.T < 2 ? 'fast' : 'more' : M.gk ? duo ? 'nice' : 'good' : M.m.k === 'band' && c === 'same' ? 'same' : M.fs > 3 ? 'more' : 'fast';
    /** 가운데 큰 안내. 팀 속도를 보고 바뀌는 안내(soft)는 0.6초 이어질 때만 바꿔서 글자가 깜빡이지 않게 해요 */
    function cue(c, sec, nx, soft) {
      const o = M.o, now = o.cue && o.cue[0].c, L = typeof c === 'string' ? [{ c }] : c; o.sec = Math.max(0, sec || 0); o.nx = nx || null;
      if (soft && now && L[0].c !== now) { if (M.cw !== L[0].c) { M.cw = L[0].c; M.ct = M.T; } if (M.T - M.ct < .6) return; } M.cw = ''; if (now && JSON.stringify(L) !== JSON.stringify(o.cue)) o.at = t; if (!o.cue) o.at = t - 1; o.cue = L;
      const s = o.nx ? Math.ceil(o.sec) : 0; if (o.nx && s <= 3 && s > 0 && s !== M.c3) snd.tick(); M.c3 = s;
    }
    const keep = (u, p) => u >= p - (M.o.cue && M.o.cue[0].c === 'same' ? .025 : 0) ? 'same' : 'fast';
    /** '그대로'의 여유: 사람은 출렁이며 타니까 목표의 12%(적어도 적힌 rpm)까지, 지난 2초쯤 평균으로 봐요 */
    const tolOf = (r, m) => Math.max(m.tol, m.k === 'band' ? bandRpm(r, m) * .12 : 0);
    function bandTick(dt, m) {
      const L = team(); let inn = 0, over = 0, dev = 0; for (const r of L) { const w = bandRpm(r, m), c = r.cad > 15 ? r.cm : r.cad, tol = tolOf(r, m), d = m.k === 'sneak' && r.cad > 15 ? Math.max(0, c - w) : c - w; dev += clamp(d / tol, -3, 3); if (Math.abs(d) <= tol) { r.out = 0; r.st.band += dt; } else r.out += dt; if (r.out < GRACE) inn++; if (d > tol && r.out >= GRACE) over++; }
      const n = L.length || 1; M.dev = mix(M.dev || 0, dev / n, 1 - Math.exp(-dt * 5)); return { inn: inn / n, over: over / n, n: L.length };
    }
    /** 구하기 미션만 둘로 나뉘어요: 뽑힌 친구는 c, 나머지는 천천히 */
    const two = c => M.m.k === 'save' ? [{ c, l: M.A ? M.A.join(' ') : '' }, { c: 'slow', l: '나머지' }] : c;
    function tick(dt) { tick0(dt); if (!M.idle) meter(dt); }
    function tick0(dt) {
      const m = M.m, o = M.o, L = team(); if (!L.length) { o.cue = null; M.idle = (M.idle || 0) + dt; return; } M.idle = 0; M.T += dt; M.up = 0; const end = k => { if (!M.done) M.done = k; };
      if (m.k === 'avg' || m.k === 'ghost' || m.k === 'slip' || m.k === 'save') {
        const u = avg(m.D); o.zone = [m.p, 1.3]; o.val = u;
        if (!M.on) { o.left = m.win; cue(two('fast'), m.win); if (u >= m.p * .94 || M.T > 9) { M.on = true; M.T = 0; snd.go(); } return; }   // 목표에 닿으면 그때부터 시간을 재요
        let k = 1; if (m.k === 'slip') { M.hist = (M.hist || []); M.us = mix(M.us == null ? u : M.us, u, 1 - Math.exp(-dt / 2)); M.hist.push([M.T, M.us]); while (M.hist.length && M.hist[0][0] < M.T - 1.2) M.hist.shift(); if (M.slipT > 0) { M.slipT -= dt; k = .25; } else if (M.hist[0][1] - M.us > .16) { M.slipT = 1.3; M.hist.length = 0; pop('미끄러졌다!', W * .35, H * .5, SKYB, 1.4); snd.no(); } }
        M.acc += u * dt * k; o.mean = M.acc / Math.max(.3, M.T); o.val = o.mean; o.left = m.win - M.T; o.prog = clamp(M.T / m.win, 0, 1); let c = m.k === 'save' || m.k === 'ghost' ? 'fast' : keep(Math.min(u, o.mean + .03), m.p);   // 할 일이 '빠르게' 하나인 미션은 끝까지 같은 말만 보여 줘요
        if (m.k === 'ghost') { M.gs += m.p * (1 + .13 * Math.sin(M.T * .55)) * dt; M.ms += u * dt; o.val = u; } cue(two(c), o.left, null, 1);
        if (M.T >= m.win) end((m.k === 'ghost' ? M.ms / (m.win) : o.mean) >= m.p - (M.lost ? .03 : .005) ? 'ok' : 'no'); o.final = m.k === 'ghost' ? M.ms / Math.max(.3, M.T) : o.mean;
      } else if (m.k === 'hold') { const u = avg(m.D); M.on = true; o.val = u; o.zone = [m.p, 1.3]; if (u >= m.p) M.acc += dt; o.prog = M.acc / m.need; o.left = Math.max(0, m.need - M.acc); cue('slow', o.left); if (M.acc >= m.need) end('ok'); else if (M.T > m.lim) end('ok'); }
      else if (m.k === 'band' || m.k === 'sneak') {
        M.on = true; const b = bandTick(dt, m), sl = m.k === 'sneak'; M.acc += dt * b.inn; o.prog = M.acc / m.need; o.left = Math.max(0, m.need - M.acc); o.band = clamp(M.dev, -2.2, 2.2); cue(sl ? 'slow' : b.inn > .7 ? 'same' : M.dev > 0 ? 'slow' : 'fast', o.left, null, 1);
        if (sl) { M.wake = clamp(M.wake + (b.over > .34 ? dt * b.over * .34 : -dt * .2), 0, 1); if (M.wake >= 1) end('no'); } if (M.acc >= m.need) end('ok'); else if (M.T > m.lim) end('no');
      } else if (m.k === 'pulse') {
        M.on = true; M.next -= dt; const u = avg(m.D), jump = m.as === 'jump', hot0 = M.hot; M.hot = M.next < m.dur && !M.fin; if (M.hot && !hot0) { M.pb = 0; M.roll = []; snd.go(); } o.val = u; o.zone = [m.p, 1.3]; o.prog = M.i / m.cnt; o.pips = [M.i, m.cnt, M.res || (M.res = [])];
        if (jump) { const j = M.jumps[0], L0 = lead(); if (M.next > 3.4) j.c = L0.s + L0.v * M.next + 1.7; else M.next = Math.min(M.next, Math.max(0, (j.c - 1.75 - L0.s) / Math.max(1, L0.v))); }   // 점프대가 보이기 시작하면 자리를 굳히고, 닿는 순간을 거리로 재요
        M.roll.push([t, u]); while (M.roll.length && M.roll[0][0] < t - (m.as === 'gust' ? 4.2 : 1.2)) M.roll.shift(); const mean = M.roll.reduce((a, x) => a + x[1], 0) / (M.roll.length || 1), full = M.roll.length && t - M.roll[0][0] > (m.as === 'gust' ? 4 : 1); if (M.hot && full) M.pb = Math.max(M.pb || 0, mean);   // 빠르게 도는 동안 가장 잘 나온 때로 셈해요. 천천히 올려도, 먼저 올려도 괜찮아요
        if (M.fin) cue('slow', 0); else cue(M.hot ? 'fast' : 'slow', M.hot ? M.next : M.next - m.dur, M.hot ? (M.i < m.cnt - 1 ? 'slow' : null) : 'fast');
        if (M.next <= 0) { const ok = (M.pb || 0) >= m.p; M.hot = false; M.i++; M.res.push(ok); if (ok) M.good++; if (m.as !== 'gust') for (const r of L) { r.air = ok ? .001 : 0; r.airT = jump ? clamp(7.4 / r.v, .55, 1.1) : .8; r.bonk = ok ? 0 : .5; if (ok) r.st.jump++; } if (ok) snd.jump(); else snd.no(); pop(ok ? (m.did || (m.as === 'gust' ? '바람 통과!' : '넘었다!')) : '아깝다!', W * .36, H * .46, ok ? (B ? YEL : PINK) : 'rgb(255,255,255)', 1.5); M.next = m.gap; M.roll = []; if (jump) { M.jumps.unshift({ c: 1e6 }); M.jumps.length = Math.min(2, M.jumps.length); } const left = m.cnt - M.i; if (M.good >= m.ok && m.as !== 'rock' || (left === 0 && M.good >= m.ok)) M.fin = ok ? 1.1 : .5, M.finK = 'ok'; else if (M.good + left < m.ok) M.fin = 1, M.finK = 'no'; } if (M.fin) { M.fin -= dt; if (M.fin <= 0) end(M.finK); } o.final = M.good; }
      else if (m.k === 'steps') {
        const u = avg(m.D), p = m.list[M.i]; M.on = true; o.val = u; o.zone = [p, 1.3]; M.st = (M.st || 0) + dt; if (M.st > 2) { M.acc += u * dt; o.val = mix(u, M.acc / (M.st - 2), .5); } o.left = m.sec + 2 - M.st; o.prog = (M.i + clamp(M.st / (m.sec + 2), 0, 1)) / m.list.length; o.pips = [M.i, m.list.length, M.res || (M.res = [])]; cue(M.st < 2 && M.i ? 'fast' : keep(o.val, p), o.left, M.i < m.list.length - 1 ? 'fast' : null, M.st >= 2 && o.left > .2);
        if (M.st >= m.sec + 2) { const ok = M.acc / m.sec >= p - .03;   // 8초쯤은 짧아서 한 번 처지면 평균이 흔들려요. 그만큼만 봐줘요
           M.st = 0; M.acc = 0; if (ok) { M.res.push(true); M.i++; snd.jump(); pop('한 단계 위로!', W * .36, H * .46, B ? YEL : PINK, 1.4); } else { M.miss = (M.miss || 0) + 1; snd.no(); pop('이 단계 다시!', W * .36, H * .46, 0, 1.4); } if (M.i >= m.list.length) end('ok'); else if (M.miss > 1) end('no'); } o.final = M.i;
      } else if (m.k === 'lights') {
        M.on = true; const seg = Math.floor(M.T / m.sec), in0 = M.T % m.sec, u = avg(5); M.green = seg % 2 === 0; M.sig = in0; o.val = u; o.zone = M.green ? [m.p, 1.3] : [0, m.lo]; o.left = m.cnt * 2 * m.sec - M.T; o.prog = M.T / (m.cnt * 2 * m.sec); if (seg !== M.seg) { M.seg = seg; (M.green ? snd.go : snd.slow)(); } cue(M.green ? 'fast' : 'slow', m.sec - in0, seg < m.cnt * 2 - 1 ? (M.green ? 'slow' : 'fast') : null); M.up = in0 < m.ramp;
        if (!M.up) { M.acc += dt; if (M.green ? u >= m.p : u <= m.lo + .06) M.good += dt; } o.final = M.good / Math.max(.1, M.acc); if (o.left <= 0) end(o.final >= .6 ? 'ok' : 'no'); }
      else if (m.k === 'tug') { const u = avg(m.D); M.on = true; o.val = u; o.zone = [m.p, 1.3]; if (M.T > 2.5) M.pos = clamp(M.pos + (u - m.p - .04 * Math.sin(M.T * 1.3)) * dt * .55, -1, 1); o.left = m.win + 2.5 - M.T; o.prog = clamp(M.T / (m.win + 2.5), 0, 1); cue('fast', Math.min(m.win, o.left), null, M.T >= 2.5); M.up = M.T < 2.5; o.final = u; if (M.pos >= 1 || o.left <= 0) end(M.pos >= -.02 ? 'ok' : 'no'); }
      else if (m.k === 'swap') {
        M.on = true; const seg = Math.floor(M.T / m.sec), LL = L.filter(r => R.length < 2 || side(r) === seg % 2), u = LL.length ? LL.reduce((a, r) => a + frac(r, m.D), 0) / LL.length : m.p; M.side = R.length < 2 ? (seg % 2 ? -1 : 0) : seg % 2; if (seg !== M.seg) { M.seg = seg; M.part = 0; snd.go(); } const solo1 = R.length < 2 && seg % 2; o.val = u; o.zone = solo1 ? [0, .6] : [m.p, 1.3]; o.left = m.cnt * m.sec - M.T; o.prog = M.T / (m.cnt * m.sec);
        { const s0 = m.sec - M.T % m.sec, more = seg < m.cnt - 1; M.up = m.sec - s0 < m.ramp; if (R.length < 2) cue(solo1 ? 'slow' : 'fast', s0, more ? (solo1 ? 'fast' : 'slow') : null); else cue([{ c: seg % 2 ? 'slow' : 'fast', l: TEAM[0].n }, { c: seg % 2 ? 'fast' : 'slow', l: TEAM[1].n }], s0, more ? 'swap' : null); }
        if (!M.up) { M.acc += dt; if (solo1 || u >= m.p - .02) M.good += dt; } o.final = M.good / Math.max(.1, M.acc); if (o.left <= 0) end(o.final >= .6 ? 'ok' : 'no'); }
      else if (m.k === 'blast') {   // 9초 안에서 가장 잘 나온 5초. 센서가 늦게 와도 괜찮아요
        M.on = true; const u = avg(5); M.roll.push([M.T, u, dt]); while (M.roll.length && M.roll[0][0] < M.T - m.win) M.roll.shift(); const s = M.roll.reduce((a, x) => a + x[1] * x[2], 0), d = M.roll.reduce((a, x) => a + x[2], 0); M.best = Math.max(M.best || 0, d > m.win * .96 ? s / d : 0); o.val = u; o.zone = [m.p, 1.3]; o.left = m.lim - M.T; o.prog = clamp(d > 1 ? s / d / m.p : 0, 0, 1); cue('fast', o.left); o.final = M.best; if (M.best >= m.p) end('ok'); else if (o.left <= 0) end('no'); }
    }
    const lead = () => R[0] || { s: 0, v: 3 };

    // ---------- 화면 크기 ----------
    function size() {
      const b = PL.hidden ? root.getBoundingClientRect() : PL.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); const big = b.width * b.height * dpr * dpr; if (big > 3.4e6) dpr *= Math.sqrt(3.4e6 / big); dpr = Math.max(Math.min(dpr, .75), dpr * fine); W = Math.max(2, Math.round(b.width)); H = Math.max(2, Math.round(b.height));
      for (const c of [cv, sc]) { if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } }
      const wide = W > H; S = B ? Math.min(W / (wide ? 15.5 : 9.6), H / (wide ? 9.2 : 15)) : Math.min(W / (wide ? 13 : 7.2), H / (wide ? 7.4 : 12)); G = H * (wide ? .8 : B ? .77 : .7);
    }
    const V = sky => ({ W, H, S, G, cam, t, sky, amp: B ? .5 : M ? M.m.amp || .6 : .6, jumps: M && M.jumps, bridge: 1 });

    // ---------- 그리기: 경기 ----------
    // 아이폰은 1px보다 작은 글씨를 확대해 그리면 글자가 뭉개져서, 아주 작은 글씨는 크게 그린 뒤 줄여요
    const big = (k, x, y, px, f) => { const u = 40 / px; k.save(); k.translate(x, y); k.scale(1 / u, 1 / u); const z = f(u); k.restore(); return z / u; };
    const txt = (s, x, y, px, c, al, font, w, gg) => { const k = gg || g; if (px < 8) return big(k, x, y, px, u => txt(s, 0, 0, px * u, c, al, font && font.replace(/[\d.]+px/, px * u + 'px'), w && w * u, k)); k.font = font || `400 ${px}px ${HAN}`; k.textAlign = al || 'center'; k.textBaseline = 'middle'; let z = px; if (w) { const m = k.measureText(s).width; if (m > w) { z = px * w / m; k.font = k.font.replace(/[\d.]+px/, z + 'px'); } } k.fillStyle = c || 'rgb(255,255,255)'; k.fillText(s, x, y); return z; };
    const edge = (s, x, y, px, c, al, w, gg) => { const k = gg || g; if (px < 8) return big(k, x, y, px, u => edge(s, 0, 0, px * u, c, al, w && w * u, k)); k.font = `400 ${px}px ${HAN}`; k.textAlign = al || 'center'; k.textBaseline = 'middle'; if (w) { const m = k.measureText(s).width; if (m > w) { px *= w / m; k.font = `400 ${px}px ${HAN}`; } } k.lineJoin = 'round'; k.lineWidth = px * .13; k.strokeStyle = 'rgba(8,8,18,.92)'; k.strokeText(s, x, y); k.fillStyle = c; k.fillText(s, x, y); return px; };
    /** i번째 선수의 자리: 세 줄로 비껴 서요 */
    function spot(i, n, rm) { if (!B && n === 1) return { x: W * .34, lane: .55, k: 1 }; const rows = n > 4 ? 3 : n > 2 ? 2 : 1, row = i % rows, col = Math.floor(i / rows), cols = Math.ceil(n / rows), room = rm || (B ? W * (W > H ? .56 : .62) : W * .74), gap = Math.min(S * 2.7, (room - S * 1.4) / Math.max(1, cols - .3)); return { x: S * 1.35 + (cols - 1 - col) * gap + row * gap * .33, lane: .16 + row * .36, k: .86 + row * .07, row }; }
    /** 두 팀의 자리: 왼쪽 반은 골드, 오른쪽 반은 보라. 아이 이름표도 자기 쪽에만 있어요 */
    const halves = () => { const room = B ? W * (W > H ? .59 : .68) : W; return { w: room * .47, x: [room * .25, room * .75] }; };
    function teamSpots(L) {
      const h = halves(), px = tagPx() * (L.length > 7 ? .9 : 1), tw = px * 3.7, sp = []; for (const sd of [0, 1]) { const G1 = L.map((r, i) => i).filter(i => side(L[i]) === sd), n = G1.length, rows = n > 4 ? 3 : n > 2 ? 2 : 1, cols = Math.ceil(n / rows) || 1, gap = cols > 1 ? Math.min(S * 2, (h.w - S * 1.7) / (cols - 1 + (rows - 1) * .33)) : S * 1.2, span = (cols - 1) * gap + (rows - 1) * gap * .33, on = M.side === sd, tidy = gap < tw * 1.04, cx = tidy && !B ? W * (.25 + .5 * sd) : tidy ? W * (.24 + .5 * sd) : h.x[sd];
        G1.forEach((i, j) => { const row = j % rows, c = cols - 1 - Math.floor(j / rows); sp[i] = { x: h.x[sd] - span / 2 + c * gap + row * gap * .33, lane: .16 + row * .36, k: (.86 + row * .07) * (on ? 1.06 : .9), row, on, tx: tidy ? cx + (c - (cols - 1) / 2) * tw * 1.06 : null, ty: tidy ? G + .2 * S + px * (1 + row * 1.75) : null }; }); }
      return sp;
    }
    /** 바닥의 팀 빛: 지금 달릴 팀은 환하고, 쉬는 팀은 흐려요 */
    function pool(x, w, c, on) { const y = G + S * .32, ry = S * .62; g.save(); g.translate(x, y); g.scale(w / 2, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, rgb(c, on ? .75 : .26)); gr.addColorStop(.72, rgb(c, on ? .42 : .14)); gr.addColorStop(1, rgb(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); if (on) { g.strokeStyle = rgb(c, .9); g.lineWidth = Math.max(2, S * .05); g.beginPath(); g.ellipse(x, y, w * .485, ry * .86, 0, 0, TAU); g.stroke(); } }
    const pools = () => { const h = halves(); for (const sd of [0, 1]) pool(h.x[sd], h.w * 1.04, TEAM[sd].c, M.side === sd); };
    function heroAt(r, x, lane, k, gl) {
      const s = cam + x / S, amp = B ? .5 : M ? M.m.amp || .6 : .6, J = M && M.jumps, gy = v => A.ground(v, amp, J), yb = gy(s - .46), yf = gy(s + .5); let y = (yb + yf) / 2, an = Math.atan2(yb - yf, .96), up = 0;
      if (r.air > 0) { const u = r.air, h = J ? 1.15 : 1.35; if (J) { const s0 = J[1] ? J[1].c - 1.7 : s, y0 = 1.25, y1 = 0; y = Math.max(mix(y0, y1, u), 0); void s0; } up = 4 * h * u * (1 - u); an = mix(-.42, .3, u); y = Math.max(y, J ? 0 : y); }
      const px = x, py = G + lane * S - (y + up) * S, ks = S * k; r.X = px; r.Y = py; r.ln = lane; g.save(); const ga = 1 - .5 * (r.dim || 0);
      g.globalAlpha = .34; g.fillStyle = 'rgb(0,0,0)'; g.beginPath(); g.ellipse(px, G + lane * S - (up ? gy(s) : y) * S + S * .02, S * .72 * k, S * .075, 0, 0, TAU); g.fill(); g.globalAlpha = ga;
      if (r.bonk > 0) { g.translate(Math.sin(t * 60) * S * .05, 0); } g.translate(px, py); g.rotate(an * .9); g.scale(ks, ks); if (B && B.st === 'play') { r.gw = mix(r.gw || 0, gl >= 1 ? 1 : 0, .12); if (r.gw > .03) { const q2 = g.createRadialGradient(0, -.85, .1, 0, -.85, 1.25); q2.addColorStop(0, `rgba(255,244,190,${.85 * r.gw})`); q2.addColorStop(.55, `rgba(255,226,110,${.42 * r.gw})`); q2.addColorStop(1, 'rgba(255,226,110,0)'); g.fillStyle = q2; g.fillRect(-1.3, -2.15, 2.6, 2.6); } }   // 충분히 빠르면 아이 뒤에서 환하게 빛나요
      A.hero(g, { look: r.look, bike: r.bike, role: r.role, ph: r.ph, wh: r.wh, t: t + r.ph * .01, k: clamp(r.e || 0, 0, 1), air: up > .1, sq: r.sq, h: r.h, glow: gl, tired: 0 }); g.restore();
      if (r.cad > 20 && r.e > .7 && !up) for (let i = 0; i < 3; i++) { const u = (t * 3 + i / 3 + r.ph * .01) % 1; g.fillStyle = `rgba(214,206,196,${.4 * (1 - u)})`; circ(g, px - S * k * (.6 + u * .9), py - S * .06 - u * S * .16, S * (.05 + u * .11)); g.fill(); }
    }
    const tagPx = () => clamp(Math.min(W * .024, H * .045), 13, 40);
    /** 화살표 하나: d가 1이면 위(빠르게), -1이면 아래(천천히) */
    const chev = (x, y, r, d, c) => { circ(g, x, y, r); g.fillStyle = c; g.fill(); g.lineWidth = r * .16; g.strokeStyle = 'rgb(8,8,20)'; g.stroke(); g.lineWidth = r * .3; g.lineCap = g.lineJoin = 'round'; for (const e of [-.36, .14]) { g.beginPath(); g.moveTo(x - r * .44, y + (e + (d > 0 ? .4 : 0)) * r); g.lineTo(x, y + (e + (d > 0 ? 0 : .4)) * r); g.lineTo(x + r * .44, y + (e + (d > 0 ? .4 : 0)) * r); g.stroke(); } };
    /** 이름표가 곧 그 아이의 게이지예요. 목표에 가까울수록 차오르고, 꽉 차면 노랗게 빛나요. 너무 빠르면 하늘색으로 넘쳐요. 숫자는 적지 않아요 */
    function tag(r, n, sp) {
      const two2 = M && M.m.k === 'swap' && R.length > 1, px = tagPx() * (n > 7 ? .9 : 1), c = ROLES[r.role].c, v = fillOf(r), full = v != null && v >= .995, over = !!r.kh && v != null, sd = two2 ? side(r) : -1, off = two2 && M.side !== sd; g.font = `800 ${px}px ${NUM}`; const tw = g.measureText(r.key).width, w = tw + px * 1.75, h = px * 1.56, row = ((r.ln || .16) - .16) / .36, x = clamp(sp && sp.tx != null ? sp.tx : r.X, w / 2 + 4, W - w / 2 - 4), y = sp && sp.ty != null ? sp.ty : Math.min(H - px * .9, n > 2 ? (r.Y - ((r.ln || 0) - .16) * S) * .25 + (G + .16 * S) * .75 + px * .95 + row * Math.max(px * 1.66, S * .36) : r.Y + px * 1.05), x0 = x - w / 2, y0 = y - h / 2;
      r.fg = mix(r.fg || 0, full ? 1 : 0, .14); g.save(); if (off) g.globalAlpha = .62;
      if (r.fg > .02) { const e = clamp((v - 1) * 4, 0, 1), q2 = px * (.3 + .32 * e + .08 * Math.sin(t * 7 + r.ph * .01)); g.fillStyle = over ? `rgba(84,214,255,${.34 * r.fg})` : `rgba(255,226,110,${.36 * r.fg})`; rr(g, x0 - q2, y0 - q2, w + q2 * 2, h + q2 * 2, h / 2 + q2); g.fill(); }
      g.fillStyle = r.al ? `rgb(${Math.round(196 + 40 * Math.sin(t * 9))},34,40)` : 'rgba(8,9,20,.88)'; rr(g, x0, y0, w, h, h / 2); g.fill();
      if (v != null) { g.save(); rr(g, x0, y0, w, h, h / 2); g.clip(); g.fillStyle = over ? SKYB : full ? YEL : 'rgb(128,138,188)'; g.fillRect(x0, y0, w * clamp(v, .03, 1), h); if (full) { g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(x0, y0, w, h * .26); } g.restore(); }
      if (two2 || v != null) { g.lineWidth = Math.max(1.5, px * (two2 ? .17 : .1)); g.strokeStyle = two2 ? rgb(TEAM[sd].c) : full ? 'rgb(255,255,255)' : 'rgba(255,255,255,.6)'; rr(g, x0, y0, w, h, h / 2); g.stroke(); }
      A.emblem(g, ROLES[r.role].id, x0 + px * .8, y, px * .38, full ? 'rgb(14,14,28)' : rgb(c)); if (full) txt(r.key, x + px * .46, y + px * .05, px, 'rgb(12,12,26)', 'center', `800 ${px}px ${NUM}`); else { g.font = `800 ${px}px ${NUM}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (v != null) { g.lineJoin = 'round'; g.lineWidth = px * .2; g.strokeStyle = 'rgba(8,8,20,.9)'; g.strokeText(r.key, x + px * .46, y + px * .05); } txt(r.key, x + px * .46, y + px * .05, px, here(r) ? 'rgb(255,255,255)' : 'rgb(150,154,172)', 'center', `800 ${px}px ${NUM}`); }
      g.restore(); if (r.kh && (!B || B.st === 'play') && (B || LG && LG.st === 'play')) chev(x0 + w, y0 + px * .1, px * .62, -1, SKYB);   // 너무 빨라요: 하늘색 아래 화살표
      if (!here(r)) txt('쉬는 중', x, y + px * 1.3, px * .8, 'rgb(190,194,212)', 'center', `700 ${px * .8}px ${NOTO}`);
    }

    /** 위 판: 미션 이름, 할 일 한 줄, 큰 게이지. 멀리서도 보이게 화면 크기에 맞춰 커져요 */
    function panel() {
      const m = M.m, o = M.o, wide = W > H, ph = (wide ? H * .2 : H * .17) * (B ? .62 : 1), pw = Math.min(W - 16, wide ? W * (B ? .56 : .74) : W), x = B && wide ? 12 : (W - pw) / 2, y = B ? hpBox().y1 + H * .012 : LG ? LG.cy : 8, pd = ph * .13, HI = YEL;
      g.fillStyle = 'rgba(8,9,22,.84)'; rr(g, x, y, pw, ph, ph * .16); g.fill(); const f1 = Math.min(ph * (B ? .34 : wide ? .2 : .25), pw * .062), f2 = Math.min(ph * .27, pw * .07);
      const tx = x + pd * 1.3, ty = y + pd + f1 * (wide ? .35 : .5); g.font = `400 ${f1}px ${HAN}`; const nw = g.measureText(m.name).width; txt(m.name, tx, ty, f1, 'rgb(176,182,206)', 'left'); void nw;
      // 남은 시간
      const cr = ph * (B ? .2 : .17), cx = x + pw - pd * 1.3 - cr, cy = y + pd + cr; if (o.pips) { const [i, n, res] = o.pips, pr = Math.min(ph * .085, pw * .024); for (let k = 0; k < n; k++) { const qx = x + pw - pd * 1.5 - pr - (n - 1 - k) * pr * 2.6; circ(g, qx, ty, pr); g.fillStyle = k < res.length ? (res[k] ? HI : 'rgb(96,100,124)') : k === i ? 'rgb(255,255,255)' : 'rgb(50,53,78)'; g.fill(); } }
      else if (o.left > 0) { g.lineWidth = cr * .24; g.strokeStyle = 'rgb(54,57,84)'; circ(g, cx, cy, cr); g.stroke(); g.strokeStyle = 'rgb(255,255,255)'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, cr, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - o.prog, .001, 1)); g.stroke(); }   // 남은 초는 가운데 큰 안내에만 적어요
      // 할 일 한 줄
      if (!B) txt(m.say, tx, y + ph * .5, f2, 'rgb(255,255,255)', 'left', null, pw - pd * 3 - cr * 3.3);
      // 팀 게이지: 꽉 차면(100%) 성공이에요. 쉬는 때는 게이지도 쉬어요
      const bh = ph * (B ? .36 : .24), by = y + ph - pd - bh, rest = o.g == null, same = m.k === 'band', numW = Math.min(ph * (B ? .78 : .9), pw * .23), bw = pw - pd * 2.6, gw = bw - numW, g1 = gw * (same ? .86 : 1), v = clamp(o.g || 0, 0, 2), full = !rest && M.gn >= 100, over = same && v > 1.03, bx = tx;
      if (rest) { const f = bh * .66, s1 = m.k === 'hold' && o.val < m.p - .1 ? '페달은 계속 돌려요' : '천천히, 숨 고르기'; g.fillStyle = 'rgb(34,37,60)'; rr(g, bx, by, bw, bh, bh / 2); g.fill(); txt(s1, bx + bw / 2, by + bh * .54, f, SKYB, 'center', `700 ${f}px ${NOTO}`, bw * .9); }
      else {
        M.gf = mix(M.gf || 0, full && !over ? 1 : 0, .12); if (M.gf > .02) { const q2 = bh * (.16 + .2 * clamp((v - 1) * 6, 0, 1) + .05 * Math.sin(t * 6)); g.fillStyle = `rgba(255,226,110,${.4 * M.gf})`; rr(g, bx - q2, by - q2, g1 + q2 * 2, bh + q2 * 2, bh / 2 + q2); g.fill(); }
        g.fillStyle = 'rgb(48,52,82)'; rr(g, bx, by, g1, bh, bh / 2); g.fill(); g.save(); rr(g, bx, by, g1, bh, bh / 2); g.clip(); g.fillStyle = over ? SKYB : full ? YEL : 'rgb(240,240,250)'; g.fillRect(bx, by, g1 * clamp(v, .01, 1), bh); if (full && !over) { const u = (t * .5) % 1.4; g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(bx + g1 * u, by); g.lineTo(bx + g1 * u + bh * .9, by); g.lineTo(bx + g1 * u + bh * .3, by + bh); g.lineTo(bx + g1 * u - bh * .6, by + bh); g.fill(); } g.restore();
        g.lineWidth = Math.max(1.5, bh * .08); g.strokeStyle = full && !over ? 'rgb(255,255,255)' : 'rgba(255,255,255,.55)'; rr(g, bx, by, g1, bh, bh / 2); g.stroke();
        if (over) { const e = Math.min(gw - g1, (gw - g1) * (.45 + (v - 1) * 3)); g.fillStyle = SKYB; rr(g, bx + g1 - bh * .3, by + bh * .14, e + bh * .3, bh * .72, bh * .3); g.fill(); chev(bx + g1 + e, by + bh / 2, bh * .56, -1, 'rgb(255,255,255)'); }   // 너무 빠르면 통 밖으로 넘쳐요
        const np = Math.min(bh * (B ? 1.2 : 1.9), numW * .42); txt(`${Math.min(M.gn || 0, 199)}%`, x + pw - pd * 1.2, by + bh * (B ? .52 : .3), np, over ? SKYB : full ? YEL : 'rgb(255,255,255)', 'right', `800 ${np}px ${NUM}`);
      }
      M.py = y + ph; cues();
    }
    /** 안내 낱말 하나: 색 판 + 큰 글자 + 남은 초. 분홍 빠르게, 하늘 천천히, 하양 그대로. 돌려주는 것은 높이 */
    function plate(k, x, y, px, c, sec, l, w, lc) {
      if (lc) { const f = px * .6, lh = px * .86; k.font = `400 ${f}px ${HAN}`; const lw = Math.min(w || 1e9, k.measureText(l).width + px * .7); k.fillStyle = 'rgba(6,6,18,.55)'; rr(k, x - lw / 2 - px * .07, y - px * .07, lw + px * .14, lh + px * .3, px * .3); k.fill(); k.fillStyle = rgb(lc); rr(k, x - lw / 2, y, lw, lh + px * .2, px * .26); k.fill(); txt(l, x, y + lh * .5, f, 'rgb(12,12,26)', 'center', null, lw * .92, k); const h2 = plate(k, x, y + lh, px, c, sec, '', w); k.fillStyle = rgb(lc); k.beginPath(); k.moveTo(x - px * .4, y + lh + h2 + px * .1); k.lineTo(x + px * .4, y + lh + h2 + px * .1); k.lineTo(x, y + lh + h2 + px * .5); k.fill(); return lh + h2 + px * .5; }
      const s = CUE[c][0], col = B ? CUEB[c] : CUE[c][1], ink = B && c === 'same' ? 'rgb(255,255,255)' : 'rgb(8,8,20)', ms = typeof sec === 'string'; k.font = `400 ${px}px ${HAN}`; let ww = k.measureText(s).width, nn = sec ? px * (ms ? 1.95 : 1.25) : 0, tot = ww + nn + px * .9; if (w && tot > w) { px *= w / tot; ww *= w / tot; nn *= w / tot; tot = w; } const lh = l ? px * .62 : 0, h = px * 1.42 + lh;
      k.fillStyle = 'rgba(6,6,18,.55)'; rr(k, x - tot / 2 - px * .07, y - px * .07, tot + px * .14, h + px * .14, px * .4); k.fill(); k.fillStyle = rgb(col); rr(k, x - tot / 2, y, tot, h, px * .34); k.fill(); if (l) txt(l, x, y + lh * .66, px * .46, ink, 'center', `700 ${px * .46}px ${NOTO}`, tot * .92, k);
      const ty = y + lh + px * .74; txt(s, x - tot / 2 + px * .42, ty, px, ink, 'left', null, 0, k); if (sec) { k.fillStyle = 'rgb(8,8,20)'; if (ms) rr(k, x + tot / 2 - px * 1.86, ty - px * .55, px * 1.64, px * 1.04, px * .5); else circ(k, x + tot / 2 - px * .78, ty - px * .03, px * .54); k.fill(); if (ms) txt(sec, x + tot / 2 - px * 1.04, ty + px * .02, px * .74, rgb(col), 'center', `800 ${px * .74}px ${NUM}`, px * 1.5, k); else txt(String(sec), x + tot / 2 - px * .78, ty + px * .02, px * (sec > 99 ? .54 : sec > 9 ? .74 : .86), rgb(col), 'center', `800 ${px * (sec > 99 ? .54 : sec > 9 ? .74 : .86)}px ${NUM}`, 0, k); } return h;
    }
    /** 화면 가운데 큰 안내: 지금 페달을 어떻게. 바뀌기 3초 전부터 아래에 다음 할 일을 알려 줘요 */
    function cues() {
      const o = M.o, wide = W > H, two2 = o.cue && o.cue.length > 1, x = B && wide ? W * .3 : W / 2, y = M.py + H * (wide ? .025 : .018), px0 = Math.min(W * (wide ? .085 : .155), H * (wide ? .15 : .1)) * (B ? .78 : 1) * (two2 ? wide && B ? .64 : .74 : 1), sec = Math.ceil(o.sec || 0);
      if (!o.cue) { const px = px0 * .7; edge('페달을 돌려요', x, y + px, px, 'rgb(255,255,255)', 'center', W * .8); M.cy = y + px * 2; return; }
      const w0 = wordOf(o.cue[0].c, two2); if (w0 !== M.w0) { M.w0 = w0; M.wAt = t; } const z = 1 + .22 * (1 - smooth((t - Math.max(o.at, M.wAt || 0)) * 4)), px = px0 * z; let h = 0, ny = y;
      if (two2) {   // 팀마다 자기 머리 바로 위에: 골드는 왼쪽, 보라는 오른쪽. 구하기는 뽑힌 친구 위와 우리 위
        const sv = M.m.k === 'save', hv = halves(), top = G + S * .1 - S * (sv ? 2.2 : 2.3); h = 0; o.cue.forEach((c, i) => { const on = c.c !== 'slow', P = (on ? px : px0 * .74) * (sv && !wide ? .74 : 1), X = sv ? i ? cageX() : M.px || W * .2 : hv.x[i], ww = sv ? W * (i || wide ? .3 : .6) : hv.w * .97, hh = P * 2.8, Y = sv && i ? y : Math.max(y + (sv ? 0 : px0 * .5), top - hh); g.globalAlpha = on ? 1 : .86; const h1 = plate(g, X, Y, P, wordOf(c.c, 1), c.c === 'slow' && sv ? 0 : sec, c.l, ww, sv ? i ? GRAY : TEAM[0].c : TEAM[i].c); g.globalAlpha = 1; if (!sv || i) h = Math.max(h, sv ? h1 : 0); });
      } else h = plate(g, x, y, px, w0, sec, '', W * .92);
      M.cy = y + h; if (o.nx && o.sec <= 3.05) { const c = CUE[o.nx], q2 = px0 * .5; edge(c ? `곧 ${c[0]}` : '곧 팀이 바뀌어요', two2 && B && wide ? W * .295 : x, ny + h + q2 * (two2 ? .5 : .85), q2, c ? rgb(B ? o.nx === 'slow' ? CUEB.slow : [255, 255, 255] : c[1]) : 'rgb(255,255,255)', 'center', W * .8); M.cy += q2 * 1.5; }
    }
    const cageX = () => W * (W > H ? W / H > 1.75 ? .455 : .478 : .38);
    function popDraw() { for (const p of pops) { const u = p.t / 1.3, px = Math.min(W * .07, H * .1) * p.z * (1 + .25 * (1 - smooth(u * 5))); const y = p.y - u * H * .07; g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; edge(p.s, clamp(p.x, W * .2, W * .8), p.z >= 1.4 && M && M.cy ? Math.max(y, M.cy + px * .7) : y, px, p.c, 'center', W * .8); } g.globalAlpha = 1; pops = pops.filter(p => p.t < 1.3); }

    function drawStage() {
      const m = M.m, play = LG.st === 'play', v = V(m.sky), gust = play && m.as === 'gust' ? (M.gustA = mix(M.gustA || 0, M.hot ? 1 : .08, .06)) : 0; A.scenery(g, v); A.track(g, v); if (gust > .03 && th && th.gust) th.gust(g, v, gust);
      // 코스 이름 표지판
      for (let i = Math.floor(cam / 60); i < (cam + W / S) / 60 + 1; i++) { const x = (i * 60 + 12 - cam) * S; if (x < -S * 3 || x > W + S * 3) continue; const y = G - S * .15; g.fillStyle = 'rgb(120,84,56)'; g.fillRect(x - S * .05, y - S * 1.5, S * .1, S * 1.5); g.fillStyle = 'rgb(246,240,222)'; rr(g, x - S * .85, y - S * 2.0, S * 1.7, S * .62, S * .1); g.fill(); txt(m.c, x, y - S * 1.68, S * .36, 'rgb(50,36,28)', 'center', null, S * 1.5); }
      if (LG.gx != null) arch((LG.gx - cam) * S, LG.st === 'fin' ? 0 : LG.i + 1);
      const n = R.length, duo = m.k === 'swap' && n > 1 && play, sp = duo ? teamSpots(R) : R.map((r, i) => spot(i, n)); if (duo) pools(); let order = R.map((r, i) => i).sort((a, b) => sp[a].lane - sp[b].lane);
      if (play && m.k === 'ghost') { const d = clamp((M.gs - M.ms) * 1.9, -3.2, 5), gx = (n === 1 ? W * .34 : S * 4.5) + d * S, gr = M.gr || (M.gr = { look: D.base(0), role: 2, ph: 0, wh: 0, rec: { 5: 100 }, h: 1, e: .8 }); gr.ph += .03 * 13 * .55; gr.wh += .5; const s = cam + gx / S, y = A.ground(s, m.amp); g.save(); g.globalAlpha = .82; g.translate(gx, G + S * .06 - y * S); g.rotate(Math.atan2(A.ground(s - .46, m.amp) - A.ground(s + .5, m.amp), .96)); g.scale(S * .98, S * .98); A.hero(g, { look: gr.look, role: 2, ph: gr.ph, wh: gr.wh, t, k: .8, h: 1.02, shadow: 1, glow: .5 }); g.restore(); edge(m.me ? '어제의 나' : '그림자', gx, G + S * .06 - y * S - S * 1.95, tagPx() * 1.1, 'rgb(214,170,255)'); }
      for (const i of order) { R[i].dim = mix(R[i].dim || 0, duo && !sp[i].on ? 1 : 0, .12); heroAt(R[i], sp[i].x, sp[i].lane, n === 1 ? 1 : sp[i].k, duo && sp[i].on ? .8 : m.sky === 'night' ? .7 : 0); }
      for (const i of order) tag(R[i], n, sp[i]); A.weather(g, v, th && th.gust ? 0 : gust);
      course(); if (play) panel(); else if (LG.st === 'fin') finDraw(); else restDraw(); popDraw();
    }
    // ---------- 스테이지의 목표 셋: 코스 띠, 사이의 숨 고르기, 결승선 ----------
    const GOLD = 'rgb(255,206,84)';
    /** 별 하나. on 1 금빛, 0 빈 별, -1 아직 안 달린 곳 */
    function star(x, y, r, on) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q2 = i % 2 ? r * .47 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q2, y + Math.sin(a) * q2); } g.closePath(); g.lineJoin = 'round'; g.fillStyle = on > 0 ? GOLD : on < 0 ? 'rgb(58,62,92)' : 'rgb(24,26,44)'; g.fill(); g.lineWidth = r * .16; g.strokeStyle = on > 0 ? 'rgb(255,240,190)' : 'rgb(140,146,176)'; g.stroke(); }
    const checker = (x, y, w, h, n) => { const k = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? 'rgb(16,16,24)' : 'rgb(250,250,255)'; g.fillRect(x + i * k, y + j * h / 2, k + .6, h / 2 + .6); } };
    /** 맨 위 코스 띠: 출발에서 결승선까지. 목표를 채운 만큼 우리 팀이 앞으로 나아가요 */
    function course() {
      const wide = W > H, h = H * (wide ? .07 : .046), pw = Math.min(W - 16, wide ? W * .74 : W), x0 = (W - pw) / 2, y = 6, r = h * .33, a = x0 + h * .9, b = x0 + pw - h * 1.5, ly = y + h * .66, X = u => mix(a, b, u), n = LG.res.length, want1 = (n + (LG.st === 'play' ? clamp(M.o.prog || 0, 0, 1) * .94 : 0)) / 3 + (LG.st === 'fin' && LG.px != null ? .075 : 0); LG.at = mix(LG.at || 0, want1, .07); LG.cy = y + h + 5;
      g.fillStyle = 'rgba(8,9,22,.84)'; rr(g, x0, y, pw, h, h * .4); g.fill(); g.lineCap = 'round'; for (const [u, c, w] of [[1, 'rgb(64,68,100)', .16], [LG.at, PINK, .16]]) { g.strokeStyle = c; g.lineWidth = h * w; g.beginPath(); g.moveTo(a, ly); g.lineTo(Math.max(a + .1, X(Math.min(1, u))), ly); g.stroke(); }
      g.fillStyle = 'rgb(230,232,244)'; g.fillRect(b + r * 1.25, y + h * .12, h * .06, h * .76); checker(b + r * 1.25 + h * .06, y + h * .12, h * .62, h * .4, 4);
      for (let i = 0; i < 3; i++) { const z = i === n - 1 && LG.st !== 'play' ? 1 + .8 * Math.max(0, 1 - LG.T * 1.6) : 1; star(X((i + 1) / 3), ly, r * z, i < n ? (LG.res[i] ? 1 : 0) : -1); }
      const k = Math.min(3, R.length); for (let i = k - 1; i >= 0; i--) { const q2 = R[(LG.ix + i) % R.length], z = h * .38; g.save(); g.translate(X(LG.at) - i * h * .44, ly + h * .08); g.scale(z, z); A.hero(g, { look: q2.look, bike: q2.bike, role: q2.role, h: 1, ph: q2.ph, wh: q2.wh, t, k: .6, glow: 0 }); g.restore(); }
    }
    /** 길 위에 선 문: n 0이면 결승선, 아니면 n번째 목표 지점 */
    function arch(x, n) {
      if (x < -S * 5 || x > W + S * 5) return; const fin = !n, w = S * (fin ? 2.3 : 1.7), h = S * (fin ? 3.5 : 2.9), bh = S * (fin ? .95 : .7); for (const sd of [-1, 1]) { g.fillStyle = 'rgb(28,30,48)'; g.fillRect(x + sd * w - S * .13, G - h, S * .26, h + S * .1); g.fillStyle = fin ? 'rgb(250,250,255)' : GOLD; g.fillRect(x + sd * w - S * .08, G - h, S * .1, h + S * .1); }
      if (fin) { checker(x - w - S * .13, G - h - bh * .5, w * 2 + S * .26, bh * .5, 16); g.fillStyle = PINK; g.fillRect(x - w - S * .13, G - h, w * 2 + S * .26, bh * .8); txt('결승선', x, G - h + bh * .42, bh * .6, 'rgb(8,8,20)'); } else { g.fillStyle = 'rgb(28,30,48)'; rr(g, x - w - S * .13, G - h - bh * .5, w * 2 + S * .26, bh, bh * .2); g.fill(); star(x - w * .5, G - h, bh * .36, LG.res[n - 1] ? 1 : 0); txt(`목표 ${n}`, x + w * .22, G - h + bh * .04, bh * .56, 'rgb(255,255,255)'); }
    }
    const pass = () => R.length && LG.gx != null && LG.gx < cam + Math.max(...R.map(r => r.X || 0)) / S;
    function restDraw() {
      const wide = W > H, ok = LG.res[LG.i], nx = LG.L[LG.i + 1], p = Math.min(W * (wide ? .07 : .125), H * .11), y = LG.cy + H * (wide ? .07 : .06), z = 1 + .3 * (1 - smooth(LG.T * 4)); edge(ok ? `목표 ${LG.i + 1} 달성!` : '아깝다! 계속 달려요', W / 2, y, p * (ok ? z : .8), ok ? GOLD : 'rgb(255,255,255)', 'center', W * .92);
      const h = plate(g, W / 2, y + p * .75, p * 1.05, 'slow', 0, '', W * .9); if (nx && LG.T > 1.2) edge(`다음은 ${nx.name}`, W / 2, y + p * .75 + h + p * .55, p * .5, 'rgb(226,230,246)', 'center', W * .9);
    }
    function finDraw() {
      const wide = W > H, ok = LG.res[2], p = Math.min(W * (wide ? .075 : .125), H * .12), y = LG.cy + H * (wide ? .075 : .065), T = LG.px == null ? -1 : LG.T - LG.px; if (T < 0) { edge(ok ? '목표 3 달성!' : '끝까지 달려요!', W / 2, y, p * (ok ? 1 : .8), ok ? GOLD : 'rgb(255,255,255)', 'center', W * .92); edge('결승선이 보여요', W / 2, y + p * .95, p * .5, 'rgb(226,230,246)', 'center', W * .9); return; }
      for (let i = 0; i < 46; i++) { const u = (T * (.35 + .3 * A.rnd(i)) + A.rnd(i + 60)) % 1.2, x = W * A.rnd(i + 120) + Math.sin(T * 3 + i) * 14, q2 = Math.max(5, H * .012); g.save(); g.translate(x, u * H * .9 - 10); g.rotate(T * 4 + i); g.fillStyle = [PINK, SKYB, GOLD, 'rgb(255,255,255)'][i % 4]; g.fillRect(-q2, -q2 * .5, q2 * 2, q2); g.restore(); }
      edge('결승선 통과!', W / 2, y, p * (1 + .3 * (1 - smooth(T * 4))), PINK, 'center', W * .92); const r = p * .62; LG.res.forEach((v, i) => { const u = clamp((T - .35 - i * .35) * 4, 0, 1); star(W / 2 + (i - 1) * r * 2.5, y + p * 1.45, r * (v && u > 0 ? 1 + .6 * Math.sin(u * 3.14) : .9), v && u > 0 ? 1 : 0); });
    }
    /** 스테이지를 열 때: 오늘 기르는 힘 한 줄과 목표 셋 */
    function opening() {
      const wide = W > H, T = LG.T; g.globalAlpha = smooth(T * 3.5); const bg = g.createRadialGradient(W / 2, H * .36, 0, W / 2, H * .36, Math.max(W, H) * .75); bg.addColorStop(0, 'rgb(52,40,110)'); bg.addColorStop(1, 'rgb(10,9,28)'); g.fillStyle = bg; g.fillRect(0, 0, W, H); const m = LG.L[1], p = Math.min(W * (wide ? .07 : .11), H * (wide ? .13 : .075));
      edge(`${m.n}. ${m.name}`, W / 2, H * (wide ? .095 : .1), p * .66, 'rgb(206,210,240)', 'center', W * .92); edge('오늘 기르는 힘', W / 2, H * (wide ? .235 : .215), p * .5, SKYB, 'center', W * .9); edge(LG.aim.t, W / 2, H * (wide ? .36 : .295), p, PINK, 'center', W * .92); edge(LG.aim.s, W / 2, H * (wide ? .475 : .365), p * .46, 'rgb(255,255,255)', 'center', W * .92);
      const r = wide ? H * .052 : Math.min(W * .055, H * .028), A1 = i => clamp((T - .6 - i * .35) * 3, 0, 1); if (wide) { const X = i => W * (.2 + .3 * i), y = H * .655; g.strokeStyle = 'rgba(190,200,240,.45)'; g.lineWidth = r * .22; g.setLineDash([r * .5, r * .5]); g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(2), y); g.stroke(); g.setLineDash([]); LG.L.forEach((x, i) => { g.globalAlpha = A1(i); star(X(i), y, r, -1); txt(String(i + 1), X(i), y + r * .1, r * .95, 'rgb(255,255,255)', 'center', `800 ${r * .95}px ${NUM}`); edge(x.name, X(i), y + r * 2, p * .4, 'rgb(255,255,255)', 'center', W * .28); }); }
      else LG.L.forEach((x, i) => { const y = H * (.49 + i * .075); g.globalAlpha = A1(i); star(W * .2, y, r, -1); txt(String(i + 1), W * .2, y + r * .1, r * .95, 'rgb(255,255,255)', 'center', `800 ${r * .95}px ${NUM}`); edge(x.name, W * .3, y, p * .58, 'rgb(255,255,255)', 'left', W * .64); });
      g.globalAlpha = smooth(T * 3.5); edge(LG.boss ? '보스전에 나오는 길이로 미리 연습해요' : '셋 중 둘이면 통과, 셋 다 채우면 별 세 개', W / 2, H * (wide ? .9 : .78), p * .42, LG.boss ? GOLD : 'rgb(190,214,255)', 'center', W * .92); g.globalAlpha = 1;
    }

    // ---------- 보스전 ----------
    function bossStart() {
      LG = null; levels(); const c = bossOf(place); B = { c, lim: lv.lim * 60, q: c.list.slice(), hp: 1, gauge: 0, st: 'intro', T: 0, seen: {}, hit: 0, throwing: 0, shield: 1, rocks: [], cages: [], time: 0, clock: 0, n0: kids(), max: hpMax(), tries: 0, more: 0, log: [], fi: FI.make(), live: 0, dA: 0, dT: 0 }; for (const r of R) r.st = { hard: 0, band: 0, save: 0, on: 0, all: 0, jump: 0 }; M = null; if (ivOn(place)) ivStart(); newSes(); openPlay(); snd.hit();
    }
    // ---------- 인터벌 보스전: 아시아부터 파리까지. 빠르게와 쉬기를 번갈아 하는 진짜 훈련이에요. 셈은 live/kingdom-drill.js ----------
    const timed = p => !!DR.TIMED[p.id], ivOn = p => p.r !== 'kr' || timed(p), IV0 = () => Object.assign({}, DR.SET.all, { chase: CH.SET.chase }), lvMap = () => (opt.levels && opt.levels()) || {}, ivAll = () => Object.assign(IV0(), lvMap()['@all']), ivArea = id => Object.assign(DR.area0(id), lvMap()['@' + id]);
    const mustT = s => `${lenT(s)} 안에 잡아야 돼요!`, lenT = s => s % 60 ? (s > 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`) : `${s / 60}분`, ivLast = () => B.i === B.plan.length - 1;
    /** 구간마다 나오는 장면. 아이가 할 일은 언제나 '빠르게' 하나이고 나머지는 캐릭터가 해요. 곳마다 th.sets로 이름을 바꿔요 */
    const SETS = { chase: ['추격전', '빠르게 돌리면 안 잡혀요'], tug: ['사슬 줄다리기', '빠르면 사슬이 끌려와요'], shield: ['방패 부수기', '빠르면 방패가 깨져요'], rocks: ['쏟아지는 공격', '빠르면 캐릭터가 피해요'], push: ['보스 밀어내기', '빠르면 보스가 밀려나요'], last: ['마지막 필살기', '모은 힘을 한꺼번에 쏴요'] };
    const setOf = k => k === 'chase' ? [CH.LIST[place.id][0], SETS.chase[1]] : (th && th.sets && th.sets[k]) || (k === 'rocks' && th && th.rock ? [th.rock.name, SETS.rocks[1]] : SETS[k]);
    function ivStart() {
      const c = ivAll(), a = ivArea(place.r); let sd = opt.seed; const rnd = sd == null ? Math.random : () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, tm = timed(place), plan = tm ? [Math.round(lv.lim * 60)] : DR.plan(a, rnd), use = ['tug', 'shield', 'rocks', 'push'].map(k => [rnd(), k]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
      const sum = plan.reduce((x, y) => x + y, 0); if (tm) c.fill = Math.min(c.fill, DR.TIME.fill); Object.assign(B, { iv: 1, tm, use, set: c, area: a, plan, sum, skin: tm ? [use[0]] : plan.map((l, i) => i === plan.length - 1 ? 'last' : c.chase > CH.SET.off && CH.on(place, i, plan.length) ? 'chase' : use[i % use.length]), side: 1, i: 0, D: 0, raw: 1, clock: 0, lim: sum, res: [], pos: 0, V: 0, c: { full: tm ? 4 : plan.length, list: [], more: [] } }); B.max = ivMax(); for (const r of R) { r.iv = { S: 0, T: 0, C: 0 }; r.sets = []; r.q5 = 0; r.esc = 0; r.mm = []; CH.fresh(r); }
    }
    const ivMax = () => place.atk * (place.hp || 1) * lv.hp / 100 * FIGHT.men * Math.max(.3, 1 + lv.per / 100 * (B.n0 - FIGHT.men)) * B.sum * (B.tm ? place.r === 'kr' ? DR.TIME.hpKr : DR.TIME.hp : 1);
    /** 이 아이의 이번 목표(rpm). 기록이 없으면 null이고, 그 아이는 이번 구간이 재는 판이에요 */
    const ivGoal = (r, i) => r.base ? B.tm ? DR.longGoal(r.base, r.now, B.plan[0]) : DR.target(r.base, r.now, B.plan[i], at(place), B.set, prog.won) * DR.FADE[Math.min(i, 4)] : null;
    /** 실력 관문이 있는 보스: 아시아부터 대륙 대왕과 마지막 파리 */
    const gated = p => !!p.king && ivOn(p);
    function ivGate(L) { const N = B.plan[B.i], fd = DR.FADE[Math.min(B.i, 4)], K = L.filter(r => r.base && r.iv.T > 1).map(r => { const g2 = DR.gateGoal(r.base, N, at(place), B.set) * fd; return { q: r.iv.S / r.iv.T / g2, lim: r.base.age ? 9 : Math.max(r.base[N], (r.now || r.base)[N] || 0) * fd * (1 + DR.GATE.luck / 100) / g2, atk: r.atk }; }); return DR.gate(K, place.atk, place.low, prog.tries || 0, place.id === 'pr'); }
    /** 이번 판의 팀 실력(%): 구간 길이만큼 쳐서 평균. 누가 모자란지는 어디에도 안 적어요 */
    const ivSkill = b => { const L = b.res.filter(x => x.k > 0), s = L.reduce((a, x) => a + x.L, 0); return s ? Math.floor(L.reduce((a, x) => a + x.k * x.L, 0) / s * 100 + .2) : 0; };
    const ivQ = r => { const g2 = ivGoal(r, B.i); return !g2 ? 1 : r.iv.T > 1 ? r.iv.S / r.iv.T / g2 : null; };
    function ivPower() { const L = R.filter(r => !r.adult && !(r.none && r.iv.T < 3)), Q0 = L.map(ivQ), ok = Q0.filter(x => x != null), m = ok.length ? ok.reduce((a, x) => a + x, 0) / ok.length : 0; return { L, s: DR.score(L.map((r, i) => ({ q: Q0[i] == null ? m : Q0[i], atk: (gated(place) ? DR.gearAt(r.atk, place.atk, place.low, place.id === 'pr').atk : r.atk) * (r.iv.C ? 1 - (1 - CH.WEAK) * r.iv.C / Math.max(1, r.iv.T) : 1) })), place.atk, B.set, FIGHT.low) }; }
    function ivNext() { B.st = 'play'; B.T = 0; B.chunk = 0; B.did = 0; B.pos = 0; B.w = ''; B.wT = 0; B.pre = 0; B.shield = B.skin[B.i] === 'shield' ? 1 : 0; B.hop = 4; for (const r of R) { r.iv = { S: 0, T: 0, C: 0 }; r.q5 = r.qn = 0; CH.fresh(r); } B.ate = 0; B.sk0 = 0; FI.fresh(B.fi); snd.go(); }
    /** 지금까지 때린 만큼 보스 체력을 정해요. 빠르게 도는 내내 조금씩 깎아요. 남은 구간이 있으면 그만큼은 남겨 두고, 필살기 몫은 마지막 5%뿐이에요. 그래서 인터벌을 다 해야 쓰러져요.
        시간 안에 잡는 보스(B.tm)는 남은 힘을 보여 줘요. 아무리 세도 정해진 시간의 85%는 타야 해서, 아주 빠른 팀은 게이지가 멈춰 서지 않게 끝에서 천천히 줄여요 */
    function ivHit(end) {
      const L = B.plan[B.i], P = ivPower(), T = Math.min(L, B.T), G2 = gated(place) && ivGate(P.L), d = P.s.reduce((a, k) => a + k.atk * k.f, 0) * T * (G2 ? G2.k : know()), add = Math.max(0, d - B.did); B.did = Math.max(B.did, d); B.D += add; B.raw = Math.max(0, 1 - B.D / B.max); const rem = (B.sum - B.clock) / B.sum; B.hp = B.tm ? (B.T < ivSoon() ? Math.max(.02 + .588 * (1 - B.T / ivSoon()), B.raw) : B.raw) : Math.max(1 - .95 * (1 - B.raw), .05 + .85 * rem); B.dA += add; if (B.tm) B.gauge = Math.min(4, Math.floor((1 - B.raw) * 4.01));
      if (end) { const q0 = P.s.reduce((a, k) => a + k.q + k.g + k.s, 0) / (P.s.length || 1), sh = P.s.some(k => k.s > .01); B.res.push(G2 ? { L, v: G2.v, k: G2.skill, sh: sh && G2.v >= .985 } : { L: B.tm ? Math.round(T) : L, v: q0, sh }); P.L.forEach((r, i) => { const rpm = r.iv.T > 5 ? r.iv.S / r.iv.T : 0, g2 = ivGoal(r, B.i), b2 = B.tm && rpm ? best2(r, rpm) : 0; r.sets.push({ L: B.tm ? Math.round(T) : L, rpm: Math.round(rpm), q: P.s[i].q, g: g2, s: B.tm ? [120, Math.round(b2)] : 0 }); if (!r.base && rpm > 20) { r.base = DR.fillBase({ base: B.tm ? { 120: b2 } : { [L]: rpm } }); r.fresh = 1; } }); }
    }
    const ivSoon = () => Math.max(Math.min(B.plan[0] * .9, 120), B.plan[0] * DR.TIME.soon);
    /** 시간 안에 잡는 보스에서 기록장에 남길 값: 그동안 가장 잘 나온 2분 평균 */
    const best2 = (r, all2) => { const m = r.mm || []; if (m.length <= 120) return all2; let a = 0, b = 0; m.forEach((v, i) => { a += v - (i >= 120 ? m[i - 120] : 0); if (i >= 119) b = Math.max(b, a / 120); }); return b; };
    /* ---------- 계속 공격하기: 몇 발을 어떻게 쏘는지는 live/kingdom-fire.js ---------- */
    const fireLv = () => fine > .7 ? 0 : fine > .55 ? 1 : 2, GUN = r => { const d = B.iv && B.side < 0 ? -1 : 1, bl = inB(r); return { key: r.key, q: 0, x: bl ? r.bx : r.X == null ? null : r.X + S * .5 * d, y: bl ? r.by : r.Y - S * .9, z: gear(r), c: ROLES[r.role].c, id: ROLES[r.role].id }; };
    /** 이 아이가 지금 쏘는 힘 (1 = 자기 목표). 쉬는 시간이거나 지금 할 일이 '천천히'면 -1 */
    function shotQ(r) {
      if (B.st !== 'play' || r.adult || r.none || r.gone > 0) return -1; if (B.iv) return r.cad > 15 && B.T > .6 ? r.q5 : 0; if (!M || M.done || B.id === 'warm' || !inA(r) || !here(r)) return -1;
      const m = M.m, c = M.o.cue; if (m.k === 'hold' || m.k === 'sneak' || !c) return -1; if (m.k === 'band') return Math.abs(r.cm - bandRpm(r, m)) <= tolOf(r, m) ? .8 : 0;
      if (m.k === 'swap' ? M.side !== side(r) : m.k === 'lights' ? !M.green : m.k === 'pulse' ? !M.hot : c[0].c === 'slow') return -1; return Math.min(1.2, Math.min(CAP, (m.D > 5 ? r.cs : r.cad) / r.rec[m.D]) / (m.k === 'steps' ? m.list[M.i] || .9 : m.p));
    }
    /** 국내 미션에서 빠르게(또는 그대로) 도는 시간(초) */
    const fastT = m => m.k === 'pulse' ? (m.as === 'rock' ? m.cnt : m.ok) * m.dur : m.k === 'band' ? m.need : m.k === 'lights' || m.k === 'swap' ? m.cnt * m.sec : m.k === 'steps' ? m.list.length * m.sec : m.k === 'blast' ? m.lim * .7 : m.win || 15;
    function fireTick(dt) {
      const K = [], lv2 = fireLv(); let n = 0, u = 0; for (const r of R) { const q2 = shotQ(r); if (q2 < 0) continue; n++; u += q2; const k = GUN(r); k.q = q2; K.push(k); } u = n ? u / n : -1; const hot0 = B.fi.hot, shot = FI.step(B.fi, K, dt, u >= .985, lv2);
      if (B.fi.hot > .6 && hot0 <= .6 && !B.hotN) { B.hotN = 1; pop('폭풍 공격!', W * .5, H * .58, YEL, .9); } if (B.fi.hot < .2) B.hotN = 0;
      if (B.fi.got) B.hit = Math.max(B.hit, .16 + .2 * B.fi.hot); B.sT = (B.sT || 0) - dt; if (shot && B.sT <= 0) { B.sT = mix(.34, .15, B.fi.hot); snd.pew(); }
      if (!B.iv && n && B.st === 'play') {   // 국내: 미션을 해내면 받을 공격의 70%는 도는 동안, 나머지는 해낸 순간에 들어가요. 합은 그대로예요
        const bl = B.id === 'blast', cap = bl ? .1 : .7, x = Math.min(cap - B.live, cap * dt / fastT(M.m) * clamp(1 - 2.5 * (1 - Math.min(1, u)), .2, 1)); if (x > 0) { B.live += x; const d = strike((bl ? FIGHT.BLAST : FIGHT.HIT) * x); B.hp = Math.max(.03, B.hp - d / B.max); B.dA += d; }
      }
      B.dT += dt; if (B.dT > 1.1 && B.dA >= 1) { B.dmg = { v: Math.round(B.dA), T: .4 }; B.dA = B.dT = 0; if (B.fi.hot > .5) snd.thud(); }
      if (chaseOn() && B.T > DR.LEAD) { const out2 = R.filter(r => !inB(r) && shotQ(r) >= 0), v = out2.length ? out2.reduce((a, r) => a + shotQ(r), 0) / out2.length : 0; if (v > .5) for (const r of R) if (CH.help(r, dt * clamp(v, 0, 1.2))) outB(r); }
    }
    /* 뒤에서 쫓아오는 보스. 규칙은 live/kingdom-chase.js. 잡힌 아이는 배 속에 갇혔다가 나와요 */
    const chaseOn = () => B && B.iv && B.st === 'play' && B.skin[B.i] === 'chase', inB = r => !!(r.ch && r.ch.in), avgOf = r => r.base ? Math.max(r.base[B.plan[B.i]], (r.now && r.now[B.plan[B.i]]) || 0) * DR.FADE[Math.min(B.i, 4)] : 0;
    function outB(r, self) { if (r.X) pop(`${r.key} 탈출!`, r.X, r.Y - S * 2.3, YEL, .7); if (self) r.esc = (r.esc || 0) + 1; snd.ok(); }
    /** 보스가 설 자리: 1 오른쪽 앞, -1 왼쪽 뒤. 쉬는 시간이 3초 남으면 뒤로 돌아가서 쫓아올 준비를 해요 */
    function sideTick(dt) { const k = i => B.skin[i] === 'chase', back = B.st === 'play' ? k(B.i) : B.st === 'rest' || B.st === 'warm' ? k(B.i) && B.left < 3.4 || B.st === 'rest' && k(B.i - 1) && (k(B.i) || B.T < 2.5) : false, d = (back ? -1 : 1) - B.side; B.side += clamp(d, -dt * 1.35, dt * 1.35); }
    function chaseTick(r, dt) {
      const a = avgOf(r); if (r.adult || r.none || !a) { if (inB(r)) CH.out(r); r.ch.d = 1; return; } if (B.T <= DR.LEAD) return; if (inB(r)) r.iv.C += dt;
      if (!inB(r) && r.ch.d < .05 && R.filter(inB).length >= Math.max(1, kids() >> 1)) r.ch.d = .05;   // 배 속은 팀의 절반까지만. 밖에서 때려 줄 친구가 늘 남아요
      const e = CH.step(r, r.cad, a, B.set.chase, dt, r.gone > 0); if (e === 'eat') { B.ate++; B.gulp = 1; pop(`${r.key} 꿀꺽!`, r.X || W * .3, (r.Y || G) - S * 2.2, 'rgb(255,150,100)', .7); snd.no(); } else if (e === 'out') outB(r, 1);
    }
    function ivTick(dt) {
      sideTick(dt); B.gulp = Math.max(0, (B.gulp || 0) - dt * 1.8);
      if (B.st === 'intro') { if (B.T > 3.2) { B.st = 'brief'; B.T = 0; B.len = 8; DM.ph = [0, 0]; snd.brief(); } return; }
      if (B.st === 'brief') { if (B.T > B.len + (B.skin.includes('chase') ? 8 : 0)) { B.st = 'warm'; B.T = 0; snd.slow(); } return; }
      if (B.st === 'warm' || B.st === 'rest') { const all2 = B.st === 'warm' ? DR.WARM : DR.restOf(B.plan[B.i - 1], B.area), left = all2 - B.T, c0 = Math.ceil(left); B.left = left; B.whole = all2; if (c0 <= 3 && c0 > 0 && c0 !== B.c0) snd.tick(); B.c0 = c0; if (left <= 0) ivNext(); return; }
      if (B.st === 'play') {
        const L = B.plan[B.i], K = B.skin[B.i]; B.clock += dt; B.left = L - B.T; if (kids() > B.n0) { B.n0 = kids(); B.max = ivMax(); } let busy = 0;
        for (const r of R) { if (r.cad > 15) busy = 1; if (r.none) continue; const g2 = ivGoal(r, B.i); { const x = g2 ? r.cad / g2 : 1; r.q5 = mix(r.q5, x, 1 - Math.exp(-dt * (x > r.q5 ? 2 : .7))); r.qn = g2 && r.iv.T > 4 ? (r.q5 + Math.min(1.15, r.iv.S / r.iv.T / g2)) / 2 : r.q5; } if (B.T > DR.LEAD) { r.iv.S += r.cad * dt; r.iv.T += dt; r.st.all += dt; if (r.cad > 15) r.st.on += dt; if (g2 && r.cad > g2 * .95) r.st.hard += dt; } if (K === 'chase') chaseTick(r, dt); if (B.tm) { r.mA = (r.mA || 0) + r.cad * dt; r.mT = (r.mT || 0) + dt; if (r.mT >= 1) { r.mm.push(r.mA / r.mT); r.mA = r.mT = 0; } } }
        B.idle = busy ? 0 : (B.idle || 0) + dt; if (B.idle > 12) { finish(false); return; }
        ivWord(dt); const P0 = ivPower(), P = P0.s, v = gated(place) ? ivGate(P0.L).v : P.length ? P.reduce((a, k) => a + k.q + k.g + k.s, 0) / P.length : 0; B.V = mix(B.V || v, v, 1 - Math.exp(-dt * 2)); const u = clamp(B.tm ? (B.T - B.sk0) / 30 : B.T / L, 0, 1); B.pos = mix(B.pos, clamp((B.V - .86) * 5, -.6, 1) * u, 1 - Math.exp(-dt)); if (K === 'shield') B.shield = Math.max(0, 1 - u * clamp(B.V, .4, 1.1));
        if (K === 'rocks') { B.hop -= dt; B.throwing = B.hop < 2 && B.hop > .78 ? smooth((2 - B.hop) / .7) : 0; if (B.hop < .78 && !B.rk) B.rk = { u: 0 }; if (B.rk) { B.rk.u += dt / .78; if (B.rk.u > 2.3) B.rk = null; } if (B.hop <= 0) { B.hop = 7; for (const r of R) if (here(r)) { r.air = .001; r.airT = .8; r.st.jump++; } snd.jump(); } } else B.throwing = 0;
        if (B.tm) { const k = B.use[Math.floor(B.T / 30) % 4], T0 = B.T - dt, now = x => T0 < x && B.T >= x; if (k !== K && L - B.T > 12) { B.skin[0] = k; B.sk0 = B.T; B.shield = k === 'shield' ? 1 : 0; B.hop = 4; B.throwing = 0; B.rk = null; B.pos = 0; } if (now(L / 2)) { pop('절반 왔어요!', W * .5, H * .5, 'rgb(255,226,110)', 1); snd.jump(); } if (now(L - 30)) { pop('30초 남았어요!', W * .5, H * .5, 'rgb(255,226,110)', 1); snd.jump(); } if (B.left < 10 && Math.ceil(B.left) !== B.c0) { B.c0 = Math.ceil(B.left); snd.tick(); } }
        B.chunk += dt; if (B.T >= L || B.tm && B.raw <= 0 && B.T >= ivSoon()) { B.throwing = 0; B.rk = null; ivHit(1); for (const r of R) if (inB(r)) { CH.out(r); outB(r); } if (!B.tm) B.gauge = B.i + 1; B.shots = B.fi.n; if (ivLast()) { B.st = 'blast'; B.T = 0; B.win = B.raw <= 0; snd.blast(); } else { B.i++; B.st = 'rest'; B.T = 0; snd.ok(); } } else if (B.chunk >= .2 && B.T > DR.LEAD + .5) { B.chunk = 0; ivHit(); } return; }
      if (B.st === 'blast') { if (B.T > 2.15 && !B.done1) { B.done1 = 1; B.hit = 1; flash = .5; shake = 1; B.dmg = { v: Math.round((B.hp - B.raw) * B.max), T: 0 }; B.hp = B.raw; snd.hit(); } if (B.T > 4.2) { B.st = 'cool'; B.T = 0; (B.win ? snd.ok : snd.slow)(); } return; }
      if (B.st === 'cool') { B.left = DR.COOL - B.T; if (B.left <= 0) finish(B.win); }
    }
    /** 지금 팀이 할 일 한 낱말: 모자라면 '더 빠르게!', 지금처럼 하면 되면 '그대로'. 누가 모자란지는 말하지 않아요. 글자가 깜빡이지 않게 1초 이어질 때만 바꿔요 */
    function ivWord(dt) {
      const L = B.plan[B.i], K = R.filter(r => !r.adult && here(r)), u = K.length ? K.reduce((a, r) => a + Math.min(1.15, r.qn || 0), 0) / K.length : 0; let w = 'fast';
      if (B.T > DR.LEAD + (B.tm ? 7 : 2)) { const way = B.tm && B.raw <= 1 - (B.T - DR.LEAD) / (L - DR.LEAD); w = B.tm ? (way && u > .8 ? 'same' : 'more') : u >= .985 ? 'same' : u < .94 ? 'more' : B.w || 'fast'; }
      if (!B.w) B.w = w; if (w === B.w) B.wT = 0; else if ((B.wT = (B.wT || 0) + dt) > 1) { B.w = w; B.wT = 0; B.wAt = t; } B.u = u;
      if (B.T <= DR.LEAD + .6) B.pre = (B.pre || 0) + dt / B.sum * clamp(u * 2 - 1, 0, 1.1); else B.pre = Math.max(0, (B.pre || 0) - dt * .02);   // 속도를 올리는 첫 3초에도 미사일이 나가니까 게이지도 미리 조금씩 줄여요
    }
    /** 보스 체력 게이지가 놓이는 자리. 보스전 화면에서 가장 큰 것이에요 */
    function hpBox() { const wide = W > H, low = innerHeight <= 480 && innerWidth >= 560, h = clamp(H * (wide ? .1 : .068), 30, 110), x = wide ? 14 : 10, y = wide ? H * .02 : H * .014, px = wide ? h * 1.16 : Math.min(h, W * .115), tw = px * 2.25, w = W - x * 2 - tw - (low ? 88 : 0); return { x, y, w, h, px, tw, y1: y + h }; }
    /** 체력 게이지와 바로 옆의 남은 시간. 분홍은 남은 체력, 하양은 방금 깎인 만큼이라 다 같이 빠를수록 하양이 길어져요 */
    function hpBar() {
      const dt = clamp(t - (B.ft == null ? t : B.ft), 0, .1); B.ft = t; const q2 = hpBox(), { x, y, w, h, px } = q2, pad = Math.max(3, h * .08), to = clamp(B.hp - (B.iv && B.st === 'play' ? B.pre || 0 : 0), 0, 1); if (B.bar == null) B.bar = B.trail = 1; B.bar = Math.min(B.bar, mix(B.bar, to, 1 - Math.exp(-dt * 6))); if (to <= 0 && B.bar < .004) B.bar = 0; B.trail = Math.max(B.bar, mix(B.trail, B.bar, 1 - Math.exp(-dt * .9)));
      const X = v => x + pad + (w - pad * 2) * v, sh = B.hit > .3 ? Math.sin(t * 60) * h * .03 * B.hit : 0; g.fillStyle = 'rgba(8,9,22,.92)'; rr(g, x - 2, y - 2 + sh, w + 4, h + 4, h * .3); g.fill(); g.lineWidth = Math.max(2, h * .05); g.strokeStyle = 'rgba(255,255,255,.85)'; rr(g, x, y + sh, w, h, h * .28); g.stroke();
      g.save(); rr(g, x + pad, y + pad + sh, w - pad * 2, h - pad * 2, h * .2); g.clip(); g.fillStyle = 'rgb(255,255,255)'; g.fillRect(x, y + sh, X(B.trail) - x, h); if (B.bar > 0) { g.fillStyle = PINK; g.fillRect(x, y + sh, X(B.bar) - x, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y + pad + sh, X(B.bar) - x, h * .22); if (B.hit > 0) { g.fillStyle = `rgba(255,255,255,${.75 * clamp(B.hit * 2.2, 0, 1)})`; g.fillRect(X(B.bar) - h * .22, y + sh, h * .22, h); } } g.restore();
      const f = Math.min(h * .56, W * .062); edge(place.boss, x + h * .32, y + h * .54 + sh, f, 'rgb(255,255,255)', 'left', w * .5); edge(`${Math.ceil(B.bar * 100)}%`, x + w - h * .32, y + h * .54 + sh, f, 'rgb(255,255,255)', 'right', w * .3);
      // 남은 시간 (쉬는 시간이 있는 보스는 남은 번수)
      const cx = x + w + q2.tw / 2 + 4, cy = y + h * .54; if (B.iv && !B.tm) { const n = B.plan.length - B.i - (B.st === 'blast' || B.st === 'cool' ? 1 : 0); if (n > 0) edge(n > 1 ? `${n}번 남음` : '마지막!', cx, cy, px * .52, 'rgb(255,255,255)', 'center', q2.tw * .94); return; }
      if (B.st === 'play') B.endL = B.left || 0; const left = Math.max(0, B.tm ? B.st === 'play' || B.win ? B.endL : B.st === 'blast' || B.st === 'cool' ? 0 : B.plan[0] : B.lim - B.clock), sec = B.tm ? Math.ceil(left) : Math.floor(left), run = B.st === 'play', late = run && left <= (B.tm ? 30 : 60); txt(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, cx, cy, px, late ? 'rgb(255,150,70)' : run || B.tm ? 'rgb(255,255,255)' : 'rgb(170,176,200)', 'center', `800 ${px}px ${NUM}`, q2.tw * .94);
    }
    /** 인터벌 화면의 위쪽 안내 */
    function ivPanel() {
      const wide = W > H, x = wide ? W * (.36 + .29 * smooth((1 - B.side) / 2)) : W / 2, px = Math.min(W * (wide ? .085 : .155), H * (wide ? .15 : .1)), f = px * .44, sec = Math.ceil(Math.max(0, B.left || 0)), play = B.st === 'play', L = B.plan[B.i], up = B.st === 'rest' || B.st === 'warm'; let y = hpBox().y1 + H * (wide ? .025 : .016);
      if (play) { const z = .8 * (1 + .2 * (1 - smooth((t - (B.wAt || 0)) * 4))); y += plate(g, x, y, px * z, B.w || 'fast', B.tm ? 0 : sec, '', W * .92) + px * .16; B.cy = y; return; }   // 도는 동안에는 체력과 시간을 가리지 않게 할 일 한 낱말만 보여 줘요
      edge(B.st === 'warm' ? '몸풀기' : B.st === 'cool' ? (B.win ? `${place.boss} 격파!` : '잘 버텼어요!') : '숨 고르기', x, y + f * .6, f, 'rgb(255,255,255)', 'center', W * (wide ? .6 : .9)); y += f * 1.3; y += plate(g, x, y, px, 'slow', sec, '', W * .92) + px * .16;
      if (up) { const a = setOf(B.skin[B.i]); if (B.left <= 3.02) { const z = 1 + .22 * (1 - smooth((Math.ceil(B.left) - B.left) * 4)); edge(String(Math.max(1, sec)), x, y + px * 1.1, px * 2 * z, 'rgb(255,255,255)'); y += px * 2.2; } else { edge(B.tm ? mustT(L) : `다음은 ${lenT(L)} 빠르게`, x, y + px * .5, px * .74, 'rgb(255,255,255)', 'center', W * (wide ? .58 : .92)); if (!B.tm) edge(`${a[0]}. ${a[1]}`, x, y + px * 1.16, f * .78, 'rgb(206,210,240)', 'center', W * (wide ? .58 : .92)); y += px * (B.tm ? 1 : 1.5); } if (B.st === 'rest' && B.T < 3.4) { const r = B.res[B.res.length - 1], k = B.T > 3 ? (3.4 - B.T) / .4 : 1; g.globalAlpha = k; edge(r.v >= .985 ? '정말 잘했어요!' : '잘 버텼어요!', x, y + px * .6, px * .8, YEL, 'center', W * .8); edge(`보스에게 ${(B.shots || 0).toLocaleString()}발 명중!`, x, y + px * 1.3, f * .95, 'rgb(255,255,255)', 'center', W * .8); if (r.sh || B.skin[B.i - 1] === 'chase' && !B.ate) edge(B.skin[B.i - 1] === 'chase' && !B.ate ? '모두 보스를 따돌렸어요' : '모자란 힘은 팀이 채웠어요', x, y + px * 1.8, f * .76, 'rgb(255,255,255)', 'center', W * .8); g.globalAlpha = 1; } }
      else if (B.st === 'cool') { edge('다리를 천천히 풀어요', x, y + px * .5, px * .62, 'rgb(255,255,255)', 'center', W * (wide ? .58 : .92)); if (B.T > 3) edge('누르면 넘어가요', x, y + px * 1.1, f * .7, 'rgb(190,214,255)', 'center', W * .8); y += px * 1.3; }
      B.cy = y;
    }
    /** 오늘의 차례를 큰 화면으로 보여 줘요 */
    function ivBrief(T, len) {
      const wide = W > H, a = smooth(T * 3.5) * (T > len - .3 ? clamp((len - T) / .3, 0, 1) : 1); g.globalAlpha = a; const bg = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, Math.max(W, H) * .75); bg.addColorStop(0, 'rgb(52,40,110)'); bg.addColorStop(1, 'rgb(10,9,28)'); g.fillStyle = bg; g.fillRect(0, 0, W, H); const p1 = Math.min(W * .1, H * (wide ? .085 : .055)), p2 = Math.min(W * .1, H * (wide ? .09 : .06));
      if (B.tm) { const z = Math.min(H * (wide ? .15 : .115), W * .24), m = Math.min(W * .115, H * .14), h = H * (wide ? .11 : .062), y = H * (wide ? .67 : .56), tw = h * 2.3, w = W * (wide ? .66 : .9) - tw, x = (W - w - tw) / 2, u = clamp((T % 5) / 4.2, 0, 1), sec = Math.round(B.plan[0] * (1 - u)), f = h * .56;
        edge(mustT(B.plan[0]), W / 2, H * (wide ? .12 : .1), m, 'rgb(255,255,255)', 'center', W * .94); rollerDemo(0, '', [['fast', 99]], T, W / 2, H * (wide ? .5 : .385), z, z * 3.3); DM.at = t;
        g.fillStyle = 'rgba(8,9,22,.92)'; rr(g, x, y, w, h, h * .28); g.fill(); g.lineWidth = Math.max(2, h * .05); g.strokeStyle = 'rgb(255,255,255)'; g.stroke(); g.save(); g.clip(); g.fillStyle = PINK; g.fillRect(x, y, w * (1 - u), h); g.restore(); edge('보스 체력', x + h * .32, y + h * .54, f, 'rgb(255,255,255)', 'left', w * .5); txt(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, x + w + tw / 2 + 4, y + h * .54, h * 1.1, 'rgb(255,255,255)', 'center', `800 ${h * 1.1}px ${NUM}`);
        edge('쉬지 말고 계속 돌려요', W / 2, y + h + p2 * .95, p2 * .72, 'rgb(206,210,240)', 'center', W * .92); edge('내 캐릭터가 빛나면 잘하고 있는 거예요', W / 2, y + h + p2 * 1.85, p2 * .72, 'rgb(206,210,240)', 'center', W * .92); g.globalAlpha = 1; return; }
      edge('오늘의 차례', W / 2, H * .085, p1, 'rgb(206,210,240)', 'center', W * .92); const z = Math.min(H * (wide ? .15 : .12), W * .26); rollerDemo(0, '', [['fast', 2.6], ['slow', 2.2]], T, W / 2, H * (wide ? .46 : .4), z, z * 3.3); DM.at = t;
      const P = B.plan, rest = P.slice(0, -1).map(l => DR.restOf(l, B.area)), tot = P.reduce((x, y) => x + y, 0) + rest.reduce((x, y) => x + y, 0), bw = W * (wide ? .8 : .92), gap = 4, bh = H * (wide ? .11 : .065), y = H * (wide ? .6 : .55), u = (bw - gap * (P.length * 2 - 2)) / tot; let x = (W - bw) / 2; P.forEach((l, i) => { const w = l * u; g.fillStyle = 'rgb(255,255,255)'; rr(g, x, y, w, bh, bh * .2); g.fill(); txt(lenT(l), x + w / 2, y + bh * .54, bh * .5, 'rgb(8,8,20)', 'center', null, w * .9); x += w + gap; if (rest[i]) { const q2 = rest[i] * u; g.fillStyle = 'rgba(84,214,255,.34)'; rr(g, x, y + bh * .3, q2, bh * .4, bh * .16); g.fill(); txt('쉬기', x + q2 / 2, y + bh * .52, bh * .27, 'rgb(214,242,255)', 'center', `700 ${bh * .27}px ${NOTO}`, q2 * .9); x += q2 + gap; } });
      const sy = H * (wide ? .8 : .69); edge('빠르게 돌리면 보스 체력이 줄어요', W / 2, sy, p2, PINK, 'center', W * .92); edge('쉬는 시간엔 천천히. 보스도 쉬어요', W / 2, sy + p2 * 1.05, p2 * .66, 'rgb(255,255,255)', 'center', W * .92); edge('내 캐릭터가 빛나면 잘하고 있는 거예요', W / 2, sy + p2 * 1.9, p2 * .66, 'rgb(206,210,240)', 'center', W * .92); g.globalAlpha = 1;
    }
    /** 쫓아오는 보스가 있는 곳에서는 큰 화면으로 한 번 더 천천히 알려 줘요 */
    function chaseBrief(T, len) {
      const wide = W > H, a = smooth(T * 3.5) * (T > len - .3 ? clamp((len - T) / .3, 0, 1) : 1), c = CH.LIST[place.id], p1 = Math.min(W * .1, H * (wide ? .085 : .055)), p2 = Math.min(W * .1, H * (wide ? .09 : .06)), two = T > len / 2, r = R[0] || { look: D.base(0), role: 0, h: 1 }; g.globalAlpha = a; const bg = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, Math.max(W, H) * .75); bg.addColorStop(0, 'rgb(74,34,86)'); bg.addColorStop(1, 'rgb(10,9,28)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      edge('보스가 뒤에서 쫓아와요', W / 2, H * .085, p1, 'rgb(255,255,255)', 'center', W * .92); const z = Math.min(H * (wide ? .076 : .058), W * .085), y = H * (wide ? .66 : .53), x = W * (two ? .5 : wide ? .3 : .27); CH.wake(g, c[1], c[2], t, x + z, y, z, fine <= .7); g.save(); g.translate(x, y); g.scale(-z, z); giantAt(z, { t, hp: 1, roar: .5 }); g.restore(); g.save(); g.translate(two ? x : W * (wide ? .7 : .76) + Math.sin(t * 2) * z * .4, two ? y - z * 1.3 : y); if (two) { circ(g, 0, -z * .8, z * 1.75); g.fillStyle = 'rgba(16,10,34,.86)'; g.fill(); g.lineWidth = z * .16; g.strokeStyle = rgb(c[2]); g.stroke(); } const k = z * (two ? 1.15 : 1.7); g.scale(k, k); A.hero(g, { look: r.look, bike: r.bike, role: r.role, h: r.h, ph: t * 15, wh: t * 30, t, k: .95, glow: .5 }); g.restore();
      const sy = H * (wide ? .79 : .68); edge(two ? '잡히면 배 속에 잠깐 갇혀요' : '빠르게 돌리면 안 잡혀요', W / 2, sy, p2, PINK, 'center', W * .92); edge(two ? '빠르게 10초면 나와요. 친구들이 때리면 더 빨리!' : '느려지면 보스가 바로 뒤까지 따라와요', W / 2, sy + p2 * 1.05, p2 * .66, 'rgb(255,255,255)', 'center', W * .92); g.globalAlpha = 1;
    }
    /** 인터벌 보스전에서 아이마다 잘한 점 하나 */
    function ivPraise(r, i) { if (B0.tm) { const x = (r.sets || [])[0], d = lenT(B0.plan[0]); return !x || x.rpm < 20 ? '오늘 함께했어요' : r.fresh ? '보스와 처음으로 싸웠어요' : x.q >= .985 ? `${d} 내내 빠르게 돌렸어요` : [`쉬지 않고 ${josa(d, '을', '를')} 탔어요`, '보스를 끝까지 때렸어요', '끝까지 다리를 멈추지 않았어요'][i % 3]; } const s = r.sets || [], hit = s.filter(x => x.q >= .985), big2 = r.base && !r.base.age && !r.fresh && s.find(x => x.rpm >= DR.paris(r.base, x.L, B0.set)), sec = s.reduce((a, x) => a + x.L, 0); if (big2) return '처음보다 훨씬 빨라졌어요!'; if (r.fresh) return '보스와 처음으로 싸웠어요'; if (hit.length && hit.length === s.length) return `${s.length}번 모두 빠르게 해냈어요`; if (hit.length) return `${hit.length}번 빠르게 해냈어요`; if (r.esc) return '보스 배 속에서 힘으로 빠져나왔어요'; return sec ? [`빠르게 ${s.length}번을 끝까지 탔어요`, `빠르게 ${josa(lenT(sec), '을', '를')} 끝까지 버텼어요`, '필살기에 힘을 보탰어요'][i % 3] : '오늘 함께했어요'; }
    let B0 = null;

    /** 세 명 뽑기: 모두 한 번씩 뽑힐 때까지 같은 아이가 또 뽑히지 않아요. 적게 온 날은 수를 줄여요 */
    function pick() { const L = R.filter(here), n = L.length, k = n >= 6 ? 3 : n >= 3 ? 2 : 1; let bag = (all.bag || []).filter(x => L.some(r => r.key === x)); if (bag.length < k) { const rest = L.map(r => r.key).filter(x => !bag.includes(x)).sort(() => Math.random() - .5); bag = bag.concat(rest); } const out = bag.slice(0, k); all.bag = bag.slice(k); return out; }
    function nextMission(force) {
      let id = force || (B.hp <= .031 && B.q[0] !== 'sneak' ? (B.gauge = B.c.full, 'blast') : B.q.shift()); if (!id) id = B.gauge >= B.c.full ? 'blast' : B.c.more[B.more++ % B.c.more.length]; if (id === 'blast' && B.gauge < B.c.full) { B.q.unshift('blast'); id = B.c.more[B.more++ % B.c.more.length]; } if (id === 'save' && R.filter(here).length < 2) id = 'lights';
      const m = tune(id === 'rocks' && th && th.rock ? Object.assign({}, MISSIONS.rocks, th.rock) : MISSIONS[id], 0, lv.give); let A0 = null; if (id === 'save') { A0 = pick(); B.cages = R.filter(r => !A0.includes(r.key)).map(r => r.key); B.open = 0; } B.id = id; B.live = 0; start(m, A0); B.st = 'brief'; B.T = 0; B.first = !B.seen[id]; B.seen[id] = 1; B.len = blen(m, B.first); DM.ph = [0, 0]; snd.brief(); B.rocks = [];
    }
    function bossTick(dt) {
      B.T += dt; B.hit = Math.max(0, B.hit - dt * 2.5); B.time += dt; const boss = B; fireTick(dt); if (B.iv) { ivTick(dt); return; }
      if (B.st === 'intro') { if (B.T > 3.2) nextMission(); return; }
      if (B.st === 'brief') { const c0 = Math.ceil(boss.len + 3 - B.T); if (B.T > B.len && c0 !== B.c0) { B.c0 = c0; if (c0 > 0) snd.tick(); } if (B.T >= B.len + 3) { B.st = 'play'; B.T = 0; snd.go(); } return; }   // 설명하는 동안은 시간이 안 가고 보스도 안 움직여요
      if (B.st === 'play') {
        B.clock += dt; if (kids() > B.n0) { B.n0 = kids(); B.max = Math.max(B.max, hpMax()); }
        // 구하러 간 아이의 센서가 끊기면 잡혀 있던 다른 아이가 대신 나와요
        if (B.id === 'save') for (const k of M.A.slice()) { const r = R.find(x => x.key === k); if (!r || r.off > 3.5 && M.T > 4) { const alt = R.filter(x => B.cages.includes(x.key) && here(x))[0]; if (alt) { M.A = M.A.filter(x => x !== k).concat(alt.key); B.cages = B.cages.filter(x => x !== alt.key).concat(r ? [k] : []); pop(`${alt.key} 교대!`, W * .4, H * .5, SKYB, 1.2); } } }
        tick(dt); B.shield = M.m.shield ? 1 - clamp(M.o.prog, 0, 1) : Math.max(0, B.shield - dt); if (M.m.as === 'rock') B.throwing = M.hot ? smooth((M.m.dur - M.next) / .9) * (M.next < .75 ? 0 : 1) : 0; else B.throwing = 0;
        if (M.idle > 12) { finish(false); return; }
        if (M.done) { const ok = M.done === 'ok', id = B.id; B.log.push([id, ok, +(M.o.final || 0).toFixed(2)]); for (const r of R) if (ok && id === 'save' && M.A.includes(r.key)) r.st.save++;
          if (id === 'blast') { B.tries++; if (ok) { B.st = 'blast'; B.T = 0; snd.blast(); } else { B.gauge = Math.max(0, B.c.full - 1); B.q.unshift('sneak', 'blast'); after(false, '조금 모자랐어요', '호흡을 고르고 한 번 더 가요'); } return; }
          if (id === 'save' && !ok) { B.saveN = (B.saveN || 0) + 1; if (B.saveN < 2) { B.q.unshift('save'); after(false, '문이 조금 열렸어요', '다음 친구들이 이어서 가요'); } else { B.saveN = 0; B.open = .01; after(true, '문이 열렸어요', '모두 나왔어요'); gain(.5); } return; }
          if (ok) { snd.ok(); B.hit = 1; gain(1); if (id === 'save') B.open = .01; after(true, id === 'warm' ? '준비 완료!' : id === 'sneak' ? '안 들켰어요!' : id === 'save' ? '구출 성공!' : '성공!', id === 'sneak' ? '다리를 아꼈어요' : id === 'warm' ? '이제 진짜 시작이에요' : '필살기 힘이 모여요'); } else { snd.no(); gain(FIGHT.MISS); after(false, '괜찮아요!', '보스에게 조금은 통했어요'); } } return; }
      if (B.st === 'after') { if (B.open) B.open = Math.min(1, B.open + dt * 1.3); if (B.T > 2.6) { if (B.open >= 1) { B.cages = []; B.open = 0; } if (B.clock >= B.lim) finish(false); else nextMission(); } return; }
      if (B.st === 'blast') { if (B.T > 2.15 && !B.done1) { B.done1 = 1; B.hit = 1; flash = .5; shake = 1; hurt(strike(FIGHT.BLAST * (1 - B.live)), 0, 1); B.gauge = 0; if (B.hp < .03) B.hp = 0; snd.hit(); } if (B.T > 4.2) { B.done1 = 0; if (B.hp <= 0) finish(true); else after(true, '필살기 명중!', '보스가 흔들려요'); } return; }
    }
    /** 때리기. 마지막 한 방은 필살기로만 끝나게 조금 남겨 둬요 */
    function gain(k) { if (B.id !== 'warm' && k >= 1) B.gauge = Math.min(B.c.full, B.gauge + 1); hurt(strike(FIGHT.HIT * Math.max(0, (k >= 1 ? 1 : k) - B.live)), .03); }
    function hurt(d, low, big) { B.hp = Math.max(low, B.hp - d / B.max); if (d + B.dA < 1) return; B.dmg = { v: Math.round(d + B.dA), T: 0 }; B.dA = 0; if (!big) FI.burst(B.fi, R.filter(r => !r.adult && here(r)).map(GUN), 2, fireLv()); }
    function after(ok, a, b) { B.st = 'after'; B.T = 0; B.msg = [ok, a, b]; B.throwing = 0; }
    function finish(win) { if (B.iv) { B.hp = win ? 0 : B.raw; B0 = B; } const L = R.filter(r => !r.adult), b = B, who = rode(); b.real = !solo && who.length >= BMIN; b.first = !prog.won; if (b.iv && gated(place) && b.res.length) { b.skill = ivSkill(b); b.skill0 = prog.skill || 0; if (b.real) prog.skill = b.skill; } if (b.real && win) { prog.won = true; prog.tries = 0; } else if (b.real) { const cut = 1 - b.hp; b.up = prog.best ? cut - prog.best : 0; prog.best = Math.max(prog.best || 0, cut); if (b.clock >= b.lim * .8) { b.found = (prog.tries || 0) < FIGHT.learnMax; prog.tries = (prog.tries || 0) + 1; } } const one = { at: Date.now(), n: who.length, left: Math.ceil(b.hp * 100), win, hp: lv.hp }; if (b.real) ((all.log = all.log || {})[place.id] = all.log[place.id] || []).unshift(one); if (opt.save) opt.save({ type: 'boss', place: place.id, win, real: b.real, hp: +b.hp.toFixed(3), tries: prog.tries || 0, first: b.first, skill: b.skill, riders: who, level: lv, drill: b.iv ? L.map(r => ({ key: r.key, sets: r.sets.filter(x => x.rpm > 20).map(x => x.s || [x.L, x.rpm]) })) : undefined }); if (win) { early(PLACES[at(place) + 1]); closePlay(); story(endOf(place), () => bossResult(true, L, b)); } else bossResult(false, L, b); }
    /** 아이마다 잘한 점 하나. 견주지 않고 그 아이가 한 일만 적어요 */
    function praise(r, i) { const s = r.st, L = [[s.save > 0, `감옥 문을 열고 팀을 구했어요`], [s.hard >= 12, `빠르게 달린 시간 ${Math.round(s.hard)}초`], [s.band >= 12, `리듬을 지킨 시간 ${Math.round(s.band)}초`], [s.jump >= 2, `${th && th.noun || '바위를'} ${s.jump}번 넘었어요`], [s.all > 20 && s.on / s.all > .93, ['끝까지 페달을 멈추지 않았어요', '힘들어도 다리를 쉬지 않았어요', '모든 미션에 힘을 보탰어요', '팀과 끝까지 함께 달렸어요'][i % 4]]].filter(x => x[0]); return L.length ? L[i % L.length][1] : '오늘 끝까지 함께했어요'; }

    /** 느린 기기에서는 보스를 따로 그려 두고 세 장에 한 번만 새로 그려요 (보스가 그림에서 가장 무거워요) */
    let BC = null, bcN = 0; function giantAt(bs, o) { if (fine > .7) { giant(g, o); return; } if (!BC) BC = document.createElement('canvas'); const z = bs * dpr, w = Math.ceil(z * 9.6), h = Math.ceil(z * 9), c = BC.getContext('2d'), fresh = BC.width !== w || BC.height !== h || BC.id !== place.id; if (fresh) { BC.width = w; BC.height = h; BC.id = place.id; } if (fresh || bcN++ % 3 === 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(z, 0, 0, z, z * 4.8, z * 8.2); giant(c, o); } g.drawImage(BC, -4.8, -8.2, w / z, h / z); }
    function drawBoss() {
      const v = V('boss'); g.save(); if (shake > 0) g.translate((Math.random() - .5) * shake * S * .4, (Math.random() - .5) * shake * S * .4); A.scenery(g, v); A.track(g, v); const wide = W > H, bside = B.iv ? B.side : 1, cz = smooth((1 - bside) / 2), chasing = chaseOn(), near = chasing ? Math.min(1, ...R.filter(r => !inB(r) && !r.adult && !r.none && r.ch).map(r => r.ch.d)) : 1, bx = bside >= 0 ? W * (wide ? .8 : .73) + (1 - bside) * W * .65 : W * (wide ? .155 : .2) - (1 + bside) * W * .6 + (1 - (B.near = mix(B.near == null ? 1 : B.near, near, .05))) * S * .9, by = G + S * .42, bs = S * (wide ? 1.06 : .86), m = M && M.m, asleep = m && m.k === 'sneak' && B.st !== 'after', tugOn = m && m.k === 'tug' && B.st !== 'brief' || B.iv && B.st === 'play' && B.skin[B.i] === 'tug', pos = B.iv ? B.pos : M ? M.pos : 0, tugx = tugOn ? -pos * S * 1.2 : B.iv && B.st === 'play' && B.skin[B.i] === 'push' ? S * (1.5 * pos - 1.1) * smooth(B.T / 1.5) : 0;
      const dist = Math.max(0, 1 - B.T / 1.4), ix = B.st === 'intro' ? dist * W * .5 : 0; if (bside < 0) CH.wake(g, CH.LIST[place.id][1], CH.LIST[place.id][2], t * (chasing ? 1 : .3), bx + S * .9, G + S * .35, S, fine <= .7); g.save(); g.translate(bx + ix + tugx, by + (B.st === 'intro' ? Math.abs(Math.sin(B.T * 9)) * -S * .2 * dist : chasing ? -Math.abs(Math.sin(t * 6)) * S * .16 : 0)); g.scale(bside < 0 ? -bs : bs, bs); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 0, 2.5, .3, 0, 0, TAU); g.fill(); if (B.st === 'cool' && B.win) { const f = smooth(B.T / .9); g.rotate(.07 * f); g.scale(1 + .05 * f, 1 - .2 * f); } /* 잡힌 보스는 주저앉아요 */ giantAt(bs, { t: asleep ? t * .4 : t, hp: B.hp, hit: B.hit, shield: B.shield, throwing: B.throwing, sleep: asleep && M.wake < .75, stun: B.iv ? B.st === 'rest' || B.st === 'cool' : B.st === 'after' && B.msg[0] && B.id === 'blast', roar: B.st === 'intro' ? smooth((B.T - 1.4) * 2) : chasing ? Math.max(B.gulp, .25 + .5 * (1 - B.near)) : 0 }); g.restore(); if (chasing) belly(bx, by - bs * 2, bs); if (B.st === 'cool' && B.win) for (let i = 0; i < 5; i++) { const u = (t * .22 + i / 5) % 1; g.fillStyle = `rgba(214,216,232,${.34 * (1 - u) * smooth(B.T)})`; g.beginPath(); g.arc(bx + bs * (Math.sin(i * 2.4) * 1.1 + u * .5), by - bs * (1.6 + u * 2.6), bs * (.22 + u * .42), 0, TAU); g.fill(); }
      if (asleep) for (let i = 0; i < 3; i++) { const u = (t * .4 + i / 3) % 1; g.globalAlpha = 1 - u; edge('Z', bx + S * (.4 + u * 1.4), by - bs * (4.6 + u * 1.4), S * (.4 + u * .5), 'rgb(214,220,255)'); g.globalAlpha = 1; }
      // 우리에 잡힌 아이들
      const free = R.filter(r => !B.cages.includes(r.key)), caught = R.filter(r => B.cages.includes(r.key));
      if (caught.length) { const n = caught.length, cols = wide ? n > 3 ? Math.ceil(n / 2) : n : Math.min(n, 4), rows = Math.ceil(n / cols), nm = clamp(tagPx() * .86, 12, 30) * 1.5, cw = cols * 2.1 + .5, ch = 2.35, ty = (M && (M.cy || M.py) || H * .3) + H * .015, cs = wide ? Math.min(S * .6, W * (W / H > 1.75 ? .31 : .235) / cw, (H * .87 - ty) / rows / (ch + .5) - nm / (ch + .5)) : S * .56; /* 가로 화면: 뽑힌 친구와 보스 사이에 두 줄로 */ for (let q = 0; q < rows; q++) { const row = caught.slice(q * cols, q * cols + cols), w = row.length * 2.1 + .5, X = cageX(), Y = ty + (cs * (ch + .5) + nm) * (q + 1) - nm; g.strokeStyle = 'rgb(120,110,150)'; g.lineWidth = Math.max(1, S * .05); g.beginPath(); g.moveTo(X, Y - cs * ch); g.lineTo(X, Math.min(H * .05, Y - cs * ch)); g.stroke(); g.save(); g.translate(X, Y); g.scale(cs, cs); A.cage(g, w, ch, 0, B.open); row.forEach((r, i) => { g.save(); g.translate(-w / 2 + 1.35 + i * 2.1, -.12); g.scale(.95, .95); A.hero(g, { look: r.look, bike: r.bike, role: r.role, ph: r.ph, wh: r.wh, t, k: .1, h: r.h }); g.restore(); }); A.cage(g, w, ch, 1, B.open); g.restore(); row.forEach((r, i) => { const px = Math.min(clamp(tagPx() * .86, 12, 30), cs * .76); edge(r.key, X + (-w / 2 + 1.3 + i * 2.1) * cs, Y + px * .9, px, 'rgb(190,196,220)'); }); }
        for (let i = 0; i < 2; i++) { g.save(); g.translate(cageX() + (i ? 1 : -1) * cw * cs * .62, ty + cs * 1.1 + Math.sin(t * 2 + i) * cs * .3); g.scale(cs * 1.1, cs * 1.1); A.minion(g, { t: t + i }); g.restore(); } }
      // 영웅들
      const duo = m && m.k === 'swap' && R.length > 1 && B.st === 'play', sv = m && m.k === 'save' && B.st === 'play' && !!M.A, sp = duo ? teamSpots(free) : free.map((r, i) => spot(i, free.length, sv ? W * (wide ? .32 : .6) : 0)); if (duo) pools(); if (sv && free.length) { const xs = sp.map(q2 => q2.x), a = Math.min(...xs), b = Math.max(...xs); M.px = (a + b) / 2; pool(M.px, b - a + S * 2.6, TEAM[0].c, 1); } const ord = free.map((r, i) => i).sort((a, b) => sp[a].lane - sp[b].lane);
      if (tugOn) { g.strokeStyle = 'rgb(20,16,30)'; g.lineWidth = S * .16; const y = G - S * .55; for (const [w, c] of [[.18, 'rgb(20,16,30)'], [.1, 'rgb(236,196,120)']]) { g.strokeStyle = c; g.lineWidth = S * w; g.beginPath(); g.moveTo(S * .6, y + S * .2); g.quadraticCurveTo(W * .45, y + S * .2 * (1 - Math.abs(pos)), bx + tugx - bs * 1.9, by - bs * 1.9); g.stroke(); } }
      if (B.iv) ; else if (B.st === 'play' && m.as === 'rock' && M.next < .78 && M.next > 0) { const u = 1 - M.next / .78; B.rk = { u }; } else if (B.rk) { B.rk.u += .045; if (B.rk.u > 2.4) B.rk = null; } for (const i of ord) { const r = free[i], lit = m && m.k === 'swap' && B.st === 'play' ? M.side === side(r) ? 1 : 0 : m && m.k === 'save' ? .8 : B.st === 'blast' ? 1 : m && m.k === 'blast' ? .5 + .5 * clamp(r.e || 0, 0, 1) : B.st === 'play' && shotQ(r) >= 0 && (B.iv ? r.qn : shotQ(r)) >= .97 ? 1 : 0; if (chasing && inB(r)) continue; r.dim = mix(r.dim || 0, duo && !sp[i].on ? 1 : 0, .12); r.dx = mix(r.dx || 0, chasing ? 1 - r.ch.d : 0, .08); heroAt(r, sp[i].x - tugx * .9 + cz * W * (wide ? .345 : .3) - r.dx * W * (wide ? .08 : .06), sp[i].lane, sp[i].k, lit); }
      for (const i of ord) { if (chasing && inB(free[i])) continue; r_alert(free[i], chasing); tag(free[i], free.length, sp[i]); }
      if (B.rk) { const u = B.rk.u, x = mix(bx + bs * HAND()[0], -S, u / 2.2), y = u < 1 ? mix(by + bs * HAND()[1], G - S * .05, u * u) : G - S * .05 - Math.abs(Math.sin((u - 1) * 5)) * S * .5; g.save(); g.translate(x, y); g.scale(S, S); missile(g, .55, -t); g.restore(); }
      g.restore();
      volley(bx + tugx, by - bs * 2.3, bs);
      // 보스 힘과 필살기 게이지
      if (B.st !== 'brief' && B.st !== 'blast') hpBar();
      if (B.st !== 'cool') { const n = B.c.full, r = clamp(Math.min(H * .034, W * .034), 11, 34), lw = r * 5.2, low = innerHeight <= 480 && innerWidth >= 560 && cz > 0, mv = wide && cz > 0, x0 = mv && cz > .5 ? r * 2 + lw + (low ? 0 : 92) : W - r * 1.5 - (n - 1) * r * 2.5, y = H - r * 1.7 - (wide ? 0 : 4); if (mv) g.globalAlpha = Math.abs(2 * cz - 1); g.fillStyle = 'rgba(8,9,22,.8)'; rr(g, x0 - r * 1.5 - lw, y - r * 1.35, n * r * 2.5 + lw, r * 2.7, r * 1.3); g.fill(); txt(B.gauge >= n ? '필살기 준비!' : '필살기', x0 - r * 1.45, y, r * (B.gauge >= n ? .82 : 1.05), B.gauge >= n ? YEL : 'rgb(255,255,255)', 'right', null, lw * .92); for (let i = 0; i < n; i++) A.emblem(g, 'bolt', x0 + i * r * 2.5, y, r * (i < B.gauge ? 1 + .08 * Math.sin(t * 6 + i) : .9), i < B.gauge ? YEL : 'rgb(66,70,98)'); g.globalAlpha = 1; }
      if (B.iv) { if (B.st !== 'intro' && B.st !== 'brief' && B.st !== 'blast') ivPanel(); } else if (B.st === 'play') { panel(); if (m.k === 'sneak' && M.wake > .05) { const px = Math.min(H * .05, W * .05); edge(M.wake > .6 ? '보스가 깨려고 해요!' : '쉿!', bx, by - bs * 5.6, px, 'rgb(255,214,120)', 'center', W * .5); } }
      if (B.st === 'intro' && B.T > 1.2) { const px = Math.min(W * .085, H * .13), x = W * (wide ? .36 : .5), y = H * (wide ? .34 : .2); edge(josa(place.boss, '이', '가') + ' 깨어났다', x, y, px, 'rgb(206,150,255)', 'center', W * .9); if (know() > 1) edge(`찾아낸 약점, 공격 +${Math.round((know() - 1) * 100)}%`, x, y + px, px * .5, 'rgb(255,226,110)', 'center', W * .9); }
      if (B.st === 'after') { const u = smooth(B.T * 4), px = Math.min(W * .105, H * .15); g.globalAlpha = B.T > 2.2 ? (2.6 - B.T) / .4 : 1; edge(B.msg[1], W / 2, H * .3, px * (1.3 - .3 * u), B.msg[0] ? YEL : 'rgb(255,255,255)', 'center', W * .92); edge(B.msg[2], W / 2, H * .3 + px * .95, px * .5, 'rgb(255,255,255)', 'center', W * .92); g.globalAlpha = 1; }
      if (B.st === 'blast') { blastDraw(free, bx, by, bs); hpBar(); } if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); } popDraw(); if (B.st === 'brief') { if (B.iv && B.T > B.len) chaseBrief(B.T - B.len, 8); else if (B.iv) ivBrief(B.T, B.len); else brief(M.m, B.T, B.len); }
    }
    /** 곧 잡힐 아이: 머리 위에 주황 화살표가 깜빡이고 이름표가 빨개져요. 적게 탈 때는 '빠르게!' 글자로 */
    function r_alert(r, on) {
      r.al = on && r.ch && !r.adult && !r.none && r.ch.d < CH.NEAR; if (!r.al) return; const px = tagPx(), y = r.Y - S * 2.05 - Math.abs(Math.sin(t * 7)) * px * .35, x = r.X + S * .25; g.fillStyle = 'rgb(255,168,72)';
      if (R.length > 5) { circ(g, x, y, px * .72); g.fill(); g.lineWidth = px * .12; g.strokeStyle = 'rgb(8,8,20)'; g.stroke(); g.lineWidth = px * .2; g.lineCap = g.lineJoin = 'round'; for (const d of [-.3, .08]) { g.beginPath(); g.moveTo(x - px * .3, y + (d + .3) * px); g.lineTo(x, y + d * px); g.lineTo(x + px * .3, y + (d + .3) * px); g.stroke(); } return; }
      g.font = `700 ${px}px ${NOTO}`; const w = g.measureText('빠르게!').width + px; rr(g, x - w / 2, y - px * .8, w, px * 1.6, px * .5); g.fill(); g.beginPath(); g.moveTo(x - px * .4, y + px * .78); g.lineTo(x + px * .4, y + px * .78); g.lineTo(x, y + px * 1.25); g.fill(); txt('빠르게!', x, y + px * .05, px, 'rgb(8,8,20)', 'center', `700 ${px}px ${NOTO}`);
    }
    /** 보스 배 속: 갇힌 아이 이름과, 나올 때까지 차오르는 하늘색 막대 */
    function belly(x, y, bs) {
      const L = R.filter(inB), n = L.length; if (!n) return; const wide = W > H, px = clamp(tagPx() * (n > 6 ? .82 : .95), 12, 30), cols = n > 6 ? 3 : n > 2 ? 2 : 1, rows = Math.ceil(n / cols), pw = px * 3.3, ph = px * 1.6, hz = n < 3 ? Math.min(S * .95, px * 3) : 0, w = cols * pw + (cols - 1) * px * .25, h = rows * (ph + px * .3) + hz * 1.75 * (n < 3 ? rows : 0), q = Math.max(bs * 1.35, Math.hypot(w, h) / 2 + px * .45) * (1 + .12 * B.gulp + .02 * Math.sin(t * 5)), cx = clamp(x, q + 4, Math.max(q + 4, W * (wide ? .165 : .15))), cy = Math.max(y, H * (wide ? .12 : .32) + q);
      const c = CH.LIST[place.id][2]; circ(g, cx, cy, q); g.fillStyle = 'rgba(16,10,34,.86)'; g.fill(); g.lineWidth = px * .28; g.strokeStyle = rgb(c); g.stroke(); g.globalAlpha = .35; g.lineWidth = px * .3; g.strokeStyle = 'rgb(255,255,255)'; g.beginPath(); g.arc(cx, cy, q * .84, -2.5, -1.7); g.stroke(); g.globalAlpha = 1;
      L.forEach((r, i) => { const row = Math.floor(i / cols), k = Math.min(cols, n - row * cols), X = cx + (i % cols - (k - 1) / 2) * (pw + px * .25), step2 = h / rows, Y = cy - h / 2 + (row + 1) * step2 - ph / 2 - px * .15, pos2 = (r.bx = X, r.by = Y), u = clamp(r.ch.p / CH.NEED, 0, 1); if (hz) { g.save(); g.translate(X, Y - ph * .6); g.scale(hz, hz); A.hero(g, { look: r.look, bike: r.bike, role: r.role, ph: r.ph, wh: r.wh, t, k: clamp(r.e || 0, 0, 1), h: r.h }); g.restore(); } g.save(); rr(g, X - pw / 2, Y - ph / 2, pw, ph, ph / 2); g.fillStyle = 'rgb(58,52,88)'; g.fill(); g.clip(); g.fillStyle = SKYB; g.fillRect(X - pw / 2, Y - ph / 2, pw * u, ph); g.restore(); edge(r.key, X, Y + px * .05, px, 'rgb(255,255,255)', 'center'); });
      { const f = Math.max(14, px); edge('빠르게 돌리면 나와요', Math.max(cx, f * 4.7), wide ? cy + q + f * .95 : cy - q - f * .8, f, 'rgb(255,255,255)', 'center'); }
    }
    /** 두 팀 표시: 방패 배지. 지금 달릴 팀은 밝고 커요 */
    function sunmoon(k, x, y, r, sd, on) { const c = TEAM[sd].c; k.save(); k.translate(x, y); k.scale(r * (on ? 1.3 : 1.05), r * (on ? 1.3 : 1.05)); k.globalAlpha = on ? 1 : .5; if (on) { const gr = k.createRadialGradient(0, 0, 0, 0, 0, 2.2); gr.addColorStop(0, rgb(c, .6)); gr.addColorStop(1, rgb(c, 0)); k.fillStyle = gr; k.fillRect(-2.2, -2.2, 4.4, 4.4); } A.chunk(k, [-.85, -.8, 0, -1.02, .85, -.8, .8, .2, 0, 1.1, -.8, .2], c, { hi: .5, in: .72 }); A.emblem(k, sd ? 'drop' : 'bolt', 0, -.02, .48, 'rgb(14,14,28)'); k.restore(); }
    /** 날아가는 공격과 때린 숫자. 장비가 좋을수록 빛이 굵어요 */
    function volley(x, y, bs) {
      FI.draw(g, B.fi, x, y, bs, S, B.iv && B.side < 0 ? -1 : 1, fireLv(), (id, X, Y, r) => A.emblem(g, id, X, Y, r, 'rgb(255,255,255)'));
      if (B.dmg && B.dmg.v > 0 && (B.st === 'after' ? B.dmg.T > .4 : B.dmg.T < 1.9)) { const u = clamp((B.dmg.T - .4) * 4, 0, 1), px = Math.min(H * .085, W * .085); g.globalAlpha = B.dmg.T > 1.9 ? clamp((2.4 - B.dmg.T) * 2, 0, 1) : 1; edge(`-${B.dmg.v.toLocaleString()}`, clamp(x, W * .2, W * .84), y - bs * 2.9 - u * S * .3, px * (1.25 - .25 * u), 'rgb(255,226,110)', 'center'); g.globalAlpha = 1; }
    }
    /** 필살기: 영웅마다 자기 무늬의 빛을 쏘고, 하나로 합쳐져 날아가요 */
    function blastDraw(L, bx, by, bs) {
      const T = B.T, ox = W * .45, oy = H * .38; g.fillStyle = `rgba(6,4,24,${.5 * smooth(T * 4) * (T > 3.4 ? clamp((4.2 - T) / .8, 0, 1) : 1)})`; g.fillRect(0, 0, W, H);
      if (T < 2.2) { L.forEach((r, i) => { const u = clamp((T - i * .05) / .9, 0, 1), c = ROLES[r.role].c, x0 = r.X || 0, y0 = (r.Y || 0) - S; if (T < 1.5) { const gr = g.createLinearGradient(x0, y0, ox, oy); gr.addColorStop(0, rgb(c, .15)); gr.addColorStop(1, rgb(c, .95)); g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = S * .16 * (1 + .3 * Math.sin(t * 20 + i)); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mix(x0, ox, .4), y0 - S * 1.5, mix(x0, ox, u), mix(y0, oy, u)); g.stroke(); A.emblem(g, ROLES[r.role].id, mix(x0, ox, u), mix(y0, oy, u) - Math.sin(u * 3.1) * S * .8, S * .4, rgb(c)); } });
        const fly = clamp((T - 1.5) / .65, 0, 1), x = mix(ox, bx, fly * fly), y = mix(oy, by - bs * 2.3, fly * fly), rad = S * (.3 + 1.05 * smooth(T / 1.5)); for (const [q, a] of [[2.3, .25], [1.5, .5]]) { const gr = g.createRadialGradient(x, y, 0, x, y, rad * q); gr.addColorStop(0, `rgba(255,61,154,${a})`); gr.addColorStop(1, 'rgba(255,61,154,0)'); g.fillStyle = gr; g.fillRect(x - rad * q, y - rad * q, rad * q * 2, rad * q * 2); } circ(g, x, y, rad); g.fillStyle = 'rgb(255,214,236)'; g.fill(); L.forEach((r, i) => { const a = t * 5 + i * TAU / L.length; A.emblem(g, ROLES[r.role].id, x + Math.cos(a) * rad * 1.15, y + Math.sin(a) * rad * 1.15, S * .24, rgb(ROLES[r.role].c)); }); edge('모글 스트라이크!', W / 2, hpBox().y1 + Math.min(W * .12, H * .17) * .75, Math.min(W * .12, H * .17), YEL, 'center', W * .9); }
      else { const u = (T - 2.15) / 1.4, x = bx, y = by - bs * 2.3; if (u < 1) { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = S * (1 + 6 * Math.sqrt(u)) * (.5 + .5 * A.rnd(i)), L2 = L[i % L.length] || { role: i % 6 }; g.globalAlpha = 1 - u; A.emblem(g, ROLES[L2.role].id, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, S * .3, rgb(ROLES[L2.role].c)); } g.globalAlpha = 1 - u; g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = S * .3 * (1 - u); circ(g, x, y, S * 5 * u); g.stroke(); g.globalAlpha = 1; } }
    }

    // ---------- 미션 설명: 화면 전체에. 먼저 페달을 어떻게 돌리는지 움직이는 그림으로, 그다음에 왜 하는지, 그리고 3·2·1 ----------
    const DM = { ph: [0, 0], v: [0, 0], at: 0 }, SPIN = { slow: 3.2, same: 8, fast: 15 }, LV = { slow: .16, same: .5, fast: .86 }, blen = (m, first) => first ? (B && m.more ? 8.5 : 6) : (B && m.more ? 5.5 : 4);
    /** 설명 그림에서 차례로 보여 줄 할 일 [누구, [[할 일, 초]…]] */
    function demo(m) {
      const K = m.k, one = (...L) => [['', L]];
      if (K === 'hold' || K === 'sneak') return one(['slow', 9]); if (K === 'band') return one(['same', 9]); if (K === 'pulse') return one(['slow', 1.9], ['fast', 2.1]); if (K === 'lights') return one(['fast', 2], ['slow', 2]);
      if (K === 'avg' || K === 'slip') return one(['fast', 1.6], ['same', 2.8]); if (K === 'steps') return one(['same', 1.4], ['fast', 1.4]); if (K === 'save') return [['뽑힌 친구', [['fast', 9]]], ['나머지', [['slow', 9]]]];
      if (K === 'swap' && R.length > 1) return [[TEAM[0].n, [['fast', 2.2], ['slow', 2.2]]], [TEAM[1].n, [['slow', 2.2], ['fast', 2.2]]]]; if (K === 'swap') return one(['fast', 2], ['slow', 2]); return one(['fast', 9]);
    }
    /** 평로라 위에서 도는 자전거와 빠르기 막대. (x, y)는 바퀴 바닥 가운데, z는 1m 크기 */
    function rollerDemo(i, who, seq, T, x, y, z, w) {
      const tot = seq.reduce((a, q2) => a + q2[1], 0); let u = T % tot, k = 0; while (k < seq.length - 1 && u >= seq[k][1]) u -= seq[k++][1]; const c = seq[k][0], r = (M && M.A && who === '뽑힌 친구' ? R.find(q2 => M.A.includes(q2.key)) : who === '나머지' ? R.find(q2 => !M.A.includes(q2.key)) : who === TEAM[1].n ? R.find(q2 => side(q2) === 1) : who === TEAM[0].n ? R.find(q2 => side(q2) === 0) : R[0]) || { look: D.base(i), role: i, h: 1 };
      const dt = clamp(t - DM.at, 0, .1); DM.v[i] = mix(DM.v[i], SPIN[c], 1 - Math.exp(-dt * 3.5)); DM.ph[i] += DM.v[i] * dt; const e = clamp((DM.v[i] - 3) / 12, 0, 1);
      g.save(); g.translate(x, y); g.scale(z, z); g.fillStyle = 'rgb(70,74,104)'; rr(g, -.98, .12, 1.96, .09, .04); g.fill(); for (const dx of [-.66, -.3, .5]) { g.fillStyle = 'rgb(150,156,186)'; circ(g, dx, .1, .115); g.fill(); g.strokeStyle = 'rgb(60,64,92)'; g.lineWidth = .03; const a = -DM.ph[i] * 2.4; g.beginPath(); g.moveTo(dx - Math.cos(a) * .1, .1 - Math.sin(a) * .1); g.lineTo(dx + Math.cos(a) * .1, .1 + Math.sin(a) * .1); g.stroke(); }
      if (e > .55) for (let q2 = 0; q2 < 4; q2++) { const v = (t * 2.6 + q2 * .29) % 1; g.strokeStyle = `rgba(255,255,255,${.55 * (1 - v)})`; g.lineWidth = .035; g.beginPath(); g.moveTo(-.85 - v * .8, -.35 - q2 * .3); g.lineTo(-1.2 - v * .8, -.35 - q2 * .3); g.stroke(); }
      A.hero(g, { look: r.look, bike: r.bike, role: r.role, h: r.h, ph: DM.ph[i], wh: DM.ph[i] * 2, t, k: e, glow: c === 'fast' ? .5 : 0 }); g.restore();
      // 빠르기 막대: 천천히 · 그대로 · 빠르게 세 칸, 지금 할 칸만 밝아요
      const bh = z * .3, bx = x - w / 2, by = y + z * .36, f = bh * .56; for (const [q2, n] of [[0, 'slow'], [1, 'same'], [2, 'fast']]) { const on = n === c; g.globalAlpha *= on ? 1 : .35; g.fillStyle = rgb(on ? (B ? CUEB[n] : CUE[n][1]) : [110, 116, 150]); rr(g, bx + q2 * w / 3 + 2, by, w / 3 - 4, bh, bh * .3); g.fill(); txt(CUE[n][0].replace('!', ''), bx + (q2 + .5) * w / 3, by + bh * .54, f, on && !(B && n === 'same') ? 'rgb(8,8,20)' : 'rgb(255,255,255)', 'center', `700 ${f}px ${NOTO}`, w / 3 - 10); g.globalAlpha /= on ? 1 : .35; }
      return c;
    }
    function brief(m, T, len) {
      const cnt = T - len, wide = W > H, a = smooth(T * 3.5), u = Math.min(H, W * (wide ? .62 : .89)), two2 = demo(m), why = B && m.more && T > len - 2.9 && cnt < 0; g.globalAlpha = a; const bg = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, Math.max(W, H) * .75); bg.addColorStop(0, 'rgb(52,40,110)'); bg.addColorStop(1, 'rgb(10,9,28)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const p1 = Math.min(W * .1, H * (wide ? .085 : .06)), p2 = Math.min(W * .105, H * (wide ? .095 : .07)), ny = H * (wide ? .075 : .085), sy0 = H * (wide ? .69 : .62); edge(B ? m.name : `목표 ${LG.i + 1} / 3 · ${m.name}`, W / 2, ny, p1, 'rgb(206,210,240)', 'center', W * .92);
      if (why) { g.save(); g.translate(W / 2, H * (wide ? .375 : .37)); g.scale(u / 11, u / 11); pic(g, m); g.restore(); }
      else if (two2.length > 1) {   // 두 편: 왼쪽 판과 오른쪽 판으로 갈라져서 자기 이름을 크게 찾아요
        const save = m.k === 'save', cw = W * (wide ? .455 : .47), y0 = H * (wide ? .135 : .135), ch = H * (wide ? .5 : .42); two2.forEach(([who, seq], i) => {
          const cx = W / 2 + (i ? 1 : -1) * W * (wide ? .236 : .243), c = save ? i ? GRAY : TEAM[0].c : TEAM[i].c, L = R.filter(r => !r.none && (save ? !!M.A && M.A.includes(r.key) === !i : side(r) === i)), tf = Math.min(H * .07, cw * .15), cols = wide ? L.length > 6 ? 3 : 2 : L.length > 9 ? 3 : 2, rows = Math.max(1, Math.ceil(L.length / cols)); g.fillStyle = rgb(c, save && i ? .12 : .2); rr(g, cx - cw / 2, y0, cw, ch, H * .025); g.fill(); g.lineWidth = Math.max(2, H * .006); g.strokeStyle = rgb(c, save && i ? .5 : 1); rr(g, cx - cw / 2, y0, cw, ch, H * .025); g.stroke(); edge(who, cx, y0 + tf * .8, tf, rgb(c), 'center', cw * .9);
          const rz = wide ? Math.min(H * .115, cw * .16) : Math.min(H * .06, cw * .27), rx = wide ? cx - cw * .29 : cx, ry = wide ? y0 + ch * .68 : y0 + tf * 1.5 + rz * 2.05; rollerDemo(i, who, seq, T, rx, ry, rz, wide ? cw * .36 : cw * .9);
          const ax = wide ? cx + cw * .2 : cx, aw = wide ? cw * .54 : cw * .94, ay = wide ? y0 + tf * 1.6 : ry + rz * .85, ah = y0 + ch - ay - H * .012, pw = aw / cols, rh = Math.min(ah / rows, pw * .5), f = Math.min(rh * .6, pw * .3); L.forEach((r, j) => { const u2 = smooth((T - .35 - j * .05) * 1.7), X = ax + (j % cols - (Math.min(cols, L.length - Math.floor(j / cols) * cols) - 1) / 2) * pw, Y = ay + (ah - rows * rh) / 2 + (Math.floor(j / cols) + .5) * rh, px = mix(W / 2, X, u2), py = mix(y0 + ch / 2, Y, u2); g.fillStyle = rgb(c, save && i ? .55 : 1); rr(g, px - pw * .46, py - rh * .42, pw * .92, rh * .84, rh * .42); g.fill(); txt(r.key, px, py + f * .05, f, 'rgb(12,12,26)', 'center', `800 ${f}px ${NUM}`, pw * .84); });
        });
      } else { const z = Math.min(H * (wide ? .165 : .135), W * .3), y = H * (wide ? .505 : .44); rollerDemo(0, '', two2[0][1], T, W / 2, y, z, Math.min(W * .86, z * 3.3)); }
      DM.at = t; const cut = !wide && m.say.indexOf(', '), LN = cut > 0 ? [m.say.slice(0, cut + 1), m.say.slice(cut + 2)] : [m.say], sy = sy0 + (LN.length - 1) * p2 * .9; LN.forEach((s, i) => edge(s, W / 2, sy + (i - LN.length + 1) * p2 * 1.2, p2, PINK, 'center', W * .94));   // 세로 화면에서는 쉼표에서 두 줄로 크게
      if (cnt < 0) { if (m.more && (why || !B)) edge(m.more, W / 2, sy + p2 * 1.15, p2 * .62, 'rgb(255,255,255)', 'center', W * .92); } else { const n = Math.max(1, Math.ceil(3 - cnt)), y0 = sy + p2 * .55, y1 = H * (wide ? .89 : .84), z = 1 + .2 * (1 - smooth(((cnt % 1)) * 3)); edge(String(n), W / 2, (y0 + y1) / 2, Math.min(W * .24, H * .17, (y1 - y0) * 1.05) * z, 'rgb(255,255,255)'); }
      // 누가 해요
      const L = M.A ? R.filter(r => M.A.includes(r.key)) : null, wy = H * (wide ? .94 : .88), px = Math.min(H * .05, W * .055), lim = W * .94;
      if (L) { if (why) { let z = px * 1.25; const ws = () => { g.font = `800 ${z}px ${NUM}`; return L.map(r => g.measureText(r.key).width + z * 2); }, sum = q2 => q2.reduce((x, y) => x + y, 0) + z * .5 * (L.length - 1); if (sum(ws()) > lim) z *= lim / sum(ws()); const q2 = ws(); let x = W / 2 - sum(q2) / 2; L.forEach((r, i) => { const c = ROLES[r.role].c; g.fillStyle = rgb(c); rr(g, x, wy - z * .8, q2[i], z * 1.6, z * .8); g.fill(); A.emblem(g, ROLES[r.role].id, x + z * .85, wy, z * .46, 'rgb(10,10,22)'); txt(r.key, x + z * 1.5, wy + z * .05, z, 'rgb(10,10,22)', 'left', `800 ${z}px ${NUM}`); x += q2[i] + z * .5; }); } }
      else if (m.k === 'swap' && R.length > 1) edge(LG && !B && LG.i ? '지금은 천천히' : '내 이름이 있는 쪽이 내 팀이에요', W / 2, wy, px, LG && !B && LG.i ? SKYB : 'rgb(206,214,240)', 'center', lim);
      else if (!B && LG.i) edge('지금은 천천히', W / 2, wy, px, SKYB); else edge(R.length > 1 ? '모두 함께' : R[0] ? R[0].key : '', W / 2, wy, px, 'rgb(190,214,255)'); g.globalAlpha = 1;
    }
    /** 그림 속 게이지: 꽉 차면 노랗게 빛나고, 너무 빠르면 넘쳐요 */
    function tank(k, x, y, w, h, v) { const full = v >= .99, over = v > 1.05; if (full && !over) { k.fillStyle = `rgba(255,226,110,${.35 + .1 * Math.sin(t * 7)})`; rr(k, x - .3, y - .3, w + .6, h + .6, h / 2 + .3); k.fill(); } if (over) { k.fillStyle = SKYB; rr(k, x + w - .6, y + h * .14, 1.5, h * .72, .4); k.fill(); } rr(k, x, y, w, h, h / 2); k.fillStyle = 'rgb(40,43,72)'; k.fill(); k.save(); rr(k, x, y, w, h, h / 2); k.clip(); k.fillStyle = over ? SKYB : full ? YEL : 'rgb(240,240,250)'; k.fillRect(x, y, w * Math.min(1, v), h); k.restore(); k.lineWidth = .1; k.strokeStyle = 'rgb(255,255,255)'; rr(k, x, y, w, h, h / 2); k.stroke(); txt(over ? '너무 빨라요' : full ? '100%' : `${Math.round(v * 20) * 5}%`, x + w / 2, y + h * .54, h * .6, over || full ? 'rgb(12,12,26)' : v > .6 ? 'rgb(12,12,26)' : 'rgb(255,255,255)', 'center', `800 ${h * .6}px ${NOTO}`, 0, k); }
    /** 미션 그림 (가운데가 0, 대략 가로 ±5, 세로 ±3) */
    function pic(k, m) {
      const H1 = (x, y, z, o) => { k.save(); k.translate(x, y); k.scale(z, z); const r = R[(o && o.i || 0) % Math.max(1, R.length)] || { look: D.base(0), role: 0, h: 1 }; A.hero(k, Object.assign({ look: r.look, bike: r.bike, role: r.role, h: r.h, ph: t * (o && o.sp || 8), wh: t * 12, t, k: .7 }, o)); k.restore(); }, big1 = (x, y, z, o) => { k.save(); k.translate(x, y); k.scale(z, z); giant(k, Object.assign({ t, hp: B ? B.hp : 1 }, o)); k.restore(); }, K = m.k, line = y => { k.strokeStyle = 'rgba(255,255,255,.35)'; k.lineWidth = .08; k.beginPath(); k.moveTo(-5.2, y); k.lineTo(5.2, y); k.stroke(); };
      if (K === 'hold') { line(2.1); H1(-.1, 2.1, 1.9, { sp: 4, k: .2 }); for (let i = 0; i < 3; i++) { const u = (t * .6 + i / 3) % 1; k.globalAlpha *= 1 - u; k.strokeStyle = 'rgb(255,170,80)'; k.lineWidth = .14; k.beginPath(); for (let j = 0; j < 9; j++) { const y = -1.6 - u * 1.2 - j * .12; k[j ? 'lineTo' : 'moveTo'](-.9 + i * .9 + Math.sin(j * .9 + t * 3) * .12, y); } k.stroke(); k.globalAlpha /= Math.max(.001, 1 - u); } }
      else if (K === 'band') { line(2.5); const u = (t * .35) % 1, v = u < .3 ? .55 + 1.5 * u : u > .8 ? 1.12 : 1; tank(k, -3.6, -2.5, 6.4, 1.5, v); H1(0, 2.5, 1.6, { sp: v > 1.05 ? 15 : v < .98 ? 5 : 9, k: .5, glow: v >= .99 && v < 1.05 ? 1 : 0 }); }
      else if (K === 'pulse') { line(2.3); const u = (t * .55) % 1, j = clamp((u - .3) / .45, 0, 1), y = 4 * 2.3 * j * (1 - j); k.save(); k.translate(mix(5, -5.4, u), 1.75); k.scale(1.3, 1.3); missile(k, .62, -t); k.restore(); k.save(); k.translate(-.2, 2.3 - y); k.rotate(j > 0 && j < 1 ? mix(-.35, .25, j) : 0); k.scale(1.8, 1.8); k.translate(0, 0); const r = R[0] || { look: D.base(0), role: 0 }; A.hero(k, { look: r.look, role: r.role, h: r.h, ph: t * 11, wh: t * 14, t, k: 1, air: y > .2 }); k.restore(); }
      else if (K === 'sneak') { line(2.3); big1(2.2, 2.3, .82, { t: t * .4, sleep: 1 }); for (let i = 0; i < 3; i++) { const u = (t * .4 + i / 3) % 1; k.globalAlpha *= 1 - u; edge('Z', 3.4 + u * 1.3, -1.9 - u * 1.1, .7 + u * .5, 'rgb(214,220,255)', 'center', 0, k); k.globalAlpha /= Math.max(.001, 1 - u); } H1(-3 + Math.sin(t * .6) * .5, 2.3, 1.35, { sp: 2.6, k: .05 }); edge('쉿!', -3, -1.35, 1.05, SKYB, 'center', 0, k); }
      else if (K === 'save') { line(2.3); const ca = R.filter(r => B && B.cages.includes(r.key)).slice(0, 4); k.save(); k.translate(2.5, .6); A.cage(k, 4.6, 3.1, 0); ca.forEach((r, i) => { k.save(); k.translate(-1.55 + (i % 2) * 2.2 + .35, i < 2 ? -.2 : -1.6); k.scale(.82, .82); A.hero(k, { look: r.look, role: r.role, h: r.h, ph: t * 2, wh: t, t, k: .1 }); k.restore(); }); A.cage(k, 4.6, 3.1, 1); k.restore(); (M.A || []).forEach((key, i) => H1(-4.1 + i * 1.6, 2.3 - i * .12, 1.15, { i: R.findIndex(r => r.key === key), sp: 11, k: 1, glow: .8 })); k.save(); k.translate(4.7, -2.3); k.scale(1.1, 1.1); A.minion(k, { t }); k.restore(); }
      else if (K === 'tug') { line(2.3); const x = Math.sin(t * 2) * .35; for (const [w, c] of [[.3, 'rgb(20,16,30)'], [.18, 'rgb(236,196,120)']]) { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); k.moveTo(-4.8 + x, .9); k.lineTo(2 + x, .2); k.stroke(); } big1(3.2 + x, 2.3, .8, {}); for (let i = 0; i < 3; i++) H1(-3.9 + i * 1.6 + x, 2.3, 1.2, { i, sp: 11, k: .9 }); }
      else if (K === 'lights') { line(2.5); const u = (t * .45) % 1, on = u < .5, v = on ? clamp(.3 + u * 3, 0, 1) : clamp(1 - (u - .5) * 4, .12, 1); tank(k, -3.6, -2.5, 7.2, 1.5, v); H1(0, 2.5, 1.6, { sp: on ? 14 : 3, k: on ? 1 : .1, glow: v >= .99 ? 1 : 0 }); }
      else if (K === 'swap') { line(2.5); const sd = (t * .5) % 1 < .5 ? 0 : 1; for (const s of [0, 1]) { const x = s ? 2.5 : -2.5; sunmoon(k, x, -1.6, .9, s, sd === s); H1(x, 2.5, 1.5, { i: s, sp: sd === s ? 12 : 2.5, k: sd === s ? 1 : .1, glow: sd === s ? 1 : 0 }); } }
      else if (K === 'blast') { const n = Math.min(6, Math.max(3, R.length)); for (let i = 0; i < n; i++) { const r = R[i % Math.max(1, R.length)] || { role: i }, a = i * TAU / n + t * .7, c = ROLES[r.role].c, x = Math.cos(a) * 3.6, y = Math.sin(a) * 2.3; k.strokeStyle = rgb(c, .75); k.lineWidth = .22; k.lineCap = 'round'; k.beginPath(); k.moveTo(x, y); k.lineTo(x * .25, y * .25); k.stroke(); A.emblem(k, ROLES[r.role].id, x, y, .6, rgb(c)); } const z = 1.25 + .18 * Math.sin(t * 9), gr = k.createRadialGradient(0, 0, 0, 0, 0, z * 2); gr.addColorStop(0, 'rgba(255,61,154,.9)'); gr.addColorStop(1, 'rgba(255,61,154,0)'); k.fillStyle = gr; k.fillRect(-3, -3, 6, 6); circ(k, 0, 0, z); k.fillStyle = 'rgb(255,214,236)'; k.fill(); A.emblem(k, 'bolt', 0, 0, .95, PINK); }
      else { const v = clamp(.45 + .8 * ((t * .35) % 1), 0, 1); tank(k, -3.8, -2.6, 7.6, 1.5, v); line(2.4); for (let i = 0; i < Math.min(3, Math.max(1, R.length)); i++) H1((i - (Math.min(3, Math.max(1, R.length)) - 1) / 2) * 2.3, 2.4, 1.4, { i, sp: 12, k: 1, glow: v >= .99 ? 1 : 0 }); }
    }

    // ---------- 이야기 ----------
    function story(cuts, done) { Q = { cuts, i: 0, T: 0, done }; ST.hidden = false; size(); say(); }
    function say() { Q.T = 0; ST.querySelector('p').textContent = ''; Q.shown = -1; const last = Q.i === Q.cuts.length - 1; ST.querySelector('.kgP').textContent = last ? '시작' : '다음'; if (last && Q.cuts !== PROLOGUE && !(th && Q.cuts === th.intro)) ST.querySelector('.kgP').textContent = '끝'; q('.kgSk').hidden = last; }
    const endStory = () => { const d = Q && Q.done; Q = null; ST.hidden = true; if (d) d(); };
    ST.querySelector('.kgP').onclick = () => { if (!Q) return; const full = Q.cuts[Q.i].t.length; if (Q.shown < full && Q.T < full * .05) { Q.T = 99; return; } if (++Q.i >= Q.cuts.length) endStory(); else say(); }; q('.kgSk').onclick = endStory;
    function storyDraw() {
      const k = sc.getContext('2d'), c = Q.cuts[Q.i], T = Q.T; k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, W, H); const wide = W > H, s = Math.min(W / (wide ? 15 : 8.6), H / (wide ? 9.4 : 15)), gy = H * (wide ? .66 : .58), L = R.length ? R : [0, 1, 2, 3, 4].map(i => ({ look: D.base(i), role: i, h: 1, key: '' })), VV = (sky, bridge) => ({ W, H, S: s, G: gy, cam: 3 + T * .25, t, sky, amp: .5, bridge });
      const put = (x, y, z, f) => { k.save(); k.translate(x, y); k.scale(z, z); f(k); k.restore(); }, bk = wide && th && th.top ? 5.3 / (th.top + .6) : 1, row = (o, n0) => { const n = Math.min(L.length, n0 || 11), gap = Math.min(s * 1.55, (W * .86) / n); for (let i = n - 1; i >= 0; i--) { const x = W / 2 + (i - (n - 1) / 2) * gap, b = i % 2, r = L[i]; put(x, gy + s * (.35 + b * .45), s * (o.z || 1) * (n > 7 ? .9 : 1.1), q2 => A.hero(q2, Object.assign({ look: r.look, role: r.role, h: r.h, ph: o.ride ? t * 9 + i : i, wh: o.ride ? t * 12 : 0, t: t + i * .3, k: .55 }, o))); } };
      if (c.a === 'world' || c.a === 'next' || c.a === 'key0') { const LL = PLACES.filter(p => p.r === place.r); if (c.a === 'next') worldDraw(k, LL.map(p => p.land), LL.indexOf(place) + 1, false); else worldDraw(k, REGIONS.map(r => r.name), 0, c.a === 'world'); }
      else if (c.a === 'king') { A.scenery(k, VV('night', 0)); k.fillStyle = 'rgba(40,6,70,.45)'; k.fillRect(0, 0, W, H); const u = smooth(T / 1.2); for (let i = 0; i < 7; i++) { const a = i * .9 + t * .2; k.strokeStyle = 'rgba(190,110,255,.4)'; k.lineWidth = s * .08; k.beginPath(); k.moveTo(W / 2, gy - s * 3); k.lineTo(W / 2 + Math.cos(a) * W, gy - s * 3 + Math.sin(a) * W); k.stroke(); } put(W / 2, gy + s * .6, s * 1.25 * (.7 + .3 * u), q2 => A.lockKing(q2, { t })); for (let i = 0; i < 6; i++) { const u2 = smooth(T * .8 - i * .15), x = W * (.1 + .16 * i), y = mix(-s, gy + s * (.6 + .5 * (i % 2)), u2); put(x, y, s, q2 => A.lock(q2, .42, [150, 70, 220])); } }
      else if (c.a === 'ride') { const v = VV(c.sky || 'day'); v.cam = 3 + T * 3.2; A.scenery(k, v); A.track(k, Object.assign(v, { amp: 0 })); k.save(); k.translate((1 - smooth(T / 1.4)) * -W * .6, 0); row({ ride: 1 }); k.restore(); A.weather(k, v, 0); edge(place.name, W / 2, H * (wide ? .14 : .17), Math.min(W * .1, H * .13), 'rgb(255,255,255)', 'center', W * .92, k); edge(place.land, W / 2, H * (wide ? .25 : .245), Math.min(W * .05, H * .05), 'rgb(206,214,240)', 'center', W * .8, k); }
      else if (c.a === 'sail') worldDraw(k, REGIONS.map(r => r.name), REGIONS.findIndex(r => r.id === place.r) + 1, false);
      else if (c.a === 'whole') { const v = VV('dawn'); A.scenery(k, v); k.fillStyle = 'rgba(20,16,60,.55)'; k.fillRect(0, 0, W, H); const y = gy - s * (wide ? 2.35 : 2.4), LL = PLACES.filter(p => p.r === place.r), n = LL.length, u = smooth((T - .5) / 1.3), fl = clamp(1 - Math.abs(T - 1.9) * 2, 0, 1), rad = s * (3.2 + 2.2 * u), gr = k.createRadialGradient(W / 2, y, 0, W / 2, y, rad); gr.addColorStop(0, `rgba(255,230,120,${.25 + .7 * u})`); gr.addColorStop(1, 'rgba(255,230,120,0)'); k.fillStyle = gr; k.fillRect(W / 2 - rad, y - rad, rad * 2, rad * 2); for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + t * .15; k.fillStyle = `rgba(255,236,170,${.2 * u})`; k.beginPath(); k.moveTo(W / 2, y); k.lineTo(W / 2 + Math.cos(a) * s * 9, y + Math.sin(a) * s * 9); k.lineTo(W / 2 + Math.cos(a + .14) * s * 9, y + Math.sin(a + .14) * s * 9); k.fill(); } if (u < 1) for (let i = 0; i < n; i++) { const a = i * TAU / Math.max(2, n) - 1.57 + u * 3, d = s * 2.5 * (1 - u); k.globalAlpha = 1 - u * .6; put(W / 2 + Math.cos(a) * d, y + Math.sin(a) * d, s * .7, q2 => { q2.rotate(u * 6); A.key(q2, 1, [255, 206, 60]); }); k.globalAlpha = 1; } if (u > .6) put(W / 2, y + s * .12 * Math.sin(t * 2), s * (wide ? 1.9 : 2.1) * smooth((u - .6) / .4), q2 => { q2.scale(Math.cos(t * 1.2) * .2 + .8, 1); A.key(q2, 1, [255, 214, 90]); }); if (fl > 0) { k.fillStyle = `rgba(255,255,255,${fl * .8})`; k.fillRect(0, 0, W, H); } row({ glow: .2 }, wide ? 11 : 6); edge(`${REGIONS.find(r => r.id === place.r).name} 대륙 열쇠`.replace('국내 대륙', '첫 번째 대륙'), W / 2, H * (wide ? .12 : .14), Math.min(W * .085, H * .11), 'rgb(255,214,110)', 'center', W * .92, k); }
      else if (c.a === 'boss') { const v = VV('boss'); A.scenery(k, v); A.track(k, v); put(W * .5, gy + s * .5, s * 1.2 * bk, q2 => giant(q2, { t, hp: 1, roar: .5 + .5 * Math.sin(t * 3) }));}
      else if (c.a === 'team') { const v = VV('dawn'); A.scenery(k, v); const u = smooth(T / .8); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * .08; k.fillStyle = 'rgba(255,255,255,.16)'; k.beginPath(); k.moveTo(W / 2, gy); k.lineTo(W / 2 + Math.cos(a) * W * 1.2, gy + Math.sin(a) * W * 1.2); k.lineTo(W / 2 + Math.cos(a + .2) * W * 1.2, gy + Math.sin(a + .2) * W * 1.2); k.fill(); } A.track(k, Object.assign(v, { amp: 0 })); k.save(); k.translate((1 - u) * -W * .5, 0); row({ glow: .35, ride: 1 }); k.restore(); edge('모글 수호대', W / 2, H * (wide ? .16 : .2), Math.min(W * .14, H * .17), PINK, 'center', W * .92, k); }
      else if (c.a === 'crack') { const v = VV('boss'); A.scenery(k, v); A.track(k, v); const u = smooth(T / 1.6); put(W / 2, gy + s * .5, s * 1.25 * bk, q2 => giant(q2, { t, hp: .05, good: u * .48, stun: u < .5 })); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, d = s * (1 + 5 * u); k.strokeStyle = `rgba(255,240,180,${.9 * (1 - u * .6)})`; k.lineWidth = s * .12; k.lineCap = 'round'; k.beginPath(); k.moveTo(W / 2 + Math.cos(a) * d * .5, gy - s * 2 + Math.sin(a) * d * .5); k.lineTo(W / 2 + Math.cos(a) * d, gy - s * 2 + Math.sin(a) * d); k.stroke(); } for (const sd of [-1, 1]) put(W / 2 + sd * s * 2.6 * u, gy - s * 2.2 + s * 2.2 * u * u, s, q2 => { q2.rotate(sd * u * 2); q2.beginPath(); q2.rect(sd > 0 ? 0 : -1, -1.5, 1, 3); q2.clip(); A.lock(q2, .6, [140, 60, 210]); }); }
      else if (c.a === 'guards') {   // 깨어난 수호자들: 한 번 그려 둔 그림을 살짝 움직여요 (느린 기기도 가볍게)
        const v = VV('dawn'); A.scenery(k, v); A.track(k, Object.assign(v, { amp: 0 })); const ids = ['gc', 'rt', 'id', 'us', 'pr', 'rj', 'pm', 'yy'].filter(x => Wd.has(x)), cols = wide ? ids.length : 4, z = s * (wide ? .47 : .44), P2 = Q.pic = Q.pic && Q.pic.s === s ? Q.pic : { s, L: {} }, w = Math.ceil(z * 8.4 * dpr), h = Math.ceil(z * 9 * dpr); const todo = ids.find(x => !P2.L[x]);
        if (todo) { const e = P2.L[todo] = document.createElement('canvas'), q2 = e.getContext('2d'); e.width = w; e.height = h; q2.setTransform(z * dpr, 0, 0, z * dpr, w / 2, h - z * .6 * dpr); const now = A.now.th; A.now.th = Wd.T[todo] || null; Wd.boss(q2, todo, { t: 1, good: 1, hp: 1 }); A.now.th = now; }
        for (let j = ids.length - 1; j >= 0; j--) { const e = P2.L[ids[j]]; if (!e) continue; const rw = Math.floor(j / cols), n = Math.min(cols, ids.length - rw * cols), x = W / 2 + (j % cols - (n - 1) / 2) * Math.min(s * (wide ? 1.95 : 2.05), W * .92 / cols), y = gy - s * (.15 + rw * 2.9 + (wide ? .28 * (j % 2) : 0)), u = smooth(T * 1.6 - j * .14); k.globalAlpha = u; k.drawImage(e, x - w / dpr / 2, y - h / dpr + z * .6 - s * .05 * Math.sin(t * 1.6 + j) + (1 - u) * s * .4, w / dpr, h / dpr); } k.globalAlpha = 1; row({ glow: .2 }); }
      else if (c.a === 'awake') { const v = VV('day'); A.scenery(k, v); A.track(k, v); put(W * (wide ? .66 : .6), gy + s * .5, s * 1.15 * bk, q2 => giant(q2, { t, good: 1, hp: 1 })); const n = Math.min(L.length, wide ? 5 : 3); for (let i = 0; i < n; i++) put(W * (wide ? .08 : .1) + i * s * (wide ? 1.4 : 1.25), gy + s * (.35 + (i % 2) * .4), s, q2 => A.hero(q2, { look: L[i].look, role: L[i].role, h: L[i].h, ph: i, wh: 0, t: t + i, k: .3 })); }
      else if (c.a === 'key') { const v = VV('dawn'); A.scenery(k, v); k.fillStyle = 'rgba(20,16,60,.5)'; k.fillRect(0, 0, W, H); const up = wide ? s * .95 : 0, y = gy - up - s * (2.5 + .2 * Math.sin(t * 2)), rad = s * 3.4, gr = k.createRadialGradient(W / 2, y, 0, W / 2, y, rad); gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); k.fillStyle = gr; k.fillRect(W / 2 - rad, y - rad, rad * 2, rad * 2); put(W / 2, y, s * 1.5, q2 => { q2.scale(Math.cos(t * 1.4) * .25 + .75, 1); A.key(q2, 1, [255, 206, 60]); }); const LL = PLACES.filter(p => p.r === place.r), n = LL.length, at = LL.indexOf(place), gap = Math.min(s * 1.25, W * .88 / n); for (let i = 0; i < n; i++) put(W / 2 + (i - (n - 1) / 2) * gap, gy - up + s * .15, Math.min(gap * .36, s * .42), q2 => A.key(q2, 1, i > at ? [62, 66, 98] : [255, 206, 60])); }
      const full = Math.min(c.t.length, Math.floor(T / .045)); if (full !== Q.shown) { Q.shown = full; ST.querySelector('p').innerHTML = `${esc(c.t.slice(0, full))}<span style="opacity:0">${esc(c.t.slice(full))}</span>`; }
    }
    /** 밤하늘 위 원정 지도. N: 이름들(대륙 또는 그 대륙의 경기장), open: 되찾은 곳 수, all: 모두 켜진 옛날 모습 */
    function worldDraw(k, N, open, all) {
      const n = N.length, n1 = Math.max(1, n - 1), rows = Math.ceil(n / 3);
      const wide = W > H, gr = k.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, all ? 'rgb(22,46,96)' : 'rgb(8,9,26)'); gr.addColorStop(1, all ? 'rgb(226,140,110)' : 'rgb(44,30,84)'); k.fillStyle = gr; k.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { k.fillStyle = `rgba(255,255,255,${.15 + .5 * A.rnd(i + 3) * (.6 + .4 * Math.sin(t * 2 + i))})`; k.fillRect(A.rnd(i) * W, A.rnd(i + 50) * H * .8, 1.6, 1.6); }
      // 지구의 둥근 가장자리와 경도·위도 줄
      const cx = W * .5, rad = Math.max(W, H) * (wide ? .95 : .8), cy = H * (wide ? .3 : .22) + rad, z = Math.min(W * (wide ? .034 : .078), H * .055) * clamp(1.5 - n * .05, 1, 1.35); k.save(); circ(k, cx, cy, rad); const sea = k.createRadialGradient(cx, cy - rad * .8, 0, cx, cy, rad); sea.addColorStop(0, all ? 'rgb(66,120,170)' : 'rgb(26,34,82)'); sea.addColorStop(1, all ? 'rgb(28,62,120)' : 'rgb(12,14,42)'); k.fillStyle = sea; k.fill(); k.clip(); k.strokeStyle = 'rgba(150,190,255,.13)'; k.lineWidth = 1.5; for (let i = -7; i <= 7; i++) { k.beginPath(); k.ellipse(cx, cy, Math.abs(i) / 7 * rad, rad, 0, Math.PI, TAU); k.stroke(); } for (let i = 1; i < 9; i++) { k.beginPath(); k.ellipse(cx, cy - rad * .9 + i * rad * .2, rad * Math.sqrt(1 - Math.pow(.9 - i * .2, 2)) || 1, rad * .07, 0, 0, TAU); k.stroke(); } k.restore();
      k.lineWidth = z * .12; k.strokeStyle = all ? 'rgba(255,220,180,.8)' : 'rgba(120,150,255,.55)'; k.beginPath(); k.arc(cx, cy, rad, Math.PI * 1.05, Math.PI * 1.95); k.stroke();
      const P = N.map((p, i) => wide ? [W * (.08 + .84 * i / n1), H * (.36 + .1 * Math.sin(i * 1.25 + .6))] : [W * (.5 + .3 * (Math.floor(i / 3) % 2 ? 1 - i % 3 : i % 3 - 1)), H * ((rows > 1 ? .63 - .47 * Math.floor(i / 3) / (rows - 1) : .42) - .03 * (i % 3))]);
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], lit = all || i <= open; k.setLineDash(lit ? [] : [z * .22, z * .26]); k.strokeStyle = lit ? 'rgb(255,206,92)' : 'rgba(190,200,240,.5)'; k.lineWidth = z * (lit ? .13 : .08); k.beginPath(); k.moveTo(a[0], a[1]); k.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - z * .9, b[0], b[1]); k.stroke(); } k.setLineDash([]);
      P.forEach((p, i) => { const fl = all || i < open, nx = !all && i === open, c = nx ? [255, 61, 154] : fl ? [240, 180, 60] : [70, 76, 116]; k.save(); k.translate(p[0], p[1]); if (fl || nx) { const q2 = k.createRadialGradient(0, 0, 0, 0, 0, z * 2.1); q2.addColorStop(0, rgb(c, .6)); q2.addColorStop(1, rgb(c, 0)); k.fillStyle = q2; k.fillRect(-z * 2.1, -z * 2.1, z * 4.2, z * 4.2); } k.scale(z, z); const hex = []; for (let q2 = 0; q2 < 6; q2++) { const a = q2 * TAU / 6 + TAU / 12; hex.push(Math.cos(a) * .9, Math.sin(a) * .9); } A.chunk(k, hex, c, { hi: .5, in: .78 });
        if (fl || nx) { k.strokeStyle = 'rgb(20,14,26)'; k.lineWidth = .15; k.lineCap = k.lineJoin = 'round'; k.beginPath(); k.moveTo(-.55, .22); for (let q2 = 0; q2 < 3; q2++) { k.quadraticCurveTo(-.55 + q2 * .37 + .18, -.55 + q2 * .05, -.55 + (q2 + 1) * .37, .22); } k.stroke(); } else A.lock(k, .44, [120, 112, 176]); k.restore(); edge(N[i], p[0], p[1] + z * 1.42, z * .5, fl || nx ? 'rgb(255,255,255)' : 'rgb(176,182,214)', 'center', 0, k); });
    }

    // ---------- 지도 ----------
    const nodeAt = (i, w, h) => { const [x, y] = nodeAt0(i, w, h); return [th && at(place) % 2 ? w - x : x, y]; }, nodeAt0 = (i, w, h) => { const wide = w > h * 1.15 && w >= 480, tiny = h < 330, cols = wide ? 5 : 3, row = Math.floor(i / cols), c = i % cols, rows = Math.ceil(10 / cols), fx = row % 2 ? cols - 1 - c : c; if (i === 9 && !wide) return [w * .5, h < 500 ? h - (tiny ? 43 : h < 370 ? 48 : 56) : Math.min(h * .88, h - 84)]; return [w * (wide ? .11 + fx * .195 : .18 + fx * .32), h * (wide ? .27 + row * .44 : .12 + row * (.76 / (rows - .6)))+ (wide ? (fx % 2 ? h * .05 : -h * .03) : (fx === 1 ? h * (tiny ? -.03 : .025) : 0))]; };
    function map() {
      mode = 'map'; MP.hidden = false; PL.hidden = true; RS.hidden = true; M = B = LG = SB = null; pull(); levels(); const boss0 = !!(opt.admin && opt.admin()); q('.kgTop h2').innerHTML = `${opt.exit ? '<button type="button" class="kgBk">‹ 단체 화면</button>' : ''}${esc(place.name)}<small>${esc(place.land)} · 우리 팀 ${prog.done}/9</small>${boss0 || opt.login ? `<button type="button" class="kgAd${boss0 ? '' : ' lo'}">난이도 조절</button>` : ''}`; if (opt.exit) q('.kgBk').onclick = opt.exit; if (boss0 || opt.login) q('.kgAd').onclick = async () => { if (opt.admin()) tuner(place.id); else { const ok = await opt.login(); if (ok && mode === 'map') { map(); tuner(place.id); } } }; q('.kgW').innerHTML = REGIONS.map(r => { const L = PLACES.filter(p => p.r === r.id), at = L.indexOf(place); return `<button type="button" data-r="${r.id}" class="${at < 0 ? '' : 'on'}">${esc(r.name)} ${at < 0 ? L.length + '곳' : `${at + 1}/${L.length}`}</button>`; }).join('');
      root.querySelectorAll('.kgW button').forEach(b => b.onclick = () => region(b.dataset.r));
      const a = q('.kgA'), c = q('.kgC'), s0 = sel; a.querySelectorAll('button').forEach(b => b.remove()); c.style.minHeight = ''; let ch = 0; for (let i = 0; i < 10; i++) { card(i); ch = Math.max(ch, c.offsetHeight); } sel = s0; c.style.minHeight = ch + 'px';   // 아래 칸을 가장 긴 글에 맞춰 두면 고를 때마다 지도가 움직이지 않아요
      const r = a.getBoundingClientRect(), now = Math.min(prog.done, 9); a.classList.toggle('sm', r.height < 500 && (r.width < 480 || r.width <= r.height * 1.15)); a.classList.toggle('xs', r.height < 370); a.classList.toggle('tn', r.height < 330); a.classList.toggle('ns', r.height < 400);   // 작은 폰: 이름이 아랫줄 동그라미에 안 가리게 작게
      for (let i = 0; i < 10; i++) { const b = document.createElement('button'), [x, y] = nodeAt(i, r.width, r.height), boss = i === 9, tight = r.width > r.height * 1.15 && r.width >= 480 && r.width < 960; b.type = 'button'; b.className = 'kgN' + (boss ? ' boss' : '') + (i < prog.done || (boss && prog.won) ? ' ok' : i === now ? ' now' : ''); b.style.left = x + 'px'; b.style.top = y + 'px'; b.innerHTML = `${boss ? '보스' : i + 1}<i>${boss ? tight && kind(place) || esc(place.boss) : (i < prog.done ? stars((prog.stars || [])[i]) : '') + esc(STG[i].name)}</i>${boss && kind(place) && !tight ? `<u${x > r.width * .6 ? ' class="l"' : ''}>${kind(place)}</u>` : ''}`; b.onclick = () => card(i); a.appendChild(b); }
      mapDraw(r.width, r.height); card(sel == null ? now : sel);
    }
    /** 해 질 녘 갑천누리길: 강, 둔치 */
    function gapcheon(k, w, h, mn) {
      const gr = k.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgb(58,74,62)'); gr.addColorStop(.55, 'rgb(36,54,54)'); gr.addColorStop(1, 'rgb(22,34,46)'); k.fillStyle = gr; k.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { k.strokeStyle = 'rgba(190,214,180,.07)'; k.lineWidth = 1.5; k.beginPath(); for (let x = -10; x <= w + 10; x += 14) { const y = h * (i * .13 - .05) + Math.sin(x / w * 5 + i * .7) * h * .05; k[x > -10 ? 'lineTo' : 'moveTo'](x, y); } k.stroke(); }
      for (let i = 0; i < 46; i++) { const x = A.rnd(i) * w, y = A.rnd(i + 200) * h * .86, r = mn * (.012 + .016 * A.rnd(i + 9)); k.fillStyle = 'rgba(0,0,0,.28)'; circ(k, x + r * .5, y + r * .5, r); k.fill(); k.fillStyle = i % 2 ? 'rgb(52,82,62)' : 'rgb(44,70,58)'; circ(k, x, y, r); k.fill(); k.fillStyle = 'rgba(150,186,130,.22)'; circ(k, x - r * .25, y - r * .25, r * .55); k.fill(); }
      const river = () => { k.beginPath(); k.moveTo(-20, h * 1.02); k.bezierCurveTo(w * .3, h * .94, w * .6, h * 1.1, w + 20, h * .99); }; for (const [q2, c] of [[.19, 'rgb(74,78,70)'], [.15, 'rgb(34,66,96)'], [.1, 'rgb(44,86,120)']]) { river(); k.strokeStyle = c; k.lineWidth = h * q2; k.stroke(); } k.strokeStyle = 'rgba(255,196,150,.35)'; k.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const x = w * A.rnd(i + 70), y = h * (.96 + .04 * A.rnd(i + 90)); k.beginPath(); k.moveTo(x, y); k.lineTo(x + 12 + 22 * A.rnd(i), y); k.stroke(); }
    }
    /** 머리 위 다리 */
    function overBridge(k, w, h, mn) {
      k.save(); k.translate(w * .5, h * .5); k.rotate(w > h ? -.5 : -.32); const bw = mn * .15; k.fillStyle = 'rgba(0,0,0,.34)'; k.fillRect(-w - h, bw * .3, (w + h) * 2, bw); k.fillStyle = 'rgb(92,98,114)'; k.fillRect(-w - h, -bw / 2, (w + h) * 2, bw); k.fillStyle = 'rgb(66,71,86)'; k.fillRect(-w - h, -bw * .38, (w + h) * 2, bw * .76); k.fillStyle = 'rgb(150,156,172)'; for (const y of [-.5, .44]) k.fillRect(-w - h, y * bw, (w + h) * 2, bw * .06); k.strokeStyle = 'rgba(255,214,120,.75)'; k.lineWidth = bw * .035; k.setLineDash([bw * .4, bw * .4]); k.beginPath(); k.moveTo(-w - h, 0); k.lineTo(w + h, 0); k.stroke(); k.restore(); k.setLineDash([]);
    }
    /** 하늘에서 내려다본 경기장: 바탕(곳마다 다름) 위에 트랙을 그려요 */
    function mapDraw(w, h) {
      if (w < 2) return; const d = Math.min(window.devicePixelRatio || 1, 2), k = mc.getContext('2d'), mn = Math.min(w, h); mc.width = w * d; mc.height = h * d; k.setTransform(d, 0, 0, d, 0, 0); if (th && th.map) { const n = Wd.mapKit(k, w, h); k.save(); k.lineCap = 'butt'; th.map(n); k.restore(); } else gapcheon(k, w, h, mn);
      const P = []; for (let i = 0; i < 10; i++) P.push(nodeAt(i, w, h)); const lw = mn * .085; const path = () => { k.beginPath(); k.moveTo(P[0][0] + (P[1][0] < P[0][0] ? lw : -lw), P[0][1]); k.lineTo(P[0][0], P[0][1]); for (let i = 1; i < 10; i++) { const a = P[i - 1], b = P[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = Math.abs(a[0] - b[0]) < 6; if (turn) { const sd = a[0] > w / 2 ? 1 : -1; k.bezierCurveTo(a[0] + sd * lw * 1.5, a[1], b[0] + sd * lw * 1.5, b[1], b[0], b[1]); } else { k.quadraticCurveTo(m[0], m[1] + (i % 2 ? lw * .8 : -lw * .8), b[0], b[1]); } } }; k.lineCap = k.lineJoin = 'round';
      k.save(); k.translate(lw * .12, lw * .2); path(); k.strokeStyle = 'rgba(0,0,0,.4)'; k.lineWidth = lw * 1.3; k.stroke(); k.restore(); for (const [q2, c] of th ? [[1.22, rgb(mixC(th.tr.wall || [150, 120, 92], [255, 255, 255], .25))], [1.08, rgb(mixC(th.tr.road, [0, 0, 0], .35))], [.84, rgb(th.tr.road)]] : [[1.2, 'rgb(150,156,168)'], [1.08, 'rgb(28,30,40)'], [.8, 'rgb(44,47,60)']]) { path(); k.strokeStyle = c; k.lineWidth = lw * q2; k.stroke(); } path(); k.setLineDash([lw * .1, lw * .62]); k.lineCap = 'butt'; k.strokeStyle = 'rgba(210,218,240,.16)'; k.lineWidth = lw * .78; k.stroke(); k.setLineDash([]);
      if (!th) overBridge(k, w, h, mn);
      const vg = k.createRadialGradient(w / 2, h * .45, mn * .3, w / 2, h * .45, Math.max(w, h) * .75); vg.addColorStop(0, 'rgba(8,8,24,0)'); vg.addColorStop(1, 'rgba(8,8,24,.6)'); k.fillStyle = vg; k.fillRect(0, 0, w, h);
    }
    const dots = n => '●'.repeat(n) + '○'.repeat(3 - n), pay = k => place.pay[k];
    const stars = n => `<s class="kgS">${'★'.repeat(n || 0)}<u>${'☆'.repeat(3 - (n || 0))}</u></s>`;
    /** 보스 종류 한마디: 지도와 목록에서 바로 보여요 */
    const kind = p => timed(p) ? `${lenT(Math.round(levelOf(p).lim * 60))} 안에 잡기` : ivOn(p) ? CH.LIST[p.id] && ivAll().chase > CH.SET.off ? '뒤에서 쫓아와요' : '빠르게와 쉬기' : '';
    let cs = ''; const crew = () => `${solo} ${kids()} ${!!R.length}`;   // 센서가 붙거나 끊기면 아래 칸을 바로 고쳐요
    function card(i) {
      sel = i; root.querySelectorAll('.kgN').forEach((b, j) => b.classList.toggle('sel', j === i)); const c = q('.kgC'), n = kids(), full = !solo && n >= (i === 9 ? BMIN : MIN), lock = i > prog.done, who = `<span class="tg">${n ? `${solo ? '어른' : '아이'} ${n}명 ${full ? '도전' : '연습'}` : '아직 아무도 없어요'}</span>`; cs = crew();
      const sub = lock ? `<p><em>${i === 9 ? '아홉 스테이지를 깨면' : '앞 스테이지를 깨면'} 열려요</em></p>` : !n ? `<p><em>${R.length ? '센서 신호가 안 와요. 페달을 살짝 돌려 보세요' : '센서를 붙이면 바로 시작할 수 있어요'}</em></p>` : solo ? '<p><em>어른끼리는 연습만 돼요. 아이들이 타는 날 진짜로 깨요</em></p>' : full ? '' : `<p><em>${MIN}명부터 진짜로 깨져요. 연습해도 땀방울은 쌓여요</em></p>`;
      const btn = `<button type="button" class="kgP"${lock || (!n && !opt.attach) ? ' disabled' : ''}>${lock ? '잠김' : !n ? (R.length ? '센서 보기' : '센서 붙이기') : full ? '도전' : '연습'}</button>`;
      if (i === 9) c.innerHTML = `<b>보스 · ${esc(place.who)} ${esc(place.boss)}</b><p>${kind(place) ? `<span class="tg">${kind(place)}</span> ${timed(place) ? '쉬지 말고 계속 돌려요' : '빠르게 돌리면 안 잡혀요'}` : '사슬을 부수고 수호자를 깨워요'}</p><p>${who} <em>· ${timed(place) ? '' : ivOn(place) ? `빠르게 모두 ${lenT(ivArea(place.r).sec)} · ` : `제한 시간 ${mins(lv.lim)} · `}땀방울 +${pay('boss')}</em></p>${gated(place) && !prog.won ? `<p>팀 실력이 진짜로 올라야 쓰러져요${prog.skill ? ` <em>· 지난번 ${Math.min(prog.skill, 100)}%</em>` : ''}</p>` : ''}${sub}${btn}`; else { const m = STG[i], l = LEG[i], st = (prog.stars || [])[i]; c.innerHTML = `<b>${m.n}. ${esc(m.name)}${i < prog.done || st ? ` ${stars(st)}` : ''}</b><p><span class="tg">기르는 힘</span> ${l.aim.t}${l.boss ? ' <em>· 보스전 미리 연습</em>' : ''}</p><p>${l.L.map(x => esc(x.name)).join(', ')}</p><p>${who} <em>· 난이도 ${dots(m.hard)} · 땀방울 +${pay('stage')}${full && !dayOf().n ? '<br>타기 전에 5분 동안 천천히 몸을 풀어요' : ''}</em></p>${sub}${btn}`; }
      c.querySelector('button').onclick = () => { pull(); if (i > prog.done) return; if (!kids()) { if (opt.attach) opt.attach(); return; } if (i === 9) { mode = 'boss'; bossStart(); } else stage(i); };
    }
    function openPlay() { MP.hidden = true; PL.hidden = false; RS.hidden = true; size(); pops = []; for (const r of R) r.s = 0; cam = 0; }
    function closePlay() { PL.hidden = true; B = null; M = null; mode = 'end'; }
    let SB = null; const seenS = {};   // SB 미션 설명 (보스 미션 설명과 같은 화면)
    /** 오늘 몇 개를 탔나: 스테이지 셋이면 하루 훈련으로 넉넉해요 */
    const dayOf = () => { const d = new Date().toDateString(); if (!all.day || all.day.d !== d) all.day = { d, n: 0 }; return all.day; };
    function stage(i) { levels(); mode = 'stage'; B = null; newSes(); pull(); for (const r of R) r.st = { hard: 0, band: 0, save: 0, on: 0, all: 0, jump: 0 }; LG = Object.assign({ ix: i, i: 0, res: [], got: [], fast: 0, st: 'open', T: 0, len: seenS['o' + i] ? 3.6 : 6, gx: null }, LEG[i]); seenS['o' + i] = 1; start(LG.L[0]); M.ix = i; SB = null; openPlay(); snd.brief(); }
    function leg(i) { LG.i = i; LG.st = 'brief'; LG.T = 0; LG.gx = null; const m = LG.L[i], k = m.k + (m.as || ''); start(m); M.ix = LG.ix; SB = { T: 0, len: blen(m, !seenS[k]) }; seenS[k] = 1; DM.ph = [0, 0]; snd.brief(); }
    /** 목표 하나에서 해낸 것 한마디 */
    const gotOf = m => m.k === 'pulse' && !M.good || m.k === 'steps' && !M.i ? '다음에 다시 도전' : m.k === 'pulse' ? `${m.dur}초 빠르게 ${M.good}번` : m.k === 'steps' ? `${M.i}단계까지` : m.k === 'band' ? `${Math.min(m.need, Math.round(M.acc))}초 그대로` : m.k === 'lights' ? `${m.sec}초 빠르게 ${m.cnt}번` : m.k === 'swap' ? `${m.cnt}번 이어달리기` : m.k === 'blast' ? '10초 빠르게' : `${lenT(m.win)} 동안 ${Math.floor((M.o.final || 0) / goalP(m) * 100 + .2)}%${M.done === 'ok' ? '' : ' · 100%면 성공'}`;
    function stageTick(dt) {
      LG.T += dt; if (LG.st === 'open') { if (LG.T >= LG.len) leg(0); return; }
      if (LG.st === 'brief') { const c0 = Math.ceil(SB.len + 3 - SB.T); SB.T += dt; const c1 = Math.ceil(SB.len + 3 - SB.T); if (c0 !== c1 && c1 > 0 && c1 < 4) snd.tick(); if (SB.T >= SB.len + 3) { SB = null; LG.st = 'play'; LG.T = 0; snd.go(); } return; }
      if (LG.st === 'play') { tick(dt); if (M.o.cue && M.o.cue.some(c => c.c !== 'slow') && !(M.m.k === 'steps' && M.i < 1)) LG.fast += dt * (M.m.k === 'swap' ? .5 : 1); if (!M.done) return; const ok = M.done === 'ok', last = LG.i > 1; LG.res.push(ok); LG.got.push(gotOf(M.m)); if (M.m.win && M.o.final && M.m.k !== 'blast') LG.own = Math.max(LG.own || 0, Math.round(M.o.final * 100)); M.on = false; (ok ? snd.ok : snd.no)(); LG.st = last ? 'fin' : 'rest'; LG.T = 0; LG.px = null; LG.gx = cam + W / S + 2.4; if (!last) LG.len = Math.max(5, (LG.L[LG.i + 1].rest || 0) - 7); return; }   // 몸풀기 첫 단계와 천천히는 빠르게 돈 시간에 넣지 않아요
      if (LG.st === 'rest') { if (LG.T >= LG.len) leg(LG.i + 1); return; }
      if (LG.px == null && (pass() || LG.T > 4.5)) { LG.px = LG.T; snd.ok(); } if (LG.px != null && LG.T > LG.px + 3.2) stageEnd();
    }
    let xT = 0; const xB = q('.kgX'), xOff = () => { clearTimeout(xT); xT = 0; xB.textContent = '그만하기'; };   // 잘못 눌러서 하던 판이 사라지지 않게 두 번 눌러요
    xB.onclick = () => { if (!xT && mode !== 'end') { xB.textContent = '한 번 더 누르면 그만해요'; xT = setTimeout(xOff, 3000); return; } xOff(); if (B && B.time > 60) { const w = B.iv && (B.st === 'cool' || B.st === 'blast') && B.win; B.st = 'quit'; finish(!!w); return; } map(); };
    const box = h => { RS.hidden = false; RS.firstElementChild.innerHTML = h; };
    function stageEnd() {
      const i = LG.ix, m = STG[i], n = LG.res.filter(Boolean).length, ok = n > 1, who = rode(), real = !solo && who.length >= MIN, first = i >= prog.done, best = (prog.stars = prog.stars || [])[i] || 0, day = dayOf(), L = LG; mode = 'end'; day.n++; if (real && ok) { prog.stars[i] = Math.max(best, n); if (first) prog.done = i + 1; } if (opt.save) opt.save({ type: 'stage', place: place.id, n: i + 1, win: ok, stars: n, real, first, riders: who });
      const B2 = (a, b) => `<div class="kgB"><button type="button" data-a="map">지도</button>${a === 'next' && n < 3 ? '<button type="button" data-a="again">별 세 개 도전</button>' : ''}<button type="button" class="kgP" data-a="${a}">${b}</button></div>`, top = `<p class="kgS3">${stars(n)}</p><p class="u">${esc(L.aim.t)} · 빠르게 구간 모두 ${lenT(Math.round(L.fast))}</p>${L.own ? `<p class="d">우리 팀은 자기 최고 기록의 ${L.own}%로 달렸어요</p>` : ''}<ul class="kgG">${L.L.map((x, j) => `<li><s class="kgS">${L.res[j] ? '★' : '<u>☆</u>'}</s><span><b>${esc(x.name)}</b>${esc(L.got[j])}</span></li>`).join('')}</ul>`, rest = day.n >= 3 ? '<p class="d">오늘 훈련은 이만하면 충분해요. 5분 동안 천천히 돌리고 마쳐요</p>' : '';
      box(ok && real ? `<h3>${m.n}번 클리어!</h3>${top}${first ? `<p>함께 탄 ${who.length}명 모두 땀방울 +${pay('stage')}</p>` : ''}<p class="d">${i < 8 ? `${i + 2}번 ${esc(josa(STG[i + 1].name, '이', '가'))} 열렸어요` : `${esc(place.who)} ${esc(josa(place.boss, '이', '가'))} 기다려요`}</p>${rest}${B2('next', i < 8 ? '다음 스테이지' : '보스 보기')}` : ok ? `<h3>연습 성공!</h3>${top}<p class="d">아이 ${MIN}명이 함께 타는 날 진짜로 깨요. 오늘은 ${solo ? '어른끼리' : who.length + '명이'} 탔어요</p>${rest}${B2('again', '한 번 더')}` : `<h3 class="w">조금만 더!</h3>${top}<p class="d">셋 중 둘이면 통과해요. 숨을 고르고 다시 도전해요</p>${rest}${B2('again', '다시')}`); arm(a => { if (a === 'again') stage(i); else if (a === 'next') { sel = i + 1; map(); } else { sel = null; map(); } });
    }
    /** 그 대륙의 경기장과 보스 목록 */
    function region(id) {
      const r = REGIONS.find(x => x.id === id), L = PLACES.filter(p => p.r === id), lo = Math.min(...L.map(p => p.atk)), hi = Math.max(...L.map(p => p.atk));
      box(`<h3 class="w">${esc(r.name)}</h3><p class="d">알맞은 장비 공격력 ${lo}${hi > lo ? `~${hi}` : ''}</p><ol class="kgL">${L.map(p => `<li data-p="${p.id}" class="${p === place ? 'on' : ''}${openTo(p) ? ' op' : ''}"><b>${esc(p.name)}</b><span>${esc(p.land)}${p.old ? ' · 옛 대회 코스' : ''}${kind(p) ? ` · ${kind(p)}` : ''}</span><em>${p.king ? `<i>${esc(p.who)}</i>` : esc(p.who)} ${esc(p.boss)}</em>${progOf(p).won ? '<u>깼어요</u>' : openTo(p) ? '<u class="go">가기</u>' : '<u>잠김</u>'}</li>`).join('')}</ol><div class="kgB"><button type="button">닫기</button></div>`); arm(() => { }); const t0 = Date.now(); RS.querySelectorAll('.kgL .op').forEach(e => { e.onclick = () => { if (Date.now() - t0 < 400) return; RS.hidden = true; go(PLACES.find(p => p.id === e.dataset.p)); }; });
    }
    function bossResult(win, L, b) {
      mode = 'end'; PL.hidden = true; MP.hidden = false; B = M = null; if (win) snd.ok(); const li = L.map((r, i) => `<li><canvas data-e="${r.role}" width="56" height="56"></canvas><span><b>${esc(r.key)}</b> ${esc(ROLES[r.role].name)}<br>${esc(b.iv ? ivPraise(r, i) : praise(r, i))}</span></li>`).join(''), nx = PLACES[at(place) + 1], go2 = win && nx && openTo(nx), E2 = `<ul>${li}</ul><div class="kgB"><button type="button"${go2 ? '' : ' class="kgP"'} data-a="map">지도</button>${go2 ? '<button type="button" class="kgP" data-a="go">다음 경기장</button>' : ''}</div>`, left = `${esc(place.boss)}의 체력이 ${Math.max(1, Math.round(b.hp * 100))}% 남았어요`, train = b.iv && b.res.length ? b.tm ? `<p class="u">${win ? `${lenT(b.res[0].L)} 만에 잡았어요` : `쉬지 않고 ${josa(lenT(b.res[0].L), '을', '를')} 탔어요`}</p>` : `<p class="u">빠르게 ${b.res.length}번, 모두 ${josa(lenT(b.res.reduce((a, x) => a + x.L, 0)), '을', '를')} 해냈어요</p>` : '', more = b.up >= .01 ? `<p class="u">지난번보다 ${Math.round(b.up * 100)}% 더 깎았어요!</p>` : '';
      const ok2 = b.skill >= 99, up2 = b.skill0 ? b.skill - b.skill0 : 0, sk = b.skill ? `<p class="kgSk">팀 실력 <b>${Math.min(b.skill, 100)}%</b></p><div class="kgSb"><i style="width:${clamp(b.skill, 4, 100)}%"></i></div><p>${ok2 ? '대왕만큼 강해졌어요. 이제 정말 얼마 안 남았어요!' : b.skill >= 95 ? '100%가 되면 대왕이 쓰러져요. 조금만 더!' : '100%가 되면 대왕이 쓰러져요'}</p>${up2 > 0 ? `<p class="u">지난번보다 ${up2}% 강해졌어요!</p>` : ''}<p class="d">${ok2 ? `${left}. 장비를 갖추고 더 모이면 더 세게 때려요` : '지난 보스와 스테이지를 다시 타며 실력을 키우고 돌아와요'}</p>` : '';
      box(win && b.real ? `<h3>${esc(place.boss)} 격파!</h3><p>${b.first ? `열쇠 조각을 얻었어요 · 모두 땀방울 +${pay('boss')}` : '다시 이겼어요. 훈련이 한 번 더 쌓였어요'}</p>${b.skill ? `<p class="u">팀 실력이 대왕을 넘었어요!</p>` : ''}${train}${E2}` : win ? `<h3>연습 성공!</h3><p>아이 ${BMIN}명이 함께 타는 날 진짜로 깨요</p>${train}${E2}` : `<h3 class="w">오늘은 여기까지!</h3>${b.skill ? `${sk}${train}${b.real ? '' : `<p class="d">연습이었어요. ${BMIN}명이 모이면 진짜 도전이에요</p>`}` : `${train}<p>${left}</p>${more}<p class="${b.found ? 'u' : 'd'}">${b.real ? (b.found ? `약점을 하나 찾았어요. 다음 공격은 ${Math.round(FIGHT.learn * 100 * Math.min(FIGHT.learnMax, prog.tries))}% 더 세요` : '장비를 갖추고 더 모이면 공격이 세져요') : `연습이었어요. ${BMIN}명이 모이면 진짜 도전이에요`}</p>`}${E2}`);
      RS.querySelectorAll('canvas').forEach(c => { const k = c.getContext('2d'), r = ROLES[c.dataset.e]; circ(k, 28, 28, 28); k.fillStyle = rgb(r.c); k.fill(); A.emblem(k, r.id, 28, 28, 15, 'rgb(12,12,24)'); }); arm(a => { sel = null; if (a === 'go') go(nx); else map(); });
    }
    function arm(f) { const at = Date.now(); RS.querySelectorAll('button').forEach(b => b.onclick = () => { if (Date.now() - at < 600) return; RS.hidden = true; f(b.dataset.a); }); }   // 결과가 뜨자마자 눌린 것은 세지 않아요
    const mins = m => `${Math.floor(m)}분${m % 1 ? ' 30초' : ''}`;
    /** 난이도 조절: 관리자에게만 보여요. 누르는 즉시 저장하고 다음 판부터 바뀌어요. 이미 깬 곳은 그대로예요 */
    const KNOB = [['hp', '보스 체력', 5, 30, 300, v => `${v}%`, '100%가 처음 값'], ['per', '아이 1명마다', 1, 0, 15, v => `${v}%`, '8명보다 많거나 적을 때 바뀌는 체력'], ['lim', '제한 시간', .5, 2, 12, mins, '설명하는 동안은 멈춰요'], ['give', '미션 여유', 1, -8, 15, v => v > 0 ? `+${v}` : String(v), '올리면 스테이지와 미션 목표가 낮아져요']];
    /* 인터벌 보스전에서만 보이는 것: 앞은 그 지역 보스 모두('@지역'), 뒤는 국내를 뺀 보스 모두('@all')에 함께 걸려요 */
    const IVA = [['sec', '빠르게 모두', 30, 30, 360, lenT, '한 판에 빠르게 도는 시간의 합'], ['rest', '쉬는 시간', 10, 50, 200, v => `${v}%`, '100%면 30초 뒤 60초, 1분 뒤 90초, 2분 뒤 120초'], ['l30', '30초 구간', 1, 0, 1, v => v ? '넣기' : '빼기', ''], ['l60', '1분 구간', 1, 0, 1, v => v ? '넣기' : '빼기', ''], ['l120', '2분 구간', 1, 0, 1, v => v ? '넣기' : '빼기', '']];
    const IVG = [['grow', '파리까지 올릴 목표', 1, 0, 40, v => `+${v}%`, '보스마다 조금씩 나눠 올라가요'], ['fill', '장비가 채워 주는 몫', 1, 0, 20, v => `${v}%`, '다 갖춘 아이는 목표보다 이만큼 느려도 제 몫으로 쳐요'], ['share', '팀이 채워 주는 몫', 5, 0, 30, v => `${v}%`, '빠른 친구의 남는 힘을 한 아이에게 채워 주는 끝'], ['gate', '대륙 대왕과 파리의 실력 관문', 10, 0, 150, v => `${v}%`, '100%면 팀 평균이 그 보스 목표만큼 올라야 쓰러져요. 내리면 덜 올라도 돼요'], ['chase', '쫓아오는 보스의 빠르기', 5, CH.SET.off, 115, v => v <= CH.SET.off ? '끄기' : `평균의 ${v}%`, '아이마다 자기 평균의 이만큼보다 느리면 잡혀요. 올리면 어려워요']];
    const EASY = [['쉽게', { hp: 85, give: 3 }], ['처음 값', null], ['어렵게', { hp: 115, give: -2 }]];
    function tuner(id) {
      if (!(opt.admin && opt.admin())) return; const p = PLACES.find(x => x.id === id), v = levelOf(p), base = LV0(p), same = o => Object.keys(base).every(k => v[k] === Object.assign({}, base, o)[k]), log = ((all.log || {})[id] || []).slice(0, 5);
      const put = o => { const n = Object.assign({}, v, o), d = {}; for (const k in base) if (n[k] !== base[k]) d[k] = n[k]; if (opt.saveLevel) opt.saveLevel(id, Object.keys(d).length ? d : null); tuner(id); };
      const iv = ivOn(p), tm = timed(p), rn = REGIONS.find(r => r.id === p.r).name, GR = [['', KNOB.filter(k => !iv || tm || k[0] !== 'lim').map(k => tm && k[0] === 'lim' ? ['lim', '잡는 시간', .5, 2, 8, mins, '이 시간 동안 쉬지 않고 돌려요. 아이 목표와 보스 체력도 함께 맞춰져요'] : iv && k[0] === 'give' ? k.slice(0, 6).concat('올리면 스테이지 목표가 낮아져요') : k), v, base, id]].concat(iv ? [...(tm ? [] : [[`${rn} 보스 모두의 인터벌`, IVA, ivArea(p.r), DR.area0(p.r), '@' + p.r]]), ...(p.r === 'kr' ? [] : [['아시아부터 파리까지 모든 보스', IVG, ivAll(), IV0(), '@all']])] : []);
      const put2 = (G, k, x) => { const n = Object.assign({}, G[2], { [k]: x }), d = {}; if (!n.l30 && !n.l60 && !n.l120 && 'l30' in n) return; for (const q2 in G[3]) if (n[q2] !== G[3][q2]) d[q2] = n[q2]; if (opt.saveLevel) opt.saveLevel(G[4], Object.keys(d).length ? d : null); tuner(id); };
      const sc = RS.firstElementChild.scrollTop, again = RS.dataset.tn; RS.dataset.tn = '1';
      box(`<h3 class="w">난이도 조절</h3><select class="kgSe" aria-label="경기장">${REGIONS.map(r => `<optgroup label="${esc(r.name)}">${PLACES.filter(x => x.r === r.id).map(x => `<option value="${x.id}"${x === p ? ' selected' : ''}>${esc(x.boss)} · ${esc(x.land)}</option>`).join('')}</optgroup>`).join('')}</select><div class="kgE3">${EASY.map((e, i) => `<button type="button" data-e="${i}"${same(e[1]) ? ' class="on"' : ''}>${e[0]}</button>`).join('')}</div>${GR.map((G, a) => (G[0] ? `<p class="kgGr">${G[0]}</p>` : '') + G[1].map((k, i) => `<div class="kgK"><span><b>${k[1]}</b><small>${k[6]}</small></span><button type="button" data-g="${a}" data-k="${i}" data-d="-1" aria-label="${k[1]} 내리기"${G[2][k[0]] <= k[3] ? ' disabled' : ''}>−</button><output${G[2][k[0]] !== G[3][k[0]] ? ' class="ch"' : ''}>${k[5](G[2][k[0]])}</output><button type="button" data-g="${a}" data-k="${i}" data-d="1" aria-label="${k[1]} 올리기"${G[2][k[0]] >= k[4] ? ' disabled' : ''}>+</button></div>`).join('')).join('')}<p class="d">다음 판부터 바뀌어요. 이미 깬 곳은 그대로예요</p>${log.length ? `<p class="kgLo"><b>지난 도전</b>${log.map(x => `<br>${new Date(x.at).getMonth() + 1}월 ${new Date(x.at).getDate()}일 · ${x.n}명 · 체력 ${x.hp}% · ${x.win ? '이겼어요' : `${x.left}% 남았어요`}`).join('')}</p>` : ''}${opt.reset && (progOf(p).done || progOf(p).won || progOf(p).tries) ? '<p class="d"><button type="button" class="kgRe">이 경기장 진행만 처음으로</button></p>' : ''}<div class="kgB"><button type="button" class="kgCl">닫기</button></div>`);
      const re0 = RS.querySelector('.kgRe'); if (re0) re0.onclick = async () => { if (!re0.dataset.y) { re0.dataset.y = '1'; re0.textContent = '한 번 더 누르면 처음으로 돌아가요'; return; } re0.disabled = true; re0.textContent = '돌리는 중'; if (await opt.reset(id)) tuner(id); else { re0.disabled = false; re0.textContent = '이 경기장 진행만 처음으로'; delete re0.dataset.y; } };
      const el = RS.firstElementChild; if (again) el.scrollTop = sc; el.querySelector('select').onchange = e => tuner(e.target.value); el.querySelector('.kgCl').onclick = () => { delete RS.dataset.tn; RS.hidden = true; map(); };
      el.querySelectorAll('[data-e]').forEach(b => b.onclick = () => put(Object.assign({}, base, EASY[+b.dataset.e][1]))); el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const G = GR[+b.dataset.g], k = G[1][+b.dataset.k]; put2(G, k[0], clamp(Math.round((G[2][k[0]] + k[2] * +b.dataset.d) * 10) / 10, k[3], k[4])); });
    }
    PL.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (B && B.iv && B.st === 'cool' && B.T > 3) { B.T = DR.COOL; return; } const X = B ? B.st === 'brief' && B : mode === 'stage' && SB; if (X && X.T > 1 && X.T < X.len) X.T = X.len; });   // 설명을 다 읽었으면 눌러서 3·2·1로

    // ---------- 시간 ----------
    function step(dt) {
      t += dt; pull(dt); for (const r of R) { feed(r, dt); if (r.air > 0) { r.air += dt / (r.airT || .8); if (r.air >= 1) r.air = 0; } r.bonk = Math.max(0, (r.bonk || 0) - dt); const x = r.X || W * .3; r.sq = clamp(.5 + .5 * Math.sin((cam + x / S) * 1.2), 0, 1) * .5; }
      for (const p of pops) p.t += dt; flash = Math.max(0, flash - dt * 1.6); shake = Math.max(0, shake - dt * 1.4); if (Q) { Q.T += dt; return; }
      if (mode === 'map') { if (!wait && RS.hidden && cs !== crew()) map(); return; }
      if ((mode === 'stage' && LG.st === 'play') || (mode === 'boss' && B && B.st === 'play')) ride(dt); if (B && B.dmg && (B.dmg.T += dt) > 2.4) B.dmg = null; if (mode === 'stage' || mode === 'boss') { const L = R.filter(here), v = L.length ? L.reduce((a, r) => a + r.v, 0) / L.length : 1.5, slow = B && B.st === 'brief' ? .15 : 1; cam += v * dt * slow; for (const r of R) r.s = cam + (r.X || W * .34) / S; if (R[0]) { R[0].v = v; } }
      if (mode === 'stage') stageTick(dt); else if (mode === 'boss') bossTick(dt);
    }
    function draw() {
      if (Q) { storyDraw(); return; } if (mode !== 'stage' && mode !== 'boss') return; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (B) drawBoss(); else if (LG.st === 'open') opening(); else if (LG.st === 'brief') brief(M.m, SB.T, SB.len); else drawStage();
    }
    let raf = 0, last = 0, on = false, broke = 0, slowN = 0, slowT = 0; function frame(ms) { if (!on) return; raf = requestAnimationFrame(frame); const gap = clamp((ms - last) / 1000, 0, .5); last = ms;
      // 느린 기기에서는 2초마다 재 보고 그림을 조금씩 덜 촘촘하게 그려요 (초당 32장 아래일 때)
      if (gap < .3 && !(opt.quick && opt.quick.busy())) { slowN++; slowT += gap; } if (slowT > 2) { if (slowN / slowT < 32 && fine > .5) { fine *= .82; size(); } slowN = slowT = 0; }
      if (opt.quick) opt.quick.run(gap, step); else for (let l = gap; l > 0; l -= .05) step(Math.min(.05, l)); try { draw(); } catch (e) { if (!broke++) { console.error(e); if (opt.oops) opt.oops(e); } } }
    const re = () => { if (!on) return; size(); if (wait) return; if (mode === 'map') map(); else if (!MP.hidden) { const r = q('.kgA').getBoundingClientRect(); mapDraw(r.width, r.height); } }; window.addEventListener('resize', re); if (window.ResizeObserver) { let w0 = 0, h0 = 0; new ResizeObserver(() => { const r = root.getBoundingClientRect(); if (Math.abs(r.width - w0) > 1 || Math.abs(r.height - h0) > 1) { w0 = r.width; h0 = r.height; re(); } }).observe(root); }
    const api = { el: root, show(f) { if (on) return; on = true; last = performance.now(); pull(); size(); need(place, () => { go1(place, 1); map(); raf = requestAnimationFrame(frame); if (!all.seen.pro) { all.seen.pro = 1; if (opt.save) opt.save({ type: 'seen', place: 'pro' }); story(PROLOGUE); } if (f) f(); }); }, hide() { on = false; wait = false; cancelAnimationFrame(raf); }, want: key => { const r = R.find(x => x.key === key); return r && (mode === 'stage' || (B && B.st === 'play')) ? want(r) : r ? slowRpm(r) : 70; }, mode: () => mode, map: () => { if (!wait) map(); }, _: { step, draw, stage, get LG() { return LG; }, get LEG() { return LEG; }, story, PROLOGUE, ENDING, card, boss: () => { mode = 'boss'; bossStart(); }, get M() { return M; }, get B() { return B; }, get R() { return R; }, get Q() { return Q; }, get prog() { return prog; }, get place() { return place; }, get all() { return all; }, go: id => go(PLACES.find(p => p.id === id), 1), end: () => endOf(place), intro: () => th && th.intro || PROLOGUE, region, nextMission, finish, next: id => nextMission(id),
      // 예시 화면의 빨리 보기(live/kingdom-quick.js)가 써요
      open: (id, f) => { api._.clear(); map(); need(PLACES.find(p => p.id === id), () => { go1(PLACES.find(p => p.id === id), 1); map(); f(); }, 1); }, clear: () => { Q = null; ST.hidden = true; RS.hidden = true; xOff(); flash = shake = 0; M = B = LG = SB = null; mode = 'map'; R = []; pull(0); }, lastBlow: () => !!B && !B.done1 && (B.iv ? !!B.win : B.hp - strike(FIGHT.BLAST * (1 - B.live)) * .8 / B.max < .03) } };
    return api;
  }
  window.DaeseKingdom = { mount, MIN, FIGHT, REGIONS, PLACES, STAGES, MISSIONS, BOSS, ROLES, recOf };
})();
