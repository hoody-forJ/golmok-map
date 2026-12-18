// 머리줄, 시간표, 화면별 패널, 아래 버튼 줄, 가게 카드, 큰 QR 판, 데이터 출처 창을 그린다.
// 상태는 바꾸지 않고 main.js가 준 함수(act)만 부른다. 화면이 같으면 바뀐 곳만 고쳐서 스크롤과 포커스를 지킨다.
(function (A) {
  const T = () => A.copy;
  const L = () => A.alley;
  const S = () => A.suggest;

  // ---------- 작은 DOM 도구 ----------
  let uid = 0;
  const nid = (p) => 'ui-' + p + '-' + (uid += 1);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function add(el, kids) {
    kids.forEach((k) => {
      if (k === null || k === undefined || k === false) return;
      if (Array.isArray(k)) add(el, k);
      else el.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
    });
    return el;
  }

  // 글은 언제나 textContent로 넣는다
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((k) => {
        const v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'on') Object.keys(v).forEach((e) => el.addEventListener(e, v[e]));
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    return add(el, kids);
  }

  function sv(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, String(attrs[k])));
    kids.forEach((k) => el.appendChild(k));
    return el;
  }

  function setText(el, t) {
    const v = t === null || t === undefined ? '' : String(t);
    if (el.textContent !== v) el.textContent = v;
  }

  // 문장과 제목: 'N시 N분', 'N%로', '낱말(괄호', '커피·음료' 묶음은 줄을 바꾸지 않는 칸에 넣는다. 글자는 그대로라 찾기도 된다
  const KEEP = /\d+시 \d+분\S*|[가-힣]+·[가-힣]+|[\d.]+%[가-힣]\S*|[^\s(]+\([^\s)]*\)?\S*/g;
  function put(el, t) {
    const v = t === null || t === undefined ? '' : String(t);
    if (el.__put === v && el.textContent === v) return;
    el.__put = v;
    const kids = [];
    let at = 0;
    KEEP.lastIndex = 0;
    let m = KEEP.exec(v);
    while (m) {
      if (m.index > at) kids.push(document.createTextNode(v.slice(at, m.index)));
      kids.push(h('span', { class: 'keep', text: m[0] }));
      at = m.index + m[0].length;
      m = KEEP.exec(v);
    }
    if (!kids.length) { el.textContent = v; return; }
    if (at < v.length) kids.push(document.createTextNode(v.slice(at)));
    el.replaceChildren(...kids);
  }
  const ht = (tag, props, t) => { const el = h(tag, props); put(el, t); return el; };

  function setAttr(el, name, v) {
    if (v === null || v === undefined || v === false) {
      if (el.hasAttribute(name)) el.removeAttribute(name);
      return;
    }
    const s = v === true ? '' : String(v);
    if (el.getAttribute(name) !== s) el.setAttribute(name, s);
  }
  const show = (el, on) => { if (el.hidden === !!on) el.hidden = !on; };
  const flag = (el, name, on) => { if (el.classList.contains(name) !== !!on) el.classList.toggle(name, !!on); };

  // ---------- 두 번 누름 막기 ----------
  // 단추의 글이나 할 일이 바뀐 뒤, 또는 새 화면이 나온 뒤 600ms 동안은 같은 자리를 누른 포인터를 받지 않는다.
  // 키보드(detail 0)와 다른 단추는 그대로 바로 받는다
  const GUARD_MS = 600;
  // 화면이 바뀐 뒤에는 조금 더 길게, 방금 누른 바로 그 자리만 막는다 (init의 click)
  const SAME_PLACE_MS = 800;
  const SAME_PLACE_PX = 48;
  // 판정 장면이 저절로 끝나 결과가 나온 뒤 아래 단추가 쉬는 시간
  const OPENED_MS = 1000;
  const guards = new WeakMap();
  // 처음 보이는 단추는 바뀐 것으로 세지 않는다. 같은 자리의 단추가 다른 일을 맡게 된 때만 막는다
  function arm(el, key) {
    const g = guards.get(el);
    if (!g) guards.set(el, { key, at: -1e9 });
    else if (g.key !== key) guards.set(el, { key, at: now() });
  }
  function blocked(el, e) {
    if (!e || !e.detail) return false;
    const g = guards.get(el);
    return !!g && now() - g.at < GUARD_MS;
  }

  // 아이콘은 꼭 필요한 곳에만 선으로 그린다
  function icon(kind) {
    const paths = {
      minus: 'M5 10h10',
      plus: 'M5 10h10M10 5v10',
      restart: 'M4.5 9.5a5.5 5.5 0 1 1 1.6 4.4M4.5 14.5v-5h5',
      doc: 'M6 3.5h5.5l3 3V16.5H6zM11.5 3.5v3h3M8.5 10h4M8.5 13h4',
      chevron: 'M7.5 5l5 5-5 5',
      back: 'M12.5 5l-5 5 5 5',
      close: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
      find: 'M9 14.5a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11zM13 13l4 4',
      here: 'M10 14.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zM10 2.5v3M10 14.5v3M2.5 10h3M14.5 10h3',
      // 업종: 잔, 케이크, 그릇, 가방 + 테마(해/달)
      cafe: 'M4 7.5h9.5v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM13.5 8.8h1a2 2 0 0 1 0 4h-1.2M7.2 3v2M10.4 3v2',
      dessert: 'M3.2 10.2L14 5a3 3 0 0 1 2.8 3v7.8H3.2zM3.2 10.2h13.6M3.2 13h13.6',
      food: 'M3 9.5h14a7 7 0 0 1-4.3 6.4v1.1H7.3v-1.1A7 7 0 0 1 3 9.5zM8 6.8c0-1.4 1-1.4 1-2.8M11.6 6.8c0-1.4 1-1.4 1-2.8',
      goods: 'M4.6 7h10.8l.8 9.5H3.8zM7.4 9.2V6a2.6 2.6 0 0 1 5.2 0v3.2',
      sun: 'M10 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4',
      moon: 'M15.8 11.7a6.2 6.2 0 0 1-7.5-7.5 6.3 6.3 0 1 0 7.5 7.5z'
    };
    return sv('svg', { class: 'icon', viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true', focusable: 'false' },
      sv('path', { d: paths[kind], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  }

  const tag = (t, kind) => h('span', { class: 'tag' + (kind ? ' tag-' + kind : ''), text: t });
  const bulb = () => h('span', { class: 'bulb', 'aria-hidden': 'true' });
  const lightMark = (t) => h('span', { class: 'mark-light' }, bulb(), h('span', { text: t }));

  function labelOf(state, id) {
    const shop = L().shopOf(state, id);
    return shop ? L().label(shop) : '';
  }
  const mineOf = (state) => state.shops.find((s) => s.mine);

  // ---------- 그림과 같은 수 ----------
  // 손님이 모이는 동안(view.counts)에는 그림에 간 수를 그대로 쓴다. 패널과 그림이 다르게 말하지 않게
  function countOf(st, view, id) {
    const c = view && view.counts;
    if (c && typeof c[id] === 'number') return c[id];
    return L().count(st, id);
  }
  // 약속은 찼는데 이웃이 모자란 가게: {id: 모자란 이웃 수}
  function shortMap(st, view) {
    if (typeof L().neighborsShort !== 'function') return {};
    try { return L().neighborsShort(st, view && view.counts ? view.counts : undefined) || {}; } catch (e) { return {}; }
  }
  const readyIn = (st, view, id) => !(view && view.counts) && L().judge(st).open.indexOf(id) >= 0;
  // 손님 목록, 이웃 목록, 가게 카드가 함께 쓰는 한 줄 규칙
  function stateText(n, m, short, ready) {
    const g = T().guest;
    if (n < m) return g.missing(m - n);
    return ready ? g.ready : short > 0 ? g.short(short) : g.full;
  }

  const roomOf = (view) => (view && view.room) || { mode: 'solo' };
  const inGuestRoom = (view) => roomOf(view).mode === 'guest';
  // 아직 없는 값은 해가 없는 값으로 읽는다 (ready true, early false)
  const roomReady = (room) => room.ready !== false;
  const roomEarly = (room) => room.early === true;
  // 약속할 수 없는 휴대폰: 가게 화면의 상태가 아직 없거나, 16시 전이거나, 가게 화면이 닫혔다. 기다리는 카드만 둔다
  const roomWaiting = (room) => room.mode === 'guest' && (!roomReady(room) || roomEarly(room) || room.status === 'gone');
  function roomLineText(room) {
    const R = T().room;
    return { connecting: R.connecting, lost: R.lost, gone: R.gone }[room.status] || '';
  }

  // 연결이 끊겼거나 방금 누른 것이 가게에 닿지 않았을 때의 한 줄. 별일 없으면 빈 글
  const roomNews = (room) => roomLineText(room) || (room.missed ? T().room.missed : '');

  // ---------- 고르는 단추 묶음 (radiogroup) ----------
  // 화살표로 옮기면 바로 고른다. 고른 단추만 Tab으로 들어간다
  // 칸 너비가 같은 묶음(seg-even)은 고른 칸 뒤의 바탕이 미끄러져 옮겨 간다. 위치는 --at으로 css에 넘긴다
  function radios(o) {
    const el = h('div', { role: 'radiogroup', class: o.kind, 'aria-labelledby': o.labelledby, 'aria-label': o.label });
    let value = null;
    const btns = o.options.map((opt) => h('button', {
      type: 'button', role: 'radio', class: 'opt', 'aria-checked': 'false', tabindex: '-1',
      on: { click: () => { if (opt.value !== value) o.onChange(opt.value); } }
    }, opt.text));
    el.addEventListener('keydown', (e) => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let j = null;
      if (step) j = (i + step + btns.length) % btns.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = btns.length - 1;
      if (j === null) return;
      e.preventDefault();
      btns[j].focus();
      if (o.options[j].value !== value) o.onChange(o.options[j].value);
    });
    add(el, btns);
    el.style.setProperty('--n', String(btns.length));
    function set(v) {
      value = v;
      let at = -1;
      btns.forEach((b, i) => {
        const on = o.options[i].value === v;
        if (on) at = i;
        setAttr(b, 'aria-checked', on ? 'true' : 'false');
        setAttr(b, 'tabindex', on ? '0' : '-1');
      });
      if (at < 0 && btns[0]) setAttr(btns[0], 'tabindex', '0');
      if (el.style.getPropertyValue('--at') !== String(Math.max(0, at))) el.style.setProperty('--at', String(Math.max(0, at)));
      setAttr(el, 'data-none', at < 0 ? 'true' : null);
    }
    return { el, set };
  }

  // ---------- 늘리고 줄이는 칸 ----------
  // 위 줄: 이름과 바로 뒤의 작은 표시. 아래 줄: [-] 값 [+]. 두 칸을 나란히 놓아도 한 화면에 들어가게 작게 만든다
  function stepper(o) {
    const lid = nid('step');
    const value = h('output', { class: 'step-value num', 'aria-live': 'polite' });
    const press = (fn, btn) => () => { if (fn && btn.getAttribute('aria-disabled') !== 'true') fn(); };
    const less = h('button', { type: 'button', class: 'step-btn', 'aria-label': o.label + ' ' + o.lessText }, icon('minus'));
    less.addEventListener('click', press(o.onLess, less));
    const more = h('button', { type: 'button', class: 'step-btn', 'aria-label': o.label + ' ' + o.moreText }, icon('plus'));
    more.addEventListener('click', press(o.onMore, more));
    const slot = h('span', { class: 'step-slot' });
    const el = h('div', { class: 'stepper', role: 'group', 'aria-labelledby': lid },
      h('div', { class: 'step-top' }, h('span', { class: 'step-label', id: lid, text: o.label }), slot),
      h('div', { class: 'step-ctl' }, less, value, more));
    function set(text, canLess, canMore) {
      setText(value, text);
      setAttr(less, 'aria-disabled', canLess ? null : 'true');
      setAttr(more, 'aria-disabled', canMore && o.onMore ? null : 'true');
    }
    return { el, slot, set };
  }

  // ---------- 약속 막대 ----------
  function meterBar() {
    const fill = h('span', { class: 'meter-fill' });
    const el = h('span', { class: 'meter', 'aria-hidden': 'true' }, fill);
    return { el, set(n, m) { fill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, m > 0 ? n / m : 0)).toFixed(3) + ')'; } };
  }

  // 사람 m명 중 n명이 약속했다. 수를 세지 않아도 보인다
  function peopleRow() {
    const el = h('span', { class: 'people', 'aria-hidden': 'true' });
    const person = () => sv('svg', { viewBox: '0 0 16 20', class: 'person' },
      sv('circle', { cx: 8, cy: 5, r: 4 }), sv('path', { d: 'M1 19a7 7.5 0 0 1 14 0z' }));
    return {
      el,
      set(n, m) {
        while (el.children.length < m) el.appendChild(person());
        while (el.children.length > m) el.removeChild(el.lastChild);
        Array.from(el.children).forEach((p, i) => flag(p, 'is-on', i < n));
      }
    };
  }

  function head(eyebrowText, titleText, big) {
    const eyebrow = h('p', { class: 'eyebrow', text: eyebrowText || '' });
    const title = h('h1', { class: 'title' + (big ? ' title-hero' : ''), tabindex: '-1' });
    put(title, titleText || '');
    return { eyebrow, title };
  }

  // 눌러서 펴는 자세한 내용. 줄 전체가 단추이고 키보드로도 펴진다
  function fold(titleText, body, cls) {
    const el = h('details', { class: 'fold' + (cls ? ' ' + cls : '') },
      h('summary', {}, h('span', { text: titleText }), icon('chevron')), h('div', { class: 'fold-body' }, body));
    // 아래쪽에서 펴면 내용이 단추 줄 뒤에 숨는다. 편 글이 보이게 올리되, 누른 제목이 위로 넘어가지는 않게 한다
    el.addEventListener('toggle', () => {
      const box = el.open && el.closest('.panel-scroll');
      if (!box) return;
      const a = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const by = Math.min(a.bottom - b.bottom + 12, a.top - b.top - 8);
      if (by > 4) box.scrollBy({ top: by, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    return el;
  }


  // ---------- 화면: 16시 조건 ----------
  function buildCondition(act, state) {
    const c = T().condition;
    const TR = S().TRADES;
    const { title } = head('', c.title);
    // 휴대폰에서는 그림에 알약이 없으므로 머리글 앞에 작은 '가상'을 둔다 (넓은 화면에서는 css가 숨긴다)
    const eyebrowText = h('p', { class: 'eyebrow' });
    const eyebrow = h('div', { class: 'eyebrow-row' }, tag(T().tag.virtual, 'virtual'), eyebrowText);

    // 작은 이름을 위에 두고 그 아래에 고르는 단추 묶음을 둔다
    function group(labelText, groups, cls) {
      const id = nid('lab');
      const rs = groups.map((g) => radios(Object.assign({ kind: 'seg', labelledby: g.label ? null : id }, g)));
      return { el: h('div', { class: 'choice' + (cls ? ' ' + cls : '') }, h('span', { class: 'choice-label', id, text: labelText }), h('div', { class: 'choice-ctl' }, rs.map((r) => r.el))), rs };
    }
    const trade = group(c.trade, [{ kind: 'seg seg-fill', options: Object.keys(TR).map((t) => ({ value: t, text: TR[t].name })), onChange: (v) => act.setMy({ trade: v }) }], 'choice-trade');
    const staff = group(c.staff, [{ options: [{ value: 'small', text: c.small }, { value: 'big', text: c.big }], onChange: (v) => act.setMy({ big: v === 'big' }) }], 'choice-staff');
    const stay = group(c.stayer, [
      { options: [{ value: 'owner', text: c.owner }, { value: 'staff', text: c.employee }], onChange: (v) => act.setMy({ stayer: v }) },
      { label: c.peopleLabel, options: [1, 2].map((n) => ({ value: n, text: c.people(n) })), onChange: (v) => act.setMy({ people: v }) }
    ], 'choice-stay');

    // 소품점: 결제 1건 금액과 원가 비율을 직접 넣는다
    function field(labelText, unit, mode, hintText, read) {
      const id = nid('in');
      const input = h('input', { id, class: 'input num', type: 'text', inputmode: mode, required: true,
        autocomplete: 'off', spellcheck: 'false', 'aria-describedby': id + '-hint' });
      const hint = h('p', { id: id + '-hint', class: 'fine', text: hintText, 'aria-live': 'polite' });
      const check = (done) => {
        const ok = read(input, done);
        const invalid = !ok && (done || !!input.value.trim());
        setAttr(input, 'aria-invalid', invalid ? 'true' : null);
        flag(hint, 'form-warning', invalid);
        setText(hint, invalid ? hintText + ' 범위로 입력해 주세요.' : hintText);
      };
      input.addEventListener('input', () => check(false));
      input.addEventListener('blur', () => check(true));
      return { input, el: h('div', { class: 'field' },
        h('label', { for: id, class: 'field-label', text: labelText }),
        h('div', { class: 'field-box' }, input, h('span', { class: 'field-unit', 'aria-hidden': 'true', text: unit })), hint) };
    }
    const parse = (s) => {
      const t = String(s).trim();
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(t)) return null;
      return Number(t.replace(/,/g, ''));
    };
    const ticket = field(c.ticket, c.ticketUnit, 'numeric', '1,000~1,000,000원', (input, done) => {
      const n = parse(input.value);
      const ok = Number.isInteger(n) && S().validTicket(n);
      act.setMy({ ticket: ok ? n : null });
      if (done && ok) input.value = T().num(n);
      return ok;
    });
    const cost = field(c.cost, c.costUnit, 'decimal', '0~95%', (input) => {
      const n = parse(input.value);
      const ok = n !== null && S().validCost(n / 100);
      act.setMy({ costRate: ok ? n / 100 : null });
      return ok;
    });
    function fillFields(my) {
      ticket.input.value = my.ticket !== null ? T().num(my.ticket) : '';
      cost.input.value = my.costRate !== null ? String(Number((my.costRate * 100).toFixed(6))) : '';
    }
    fillFields(state.my);
    const ownBtn = h('button', { type: 'button', class: 'btn-chip own-btn', on: { click: () => act.setMy({ own: !cur.my.own }) } });
    // 성수가 아닌 지역: 금액이 성수의 예시라는 것을 제안 바로 아래에서 말한다
    const goodsNote = h('p', { class: 'fine' });
    const goods = h('div', { class: 'goods' }, goodsNote, h('div', { class: 'fields' }, ticket.el, cost.el));

    const wageV = h('dd', { class: 'num' });
    const wageT = h('dt', {});
    const leftV = h('dd', { class: 'num' });
    const leftT = h('dt', {});
    const need = h('p', { class: 'need' });
    const sug = h('p', { class: 'suggest', 'aria-live': 'polite' });
    // 오는 비율 20%, 30%, 50%일 때 필요한 약속 수를 나란히 둔다
    const compare = h('dl', { class: 'rates' });
    const compareBox = h('div', { class: 'rates-box' }, h('p', { class: 'fine', text: c.basis.compare }), compare);
    const lines = h('dl', { class: 'calc-lines' },
      h('div', {}, wageT, wageV),
      h('div', {}, leftT, leftV));
    const calc = h('div', { class: 'calc' }, sug, ht('p', { class: 'fine' }, c.safe));
    // 한도를 넘었을 때의 설명은 바꿀 값 바로 아래에 둔다
    const overNote = h('p', { class: 'fine form-warning', role: 'status' });
    const empty = ht('p', { class: 'calc-empty' }, c.goodsEmpty);

    const stepM = stepper({ label: c.pledges, lessText: c.less, moreText: c.more,
      onLess: () => act.setCondition({ m: mineOf(cur).m - 1 }), onMore: () => act.setCondition({ m: mineOf(cur).m + 1 }) });
    const stepK = stepper({ label: c.neighbors, lessText: c.less, moreText: c.more,
      onLess: () => act.setCondition({ k: mineOf(cur).k - 1 }), onMore: () => act.setCondition({ k: mineOf(cur).k + 1 }) });
    const sugMark = tag('', 'plain');
    const sugBtn = h('button', { type: 'button', class: 'btn-chip', on: { click: act.useSuggestion } }, c.toSuggested);
    stepM.slot.append(sugMark, sugBtn);
    const meMark = tag('', 'plain');
    stepK.slot.append(meMark);

    const basisList = h('ul', { class: 'basis-list' });
    const basis = h('details', { class: 'basis' }, h('summary', {}, h('span', { text: c.basisTitle }), icon('chevron')), basisList, compareBox);

    // 정할 것(약속, 이웃)과 까닭 한 줄이 먼저다. 업종과 직원은 눌러서 편다
    const fitNow = h('span', { class: 'fold-now' });
    const fit = fold(c.fitTitle, [
      h('div', { class: 'choices' }, trade.el, h('div', { class: 'choice-row' }, staff.el, stay.el)),
      ownBtn, goods, empty, overNote, lines, need, basis,
      h('button', { type: 'button', class: 'btn-text own-sources', on: { click: act.sources } }, icon('doc'), h('span', { text: T().header.sources }))], 'fit');
    fit.querySelector('summary > span').appendChild(fitNow);
    const steps = h('div', { class: 'steppers' }, stepM.el, stepK.el);
    const hadPledges = Object.keys(state.pledges).length > 0;
    const resetNote = h('p', { class: 'fine form-note' });
    const aloneNote = h('p', { class: 'suggest', role: 'status' });
    const el = h('div', { class: 'screen screen-condition' },
      eyebrow, title, resetNote, aloneNote, steps, calc, fit);

    let cur = state;
    let lastBasis = '';
    let wasOwn = state.my.trade + state.my.own;
    function update(st) {
      cur = st;
      const my = st.my;
      const mine = mineOf(st);
      const r = S().calc(my);
      setText(eyebrowText, c.eyebrow(L().label(mine)));
      trade.rs[0].set(my.trade);
      staff.rs[0].set(my.big ? 'big' : 'small');
      stay.rs[0].set(my.stayer);
      stay.rs[1].set(my.people);
      const isGoods = my.trade === 'goods';
      const typed = isGoods || my.own;
      if (wasOwn !== my.trade + my.own) { wasOwn = my.trade + my.own; fillFields(my); }
      show(ownBtn, !isGoods);
      setText(ownBtn, my.own ? c.ownOff : c.ownOn);
      put(goodsNote, isGoods ? c.goods : c.ownNote);
      const allowed = r.ready && !r.over;
      show(resetNote, hadPledges);
      if (hadPledges) setText(resetNote, Object.keys(st.pledges).length
        ? '설정을 바꾸면 이전 약속을 지우고 새로 시작해요.'
        : '새 시연이에요. 이전 약속은 옮기지 않았어요.');
      show(steps, allowed);
      show(goods, typed);
      show(calc, allowed);
      show(lines, r.ready);
      show(need, allowed);
      show(empty, typed && !r.ready);
      const one = S().alone(my);
      show(aloneNote, one !== null);
      if (one !== null) put(aloneNote, c.aloneWhy(T().num(r.required), one));
      show(overNote, r.ready && r.over && one === null);
      setText(fitNow, c.fitNow(TR[my.trade].name, my.big, my.stayer === 'owner', my.people));
      // 고칠 값이 있으면 접어 두지 않는다
      if (!allowed) fit.open = true;
      if (r.ready) {
        put(wageT, c.wage(my.stayer === 'owner', my.people));
        setText(wageV, T().range(r.wageMin, r.wageMax, '원'));
        setText(leftV, T().won(r.left));
        put(leftT, typeof c.left === 'function' ? c.left(T().won(r.ticket)) : c.left);
        put(need, c.need(r.needMin, r.needMax));
        if (r.over) {
          put(overNote, '방문율 ' + Math.round(r.visitRate * 100) + '%라면 약속 ' + T().num(r.required) +
            '명이 필요해요. 시연 한도 ' + S().MAX_PLEDGES + '명으로는 인건비가 ' +
            T().won(r.shortfall) + ' 부족해요. 입력값을 확인하거나 다른 업종을 골라 주세요.');
        } else {
          put(sug, st.last ? c.lastNight(st.last, L().advised(st)) : c.suggest(r.pledges, r.visitRate));
        }
      }
      stepM.set(c.pledgesValue(mine.m), mine.m > L().M_MIN, mine.m < L().M_MAX);
      stepK.set(c.neighborsValue(mine.k), mine.k > L().K_MIN, mine.k < L().K_MAX);
      const want = L().advised(st);
      const same = allowed && mine.m === want;
      setText(sugMark, allowed ? c.suggested(want) : '');
      show(sugMark, same);
      show(sugBtn, allowed && !same);
      setText(meMark, typeof c.withMe === 'function' ? c.withMe(mine.k + 1) : '');
      const b = c.basis;
      show(compareBox, r.ready);
      compare.replaceChildren(...r.compare.map((x) => h('div', { class: 'rate' + (x.pct === Math.round(r.visitRate * 100) ? ' is-now' : '') },
        h('dt', { text: b.compareRate(x.pct) }), h('dd', { class: 'num', text: b.compareValue(x.pledges) }))));
      const basisLines = [
        typed ? null : b.ticket(T().won(TR[my.trade].ticket), TR[my.trade].stat),
        isGoods ? b.leftGoods : my.own ? b.leftOwn : b.left,
        b.wage, b.premium, b.rate, b.loss
      ].filter(Boolean);
      const key = basisLines.join('|');
      if (key !== lastBasis) {
        lastBasis = key;
        basisList.replaceChildren(...basisLines.map((t) => ht('li', {}, t)));
      }
    }
    // 조건은 바로 위 두 칸에 보이므로 아래 줄에 다시 쓰지 않는다
    return {
      el, title, update,
      bar() {
        const r = S().calc(cur.my);
        if (S().alone(cur.my) !== null) return { main: { text: c.alone, run: () => act.setMy({ people: 1 }) } };
        const message = !r.ready ? '결제액과 원가를 확인해 주세요' : r.over ? '시연 한도를 넘었어요' : '';
        return { main: { text: message || c.submit, disabled: !!message, run: act.submit } };
      }
    };
  }

  // 지금 판정하면 어떻게 되는지 한 줄로. 손님이 모이는 동안에는 바뀌는 예상 대신 '모이는 중'
  function meterText(state, view) {
    const g = T().guest;
    if (view && view.counts) return { text: g.gathering, on: false };
    const j = L().judge(state);
    if (j.lit) return { text: (inGuestRoom(view) ? g.meterOnRoom : g.meterOn)(j.open.length), on: true };
    const near = L().closest(state);
    if (near && near.total > 0 && state.role === 'shop' && !inGuestRoom(view) && near.ids.indexOf(mineOf(state).id) < 0) return { text: g.meterOthers, on: false };
    if (near && near.total > 0) return { text: g.meterOff(near.total, near.open, near.adds.length === 1 ? labelOf(state, near.adds[0].id) : ''), on: false };
    return { text: g.meterFar, on: false };
  }
  const meterVariants = () => [T().guest.meterOff(88, 8, '디저트 B'), T().guest.meterFar, T().guest.meterOn(8), T().guest.gathering];
  function meterBarOf(state, view) {
    const m = meterText(state, view);
    return { text: m.text, on: m.on, variants: meterVariants() };
  }

  // 휴대폰 손님의 연결 상태 한 줄과 '혼자 해 보기'. 연결되어 있으면 숨는다
  function roomStatus(act) {
    const line = h('p', { class: 'room-line', role: 'status' });
    const alone = h('button', { type: 'button', class: 'btn btn-soft' }, T().room.alone);
    alone.addEventListener('click', (e) => { if (!blocked(alone, e)) act.alone(); });
    const el = h('div', { class: 'room-status', hidden: true }, line, alone);
    return {
      el,
      set(view) {
        const room = roomOf(view);
        const t = room.mode === 'guest' ? roomNews(room) : '';
        show(el, !!t);
        put(line, t);
        show(alone, room.mode === 'guest' && room.status === 'gone');
        arm(alone, room.status || '');
      }
    };
  }

  // ---------- 화면: 17시 약속, 가게 ----------
  function buildShop(act) {
    const s = T().shop;
    const c = T().condition;
    const { eyebrow, title } = head('', '');
    const big = h('p', { class: 'mine-big num' });
    const people = peopleRow();
    const mineCount = h('div', { class: 'mine-count' }, big, people.el);

    // QR 카드는 휴대폰이 들어올 수 있을 때(가게가 방을 열었을 때)만 있다
    const qrId = nid('qr');
    const qrImg = h('div', { class: 'qr-img' });
    const qrLive = h('p', { class: 'qr-live', 'aria-live': 'polite' });
    const qrBig = h('button', { type: 'button', class: 'btn btn-soft qr-big' }, s.qrBig);
    qrBig.addEventListener('click', () => openBoard(qrBig));
    const qr = h('section', { class: 'card-box qr', 'aria-labelledby': qrId, hidden: true },
      h('h2', { class: 'h3', id: qrId, text: s.qrTitle }),
      h('div', { class: 'qr-row' }, qrImg, h('div', { class: 'qr-text' }, ht('p', { class: 'fine' }, s.qrBody), qrLive, qrBig)));

    // 16시가 지나면 낮추기만 된다. [+]는 꺼진 채로 두어 두 칸의 모양을 16시 화면과 같게 한다
    const stepM = stepper({ label: c.pledges, lessText: c.less, moreText: c.more, onLess: () => act.setCondition({ m: mineOf(cur).m - 1 }) });
    const stepK = stepper({ label: c.neighbors, lessText: c.less, moreText: c.more, onLess: () => act.setCondition({ k: mineOf(cur).k - 1 }) });
    const nbList = h('ul', { class: 'nb-list' });
    const el = h('div', { class: 'screen screen-shop' }, eyebrow, title, mineCount, qr,
      h('div', { class: 'folds' },
        fold(s.lower, [ht('p', { class: 'fine' }, s.lowerNote), h('div', { class: 'steppers' }, stepM.el, stepK.el)], 'lower'),
        fold(s.neighbors, nbList, 'neighbors')));
    const nbRows = new Map();
    let cur = null;
    let svgKey = '';
    function update(st, view) {
      cur = st;
      const mine = mineOf(st);
      const n = countOf(st, view, mine.id);
      const label = L().label(mine);
      setText(eyebrow, s.eyebrow(label));
      put(title, s.title(n, mine.m));
      setText(big, T().guest.count(n, mine.m));
      setAttr(mineCount, 'aria-label', s.count(n, mine.m));
      setAttr(mineCount, 'role', 'group');
      people.set(Math.min(n, mine.m), mine.m);
      const room = roomOf(view);
      const hosting = room.mode === 'host' && !!room.svg;
      show(qr, hosting);
      if (hosting && svgKey !== room.svg) {
        svgKey = room.svg;
        qrImg.replaceChildren(svgNode(room.svg));
      }
      // 발표하는 노트북의 연결이 끊기면 여기서 바로 알 수 있게 한다
      put(qrLive, !hosting ? '' : room.status === 'lost' ? T().room.lost : room.people > 0 ? s.qrLive(room.people) : '');
      stepM.set(c.pledgesValue(mine.m), mine.m > L().M_MIN, false);
      stepK.set(c.neighborsValue(mine.k), mine.k > L().K_MIN, false);
      const sm = shortMap(st, view);
      st.shops.filter((x) => !x.mine).forEach((x) => {
        let r = nbRows.get(x.id);
        if (!r) {
          const bar = meterBar();
          r = { name: h('span', { class: 'row-name' }), cond: h('span', { class: 'nb-cond' }), count: h('span', { class: 'row-count num' }), miss: h('span', { class: 'row-miss' }), bar };
          r.el = h('li', { class: 'nb' }, h('p', { class: 'nb-head' }, r.name, h('span', { class: 'nb-now' }, r.count, r.miss)), bar.el, r.cond);
          nbRows.set(x.id, r);
          nbList.appendChild(r.el);
        }
        const k = countOf(st, view, x.id);
        setText(r.name, L().label(x));
        setText(r.count, T().guest.count(k, x.m));
        setText(r.miss, stateText(k, x.m, sm[x.id] || 0, readyIn(st, view, x.id)));
        flag(r.miss, 'is-short', k >= x.m && (sm[x.id] || 0) > 0);
        setText(r.cond, s.condition(x.k, x.m));
        r.bar.set(k, x.m);
      });
    }
    return {
      el, title, update, qrBig,
      bar(st, view) {
        const judge = { text: T().guest.judge, run: act.judge };
        // 혼자 하는 시연에서는 손님이 되어 모자란 약속을 채워 볼 수 있다. 이미 열 수 있거나 약속했으면 바로 결과로 간다
        const be = !L().judge(st).lit && !st.pledges[view.visitor] && !roomOf(view).people;
        return { status: meterBarOf(st, view), main: be ? { text: T().guest.be, run: () => act.role('guest') } : judge, side: be ? judge : null };
      }
    };
  }

  // QR 그림(svg 글)을 안전하게 검증한 뒤 노드로 만든다 (XSS 방어: <svg>/<path> 외 태그·이벤트 속성 차단)
  function svgNode(text) {
    const s = String(text || '').trim();
    if (!/^<svg[\s>][\s\S]*<\/svg>$/i.test(s) || /<script|on[a-z]+\s*=|javascript:/i.test(s)) {
      return document.createDocumentFragment();
    }
    const tpl = document.createElement('template');
    tpl.innerHTML = s;
    return tpl.content;
  }

  // ---------- 20시 30분 판정 ----------
  function roundItem(state, r, lit) {
    const J = T().judge;
    const li = h('li', { class: 'round' },
      h('p', { class: 'round-head' }, h('span', { class: 'round-n', text: J.round(r.n) }), h('span', { class: 'round-what', text: J.checking(r.on.length) })));
    if (r.failed.length) {
      li.appendChild(h('ul', { class: 'round-fails' }, r.failed.map((f) => h('li', { class: 'round-fail' },
        h('span', { class: 'round-shop', text: labelOf(state, f.id) }),
        h('span', { class: 'round-why', text: L().shortReason(f) })))));
    } else {
      li.appendChild(h('p', { class: 'round-ok' + (lit ? ' is-lit' : '') }, lit ? bulb() : null, h('span', { text: J.allOk(r.on.length) })));
    }
    return li;
  }
  // 화면 읽기에 들려줄 한 줄: 몇 차, 빠지는 가게와 까닭
  function roundSpeech(state, r) {
    const J = T().judge;
    const what = r.failed.length
      ? r.failed.map((f) => labelOf(state, f.id) + ' ' + L().shortReason(f)).join(', ')
      : J.allOk(r.on.length);
    return J.round(r.n) + '. ' + what + '.';
  }
  function roundsEnd(j) {
    const last = j.rounds[j.rounds.length - 1];
    return !last || last.failed.length ? h('li', { class: 'round round-none' }, h('p', { class: 'round-ok', text: T().judge.none })) : null;
  }

  function buildPlay(act) {
    const { title } = head('', T().judge.title);
    const list = h('ol', { class: 'rounds rounds-live' });
    // 건너뛰기는 제목 바로 아래에 둔다. 장면이 저절로 끝나는 순간에 눌러도 그 자리에는 결과의 글만 있어서
    // 다음 단추(보고서, 사장님)가 잘못 눌리지 않는다
    const skip = h('button', { type: 'button', class: 'btn btn-soft play-skip', on: { click: act.skip } }, T().judge.skip);
    const el = h('div', { class: 'screen screen-play' }, title, skip, list);
    const nowWhat = h('span', { class: 'round-what' });
    const nowN = h('span', { class: 'round-n' });
    const nowRow = h('li', { class: 'round round-now' }, h('p', { class: 'round-head' }, nowN, nowWhat));
    let shown = 0;
    return {
      el, title,
      update(st, view) {
        const j = st.result || L().judge(st);
        const want = Math.min(j.rounds.length, view.play ? view.play.shown : j.rounds.length);
        const said = [];
        while (shown < want) {
          list.appendChild(roundItem(st, j.rounds[shown], j.lit));
          said.push(roundSpeech(st, j.rounds[shown]));
          shown += 1;
          if (shown === j.rounds.length) {
            const end = roundsEnd(j);
            if (end) {
              list.appendChild(end);
              said.push(T().judge.none);
            }
          }
        }
        // 다음에 볼 차례를 먼저 적어 둔다. 첫 결과가 나오기 전에도 빈 화면이 아니다
        const next = j.rounds[shown];
        if (next) {
          setText(nowN, T().judge.now(next.n));
          setText(nowWhat, T().judge.checking(next.on.length));
          list.appendChild(nowRow);
        } else if (nowRow.parentNode) list.removeChild(nowRow);
        if (said.length) announce(said.join(' '));
      },
      bar() { return { wait: T().judge.wait }; }
    };
  }

  // 사장님이 준비할 손님 수. 조건을 제안할 때와 같은 비율로 본다
  function ownCome(st, id) {
    const n = L().count(st, id);
    return T().result.ownCome(n, Math.max(1, Math.round((n * S().VISIT_PCT) / 100)));
  }
  // 결과를 본 사람에게 가장 쓸모 있는 한 문장: 내가 약속한 가게(가게라면 내 가게)가 여는지, 꺼진 밤이면 얼마나 모자랐는지
  function resultLine(st, view, j) {
    const r = T().result;
    if (!j.lit) {
      const near = L().closest(st);
      const own = st.role === 'shop' && !inGuestRoom(view);
      const off = own && st.result ? st.result.off[mineOf(st).id] : null;
      if (st.shops.length < L().MIN_OPEN) return r.closestFew(st.shops.length);
      if (!near || !near.total) return r.closestFar;
      if (off && near.ids.indexOf(mineOf(st).id) < 0) return r.ownSafe + ' ' + (off.reason === 'pledges' ? r.ownFewPledges : r.ownFewShops)(Math.max(1, off.need - off.have));
      return (st.role === 'shop' && !inGuestRoom(view) ? r.ownSafe + ' ' : '') + r.closest(near.adds.map((a) => r.closestItem(st.role === 'shop' && !inGuestRoom(view) && L().shopOf(st, a.id).mine ? r.us : labelOf(st, a.id), a.n)).join(', '), near.open);
    }
    const shop = st.role === 'shop' && !inGuestRoom(view) ? mineOf(st).id : st.pledges[view.visitor];
    if (!shop) return r.litBody;
    const label = labelOf(st, shop);
    const own = st.role === 'shop' && !inGuestRoom(view);
    if (j.open.indexOf(shop) >= 0) return own ? r.ownOpen(label, j.open.length - 1) + ' ' + ownCome(st, shop) : r.goingOpen(label);
    const off = j.off[shop];
    const miss = off ? Math.max(1, off.need - off.have) : 1;
    const why = off && off.reason === 'pledges' ? r.fewPledges(miss) : r.fewShops(miss);
    return own ? r.ownShut(label, why) + ' ' + r.ownSafe : r.goingShut(label, why);
  }

  function buildResult(act) {
    const r = T().result;
    const { eyebrow, title } = head(r.eyebrow, '');
    const body = h('p', { class: 'lead' });
    const status = roomStatus(act);
    const trip = h('p', { class: 'need trip', role: 'status' });
    const tripReward = h('div', { class: 'trip-reward', hidden: true },
      h('p', { class: 'trip-badge', text: r.cameBadge }),
      ht('p', { class: 'fine' }, r.cameNote));
    // 내 약속 하나가 한 일과, 그 약속을 다른 가게에 했을 때의 밤으로 가는 단추
    const mark = h('p', { class: 'effect-line' });
    const other = h('button', { type: 'button', class: 'btn btn-soft', on: { click: act.other } }, r.other);
    const effect = h('div', { class: 'effect' }, mark, other);
    const openList = h('ul', { class: 'open-list', 'aria-label': r.openList });
    const fallbackList = h('ul', { class: 'fallback-list' }, (r.fallbackShops || []).map((x) =>
      h('li', { class: 'fallback-item' }, h('strong', { text: x.name }), h('span', { class: 'fine', text: x.sub }))));
    const fallbackFold = fold(r.fallbackTitle, [ht('p', { class: 'fine' }, r.fallbackNote), fallbackList], 'fallback-fold');
    const nTitle = h('p', { class: 'notice-title' });
    const nBody = h('p', { class: 'notice-body' });
    const appMark = h('span', { class: 'notice-app', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map(() => bulb()));
    const notice = h('figure', { class: 'notice' },
      h('div', { class: 'notice-card' },
        h('p', { class: 'notice-top' }, appMark, h('span', { class: 'notice-name', text: A.brand ? A.brand.name : '' }), h('span', { class: 'notice-time', text: r.noticeTime })),
        nTitle, nBody),
      ht('figcaption', { class: 'fine' }, r.noticeNote));
    const whyId = nid('why');
    const rounds = h('ol', { class: 'rounds' });
    const offId = nid('off');
    const offList = h('ul', { class: 'off-list' });
    const off = h('section', { class: 'off', 'aria-labelledby': offId }, h('h2', { class: 'h3', id: offId, text: r.notOpen }), offList);
    // 까닭은 위의 한 문장이 먼저 말하고, 가게마다의 자세한 까닭은 접어 둔다
    const why = fold('', [ht('p', { class: 'fine' }, r.rule), off,
      h('section', { class: 'why-rounds', 'aria-labelledby': whyId }, h('h2', { class: 'h3', id: whyId, text: r.why }), rounds)], 'why-fold');
    const whyText = why.querySelector('summary > span');
    const el = h('div', { class: 'screen screen-result' }, eyebrow, title, effect, body, trip, tripReward, status.el, openList,
      h('div', { class: 'folds' }, fallbackFold, why, fold(r.noticeTitle, notice)));
    let key = '';
    return {
      el, title,
      update(st, view) {
        const j = st.result || L().judge(st);
        flag(el, 'is-lit', j.lit);
        flag(notice, 'is-lit', j.lit);
        status.set(view);
        put(eyebrow, view.sample ? r.sample(view.sample) : r.eyebrow);
        // 사장님으로 보면 내 가게의 밤이 제목이다
        const own = st.role === 'shop' && !inGuestRoom(view);
        put(title, own ? r.ownTitle(j.open.indexOf(mineOf(st).id) >= 0) : j.lit ? r.litTitle(j.open.length) : r.offTitle);
        const said = own ? '' : A.effect.line(st, view.visitor);
        put(mark, said);
        show(effect, !!said);
        show(other, !inGuestRoom(view) && !!L().elsewhere(st, view.visitor));
        put(body, resultLine(st, view, j));
        const gone = st.visit ? labelOf(st, st.visit.id) : '';
        put(trip, !gone ? '' : st.visit.step === 'here' ? r.came(gone) : r.onWay(gone));
        show(trip, !!gone);
        show(tripReward, !!(gone && st.visit.step === 'here'));
        show(fallbackFold, !j.lit);
        const nt = L().notice(st, st.role, view.visitor);
        put(nTitle, nt.title);
        put(nBody, nt.body);
        Array.from(appMark.children).forEach((b, i) => flag(b, 'is-lit', j.lit && i < Math.min(5, j.open.length)));
        const k = JSON.stringify(j) + st.role;
        if (k === key) return;
        key = k;
        show(openList, j.lit);
        openList.replaceChildren(...j.open.map((id) => h('li', {}, lightMark(labelOf(st, id)))));
        setText(whyText, j.lit ? r.whyLit : r.whyOff);
        rounds.replaceChildren(...j.rounds.map((x) => roundItem(st, x, j.lit)));
        const end = roundsEnd(j);
        if (end) rounds.appendChild(end);
        const closed = st.shops.filter((x) => j.open.indexOf(x.id) < 0);
        show(off, closed.length > 0);
        offList.replaceChildren(...closed.map((x) => h('li', { class: 'off-row' },
          h('span', { class: 'row-name', text: L().label(x) }),
          ht('span', { class: 'off-why' }, j.off[x.id] ? L().longReason(j.off[x.id]) : ''))));
      },
      // 방에 들어온 휴대폰은 보고서를 가게 화면이 열 때 함께 본다.
      // 약속한 가게가 열면 나서고 오는 단추가 먼저다. 꺼진 밤에는 더 넓은 범위로, 가게로 해 본 사람에게는 같은 조건으로 다시
      bar(st, view) {
        if (inGuestRoom(view)) return { wait: T().room.waitReport };
        const j = st.result || L().judge(st);
        const report = { text: r.report, run: act.report };
        const retry = { text: r.retry, run: act.retry };
        if (!j.lit) {
          const wide = !view.owner && A.place.wider(st.place, A.place.bounds(A.maps && A.maps.seongsu));
          // 내 약속을 옮기기만 하면 켜지는 밤이면 그 길을 먼저 준다
          const better = !view.owner && L().elsewhere(st, view.visitor);
          if (better && better.state.result.lit) {
            return { main: { text: r.swap(labelOf(st, better.id)), run: () => act.swap(better.id) }, side: report, more: wide ? { text: r.wider, run: act.wider } : { text: r.later, run: act.restart } };
          }
          return wide ? { main: { text: r.wider, run: act.wider }, side: report, more: { text: r.later, run: act.restart } } : { main: report, side: retry };
        }
        const went = st.visit ? st.visit.step : '';
        if (went === 'left') return { main: { text: r.arrive, run: () => act.visit('here') }, side: report };
        if (went === 'here') return { main: report, side: view.owner ? retry : { text: r.owner, run: act.owner } };
        if (st.role === 'guest' && j.open.indexOf(st.pledges[view.visitor]) >= 0) return { main: { text: r.leave, run: () => act.visit('left') }, side: report };
        return view.owner ? { main: report, side: retry } : { main: { text: r.owner, run: act.owner }, side: report };
      }
    };
  }

  // ---------- 다음 날 보고서 ----------
  function buildReport(act) {
    const host = h('div', { class: 'report-host' });
    const status = roomStatus(act);
    const fallbackTitle = h('h1', { class: 'title', tabindex: '-1', text: T().report.title });
    const el = h('div', { class: 'screen screen-report' }, status.el, host);
    function unavailable(st, guestRoom) {
      // 기록 파일이 없을 때에도 체험한 밤의 결과와 실제 기록을 구분한다.
      const content = [fallbackTitle];
      if (st.result) {
        const n = L().night(st);
        content.push(h('p', { class: 'need', text: '가상 골목 · 점등 ' + n.openCount + '곳 · 약속 ' + n.pledgesTotal + '건' }));
        if (!guestRoom && n.mine.open && n.mine.profit !== null) {
          const m = n.mine;
          content.push(h('p', { class: 'sub', text: m.label + ' · 결제 ' + m.payments + '건 · 매출 ' + T().won(m.sales) }),
            h('p', { class: 'fine', text: '인건비까지 빼면 ' + T().won(Math.abs(m.profit)) +
              (m.profit < 0 ? ' 부족해요.' : ' 남아요.') + ' 전기·난방비는 따로 계산해요.' }));
        }
      }
      content.push(h('p', { class: 'calc-empty form-warning', role: 'alert', text: '밤 기록을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.' }),
        h('button', { type: 'button', class: 'btn btn-soft', on: { click: () => window.location.reload() } }, '다시 불러오기'));
      host.replaceChildren(...content);
    }
    let last = null;
    let lastRoom = null;
    let drawn = false;
    const api = {
      el, title: fallbackTitle,
      update(st, view) {
        status.set(view);
        const guestRoom = inGuestRoom(view);
        if (st === last && guestRoom === lastRoom) return;
        last = st;
        lastRoom = guestRoom;
        drawn = false;
        if (A.nights && Array.isArray(A.nights.nights) && A.nights.nights.length &&
            A.report && typeof A.report.render === 'function') {
          try {
            // 다음 길은 언제나 아래 버튼 줄에 있다
            A.report.render(host, { state: st, owner: !guestRoom, onPayments: act.payments, onNext: act.next, onSources: act.sources });
            drawn = !!host.firstChild;
          } catch (e) { drawn = false; }
        }
        if (!drawn) unavailable(st, guestRoom);
        const t = host.querySelector('h1') || host.querySelector('h2');
        if (t) {
          if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
          api.title = t;
        }
      },
      bar(st, view) {
        if (inGuestRoom(view)) return { main: { text: T().room.alone, run: act.alone } };
        if (drawn && !st.result) return { main: { text: T().night.back, run: () => act.phase('pledge') } };
        if (!view.owner) return { main: { text: T().result.owner, run: act.owner }, side: { text: T().report.again, run: act.again, quiet: true } };
        return { side: { text: T().report.again, run: act.again, quiet: true } };
      },
      destroy() { if (drawn && A.report && typeof A.report.destroy === 'function') { try { A.report.destroy(host); } catch (e) { drawn = false; } } }
    };
    return api;
  }

  // ---------- 바깥 틀 ----------
  let act = null;
  let dom = null;
  let screen = null;
  let screenKey = '';
  let mainRun = null;
  let sideRun = null;
  let moreRun = null;
  let lastState = null;
  let lastView = null;
  let changedAt = -1e9;
  let openedAt = -1e9;
  let lastTap = null;
  const resting = (e) => !!(e && e.detail) && now() - openedAt < OPENED_MS;
  // 화면이 막 바뀌었는데 방금 누른 자리를 또 누른 포인터. 새 화면의 다른 단추를 누르려던 것이 아니다
  function sameTap(e) {
    if (!e.detail) return false;
    if (lastTap && now() - changedAt < SAME_PLACE_MS &&
      Math.abs(e.clientX - lastTap.x) < SAME_PLACE_PX && Math.abs(e.clientY - lastTap.y) < SAME_PLACE_PX) return true;
    lastTap = { x: e.clientX, y: e.clientY };
    return false;
  }

  function screenKeyOf(state, view) {
    if (state.phase === 'pledge') return view.together && state.role === 'guest' && !inGuestRoom(view) ? 'together' : 'pledge-' + state.role;
    if (state.phase === 'result') return view.play ? 'play' : view.other ? 'other' : 'result';
    return state.phase;
  }
  const builders = {
    condition: buildCondition, 'pledge-guest': (a) => A.guest.screen(a), 'pledge-shop': buildShop,
    together: (a) => A.together.screen(a, { openBoard, meter: meterBarOf, first: A.guest.pick }),
    play: buildPlay, result: buildResult, other: (a) => A.effect.screen(a), report: buildReport
  };

  function init(root, actions) {
    act = actions;
    const H = T().header;
    // 머리줄
    const mark = h('span', { class: 'mark', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map(() => bulb()));
    // 가게에서 손님으로 넘어가면 흰 바탕이 옆 칸으로 미끄러져 바뀐 것이 보인다
    const role = radios({ kind: 'seg seg-night seg-even', label: H.roleLabel, options: [{ value: 'shop', text: H.shop }, { value: 'guest', text: H.guest }], onChange: (v) => act.role(v) });
    // 좁은 화면에서는 아이콘을 숨기고 글만 보인다. 데이터 출처는 화면 안에 단추가 있으면 머리줄에서 뺀다
    const restart = h('button', { type: 'button', class: 'top-btn top-restart', 'aria-label': H.restart, on: { click: () => act.again() } }, icon('restart'), h('span', { class: 'top-btn-text', 'aria-hidden': 'true', text: H.restart }));
    // 첫 화면에만 있는 다른 두 길
    const path = (text, run) => h('button', { type: 'button', class: 'top-btn top-path', text, on: { click: run } });
    const together = path(H.together, () => act.together());
    const owner = path(H.shop, () => act.owner());
    const langBtn = h('button', {
      type: 'button',
      class: 'top-pill top-lang',
      'aria-label': H.langLabel || '언어 바꾸기',
      on: { click: () => { if (typeof act.lang === 'function') act.lang(); } }
    }, h('span', { class: 'lang-ko', text: 'KO' }), h('span', { class: 'lang-en', text: 'EN' }));
    const themeBtn = h('button', {
      type: 'button',
      class: 'top-pill top-theme',
      'aria-label': H.themeLabel || '화면 테마 바꾸기',
      on: { click: () => { if (typeof act.theme === 'function') act.theme(); } }
    }, h('span', { class: 'theme-ico-sun' }, icon('sun')), h('span', { class: 'theme-ico-moon' }, icon('moon')));
    const sources = h('button', { type: 'button', class: 'top-btn top-sources', 'aria-label': H.sources, on: { click: () => act.sources() } }, icon('doc'), h('span', { class: 'top-btn-text', 'aria-hidden': 'true', text: H.sources }));
    const brandName = h('span', { class: 'brand-name', text: A.brand ? A.brand.name : '' });
    const header = h('header', { class: 'top' },
      h('p', { class: 'brand' }, mark, brandName),
      h('div', { class: 'top-tools' }, together, owner, role.el, langBtn, themeBtn, restart, sources));

    // 그림 자리와 그 위의 알약 하나. 그림은 알약 아래부터 가게를 그린다(setInset)
    const sceneHost = h('div', { class: 'scene-host' });
    // 가상 + 시각 | 지금 이 지도에서 할 일이나 보이는 것
    const capTag = tag(T().scene.virtualShops, 'night');
    const capText = h('span', { class: 'caption-text num' });
    const capDiv = h('span', { class: 'caption-div', 'aria-hidden': 'true' });
    const capNote = h('span', { class: 'caption-note' });
    const caption = h('p', { class: 'pill caption' }, capTag, capText, capDiv, capNote);
    const overlay = h('div', { class: 'stage-over' }, caption);
    // 지도 단추와 자료의 출처. 휴대폰에서는 아래 판 바로 위에 있다
    const SC = T().scene;
    const tool = (kind, label, run) => h('button', { type: 'button', class: 'map-btn', 'aria-label': label, title: label, on: { click: run } }, icon(kind));
    // 첫 화면에서는 범위를 옮기는 두 단추에 글을 쓴다. 그 밖에서는 처음 자리로 되돌리는 단추 하나다
    const word = (text, run, ...kids) => h('button', { type: 'button', class: 'map-btn map-word', on: { click: run } }, kids, h('span', { text }));
    const mapStation = word(T().place.station, () => act.station());
    const mapHere = word(T().place.here, () => act.here(), icon('here'));
    const mapReset = tool('here', SC.reset, () => act.recenter());
    const tools = h('div', { class: 'map-tools' }, mapStation, mapHere, mapReset, tool('plus', SC.bigger, () => act.zoom(1.5)), tool('minus', SC.smaller, () => act.zoom(1 / 1.5)));
    [...tools.children].slice(-2).forEach((b) => b.setAttribute('data-zoom', ''));
    const credit = h('p', { class: 'map-credit', text: A.map ? A.map.CREDIT : '' });
    const card = buildCard();
    // 알약을 그림보다 먼저 두어 Tab이 왼쪽 위의 알약부터 들른다 (겹침 순서는 css z-index가 정한다)
    const stage = h('section', { class: 'stage' }, overlay, sceneHost, tools, credit, card.el);

    // 패널
    const stops = T().timeline.map((t) => {
      const b = h('button', { type: 'button', class: 'stop', on: { click: () => act.stop(t.id) } },
        h('span', { class: 'stop-time', text: t.time }), h('span', { class: 'stop-name', text: t.name }));
      return { id: t.id, el: b };
    });
    const timeline = h('nav', { class: 'timeline' }, h('ol', { class: 'stops' }, stops.map((s) => h('li', {}, s.el))));
    const scroll = h('div', { class: 'panel-scroll' });
    const statusText = h('p', { class: 'status-text', 'aria-live': 'polite' });
    const statusDot = h('span', { class: 'status-dot', 'aria-hidden': 'true' });
    const ghosts = h('div', { class: 'status-ghosts', 'aria-hidden': 'true' });
    const status = h('div', { class: 'status' }, statusDot, h('div', { class: 'status-lines' }, statusText, ghosts));
    const mainBtn = h('button', { type: 'button', class: 'btn btn-main' });
    mainBtn.addEventListener('click', (e) => { if (mainRun && !resting(e) && !blocked(mainBtn, e)) mainRun(); });
    const sideBtn = h('button', { type: 'button', class: 'btn btn-soft btn-side' });
    sideBtn.addEventListener('click', (e) => { if (sideRun && !resting(e) && !blocked(sideBtn, e)) sideRun(); });
    const wait = h('p', { class: 'wait', role: 'status' });
    const moreBtn = h('button', { type: 'button', class: 'btn btn-soft btn-side', hidden: true });
    moreBtn.addEventListener('click', (e) => { if (moreRun && !resting(e) && !blocked(moreBtn, e)) moreRun(); });
    const bar = h('div', { class: 'bar' }, status, h('div', { class: 'bar-row' }, mainBtn, sideBtn, moreBtn, wait));
    const board = buildBoard();
    const panel = h('main', { class: 'panel' }, timeline, scroll, board.el, bar);

    const announcer = h('p', { class: 'sr-only', 'aria-live': 'polite' });
    const sheet = buildSheet();
    root.replaceChildren(header, stage, panel, announcer, sheet.el);

    dom = { root, header, brandName, mark, role, restart, together, owner, langBtn, themeBtn, mapStation, mapHere, mapReset, sources, stage, sceneHost, caption, capTag, capText, capDiv, capNote, overlay, card, board, timeline, stops, scroll, status, statusText, statusDot, ghosts, mainBtn, sideBtn, moreBtn, wait, bar, panel, announcer, sheet, ghostKey: '' };

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (card.isOpen()) { e.preventDefault(); act.closeCard(true); }
      else if (board.isOpen()) { e.preventDefault(); board.close(true); }
    });
    // 카드 밖을 누르면 닫는다. 아래쪽 판(휴대폰)일 때는 그 누름이 다른 일을 하지 않는다
    let swallow = false;
    document.addEventListener('pointerdown', (e) => {
      swallow = false;
      if (card.isOpen() && !card.el.contains(e.target)) {
        swallow = card.isSheet();
        act.closeCard(false);
      }
    }, true);
    document.addEventListener('click', (e) => {
      if (sameTap(e)) {
        swallow = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!swallow) return;
      swallow = false;
      if (card.el.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    return { sceneHost, stage, overlay, panel };
  }

  // 지도를 가리는 것: 위의 알약과, 휴대폰에서는 아래 판. 지도는 가려지지 않은 자리에 맞춘다
  function inset() {
    const out = { top: 0, right: 0, bottom: 0, left: 0 };
    if (!dom) return out;
    const box = dom.sceneHost.getBoundingClientRect();
    if (!box.height || !box.width) return out;
    const cap = dom.caption.getBoundingClientRect();
    if (cap.height > 0) out.top = Math.ceil(cap.bottom - box.top + 4);
    const p = dom.panel.getBoundingClientRect();
    const sheet = p.width > 0 && p.left < box.right - 2 && p.top > box.top;
    if (sheet) out.bottom = Math.max(0, Math.round(box.bottom - p.top));
    const css = out.bottom + 'px';
    if (dom.stage.style.getPropertyValue('--sheet') !== css) dom.stage.style.setProperty('--sheet', css);
    return out;
  }

  // 아래 버튼 줄: 한 줄 상태, 큰 단추(처음 화면에는 옆에 둘째 단추) 또는 기다림 글
  function updateBar(state, view) {
    const d = dom;
    const b = screen.bar(state, view) || {};
    show(d.bar, !!(b.main || b.wait || b.status));
    show(d.status, !!b.status);
    if (b.status) {
      put(d.statusText, b.status.text);
      flag(d.status, 'is-on', !!b.status.on);
      const gk = (b.status.variants || []).join('|');
      if (gk !== d.ghostKey) {
        d.ghostKey = gk;
        d.ghosts.replaceChildren(...(b.status.variants || []).map((v) => ht('span', {}, v)));
      }
    }
    show(d.sideBtn, !!b.side);
    if (b.side) {
      flag(d.sideBtn, 'btn-soft', !b.side.quiet);
      flag(d.sideBtn, 'btn-plain', !!b.side.quiet);
      setText(d.sideBtn, b.side.text);
      sideRun = b.side.run;
      arm(d.sideBtn, b.side.text);
    } else sideRun = null;
    // 같은 무게의 다른 길이 하나 더 있을 때만 (꺼진 밤: 다음에, 보고서)
    show(d.moreBtn, !!b.more);
    if (b.more) setText(d.moreBtn, b.more.text);
    moreRun = b.more ? b.more.run : null;
    show(d.mainBtn, !!b.main);
    if (b.main) {
      setText(d.mainBtn, b.main.text);
      flag(d.mainBtn, 'btn-go', !!b.main.go);
      d.mainBtn.disabled = !!b.main.disabled;
      mainRun = b.main.run;
      arm(d.mainBtn, b.main.text);
    } else mainRun = null;
    show(d.wait, !!b.wait);
    put(d.wait, b.wait || '');
    flag(d.wait, 'is-alert', !!b.alert);
  }

  function update(state, view) {
    if (!dom) return false;
    lastState = state;
    lastView = view;
    const d = dom;
    const guestRoom = inGuestRoom(view);
    d.root.setAttribute('data-phase', state.phase);
    d.root.setAttribute('data-role', state.role);
    setAttr(d.root, 'data-room', guestRoom ? 'guest' : null);
    setAttr(d.root, 'data-other', view.other ? 'true' : null);

    // 머리줄. 방에 들어온 휴대폰에는 역할 바꾸기와 처음부터가 없다
    d.role.set(state.role);
    const incomplete = state.phase === 'condition' && !L().canAdvance(state);
    // 역할은 손님과 가게의 화면이 따로 있는 17시에, 그리고 사장님으로 시작한 밤의 결과에서 바꾼다
    show(d.role.el, !guestRoom && !view.together && !view.canPlace && (state.phase === 'pledge' || (state.phase === 'result' && view.owner && !view.play && !view.other)));
    show(d.restart, !guestRoom && !view.canPlace);
    show(d.together, !!view.canPlace);
    show(d.owner, !!view.canPlace);
    show(d.mapHere, !!view.canPlace);
    d.mapHere.disabled = !!view.locating;
    show(d.mapStation, !!view.canPlace && (view.strayed || !A.place.same(state.place, Object.assign({}, A.place.DEFAULT, { r: state.place.r }))));
    show(d.mapReset, !view.canPlace);
    const j = state.result;
    let lit = 0;
    if ((state.phase === 'result' && !view.play) || state.phase === 'report') lit = j && j.lit ? Math.min(5, j.open.length) : 0;
    Array.from(d.mark.children).forEach((b, i) => flag(b, 'is-lit', i < lit));

    // 지도 위의 알약: 가상 가게 | 시각 | 할 일. 첫 화면에는 시각이 없고, 실제 기록에는 가상인 것이 없다
    const SC = T().scene;
    const report = state.phase === 'report';
    const realOnly = report && !state.result;
    const still = state.phase === 'pledge' && roomWaiting(roomOf(view));
    show(d.caption, !realOnly && !still);
    show(d.capText, !view.canPlace && !report);
    show(d.capDiv, !view.canPlace && !report);
    setText(d.capText, view.clock || '');
    const note = view.canPlace ? SC.pick(Object.values(L().counts(state)).reduce((a, b) => a + b, 0), L().judge(state).open.length) : state.phase === 'condition' ? SC.near : state.phase === 'pledge' ? SC.tap
      : view.play ? T().judge.title : j && j.lit ? SC.lit : SC.unlit;
    setText(d.capNote, note);

    // 시간표. 첫 화면에서는 넓은 화면에만 보인다(css). 바로 온 '성수의 실제 밤'에는 하룻밤의 단계가 없다
    show(d.timeline, !guestRoom && !realOnly);
    flag(d.timeline, 'is-first', !!view.canPlace);
    const order = T().timeline.map((t) => t.id);
    const at = order.indexOf(state.phase);
    d.stops.forEach((s, i) => {
      s.el.disabled = incomplete && s.id !== 'condition';
      setAttr(s.el, 'aria-current', i === at ? 'step' : null);
      flag(s.el, 'is-past', i < at);
      flag(s.el, 'is-now', i === at);
    });

    // 테마/언어 토글 표시 동기화
    const curLang = A.i18n ? A.i18n.lang() : 'ko';
    const curTheme = A.i18n ? A.i18n.theme() : 'dark';
    setAttr(d.langBtn, 'data-lang', curLang);
    setAttr(d.themeBtn, 'data-theme', curTheme);
    setAttr(d.themeBtn, 'title', curTheme === 'dark' ? (T().header.themeLight || '') : (T().header.themeDark || ''));

    // 화면
    const key = screenKeyOf(state, view);
    let fresh = false;
    if (key !== screenKey) {
      if (screenKey) changedAt = now();
      if (screenKey === 'play') openedAt = changedAt;
      if (screen && screen.destroy) screen.destroy();
      screenKey = key;
      screen = builders[key](act, state, view);
      d.scroll.replaceChildren(screen.el);
      d.scroll.scrollTop = 0;
      // 아주 작은 창에서는 문서가 스크롤한다. 새 화면은 맨 위에서 연다
      if (window.scrollY > 0) window.scrollTo(0, 0);
      fresh = true;
    }
    screen.update(state, view);
    updateBar(state, view);

    // 큰 QR 판은 가게의 17시 화면에서 방을 열고 있을 때만
    const room = roomOf(view);
    if (d.board.isOpen() && !(hosts(key) && room.mode === 'host' && room.svg)) d.board.close(false);
    d.board.update(state, view);

    d.card.update(state, view);
    return fresh;
  }

  // 손님이 모이는 동안 수만 고친다. 포커스, 스크롤, 머리줄, 시간표, 시계는 건드리지 않는다
  function tick(state, view) {
    if (!dom || !screen || !state) return;
    lastState = state;
    lastView = view;
    if (screenKeyOf(state, view) !== screenKey) return;
    screen.update(state, view);
    updateBar(state, view);
    dom.board.update(state, view);
    dom.card.update(state, view);
  }

  // 화면이 바뀐 뒤 새 제목으로 포커스를 옮긴다
  function focusTitle() {
    if (!screen || !screen.title) return;
    const t = screen.title;
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  }

  function announce(t) {
    if (!dom) return;
    dom.announcer.textContent = '';
    window.setTimeout(() => { dom.announcer.textContent = t; }, 60);
  }

  // 역할만 바뀌면 포커스는 두고 새 제목을 읽어 준다
  function announceTitle() {
    if (screen && screen.title) announce(screen.title.textContent);
  }

  function setClock(t) { if (dom) setText(dom.capText, t); }

  // 보고서 안의 '실제 기록' 부분으로 내려간다
  function scrollToReal() {
    if (!dom) return;
    const hit = dom.scroll.querySelector('[data-real]');
    if (!hit) return;
    const box = dom.scroll.getBoundingClientRect();
    const dy = hit.getBoundingClientRect().top - box.top - 16;
    // 가상 부분이 없어 실제 기록이 이미 첫 화면 위쪽에 있으면 굴리지 않는다. 보고서 제목이 가려지지 않게 한다
    if (dy > box.height / 3) dom.scroll.scrollTop += dy;
    if (!hit.hasAttribute('tabindex')) hit.setAttribute('tabindex', '-1');
    hit.focus({ preventScroll: true });
  }

  // ---------- 큰 QR 판 ----------
  // 발표 때 방 전체가 보는 판. 넓은 화면에서는 패널 칸이 밤색 판이 되고, 휴대폰에서는 아래 버튼 줄 위를 다 덮는다
  const hosts = (key) => key === 'pledge-shop' || key === 'together';
  function openBoard(back) {
    if (!dom || !lastView) return;
    const room = roomOf(lastView);
    if (!(hosts(screenKey) && room.mode === 'host' && room.svg)) return;
    dom.board.open(back);
  }
  function buildBoard() {
    const s = T().shop;
    const titleId = nid('board');
    const title = h('h2', { class: 'board-title', id: titleId, tabindex: '-1', text: s.qrBigTitle });
    const close = h('button', { type: 'button', class: 'btn-text board-close' }, T().header.close);
    const img = h('div', { class: 'board-card' });
    const count = h('p', { class: 'board-count num' });
    const body = h('p', { class: 'board-body', role: 'status' });
    const print = h('button', { type: 'button', class: 'btn-text board-print', on: { click: () => window.print() } }, s.print);
    const demoPlus = h('button', { type: 'button', class: 'btn-text board-demo', on: { click: () => { if (act && typeof act.demoPlus === 'function') act.demoPlus(); } } }, s.demoPlus);
    // 식당에 둘 안내지. 화면에는 없고 인쇄할 때만 이것만 나온다
    const P = s.poster;
    const sheet = h('div', { class: 'poster-qr' });
    const poster = h('div', { class: 'poster', 'aria-hidden': 'true' },
      h('p', { class: 'poster-mark' }, h('span', { class: 'poster-lights' }, [0, 1, 2, 3, 4].map(() => h('i'))), A.brand ? A.brand.name : ''),
      h('p', { class: 'poster-title', text: P.title }), h('p', { class: 'poster-body', text: P.body }), sheet,
      h('ol', { class: 'poster-steps' }, P.steps.map((x) => h('li', { text: x }))),
      h('p', { class: 'poster-free', text: P.free }), h('p', { class: 'poster-note', text: P.note }));
    const el = h('section', { class: 'board', 'aria-labelledby': titleId, hidden: true },
      h('div', { class: 'board-head' }, h('div', { class: 'board-words' }, title, body), h('div', { class: 'board-tools' }, demoPlus, print, close)),
      h('div', { class: 'board-qr' }, img),
      count, poster);
    let back = null;
    let svgKey = '';
    let openAt = -1e9;
    const api = {
      el,
      isOpen: () => !el.hidden,
      open(from) {
        back = from || null;
        el.hidden = false;
        openAt = now();
        setAttr(dom.root, 'data-board', 'open');
        if (lastState) api.update(lastState, lastView);
        title.focus({ preventScroll: true });
      },
      close(restore) {
        if (el.hidden) return;
        el.hidden = true;
        setAttr(dom.root, 'data-board', null);
        const to = back;
        back = null;
        if (restore && to && document.contains(to)) to.focus({ preventScroll: true });
        else if (restore && screen && screen.qrBig) screen.qrBig.focus({ preventScroll: true });
      },
      update(st, view) {
        if (el.hidden) return;
        const room = roomOf(view);
        if (room.svg && room.svg !== svgKey) {
          svgKey = room.svg;
          img.replaceChildren(svgNode(room.svg));
          sheet.replaceChildren(svgNode(room.svg));
        }
        const phones = Number.isInteger(room.phones) ? room.phones : 0;
        setText(count, s.qrCount(room.people > 0 ? room.people : 0, phones));
        put(body, room.status === 'lost' ? T().room.lost : s.qrBigBody);
      }
    };
    close.addEventListener('click', (e) => { if (e.detail && now() - openAt < GUARD_MS) return; api.close(true); });
    return api;
  }

  // ---------- 가게 카드 ----------
  function buildCard() {
    const c = T().card;
    const g = T().guest;
    const titleId = nid('card');
    const title = h('h2', { class: 'card-title', id: titleId, tabindex: '-1' });
    const close = h('button', { type: 'button', class: 'btn-text' }, T().header.close);
    close.addEventListener('click', (e) => { if (!blocked(close, e)) act.closeCard(true); });
    const cond = h('p', { class: 'card-cond' });
    const count = h('span', { class: 'row-count num' });
    const miss = h('span', { class: 'row-miss' });
    const people = peopleRow();
    const crowdV = h('output', { class: 'crowd-value num', 'aria-live': 'polite' });
    const less = h('button', { type: 'button', class: 'step-btn', 'aria-label': c.crowd + ' ' + c.less, on: { click: () => act.crowd(id, -1) } }, icon('minus'));
    const more = h('button', { type: 'button', class: 'step-btn', 'aria-label': c.crowd + ' ' + c.more, on: { click: () => act.crowd(id, 1) } }, icon('plus'));
    const crowdLab = nid('crowd');
    const crowd = h('div', { class: 'card-crowd', role: 'group', 'aria-labelledby': crowdLab },
      h('span', { class: 'crowd-label', id: crowdLab, text: c.crowd }),
      h('div', { class: 'step-btns' }, less, crowdV, more));
    const note = ht('p', { class: 'fine card-note' }, c.crowdNote);
    const crowdFold = fold(c.crowdTitle, [note, crowd], 'card-act');
    const going = h('span', { class: 'card-going' });
    const go = h('button', { type: 'button', class: 'btn btn-row' });
    go.addEventListener('click', (e) => { if (goRun && !blocked(go, e)) goRun(); });
    const el = h('div', { class: 'card', role: 'dialog', 'aria-labelledby': titleId, hidden: true },
      h('div', { class: 'card-head' }, h('div', { class: 'card-name' }, title, going), close),
      people.el, h('p', { class: 'row-meter' }, count, miss),
      cond, go, crowdFold);
    // 키보드 포커스가 카드 밖으로 나가면 닫는다 (카드 밑에 가려진 곳에 포커스가 숨지 않게)
    el.addEventListener('focusout', (e) => {
      const to = e.relatedTarget;
      if (!el.hidden && to && !el.contains(to)) act.closeCard(false);
    });
    let id = null;
    let back = null;
    let goRun = null;
    let goingKey = '';

    // 넓은 화면(그림 옆에 패널): 가게에서 가장 먼 그림의 모서리. 좁은 화면: 그림 바로 아래부터 끝까지 덮는 판
    function place() {
      if (!dom) return;
      const sr = dom.stage.getBoundingClientRect();
      const pr = dom.panel.getBoundingClientRect();
      const side = sr.width > 0 && pr.width > 0 && pr.left >= sr.right - 2;
      if (!side) {
        setAttr(el, 'data-place', 'sheet');
        // 아래 판을 그대로 덮는다. 지도는 그만큼 남는다
        el.style.setProperty('--sheet-top', Math.max(0, Math.round(pr.top)) + 'px');
        el.style.setProperty('--sheet-left', '0px');
        return;
      }
      // 그림이 좁아 카드가 가게를 가리게 되면(가로로 든 휴대폰, 1024 폭) 카드가 패널 칸을 덮는다. 그림은 비워 둔다
      if (sr.width < 760) {
        setAttr(el, 'data-place', 'sheet');
        el.style.setProperty('--sheet-top', Math.max(0, Math.round(pr.top)) + 'px');
        el.style.setProperty('--sheet-left', Math.max(0, Math.round(pr.left)) + 'px');
        return;
      }
      let cx = sr.width / 2;
      let cy = sr.height;
      const shop = id ? dom.sceneHost.querySelector('.pin-shop[data-id="' + id + '"]') : null;
      if (shop) {
        const r = shop.getBoundingClientRect();
        if (r.width > 0) { cx = r.left + r.width / 2 - sr.left; cy = r.top + r.height / 2 - sr.top; }
      }
      const corner = (cy < sr.height / 2 ? 'b' : 't') + (cx < sr.width / 2 ? 'r' : 'l');
      setAttr(el, 'data-place', corner);
      el.style.setProperty('--card-top', Math.max(16, inset().top + 8) + 'px');
    }

    function fill(state, view) {
      const shop = L().shopOf(state, id);
      if (!shop) return;
      const n = countOf(state, view, id);
      const label = L().label(shop);
      const short = shortMap(state, view)[id] || 0;
      setText(title, label);
      setText(cond, T().shop.condition(shop.k, shop.m));
      setText(count, g.count(n, shop.m));
      setText(miss, stateText(n, shop.m, short, readyIn(state, view, id)));
      flag(miss, 'is-short', n >= shop.m && short > 0);
      people.set(Math.min(n, shop.m), shop.m);
      // 손님이 모이는 동안에는 위의 약속 수와 같은 순간의 가상 손님 수를 보인다 (약속 수에서 직접 누른 약속을 뺀 값)
      const real = Object.keys(state.pledges).filter((v) => state.pledges[v] === id).length;
      setText(crowdV, String(view && view.counts ? Math.max(0, n - real) : shop.crowd));
      setAttr(less, 'aria-disabled', shop.crowd <= 0 ? 'true' : null);
      setAttr(more, 'aria-disabled', shop.crowd >= L().CROWD_MAX ? 'true' : null);
      const guestRoom = inGuestRoom(view);
      show(crowdFold, !guestRoom);
      const guest = state.role === 'guest';
      show(go, guest);
      if (!guest && goingKey) { goingKey = ''; going.replaceChildren(); }
      if (guest) {
        const mineAt = state.pledges[view.visitor];
        const kind = mineAt === id ? 'cancel' : mineAt ? 'move' : 'go';
        setText(go, { cancel: g.cancel, move: g.move, go: g.go }[kind]);
        flag(go, 'btn-go', kind === 'go');
        flag(go, 'btn-soft', kind === 'move');
        flag(go, 'btn-quiet', kind === 'cancel');
        setAttr(go, 'aria-label', label + ' ' + { cancel: g.cancel, move: g.move, go: g.go }[kind]);
        arm(go, id + kind);
        const off = guestRoom && roomOf(view).status !== 'open';
        setAttr(go, 'aria-disabled', off ? 'true' : null);
        goRun = off ? null : kind === 'cancel' ? act.cancel : () => act.pledge(id);
        if (kind !== goingKey) {
          goingKey = kind;
          going.replaceChildren(...(kind === 'cancel' ? [lightMark(g.going)] : []));
        }
      }
    }
    return {
      el,
      isOpen: () => !el.hidden,
      isSheet: () => !el.hidden && el.getAttribute('data-place') === 'sheet',
      open(shopId, returnTo) {
        id = shopId;
        back = returnTo || null;
        el.hidden = false;
        arm(close, 'open' + shopId);
        // 가게 역할의 카드에서 할 수 있는 일은 이것뿐이라 펴 둔다
        crowdFold.open = !!lastState && lastState.role === 'shop';
        if (lastState) fill(lastState, lastView);
        place();
        title.focus({ preventScroll: true });
      },
      close(restore) {
        if (el.hidden) return;
        el.hidden = true;
        // 카드가 사라진 자리의 목록 단추가 두 번째 누름을 받지 않게 한다
        changedAt = now();
        if (restore && back && document.contains(back)) back.focus({ preventScroll: true });
        back = null;
        id = null;
      },
      update(state, view) {
        if (el.hidden) return;
        fill(state, view);
        place();
      },
      get id() { return id; }
    };
  }

  // ---------- 데이터 출처 창 ----------
  // <dialog>를 모르는 옛 브라우저(iOS 15.3까지)에서도 창을 열고 닫는다
  function raise(el) {
    if (typeof el.showModal === 'function') el.showModal();
    else { document.body.append(el); el.setAttribute('open', ''); }
  }
  function shut(el) {
    if (typeof el.close === 'function') { el.close(); return; }
    el.removeAttribute('open');
    el.dispatchEvent(new Event('close'));
  }

  function buildSheet() {
    const titleId = nid('sheet');
    const body = h('div', { class: 'sheet-body' });
    const close = h('button', { type: 'button', class: 'btn-text' }, T().header.close);
    const el = h('dialog', { class: 'sheet', 'aria-labelledby': titleId },
      h('div', { class: 'sheet-head' }, h('h2', { class: 'h2', id: titleId, text: T().sources.title }), close),
      body);
    // 열자마자 같은 자리를 한 번 더 누른 포인터(두 번 누름)로는 닫지 않는다
    let openAt = -1e9;
    const early = (e) => e && e.detail && now() - openAt < GUARD_MS;
    close.addEventListener('click', (e) => { if (!early(e)) shut(el); });
    // 바깥(배경)을 누르면 닫는다
    el.addEventListener('click', (e) => { if (e.target === el && !early(e)) shut(el); });
    let drawn = false;
    function fallback() {
      const s = A.sources;
      if (!s) return [];
      return [h('p', { class: 'fine', text: T().sources.intro }),
        h('ul', { class: 'src-list' }, s.open.map((x) => h('li', { class: 'src' },
          h('p', { class: 'src-name', text: x.name + ' (' + x.id + ')' }),
          x.period ? h('p', { class: 'fine', text: T().sources.period + ' · ' + x.period }) : null,
          h('p', { class: 'fine', text: T().sources.used + ' · ' + x.used })))),
        h('h3', { class: 'h3', text: T().sources.otherTitle }),
        h('ul', { class: 'src-list' }, s.other.map((x) => h('li', { class: 'src' }, h('p', { class: 'src-name', text: x.name }), h('p', { class: 'fine', text: T().sources.used + ' · ' + x.used }))))];
    }
    return {
      el,
      open(opener) {
        if (!drawn) {
          drawn = true;
          let ok = false;
          if (A.sourcesView && typeof A.sourcesView.render === 'function') {
            try { A.sourcesView.render(body); ok = true; } catch (e) { ok = false; }
          }
          if (!ok) body.replaceChildren(...fallback());
        }
        if (el.open) return;
        const back = opener || document.activeElement;
        el.addEventListener('close', () => { if (back && document.contains(back)) back.focus({ preventScroll: true }); }, { once: true });
        openAt = now();
        raise(el);
        body.scrollTop = 0;
      }
    };
  }

  // 언어 전환 시 지도 캔버스(sceneHost)는 유지한 채 머리줄·시간표·화면·카드·시트 문구만 다시 그린다
  function rebuild(state, view) {
    if (!dom) return;
    const d = dom;
    const H = T().header;
    const SC = T().scene;
    setText(d.brandName, A.brand ? A.brand.name : '');
    setText(d.together, H.together);
    setText(d.owner, H.shop);
    const roleNew = radios({ kind: 'seg seg-night seg-even', label: H.roleLabel, options: [{ value: 'shop', text: H.shop }, { value: 'guest', text: H.guest }], onChange: (v) => act.role(v) });
    d.role.el.replaceWith(roleNew.el);
    d.role = roleNew;
    setAttr(d.restart, 'aria-label', H.restart);
    const rt = d.restart.querySelector('.top-btn-text');
    if (rt) setText(rt, H.restart);
    setAttr(d.sources, 'aria-label', H.sources);
    const st = d.sources.querySelector('.top-btn-text');
    if (st) setText(st, H.sources);
    setAttr(d.langBtn, 'aria-label', H.langLabel || '언어 바꾸기');
    setAttr(d.themeBtn, 'aria-label', H.themeLabel || '화면 테마 바꾸기');
    setText(d.capTag, SC.virtualShops);
    const ms = d.mapStation.querySelector('span');
    if (ms) setText(ms, T().place.station);
    const mh = d.mapHere.querySelector('span');
    if (mh) setText(mh, T().place.here);
    setAttr(d.mapReset, 'aria-label', SC.reset);
    setAttr(d.mapReset, 'title', SC.reset);
    T().timeline.forEach((t, i) => {
      if (!d.stops[i]) return;
      const tm = d.stops[i].el.querySelector('.stop-time');
      const nm = d.stops[i].el.querySelector('.stop-name');
      if (tm) setText(tm, t.time);
      if (nm) setText(nm, t.name);
    });
    const wasCardId = d.card.isOpen() ? d.card.id : null;
    const wasBoard = d.board.isOpen();
    const nextCard = buildCard();
    d.card.el.replaceWith(nextCard.el);
    d.card = nextCard;
    const nextBoard = buildBoard();
    d.board.el.replaceWith(nextBoard.el);
    d.board = nextBoard;
    const nextSheet = buildSheet();
    d.sheet.el.replaceWith(nextSheet.el);
    d.sheet = nextSheet;
    if (screen && screen.destroy) screen.destroy();
    screen = null;
    screenKey = '';
    d.ghostKey = '';
    update(state, view);
    if (wasCardId) d.card.open(wasCardId, null);
    if (wasBoard) d.board.open(null);
  }

  // 화면을 나누어 맡은 파일(guest, together, range, effect, about, buyer)이 함께 쓰는 도구
  A.dom = { h, ht, put, show, setText, flag, tag, icon, fold, head, radios, stepper, nid, raise, shut, bar: meterBar, svg: svgNode, lightMark, arm, blocked, stateText,
    roomOf, roomWaiting, roomReady, roomNews, roomLineText, meterOf: meterBarOf };
  A.ui = {
    init, update, tick, rebuild, focusTitle, announce, announceTitle, setClock, scrollToReal, inset,
    openCard(id, back) { if (dom) { dom.card.open(id, back); } },
    closeCard(restore) { if (dom) dom.card.close(restore); },
    cardId() { return dom ? dom.card.id : null; },
    openSources(opener) { if (dom) dom.sheet.open(opener); },
    openBoard() { if (dom) dom.board.open(null); },
    closeBoard() { if (dom) dom.board.close(false); },
    screenKey: () => screenKey
  };
  if (typeof module !== 'undefined') module.exports = A.ui;
})(globalThis.Alley = globalThis.Alley || {});
