// 하루 저녁 골목의 상태 (기존 engine.js·room.js와 100% 호환 + 실제 지도 좌표 거리 + 방문율 민감도 지원)
(function (A) {
  const MIN_OPEN = 5, K_MIN = 4, K_MAX = 7, M_MIN = 1, M_MAX = 20, CROWD_MAX = 30, REAL_MAX = 999;
  const PHASES = ['intro', 'condition', 'pledge', 'result', 'report'];
  const ROLES = ['shop', 'guest'];
  const WANTS = ['cafe', 'dessert', 'food', 'goods', 'all'];
  const STAYERS = ['owner', 'staff'];
  const SPOTS = Object.freeze({
    r1: Object.freeze({ name: '이웃 식당 1 (연무장길 초입)', x: 0 }),
    r2: Object.freeze({ name: '이웃 식당 2 (성수이로 중앙)', x: 62 }),
    sns: Object.freeze({ name: 'SNS · 지도 링크', x: null })
  });

  const DEMO = Object.freeze([
    { id: 'A', trade: 'cafe', x: 20, side: 0, k: 4, m: 10, crowd: 9, mine: true },
    { id: 'B', trade: 'dessert', x: 45, side: 0, k: 4, m: 10, crowd: 11, mine: false },
    { id: 'C', trade: 'goods', x: 70, side: 0, k: 4, m: 8, crowd: 8, mine: false },
    { id: 'D', trade: 'cafe', x: 95, side: 0, k: 4, m: 10, crowd: 12, mine: false },
    { id: 'E', trade: 'dessert', x: 33, side: 1, k: 4, m: 10, crowd: 10, mine: false },
    { id: 'F', trade: 'food', x: 52, side: 1, k: 4, m: 6, crowd: 3, mine: false },
    { id: 'G', trade: 'goods', x: 81, side: 1, k: 4, m: 10, crowd: 6, mine: false },
    { id: 'H', trade: 'cafe', x: 108, side: 1, k: 6, m: 10, crowd: 11, mine: false }
  ].map((s) => Object.freeze(s)));

  const has = (o, k) => o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const isVisitor = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) && v !== '__proto__';
  const isOn = (v, list) => list.indexOf(v) >= 0;

  function lib(name, file) {
    if (A[name]) return A[name];
    if (typeof require === 'function') return require('./' + file);
    return null;
  }
  const suggest = () => lib('suggest', 'suggest.js');
  const geo = () => lib('geo', 'geo-data.js');
  function engine() {
    if (typeof globalThis.lightAlley === 'function') return globalThis.lightAlley;
    if (typeof require === 'function') return require('./engine.js').lightAlley;
    return null;
  }

  function valid(state) {
    return isObj(state) && isObj(state.pledges) && isObj(state.my) && Array.isArray(state.shops) &&
      state.shops.every(isObj) && state.shops.some((s) => s.mine === true);
  }
  const shopOf = (state, id) => (valid(state) && state.shops.find((s) => s.id === id)) || null;
  const mineShop = (state) => state.shops.find((s) => s.mine) || null;
  const pledgeOf = (state, visitorId) => (has(state.pledges, visitorId) ? state.pledges[visitorId] : null);

  function withShop(state, id, patch) {
    return Object.assign({}, state, {
      shops: state.shops.map((s) => (s.id === id ? Object.assign({}, s, patch) : s))
    });
  }

  function label(shop) {
    const trades = suggest().TRADES;
    if (!isObj(shop) || !has(trades, shop.trade) || typeof shop.id !== 'string') return '';
    return trades[shop.trade].name + ' ' + shop.id;
  }

  function create() {
    const state = {
      v: 1, phase: 'intro', role: 'shop', spot: 'r1', want: 'all',
      my: { trade: 'cafe', big: false, stayer: 'owner', people: 1, ticket: null, costRate: null, mTouched: false, visitRatePct: 30 },
      shops: DEMO.map((s) => Object.assign({}, s)),
      pledges: {}, result: null, payments: null
    };
    return syncMine(state);
  }

  function syncMine(state) {
    const mine = mineShop(state);
    const s = suggest().calc(state.my);
    const patch = { trade: state.my.trade, crowd: 0 };
    if (s.ready && !s.over) {
      patch.crowd = Math.max(0, s.pledges - 1);
      if (!state.my.mTouched) patch.m = s.pledges;
    }
    return withShop(state, mine.id, patch);
  }

  function canAdvance(state) {
    const r = suggest().calc(state.my);
    return r.ready && !r.over;
  }

  function setPhase(state, phase) {
    if (!valid(state) || !isOn(phase, PHASES) || phase === state.phase) return state;
    if (state.phase === 'condition' && !canAdvance(state)) return phase === 'intro' ? create() : state;
    const judged = phase === 'result' || phase === 'report';
    const next = Object.assign({}, state, { phase, result: null, payments: judged ? state.payments : null });
    // [버그 수정] 밤별 보고서는 사장님 손익·운영 화면이므로 역할을 자동으로 'shop'으로 정렬
    if (phase === 'report') next.role = 'shop';
    if (judged && !(phase === 'report' && state.phase === 'intro')) next.result = judge(next);
    return next;
  }

  function setRole(state, role) {
    if (!valid(state) || !isOn(role, ROLES) || role === state.role) return state;
    if (state.phase === 'condition' && role === 'guest' && !canAdvance(state)) return state;
    const next = Object.assign({}, state, { role });
    if (role === 'guest' && isOn(state.phase, ['intro', 'condition'])) return setPhase(next, 'pledge');
    return next;
  }

  function setSpot(state, spot) {
    if (!valid(state) || !has(SPOTS, spot) || spot === state.spot) return state;
    return Object.assign({}, state, { spot });
  }

  function setWant(state, want) {
    if (!valid(state) || !isOn(want, WANTS) || want === state.want) return state;
    return Object.assign({}, state, { want });
  }

  function readMy(my, patch) {
    const S = suggest();
    const next = Object.assign({}, my);
    if (S.isTrade(patch.trade) && patch.trade !== my.trade) {
      next.trade = patch.trade;
      next.people = S.TRADES[patch.trade].people;
      next.mTouched = false;
    }
    if (typeof patch.big === 'boolean') next.big = patch.big;
    if (isOn(patch.stayer, STAYERS)) next.stayer = patch.stayer;
    if (patch.people === 1 || patch.people === 2) next.people = patch.people;
    if (S.RATE_OPTIONS.includes(patch.visitRatePct)) {
      next.visitRatePct = patch.visitRatePct;
      next.mTouched = false;
    }
    if (patch.ticket === null || typeof patch.ticket === 'number') next.ticket = S.validTicket(patch.ticket) ? patch.ticket : null;
    if (patch.costRate === null || typeof patch.costRate === 'number') next.costRate = S.validCost(patch.costRate) ? patch.costRate : null;
    return next;
  }

  function newTerms(state) {
    return Object.assign({}, state, { pledges: {}, result: null, payments: null });
  }

  function setMy(state, patch) {
    if (!valid(state) || !isObj(patch) || !isOn(state.phase, ['intro', 'condition'])) return state;
    const my = readMy(state.my, patch);
    return syncMine(Object.assign(newTerms(state), { my }));
  }

  function setCondition(state, cond) {
    if (!valid(state) || !isObj(cond)) return state;
    const free = isOn(state.phase, ['intro', 'condition']);
    if (!free && state.phase !== 'pledge') return state;
    const mine = mineShop(state);
    const allowed = (v, lo, hi, now) => isInt(v, lo, hi) && v !== now && (free || v < now);
    const patch = {};
    if (allowed(cond.k, K_MIN, K_MAX, mine.k)) patch.k = cond.k;
    if (allowed(cond.m, M_MIN, M_MAX, mine.m)) patch.m = cond.m;
    if (!Object.keys(patch).length) return state;
    const next = withShop(free ? newTerms(state) : state, mine.id, patch);
    if (patch.m === undefined) return next;
    return Object.assign(next, { my: Object.assign({}, state.my, { mTouched: true }) });
  }

  function pledge(state, visitorId, shopId) {
    if (shopId === null) return cancel(state, visitorId);
    if (!valid(state) || state.phase !== 'pledge' || !isVisitor(visitorId) || !shopOf(state, shopId)) return state;
    if (pledgeOf(state, visitorId) === shopId) return state;
    const pledges = Object.assign({}, state.pledges, { [visitorId]: shopId });
    return Object.assign({}, state, { pledges });
  }

  function cancel(state, visitorId) {
    if (!valid(state) || state.phase !== 'pledge' || !has(state.pledges, visitorId)) return state;
    const pledges = Object.assign({}, state.pledges);
    delete pledges[visitorId];
    return Object.assign({}, state, { pledges });
  }

  function addCrowd(state, shopId, n) {
    const shop = shopOf(state, shopId);
    if (!shop || !Number.isInteger(n)) return state;
    const crowd = clamp(shop.crowd + n, 0, CROWD_MAX);
    return crowd === shop.crowd ? state : withShop(state, shopId, { crowd });
  }

  const crowdOf = (s) => (isInt(s.crowd, 0, CROWD_MAX) ? s.crowd : 0);

  function realCounts(state) {
    const out = {};
    state.shops.forEach((s) => { out[s.id] = 0; });
    Object.keys(state.pledges).forEach((v) => {
      const id = state.pledges[v];
      if (has(out, id)) out[id] += 1;
    });
    return out;
  }

  function counts(state) {
    if (!valid(state)) return {};
    const real = realCounts(state);
    const out = {};
    state.shops.forEach((s) => { out[s.id] = crowdOf(s) + real[s.id]; });
    return out;
  }

  function count(state, shopId) {
    const c = counts(state);
    return has(c, shopId) ? c[shopId] : 0;
  }

  function judgeCounts(shops, cnt) {
    const run = engine();
    if (!run) return { lit: false, open: [], rounds: [], off: {} };
    const pledges = [];
    shops.forEach((s) => { for (let i = 0; i < cnt[s.id]; i += 1) pledges.push({ visitor: i, shop: s.id }); });
    const out = run(shops.map((s) => ({ id: s.id, k: s.k, m: s.m })), pledges, MIN_OPEN);
    const rounds = [];
    const off = {};
    let on = shops;
    for (let n = 1; n <= out.rounds; n += 1) {
      const failed = out.off.filter((o) => o.round === n).map((o) => {
        const shop = shops.find((s) => s.id === o.id);
        return o.reason === 'pledges'
          ? { id: o.id, reason: 'pledges', have: cnt[o.id], need: shop.m }
          : { id: o.id, reason: 'shops', have: on.length - 1, need: shop.k };
      });
      rounds.push({ n, on: on.map((s) => s.id), failed });
      failed.forEach((f) => { off[f.id] = { round: n, reason: f.reason, have: f.have, need: f.need }; });
      on = on.filter((s) => !has(off, s.id));
    }
    if (on.length) rounds.push({ n: out.rounds + 1, on: on.map((s) => s.id), failed: [] });
    return { lit: out.lit, open: out.open.slice(), rounds, off };
  }

  function judge(state) {
    if (!valid(state)) return { lit: false, open: [], rounds: [], off: {} };
    return judgeCounts(state.shops, counts(state));
  }

  function cheapest(shops, cnt) {
    let best = null;
    for (let t = MIN_OPEN; t <= shops.length; t += 1) {
      const pool = shops.filter((s) => s.k <= t - 1)
        .map((s, i) => ({ id: s.id, n: Math.max(0, s.m - cnt[s.id]), i }))
        .sort((a, b) => a.n - b.n || a.i - b.i);
      if (pool.length < t) continue;
      const pick = pool.slice(0, t);
      const total = pick.reduce((sum, p) => sum + p.n, 0);
      if (!best || total <= best.total) best = { total, pick };
    }
    return best;
  }

  function closest(state) {
    if (!valid(state)) return null;
    const now = judge(state);
    if (now.lit) return { total: 0, adds: [], open: now.open.length };
    const cnt = counts(state);
    const best = cheapest(state.shops, cnt);
    if (!best) return null;
    const order = state.shops.map((s) => s.id);
    const adds = best.pick.filter((p) => p.n > 0)
      .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
      .map((p) => ({ id: p.id, n: p.n }));
    const after = Object.assign({}, cnt);
    adds.forEach((a) => { after[a.id] += a.n; });
    return { total: best.total, adds, open: judgeCounts(state.shops, after).open.length };
  }

  function helpsFrom(state, now, shopId, visitorId) {
    const from = isVisitor(visitorId) ? pledgeOf(state, visitorId) : null;
    if (from === shopId) return 0;
    const cnt = counts(state);
    if (has(cnt, from)) cnt[from] -= 1;
    cnt[shopId] += 1;
    const after = judgeCounts(state.shops, cnt).open.length;
    return after > now ? after : 0;
  }

  function neighborsShort(state) {
    const cnt = counts(state);
    const full = state.shops.filter((s) => cnt[s.id] >= s.m);
    const out = {};
    full.forEach((s) => { if (full.length - 1 < s.k) out[s.id] = s.k - (full.length - 1); });
    return out;
  }

  function walkForShop(shop, spotId) {
    const G = geo();
    if (G && G.SPOTS_GEO[spotId] && G.SHOP_GEO[shop.id]) {
      const sp = G.SPOTS_GEO[spotId];
      const sh = G.SHOP_GEO[shop.id];
      return G.walkBetween(sp.lng, sp.lat, sh.lng, sh.lat);
    }
    const spot = SPOTS[spotId] || SPOTS.r1;
    if (spot.x === null) return { distance: null, minutes: null };
    const distance = Math.max(15, Math.round(Math.abs(shop.x - spot.x) / 5) * 5);
    return { distance, minutes: Math.max(1, Math.ceil(distance / 67)) };
  }

  function recommend(state, visitorId) {
    if (!valid(state)) return { list: [], others: [], dinner: [] };
    const cnt = counts(state);
    const short = neighborsShort(state);
    const now = judge(state).open.length;
    const mineId = isVisitor(visitorId) ? pledgeOf(state, visitorId) : null;
    const rows = state.shops.map((s) => {
      const w = walkForShop(s, state.spot);
      return {
        id: s.id, label: label(s), trade: s.trade,
        distance: w.distance, minutes: w.minutes,
        count: cnt[s.id], m: s.m, k: s.k,
        missing: Math.max(0, s.m - cnt[s.id]),
        short: short[s.id] || 0,
        helps: helpsFrom(state, now, s.id, visitorId),
        mine: mineId === s.id,
        isUserShop: s.mine
      };
    }).sort((a, b) => {
      // 불을 켜는 가게(helps)나 가까운 가게 우선
      if (a.distance !== null && b.distance !== null) return a.distance - b.distance;
      return a.id.localeCompare(b.id);
    });
    const all = state.want === 'all';
    return {
      list: rows.filter((r) => all || r.trade === state.want),
      others: rows.filter((r) => !all && r.trade !== state.want)
    };
  }

  function shortReason(off) {
    if (!off) return '';
    const miss = Math.max(0, off.need - off.have);
    return off.reason === 'pledges' ? '약속 ' + miss + '건 부족' : '이웃 ' + miss + '곳 부족';
  }

  function longReason(off) {
    if (!off) return '';
    return off.reason === 'pledges'
      ? '약속 ' + off.need + '건이 필요한데 ' + off.have + '건 모였어요'
      : '이웃 ' + off.need + '곳이 필요한데 ' + off.have + '곳만 남았어요';
  }

  // 방문율(10~60%) 기반 실시간 손익 계산
  function moneyAtRate(state, open, n, customRatePct) {
    const s = suggest().calc(state.my);
    if (!s.ready) return { ready: false, payments: 0, rate: 0, sales: 0, afterCost: 0, wage: 0, profit: 0, recalibrated: null };
    if (!open) return { ready: true, payments: 0, rate: 0, sales: 0, afterCost: 0, wage: 0, profit: 0, recalibrated: null };
    const pct = Number.isFinite(customRatePct) ? clamp(Math.round(customRatePct), 10, 80) : s.visitRatePct;
    const payments = Math.round((n * pct) / 100);
    const afterCost = payments * s.left;
    const recalibrated = suggest().recalibrate(s.wageMax, s.left, pct);
    return {
      ready: true,
      payments,
      rate: pct,
      sales: payments * s.ticket,
      afterCost,
      wage: s.wageMax,
      profit: afterCost - s.wageMax,
      recalibrated
    };
  }

  function night(state, customRatePct) {
    if (!valid(state)) return null;
    const j = state.result || judge(state);
    const cnt = counts(state);
    const mine = mineShop(state);
    const isOpen = j.open.indexOf(mine.id) >= 0;
    return {
      lit: j.lit,
      open: j.open.map((id) => label(shopOf(state, id))),
      openIds: j.open.slice(),
      openCount: j.open.length,
      pledgesTotal: state.shops.reduce((sum, s) => sum + cnt[s.id], 0),
      pledgesOpen: j.open.reduce((sum, id) => sum + cnt[id], 0),
      closed: state.shops.filter((s) => j.open.indexOf(s.id) < 0)
        .map((s) => ({ id: s.id, label: label(s), reason: shortReason(j.off[s.id]) })),
      mine: Object.assign({ open: isOpen, label: label(mine), count: cnt[mine.id] }, moneyAtRate(state, isOpen, cnt[mine.id], customRatePct))
    };
  }

  // ---------- room.js 호환 직렬화 (기존 Supabase 프로토콜 그대로 사용) ----------
  function tag(visitorId) {
    if (!isVisitor(visitorId)) return '';
    let h = 0x811c9dc5;
    for (let i = 0; i < visitorId.length; i += 1) {
      h ^= visitorId.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  function pack(state, ev) {
    if (!valid(state)) return null;
    const real = realCounts(state);
    const mark = {};
    Object.keys(state.pledges).forEach((v) => { if (isVisitor(v)) mark[tag(v)] = state.pledges[v]; });
    const out = {
      v: 1, phase: state.phase, judged: state.result !== null && state.result !== undefined,
      my: {
        trade: state.my.trade, big: state.my.big, stayer: state.my.stayer,
        people: state.my.people, ticket: state.my.ticket, costRate: state.my.costRate,
        mTouched: state.my.mTouched
      },
      payments: state.payments,
      shops: state.shops.map((s) => ({ id: s.id, trade: s.trade, k: s.k, m: s.m, crowd: s.crowd, real: real[s.id] })),
      mark
    };
    if (Number.isSafeInteger(ev) && ev >= 0) out.ev = ev;
    return out;
  }

  function unpack(obj) {
    if (!isObj(obj) || obj.v !== 1 || !isOn(obj.phase, PHASES) || !Array.isArray(obj.shops) || obj.shops.length !== DEMO.length) return null;
    const pledges = {};
    obj.shops.forEach((s) => {
      const r = Number.isInteger(s.real) ? clamp(s.real, 0, REAL_MAX) : 0;
      for (let i = 0; i < r; i += 1) pledges[s.id + ':' + i] = s.id;
    });
    const base = create();
    const my = Object.assign({}, base.my, obj.my || {});
    const shops = DEMO.map((d, i) => Object.assign({}, d, {
      trade: obj.shops[i].trade,
      k: obj.shops[i].k,
      m: obj.shops[i].m,
      crowd: obj.shops[i].crowd
    }));
    const next = Object.assign(base, { phase: obj.phase, role: 'guest', my, shops, pledges });
    next.result = (obj.phase === 'result' || obj.phase === 'report') && obj.judged !== false ? judge(next) : null;
    return next;
  }

  function forGuest(state) {
    if (!valid(state)) return state;
    const waiting = isOn(state.phase, ['intro', 'condition']) || (state.phase === 'report' && !state.result);
    return waiting ? Object.assign({}, state, { phase: 'pledge', role: 'guest' }) : state;
  }

  function adopt(state, visitorId, shopId) {
    if (!valid(state) || !isVisitor(visitorId) || has(state.pledges, visitorId)) return state;
    const key = Object.keys(state.pledges).find((v) => v.indexOf(':') > 0 && state.pledges[v] === shopId);
    if (!key) return state;
    const pledges = Object.assign({}, state.pledges);
    delete pledges[key];
    pledges[visitorId] = shopId;
    return Object.assign({}, state, { pledges });
  }

  A.alley = {
    MIN_OPEN, K_MIN, K_MAX, M_MIN, M_MAX, CROWD_MAX, PHASES, ROLES, WANTS, SPOTS, DEMO,
    create, label, shopOf, mineShop, setPhase, setRole, setSpot, setWant, setMy, setCondition,
    canAdvance, pledge, cancel, addCrowd, count, counts, realCounts, judge, closest,
    recommend, shortReason, longReason, moneyAtRate, night, pack, unpack, adopt, forGuest, tag, isVisitor
  };
  if (typeof module !== 'undefined') module.exports = A.alley;
})(globalThis.Alley = globalThis.Alley || {});
