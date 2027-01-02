/* 모글 왕국 빨리 보기: 예시 화면(?demo)에서만 받아요. 진짜 화면은 이 파일을 아예 안 받아요.
   - 빠르기 1·4·10배, 다음 장면, 바로 보기(공격·잡아먹힘·쓰러짐·이김·짐), 경기장과 보스 고르기, 아이 수, 팀 빠르기, 저절로 돌기
   - 장면을 지어내지 않아요. 게임 시간을 빨리 감아서 그 장면까지 진짜로 가요. 그래서 결과가 1배로 탄 것과 같아요
   - 아무것도 저장하지 않아요 (예시 화면의 save는 처음부터 아무 데도 안 보내요) */
(function () {
  const CSS = `.kq{flex:none;position:relative;z-index:6;display:flex;flex-direction:column;gap:8px;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:rgb(20,21,34);border-top:1px solid rgb(58,60,88);color:rgb(200,202,220);font-family:"Noto Sans KR",sans-serif}
.kq div{display:flex;gap:6px;align-items:center;min-width:0}.kq .kqA{flex-wrap:wrap;gap:8px 14px}.kq .kqA[hidden]{display:none}.kq span{flex:none;font-size:13px;color:rgb(150,153,178)}
.kq button,.kq select{flex:none;min-height:40px;margin:0;padding:0 11px;border:0;border-radius:11px;background:rgb(44,46,68);color:rgb(226,228,242);font:700 14px "Noto Sans KR",sans-serif;white-space:nowrap;cursor:pointer;touch-action:manipulation}
.kq button.on{background:rgb(255,255,255);color:rgb(10,10,20)}.kq button:disabled{opacity:.35;cursor:default}.kq .go{background:rgb(84,214,255);color:rgb(8,10,24)}.kq .kqS{margin-left:auto}.kq select{flex:0 1 auto;min-width:0;max-width:250px;padding:0 8px;text-overflow:ellipsis}
.kq .kqP{display:flex}.kq .kqN{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto;color:rgb(226,228,242)}
@media (max-width:479.9px),(max-height:480px){.kq .kqA{position:absolute;left:0;right:0;bottom:100%;padding:8px;background:rgb(20,21,34);border-top:1px solid rgb(58,60,88)}.kgN .kgS{display:none!important}}
@media (max-width:479.9px){.kq button{padding:0 9px}.kq .kqP{width:100%}.kq .kqP select{flex:1 1 0}.kq .kqN{display:none}}`;
  const STEP = 1 / 60, TEAM = { slow: .78, mid: 1, fast: 1.1 };

  function make(KG, CH) {
    const PL = KG.PLACES, S = { sp: 1, n: 11, team: 'mid', lazy: 0, what: 'boss', open: false }; let api = null, bar = null, ff = null, force = null, tour = null, T = 0, t0 = 0, slowTill = 0;
    const B = () => api._.B, LG = () => api._.LG, q = s => bar.querySelector(s), team = () => (force && force.team) || S.team, chase = p => !!CH.LIST[p.id];

    // ---------- 시간: 게임이 한 장 그릴 때마다 불러요 ----------
    /** gap 지난 실제 시간(초), step 게임의 한 걸음 */
    function run(gap, step) {
      if (ff) { const e = performance.now() + 20; while (ff && performance.now() < e) for (let i = 0; i < 12 && ff; i++) { one(step, STEP); ff.T += STEP; if (ff.T > ff.max || ff.end()) { const f = ff.f; ff = null; ui(); if (f) f(); } } return; }
      if (S.sp === 1) { for (let l = gap; l > 0; l -= .05) one(step, Math.min(.05, l)); } else for (let l = Math.min(gap, .2) * S.sp; l > 0; l -= STEP) one(step, Math.min(STEP, l));
    }
    function one(step, dt) { T += dt; step(dt); if (force && force.lag && B()) { const r = api._.R[force.lag]; if (r && r.ch && r.ch.in && !slowTill) slowTill = T + 3; if (slowTill && T > slowTill) { force.lag = 0; slowTill = 0; } } if (tour && !ff) tourTick(); }
    const jump = (end, f, max) => { ff = { end, f, T: 0, max: max || 1500 }; ui(); };

    // ---------- 지어낸 팀 ----------
    /** 아이 i가 지금 돌릴 빠르기 배수, 그리고 처음보다 는 실력 배수. 빠른 팀은 그 보스가 바라는 만큼 실력이 오른 팀이에요 */
    const pace = i => (force && force.lag === i && B() && B().st === 'play' ? .55 : i > 0 && i <= S.lazy ? .6 : 1) * TEAM[team()];
    const grown = () => team() === 'fast' ? 1 + .3 * (PL.indexOf(api._.place) + 1) / PL.length * 1.12 : 0;

    // ---------- 시작하기 ----------
    function start(f, what, o) {
      force = o || null; slowTill = 0; ff = null; const pr = api._.prog; Object.assign(pr, { done: 9, won: false, tries: 0, best: 0, skill: 0 }); if (api._.all.day) api._.all.day.n = 0;   // 볼 때마다 첫 도전과 같게
      api._.clear(); if (what) S.what = what; if (S.what === 'boss') api._.boss(); else api._.stage(+S.what); ui(); if (f) f();
    }
    const goTo = (p, f) => { stop(); ff = null; api._.open(p.id, () => { ui(); (f || start)(); }); }, near = d => PL[(PL.indexOf(api._.place) + d + PL.length) % PL.length];
    const ended = () => api.mode() === 'end' || api.mode() === 'map', skipStory = () => { if (api._.Q) { api.el.querySelector('.kgSk').click(); } };

    /** 다음 장면: 지금 장면이 끝날 때까지 감아요. 결과 화면에서는 다음 보스나 다음 스테이지로 */
    const key = () => { const b = B(), l = LG(); return api.mode() + (b ? [b.st, b.i, b.id, b.tm ? b.skin[0] : '', b.st === 'brief' && b.T > b.len].join() : l ? [l.st, l.i].join() : ''); };
    function next() {
      stop(); if (ff) return; if (api._.Q) { skipStory(); ui(); return; } if (api.mode() === 'map') { start(); return; }
      if (api.mode() === 'end') { if (S.what === 'boss') goTo(near(1)); else if (+S.what < 8) start(0, String(+S.what + 1)); else start(0, 'boss'); return; }
      const k = key(); jump(() => key() !== k);
    }
    const hot = () => { const b = B(); return !b || b.st === 'play' && (b.iv ? b.T > 9 : b.fi.hot > .5); }, bite = () => { const b = B(), r = force && api._.R[force.lag]; return !b || b.st === 'play' && r && r.ch && b.skin[b.i] === 'chase' && r.ch.d < .3 && b.T > 4; }, last = () => { const b = B(); return !b || b.st === 'blast' && api._.lastBlow(); };
    const SCENE = {
      hit: () => start(() => jump(hot), 0, { team: 'fast' }), eat: () => start(() => jump(bite), 0, { team: 'mid', lag: S.n > 1 ? 1 : 0 }), fall: () => start(() => jump(last), 0, { team: 'fast' }),
      win: () => start(() => jump(ended, skipStory), 0, { team: 'fast' }), lose: () => start(() => jump(ended, skipStory), 0, { team: 'slow' })
    };
    for (const i of [0, 1, 2]) SCENE['m' + i] = () => start(() => jump(() => { const l = LG(); return !l || l.i >= i && l.st === 'play'; }));

    // ---------- 저절로 돌기: 등장, 공격, 잡아먹힘, 쓰러짐, 결과를 짧게 보여 주고 다음 보스로 ----------
    function stop() { if (tour) { tour = null; ff = null; ui(); } }
    function tourGo(p) { api._.open(p.id, () => { if (!tour) return; start(0, 'boss', { team: 'fast' }); tour = { left: tour.left - 1, at: T + 3.1, L: ['hit', chase(p) && S.n > 1 ? 'eat' : '', 'fall', 'end'].filter(Boolean) }; }); tour.at = Infinity; }
    function tourTick() {
      if (T < tour.at) return; const k = tour.L.shift(); tour.at = Infinity; const after = s => () => { if (tour) tour.at = T + s; };
      if (k === 'hit') jump(hot, after(6)); else if (k === 'eat') { force.lag = 1; jump(() => bite() || B() && B().st === 'blast', after(7)); } else if (k === 'fall') { force.lag = 0; jump(last, after(4)); } else if (k === 'end') jump(ended, () => { skipStory(); after(4)(); }); else if (tour.left > 0) tourGo(near(1)); else stop();
    }

    // ---------- 단추 ----------
    function build() {
      if (!document.getElementById('kqCss')) { const s = document.createElement('style'); s.id = 'kqCss'; s.textContent = CSS; document.head.appendChild(s); }
      const b = (k, v, t) => `<button type="button" data-${k}="${v}">${t}</button>`; bar = document.createElement('div'); bar.className = 'kq'; api.el.style.position = 'relative'; api.el.after(bar);
      bar.innerHTML = `<div class="kqA" hidden><div class="kqP">${b('go', -1, '‹')}<select data-s="place" aria-label="경기장과 보스">${KG.REGIONS.map(r => `<optgroup label="${r.name}">${PL.filter(p => p.r === r.id).map(p => `<option value="${p.id}">${PL.indexOf(p) + 1}. ${p.land} ${p.boss}</option>`).join('')}</optgroup>`).join('')}</select><select data-s="what" aria-label="보스나 스테이지"><option value="boss">보스</option>${KG.STAGES.map((m, i) => `<option value="${i}">스테이지 ${i + 1}</option>`).join('')}</select>${b('go', 1, '›')}</div>
<div class="kqB"><span>바로 보기</span>${b('v', 'hit', '공격')}${b('v', 'eat', '먹힘')}${b('v', 'fall', '쓰러짐')}</div><div class="kqG"><span>바로 보기</span>${b('v', 'm0', '목표 1')}${b('v', 'm1', '목표 2')}${b('v', 'm2', '목표 3')}</div><div>${b('v', 'win', '이긴 결과')}${b('v', 'lose', '진 결과')}</div>
<div><span>아이</span>${[1, 5, 8, 11].map(n => b('n', n, n + '명')).join('')}</div><div><span>팀</span>${b('t', 'slow', '느린 팀')}${b('t', 'mid', '보통')}${b('t', 'fast', '센 팀')}</div><div><span>대충 타는 아이</span>${[0, 1, 3].map(n => b('l', n, n ? n + '명' : '없음')).join('')}</div><div>${b('tour', 1, '저절로 돌기')}</div></div>
<div><button type="button" class="kqO"></button>${[1, 4, 10].map(n => b('x', n, n + '배')).join('')}<span class="kqN"></span><button type="button" class="go kqS">다음 장면</button></div>`;
      bar.addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; const d = x.dataset, small = innerWidth < 480 || innerHeight <= 480;
        if (x.classList.contains('kqO')) { if (tour) stop(); else S.open = !S.open; } else if (x.classList.contains('kqS')) next(); else if (d.x) S.sp = +d.x;
        else if (d.go) goTo(near(+d.go)); else if (d.v) { stop(); SCENE[d.v](); if (small) S.open = false; } else if (d.tour) { tour = { left: PL.length, at: Infinity, L: [] }; S.open = false; if (S.sp === 1) S.sp = 4; tourGo(api._.place); }
        else if (d.l) S.lazy = +d.l; else if (d.t) { stop(); S.team = d.t; if (!ended()) start(); } else if (d.n) { stop(); S.n = +d.n; if (ended()) { if (api.mode() === 'map') api.map(); } else start(); } ui(); });
      q('[data-s="place"]').onchange = e => goTo(PL.find(p => p.id === e.target.value)); q('[data-s="what"]').onchange = e => { stop(); start(0, e.target.value); }; setInterval(ui, 400); ui();
    }
    const put = (e, k, v) => { if (e[k] !== v) e[k] = v; };
    function ui() {
      if (!bar) return; const p = api._.place, boss = S.what === 'boss'; put(q('.kqA'), 'hidden', !S.open); put(q('.kqO'), 'textContent', tour ? '멈추기' : S.open ? '접기 ▾' : '빨리 보기 ▴'); put(q('.kqB'), 'hidden', !boss); put(q('.kqG'), 'hidden', boss); q('.kqB').style.display = boss ? '' : 'none'; q('.kqG').style.display = boss ? 'none' : '';
      for (const [k, v] of [['x', S.sp], ['n', S.n], ['t', S.team], ['l', S.lazy]]) bar.querySelectorAll(`[data-${k}]`).forEach(b => b.classList.toggle('on', b.dataset[k] === String(v))); q('.kqO').classList.toggle('on', !!tour); put(q('[data-v="eat"]'), 'disabled', !chase(p) || S.n < 2);
      for (const [k, v] of [['place', p.id], ['what', S.what]]) { const s = q(`[data-s="${k}"]`); if (document.activeElement !== s) put(s, 'value', v); }
      put(q('.kqN'), 'textContent', `${tour ? `${PL.length - tour.left}/${PL.length} · ` : ''}${p.land} ${boss ? p.boss : `스테이지 ${+S.what + 1}`}${ff ? ' · 넘기는 중' : ''}`); put(q('.kqS'), 'disabled', !!ff); put(q('.kqS'), 'textContent', ff ? '넘기는 중' : '다음 장면');
    }
    return { run, pace, grown, n: () => S.n, busy: () => S.sp > 1 || !!ff, mute: () => S.sp > 1 || !!ff, bind(a) { api = a; build(); }, _: { S, start, next, SCENE, goTo, get ff() { return ff; }, get tour() { return tour; } } };
  }
  window.DaeseKingdomQuick = { make };
})();
