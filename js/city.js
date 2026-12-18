// 건물에 높이를 주어 밤 골목을 그린다. 바닥은 위에서 본 그대로 두고 벽만 위로 세워서, 거리와 범위 원은 지도와 똑같이 맞는다.
// 높이는 건물 넓이로 정한 값이다. 실제 층수가 아니다.
(function (A) {
  const UP = 0.62;         // 높이 1m를 지도에서 몇 m만큼 위로 올려 그릴지
  const FLOOR = 3.3;       // 한 층(m)
  const NEAR = 30;         // 문 연 가게의 건물을 찾는 거리(m)
  const WARM = 62;         // 불빛이 옆 건물에 닿는 거리(m)
  const ROOF = [38, 52, 92];
  const WALL = [23, 33, 64];
  const SIDE = [29, 41, 77];
  const LIGHT = [150, 98, 62];     // 불빛을 받은 벽
  const HOT = [112, 78, 58];       // 문 연 가게의 벽
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (c) => 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';

  // 자리마다 늘 같은 값이 나오는 0~1. 새로 그려도 건물이 달라지지 않는다
  function pick(x, y) { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); }

  function area(p) { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; }

  // 건물 하나: 남쪽을 보는 벽만 남긴다(나머지는 지붕에 가려 보이지 않는다)
  function building(p) {
    const a = area(p);
    const size = Math.abs(a);
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const floors = size < 45 ? 1 : Math.min(6, 2 + Math.floor(Math.sqrt(size) / 14) + Math.floor(pick(x0, y0) * 2));
    const walls = [];
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      const dx = p[j] - p[i];
      const dy = p[j + 1] - p[i + 1];
      const south = a > 0 ? -dx : dx;   // 바깥을 보는 방향의 y
      if (south < 0.4) { if (south <= 0) continue; }
      // 왼쪽에서 오른쪽으로 놓는다
      walls.push(dx > 0 ? [p[i], p[i + 1], p[j], p[j + 1]] : [p[j], p[j + 1], p[i], p[i + 1]]);
    }
    walls.sort((m, n) => (m[1] + m[3]) - (n[1] + n[3]));
    return { p, x0, y0, x1, y1, floors, h: floors * FLOOR * UP, walls, size };
  }
  function inside(b, x, y) {
    let on = false;
    for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) {
      if ((b.p[i + 1] > y) !== (b.p[j + 1] > y) && x < ((b.p[j] - b.p[i]) * (y - b.p[i + 1])) / (b.p[j + 1] - b.p[i + 1]) + b.p[i]) on = !on;
    }
    return on;
  }
  // 역은 길 위에 떠 있는 승강장이라 건물로 세우지 않는다. 아래의 길이 비치게 그리고, 가게의 불도 켜지 않는다
  function prepare(list, stations) {
    const all = (list || []).map(building);
    all.forEach((b) => { b.station = b.size > 1500 && (stations || []).some((q) => inside(b, q.x, q.y)); });
    return all.sort((a, b) => a.y1 - b.y1);
  }

  // 점에서 건물의 벽까지 거리
  function away(b, x, y) {
    if (x < b.x0 - NEAR || x > b.x1 + NEAR || y < b.y0 - NEAR || y > b.y1 + NEAR) return Infinity;
    let d = Infinity;
    for (let i = 0; i < b.p.length; i += 2) {
      const j = (i + 2) % b.p.length;
      const vx = b.p[j] - b.p[i]; const vy = b.p[j + 1] - b.p[i + 1];
      const t = Math.max(0, Math.min(1, ((x - b.p[i]) * vx + (y - b.p[i + 1]) * vy) / (vx * vx + vy * vy || 1)));
      d = Math.min(d, Math.hypot(b.p[i] + vx * t - x, b.p[i + 1] + vy * t - y));
    }
    return d;
  }
  // 문 연 가게마다 불을 켤 건물. 불빛이 보이도록 남쪽 벽이 있는 건물을 먼저 고른다
  function homes(list, lamps) {
    const out = new Map();
    lamps.forEach((g) => {
      let best = null;
      let low = Infinity;
      list.forEach((b) => {
        const d = away(b, g.x, g.y);
        if (d > NEAR || b.station || b.size < 30 || out.has(b)) return;
        const cost = d + (b.y1 > g.y + 6 ? 9 : 0) + (b.size < 70 ? 5 : 0);
        if (cost < low) { low = cost; best = b; }
      });
      if (best) out.set(best, g);
    });
    return out;
  }
  function warmth(x, y, lamps) {
    let t = 0;
    for (const g of lamps) t = Math.max(t, 1 - Math.hypot(g.x - x, g.y - y) / WARM);
    return t * t;
  }

  // c: 지도 좌표(m)로 맞춰진 그림판. v: 보이는 네모(m). s: 1m의 px. lamps: 문 연 가게 자리
  function draw(c, list, v, s, lamps) {
    const px = 1 / s;
    const lit = lamps.length ? homes(list, lamps) : new Map();
    const detail = s > 1.15;
    const seen = list.filter((b) => !b.station && b.x1 > v.x0 && b.x0 < v.x1 && b.y1 > v.y0 && b.y0 - b.h < v.y1);
    list.forEach((b) => {
      if (!b.station) return;
      c.beginPath();
      for (let i = 0; i < b.p.length; i += 2) { if (i) c.lineTo(b.p[i], b.p[i + 1]); else c.moveTo(b.p[i], b.p[i + 1]); }
      c.closePath();
      c.fillStyle = 'rgba(147,161,198,.16)';
      c.fill();
      c.strokeStyle = 'rgba(201,210,234,.5)';
      c.lineWidth = px;
      c.stroke();
    });
    // 바닥에 붙은 그늘
    c.fillStyle = 'rgba(5,9,22,.34)';
    c.beginPath();
    seen.forEach((b) => { for (let i = 0; i < b.p.length; i += 2) { if (i) c.lineTo(b.p[i] + 1.6, b.p[i + 1] + 1.6); else c.moveTo(b.p[i] + 1.6, b.p[i + 1] + 1.6); } c.closePath(); });
    c.fill();
    seen.forEach((b) => {
      const on = lit.has(b);
      for (const w of b.walls) {
        const mx = (w[0] + w[2]) / 2;
        const my = (w[1] + w[3]) / 2;
        const warm = lamps.length ? warmth(mx, my, lamps) : 0;
        const face = mix(w[3] < w[1] ? WALL : SIDE, on ? HOT : LIGHT, on ? 0.62 : warm * 0.55);
        c.fillStyle = rgb(face);
        quad(c, w, 0, 1, 0, b.h);
        c.fill();
        // 옆 건물 벽의 아래쪽이 골목 불빛을 받는다
        if (!on && warm > 0.06) { c.fillStyle = 'rgba(255,184,84,' + (warm * 0.42).toFixed(3) + ')'; quad(c, w, 0, 1, 0, Math.min(b.h, 2.6)); c.fill(); }
        if (detail) windows(c, b, w, s, on);
      }
      // 지붕
      const warm = lamps.length ? warmth((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, lamps) : 0;
      c.beginPath();
      for (let i = 0; i < b.p.length; i += 2) { if (i) c.lineTo(b.p[i], b.p[i + 1] - b.h); else c.moveTo(b.p[i], b.p[i + 1] - b.h); }
      c.closePath();
      c.fillStyle = rgb(mix(ROOF, on ? [64, 72, 112] : LIGHT, on ? 1 : warm * 0.1));
      c.fill();
      if (s > 0.7) {
        c.strokeStyle = on ? 'rgba(255,214,140,.95)' : 'rgba(160,178,224,' + (0.2 + warm * 0.2).toFixed(2) + ')';
        c.lineWidth = (on ? 1.5 : 0.8) * px;
        c.stroke();
      }
    });
  }
  // 벽의 한 조각. a~b는 벽의 가로 비율, lo~hi는 바닥에서의 높이
  function quad(c, w, a, b, lo, hi, keep) {
    const x = (t) => w[0] + (w[2] - w[0]) * t;
    const y = (t) => w[1] + (w[3] - w[1]) * t;
    if (!keep) c.beginPath();
    c.moveTo(x(a), y(a) - lo);
    c.lineTo(x(b), y(b) - lo);
    c.lineTo(x(b), y(b) - hi);
    c.lineTo(x(a), y(a) - hi);
    c.closePath();
  }
  function windows(c, b, w, s, on) {
    const len = Math.hypot(w[2] - w[0], w[3] - w[1]);
    if ((w[2] - w[0]) * s < 9 || len < 4) return;
    const n = Math.max(1, Math.floor(len / 3.4));
    const gap = 1 / n;
    const fh = FLOOR * UP;
    const draw = (from, keep) => {
      c.beginPath();
      for (let f = from; f < b.floors; f += 1) {
        for (let i = 0; i < n; i += 1) {
          const home = pick(w[0] + i * 7.1, w[1] + f * 3.7) > 0.86;
          if (on ? pick(w[0] + i * 3.3, w[1] + f * 9.1) < 0.62 : keep === home) quad(c, w, (i + 0.24) * gap, (i + 0.76) * gap, f * fh + fh * 0.28, f * fh + fh * 0.78, true);
        }
      }
      c.fill();
    };
    if (on) {
      // 문 연 가게의 건물: 1층은 통유리, 위층은 창마다 불
      c.fillStyle = 'rgba(255,200,108,.9)';
      draw(1, true);
      c.fillStyle = '#FFE2A0';
      quad(c, w, 0.05, 0.95, fh * 0.08, fh * 0.86);
      c.fill();
      return;
    }
    c.fillStyle = 'rgba(160,180,232,.15)';
    draw(0, false);
    c.fillStyle = 'rgba(196,212,250,.42)';
    draw(1, true);
  }

  A.city = { prepare, draw, homes, UP };
  if (typeof module !== 'undefined') module.exports = A.city;
})(globalThis.Alley = globalThis.Alley || {});
