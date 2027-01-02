/* 모글 왕국을 진짜 센서와 기록장에 잇는 파일. 단체 화면(live/index.html)의 셋째 탭을 처음 열 때만 받아요.
   그림과 규칙은 live/kingdom*.js에 있고, 여기서는 이 넷만 해요
   - 선수: 단체 화면에 들어온 아이들의 케이던스, 모습, 자전거, 공격력, 자기 기록
   - 기록: 기록장 '미터'와 '모글 왕국' 탭에서 아이마다 시작 값(처음 평균)과 요즘 평균을 셈해요
   - 진행: 깬 결과는 먼저 이 기기에 남기고 기록장에 보내요 (daese.js의 D.kingdom). 신호가 없어도 그대로 놀 수 있어요
   - 탄 기록: 이 기기에 붙인 센서는 보스전이 끝날 때와 나갈 때 '미터'에 저장해요. 자기 폰으로 타는 아이는 그 폰이 저장해요
   아이마다의 숫자는 아무 데도 견주어 보여 주지 않아요 */
(function () {
  const D = window.Daese, FILES = ['live/kingdom-art.js?v=3', 'live/kingdom-world.js?v=5', 'live/kingdom-drill.js?v=7', 'live/kingdom-chase.js?v=2', 'live/kingdom-fire.js?v=1', 'live/kingdom-legs.js?v=2', 'live/kingdom-places.js?v=7', 'live/kingdom.js?v=22'];
  const K_ST = 'daese_kg', K_REC = 'daese_kg_rec', TAB = '모글 왕국', LEN = [30, 60, 120], DAY = 86400000;
  const js = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const mean = L => L.reduce((a, b) => a + b, 0) / (L.length || 1), named = k => /^[A-Z가-힣ㄱ-ㅎ]{1,6}$/.test(k);
  let got = null; const load = () => got || (got = D.look.load().then(() => FILES.reduce((p, f) => p.then(() => D.loadJs(f)), Promise.resolve())).catch(e => { got = null; throw e; }));

  /** ctx: { el 넣을 곳, riders 단체 화면의 아이 Map, LOST, demo 예시면 아이 목록 함수, sensors, attach() 센서 창 열기, busy() 단체 훈련을 재는 중인지 } */
  async function open(ctx) {
    await load(); if (ctx.demo) await D.loadJs('live/kingdom-quick.js?v=1'); const DR = window.DaeseKingdomDrill, KG = window.DaeseKingdom, demo = ctx.demo, SN = demo ? null : ctx.sensors, SL = window.DaeseSenLog, QK = demo ? window.DaeseKingdomQuick.make(KG, window.DaeseKingdomChase) : null;   // 빨리 보기는 예시 화면에서만
    const S = Object.assign({ places: {}, seen: {}, bag: [], log: {}, levels: {}, base: {} }, demo ? { seen: { pro: 1 } } : js(K_ST, {})); let R = js(K_REC, { t: 0, m: {} }), api = null;
    const keep = () => { if (api) for (const k of ['bag', 'cur', 'day', 'team']) S[k] = api._.all[k]; if (!demo) put(K_ST, { places: S.places, seen: S.seen, bag: S.bag, log: S.log, cur: S.cur, day: S.day, team: S.team, levels: S.levels, base: S.base }); };
    const P = id => S.places[id] || (S.places[id] = { done: 0, won: false, tries: 0, best: 0, stars: [] });
    if (demo) KG.PLACES.forEach(p => { P(p.id).done = 9; });

    // ---------- 진행: 기록장 것이 기준이고, 아직 못 보낸 결과를 그 위에 얹어요 ----------
    function replay(x) {
      if (!x.real || !x.place) return; const p = P(x.place);
      if (x.type === 'stage' && x.win) { p.done = Math.max(p.done || 0, x.n); p.stars = p.stars || []; p.stars[x.n - 1] = Math.max(p.stars[x.n - 1] || 0, x.stars || 0); }
      if (x.type === 'boss') { if (x.skill) p.skill = x.skill; if (x.win) { p.won = true; p.tries = 0; } else { p.best = Math.max(p.best || 0, 1 - x.hp); p.tries = x.tries || 0; } }
    }
    function apply(k) {
      if (!k || !k.places) return; const was = JSON.stringify(S.places);
      for (const q of KG.PLACES) { const p = P(q.id), n = k.places[q.id] || {}; for (const a in p) if (!(a in n)) delete p[a]; Object.assign(p, { done: 0, won: false, tries: 0, best: 0, stars: [] }, n); }   // 같은 상자에 고쳐 넣어요 (게임이 이 상자를 보고 있어요)
      Object.assign(S.seen, k.seen || {}); S.levels = k.levels || {}; S.base = k.base || {}; for (const a in S.log) delete S.log[a]; Object.assign(S.log, k.log || {}); D.kingdom.out().forEach(replay); keep();
      if (api && was !== JSON.stringify(S.places) && idle()) api.map();
    }
    const idle = () => api.mode() === 'map' && !api.el.querySelector('.kgR:not([hidden]),.kgSt:not([hidden])');
    let old = false; const pull = () => D.kingdom.read().then(k => { old = false; apply(k); }, e => { if (e.kind === 'action' && !old) { old = true; D.toast('기록장을 새 버전으로 배포하면 깬 기록이 저장돼요. 그때까지는 이 기기에 모아 둬요'); } });

    // ---------- 아이마다의 기록 ----------
    /** 기록장 줄들로 시작 값과 요즘 평균을 셈해요. 기록이 없는 아이는 나이로 정해요 */
    async function records() {
      if (Date.now() - R.t < 20 * 60000 || !D.code()) return; const apps = await D.list(), M = {}, K = {}, cad = l => `${l} 최대 케이던스(rpm)`;
      const read = (name, f) => { const a = apps.find(x => x.name === name); if (a) { const at = h => a.headers.indexOf(h); a.rows.forEach(r => { if (named(String(r[1]))) f(r, h => { const i = at(h); return i < 0 ? 0 : +r[i] || 0; }); }); } };
      read('미터', (r, v) => { (M[r[1]] = M[r[1]] || []).push({ at: +new Date(r[0]) || 0, min: v('탄 시간(분)'), avg: v('평균 케이던스(rpm)'), b5: v(cad('5초')), b10: v(cad('10초')), b30: v(cad('30초')), b60: v(cad('1분')), b120: v(cad('2분')) }); });
      read(TAB, (r, v) => { (K[r[1]] = K[r[1]] || []).push({ at: +new Date(r[0]) || 0, 30: v('30초 구간(rpm)'), 60: v('1분 구간(rpm)'), 120: v('2분 구간(rpm)') }); });
      const m = {}, top = (L, k) => { const s = L.map(x => x[k]).filter(v => v > 40 && v < 240).sort((a, b) => b - a); return s.length ? s[s.length > 4 ? 1 : 0] : 0; };   // 기록이 많으면 맨 위 하나는 잘못 잰 것일 수 있어서 둘째를 써요
      for (const k of new Set(Object.keys(M).concat(Object.keys(K)))) {
        const L = (M[k] || []).sort((a, b) => b.at - a.at), G = (K[k] || []).sort((a, b) => b.at - a.at), rec = {}; for (const s of [5, 10, 30, 60]) { const v = top(L, 'b' + s); if (v) rec[s] = v; }
        m[k] = { rec, base: DR.baseOf(L), now: DR.nowOf(L, G), n: L.length };
      }
      await ages(m); R = { t: Date.now(), m }; put(K_REC, R); memo.t = 0;
    }
    /** 기록이 없는 아이의 시작 값: 대회 부문이나 학년으로 나이를 알아보고, 나이가 가까운 아이들에 맞춰요 */
    async function ages(m) {
      const all = new Set(D.ridersCached().concat([...ctx.riders.keys()])), no = [...all].filter(k => named(k) && !D.isAdult(k) && !(m[k] && m[k].base)); if (!no.length) return;
      const y = new Date().getFullYear(), age = {}; try { const o = await (await fetch('../board/races.json')).json(); for (const r of o.rows) { const a = DR.ageOf(r[4]), yr = +String(r[0]).slice(0, 4); if (a) { if (!age[r[1]] || yr >= age[r[1]].yr) age[r[1]] = { yr, v: a + y - yr }; } } } catch (e) { }
      const ageOf = k => { const p = D.prof(k); return +p.g > 0 && +p.gy > 0 ? +p.g + 6 + y - p.gy : age[k] ? age[k].v : 0; };
      const L = Object.keys(m).filter(k => m[k].base && !D.isAdult(k)).map(k => ({ age: ageOf(k), base: m[k].base, n: m[k].base.n }));
      for (const k of no) { const b = DR.byAge(ageOf(k), L); if (b) m[k] = Object.assign({ rec: {}, now: null, n: 0 }, m[k], { base: b }); }
    }
    /** 시작 값: 기록장에 정해진 것이 먼저 (나이로 어림한 것은 자기 기록이 생기면 바뀌어요) */
    const baseOf = k => { const s = S.base[k], b = (R.m[k] || {}).base; return s && (!s[3] || !b || b.age) ? { 30: s[0], 60: s[1], 120: s[2], age: s[3] ? 1 : 0 } : b || null; };

    // ---------- 지금 타는 아이들 ----------
    const memo = { t: 0, m: {} };
    function who(k) {   // 모습과 공격력은 3초에 한 번만 새로 읽어요
      if (Date.now() - memo.t > 3000) { memo.t = Date.now(); memo.m = {}; } const o = memo.m[k]; if (o) return o; const r = R.m[k] || {};
      return memo.m[k] = { key: k, look: D.look.of(k), bike: D.bikes.of(k).use, wear: D.bikes.wear(k), h: D.prof(k).h || 0, atk: window.DaeseGear ? window.DaeseGear.atk(k) : 100, adult: !named(k) || D.isAdult(k), rec: r.rec || {}, base: baseOf(k), now: r.now || null };
    }
    let lag = {}, demoT = 0;
    /** 예시: 지어낸 아이들이 알맞게 페달을 돌려요. 시간은 게임 시간(dt)으로 세요. 그래야 빨리 봐도 1배와 똑같이 돌려요 */
    function pretend(dt) {
      dt = dt || 0; demoT += dt; const up = api ? QK.grown() : 0;
      return demo().slice(0, QK.n()).map((d, i) => { const b = d.best * 1.04, w = api ? api.want(d.key) : 70, v = lag[d.key] = (lag[d.key] || 60) + (w * QK.pace(i) * (.985 + (i * 7 % 5) * .012) - (lag[d.key] || 60)) * (1 - Math.exp(-dt * 2.4)), s = { 30: b * .76, 60: b * .62, 120: b * .58 }; return { key: d.key, look: d.look, bike: d.bike, wear: d.wear, h: d.h, live: true, cad: Math.max(0, v * (1 + .025 * Math.sin(demoT / .7 + i * 2))), atk: api ? api._.place.atk : 100, rec: { 5: b, 10: b * .96, 30: b * .84, 60: b * .66 }, base: s, now: up ? { 30: s[30] * up, 60: s[60] * up, 120: s[120] * up } : null }; });
    }
    function riders(dt) {
      if (demo) return pretend(dt); const t = Date.now();
      return [...ctx.riders].sort((a, b) => a[1].order - b[1].order).map(([k, x]) => { const d = x.d, lost = t - x.at > ctx.LOST; return Object.assign({}, who(k), { cad: lost || !d.live ? 0 : +d.c || 0, live: !lost && !(d.q >= 2) }); });
    }

    // ---------- 결과 보내기 ----------
    function save(x) {
      keep(); if (demo) return; if (x.type === 'seen') { D.kingdom.save({ type: 'seen', place: x.place }); return; }
      const pl = KG.PLACES.find(p => p.id === x.place), set = Object.assign({}, DR.SET.all, (S.levels || {})['@all']), o = { type: x.type, place: x.place, win: x.win, real: x.real, riders: x.riders.filter(named), pay: pl.pay[x.type] }, drill = {}, base = {}, broke = [];
      if (x.type === 'stage') { if (!x.real) return; o.n = x.n; o.stars = x.stars; } else { o.hp = x.hp; o.tries = x.tries; o.skill = x.skill; o.level = x.level && x.level.hp; }
      for (const d of x.drill || []) if (d.sets.length && o.riders.includes(d.key)) { drill[d.key] = d.sets; const b = baseOf(d.key); if (b && !b.age && d.sets.some(s => s[1] >= DR.paris(b, s[0], set))) broke.push(d.key); }
      for (const k of o.riders) { const b = baseOf(k), s = S.base[k]; if (b && !(s && (!s[3] || b.age))) base[k] = LEN.map(l => Math.round(b[l] * 10) / 10).concat(b.age ? 1 : 0); }
      if (!x.real && !Object.keys(drill).length) return; o.drill = drill; o.base = base; o.broke = broke; D.kingdom.save(o); if (x.type === 'boss') rides(false);
    }

    // ---------- 이 기기에 붙인 센서의 탄 기록 ----------
    let rec = false, sent = '';
    async function rides(end) {
      if (!rec) return; const L = SN.snap().filter(i => i.save); if (end) { rec = false; if (SN.recording()) SN.finish(); } if (!L.length || !D.code()) return;
      const key = L.map(i => i.id + i.sec).join(); if (key === sent) return; sent = key;
      try { const r = await D.saveAll('미터', L.map(i => ({ rider: i.kid, id: i.id, values: i.vals }))); if (end) { if (r.bad) D.toast(r.bad, 'bad'); else D.toast(r.later ? '탄 기록을 이 기기에 보관했어요. 곧 저절로 보내요' : `${r.sent}명 탄 기록을 저장했어요`, r.later ? '' : 'ok'); } } catch (e) { if (end) D.toast(e.message, 'bad'); }
    }
    let was = 'map', seen = Date.now();
    /** 단체 화면이 0.25초마다 불러요 */
    function tick() {
      const m = api.mode(), play = m === 'stage' || m === 'boss', before = was === 'stage' || was === 'boss'; was = m; if (demo) return;
      if (play && !before) { if (SN && SN.ready().length && !SN.recording() && !ctx.busy()) { SN.begin(); rec = true; } if (SL) SL.all('G'); } else if (before && !play) { if (SL) SL.all('F'); keep(); }
      if (!play && Date.now() - seen > 90000) { seen = Date.now(); D.profFetch(); pull(); }   // 아이가 방금 꾸민 모습, 다른 기기에서 깬 기록
    }
    window.addEventListener('daese-kingdom', e => { if (!demo) apply(e.detail); });
    const fail = e => { D.toast(e.message || '저장하지 못했어요', 'bad'); return false; };
    if (!demo) await Promise.race([Promise.all([pull(), records().catch(() => { })]), new Promise(f => setTimeout(f, R.t ? 1500 : 5000))]);   // 기록장이 늦으면 지난번 것으로 먼저 열어요
    ctx.el.replaceChildren(); api = KG.mount(ctx.el, {
      riders, progress: S, save, openAll: !!demo, mute: () => !!QK && QK.mute(), quick: QK, exit: ctx.exit, attach: ctx.attach, admin: () => !demo && !!D.admin(), login: demo ? null : () => D.adminLogin(), levels: () => S.levels,
      saveLevel: (key, v) => { if (v) S.levels[key] = v; else delete S.levels[key]; keep(); D.kingdom.level(key, v).then(l => { S.levels = l || {}; keep(); }, fail); },
      reset: id => D.kingdom.reset(id).then(k => { apply(k); return true; }, fail), oops: e => console.error(e)
    });
    if (QK) QK.bind(api);
    return {
      api, tick, playing: () => api.mode() === 'stage' || api.mode() === 'boss', show: () => { api.show(); seen = 0; }, hide: () => { if (api.mode() === 'boss') { const b = api.el.querySelector('.kgX'); b.click(); b.click(); } rides(true); api.hide(); keep(); },
      /** 센서 창을 열기 전에: 쉬는 중이면 지금까지 탄 기록을 저장하고 재기를 멈춰서 센서를 자유롭게 바꿀 수 있어요 */
      rest: () => { if (rec && !(api.mode() === 'stage' || api.mode() === 'boss')) rides(true); }, _: { S, get R() { return R; }, records, apply, baseOf, riders }
    };
  }
  window.DaeseKingdomLive = { open };
})();
