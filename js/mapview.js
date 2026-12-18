// 상태와 지도를 잇는다. 어디를 비추고, 핀에 무엇을 쓸지 여기서 정한다.
// 상태는 바꾸지 않는다. 지도에서 고른 것은 on의 함수로 알린다: onCenter(x, y), onRadius(m), onShop(id), onStray()
(function (A) {
  const P = () => A.place;
  const L = () => A.alley;
  const T = () => A.copy;
  // 이름표의 크기. 좁은 화면에서는 작은 이름표를 쓴다
  const SHOP = { w: 84, h: 52 };
  const SMALL = { w: 66, h: 40 };
  const CHIP = { w: 70, h: 30 };
  // 발표장의 큰 화면. css/map.css의 같은 조건과 함께 바꾼다
  const LARGE = { w: 124, h: 76 };
  // 16시에는 '10명이면 열어요'처럼 글이 길다
  const WIDE = 24;

  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const attr = (el, k, v) => { if (v === null) el.removeAttribute(k); else if (el.getAttribute(k) !== v) el.setAttribute(k, v); };

  function mount(host, on) {
    let state = null;
    let view = null;
    let touched = false;      // 지도를 손으로 옮겼다. 다시 맞추지 않는다
    let fitted = null;        // 마지막으로 맞춘 화면과 범위 { kind, cx, cy, r }
    let playing = null;       // 확인 장면: { out: {id: reason}, open: [id] }
    let spotsKey = '';
    let spots = {};
    const pins = new Map();
    const map = A.map.mount(host, {
      center(x, y) { on.onCenter(x, y); },
      radius(m) { on.onRadius(m); },
      radiusEnd() { if (state) frame('edit', 320); },
      moved() { if (!touched) { touched = true; on.onStray(); } }
    });
    host.tabIndex = 0;
    host.setAttribute('role', 'group');
    const centre = h('span', 'map-centre');
    centre.append(h('span', 'map-centre-dot'));

    const small = () => window.innerWidth < 600;
    const large = () => window.innerWidth >= 1700 && window.innerHeight >= 880;
    // 휴대폰의 보고서에서는 지도가 낮은 띠라서 그림만 둔다
    function sizeOf(info, phase) {
      const base = large() ? LARGE : !small() ? SHOP : info.open ? CHIP : SMALL;
      return { w: base.w + (phase === 'condition' ? WIDE + (small() ? 10 : 0) : 0), h: base.h, icon: small() && phase === 'report' };
    }
    // 이름표가 피할 것: 지도 단추와 왼쪽 위의 알약
    function controls() {
      const box = host.getBoundingClientRect();
      const stage = host.parentNode;
      return [...stage.querySelectorAll('.map-tools > button, .caption, .map-credit')].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0)
        .map((r) => ({ x0: Math.round(r.left - box.left), y0: Math.round(r.top - box.top), x1: Math.round(r.right - box.left), y1: Math.round(r.bottom - box.top) }));
    }
    const mapData = () => (A.maps || {}).seongsu || null;

    // ---------- 핀 ----------
    function shopPin(shop, info, phase) {
      const id = 'shop:' + shop.id;
      let p = pins.get(id);
      if (!p) {
        const el = h('button', 'pin pin-shop');
        el.type = 'button';
        el.dataset.id = shop.id;
        const top = h('span', 'pin-name');
        const name = h('span');
        top.append(A.dom.icon(shop.trade), name);
        const num = h('span', 'pin-num num');
        const bar = h('span', 'pin-bar');
        const fill = h('span', 'pin-fill');
        bar.append(fill);
        el.append(top, num, bar);
        el.addEventListener('click', () => { if (p.tap) on.onShop(shop.id); });
        p = { el, name, trade: shop.trade, num, bar, fill, tap: false };
        pins.set(id, p);
      }
      p.tap = info.tap;
      text(p.name, info.top);
      // 내 가게의 업종은 조건 화면에서 바뀐다
      if (p.trade !== shop.trade) { p.trade = shop.trade; p.name.previousSibling.replaceWith(A.dom.icon(shop.trade)); }
      text(p.num, info.num);
      p.bar.hidden = info.part === null;
      if (info.part !== null) p.fill.style.transform = 'scaleX(' + info.part.toFixed(3) + ')';
      ['full', 'open', 'out', 'own', 'mine', 'quiet', 'on', 'tiny', 'key'].forEach((c) => p.el.classList.toggle('is-' + c, !!info[c]));
      // 누를 수 없는 동안에는 단추가 아니라 그림이다
      attr(p.el, 'role', info.tap ? null : 'img');
      attr(p.el, 'tabindex', info.tap ? null : '-1');
      attr(p.el, 'aria-label', info.label);
      attr(p.el, 'aria-hidden', info.tiny ? 'true' : null);
      const at = spots[shop.id];
      map.pin(id, p.el, at.x, at.y, info.tiny ? {} : Object.assign({ rank: info.rank, must: !!(info.open || info.mine || info.own || info.seen) }, sizeOf(info, phase)));
    }
    function keep(ids) {
      map.ids.forEach((id) => { if (ids.indexOf(id) < 0) map.unpin(id); });
    }

    // 가게가 설 자리. 같은 범위이면 그대로 둔다
    function place() {
      const data = mapData();
      const key = JSON.stringify(state.place) + !!data;
      if (key === spotsKey) return;
      spotsKey = key;
      spots = P().put(P().shops(state.place), state.place, data ? data.roads : []);
    }

    // 핀 하나에 쓸 것
    function infoOf(shop, i) {
      const phase = state.phase;
      const S = T().scene;
      const own = !!shop.mine && view.owns;
      const name = L().label(shop);
      const out = { tap: false, top: own ? S.mine : name, num: '', part: null, rank: i + 2, own };
      if (view.waiting) return Object.assign(out, { tiny: true, label: S.virtual(name) });
      if (phase === 'condition') {
        return Object.assign(out, { quiet: !own, num: own ? T().condition.pledgesValue(shop.m) : T().shop.needs(shop.m), rank: own ? 0 : i + 2,
          label: S.plain(S.virtual(name), '') });
      }
      const counts = view.counts || L().counts(state);
      const n = counts[shop.id];
      const j = playing || (state.result ? { open: state.result.open, out: state.result.off } : null);
      const mine = state.pledges[view.visitor] === shop.id;
      const card = view.card === shop.id;
      Object.assign(out, { full: n >= shop.m, part: Math.min(1, n / shop.m), num: T().guest.count(n, shop.m), mine, on: card,
        rank: card ? 0 : own || mine ? 1 : i + 2, tap: phase === 'pledge', seen: phase === 'pledge' && i === 0 });
      let said = '';
      if (j && phase !== 'pledge') {
        const off = j.out[shop.id];
        if (j.open.indexOf(shop.id) >= 0) Object.assign(out, { open: true, num: S.open, part: null, rank: out.rank - 20 });
        else if (off) Object.assign(out, { out: true, num: off.reason === 'shops' ? S.short : S.miss(off.need - off.have), part: null });
        // 꺼진 밤에는 조금 모자랐던 가게를 먼저 보인다
        if (off && !j.open.length && off.reason !== 'shops') out.rank = off.need - off.have - 20;
        said = out.num;
        // 다른 가게에 약속했다면: 옮긴 내 약속과, 그래서 모자라진 가게를 함께 짚는다
        if (view.other && mine) out.num = S.moved;
        if (view.other && view.other.from === shop.id) Object.assign(out, { seen: true, key: !!off, rank: -30 });
        if (state.visit && state.visit.id === shop.id && state.visit.step === 'here') out.num = S.here;
      }
      out.label = S.shop((own ? S.mine + ' ' : '') + S.virtual(name), n, shop.m, said);
      return out;
    }

    // ---------- 비추는 곳 ----------
    const START_R = 320;   // 범위가 아직 없는 휴대폰에 보이는 거리(m)
    function frame(kind, ms) {
      const p = state.place;
      const b = P().bounds(mapData());
      const around = (r) => ({ x0: p.cx - r, y0: p.cy - r, x1: p.cx + r, y1: p.cy + r });
      map.limit(0.25, 8, !b ? null : { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 });
      if (kind === 'start') { map.fit(around(START_R), ms, 0); return; }
      if (kind === 'edit' || kind === 'real') { map.fit(around(p.r), ms, 18); return; }
      // 가게가 모두 보이게. 넓은 범위를 작은 화면에서 볼 때는 너무 작아지지 않게 가까운 곳부터 보인다
      const box = (list) => ({ x0: Math.min(...list.map((q) => q.x)), y0: Math.min(...list.map((q) => q.y)), x1: Math.max(...list.map((q) => q.x)), y1: Math.max(...list.map((q) => q.y)) });
      const all = box(state.shops.map((s) => spots[s.id]).concat([{ x: p.cx, y: p.cy }]));
      const wide = Math.max(all.x1 - all.x0, all.y1 - all.y0) > 420 && host.clientWidth < 600;
      // 낮은 휴대폰의 결과에서는 문 연 가게끼리 맞춰 이름표가 서로 덮지 않게 한다
      const open = state.phase === 'result' && state.result && host.clientWidth < 600 && window.innerHeight < 700 ? state.result.open : [];
      const list = open.length ? open : wide ? state.shops.slice(0, 8).map((s) => s.id) : null;
      const low = host.clientWidth < 600 && window.innerHeight < 700;
      map.fit(list ? box(list.map((id) => spots[id])) : all, ms, open.length ? 44 : low ? 49 : 58);
    }

    function sync(s, v) {
      state = s;
      view = v;
      map.reduce(!!v.reduced);
      attr(host, 'aria-label', T().scene.map);
      const padded = map.inset(v.inset || {});
      const p = s.place;
      const kind = v.unknown ? 'start' : v.canPlace ? 'edit' : s.phase === 'report' && !s.result ? 'real' : 'shops';
      map.show(mapData());
      place();
      map.ring(kind === 'start' ? null : { x: p.cx, y: p.cy, r: p.r, edit: kind === 'edit' });
      map.here(kind === 'edit' || kind === 'shops' ? centre : null);
      const ids = [];
      if (kind === 'edit' || kind === 'shops') {
        s.shops.forEach((shop, i) => { shopPin(shop, infoOf(shop, i), s.phase); ids.push('shop:' + shop.id); });
      }
      keep(ids);
      map.avoid(touched ? [] : controls());
      map.links(playing ? s.shops.map((shop) => ({ id: shop.id, x: spots[shop.id].x, y: spots[shop.id].y, on: !playing.out[shop.id] && !playing.done })) : []);
      const j = playing || s.result;
      map.glow(j && s.phase !== 'pledge' ? j.open.map((id) => spots[id]) : []);
      // 화면이나 범위가 바뀌면 다시 맞추고, 같은 화면에서는 사람이 움직인 대로 둔다
      const next = { kind, cx: p.cx, cy: p.cy, r: p.r, w: host.clientWidth, h: host.clientHeight };
      // 큰 QR이 지도를 덮어 크기가 0인 동안에는 맞추지 않는다. 다시 보이면 새로 맞춘다
      if (!host.clientWidth || !host.clientHeight) { fitted = null; return; }
      const was = fitted;
      fitted = next;
      if (map.edging) return;
      if (!was || was.kind !== kind || was.r !== p.r) { touched = false; frame(kind, was ? 420 : 0); }
      else if (was.cx !== p.cx || was.cy !== p.cy) {
        // 같은 크기의 범위를 옮긴 것뿐이면 크기는 두고 칸에만 맞춘다
        if (kind === 'edit') map.moveTo({ x: p.cx, y: p.cy, s: map.cam.s }, 160);
        else { touched = false; frame(kind, 420); }
      } else if ((padded || was.w !== next.w || was.h !== next.h) && !touched) frame(kind, 260);
    }

    // ---------- 20시 30분 확인 장면 ----------
    function playJudge(j, o) {
      const wait = (ms) => new Promise((done) => {
        if (o.signal.aborted) { done(); return; }
        const t = window.setTimeout(done, ms);
        o.signal.addEventListener('abort', () => { window.clearTimeout(t); done(); }, { once: true });
      });
      const draw = () => sync(state, view);
      const run = async () => {
        playing = { out: {}, open: [] };
        draw();
        if (o.reduced) { o.onOpen(); return; }
        await wait(450);
        for (let i = 0; i < j.rounds.length && !o.signal.aborted; i += 1) {
          j.rounds[i].failed.forEach((f) => { playing.out[f.id] = f; });
          draw();
          o.onRound(i);
          // 모두 남은 차례에는 기다리지 않고 바로 불을 켠다
          await wait(j.rounds[i].failed.length ? 900 : 380);
        }
        // 불이 먼저 켜지고, 다 켜진 뒤에 결과의 글이 나온다
        for (let i = 0; i < j.open.length && !o.signal.aborted; i += 1) {
          playing.open = j.open.slice(0, i + 1);
          draw();
          await wait(190);
        }
        if (j.open.length) await wait(420);
        playing.done = true;
        o.onOpen();
      };
      return run().then(() => { playing = null; }, () => { playing = null; });
    }

    return {
      sync, playJudge,
      stop() { playing = null; },
      zoom(k) { touched = true; map.zoom(k); },
      recenter() { if (!state || !fitted) return; touched = false; frame(fitted.kind, 320); }
    };
  }

  A.mapview = { mount };
  if (typeof module !== 'undefined') module.exports = A.mapview;
})(globalThis.Alley = globalThis.Alley || {});
