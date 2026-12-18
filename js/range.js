// 걸어갈 범위: 큰 −와 + 사이의 값, 그리고 값을 누르면 나오는 직접 넣기 창.
// 넣은 글을 m로 읽고 한도를 보는 일은 read가 맡는다. 범위를 바꾸는 일은 act가 한다.
(function (A) {
  const T = () => A.copy.place;
  const P = () => A.place;
  const METRES = { m: 1, km: 1000 };

  // 글을 m로 읽는다. 한도 밖이거나 수가 아니면 null. 10m 칸에 맞춘다
  function read(text, unit, lo, hi) {
    const t = String(text).trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const m = Math.round(Number((Number(t) * METRES[unit]).toFixed(6)));
    return m >= lo && m <= hi ? Math.round(m / P().SNAP) * P().SNAP : null;
  }
  const write = (m, unit) => String(m / METRES[unit]);

  // 직접 넣기 창. done(반경, 한 번에 바꾸는 크기)
  function sheet(done) {
    const { h, setText, flag, radios, nid } = A.dom;
    const c = T();
    const id = nid('range');
    let unit = 'm';
    let hi = P().R_MIN;
    const limits = () => c.hint(write(P().R_MIN, unit), write(hi, unit), unit);
    function field(label, name) {
      const fid = id + name;
      const input = h('input', { id: fid, class: 'input num', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-describedby': fid + '-hint' });
      const unitText = h('span', { class: 'field-unit', 'aria-hidden': 'true' });
      const hint = h('p', { id: fid + '-hint', class: 'fine', 'aria-live': 'polite' });
      const value = () => read(input.value, unit, P().R_MIN, hi);
      const check = () => {
        const bad = value() === null;
        if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
        flag(hint, 'form-warning', bad);
        setText(hint, limits());
        return !bad;
      };
      input.addEventListener('input', check);
      return { input, value, check, draw(m) { input.value = write(m, unit); setText(unitText, unit); check(); },
        el: h('div', { class: 'field' }, h('label', { for: fid, class: 'field-label', text: label }), h('div', { class: 'field-box' }, input, unitText), hint) };
    }
    const size = field(c.size, '-size');
    const step = field(c.step, '-step');
    const units = radios({ kind: 'seg seg-fill', label: c.unit, options: Object.keys(METRES).map((u) => ({ value: u, text: c.units[u] })), onChange: turn });
    // 단위를 바꿔도 거리는 그대로 둔다. 잘못 넣은 칸은 한도의 처음 값으로 돌아간다
    function turn(u) {
      const now = [size, step].map((f) => f.value() || P().R_MIN);
      unit = u;
      units.set(u);
      [size, step].forEach((f, i) => f.draw(now[i]));
    }
    const close = h('button', { type: 'button', class: 'btn-text' }, A.copy.header.close);
    const form = h('form', { class: 'range-form', novalidate: true }, units.el, size.el, step.el, h('p', { class: 'fine', text: c.grid }),
      h('button', { type: 'submit', class: 'btn btn-main' }, c.apply));
    const el = h('dialog', { class: 'sheet sheet-small', 'aria-labelledby': id },
      h('div', { class: 'sheet-head' }, h('h2', { class: 'h2', id, text: c.title }), close), h('div', { class: 'sheet-body' }, form));
    close.addEventListener('click', () => A.dom.shut(el));
    el.addEventListener('click', (e) => { if (e.target === el) A.dom.shut(el); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const wrong = [size, step].find((f) => !f.check());
      if (wrong) { wrong.input.focus(); return; }
      const to = [size.value(), step.value()];
      A.dom.shut(el);
      done(...to);
    });
    return {
      el,
      open(r, by, max) {
        hi = max;
        unit = 'm';
        units.set(unit);
        size.draw(r);
        step.draw(by);
        A.dom.raise(el);
        size.input.select();
      }
    };
  }

  function control(act) {
    const { h, put, setText, icon } = A.dom;
    const c = T();
    const value = h('span', { class: 'radius-value num' });
    const walk = h('span', { class: 'radius-walk' });
    const button = (kind, label, run) => h('button', { type: 'button', class: 'step-btn', 'aria-label': label, on: { click: run } }, icon(kind));
    const less = button('minus', c.smaller, () => act.smaller());
    const more = button('plus', c.bigger, () => act.bigger());
    let now = [0, 0, 0];
    const ask = sheet(act.range);
    const open = h('button', { type: 'button', class: 'radius-now', on: { click: () => ask.open(...now) } }, value, walk);
    const presets = (c.presets || [150, 300, 500]).map((m) => {
      const b = h('button', {
        type: 'button',
        class: 'preset-pill',
        text: m + 'm',
        on: { click: () => { if (typeof act.range === 'function') act.range(m, now[1] || 50); } }
      });
      return { m, b };
    });
    const presetRow = h('div', { class: 'radius-presets', role: 'group', 'aria-label': c.presetLabel || c.label }, presets.map((p) => p.b));
    return {
      el: h('div', { class: 'radius-wrap' },
        h('div', { class: 'radius', role: 'group', 'aria-label': c.label }, less, open, more, ask.el),
        presetRow),
      set(r, step, max) {
        now = [r, step, max];
        setText(value, c.radius(r));
        put(walk, c.walk(P().minutes(r)));
        open.setAttribute('aria-label', c.open(r));
        less.disabled = r <= step;
        more.disabled = r >= max;
        presets.forEach((p) => {
          p.b.setAttribute('aria-pressed', String(r === p.m));
          p.b.disabled = p.m > max;
        });
      }
    };
  }

  A.range = { read, control };
  if (typeof module !== 'undefined') module.exports = A.range;
})(globalThis.Alley = globalThis.Alley || {});
