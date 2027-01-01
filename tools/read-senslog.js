#!/usr/bin/env node
/* 센서 로그 읽기 (senslog.js가 적은 글 → 표와 의심 구간)
 *   node tools/read-senslog.js <로그 글이 든 파일> [--all]
 * 파일에는 센서 로그 시트의 '로그' 칸 글(v1 …)을 그대로 넣어요. --all이면 신호를 모두 보여 줘요.
 * 케이던스가 뚝 떨어진 곳마다 센서가 보낸 값을 보고 까닭을 짚어요:
 *   한 바퀴 놓침(걸린 시간이 앞 바퀴의 거의 두 배·세 배) · 신호가 안 옴 · 연결 끊김. 진짜로 한 바퀴 쉰 것과 센서가 놓친 것은 값만으로는 못 가려서 앞뒤 바퀴를 같이 봐요 */
'use strict';
const fs = require('fs');
function decode(text) {
  const out = [], dev = {}; let t = 0;
  for (const w of text.trim().split(/\s+/).slice(1)) {
    const m = /^([0-9a-z]+)(.*)$/.exec(w); if (!m) continue;
    t += parseInt(m[1], 36) / 100; const s = m[2], n = x => parseInt(x, 36);
    if (s[0] === '=') out.push({ t, show: n(s.slice(1)) });
    else if (s[0] === '!') { out.push({ t, ev: s[1], dev: s[2] || '' }); if (s[1] === 'D') delete dev[s[2]]; }
    else {
      const c = s[0], [b, w] = s.slice(1).split(':'), d = dev[c] || (dev[c] = {}), e = { t, dev: c, gap: d.t == null ? null : t - d.t };
      d.t = t; if (w != null) d.w = n(w); if (d.w != null) e.w = d.w;
      if (b[0] === '*') e.same = n(b.slice(1)); else if (b[0] === '~') e.cad = n(b.slice(1)) / 2; else if (b[0] === '@') e.first = b.slice(1).split('.').map(n); else if (b) { const [r, q] = b.split('.').map(n); e.rev = r; e.sec = q / 1024; if (r > 0 && q > 0) e.rpm = r / q * 1024 * 60; } else e.same = 1;
      out.push(e);
    }
  }
  return out;
}
const EV = { C: '센서 연결', D: '센서 끊김', H: '화면 가림', V: '화면 다시 봄', B: '시작', P: '일시정지', E: '종료', G: '경기 출발', F: '경기 끝', X: '로그 끝' };
function why(ev) {
  const res = [], last = {};
  let shown = 0;
  ev.forEach(e => {
    if (e.show != null) { if (shown >= 40 && e.show < shown * .7) { const near = ev.filter(x => x.dev && x.t <= e.t + .01 && x.t > e.t - 1), p = near.reverse().find(x => x.rev > 0), cut = ev.find(x => x.ev === 'D' && x.t <= e.t && x.t > e.t - 4), sil = ev.filter(x => x.dev && !x.ev && x.t < e.t).pop();
      let s = '까닭 모름';
      if (e.show === 0) s = cut ? '센서 연결이 끊김' : sil && e.t - sil.t > 2.5 ? '신호가 안 옴' : '발을 멈춤 (신호는 오는데 바퀴가 안 늘어남)';
      else if (p) { const one = p.sec / p.rev, prev = 60 / shown, lost = p.sec / prev - p.rev; s = Math.abs(lost - Math.round(lost)) < .2 && lost > .7 ? `한 신호에서 ${p.rev}바퀴에 ${p.sec.toFixed(2)}초 (앞이라면 ${(prev * p.rev).toFixed(2)}초): ${Math.round(lost)}바퀴를 센서가 놓쳤거나 한 바퀴 쉰 모양` : `한 바퀴 ${one.toFixed(2)}초로 늦어짐: 진짜로 느려진 모양`; }
      res.push({ t: e.t, from: shown, to: e.show, s }); } shown = e.show; }
  });
  return res;
}
module.exports = { decode, why };
if (require.main === module) {
  const f = process.argv[2]; if (!f) { console.error('쓰는 법: node tools/read-senslog.js <로그 글 파일> [--all]'); process.exit(1); }
  const a = decode(fs.readFileSync(f, 'utf8')), end = a.length ? a[a.length - 1].t : 0, gaps = {};
  a.forEach(e => { if (e.gap != null) (gaps[e.dev] = gaps[e.dev] || []).push(e.gap / (e.same || 1)); });
  console.log(`길이 ${end.toFixed(0)}초`, Object.entries(gaps).map(([k, v]) => `센서 ${k}: 신호 사이 보통 ${v.sort((x, y) => x - y)[v.length >> 1].toFixed(2)}초, 가장 길게 ${v[v.length - 1].toFixed(1)}초`).join(' · '));
  a.filter(e => e.ev).forEach(e => console.log(e.t.toFixed(1).padStart(7) + '초', EV[e.ev] || e.ev, e.dev));
  console.log('뚝 떨어진 곳'); why(a).forEach(x => console.log(x.t.toFixed(1).padStart(7) + '초', `${x.from} → ${x.to}`, x.s));
  if (process.argv[3] === '--all') a.forEach(e => console.log(JSON.stringify(e)));
}
