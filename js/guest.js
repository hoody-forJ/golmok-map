// 손님의 약속 화면. 첫 화면이기도 하다: 범위, #키워드 취향·임계치 추천, 가까운 가게 목록, 아래의 큰 단추 하나.
// QR로 들어온 휴대폰에는 범위와 목록 대신 약속할 가게 하나만 먼저 보인다.
(function (A) {
  const T = () => A.copy;

  const rowsOf = (st, view) => A.alley.recommend(st, view.visitor, view.counts || undefined);
  const matchedOf = (st, view) => {
    const base = rowsOf(st, view);
    return typeof A.alley.matchShops === 'function' ? A.alley.matchShops(base, view.tags || []) : { items: base, tip: null };
  };
  // 큰 단추가 가리킬 가게: 내가 약속한 가게, 아니면 추천 목록의 점등 기여 가게, 아니면 첫 가게
  function pick(st, view) {
    const m = matchedOf(st, view);
    const list = m.items.length ? m.items : rowsOf(st, view);
    return list.find((d) => d.mine) || list.find((d) => d.helps > 0) || list[0] || null;
  }

  // ---------- 목록의 한 줄 ----------
  function row(d, act) {
    const { h, put, setText, show, flag, icon, bar, stateText, lightMark, arm, blocked } = A.dom;
    const g = T().guest;
    const dist = h('span', { class: 'row-dist' });
    const score = h('span', { class: 'row-score num', hidden: true });
    const count = h('span', { class: 'row-count num' });
    const word = h('span', { class: 'row-miss' });
    const going = lightMark(g.going);
    const meter = bar();
    const tagLine = h('div', { class: 'row-tags' });
    const btn = h('button', { type: 'button', class: 'btn btn-row' });
    let run = null;
    // 누른 뒤 위의 줄이 줄거나 늘어도 이 단추가 손가락 아래에 남도록 목록을 맞춘다
    btn.addEventListener('click', (e) => {
      if (!run || blocked(btn, e)) return;
      const box = btn.closest('.panel-scroll');
      const y = btn.getBoundingClientRect().top;
      run();
      // 맨 위를 보고 있었으면 그대로 둔다. 약속했다는 제목이 잘리면 안 된다
      if (box && box.scrollTop > 0 && document.contains(btn)) box.scrollTop += btn.getBoundingClientRect().top - y;
    });
    const el = h('li', { class: 'row', 'data-shop': d.id },
      h('span', { class: 'row-icon' }, icon(d.trade)),
      h('div', { class: 'row-main' },
        h('p', { class: 'row-head' }, h('span', { class: 'row-name', text: d.label }), score, dist),
        meter.el,
        h('p', { class: 'row-meter' }, count, word, going),
        tagLine),
      btn);
    let lastTagKey = '';
    return {
      id: d.id, el,
      fill(x, anyMine, off, tagNames) {
        const gg = T().guest;
        setText(dist, x.distance === null ? '' : gg.distance(x.distance, x.minutes));
        show(score, x.score > 0);
        if (x.score > 0 && typeof gg.tagScore === 'function') setText(score, gg.tagScore(x.score));
        setText(count, gg.count(x.count, x.m));
        put(word, x.helps > 0 ? gg.lights(x.helps) : stateText(x.count, x.m, x.short, x.ready));
        show(word, !x.mine);
        show(going, x.mine);
        meter.set(x.count, x.m);
        flag(el, 'is-mine', x.mine);
        flag(el, 'is-hot', x.helps > 0 && !x.mine);
        // 가게의 야간 상황 #키워드(최대 3개, 일치 태그 강조)
        const shownTags = (x.tags || []).slice(0, 3);
        const key = shownTags.join(',') + '|' + (x.matched || []).join(',') + '|' + (gg.tags ? gg.tags.map((t) => t.name).join(',') : '');
        if (key !== lastTagKey) {
          lastTagKey = key;
          tagLine.replaceChildren(...shownTags.map((tid) => h('span', {
            class: 'row-tag' + ((x.matched || []).indexOf(tid) >= 0 ? ' is-hit' : ''),
            text: tagNames[tid] || ('#' + tid)
          })));
        }
        show(tagLine, shownTags.length > 0);
        const kind = x.mine ? 'cancel' : anyMine ? 'move' : 'go';
        setText(btn, gg[kind]);
        btn.setAttribute('aria-label', x.label + ' ' + gg[kind]);
        // 연결이 끊긴 동안에는 눌러도 가게에 닿지 않는다. 단추를 흐리게 두고 받지 않는다
        if (off) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
        flag(btn, 'btn-soft', kind !== 'cancel');
        flag(btn, 'btn-quiet', kind === 'cancel');
        arm(btn, kind);
        run = off ? null : kind === 'cancel' ? act.cancel : () => act.pledge(x.id);
      }
    };
  }

  // 방에 들어온 휴대폰이 아직 약속할 수 없을 때의 카드
  function waitCard(act) {
    const { h, put, show, arm, blocked, roomReady, roomLineText } = A.dom;
    const R = T().room;
    const title = h('h1', { class: 'title', tabindex: '-1', text: R.waitTitle });
    const text = h('p', { class: 'wait-text', role: 'status' });
    const alone = h('button', { type: 'button', class: 'btn btn-soft' }, R.alone);
    alone.addEventListener('click', (e) => { if (!blocked(alone, e)) act.alone(); });
    const el = h('section', { class: 'wait-card', hidden: true }, title, text, alone);
    return {
      el, title,
      set(room) {
        const gone = room.status === 'gone';
        put(title, gone ? R.gone : R.waitTitle);
        put(text, gone ? R.goneBody : !roomReady(room) ? (roomLineText(room) || R.connecting) : R.early);
        show(alone, gone);
        arm(alone, room.status || '');
      }
    };
  }

  function screen(act) {
    const { h, ht, put, setText, show, head, fold, roomOf, roomWaiting, roomNews, meterOf } = A.dom;
    const g = T().guest;
    const R = T().room;
    const C = T().place;
    const { eyebrow, title } = head(R.joined, g.title);
    const sub = h('p', { class: 'sub', role: 'status' });
    const guide = h('ol', { class: 'guide-strip', 'aria-label': g.rulesTitle }, (g.guide || []).map((x) =>
      h('li', { class: 'guide-step' }, h('strong', { text: x.step }), h('span', { text: x.desc }))));
    const reason = A.about.reason(act);
    const range = A.range.control(act);
    const one = A.together.ask();
    const tagDefs = g.tags || [];
    const tagNames = {};
    tagDefs.forEach((t) => { tagNames[t.id] = t.name; });
    const tagBtns = tagDefs.map((t) => {
      const b = h('button', {
        type: 'button',
        class: 'filter-chip',
        'aria-pressed': 'false',
        text: t.name,
        on: {
          click: () => { if (typeof act.toggleTag === 'function') act.toggleTag(t.id); }
        }
      });
      return { id: t.id, b };
    });
    const filterBar = h('div', { class: 'filter-bar', role: 'group', 'aria-label': g.filterLabel || g.list }, tagBtns.map((x) => x.b));
    const hintText = h('span', { class: 'match-hint-text' });
    const hintReset = h('button', {
      type: 'button',
      class: 'match-reset',
      text: g.tagReset || '초기화',
      on: { click: () => { if (typeof act.clearTags === 'function') act.clearTags(); } }
    });
    const matchHint = h('div', { class: 'match-hint', role: 'status', hidden: true }, hintText, hintReset);
    const emptyBox = h('div', { class: 'match-empty', hidden: true },
      h('p', { class: 'fine', text: g.tagEmpty || '' }),
      h('button', { type: 'button', class: 'btn btn-soft btn-row', text: g.tagAll || '전체', on: { click: () => { if (typeof act.clearTags === 'function') act.clearTags(); } } }));
    const list = h('ul', { class: 'rows', 'aria-label': g.list });
    const roomNote = ht('p', { class: 'fine room-note' }, R.note);
    const wait = waitCard(act);
    const folds = h('div', { class: 'folds' }, A.about.how(act), A.about.night(act),
      fold(g.rulesTitle, [g.rules, g.privacy, C.privacy].map((x) => ht('p', { class: 'fine' }, x))));
    // 그래프는 혼자 하는 손님만 본다. 방이나 사장님의 저녁을 떠나지 않게 한다
    const graph = folds.querySelector('.night-fold .btn');
    const el = h('div', { class: 'screen screen-guest' }, eyebrow, title, sub, guide, reason, range.el, one.el, filterBar, matchHint, emptyBox, list, roomNote, folds, wait.el);
    const rows = new Map();
    let moving = null;
    const bounds = A.place.bounds(A.maps && A.maps.seongsu);
    let waiting = false;

    function fillList(data, off) {
      const anyMine = data.some((d) => d.mine);
      // 단추의 글이 길어져도 막대의 길이는 줄마다 같게 한다
      if (moving !== anyMine) { moving = anyMine; A.dom.flag(list, 'is-moving', anyMine); }
      const ids = data.map((d) => d.id);
      rows.forEach((r, id) => { if (ids.indexOf(id) < 0) { r.el.remove(); rows.delete(id); } });
      data.forEach((d, i) => {
        if (!rows.has(d.id)) rows.set(d.id, row(d, act));
        const r = rows.get(d.id);
        r.fill(d, anyMine, off, tagNames);
        if (list.children[i] !== r.el) list.insertBefore(r.el, list.children[i] || null);
      });
    }
    function line(st, view, mine) {
      if (view.locating) return C.locating + ' ' + C.privacy;
      if (view.why) return view.why + (view.why === C.found ? ' ' + C.privacy : '');
      if (view.canPlace && st.shops.length < A.alley.MIN_OPEN) return C.few(st.shops.length);
      if (mine) return g.free;
      // 첫 화면: 여는 조건을 가장 가까운 가게 하나로 보인다
      const first = st.shops[0];
      return view.canPlace ? g.rule(A.alley.label(first), first.m, first.k) : '';
    }

    return {
      el,
      get title() { return waiting ? wait.title : title; },
      update(st, view) {
        const room = roomOf(view);
        const phone = room.mode === 'guest';
        waiting = roomWaiting(room);
        show(wait.el, waiting);
        [title, folds].forEach((x) => show(x, !waiting));
        if (reason) show(reason, false);
        show(eyebrow, phone && !waiting);
        show(roomNote, phone && !waiting);
        show(range.el, !!view.canPlace);
        if (graph) show(graph, !!view.canPlace);
        if (waiting) {
          [sub, guide, filterBar, matchHint, emptyBox, list, one.el].forEach((x) => show(x, false));
          wait.set(room);
          return;
        }
        const mine = st.pledges[view.visitor];
        const single = phone && !mine;
        put(title, mine ? g.promised(A.alley.label(A.alley.shopOf(st, mine))) : phone ? g.ask : g.title);
        const said = line(st, view, mine);
        put(sub, said);
        A.dom.flag(sub, 'is-rule', !!view.canPlace && !mine && !view.why && !view.locating);
        show(sub, !!said);
        show(guide, !!view.canPlace && !mine && !view.locating && !view.why);
        if (reason) show(reason, !!view.canPlace && !view.locating && !view.why && !mine && st.shops.length >= A.alley.MIN_OPEN);
        range.set(st.place.r, view.step, A.place.maxRadius(bounds));
        one.set(single ? pick(st, view) : null);

        const picked = Array.isArray(view.tags) ? view.tags : [];
        tagBtns.forEach((x) => x.b.setAttribute('aria-pressed', String(picked.indexOf(x.id) >= 0)));
        show(filterBar, !single && tagBtns.length > 0);
        const matched = matchedOf(st, view);
        const hasTags = !single && picked.length > 0;
        show(matchHint, hasTags && matched.items.length > 0);
        if (hasTags && matched.items.length > 0) {
          const tip = matched.tip;
          const msg = tip && tip.helps > 0 && typeof g.tagHintTip === 'function'
            ? g.tagHintTip(tip.label, tip.helps)
            : typeof g.tagHint === 'function' ? g.tagHint(matched.items.length) : '';
          setText(hintText, msg);
        }
        show(emptyBox, hasTags && matched.items.length === 0);
        show(list, !single && matched.items.length > 0);
        fillList(matched.items, phone && room.status !== 'open');
      },
      bar(st, view) {
        if (waiting) return {};
        const room = roomOf(view);
        const mine = st.pledges[view.visitor];
        const best = pick(st, view);
        if (room.mode === 'guest') {
          const news = roomNews(room);
          if (news) return { wait: news, alert: true };
          return mine ? { status: meterOf(st, view), wait: R.waiting } : { main: A.together.goButton(best, act) };
        }
        if (view.ask) {
          const text = mine ? C.ask(A.alley.label(A.alley.shopOf(st, mine))) : C.askPhones(Object.keys(st.pledges).length);
          return { status: { text }, main: { text: C.move, run: act.move }, side: { text: C.keep, run: act.keep } };
        }
        if (view.canPlace && st.shops.length < A.alley.MIN_OPEN) return { main: { text: C.widen(A.place.DEFAULT.r), run: act.widen } };
        return { status: meterOf(st, view), main: mine ? { text: g.judge, run: act.judge } : A.together.goButton(best, act) };
      }
    };
  }

  A.guest = { pick, screen };
  if (typeof module !== 'undefined') module.exports = A.guest;
})(globalThis.Alley = globalThis.Alley || {});
