// 발표할 때만 쓰는 숫자 키. 주소에 ?present=1이 있을 때만 켜진다.
// 따로 만든 장면이 아니라, 화면의 단추가 부르는 함수를 같은 순서로 부른다.
(function (A) {
  const on = (search) => /[?&]present=1(&|$)/.test(search || '');

  // do: { act, judged(), openQr() }
  function keysOf(d) {
    const unlit = () => { d.act.restart(); d.act.judge(); };
    const lit = () => { d.act.restart(); d.act.pledge('A'); d.act.judge(); };
    return {
      1: () => d.act.restart(),
      2: unlit,
      3: lit,
      4: () => { d.act.restart(); d.act.together(); d.openQr(); },
      5: () => { if (!d.judged()) lit(); d.act.report(); },
      6: () => { lit(); d.act.other(); },
      '+': () => { if (typeof d.act.demoPlus === 'function') d.act.demoPlus(); },
      '=': () => { if (typeof d.act.demoPlus === 'function') d.act.demoPlus(); }
    };
  }

  function mount(d) {
    const keys = keysOf(d);
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
      if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
    });
  }

  A.present = { on, keysOf, mount };
  if (typeof module !== 'undefined') module.exports = A.present;
})(globalThis.Alley = globalThis.Alley || {});
