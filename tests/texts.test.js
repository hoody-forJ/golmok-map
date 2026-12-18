// 화면 문구의 약속: 지금 사실이 아닌 말, 정해지지 않은 말은 어느 화면에도 쓰지 않는다
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
for (const f of ['brand', 'copy', 'engine', 'suggest', 'alley', 'nights', 'sources', 'survey']) require('../js/' + f + '.js');
const A = globalThis.Alley;

// 설명 줄은 화면에 나오지 않으니 뺀다
const read = (f) => {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  return f.endsWith('.js') ? t.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '') : t;
};
const SCREEN = ['index.html', 'js/copy.js', 'js/alley.js', 'js/suggest.js', 'js/sources.js', 'js/survey.js', 'js/ui.js', 'js/report.js', 'js/charts.js', 'js/about.js', 'js/range.js', 'js/guest.js', 'js/effect.js', 'js/together.js', 'js/mapview.js', 'js/decide.js', 'js/visit.js', 'js/buyer.js', 'js/present.js'];

test('쓰지 않기로 한 말이 화면 코드와 문구에 없다', () => {
  // 처음이라는 자랑, 정해지지 않은 협력, 사람을 흩어 놓는다는 말, 어려운 말
  const banned = ['최초', '유일', '손익분기', '완화', '분산', '협약', '제휴', '확정', 'MOU', '실시간으로', '100%'];
  for (const f of SCREEN) {
    const t = read(f);
    for (const w of banned) assert.ok(!t.includes(w), f + ': ' + w);
  }
  // '실시간'은 서울시 자료의 이름에만 쓴다. 기록한 값을 지금 값이라고 하지 않는다
  for (const f of SCREEN) assert.ok(!read(f).replaceAll('실시간 도시데이터', '').includes('실시간'), f + ': 실시간');
});

test('처음 화면: 왜, 근거, 무엇이 다른지', () => {
  const c = A.copy.intro;
  assert.equal(c.why.length, 2);
  assert.match(c.why[0].text, /48곳/);
  assert.match(c.why[1].big, /3~5건/);
  // 분기 통계의 값에는 다섯 밤의 기록과 왜 다른지 함께 적는다
  assert.match(c.whyMore, /45\.2%.*10\.9%.*기간, 장소, 업종/);
  assert.match(c.whySource, /2025년 4분기/);
  assert.equal(c.diff.length, 2);
  for (const t of c.diff) assert.ok(t.length > 20 && t.endsWith('요.'));
});

test('인건비 줄은 누가 몇 명 남는지에 따라 바뀐다', () => {
  const w = A.copy.condition.wage;
  assert.equal(w(true, 1), '22시~23시 30분 사장님 인건비');
  assert.equal(w(false, 1), '22시~23시 30분 직원 인건비');
  assert.equal(w(true, 2), '22시~23시 30분 사장님 포함 2명 인건비');
  assert.equal(w(false, 2), '22시~23시 30분 직원 2명 인건비');
});

test('오는 비율은 가정이라고 밝힌다', () => {
  const s = A.copy.condition.suggest;
  assert.equal(s(10, 0.3), '약속한 10명 중 3명이 온다고 보고 10명을 추천해요.');
  assert.match(A.copy.condition.basis.rate, /가정이에요. 어느 가게나 10명 중 3명/);
});

test('계획은 계획으로 쓴다: 무료, 이용료 제안, 시범은 협의 전', () => {
  const p = A.copy.report.plan;
  assert.equal(p.length, 3);
  assert.match(p[0], /무료/);
  assert.match(p[0], /제안할 계획/);
  assert.match(p[1], /제안하려고/);
  assert.match(p[1], /협의 전/);
  assert.match(p[2], /가정/);
});

test('물어본 답: 물어본 가게가 없으면 나오지 않고, 있으면 수가 맞아야 나온다', () => {
  const d = A.survey.data;
  assert.equal(d.yes + d.conditional + d.no, d.asked);
  if (d.asked === 0) assert.deepEqual(A.survey.lines(), []);
  else assert.ok(d.when && A.survey.lines().length >= 1);
  const sample = A.survey.lines({ asked: 10, yes: 4, conditional: 5, no: 1, pledgesMedian: 8, when: '12월 17일' });
  assert.deepEqual(sample, [
    '12월 17일 연장영업 응답 10곳 중 희망 4곳, 조건부 5곳, 거절 1곳이에요.',
    '약속이 몇 건이면 늦게 열지 물으니 가운데 값은 8건이었어요.'
  ]);
  assert.equal(A.survey.lines({ asked: 3, yes: 1, conditional: 1, no: 1, pledgesMedian: null, when: '12월 17일' }).length, 1);
});

test('방에 들어온 휴대폰: 끊김, 닫힘, 닿지 않은 약속의 말이 있다', () => {
  for (const k of ['lost', 'gone', 'goneBody', 'missed', 'connecting', 'early', 'waiting', 'alone']) assert.ok(A.copy.room[k] && A.copy.room[k].length > 3, k);
});

test('약속 수가 차도 이웃 충족은 별도이고 실거래를 보장하지 않는다', () => {
  assert.match(A.copy.shop.title(10,10), /이웃/);
  assert.match(A.copy.report.crowd('붐빔'), /계획/);
  assert.match(A.copy.report.plan[1], /골목마다/);
});
test('QR 비치와 연장영업 응답을 따로 세고 잘못된 합계는 숨긴다', () => {
  const base = {asked: 3, yes: 1, conditional: 1, no: 1, when: '12월 17일'};
  const full = {...base, qr: {asked:2, yes:1, no:1, conditional:0}};
  assert.match(A.survey.lines(full).join(' '), /QR 비치 응답 2곳/);
  assert.deepEqual(A.survey.lines({...base, yes:2}), []);
  assert.deepEqual(A.survey.lines({...base, when:''}), []);
  assert.match(A.survey.lines({...full, asked:0, yes:0, no:0, conditional:0}).join(' '), /QR 비치/);
});

test('화면 코드가 부르는 문구와 함수가 copy.js에 모두 있다', () => {
  const missing = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((x) => x.endsWith('.js'))) {
    for (const m of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').matchAll(/(?:\bT\(\)|A\.copy)\.([a-zA-Z]+)(?:\.([a-zA-Z]+))?(\()?/g)) {
      const part = A.copy[m[1]];
      const last = m[2] && part ? part[m[2]] : part;
      const listCall = m[3] && ['map', 'forEach', 'filter'].includes(m[2]);
      if (last === undefined || (m[3] && !listCall && typeof last !== 'function')) missing.push(f + ' ' + m[0]);
    }
  }
  assert.deepEqual(missing, []);
});

test('더 필요한 약속은 어느 가게의 것인지 이름으로 말한다', () => {
  const m = A.copy.guest.meterOff;
  assert.equal(m(1, 5, '카페 A'), '카페 A에 1명만 더 약속하면 5곳이 함께 열어요.');
  assert.equal(m(3, 5, '식당 F'), '식당 F에 3명이 더 약속하면 5곳이 함께 열어요.');
  assert.equal(m(7, 5, ''), '7명이 더 약속하면 5곳이 함께 열어요.');
});

test('식당에 두는 안내지: 무료이고 벌칙이 없고 가상이라고 쓴다', () => {
  const p = globalThis.Alley.copy.shop.poster;
  assert.equal(p.steps.length, 3);
  assert.match(p.free, /무료.*벌칙이 없/);
  assert.match(p.note, /가상/);
});
