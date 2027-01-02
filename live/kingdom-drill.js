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
  const SET = { all: { grow: 30, fill: 10, share: 15 }, area: { as: 90, oc: 150, af: 150, na: 150, sa: 150, eu: 210 } };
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
    return { 30: a, 60: b, 120: two.length ? trim(two) : guess.length ? Math.min(b, trim(guess)) : b * .93, n: L.length };
  }
  /** 기록이 모자란 아이: 있는 길이로 나머지를 어림해요. 하나도 없으면 null (먼저 byAge로 나이에 맞춰 정하고, 나이도 모르면 첫 번이 재는 판이 돼요) */
  function fillBase(d) {
    const b = Object.assign({}, d.base || {}), r = d.rec || {}; for (const k of [30, 60]) if (!(b[k] > 0) && r[k] > 0) b[k] = r[k] * .87;
    if (!(b[30] > 0)) { if (b[60] > 0) b[30] = b[60] / .8; else if (b[120] > 0) b[30] = b[120] / .76; else return null; } if (!(b[60] > 0)) b[60] = b[30] * .8; if (!(b[120] > 0)) b[120] = b[60] * .95; return { 30: +b[30], 60: +b[60], 120: +b[120], age: b.age || 0 };   // age: 나이로 어림한 시작 값. '처음보다 30%' 칭찬은 자기 기록이 생긴 뒤에만 해요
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
  function target(base, now, L, i, c) {
    const s = base[L], n = Math.max(s, (now && now[L]) || s), g = s * (1 + growOf(base, c.grow) * (i + 1) / 33); return Math.min(CAP[L], Math.max(s, Math.min(g, n / (1 - c.fill / 100))));
  }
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
  window.DaeseKingdomDrill = { SET, LEN, WARM, COOL, LEAD, FADE, CAP, area0, baseOf, byAge, ageOf, fillBase, growOf, target, paris, plan, restOf, total, score, trim };
})();
