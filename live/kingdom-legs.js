/* 대세 모글 왕국의 스테이지 짜기: 게임을 하면 훈련이 되게 해요 (이 게임의 첫째 규칙).
   - 스테이지 하나 = 목표 셋을 이어서: 몸풀기(가볍게) → 그 스테이지의 큰 미션 → 마무리. 사이사이는 천천히 숨을 골라요. 모두 2~3분.
   - 스테이지마다 기르는 힘(F)이 하나예요. 마무리도 그 힘을 쓰는 것으로 골라요. 어떤 힘도 기르지 않는 스테이지는 만들지 않아요.
   - 셋은 서로 다른 종류(결)예요. 곳마다, 스테이지마다 짝을 다르게 해요 (PLAN. 없는 곳은 차례대로 돌려 골라요).
   - 세기는 평소 평균쯤(최고 기록의 88%까지). 더 힘든 것은 보스 몫이에요.
   - 7~9번은 그곳 보스전에 나오는 길이를 짧게 미리 해 봐요. 국내는 5~20초 미션, 아시아부터는 30초·1분·2분 인터벌.
   - 할 일은 언제나 빠르게·천천히·그대로 */
(function () {
  const TOP = .88;
  const F = {
    start: { t: '치고 나가는 힘', s: '출발과 점프 앞에서 짧고 빠르게' },
    spin: { t: '빠르게 계속 도는 힘', s: '긴 직선에서 빠른 회전 그대로' },
    hold: { t: '1분 버티는 힘', s: '결승선까지 안 느려지게' },
    rise: { t: '점점 올리는 힘', s: '앞사람을 따라잡을 때' },
    turn: { t: '바로 바꾸는 힘', s: '코너에서 늦췄다가 바로 다시 빠르게' },
    even: { t: '고르게 도는 힘', s: '힘을 아끼며 같은 속도로' }
  };
  /** 무슨 힘을 기르나. 스테이지에 f가 적혀 있으면 그것 */
  const aim = m => m.f || (m.k === 'band' ? 'even' : m.k === 'pulse' || m.k === 'blast' ? 'start' : m.k === 'steps' ? 'rise' : m.k === 'lights' || m.k === 'swap' ? 'turn' : m.win >= 60 ? 'hold' : 'spin');
  const kind = m => ({ avg: 'long', ghost: 'long', slip: 'long', band: 'even', pulse: 'short', blast: 'all', steps: 'rise', lights: 'turn', swap: 'turn' }[m.k]);
  const long = s => s >= 60 && s % 60 === 0 ? `${s / 60}분` : s > 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  const go = (D, p, o) => Object.assign({ name: '마지막 직선', k: 'avg', D: D > 30 ? 60 : 30, p, win: D, say: `빠르게 올린 뒤 ${long(D)} 그대로` }, o);
  const WARM = {
    keep: () => ({ k: 'band', p: .55, tol: 11, need: 22, lim: 45, say: '같은 속도로 22초 그대로' }),
    up: () => ({ k: 'steps', D: 10, list: [.45, .55, .65], sec: 7, say: '7초마다 조금씩 더 빠르게' }),
    sig: () => ({ k: 'lights', D: 5, p: .62, lo: .5, cnt: 2, sec: 7, ramp: 3, say: '7초 빠르게, 7초 천천히' }),
    relay: () => ({ k: 'swap', D: 10, p: .66, cnt: 4, sec: 7, ramp: 3, say: '우리 팀 차례엔 빠르게, 아니면 천천히' })
  };
  const LAST = {
    blast: () => ({ name: '결승선 스퍼트', k: 'blast', D: 5, p: .85, win: 5, lim: 10, say: '10초 동안 점점 더 빠르게' }),
    go: () => go(20, .85),
    up: () => ({ name: '끝까지 올리기', k: 'steps', D: 10, list: [.65, .75, .84], sec: 8, say: '8초마다 조금씩 더 빠르게' }),
    jump: () => ({ name: '마지막 모글', k: 'pulse', as: 'jump', amp: .5, D: 5, p: .84, cnt: 3, ok: 2, gap: 11, dur: 5, say: '큰 모글이 오면 5초 빠르게', more: '캐릭터가 알아서 넘어요' }),
    gust: S => { const g = S.find(m => m.as === 'gust'); return { name: '마지막 고비', k: 'pulse', as: 'gust', D: 5, p: .82, cnt: 3, ok: 2, gap: 13, dur: 7, say: g ? g.say.replace(/\d+초/, '7초') : '바람이 불면 7초 빠르게', did: g && g.did }; },
    relay: () => ({ name: '마지막 이어달리기', k: 'swap', D: 10, p: .8, cnt: 4, sec: 8, ramp: 3, say: '우리 팀 차례엔 빠르게, 아니면 천천히' }),
    sig: () => ({ name: '마지막 신호', k: 'lights', D: 5, p: .76, lo: .5, cnt: 3, sec: 7, ramp: 3, say: '7초 빠르게, 7초 천천히' }),
    go30: () => go(30, .85, { rest: 24 }), go60: () => go(60, .83, { rest: 24 }), go90: () => go(90, .8, { rest: 30 })
  };
  const PLAN = {
    gc: 'keep-up sig-go up-blast relay-up keep-blast sig-jump up-relay keep-go sig-blast',
    sj: 'keep-go sig-up relay-gust up-jump keep-blast sig-up keep-go up-relay relay-blast',
    gh: 'keep-go up-relay sig-blast relay-up up-jump sig-gust relay-jump keep-sig up-blast',
    yy: 'keep-sig relay-go up-gust sig-up relay-jump keep-go sig-blast up-relay keep-blast'
  };
  const POOL = { start: ['blast', 'go', 'sig'], spin: ['up', 'gust', 'blast', 'relay', 'jump'], hold: ['up', 'jump', 'blast', 'relay'], rise: ['blast', 'go', 'jump', 'gust'], turn: ['go', 'jump', 'blast', 'up'], even: ['go', 'up', 'relay'] };
  /** 한 스테이지의 목표 셋. S 그곳 스테이지 9개(큰 미션), i 몇 번째, at 몇 번째 경기장, iv 인터벌 보스전인 곳인지, two 2분 구간이 나오는 곳인지 */
  function of(id, S, i, at, iv, two) {
    const m = S[i], f = aim(m); let [w, z] = PLAN[id] ? PLAN[id].split(' ')[i].split('-') : [];
    if (!w) { if (iv && i > 5) z = i === 6 ? 'go30' : i === 7 ? (kind(m) === 'long' ? 'go30' : 'go60') : (two ? 'go90' : 'go30'); const L = POOL[f], W = Object.keys(WARM); for (let n = 0; !z || kind(LAST[z](S)) === kind(m) && !/\d/.test(z); n++) z = L[(at + i + n) % L.length]; for (let n = 0; !w || [kind(m), kind(LAST[z](S))].includes(kind(WARM[w]())); n++) w = W[(at * 2 + i + n) % W.length]; }
    const A = Object.assign({ name: '몸풀기', hard: 1, amp: .5 }, WARM[w]()), Z = Object.assign({ hard: 2, amp: m.amp }, LAST[z](S)), cut = o => { o = Object.assign({}, o, { c: m.c, sky: m.sky, n: m.n }); if (o.p) o.p = Math.min(TOP, o.p); if (o.list) o.list = o.list.map(x => Math.min(TOP, x)); return o; };
    return { f, aim: F[f], boss: i > 5, L: [A, m, Z].map(cut) };
  }
  window.DaeseKingdomLegs = { F, TOP, of, kind, aim };
})();
