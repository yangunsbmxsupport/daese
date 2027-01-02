/* 모글 왕국의 인터벌 보스전 셈. 아시아부터 파리까지의 보스는 잡는 동안 진짜 훈련이 되게, '빠르게'와 쉬는 시간을 번갈아 해요.
   화면과는 상관없는 숫자 규칙만 여기에 있어요. 아이들 기록 숫자는 이 파일에 없어요. 기록장에서 읽은 줄을 baseOf에 넣으면 그 자리에서 셈해요.

   1) 시작 값: 아이마다 30초·1분·2분을 평소에 내는 평균 (최고 기록이 아니에요)
   2) 목표: 스테이지에서는 안 올라가고 보스 한 마리마다만 조금씩 올라가요. 33번째 파리에서 시작 값 +30%(grow)
   3) 때린 힘 = 장비 공격력 × 목표를 해낸 정도 × 빠르게 돈 시간. 셋 다 있어야 커요
      - 장비를 다 갖춘 아이는 목표의 90%만 해내도 제 몫을 다 한 것으로 쳐요 (fill 10%). 장비가 모자라면 그만큼 덜 채워 줘요
      - 목표를 넘긴 아이의 남는 힘이 모자란 친구를 채워요 (한 아이에 최대 share 15%)
      - 제 몫을 넘겨 더 빠르게 돌면 조금 더 세져요 (최대 16%)
      - 좋은 장비는 그곳 기준의 1.15배(OVER)까지만 쳐요. 그래서 장비만으로는 못 이겨요 */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mean = L => L.reduce((a, x) => a + x, 0) / L.length, LEN = [30, 60, 120];
  /** 처음 값. 관리자 화면에서 바꿀 수 있어요. sec 지역마다 빠르게 도는 시간의 합(초), rest 쉬는 시간(%), l30·l60·l120 그 길이를 쓸지 */
  const SET = { all: { grow: 30, fill: 10, share: 15, gate: 100 }, area: { as: 90, oc: 150, af: 150, na: 150, sa: 150, eu: 210 } };
  const area0 = id => ({ sec: SET.area[id] || 150, rest: 100, l30: 1, l60: 1, l120: 1 });
  const REST = { 30: 60, 60: 90, 120: 120 }, CAP = { 30: 200, 60: 180, 120: 165 };   // 쉬는 시간(초). CAP은 다치지 않게 두는 목표의 끝(rpm)
  const WARM = 40, COOL = 30, LEAD = 3, OVER = 1.15, FADE = [1, .99, .98, .97, .96];   // 몸풀기, 마무리, 올리는 동안 셈하지 않는 초, 뒤로 갈수록 지치는 몫

  /** 가장 높은 것과 낮은 것을 하나씩 빼고 평균 (네 번 이상일 때). 튀는 값 하나가 목표를 바꾸지 못하게 해요 */
  const trim = L => { const s = L.slice().sort((a, b) => a - b); return s.length > 3 ? mean(s.slice(1, -1)) : mean(s); };
  /** 기록장 '미터' 줄들 → { 30, 60, 120, n }. 한 줄: { min 탄 시간(분), avg 평균, b30, b60, b120 그 기록에서 가장 잘 나온 30초·1분·2분 }
      3분보다 짧은 기록은 잘못 잰 것이 많아 빼요. 2분을 잰 적이 없으면 '그날 전체 평균'과 '1분 기록' 사이로 어림해요 (2분 기록은 반드시 그 사이에 있어요) */
  function baseOf(rows) {
    const L = (rows || []).filter(r => r && +r.min >= 3 && +r.b30 > 20 && +r.b30 < 260 && +r.b60 > 20); if (!L.length) return null;
    const a = trim(L.map(r => +r.b30)), b = trim(L.map(r => +r.b60)), two = L.filter(r => +r.b120 > 20).map(r => +r.b120), guess = L.filter(r => +r.min <= 15 && +r.avg > 20).map(r => (+r.avg + +r.b60) / 2);
    const whole = L.filter(r => +r.min <= 15 && +r.avg > 20).map(r => +r.avg); return { 30: a, 60: b, 120: two.length ? trim(two) : guess.length ? Math.min(b, trim(guess)) : b * .93, all: whole.length ? trim(whole) : 0, n: L.length };
  }
  /** 요즘 평균: 지난 여덟 번 가운데 잘한 절반의 평균, 또는 왕국에서 탄 지난 사흘. rows는 baseOf와 같은 줄, kg는 { 30, 60, 120 } 줄 (둘 다 새 것부터). 기록이 모자라면 null */
  function nowOf(rows, kg) {
    const o = {}; for (const s of LEN) { const a = (rows || []).filter(x => x.min >= 3 && x['b' + s] > 20).slice(0, 8).map(x => x['b' + s]).sort((x, y) => y - x), b = (kg || []).map(x => x[s]).filter(v => v > 20).slice(0, 3), v = Math.max(a.length ? mean(a.slice(0, Math.ceil(a.length / 2))) : 0, b.length ? mean(b) : 0); if (v) o[s] = v; }
    return o[30] && o[60] ? Object.assign({ 120: o[60] * .95 }, o) : null;
  }
  /** 기록이 모자란 아이: 있는 길이로 나머지를 어림해요. 하나도 없으면 null (먼저 byAge로 나이에 맞춰 정하고, 나이도 모르면 첫 번이 재는 판이 돼요) */
  function fillBase(d) {
    const b = Object.assign({}, d.base || {}), r = d.rec || {}; for (const k of [30, 60]) if (!(b[k] > 0) && r[k] > 0) b[k] = r[k] * .87;
    if (!(b[30] > 0)) { if (b[60] > 0) b[30] = b[60] / .8; else if (b[120] > 0) b[30] = b[120] / .76; else return null; } if (!(b[60] > 0)) b[60] = b[30] * .8; if (!(b[120] > 0)) b[120] = b[60] * .95; return { 30: +b[30], 60: +b[60], 120: +b[120], all: +b.all || 0, age: b.age || 0 };   // age: 나이로 어림한 시작 값. '처음보다 30%' 칭찬은 자기 기록이 생긴 뒤에만 해요
  }
  /** 기록이 하나도 없는 아이는 나이로 시작 값을 정해요: 나이가 가장 가까운 아이들 가운데 느린 절반의 평균 (처음부터 너무 높지 않게).
      kids: [{ age, base, n 기록 수 }]. 기록이 두 번 이상인 아이만 봐요. 자기 기록이 한 번이라도 생기면 baseOf가 먼저예요. 나이를 모르거나 견줄 아이가 없으면 null */
  function byAge(age, kids) {
    const L = (kids || []).filter(k => k && k.base && +k.age > 0 && (k.n == null || k.n >= 2)); if (!(+age > 0) || !L.length) return null; const d = Math.min(...L.map(k => Math.abs(k.age - age)));
    const near = L.filter(k => Math.abs(k.age - age) <= d + .01).sort((a, b) => a.base[30] - b.base[30]), low = near.slice(0, Math.ceil(near.length / 2)), o = { age: 1 }; for (const l of LEN) o[l] = mean(low.map(k => k.base[l])); return o;
  }
  /** 대회 연령 부문의 나이. 'Boys 7,8(통합): Boys 8(초2)' → 8, 'Boys 5,6' → 5.5 */
  const ageOf = s => { const m = String(s || '').replace(/\(.*?\)/g, '').split(':').pop().match(/\d+/g); return m ? mean(m.map(Number)) : 0; };
  /** 파리까지 올릴 몫. 이미 빠른 아이는 조금만 (30초 평균 150까지 30%, 170이면 20%, 190부터 10%) */
  const growOf = (base, grow) => { const v = base[30]; return grow / 100 * (v <= 150 ? 1 : v >= 190 ? 1 / 3 : v <= 170 ? 1 - (v - 150) / 60 : 2 / 3 - (v - 170) / 60); };
  /** i번째(0~32) 보스에서 이 아이의 목표. now 요즘 평균. 요즘 평균보다 너무 멀면 장비가 채워 줄 수 있는 데까지만 올려요 */
  function target(base, now, L, i, c, again) {   // again: 이미 이긴 보스를 훈련으로 다시 탈 때. 요즘 평균보다 낮은 목표는 주지 않아요
    const s = base[L], n = Math.max(s, (now && now[L]) || s), g = s * (1 + growOf(base, c.grow) * (i + 1) / 33); return Math.min(CAP[L], Math.max(again ? n : s, Math.min(g, n / (1 - c.fill / 100))));
  }
  /* 실력 관문: 아시아부터 대륙 대왕과 마지막 파리는 팀 평균이 그 보스의 목표만큼 진짜로 올라와야 쓰러져요 (정모님 결정, 1월 2일).
     아이마다 (굴린 회전수 ÷ 관문 목표)를 재서 팀 평균을 내요. 관문 목표는 처음 잰 평균에서 셈하고, 요즘 평균으로 낮추지 않아요.
     빠른 아이는 top까지 쳐 줘서 느린 아이를 채워 줘요. 어쩌다 한 번 잘 나온 날만으로는 못 넘게, 요즘 평균보다 luck% 넘게 빠른 몫은 빼요 (요즘 평균이 오르면 함께 올라가요).
     장비는 다 갖춰도 gear%(파리는 모자란 걸 장비로 채우기로 해서 last%), 재도전은 한 번에 tries%씩 max%까지만 도와요 (공격은 한 번에 hit%씩 hitMax%까지 세져요). 모자라면 1%마다 공격이 steep%씩 약해져요 (아무리 약해도 low는 때려요) */
  const GATE = { gear: 1, last: 4, tries: .15, max: .75, luck: 3, top: 1.15, steep: 11, low: .25, hit: 1, hitMax: 6, less: .27, lessLast: .06, over: 1.04 };
  /** 관문 보스에서 장비가 돕는 만큼. 장비는 둘째 관문이 아니라 조금 돕는 것이라, 한 단계 모자라면 less(파리는 lessLast)만큼만 약해지고 두 단계 모자라면 절반만 때려요. 더 좋은 장비로 실력을 건너뛰지도 못하게 over까지만 세요 */
  const gearAt = (atk, need, low, last) => { const X = last ? GATE.lessLast : GATE.less, s = Math.max(0, (need - atk) / Math.max(1, need - low)), full = s <= 1 ? 1 - X * s : Math.max(0, (1 - X) * (2 - s)); return { full, atk: atk >= need ? Math.min(atk, need * GATE.over) : need * (.5 + .5 * full) }; };
  const gateGoal = (base, L, i, c) => Math.min(CAP[L], base[L] * (1 + growOf(base, c.grow) * (i + 1) / 33 * c.gate / 100));
  /** kids: [{ q 굴린 정도(관문 목표 기준), lim 요즘 평균으로 쳐 줄 수 있는 끝, atk }] → skill 팀 실력(1 = 관문), v 장비와 재도전을 더한 값, k 공격에 곱하는 값 */
  function gate(kids, need, low, tries, last) {
    if (!kids.length) return { skill: 0, v: 0, k: GATE.low }; const skill = mean(kids.map(k => Math.min(k.q, GATE.top, k.lim))), full = mean(kids.map(k => gearAt(k.atk, need, low, last).full));
    const v = skill + full * (last ? GATE.last : GATE.gear) / 100 + Math.min(GATE.max, tries * GATE.tries) / 100; return { skill, v, k: clamp(1 - GATE.steep * (1 - v), GATE.low, 1) * (1 + Math.min(GATE.hitMax, tries * GATE.hit) / 100) };
  }
  /* 시간 안에 잡는 보스: 정해진 시간(분) 동안 쉬지 않고 돌려서 잡아요. 쫓아오는 보스가 없는 곳에만 둬서, 한 판에 새 규칙은 하나예요.
     목표는 올리지 않고 그 아이가 그 시간 동안 낼 수 있는 평균 그대로예요. hp 팀이 평균을 지키면 시간의 이만큼에서 쓰러지는 체력(hpKr은 국내: 처음 만나도 열심히 하면 잡혀요), soon 아무리 세도 시간의 이만큼은 타요, fill 장비가 채워 주는 몫(%) */
  const TIMED = { gh: 2, bj: 2, br: 3, se: 3, bg: 4, sk: 4, vm: 4, vr: 5, mc: 5 }, TIME = { hp: .92, hpKr: .75, soon: .85, fill: 4 };
  /** L초 동안 낼 수 있는 평균. 기록장에는 2분까지만 있어서 그보다 길면 어림한 값이에요: 1분에서 2분으로 갈 때 떨어진 만큼(적어도 3%, 많아도 8%)씩 시간이 두 배가 될 때마다 떨어진다고 봐요.
      3~15분 탄 기록의 전체 평균(all)이 있으면 그보다 낮게는 잡지 않아요 */
  function longOf(b, L) { if (!b || !(b[120] > 0)) return 0; const k = clamp(Math.log2(b[60] / b[120]), .045, .12); return L <= 120 ? b[120] : Math.min(b[120], Math.max(b.all || 0, b[120] * Math.pow(120 / L, k))); }
  const longGoal = (base, now, L) => Math.min(CAP[120] * Math.pow(120 / L, .05), Math.max(longOf(base, L), longOf(now, L)));
  const paris = (base, L, c) => Math.min(CAP[L], base[L] * (1 + growOf(base, c.grow)));
  /** 오늘의 차례를 뽑아요: 켜 둔 길이로 합이 sec이 되게, 2분이 잇달아 나오지 않게, 최대 다섯 번. rnd를 정해 주면 여러 화면이 같은 차례를 뽑아요 */
  function plan(a, rnd) {
    const use = LEN.filter(l => a['l' + l]), ok = use.length ? use : [30], out = []; (function go(L, left) { if (left === 0) { out.push(L); return; } if (L.length >= 5) return; for (const l of ok) if (l <= left && !(l === 120 && L[L.length - 1] === 120)) go(L.concat(l), left - l); })([], Math.round(a.sec / 30) * 30);
    if (!out.length) { const l = ok[0], n = clamp(Math.round(a.sec / l), 1, 7); return Array(n).fill(l); } return out[Math.floor((rnd || Math.random)() * out.length) % out.length];
  }
  const restOf = (l, a) => Math.round(REST[l] * a.rest / 100 / 5) * 5, total = (L, a) => WARM + COOL + L.reduce((s, l, i) => s + l + (i < L.length - 1 ? restOf(l, a) : 0), 0);
  /** 팀 셈. kids: [{ q 목표를 해낸 정도(1 = 목표), atk 장비 }], need 그곳 기준 공격력 → 아이마다 f(제 몫)와 atk(쳐 주는 공격력) */
  function score(kids, need, c, low) {
    const L = kids.map(k => { const full = clamp((k.atk / need - .5) / .5, 0, 1), room = c.fill / 100, near = clamp((k.q - (1 - room * 3)) / Math.max(.01, room * 2), 0, 1); return { q: k.q, e: 1 - room * full, g: k.q < 1 ? Math.min(1 - k.q, room * full) * near : 0, s: 0, atk: clamp(k.atk, need * low, need * OVER) }; });
    let pool = L.reduce((a, k) => a + clamp(k.q - 1, 0, .2), 0); const want = k => Math.min(c.share / 100, Math.max(0, 1 - k.q - k.g)), miss = L.reduce((a, k) => a + want(k), 0), part = miss > 0 ? Math.min(1, pool / miss) : 0;
    for (const k of L) { k.s = want(k) * part; const v = k.q + k.g + k.s; k.f = v >= .9999 ? 1 + clamp(k.q - k.e, 0, .2) * .8 : Math.max(.1, 1 - 4 * (1 - v)); } return L;
  }
  window.DaeseKingdomDrill = { SET, LEN, WARM, COOL, LEAD, FADE, CAP, area0, baseOf, nowOf, byAge, ageOf, fillBase, growOf, target, GATE, gateGoal, gate, gearAt, TIMED, TIME, longOf, longGoal, paris, plan, restOf, total, score, trim };
})();
