// #키워드 취향×임계치 근접도 추천 알고리즘과 KO/EN·다크/라이트 전환 검증
const test = require('node:test');
const assert = require('node:assert/strict');

for (const f of ['brand', 'copy', 'i18n', 'engine', 'suggest', 'place', 'alley', 'nights', 'survey']) {
  require('../js/' + f + '.js');
}
const A = globalThis.Alley;

test('#키워드 선택 시 취향 일치 × 점등 임계치 근접도 순으로 정렬한다 (20:30 판정 규칙 불변)', () => {
  const st = A.alley.setRole(A.alley.setPhase(A.alley.create(), 'pledge'), 'guest');
  const rows = A.alley.recommend(st, 'v1');
  const res = A.alley.matchShops(rows, ['no_alcohol', 'decaf']);
  assert.ok(res.items.length >= 2);
  // 카페 A(9/10, helps=5)가 이미 만석인 카페 D(12/10, helps=0)보다 높은 점수로 1순위 추천
  assert.equal(res.items[0].id, 'A');
  assert.equal(res.items[0].helps, 5);
  assert.ok(res.items[0].score > res.items[1].score);
  assert.equal(res.tip.id, 'A');
  // 20:30 판정 엔진(engine.js) 결과는 #키워드 선택 여부와 무관하게 순수 규칙 그대로
  assert.equal(A.alley.judge(st).lit, false);
});

test('KO/EN 전환과 다크/라이트 테마 전환이 상태 손상 없이 왕복한다', () => {
  assert.equal(A.i18n.lang(), 'ko');
  assert.equal(A.alley.label({ id: 'A', trade: 'cafe' }), '카페 A');
  A.i18n.setLang('en');
  assert.equal(A.i18n.lang(), 'en');
  assert.equal(A.brand.name, 'AlleyLight');
  assert.equal(A.alley.label({ id: 'A', trade: 'cafe' }), 'Cafe A');
  assert.match(A.copy.guest.tags[0].name, /^#/);
  assert.ok(A.survey.outreachLines()[0].includes('Dec 17-18'));
  // 한국어로 복원
  A.i18n.setLang('ko');
  assert.equal(A.brand.name, '골목점등');
  assert.equal(A.alley.label({ id: 'A', trade: 'cafe' }), '카페 A');
  // 테마 전환
  assert.equal(A.i18n.setTheme('light'), 'light');
  assert.equal(A.i18n.toggleTheme(), 'dark');
});
