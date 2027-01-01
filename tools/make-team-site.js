#!/usr/bin/env node
/* 다른 팀용 사이트 만들기 (대세 코드 → 새 팀 폴더)
 *
 *   node tools/make-team-site.js <새 팀 team-config.js> <새 팀 그림 폴더> <만들 폴더>
 *
 * 하는 일
 *  1. 이 저장소 파일을 <만들 폴더>로 복사해요 (.git, tools 빼고)
 *  2. team-config.js를 새 팀 것으로 바꾸고, 그림 폴더의 그림(app-180/192/512.png, dmark-64.png, dmark-96.webp,
 *     로고)을 icons/에 넣어요. 우리 팀 로고·독수리 그림은 지워요
 *  3. 우리 팀 기록(대회 결과, 예전 랩)과 기록장 명단을 비워요
 *     새 팀 team-config.js 옆에 races.json이 있으면 그 팀 대회 결과(이니셜만)를 넣어요
 *  4. 화면 글자의 '대세', 팀 이름을 새 팀 것(brand, site, name …)으로 바꿔요
 *  5. theme: 'light'이면 모든 색을 흰 바탕용으로 바꿔요 (핑크 강조 → 검정, accent가 있으면 그 색)
 *
 * 대세를 고친 뒤 새 팀 사이트에도 넣고 싶으면, 이 스크립트를 다시 돌려서 나온 폴더를 새 팀 저장소에 덮어쓰면 돼요.
 * (새 팀 저장소의 team-config.js 'api'는 그쪽 기록장 주소라서, 덮어쓰기 전에 그 파일을 이 스크립트 입력으로 쓰세요)
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const [cfgPath, assetDir, out] = process.argv.slice(2);
if (!cfgPath || !assetDir || !out) { console.error('쓰는 법: node tools/make-team-site.js <team-config.js> <그림 폴더> <만들 폴더>'); process.exit(1); }
const ROOT = path.resolve(__dirname, '..');
const cfgSrc = fs.readFileSync(cfgPath, 'utf8');
const box = { window: {} }; vm.runInNewContext(cfgSrc, box);
const T = box.window.DAESE_TEAM || {};
const BRAND = T.brand || T.site || '';
if (!BRAND) { console.error('team-config.js에 brand(짧은 이름)나 site가 있어야 해요'); process.exit(1); }

// ---------- 1. 복사 ----------
const SKIP = new Set(['.git', 'tools', 'node_modules']);
fs.rmSync(out, { recursive: true, force: true });
(function copy(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    if (SKIP.has(f)) continue;
    const s = path.join(src, f), d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) copy(s, d); else fs.copyFileSync(s, d);
  }
})(ROOT, out);
const P = f => path.join(out, f);

// ---------- 2. 설정·그림 ----------
// 같은 깃허브 계정 아래 대세와 나란히 올리면 브라우저 저장 공간을 같이 써요. store가 없으면 브랜드 이름으로 정해 넣어요
let cfgOut = cfgSrc;
if (!/^[a-z0-9_-]{2,30}$/i.test(T.store || '')) {
  const slug = (BRAND.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'team').slice(0, 20);
  cfgOut = cfgOut.replace(/window\.DAESE_TEAM\s*=\s*\{/, m => m + `\n  store: '${slug}',                  // 이 사이트의 브라우저 저장 칸 이름표 (다른 팀 사이트와 안 섞이게)`);
  console.log(`store가 없어서 '${slug}'로 넣었어요`);
}
fs.writeFileSync(P('team-config.js'), cfgOut);
const CFGV = parseInt(require('crypto').createHash('md5').update(cfgOut).digest('hex').slice(0, 7), 16) % 100000;
for (const f of ['logo-jump.webp', 'eagle.webp']) fs.rmSync(P('icons/' + f), { force: true });
for (const f of fs.readdirSync(assetDir)) fs.copyFileSync(path.join(assetDir, f), P('icons/' + f));

// ---------- 3. 우리 팀 기록·명단 비우기 ----------
for (const f of ['board/races.json', 'board/past-laps.json']) {
  const j = JSON.parse(fs.readFileSync(P(f), 'utf8')); j.rows = []; j.updated = '';
  fs.writeFileSync(P(f), JSON.stringify(j, null, 1) + '\n');
}
const teamRaces = path.join(path.dirname(path.resolve(cfgPath)), 'races.json');
if (fs.existsSync(teamRaces)) {
  const t = JSON.parse(fs.readFileSync(teamRaces, 'utf8'));
  const j = JSON.parse(fs.readFileSync(P('board/races.json'), 'utf8'));
  if (JSON.stringify(t.headers) !== JSON.stringify(j.headers)) { console.error('races.json 칸 이름이 대세 것과 달라요'); process.exit(1); }
  if (/"[가-힣]{2,4}"/.test(JSON.stringify((t.rows || []).map(r => r[1])))) { console.error('races.json 이니셜 칸에 이름이 있어요'); process.exit(1); }
  j.rows = t.rows || []; j.updated = t.updated || ''; j.source = t.source || j.source;
  fs.writeFileSync(P('board/races.json'), JSON.stringify(j, null, 1) + '\n');
  console.log('대회 결과 ' + j.rows.length + '줄 넣음');
}
let gs = fs.readFileSync(P('apps-script/Code.gs'), 'utf8');
gs = gs.replace(/^const ROSTER = \[[^\]]*\];/m, 'const ROSTER = [];')
       .replace(/^const AUTO_RENAME = \{[^}]*\};/m, 'const AUTO_RENAME = {};')
       .replace(/\bYHD\b/g, 'HGD').replace('HD → HGD', 'GD → HGD');
fs.writeFileSync(P('apps-script/Code.gs'), gs);

// ---------- 4·5. 글자와 색 ----------
const TEXT_EXT = /\.(html|js|gs|svg|webmanifest|md|json)$|^LICENSE$/;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (TEXT_EXT.test(f)) files.push(p); } })(out);

const subtitle = T.subtitle || T.name || '';
const swaps = [
  ['DAESE · 대전BMX유소년팀 훈련 연구소', T.copyright || BRAND],
  ['대전·세종 = 대세!', BRAND + ' = 같이 달리는 팀!'],
  ['대전·세종 BMX 레이싱 팀의 훈련 도구 모음이에요.', (T.name || BRAND) + ' 훈련 도구 모음이에요.'],
  ['경기장 칩(대전 갑천누리길 펌프트랙·세종·강화·양양)', '경기장 칩(' + ((T.weather || []).map(w => w.name).join('·') || '경기장') + ')'],
  ['대전 독수리!', BRAND + ' 독수리!'],
  ['대전BMX유소년팀 훈련 연구소', subtitle],
  ['대전 BMX 레이싱 팀 로고', T.logoAlt || BRAND],
  ['대전BMX유소년팀', T.name || BRAND],
  ['`강화/세종/양양 기록(초)`', '`' + (T.trackVenues || ['기타']).join('/') + ' 기록(초)`'],
  ['`roadVenues`)를', '`roadVenues`: ' + (T.roadVenues || ['기타']).join('·') + ')를'],
  ['경기장(강화·세종·양양)', '경기장(' + (T.trackVenues || ['기타']).join('·') + ')'],
  ['장소(대전 펌프트랙·세종 경기장 일반 도로·기타)', '장소(' + (T.roadVenues || ['기타']).join('·') + ')'],
  // 예시 이니셜은 새 팀의 실제 아이와 겹치지 않게 흔치 않은 조합을 써요 (RAW FLOW에는 JSH가 실제로 있어요)
  ["['KCS', 41, 118], ['LYH', 29, 76], ['GMS', 38, 160], ['JSH', 45, 205]", "['KMS', 41, 118], ['LJH', 29, 76], ['PSY', 38, 160], ['KTY', 45, 205]"],
  ['KCS: 380, GMS: 600', 'KMS: 380, PSY: 600'],
  ['대세 연구소', T.site || BRAND],
  ['대세', BRAND],
  ['icons/logo-jump.webp', T.logo || 'icons/x.webp'],
];

// 페이지에 있는 id (#cad 같은 선택자를 색으로 잘못 바꾸지 않게)
const ids = new Set();
for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bid="([\w-]+)"/g)) ids.add(m[1].toLowerCase());

// ---- 흰 바탕 색 바꾸기 ----
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s, l];
}
function rgb(h, s, l) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
}
// accent: '#e10600' 처럼 적으면 핑크 강조 자리에 그 색을 써요 (없으면 검정)
const ACC = /^#[0-9a-f]{6}$/i.test(T.accent || '') ? hsl(...[1, 3, 5].map(i => parseInt(T.accent.slice(i, i + 2), 16))) : null;
const ACCN = !ACC || ACC[1] < .15 ? '검정' : [[15, '빨강'], [45, '주황'], [70, '노랑'], [165, '초록'], [250, '파랑'], [290, '보라'], [345, '분홍'], [361, '빨강']].find(([h]) => ACC[0] < h)[1];
// 어두운 색 ↔ 밝은 색을 뒤집고, 핑크(강조색)는 검정(또는 accent)으로
function light(r, g, b) {
  if (r === 0x5f && g === 0xe0 && b === 0x8c) return [0x15, 0x80, 0x3d];  // 코치 이니셜 초록: 흰 바탕에서 글자로 읽히게 진하게
  if (r === 0 && g === 0xe0 && b === 0x7a) return [0x0b, 0x8f, 0x4b];     // 저장했어요·목표 % 초록: 흰 바탕에서 읽히게 진하게
  let [h, s, l] = hsl(r, g, b);
  const pink = s > .45 && h >= 305 && h <= 348;
  if (pink) {
    if (ACC) {                                                      // 팀 강조색(accent)이 있으면 핑크 자리에 그 색
      if (l >= .5) return rgb(ACC[0], ACC[1], ACC[2]);
      return rgb(ACC[0], Math.min(1, ACC[1]) * .8, Math.min(.96, 1 - l * .45));
    }
    if (l >= .5) return rgb(0, 0, Math.max(.06, (1 - l) * .25));   // 밝은 핑크 글자·막대 → 검정
    return rgb(0, 0, Math.min(.96, 1 - l * .45));                   // 어두운 핑크 바탕 → 옅은 회색
  }
  if (s < .15) {                                                    // 회색 계열: 밝기만 뒤집기
    const L = l < .12 ? 1 - l * .55 : 1 - l;                        // 아주 어두운 칸 바탕은 조금 더 밝게
    return rgb(0, 0, Math.max(0, Math.min(1, L)));
  }
  let L = 1 - l;                                                    // 색이 있는 것: 색은 두고 밝기 뒤집기
  if (l >= .45) L = Math.min(L, .42);                               // 밝은 색 글자 → 흰 바탕에서 읽히게 진하게
  if (h >= 40 && h <= 70 && l >= .45) L = Math.min(L, .36);         // 노랑은 더 진하게
  if (h >= 250 && h <= 290 && l >= .45) L = Math.max(L, .4);         // 연보라(어른 이니셜)는 너무 검게 안 되게: 흰 바탕에서도 보라로 보여요
  return rgb(h, s, Math.max(.2, Math.min(.97, L)));
}
const hex2 = n => n.toString(16).padStart(2, '0');
function mapHex(m) {
  let x = m.slice(1).toLowerCase();
  if ((x.length === 3 || x.length === 4) && ids.has(x)) return m;          // 선택자
  if (x.length === 3 || x.length === 4) x = [...x].map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16));
  const a = x.length === 8 ? x.slice(6) : '';
  const [R, G, B] = light(r, g, b);
  return '#' + hex2(R) + hex2(G) + hex2(B) + a;
}
// 경기 화면 그림(경기장, 선수 옷)은 밤 경기장 그대로 두고, 강조하는 분홍만 그 팀 색으로 바꿔요. 팔레트의 색과 색 이름은 안 건드려요
const SCENE = new Set(['live/race.js', 'live/rider.js', 'live/bikes.js']);
const ACC_RGB = ACC && ACC[1] >= .15 ? 'rgb(' + [1, 3, 5].map(i => parseInt(T.accent.slice(i, i + 2), 16)).join(',') + ')' : 'rgb(255,255,255)';
function themeColors(s) {
  s = s.replace(/color-scheme:\s*dark/g, 'color-scheme:light');
  s = s.replace(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g, (m, i, all) => {
    const prev = all[i - 1] || '';
    if (/[\w&]/.test(prev)) return m;                                        // URL 조각, &#… 같은 것
    if (all.slice(Math.max(0, i - 4), i) === 'PR ' || /\(#$/.test(all.slice(i - 1, i + 1))) return m;
    if (m === '#cad' || m === '#add') return m;                              // 색이 아니라 칸 이름(id)이에요. 바꾸면 케이던스 색·사용법 그림이 멈춰요
    return mapHex(m);
  });
  s = s.replace(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(,[^()]*(?:\([^()]*\)[^()]*)*)?\)/g, (m, r, g, b, a) => {
    const [R, G, B] = light(+r, +g, +b);
    return (a ? 'rgba(' : 'rgb(') + R + ',' + G + ',' + B + (a || '') + ')';
  });
  return s;
}

for (const f of files) {
  let s = fs.readFileSync(f, 'utf8'); const o = s;
  const rel = path.relative(out, f);
  if (rel !== 'team-config.js') {
    for (const [a, b] of swaps) s = s.split(a).join(b);
    if (!rel.startsWith('apps-script')) s = s.replace(/\bYHD\b/g, 'HGD');
    // 검색용 설명(대세 화면을 자세히 적은 글)은 새 팀에 맞지 않아서 제목 한 줄로 바꿔요
    if (/\.html$/.test(f)) {
      const t = (s.match(/<title>([^<]*)<\/title>/) || [])[1] || BRAND;
      s = s.replace(/<meta name="claude:search" content="[^"]*">/, `<meta name="claude:search" content="${t}: ${T.site || BRAND} BMX 훈련 도구 페이지예요.">`);
    }
  }
  if (SCENE.has(rel)) { if (T.theme === 'light' || T.accent) s = s.split('rgb(255,61,154)').join(ACC_RGB); }
  else if (T.theme === 'light' && /\.(html|js|svg|webmanifest)$/.test(f) && rel !== 'team-config.js' && !rel.startsWith('apps-script')) {
    s = themeColors(s);
    s = s.replace(/흰 날짜가 훈련한 날/g, '검은 날짜가 훈련한 날').replace(/검은 화면에 분홍/g, '흰 화면에 분홍');
    if (rel === 'daese.js') s = s.replace(/(\.ds-lookb\{[^}]*?background:)rgba\(255,255,255,/, '$1rgba(0,0,0,');   // 꾸미기 창은 어느 팀이나 어두운 창이라 뒤도 어둡게
    if (rel === path.join('live', 'index.html')) s = s.replace(/(#findBtn\{border-color:)(#[0-9a-f]+);color:#[0-9a-f]+/, '$1$2;color:$2').replace(/#raceBtn\{border-color:#[0-9a-f]+;color:#[0-9a-f]+\}/, '#raceBtn{border-color:#006780;color:#006780}');   // 밝은 회색 단추 위 글자가 또렷하게
    if (rel === path.join('guide', 'index.html')) s = s.replace(/border-color:#[0-9a-f]+;color:#[0-9a-f]+(">경기 화면<)/, 'border-color:#006780;color:#006780$1');   // 사용법 그림의 같은 단추도
    if (!/^fun\/q\d+\.js$/.test(rel)) s = s.replace(/분홍/g, ACCN);   // 퀴즈 문제는 진짜 색 이름이라 그대로 둬요
    // 글로 적은 색 이름(분홍 동그라미 등)도 그 팀 색으로
    // 흰 바탕에서 눈송이가 검은 점이 되지 않게 옅은 하늘빛으로
    if (rel === 'daese.js') s = s.replace("fx === 'snow' && !f.emo) { g.fillStyle = 'rgba(0,0,0,.85)'", "fx === 'snow' && !f.emo) { g.fillStyle = 'rgba(140,170,205,.75)'");
  }
  // 보드 예시 데이터의 이니셜은 우리 팀 아이들 것이라 예시 이니셜로 바꿔요
  if (rel === path.join('board', 'index.html')) s = s.replace(/const riders = \{ HGD: 1, KJW: 1\.25, LSY: 0\.85, PMK: 1\.1, CYJ: 0\.95, KKY: 1\.3 \}[^\n]*/,
    "const riders = { HGD: 1, KMS: 1.25, LJH: 0.85, PSY: 1.1, CDW: 0.95, KTY: 1.3 }, rows = [];");
  // 팀 설정이 바뀌면 폰이 예전 설정을 쓰지 않게, 설정 내용으로 만든 숫자를 ?v= 에 붙여요
  if (/\.html$/.test(f)) s = s.replace(/team-config\.js\?v=\d+/g, 'team-config.js?v=' + CFGV);
  if (s !== o) fs.writeFileSync(f, s);
}
console.log('만들었어요:', out, '(파일', files.length + '개 확인)');
