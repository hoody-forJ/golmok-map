// 보고서의 둘째 보기. 상인회와 자치구가 이 밤에서 무엇을 얻는지, 8주 시범의 목표와 그다음을 보인다.
// 가상의 밤에서 나온 수, 실제 밤 기록, 아직 재지 않은 목표를 섞지 않고 저마다 표시를 단다.
// 목표의 수는 잰 값이 아니라 예시다. 바꿔 보면 8주 뒤의 결정이 어떻게 달라지는지 보인다.
(function (A) {
  const C = () => A.copy.buyer;

  // 이 밤의 세 줄: [이름, 값, 덧붙이는 말]
  function lines(state) {
    const c = C();
    const t = A.visit.town(state);
    return [
      [c.lit, t.lit ? c.litYes(t.open) : c.litNo, ''],
      [c.covered, t.lit ? c.coveredValue(t.covered, t.known) : c.coveredNone, t.unknown ? c.unknown(t.unknown) : ''],
      [c.came, t.lit ? c.cameValue(t.came, t.promised) : c.cameNone, t.lit ? c.cameRate(t.rate) : '']
    ];
  }

  // 예시 수로 본 결정: 모두 넘으면 늘리고, 하나 이하만 넘으면 멈추고, 나머지는 고친다
  function decide(values) {
    const goals = C().goalList;
    const passed = goals.filter((g) => values[g.id] * 100 >= g.target * g.of).length;
    return { passed, all: goals.length, step: passed === goals.length ? 'grow' : passed <= 1 ? 'stop' : 'fix' };
  }

  const firstValues = () => C().goalList.reduce((out, g) => Object.assign(out, { [g.id]: g.start }), {});
  // 다른 보기에 다녀와도 바꾼 수는 남는다
  let values = null;

  function goals() {
    const { h, setText, flag, stepper } = A.dom;
    const c = C();
    const word = A.copy.condition;
    values = values || firstValues();
    const passed = h('p', { class: 'rp-muted' });
    const name = h('p', { class: 'by-decision' });
    const why = h('p', { class: 'rp-text' });
    const rows = c.goalList.map((g) => {
      const turn = (d) => () => { values = Object.assign({}, values, { [g.id]: Math.min(g.of, Math.max(0, values[g.id] + d)) }); draw(); };
      const step = stepper({ label: g.name, lessText: word.less, moreText: word.more, onLess: turn(-g.step), onMore: turn(g.step) });
      const now = h('span', { class: 'by-now num' });
      step.slot.append(now);
      return {
        el: h('li', { class: 'by-goal' }, step.el, h('p', { class: 'rp-muted', text: c.goal(g.target) })),
        draw() {
          const n = values[g.id];
          const pct = Math.round((n * 100) / g.of);
          const met = n * 100 >= g.target * g.of;
          step.set(c.of(n, g.of), n > 0, n < g.of);
          setText(now, met ? c.met(pct) : c.short(pct));
          flag(now, 'is-met', met);
        }
      };
    });
    const presetDemo = h('button', { type: 'button', class: 'rp-preset-btn', text: c.presetDemo, on: { click: () => { values = firstValues(); draw(); } } });
    const presetGoal = h('button', { type: 'button', class: 'rp-preset-btn', text: c.presetGoal, on: { click: () => { values = Object.assign({}, firstValues(), { visits: 50 }); draw(); } } });
    const presetBar = h('div', { class: 'by-presets' }, presetDemo, presetGoal);
    function draw() {
      rows.forEach((r) => r.draw());
      const d = decide(values);
      setText(passed, c.passed(d.passed, d.all));
      setText(name, c.decide[d.step][0]);
      setText(why, c.decide[d.step][1]);
      flag(presetDemo, 'is-on', values.visits === 30 && d.step !== 'grow');
      flag(presetGoal, 'is-on', d.step === 'grow');
    }
    draw();
    // 처음에는 결과만 읽는다. 수를 바꾸는 단추는 눌러야 나온다
    const tune = h('button', { type: 'button', class: 'btn-text by-tune', 'aria-expanded': 'false', text: c.tune });
    const list = h('ul', { class: 'by-goals is-still' }, rows.map((r) => r.el));
    tune.addEventListener('click', () => { const on = list.classList.toggle('is-still') === false; tune.setAttribute('aria-expanded', String(on)); });
    const el = part(c.goals, c.sample, presetBar, h('div', { class: 'by-answer', role: 'status' }, name, why, passed), list, tune, h('p', { class: 'rp-muted', text: c.rate }), h('p', { class: 'rp-muted', text: c.note }));
    el.classList.add('by-wide');
    return el;
  }

  function part(title, label, ...body) {
    const { h, tag } = A.dom;
    const id = A.dom.nid('buyer');
    return h('section', { class: 'rp-card by-part', 'aria-labelledby': id },
      h('div', { class: 'rp-card-head' }, tag(label, label === A.copy.tag.real ? 'real' : ''), h('h2', { class: 'rp-h3', id, text: title })), body);
  }
  const pairs = (list) => {
    const { h } = A.dom;
    return h('dl', { class: 'by-list' }, list.map(([k, v, sub]) => h('div', { class: 'by-row' },
      h('dt', { text: k }), h('dd', { text: v }), sub ? h('dd', { class: 'by-sub', text: sub }) : null)));
  };

  function townsPart() {
    const { h, ht } = A.dom;
    const c = C();
    const list = h('dl', { class: 'by-bars by-towns' }, (c.towns || []).map((t) =>
      h('div', { class: 'by-bar' + (t.badge ? ' is-pay' : '') },
        h('dt', {}, h('span', { text: t.name }), t.badge ? h('span', { class: 'by-town-badge', text: t.badge }) : null),
        h('dd', {}, h('span', { class: 'by-track', style: '--v:' + t.pay + '%' }), h('b', { class: 'num', text: t.pay.toFixed(1) + '%' })))));
    const el = part(c.townsTitle, A.copy.tag.real, ht('p', { class: 'rp-muted' }, c.townsNote), list);
    el.classList.add('by-wide');
    return el;
  }

  function outreachPart() {
    const { h, ht } = A.dom;
    if (!A.survey || typeof A.survey.outreachLines !== 'function') return null;
    const lines = A.survey.outreachLines();
    if (!lines.length) return null;
    const ul = h('ul', { class: 'rp-plan-list' }, lines.map((x) => ht('li', {}, x)));
    const el = part(A.copy.survey.outreachTitle, A.copy.tag.real, ul);
    el.classList.add('by-wide');
    return el;
  }

  function bizPart() {
    const { h, ht, setText, flag } = A.dom;
    const c = C();
    const tiers = c.simTiers || [];
    let selected = tiers[0] ? tiers[0].n : 10;
    const revEl = h('dd', { class: 'num' });
    const costEl = h('dd', { class: 'num' });
    const marEl = h('dd', { class: 'num by-sim-hi' });
    const fmtMan = (man) => {
      if (typeof c.simFmt === 'function') return c.simFmt(man);
      if (man >= 10000) return (man / 10000).toFixed(2).replace(/\.00$/, '') + '억 원';
      return A.copy.num(Math.round(man)) + '만 원';
    };
    const fmtMargin = (man) => {
      if (typeof c.simMarginFmt === 'function') return c.simMarginFmt(man);
      return '+' + fmtMan(man) + ' (약 66%)';
    };
    const btns = tiers.map((t) => {
      const b = h('button', { type: 'button', class: 'rp-preset-btn', text: t.label, on: { click: () => { selected = t.n; drawSim(); } } });
      return { n: t.n, b };
    });
    function drawSim() {
      const rev = selected * 400;
      const cost = selected * 136.5;
      const margin = rev - cost;
      setText(revEl, fmtMan(rev));
      setText(costEl, fmtMan(cost));
      setText(marEl, fmtMargin(margin));
      btns.forEach((x) => flag(x.b, 'is-on', x.n === selected));
    }
    drawSim();
    const sim = h('div', { class: 'by-sim' },
      h('p', { class: 'by-biz-h', text: c.simTitle }),
      h('div', { class: 'by-presets' }, btns.map((x) => x.b)),
      h('dl', { class: 'by-list' },
        h('div', { class: 'by-row' }, h('dt', { text: c.simRev }), revEl),
        h('div', { class: 'by-row' }, h('dt', { text: c.simCost }), costEl),
        h('div', { class: 'by-row' }, h('dt', { text: c.simMargin }), marEl)),
      ht('p', { class: 'rp-muted' }, c.simNote));
    const grid = h('div', { class: 'by-biz-grid' }, (c.bizCards || []).map((card) =>
      h('div', { class: 'by-biz-card' }, h('h3', { class: 'by-biz-h', text: card.title }), ht('p', { class: 'rp-muted' }, card.body))));
    const el = part(c.bizTitle, c.bizTag, sim, grid);
    el.classList.add('by-wide');
    return el;
  }

  function view(state) {
    const { h, ht } = A.dom;
    const c = C();
    const n = A.nights;
    const real = A.copy.night;
    const pop = A.about.mean(n, 'popRatio');
    const pay = A.about.mean(n, 'payRatio');
    return h('div', { class: 'by' },
      ht('p', { class: 'rp-text by-lead' }, c.lead),
      part(c.title, A.copy.tag.virtual, pairs(lines(state))),
      part(A.copy.report.titleReal(n.place), A.copy.tag.real,
        ht('p', { class: 'rp-text' }, real.line(n.place, pop, pay)),
        h('dl', { class: 'by-bars' }, [[real.evening, 100, ''], [real.people, pop, ''], [real.paid, pay, ' is-pay']].map(([k, v, cls]) => h('div', { class: 'by-bar' + cls },
          h('dt', { text: k }), h('dd', {}, h('span', { class: 'by-track', style: '--v:' + v + '%' }), h('b', { class: 'num', text: v === 100 ? '100' : v + '%' }))))),
        h('p', { class: 'rp-muted', text: real.days(n.nights.length, n.from, n.to) }),
        h('p', { class: 'rp-text', text: c.city })),
      goals(),
      townsPart(),
      outreachPart(),
      bizPart());
  }

  A.buyer = { lines, decide, firstValues, view };
  if (typeof module !== 'undefined') module.exports = A.buyer;
})(globalThis.Alley = globalThis.Alley || {});
