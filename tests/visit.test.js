// 결과 뒤의 길(나섰어요, 왔어요), 다음 약속 수, 상인회·자치구용 보기, 발표 키
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['brand', 'copy', 'engine', 'suggest', 'place', 'alley', 'visit', 'decide', 'nights', 'buyer', 'range', 'effect', 'present']) require('../js/' + f + '.js');
const A = globalThis.Alley;
const L = A.alley;
const night = (shop, change) => {
  let s = L.setRole(L.create(), 'guest');
  if (change) s = change(s);
  if (shop) s = L.pledge(s, 'v1', shop);
  return L.setPhase(s, 'result');
};

test('누르기 전: 10명 중 3명이 온다고 보고, 다음 수는 제안값과 같다', () => {
  const s = night('A');
  assert.deepEqual(A.visit.row(s, 'A'), { open: true, promised: 10, left: 3, came: 3 });
  assert.equal(A.visit.next(s, 'A'), 10);
  assert.equal(L.night(s).mine.profit, 6954);
});

test('나서고 온 다음: 나온 사람이 먼저 늘고, 왔다고 누르면 온 사람과 다음 수가 바뀐다', () => {
  const left = L.setVisit(night('A'), 'v1', 'left');
  assert.deepEqual(A.visit.row(left, 'A'), { open: true, promised: 10, left: 4, came: 3 });
  const here = L.setVisit(left, 'v1', 'here');
  assert.deepEqual(A.visit.row(here, 'A'), { open: true, promised: 10, left: 4, came: 4 });
  assert.equal(A.visit.next(here, 'A'), 8);
  assert.equal(L.night(here).mine.payments, 4);
  assert.deepEqual(A.decide.changed(L.setPhase(here, 'report')), { m: 8 });
  assert.deepEqual(L.setPhase(here, 'report').visit, { id: 'A', step: 'here' });
  assert.equal(L.setPhase(here, 'pledge').visit, null, '약속으로 돌아가면 지운다');
  assert.deepEqual(L.restore(JSON.parse(JSON.stringify(here))), here, '새로 고쳐도 남는다');
});

test('순서를 건너뛰거나, 약속이 없거나, 안 여는 가게이면 나설 수 없다', () => {
  const s = night('A');
  assert.equal(L.setVisit(s, 'v1', 'here'), s);
  assert.equal(L.setVisit(s, 'v2', 'left'), s);
  const shut = night('G', (x) => L.pledge(x, 'v2', 'A'));
  assert.equal(shut.result.open.includes('G'), false);
  assert.equal(L.setVisit(shut, 'v1', 'left'), shut);
  const off = night(null);
  assert.equal(L.setVisit(off, 'v1', 'left'), off);
});

test('손님 수를 바꾸면 다음 수도 같은 식으로 바뀌고, 아무도 안 오면 계산하지 않는다', () => {
  const s = night('A');
  assert.equal(A.visit.next(L.setPayments(s, 10), 'A'), 3);
  assert.equal(A.visit.next(L.setPayments(s, 1), 'A'), 30);
  assert.equal(A.visit.next(L.setPayments(s, 0), 'A'), null);
  assert.equal(A.visit.next(s, 'C'), null, '소품점은 금액을 모른다');
});

test('상인회·자치구용: 이 밤의 수가 가게별 수의 합과 같다', () => {
  const s = night('A');
  const t = A.visit.town(s);
  assert.equal(t.open, 5);
  assert.equal(t.known + t.unknown, 5);
  assert.equal(t.promised, L.night(s).pledgesOpen);
  assert.equal(t.came, s.result.open.reduce((n, id) => n + L.arrived(s, id), 0));
  const off = A.visit.town(night(null));
  assert.deepEqual([off.lit, off.came, off.rate], [false, 0, null]);
  assert.equal(A.buyer.lines(night(null)).length, 3);
});

test('상인회·자치구용: 목표 넷은 제안서의 값이고 가설이라고 적는다', () => {
  const c = A.copy.buyer;
  assert.deepEqual(c.goalList.map((x) => [x.name, c.goal(x.target)]), [['함께 연 밤', '목표(가설) 50% 이상'], ['방문한 손님', '목표(가설) 50% 이상'],
    ['연 가게 중 손해 없는 곳', '목표(가설) 70% 이상'], ['다시 참여한 가게', '목표(가설) 60% 이상']]);
  assert.equal(c.sample, '예시 수');
  assert.match(c.note, /협의 전/);
});

test('상인회·자치구용: 처음 예시는 넷 중 셋이라 고치기, 방문이 50이면 넓히기, 하나 이하이면 멈추기', () => {
  const v = A.buyer.firstValues();
  assert.deepEqual(A.buyer.decide(v), { passed: 3, all: 4, step: 'fix' });
  assert.equal(A.buyer.decide({ ...v, visits: 40 }).step, 'fix');
  assert.deepEqual(A.buyer.decide({ ...v, visits: 50 }), { passed: 4, all: 4, step: 'grow' });
  assert.equal(A.buyer.decide({ nights: 8, visits: 0, noloss: 0, again: 0 }).step, 'stop');
  assert.equal(A.buyer.decide({ nights: 8, visits: 50, noloss: 13, again: 11 }).step, 'fix');
});

test('내 약속 한 건이 한 일: 나를 빼고 같은 규칙을 다시 돌린 수다', () => {
  const s = night('A');
  assert.deepEqual(L.effect(s, 'v1'), { shop: 'A', from: 0, to: 5 });
  assert.equal(A.effect.line(s, 'v1'), '내 약속 한 건으로 0곳 → 5곳');
  assert.equal(L.effect(s, 'v2'), null);
  assert.equal(A.effect.line(s, 'v2'), '');
  assert.equal(A.effect.line(night('D'), 'v1'), '내 약속을 더해도 그대로 0곳이에요.');
  const full = night('D', (x) => L.pledge(x, 'v2', 'A'));
  assert.equal(A.effect.line(full, 'v1'), '내 약속이 없어도 5곳이 열어요.');
  // 어느 범위, 어느 가게에서나 손으로 뺀 결과와 같다
  for (const r of [150, 200, 300, 350]) {
    const base = L.setRole(L.create(A.place.make(0, 0, r)), 'guest');
    for (const x of base.shops) {
      const e = L.effect(L.pledge(base, 'v1', x.id), 'v1');
      assert.deepEqual([e.from, e.to], [L.judge(base).open.length, L.judge(L.pledge(base, 'v1', x.id)).open.length], r + x.id);
    }
  }
});

test('다른 가게에 약속했다면: 약속 수는 같고 내 약속만 옮긴 밤이다. 바뀌는 밤이 없으면 없다', () => {
  const s = night('A');
  const o = L.elsewhere(s, 'v1');
  const sum = (x) => Object.values(L.counts(x)).reduce((a, b) => a + b, 0);
  assert.deepEqual([o.from, o.id, o.state.result.open.length, sum(o.state), sum(s)], ['A', 'D', 0, 71, 71]);
  assert.deepEqual(o.state.result, L.judge(L.pledge(L.setPhase(s, 'pledge'), 'v1', 'D')));
  assert.equal(o.every, 7);
  assert.equal(A.copy.other.title('카페 D', 0), '카페 D에 약속했다면 한 곳도 못 열어요');
  assert.equal(A.effect.why(o.state), '약속 수는 71건으로 똑같아요. 그런데 카페 A에 1명이 모자라서 함께 못 열어요.');
  assert.deepEqual(s.pledges, { v1: 'A' }, '내 밤은 그대로다');
  const back = L.elsewhere(night('D'), 'v1');
  assert.deepEqual([back.id, back.state.result.open.length], ['A', 5]);
  assert.equal(L.elsewhere(s, 'v2'), null);
  assert.equal(L.elsewhere(night('D', (x) => L.pledge(L.pledge(x, 'v2', 'A'), 'v3', 'A')), 'v1'), null);
});

test('범위 직접 넣기: m와 km를 읽고, 한도 밖이나 수가 아닌 글은 받지 않는다', () => {
  const r = (t, u) => A.range.read(t, u, 10, 500);
  assert.deepEqual([r('150', 'm'), r(' 200 ', 'm'), r('143', 'm'), r('0.25', 'km'), r('0,5', 'km')], [150, 200, 140, 250, 500]);
  for (const [t, u] of [['', 'm'], ['9', 'm'], ['501', 'm'], ['0.6', 'km'], ['-50', 'm'], ['abc', 'm'], ['1e2', 'm'], ['150', 'km'], ['0.001', 'km']]) assert.equal(r(t, u), null, t + u);
});

const BOX = { x0: -400, y0: -400, x1: 400, y1: 400 };
test('더 넓은 범위: 가게가 하나라도 더 들어오고, 더 없으면 null', () => {
  assert.equal(A.place.shops(A.place.wider(A.place.DEFAULT, null)).length, 9);
  assert.equal(A.place.wider(A.place.make(0, 0, 350), BOX), null);
  assert.equal(A.place.wider(A.place.make(0, 0, 150), { x0: -150, y0: -150, x1: 150, y1: 150 }), null);
});

test('발표 키: ?present=1일 때만, 단추와 같은 함수를 차례로 부른다', () => {
  assert.equal(A.present.on('?present=1'), true);
  for (const q of ['', '?present=0', '?present=10', '?xpresent=1']) assert.equal(A.present.on(q), false, q);
  const log = [];
  const act = new Proxy({}, { get: (_, k) => (v) => log.push(k + (v ? ':' + v : '')) });
  const run = (key, judged) => { log.length = 0; A.present.keysOf({ act, judged: () => judged, openQr: () => log.push('qr') })[key](); return log.join(' '); };
  assert.equal(run(1), 'restart');
  assert.equal(run(2), 'restart judge');
  assert.equal(run(3), 'restart pledge:A judge');
  assert.equal(run(4), 'restart together qr');
  assert.equal(run(6), 'restart pledge:A judge other');
  assert.equal(run(5, true), 'report');
  assert.equal(run(5, false), 'restart pledge:A judge report');
});
