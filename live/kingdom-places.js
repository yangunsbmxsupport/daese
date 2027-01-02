/* 대세 모글 왕국의 경기장 자료. 한 곳에 한 줄이에요. 곳마다 스테이지 9개와 보스 하나.
   순서대로 열리고, 대륙의 마지막 줄이 대륙 대왕(king)이에요.
   - 보스 체력은 대륙마다 알맞은 장비 공격력(need, 처음 자전거와 기본 옷 = 100)에서 저절로 계산돼요.
     상점의 표(live/gear.js의 NEED)가 있으면 그 숫자를 쓰고, 없으면 아래 need를 써요. 유럽은 첫 곳부터 파리까지 조금씩 올라가요
   - hp: 보스 체력 배수. 1이면 아이 8명이 그 장비로 평소 기록만큼 타서 첫 도전에 겨우 이겨요 (국내).
         1.2면 서너 번(아시아부터), 1.2면 도전할 때마다 약점을 찾아 공격이 5%씩 세져요.
         아시아부터 대륙 대왕과 파리는 체력이 아니라 팀 실력이 관문이에요 (live/kingdom-drill.js의 GATE)
   - per: 8명보다 1명 많거나 적을 때 바뀌는 보스 체력. 국내는 3%, 아시아부터 파리까지는 8%예요 (정모님 결정, 1월 2일). 모두 처음 값이고, 관리자가 난이도 조절에서 바꿔요
   - pay: [스테이지, 보스]를 깼을 때 받는 땀방울. 뒤로 갈수록 많아요. 상점의 표(gear.js의 BONUS)가 있으면 그 숫자를 써요
   - hill 출발대 높이(m), len 코스 길이(m): 공개된 숫자만 적어요. 모르면 비워 둬요
   - old: 지금은 없거나 확인이 안 되는 곳. 화면에 '옛 대회 코스'라고 적어요
   경기장이 있는지는 2027-01-02에 UCI·각 나라 연맹·경기장 누리집에서 확인했어요 */
(function () {
  const REGIONS = [
    { id: 'kr', name: '국내', need: 100, pay: [5, 50] }, { id: 'as', name: '아시아', need: 200, pay: [10, 100] }, { id: 'oc', name: '오세아니아', need: 320, pay: [10, 150] }, { id: 'af', name: '아프리카', need: 360, pay: [10, 150] },
    { id: 'na', name: '북미', need: 460, pay: [15, 200] }, { id: 'sa', name: '남미', need: 620, pay: [20, 250] }, { id: 'eu', name: '유럽', need: 680, pay: [25, 300], last: '파리', lastNeed: 1250 }
  ];
  const PLACES = [
    { r: 'kr', id: 'gc', name: '갑천누리길 펌프트랙', land: '대전', who: '바위 군주', boss: '그라논', hp: 0.97 },
    { r: 'kr', id: 'sj', name: '세종 BMX 경기장', land: '세종', who: '안개 군주', boss: '무영', hp: 0.97 },
    { r: 'kr', id: 'gh', name: '강화 BMX 경기장', land: '강화', who: '갯벌 군주', boss: '머드론', hp: 0.98 },
    { r: 'kr', id: 'yy', name: '양양 BMX 경기장', land: '양양', who: '파도 대왕', boss: '해일', hp: 1, king: 1 },
    { r: 'as', id: 'ng', name: '나고야 BMX 코스', land: '일본 나고야', who: '강철 군주', boss: '기어론', hp: 1.2, per: .08 },
    { r: 'as', id: 'tk', name: '아리아케 BMX 코스', land: '일본 도쿄', who: '네온 군주', boss: '네온칸', hp: 1.2, per: .08, old: 1 },
    { r: 'as', id: 'bj', name: '먼터우거우 BMX 기지', land: '중국 베이징', who: '성벽 군주', boss: '바르칸', hp: 1.2, per: .08, hill: 8 },
    { r: 'as', id: 'zj', name: '충리 자전거 공원', land: '중국 장자커우', who: '설산 군주', boss: '빙호', hp: 1.2, per: .08, hill: 8, len: 450 },
    { r: 'as', id: 'th', name: '카몬 스포츠 파크', land: '태국 방콕', who: '폭풍 군주', boss: '템페온', hp: 1.2, per: .08 },
    { r: 'as', id: 'ph', name: '타가이타이 BMX 파크', land: '필리핀 타가이타이', who: '화산 군주', boss: '마그론', hp: 1.2, per: .08, hill: 5 },
    { r: 'as', id: 'id', name: '문차르 BMX 서킷', land: '인도네시아 바뉴왕이', who: '밀림 대왕', boss: '자르간', hp: .95, per: .08, king: 1, hill: 8, len: 465 },
    { r: 'oc', id: 'br', name: '브리즈번 슈퍼크로스 센터', land: '호주 브리즈번', who: '산호 군주', boss: '코랄드', hp: 1.2, per: .08, hill: 8, len: 400 },
    { r: 'oc', id: 'rt', name: '테 파파 오 테 카우리', land: '뉴질랜드 로토루아', who: '간헐천 대왕', boss: '스티몬', hp: .95, per: .08, king: 1, hill: 8, len: 440 },
    { r: 'af', id: 'pm', name: '피터마리츠버그', land: '남아프리카공화국', who: '협곡 대왕', boss: '카르노', hp: .95, per: .08, king: 1, hill: 8, old: 1 },
    { r: 'na', id: 'hs', name: '휴스턴 바이크 파크', land: '미국 휴스턴', who: '붉은 흙 군주', boss: '레드혼', hp: 1.2, per: .08 },
    { r: 'na', id: 'sr', name: '새러소타 BMX', land: '미국 새러소타', who: '태풍 군주', boss: '사이칸', hp: 1.2, per: .08, hill: 8 },
    { r: 'na', id: 'us', name: '록힐 BMX 슈퍼크로스', land: '미국 록힐', who: '천둥 대왕', boss: '우르칸', hp: .95, per: .08, king: 1, hill: 8 },
    { r: 'sa', id: 'se', name: '산티아고 스포츠 센터', land: '아르헨티나 산티아고델에스테로', who: '태양 군주', boss: '솔라크', hp: 1.2, per: .08, hill: 8 },
    { r: 'sa', id: 'bg', name: '엘 살리트레 BMX', land: '콜롬비아 보고타', who: '고원 군주', boss: '알티온', hp: 1.2, per: .08, hill: 8, len: 450 },
    { r: 'sa', id: 'md', name: '메데인 슈퍼크로스', land: '콜롬비아 메데인', who: '가시덩굴 군주', boss: '스피나', hp: 1.2, per: .08, hill: 8 },
    { r: 'sa', id: 'rj', name: '데오도루 올림픽 BMX 센터', land: '브라질 리우', who: '북소리 대왕', boss: '비트란', hp: .95, per: .08, king: 1, hill: 8, len: 400 },
    { r: 'eu', id: 'sk', name: '사카리아 BMX 경기장', land: '튀르키예 사카리아', who: '황금 군주', boss: '오르단', hp: 1.2, per: .08 },
    { r: 'eu', id: 'vm', name: '발미에라 BMX 트랙', land: '라트비아 발미에라', who: '서리 군주', boss: '프로스칸', hp: 1.2, per: .08, hill: 8, len: 330 },
    { r: 'eu', id: 'st', name: '슈투트가르트 슈퍼크로스', land: '독일 슈투트가르트', who: '톱니 군주', boss: '메카르', hp: 1.2, per: .08, hill: 8, len: 430 },
    { r: 'eu', id: 'vr', name: '베로나 BMX 아레나', land: '이탈리아 베로나', who: '메아리 군주', boss: '에코론', hp: 1.2, per: .08, hill: 8, len: 420 },
    { r: 'eu', id: 'zd', name: '졸더 BMX', land: '벨기에 졸더', who: '엔진 군주', boss: '터보크', hp: 1.2, per: .08, hill: 8, len: 418 },
    { r: 'eu', id: 'pd', name: '파펀달', land: '네덜란드 아른험', who: '바람 군주', boss: '윈드렌', hp: 1.2, per: .08, hill: 8 },
    { r: 'eu', id: 'cp', name: '코펜하겐 BMX', land: '덴마크 코펜하겐', who: '심해 군주', boss: '아비슨', hp: 1.2, per: .08, len: 400 },
    { r: 'eu', id: 'mc', name: '맨체스터 BMX 아레나', land: '영국 맨체스터', who: '철문 군주', boss: '가르덴', hp: 1.2, per: .08, hill: 8 },
    { r: 'eu', id: 'gl', name: '글래스고 BMX 센터', land: '영국 글래스고', who: '뿔피리 군주', boss: '하이론', hp: 1.2, per: .08, hill: 8, len: 400 },
    { r: 'eu', id: 'ld', name: '리 밸리 벨로파크', land: '영국 런던', who: '폭우 군주', boss: '레인크', hp: 1.2, per: .08 },
    { r: 'eu', id: 'sa', name: '사리앙 BMX', land: '프랑스 사리앙', who: '돌풍 군주', boss: '미스트론', hp: 1.2, per: .08, hill: 8, len: 410 },
    { r: 'eu', id: 'pr', name: '생캉탱앙이블린 BMX 경기장', land: '프랑스 파리', who: '잠금의 왕', boss: '락시온', hp: 1.1, per: .08, king: 1 }
  ];
  const SHOP = (window.DaeseGear || {}).NEED || [], need = (name, n) => +(SHOP.find(x => x[0] === name) || [])[1] || n, PAYS = (window.DaeseGear || {}).BONUS || {};
  const pay = (g, p) => { const x = PAYS[p.id === 'pr' && PAYS[g.last] ? g.last : g.name] || [g.pay[0], g.pay[1], g.pay[1]]; return { stage: +x[0], boss: +(p.king ? x[2] || x[1] : x[1]) }; };   // 상점 표: 대륙: [스테이지, 보스, 대륙 대왕]
  let low = 0;   // 한 단계 아래 장비의 공격력 (파리는 유럽 첫 장비)
  for (const g of REGIONS) {
    const L = PLACES.filter(p => p.r === g.id), a = need(g.name, g.need), b = g.last ? need(g.last, g.lastNeed) : a;
    L.forEach((p, i) => { p.low = p.id === 'pr' ? a : low || a / 2; p.atk = Math.round(a + (b - a) * i / Math.max(1, L.length - 1)); p.pay = pay(g, p); p.at = i; p.of = L.length; });
    low = b;
  }
  /** 경기장 그림 파일과 판 번호(고치면 올려요). 그 경기장을 열 때만 받아요. 유럽 둘째·셋째 파일은 첫째 파일의 도구를 써요. 대전(gc)은 기본 파일에 있어요 */
  const FILES = { kr: 2, as: 2, oc: 1, af: 1, na: 1, sa: 1, eu1: 1, eu2: 1, eu3: 1 }, name = f => `kingdom-${f}.js?v=${FILES[f]}`;
  for (const p of PLACES) p.files = p.id === 'gc' ? [] : p.r !== 'eu' ? [name(p.r)] : p.at < 4 ? [name('eu1')] : [name('eu1'), name(p.at < 8 ? 'eu2' : 'eu3')];
  window.DaeseKingdomPlaces = { REGIONS, PLACES };
})();
