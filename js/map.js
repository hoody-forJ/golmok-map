// 우리가 직접 그리는 성수 지도. 길과 건물은 캔버스에 그리고, 핀은 진짜 단추로 그 위에 놓는다.
// 지도 자료: © OpenStreetMap contributors (data/map/seongsu.js). 바깥 지도 서버는 부르지 않는다.
// 좌표는 지도의 원점에서 잰 m(x 동쪽, y 남쪽). 카메라는 {x, y, s}이고 s는 1m의 px이다.
(function (A) {
  const C = {
    land: '#141C36', out: '#0B1226', river: '#0D2A4A',
    green: '#15302F', rail: 'rgba(147,161,198,.5)', dong: 'rgba(201,210,234,.4)', edge: '#0E1530', road: { 1: '#46557F', 2: '#3D4B73', 3: '#344065', 4: '#2C3758' },
    text: '#C9D2EA', light: '#FFC65C', dim: 'rgba(8,13,30,.52)'
  };
  // 지도 자료의 이름은 글꼴 파일에 없는 글자가 많아 기기의 글꼴로 쓴다
  const WIDTH = { 1: 18, 2: 13, 3: 8, 4: 5 };
  const FONT = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // 점 목록 [x,y,x,y,...] 하나를 길로 잇는다
  function trace(path, p, close) {
    for (let i = 0; i + 1 < p.length; i += 2) { if (i) path.lineTo(p[i], p[i + 1]); else path.moveTo(p[i], p[i + 1]); }
    if (close) path.closePath();
  }
  const polys = (list, close) => { const path = new Path2D(); (list || []).forEach((p) => trace(path, p, close)); return path; };

  // 자료 한 장을 그릴 준비. 길은 굵기별로 한 묶음이다
  function prepare(data) {
    const roads = {};
    [1, 2, 3, 4].forEach((k) => { roads[k] = polys((data.roads || []).filter((r) => r.k === k).map((r) => r.p), false); });
    const edge = new Path2D();
    const b = A.place.bounds(data);
    edge.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    return { edge, roads, dong: polys(data.dong, true), bld: A.city.prepare(data.bld, data.st), water: polys(data.water, true), green: polys(data.green, true), rail: polys(data.rail, false),
      names: names(data.roads || []), st: data.st || [] };
  }
  // 길 이름은 이름마다 가장 긴 곧은 구간 몇 곳에 쓴다
  function names(roads) {
    const by = new Map();
    roads.forEach((r) => {
      if (!r.n) return;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const [x, y, u, v] = r.p.slice(i, i + 4);
        const len = Math.hypot(u - x, v - y);
        if (len < 40) continue;
        const list = by.get(r.n) || [];
        list.push({ n: r.n, k: r.k, x: (x + u) / 2, y: (y + v) / 2, a: Math.atan2(v - y, u - x), len });
        by.set(r.n, list);
      }
    });
    const out = [];
    by.forEach((list) => {
      const kept = [];
      list.sort((a, b) => b.len - a.len).forEach((s) => { if (kept.length < 4 && kept.every((q) => Math.hypot(q.x - s.x, q.y - s.y) > 320)) kept.push(s); });
      out.push(...kept);
    });
    return out.sort((a, b) => a.k - b.k || b.len - a.len);
  }

  // host: 지도 자리. on: { center(x, y), moved(), radius(m), radiusEnd() }
  // 끌면 지도만 움직인다. 범위 원은 빈 자리를 누르면 옮겨지고 가장자리를 끌면 커진다
  function mount(host, on) {
    const canvas = document.createElement('canvas');
    canvas.className = 'map-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const pins = document.createElement('div');
    pins.className = 'map-pins';
    host.append(canvas, pins);
    const ctx = canvas.getContext('2d');
    // 바탕(길, 건물)은 따로 한 번 그려 두고, 끄는 동안에는 그 그림을 옮긴다
    const base = document.createElement('canvas');
    const btx = base.getContext('2d', { alpha: false });
    // 불빛이 바뀌기 전의 바탕. 새 바탕이 이 위로 서서히 나타난다
    const old = document.createElement('canvas');
    const otx = old.getContext('2d', { alpha: false });
    let turn = 0;           // 불빛이 바뀌기 시작한 때. 0이면 바뀌는 중이 아니다
    let W = 0;
    let H = 0;
    let dpr = 1;
    let pad = { top: 0, right: 0, bottom: 0, left: 0 };
    let data = null;
    let cam = { x: 0, y: 0, s: 1 };
    let limits = { lo: 0.1, hi: 5, box: null };
    let ring = null;        // 범위 원 { x, y, r, edit }. edit이면 눌러서 옮기고 가장자리를 끌어서 바꿀 수 있다
    let blocks = [];        // 이름표가 피할 자리(px): 지도 단추, 알약
    let links = null;       // 함께 여는 사이를 잇는 선 { nodes: [{x, y, on, a}], warm }
    let glow = [];          // 문 연 가게 자리 [{x, y}]
    let shot = null;        // 바탕을 그린 때의 카메라와 크기
    let raf = 0;
    let fly = null;
    let reduced = false;
    let holding = false;
    const els = new Map();

    const centre = () => ({ x: pad.left + (W - pad.left - pad.right) / 2, y: pad.top + (H - pad.top - pad.bottom) / 2 });
    const toPx = (x, y) => { const c = centre(); return [(x - cam.x) * cam.s + c.x, (y - cam.y) * cam.s + c.y]; };
    const toMap = (px, py) => { const c = centre(); return [(px - c.x) / cam.s + cam.x, (py - c.y) / cam.s + cam.y]; };

    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    function size() {
      const r = host.getBoundingClientRect();
      // 바탕 그림이 1600만 칸을 넘으면 사파리가 그리지 못하므로 아주 큰 화면에서는 덜 촘촘하게 그린다
      const most = Math.sqrt(16e6 / Math.max(1, r.width * r.height)) / (1 + ROOM * 2);
      const d = Math.min(2, window.devicePixelRatio || 1, most);
      if (Math.round(r.width) === W && Math.round(r.height) === H && d === dpr) return;
      W = Math.round(r.width);
      H = Math.round(r.height);
      dpr = d;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      shot = null;
      ask();
    }

    // ---------- 바탕 ----------
    const ROOM = 0.22;
    const SOFT = 620;       // 불빛이 번지는 시간(ms)
    function drawBase() {
      const mw = W * (1 + ROOM * 2);
      const mh = H * (1 + ROOM * 2);
      const w = Math.round(mw * dpr);
      const h = Math.round(mh * dpr);
      if (base.width !== w || base.height !== h) { base.width = w; base.height = h; }
      const c = centre();
      const ox = c.x + W * ROOM;
      const oy = c.y + H * ROOM;
      btx.setTransform(1, 0, 0, 1, 0, 0);
      btx.fillStyle = C.out;
      btx.fillRect(0, 0, w, h);
      btx.setTransform(cam.s * dpr, 0, 0, cam.s * dpr, (ox - cam.x * cam.s) * dpr, (oy - cam.y * cam.s) * dpr);
      btx.lineCap = 'round';
      btx.lineJoin = 'round';
      const px = 1 / cam.s;
      btx.fillStyle = C.land;
      btx.fill(data.edge);
      btx.save();
      btx.clip(data.edge);
      btx.fillStyle = C.green;
      btx.fill(data.green);
      btx.fillStyle = C.river;
      btx.fill(data.water, 'evenodd');
      // 길: 어두운 테두리를 먼저 깔아 길끼리 구분되게 한다
      [4, 3, 2, 1].forEach((k) => { btx.strokeStyle = C.edge; btx.lineWidth = roadWidth(k, px) + 2 * px; btx.stroke(data.roads[k]); });
      [4, 3, 2, 1].forEach((k) => { btx.strokeStyle = C.road[k]; btx.lineWidth = roadWidth(k, px); btx.stroke(data.roads[k]); street(k); });
      const v = { x0: cam.x - ox / cam.s, y0: cam.y - oy / cam.s, x1: cam.x + (mw - ox) / cam.s, y1: cam.y + (mh - oy) / cam.s };
      A.city.draw(btx, data.bld, v, cam.s, glow);
      btx.strokeStyle = C.rail;
      btx.lineWidth = 2 * px;
      btx.setLineDash([7 * px, 5 * px]);
      btx.stroke(data.rail);
      btx.setLineDash([]);
      // 성수동의 테두리
      btx.strokeStyle = C.dong;
      btx.lineWidth = 1.5 * px;
      btx.stroke(data.dong);
      btx.restore();
      words(ox, oy, mw, mh);
      shot = { x: cam.x, y: cam.y, s: cam.s, ox, oy, w: mw, h: mh };
    }
    const roadWidth = (k, px) => Math.max(WIDTH[k] * 0.8, (k < 3 ? 2.4 : 1.2) * px);
    // 문 연 가게 앞길이 따뜻하게 밝아지고 차츰 어두워진다. 건물보다 먼저 그려서 빛이 길을 따라 흐른다
    function street(k) {
      glow.forEach((g) => {
        const f = btx.createRadialGradient(g.x, g.y, 4, g.x, g.y, 92);
        f.addColorStop(0, 'rgba(255,208,124,.95)');
        f.addColorStop(0.35, 'rgba(255,186,88,.5)');
        f.addColorStop(1, 'rgba(255,170,70,0)');
        btx.save();
        btx.beginPath();
        btx.rect(g.x - 92, g.y - 92, 184, 184);
        btx.clip();
        btx.strokeStyle = f;
        btx.stroke(data.roads[k]);
        btx.restore();
      });
    }
    // 역의 점과 이름
    // up: 이름을 점의 위에 쓴다
    function station(c2d, n, x, y, up) {
      const ty = up ? y - 17 : y + 17;
      c2d.font = '600 ' + (W >= 1150 ? 17 : 13) + 'px ' + FONT;
      c2d.textAlign = 'center';
      c2d.textBaseline = 'middle';
      c2d.lineJoin = 'round';
      c2d.fillStyle = '#F2F5FC';
      c2d.strokeStyle = C.out;
      c2d.lineWidth = 4;
      c2d.beginPath();
      c2d.arc(x, y, 5, 0, Math.PI * 2);
      c2d.stroke();
      c2d.fill();
      c2d.strokeText(n, x, ty);
      c2d.fillText(n, x, ty);
    }
    // 길 이름과 역 이름. 서로 겹치면 뒤의 것을 쓰지 않는다
    function words(ox, oy, mw, mh) {
      const boxes = [];
      const free = (x, y, w, h) => {
        if (x - w < 0 || y - h < 0 || x + w > mw || y + h > mh || boxes.some((b) => Math.abs(b.x - x) < b.w + w && Math.abs(b.y - y) < b.h + h)) return false;
        boxes.push({ x, y, w, h });
        return true;
      };
      btx.textAlign = 'center';
      btx.textBaseline = 'middle';
      btx.setTransform(dpr, 0, 0, dpr, 0, 0);
      btx.font = '600 13px ' + FONT;
      // 그림만 두는 낮은 띠 지도에서는 역 이름이 점에 가린다
      if (![...els.values()].some((e) => e.icon)) data.st.forEach((s) => {
        const x = (s.x - cam.x) * cam.s + ox;
        const y = (s.y - cam.y) * cam.s + oy;
        const w = btx.measureText(s.n).width;
        // 고른 자리의 점이나 그림만 남은 가게가 이름을 가리면 위쪽에 쓰고, 거기도 가리면 쓰지 않는다
        const mark = here && ring ? { x: (ring.x - cam.x) * cam.s + ox, y: (ring.y - cam.y) * cam.s + oy } : null;
        const dots = [...els.values()].filter((e) => e.dot && !e.icon).map((e) => ({ x: (e.x - cam.x) * cam.s + ox, y: (e.y - cam.y) * cam.s + oy }));
        const hit = (ty) => (mark && Math.hypot(mark.x - x, mark.y - y) > 3 && Math.abs(mark.x - x) < w / 2 + 12 && Math.abs(mark.y - ty) < 17) ||
          dots.some((q) => Math.abs(q.x - x) < w / 2 + 13 && Math.abs(q.y - ty) < 20);
        const up = hit(y + 17);
        if (up && hit(y - 17)) return;
        if (free(x, up ? y - 8 : y + 8, w / 2 + 8, 22)) station(btx, s.n, x, y, up);
      });
      if (cam.s < 0.55) return;
      btx.font = '500 12px ' + FONT;
      data.names.forEach((n) => {
        const w = btx.measureText(n.n).width;
        if (n.len * cam.s < w * 0.75 || (n.k > 2 && cam.s < 0.9)) return;
        const x = (n.x - cam.x) * cam.s + ox;
        const y = (n.y - cam.y) * cam.s + oy;
        let a = n.a;
        if (a > Math.PI / 2) a -= Math.PI;
        if (a < -Math.PI / 2) a += Math.PI;
        const bw = (Math.abs(Math.cos(a)) * w) / 2 + 10;
        const bh = (Math.abs(Math.sin(a)) * w) / 2 + 10;
        if (!free(x, y, bw, bh)) return;
        btx.save();
        btx.translate(x, y);
        btx.rotate(a);
        btx.strokeStyle = C.out;
        btx.lineWidth = 3;
        btx.strokeText(n.n, 0, 0);
        btx.fillStyle = C.text;
        btx.fillText(n.n, 0, 0);
        btx.restore();
      });
    }

    // ---------- 한 장면 ----------
    function frame(now) {
      raf = 0;
      if (!W || !H) return;
      if (fly) {
        const t = clamp((now - fly.t0) / fly.ms, 0, 1);
        const e = ease(t);
        cam = { x: fly.from.x + (fly.to.x - fly.from.x) * e, y: fly.from.y + (fly.to.y - fly.from.y) * e, s: fly.from.s * Math.pow(fly.to.s / fly.from.s, e) };
        if (t >= 1) { cam = fly.to; fly = null; } else ask();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (!data) { ctx.fillStyle = C.out; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
      const c = centre();
      const k = shot ? cam.s / shot.s : 0;
      const x0 = shot ? c.x + (shot.x - cam.x) * cam.s - shot.ox * k : 0;
      const y0 = shot ? c.y + (shot.y - cam.y) * cam.s - shot.oy * k : 0;
      const covers = shot && x0 <= 0 && y0 <= 0 && x0 + shot.w * k >= W && y0 + shot.h * k >= H;
      const still = !fly && !holding;
      // 움직이는 동안에는 그려 둔 바탕을 옮긴다. 멈췄거나 바탕이 모자라거나 크기가 많이 달라졌을 때만 다시 그린다
      if (!shot || (still && (k !== 1 || !covers)) || (!covers && k >= 1) || k > 1.9 || k < 0.55) {
        drawBase();
        turn = 0;
        paint(1, c.x - shot.ox, c.y - shot.oy, now);
      } else paint(k, x0, y0, now);
      over();
      web(now);
      place();
    }
    function paint(k, x, y, now) {
      ctx.fillStyle = C.out;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const put = (img) => ctx.drawImage(img, x * dpr, y * dpr, shot.w * k * dpr, shot.h * k * dpr);
      const t = turn ? clamp((now - turn) / SOFT, 0, 1) : 1;
      if (t < 1) { put(old); ctx.globalAlpha = ease(t); ask(); } else turn = 0;
      put(base);
      ctx.globalAlpha = 1;
    }
    // 아직 남아 있는 가게끼리 잇는 선. 빠진 가게의 선은 흐려지며 사라진다
    function web(now) {
      if (!links) return;
      const dt = Math.min(64, now - (links.t || now));
      links.t = now;
      let busy = false;
      links.nodes.forEach((n) => {
        const to = n.on ? 1 : 0;
        if (Math.abs(n.a - to) < 0.01 || reduced) { n.a = to; return; }
        n.a += (to - n.a) * Math.min(1, dt / 130);
        busy = true;
      });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.light;
      links.nodes.forEach((p, i) => links.nodes.slice(i + 1).forEach((q) => {
        const a = Math.min(p.a, q.a) * 0.5;
        if (a < 0.01) return;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.moveTo(...toPx(p.x, p.y));
        ctx.lineTo(...toPx(q.x, q.y));
        ctx.stroke();
      }));
      ctx.globalAlpha = 1;
      if (busy) ask();
      else if (!links.nodes.some((n) => n.on)) links = null;
    }
    // 범위 원
    function over() {
      if (ring) {
        const [px, py] = toPx(ring.x, ring.y);
        const r = ring.r * cam.s;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = C.dim;
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(px, py, r, 0, Math.PI * 2, true);
        ctx.fill();
        ctx.strokeStyle = 'rgba(242,245,252,.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash(ring.edit ? [] : [6, 6]);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (ring.edit) {
          // 가장자리를 끌 수 있다는 손잡이
          ctx.fillStyle = C.out;
          ctx.beginPath();
          ctx.arc(px - r, py, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          [[-1, -5.5], [1, 5.5]].forEach(([d, tip]) => { ctx.moveTo(px - r + tip - d * 3, py - 3); ctx.lineTo(px - r + tip, py); ctx.lineTo(px - r + tip - d * 3, py + 3); });
          ctx.stroke();
        }
      }
    }
    // 이름표가 설 자리. 가게 자리의 위, 아래, 오른쪽, 왼쪽에서 남의 이름표나 가게 자리를 덮지 않는 곳을 고른다.
    // 먼저 보여 줄 것(rank가 작은 것)부터 고르고, 자리가 없으면 그림만 둔다. must인 가게(문 연 가게, 내 약속)는 가장 덜 겹치는 곳에 꼭 쓴다
    const GAP = 8;
    const TAIL = 15;       // 비스듬한 이름표에서 꼬리까지의 거리
    const SIDES = {
      up: (w, h) => [0, -h / 2 - GAP], down: (w, h) => [0, h / 2 + GAP], right: (w) => [w / 2 + GAP + 3, 0], left: (w) => [-w / 2 - GAP - 3, 0],
      // 비스듬히: 꼬리가 이름표의 왼쪽 끝이나 오른쪽 끝에 붙는다
      'up-r': (w, h) => [w / 2 - TAIL, -h / 2 - GAP], 'up-l': (w, h) => [TAIL - w / 2, -h / 2 - GAP],
      'down-r': (w, h) => [w / 2 - TAIL, h / 2 + GAP], 'down-l': (w, h) => [TAIL - w / 2, h / 2 + GAP]
    };
    const cover = (a, b) => Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));
    let sorted = '';
    let dotted = '';
    function declutter() {
      // 날아가는 동안에는 도착할 크기로 정해 두어 이름표가 깜빡이지 않게 한다
      const at = fly ? fly.to : cam;
      const key = at.s.toFixed(4) + (blocks.length ? [at.x.toFixed(1), at.y.toFixed(1), JSON.stringify(blocks)].join() : '');
      // 한 손가락으로 끄는 동안에는 이름표가 자리를 바꾸지 않는다. 손을 떼면 다시 본다
      if (sorted === key || (sorted && holding && !edging && touch.size < 2)) return;
      sorted = key;
      const c = centre();
      const X = (x) => (x - at.x) * at.s + c.x;
      const Y = (y) => (y - at.y) * at.s + c.y;
      const all = [...els.values()];
      const spots = all.map((o) => ({ o, x: X(o.x), y: Y(o.y), w: 24, h: 24 }));
      const fixed = blocks.map((b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 }));
      if (data) data.st.forEach((s) => fixed.push({ x: X(s.x), y: Y(s.y) + 9, w: 48, h: 34, soft: true }));
      const list = all.sort((a, b) => a.rank - b.rank).filter((e) => {
        if (e.w && !e.icon) return true;
        e.dot = !!e.w;
        e.side = '';
        if (e.w) { e.el.dataset.side = ''; e.el.classList.add('is-dot'); }
        return false;
      });
      const at4 = new Map();
      const look = (e, others) => {
        let best = null;
        Object.keys(SIDES).forEach((side, n) => {
          const [dx, dy] = SIDES[side](e.w, e.h);
          const box = { x: X(e.x) + dx, y: Y(e.y) + dy, w: e.w + 4, h: e.h + 4 };
          let bad = 0;
          others.forEach((o) => { if (o !== e && at4.has(o)) bad += cover(box, at4.get(o).box) * 2; });
          spots.forEach((s) => { if (s.o !== e) bad += cover(box, s); });
          fixed.forEach((b) => { bad += cover(box, b) * (b.soft ? 0.5 : 3); });
          if (blocks.length) bad += 3 * e.h * (Math.max(0, e.w / 2 + 4 - box.x) + Math.max(0, box.x + e.w / 2 + 4 - W));
          if (!best || bad + n * 10 < best.cost) best = { side, box, bad, cost: bad + n * 10 };
        });
        return best;
      };
      // 한 순서로 차례로 놓고, 다 놓인 뒤에 저마다 더 나은 자리가 있는지 두 번 더 본다.
      // 순서에 따라 배치가 달라지므로 몇 가지 순서로 해 보고 이름이 가장 많이 보이고 덜 겹치는 것을 쓴다. 같으면 중요한 것부터 놓은 배치다
      let tidy = null;
      [list, list.slice().reverse(), list.slice().sort((p, q) => p.y - q.y), list.slice().sort((p, q) => q.y - p.y), list.slice().sort((p, q) => p.x - q.x), list.slice().sort((p, q) => q.x - p.x)].forEach((order) => {
        at4.clear();
        for (let i = 0; i < 3; i += 1) order.forEach((e) => at4.set(e, look(e, list)));
        // 그래도 겹치는 것은 덜 중요한 것부터 그림만 남긴다
        const dots = new Set();
        let cost = 0;
        list.slice().reverse().forEach((e) => {
          const best = look(e, list);
          if (!e.must && best.bad > 220) { dots.add(e); at4.delete(e); cost += 5000; } else { at4.set(e, best); cost += best.cost; }
        });
        if (!tidy || cost < tidy.cost - 1) tidy = { cost, dots, at: new Map(at4) };
      });
      at4.clear();
      tidy.at.forEach((v, e) => at4.set(e, v));
      list.forEach((e) => { e.dot = tidy.dots.has(e); });
      list.forEach((e) => {
        e.side = e.dot ? '' : at4.get(e).side;
        e.el.classList.toggle('is-dot', e.dot);
        if (e.el.dataset.side !== e.side) e.el.dataset.side = e.side;
      });
      // 바탕에 쓴 역 이름은 그림만 남은 가게를 피한다. 그 가게가 바뀌었으면 바탕을 다시 그린다
      const icons = list.filter((e) => e.dot).map((e) => e.el.dataset.id).sort().join();
      if (icons !== dotted) { dotted = icons; if (shot) { shot = null; ask(); } }
    }
    const PUT = { up: 'translate(-50%,-100%) translateY(-7px)', down: 'translate(-50%,0) translateY(7px)', right: 'translate(0,-50%) translateX(10px)', left: 'translate(-100%,-50%) translateX(-10px)',
      'up-r': 'translate(-' + TAIL + 'px,-100%) translateY(-7px)', 'up-l': 'translate(-100%,-100%) translate(' + TAIL + 'px,-7px)',
      'down-r': 'translate(-' + TAIL + 'px,7px)', 'down-l': 'translate(-100%,0) translate(' + TAIL + 'px,7px)' };
    function place() {
      declutter();
      els.forEach((e) => {
        const [x, y] = toPx(e.x, e.y);
        const t = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) ' + (e.dot || !e.w ? 'translate(-50%,-50%)' : PUT[e.side || 'up']);
        if (e.t !== t) { e.t = t; e.el.style.transform = t; }
        const off = x < -60 || y < -60 || x > W + 60 || y > H + 80;
        if (e.off !== off) { e.off = off; e.el.style.visibility = off ? 'hidden' : ''; }
      });
      if (here) { const [x, y] = centrePx(); here.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)'; }
    }
    const centrePx = () => (ring ? toPx(ring.x, ring.y) : [centre().x, centre().y]);
    let here = null;

    // ---------- 카메라 ----------
    function bound(c) {
      const b = limits.box;
      if (!b) return { x: c.x, y: c.y, s: clamp(c.s, limits.lo, limits.hi) };
      // 지도의 끝 너머 빈 바탕이 보이지 않게, 화면에 보이는 네모가 지도 안에 머문다
      const m = centre();
      const low = H - pad.bottom;
      const s = clamp(c.s, Math.max(limits.lo, W / (b.x1 - b.x0), low / (b.y1 - b.y0)), limits.hi);
      return { x: clamp(c.x, b.x0 + m.x / s, b.x1 - (W - m.x) / s), y: clamp(c.y, b.y0 + m.y / s, b.y1 - (low - m.y) / s), s };
    }
    function moveTo(to, ms) {
      const t = bound(to);
      if (reduced || !ms || !W) { fly = null; cam = t; ask(); return; }
      fly = { from: Object.assign({}, cam), to: t, t0: performance.now(), ms };
      ask();
    }
    // 네모(x0,y0,x1,y1)가 가려지지 않은 자리에 다 들어오게 한다. edge는 핀이 잘리지 않게 두는 px
    function fit(b, ms, edge) {
      size();
      const e = edge || 0;
      const w = Math.max(60, W - pad.left - pad.right - e * 2);
      const h = Math.max(60, H - pad.top - pad.bottom - e * 2);
      moveTo({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, s: Math.min(w / Math.max(1, b.x1 - b.x0), h / Math.max(1, b.y1 - b.y0)) }, ms);
    }
    function zoom(k, px, py) {
      const c = centre();
      const ax = px === undefined ? c.x : px;
      const ay = py === undefined ? c.y : py;
      const [mx, my] = toMap(ax, ay);
      const s = bound({ x: cam.x, y: cam.y, s: cam.s * k }).s;
      cam = bound({ x: mx - (ax - c.x) / s, y: my - (ay - c.y) / s, s });
      fly = null;
      ask();
    }

    // ---------- 손가락, 마우스, 키보드 ----------
    const touch = new Map();
    let drag = null;
    let moved = 0;
    let edging = false;
    // 원의 가장자리를 잡았는지. 손가락은 넓게 잡아 준다. 원이 아주 작으면 안쪽은 지도를 끄는 자리로 남긴다
    function onEdge(e) {
      if (!ring || !ring.edit || touch.size !== 1) return false;
      const b = host.getBoundingClientRect();
      const [px, py] = centrePx();
      const off = Math.hypot(e.clientX - b.left - px, e.clientY - b.top - py) - ring.r * cam.s;
      const grip = e.pointerType === 'mouse' ? 10 : 20;
      return off < grip + 4 && off > -Math.min(grip, ring.r * cam.s * 0.4);
    }
    function down(e) {
      if (e.button > 0) return;
      touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touch.size === 1) moved = 0;
      drag = null;
      fly = null;
      edging = onEdge(e);
    }
    function spread() {
      const p = [...touch.values()];
      const b = host.getBoundingClientRect();
      const x = p.reduce((a, q) => a + q.x, 0) / p.length - b.left;
      const y = p.reduce((a, q) => a + q.y, 0) / p.length - b.top;
      return { x, y, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
    }
    function move(e) {
      if (!touch.has(e.pointerId)) return;
      const before = drag || spread();
      touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const now = spread();
      moved += Math.hypot(now.x - before.x, now.y - before.y) + Math.abs(now.d - before.d);
      drag = now;
      if (moved < 6) return;
      if (!holding) {
        holding = true;
        if (!edging) host.classList.add('is-moving');
        touch.forEach((v, id) => { try { host.setPointerCapture(id); } catch (err) { /* 이미 놓았다 */ } });
        if (!edging) on.moved();
      }
      if (edging) {
        const [px, py] = centrePx();
        on.radius(Math.hypot(now.x - px, now.y - py) / cam.s);
        return;
      }
      cam = bound({ x: cam.x - (now.x - before.x) / cam.s, y: cam.y - (now.y - before.y) / cam.s, s: cam.s });
      if (before.d && now.d) zoom(now.d / before.d, now.x, now.y);
      ask();
    }
    function up(e) {
      if (!touch.delete(e.pointerId)) return;
      drag = null;
      if (touch.size) return;
      if (holding) {
        holding = false;
        host.classList.remove('is-moving');
        ask();
        if (edging) on.radiusEnd();
      }
      edging = false;
    }
    // 지도의 빈 자리를 누르면 그 자리가 범위의 가운데가 된다
    function tap(e) {
      if (!ring || !ring.edit || moved >= 6 || e.target.closest('button')) return;
      const b = host.getBoundingClientRect();
      const [x, y] = toMap(e.clientX - b.left, e.clientY - b.top);
      const at = bound({ x, y, s: cam.s });
      on.center(at.x, at.y);
    }
    // 끌고 나서 놓은 자리의 핀이 눌리지 않게 한다
    function click(e) { if (e.detail && moved >= 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }
    function wheel(e) {
      e.preventDefault();
      const b = host.getBoundingClientRect();
      zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 20 : 1), -160, 160) * 0.0022), e.clientX - b.left, e.clientY - b.top);
      on.moved();
    }
    function key(e) {
      if (e.target !== host || e.ctrlKey || e.metaKey || e.altKey) return;
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (step) moveTo({ x: (fly || { to: cam }).to.x + (step[0] * 50) / cam.s, y: (fly || { to: cam }).to.y + (step[1] * 50) / cam.s, s: cam.s }, 140);
      else if (e.key === '+' || e.key === '=') zoom(1.3);
      else if (e.key === '-' || e.key === '_') zoom(1 / 1.3);
      else if (e.key === 'Enter' && ring && ring.edit) { e.preventDefault(); on.center((fly || { to: cam }).to.x, (fly || { to: cam }).to.y); return; } else return;
      e.preventDefault();
      on.moved();
    }
    host.addEventListener('pointerdown', down);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);
    // 손가락은 처음 닿은 요소가 먼저 잡고 있다가 지도로 넘어온다. 그때 놓은 것으로 보지 않는다
    host.addEventListener('lostpointercapture', (e) => { if (e.target === host) up(e); });
    host.addEventListener('click', click, true);
    host.addEventListener('click', tap);
    host.addEventListener('wheel', wheel, { passive: false });
    host.addEventListener('keydown', key);

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => requestAnimationFrame(size)) : null;
    if (ro) ro.observe(host);
    size();

    return {
      pins,
      // 바탕을 바꾼다. 같은 자료이면 그대로 둔다
      show(raw) {
        if (!raw || (data && data.raw === raw)) return;
        data = Object.assign(prepare(raw), { raw });
        shot = null;
        ask();
      },
      limit(lo, hi, box) { limits = { lo, hi, box: box || null }; },
      // 가려지는 자리(아래 판, 위의 찾기 칸)
      inset(p) {
        const n = Object.assign({ top: 0, right: 0, bottom: 0, left: 0 }, p);
        if (['top', 'right', 'bottom', 'left'].every((k) => Math.abs(n[k] - pad[k]) < 1)) return false;
        pad = n;
        shot = null;
        ask();
        return true;
      },
      ring(r) { ring = r; ask(); },
      glow(list) {
        if (JSON.stringify(list) === JSON.stringify(glow)) return;
        glow = list;
        if (shot && !reduced && !fly && data) {
          // 지금 보이는 바탕을 남겨 두고, 같은 자리에 새 불빛으로 다시 그린다
          if (old.width !== base.width || old.height !== base.height) { old.width = base.width; old.height = base.height; }
          const t = turn ? ease(clamp((performance.now() - turn) / SOFT, 0, 1)) : 1;
          if (t < 1) { otx.globalAlpha = t; otx.drawImage(base, 0, 0); otx.globalAlpha = 1; } else otx.drawImage(base, 0, 0);
          const now = cam;
          cam = { x: shot.x, y: shot.y, s: shot.s };
          drawBase();
          cam = now;
          turn = performance.now();
        } else shot = null;
        ask();
      },
      // 이름표가 피할 네모들. 손으로 지도를 옮긴 뒤에는 비워서 이름표가 자리를 바꾸지 않게 한다
      avoid(list) { const n = list || []; if (JSON.stringify(n) !== JSON.stringify(blocks)) { blocks = n; ask(); } },
      // 잇는 선: [{id, x, y, on}]. 비우면 흐려지며 사라진다
      links(list) {
        const was = links ? links.nodes : [];
        if (!list.length) { was.forEach((n) => { n.on = false; }); if (links) ask(); return; }
        links = { t: 0, nodes: list.map((n) => { const o = was.find((w) => w.id === n.id); return Object.assign({ a: o ? o.a : 0 }, n); }) };
        ask();
      },
      here(el) {
        if (here === el) return;
        if (here) here.remove();
        here = el;
        if (el) pins.prepend(el);
        ask();
      },
      // 핀: id마다 요소 하나. x, y는 지도 좌표, w와 h는 이름표의 크기(0이면 겹침을 보지 않는 점), rank는 먼저 보여 줄 차례
      pin(id, el, x, y, o) {
        const p = Object.assign({ w: 0, h: 0, rank: 0, must: false, icon: false }, o);
        const had = els.get(id);
        if (had && had.el === el && had.x === x && had.y === y && had.w === p.w && had.h === p.h && had.rank === p.rank && had.must === p.must && had.icon === p.icon) return;
        if (had && had.el !== el) had.el.remove();
        els.set(id, Object.assign({ el, x, y, t: '', off: false, dot: false, side: '' }, p));
        if (el.parentNode !== pins) pins.appendChild(el);
        sorted = '';
        ask();
      },
      unpin(id) { const e = els.get(id); if (e) { e.el.remove(); els.delete(id); sorted = ''; ask(); } },
      get ids() { return [...els.keys()]; },
      fit, moveTo, zoom,
      get cam() { return Object.assign({}, fly ? fly.to : cam); },
      get edging() { return edging && holding; },
      reduce(v) { reduced = !!v; },
    };
  }

  A.map = { mount, CREDIT: '© OpenStreetMap contributors' };
})(globalThis.Alley = globalThis.Alley || {});
