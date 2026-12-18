// '휴대폰으로 같이 해 보기' 화면: 큰 QR, 들어온 사람 수, 휴대폰으로 모인 약속 수.
// 3초 안에 이어지지 않으면 그렇다고 한 줄로 말하고, 같은 자리에서 혼자 이어 한다. 이어지지 않았는데 이어진 것처럼 보이지 않는다.
(function (A) {
  // open: 휴대폰이 들어올 수 있다, wait: 아직 잇는 중, alone: 이어지지 않아 혼자 한다
  function link(room) {
    const r = room || {};
    if (r.mode === 'host' && r.status === 'open' && r.svg) return 'open';
    return r.mode === 'host' && !r.late ? 'wait' : 'alone';
  }

  // 약속할 가게 하나: 이름, 거리, 모인 수. 방에 들어온 휴대폰과 혼자 하는 화면이 함께 쓴다. 단추는 아래 줄에 있다
  function ask() {
    const { h, put, setText, show, bar, stateText } = A.dom;
    const g = A.copy.guest;
    const name = h('span', { class: 'row-name' });
    const dist = h('span', { class: 'row-dist' });
    const count = h('span', { class: 'row-count num' });
    const word = h('span', { class: 'row-miss' });
    const meter = bar();
    const el = h('section', { class: 'ask-shop' }, h('p', { class: 'row-head' }, name, dist), meter.el, h('p', { class: 'row-meter' }, count, word));
    return {
      el,
      set(d) {
        show(el, !!d);
        if (!d) return;
        setText(name, d.label);
        setText(dist, d.distance === null ? '' : g.distance(d.distance, d.minutes));
        setText(count, g.count(d.count, d.m));
        put(word, d.mine ? g.going : d.helps > 0 ? g.lights(d.helps) : stateText(d.count, d.m, d.short, d.ready));
        meter.set(d.count, d.m);
      }
    };
  }
  const goButton = (d, act) => ({ text: A.copy.guest.goTo(d.label), go: true, run: () => act.pledge(d.id) });

  function screen(act, tools) {
    const { h, put, setText, show, head, svg } = A.dom;
    const c = A.copy.together;
    const title = head('', c.title).title;
    const line = h('p', { class: 'sub', role: 'status' });
    const img = h('div', { class: 'tg-qr' });
    const people = h('dd', { class: 'tg-num num' });
    const pledges = h('dd', { class: 'tg-num num' });
    const counts = h('dl', { class: 'tg-counts', 'aria-live': 'polite' },
      h('div', {}, h('dt', { text: c.people }), people), h('div', {}, h('dt', { text: c.pledges }), pledges));
    const qrBig = h('button', { type: 'button', class: 'btn btn-soft tg-big', on: { click: () => tools.openBoard(qrBig) } }, A.copy.shop.qrBig);
    const live = h('div', { class: 'tg-live' }, img, h('div', { class: 'tg-side' }, counts, qrBig));
    const one = ask();
    const el = h('div', { class: 'screen screen-together' }, title, line, live, one.el, h('p', { class: 'fine tg-note', text: A.copy.room.note }));
    let shown = '';
    let pick = null;
    return {
      el, title, qrBig,
      update(st, view) {
        const room = view.room || {};
        const now = link(room);
        pick = tools.first(st, view);
        put(title, now === 'alone' ? (pick && pick.mine ? A.copy.guest.promised(pick.label) : A.copy.guest.ask) : c.title);
        put(line, now === 'open' ? c.how : now === 'wait' ? c.wait : c.alone);
        show(live, now === 'open');
        one.set(now === 'alone' ? pick : null);
        if (now !== 'open') return;
        if (shown !== room.svg) { shown = room.svg; img.replaceChildren(svg(room.svg)); }
        setText(people, A.copy.num(room.people || 0) + '명');
        setText(pledges, A.copy.num(room.phones || 0) + '건');
      },
      bar(st, view) {
        const now = link(view.room);
        const status = tools.meter(st, view);
        if (now === 'wait') return { status };
        const any = !!st.pledges[view.visitor] || (view.room.phones || 0) > 0;
        if (any) return { status, main: { text: A.copy.guest.judge, run: act.judge } };
        if (now === 'alone' && pick) return { status, main: goButton(pick, act) };
        // 아무도 안 들어왔으면 이 휴대폰 하나로 이어 할 길을 준다
        if (now === 'open' && !view.room.people) return { status, side: { text: A.copy.together.solo, run: act.restart, quiet: true } };
        return { status, side: { text: A.copy.guest.judgeAlone, run: act.judge, quiet: true } };
      }
    };
  }

  A.together = { link, ask, goButton, screen };
  if (typeof module !== 'undefined') module.exports = A.together;
})(globalThis.Alley = globalThis.Alley || {});
