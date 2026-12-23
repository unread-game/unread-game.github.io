/* 전화 화면. 걸려 오는 전화를 받고, 자막처럼 말이 오간다. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const HANDSET = svg('<path d="M6.7 4 8.8 3.8l1.7 4.4-2.1 1.7c1 2.3 3.4 4.7 5.7 5.7l1.7-2.1 4.4 1.7-.2 2.1c-.2 1.9-1.6 3-3.3 2.8C10.1 19.3 4.7 13.9 3.9 7.3 3.7 5.6 4.8 4.2 6.7 4z" fill="currentColor" stroke="none"/>');
  const layer = () => document.getElementById('overlays');

  /* 기다리되, 화면을 누르면 바로 넘어간다 */
  function pause(el, ms) {
    return new Promise((res) => {
      if (G.speed === 0) return res();
      let done = false;
      const fin = () => { if (done) return; done = true; clearTimeout(t); el.removeEventListener('click', fin); res(); };
      const t = setTimeout(fin, ms * (G.speed == null ? 1 : G.speed));
      el.addEventListener('click', fin);
    });
  }

  function build(o) {
    const status = h('.call-status', '전화 오는 중'), lines = h('.call-lines'), foot = h('.call-foot');
    const el = h('.call', h('.call-top', h('.call-av', { html: HANDSET }), h('.call-name', tpl(o.name || o.num)), o.name ? h('.call-num', o.num) : h('.call-num', o.tag || '저장 안 된 번호'), status), lines, foot);
    let sec = 0, timer = null;
    const ctl = {
      el,
      start() {
        el.classList.add('is-on');
        status.textContent = '00:00';
        timer = setInterval(() => { sec += 1; status.textContent = `${U.pad(Math.floor(sec / 60))}:${U.pad(sec % 60)}`; }, 1000);
      },
      /* who: 'them' 상대, 'me' 나, 'note' 소리·상황 */
      async say(who, text, ms) {
        const line = h('.call-line.' + who, tpl(text));
        lines.appendChild(line);
        lines.scrollTop = lines.scrollHeight;
        await pause(el, ms != null ? ms : Math.min(4200, 900 + String(text).length * 85));
        line.classList.add('past');
      },
      silence(ms) { return pause(el, ms); },
      choose(opts, title) {
        return new Promise((res) => {
          foot.replaceChildren(h('.call-pick', title ? h('.call-pick-h', tpl(title)) : null,
            opts.map((t, i) => h('button.call-opt', { type: 'button', on: { click: async (e) => { e.stopPropagation(); foot.replaceChildren(); await ctl.say('me', t, 700); res(i); } } }, tpl(t)))));
        });
      },
      async end(text) {
        clearInterval(timer);
        if (G.sfx) { G.sfx.ring(false); G.sfx.play('no'); }
        status.textContent = text || '통화 종료';
        el.classList.add('is-end');
        await U.wait(1500);
        el.classList.add('out');
        await U.wait(260);
        el.remove();
      },
    };
    return { el, foot, ctl };
  }

  G.call = {
    /* 걸려 오는 전화. 받으면 조작기(ctl)를 돌려준다 */
    incoming(o) {
      return new Promise((res) => {
        const { el, foot, ctl } = build(o);
        const accept = () => { G.sfx && G.sfx.ring(false); foot.replaceChildren(); ctl.start(); res(ctl); };
        const decline = () => G.ui.mono(o.declineLine || '…받아야 한다.');
        foot.replaceChildren(h('.call-btns',
          h('button.call-btn.is-no', { type: 'button', 'aria-label': '거절', on: { click: decline } }, h('i', { html: HANDSET }), h('span', '거절')),
          h('button.call-btn.is-yes', { type: 'button', 'aria-label': '받기', on: { click: accept } }, h('i', { html: HANDSET }), h('span', '받기'))));
        if (G.ui.dismiss) G.ui.dismiss();
        layer().appendChild(el);
        G.bus.emit('call:ring', o.num);
      });
    },
    /* 내가 거는 전화: 연결음만 가고 끝난다 */
    async outgoing(o) {
      const { el, ctl } = build(o);
      layer().appendChild(el);
      el.classList.add('is-on');
      el.querySelector('.call-status').textContent = '연결 중…';
      for (const l of o.lines || []) await ctl.say('note', l);
      await ctl.end(o.endText || '통화 종료');
    },
  };
})(window.G);
