/* 잠금화면. 배경 사진의 날짜 도장이 비밀번호 단서다. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl } = U;
  let root = null, pad = null;

  function photo(id) {
    const p = G.data.photos.find((x) => x.id === id) || {};
    const img = h('img.wall-img', { src: p.real || p.src, alt: '' });
    img.addEventListener('error', () => { if (p.src && img.getAttribute('src') !== p.src) img.src = p.src; });
    return img;
  }

  G.lock = {
    wallpaper: photo,
    isUp: () => !!root,
    show() {
      if (root) return;
      const L = G.data.lock, now = G.clock.now();
      const clock = h('.lock-clock', `${now.getHours()}:${U.pad(now.getMinutes())}`);
      const cards = h('.lock-cards', L.notis.map((n) =>
        h('button.lock-card', { type: 'button', on: { click: (e) => { e.stopPropagation(); G.ui.mono('잠금을 풀어야 볼 수 있다.'); } } },
          h('.lock-card-ic', { style: { background: n.color }, html: (G.apps.all[n.app] || {}).glyph || '' }),
          h('.lock-card-tx', h('.lock-card-top', h('b', tpl(n.title)), h('time', n.time)), h('span', tpl(n.text))))),
        L.more ? h('.lock-more', L.more) : null);

      pad = G.ui.keypad({ len: 6, dark: true, async onDone(code) {
        if (code === L.code) { unlock(); return true; }
        const n = (G.store.s.fails.lock = (G.store.s.fails.lock || 0) + 1);
        G.store.save();
        if (n === 2) G.ui.mono(L.hints[0]);
        else if (n === 4) G.ui.mono(L.hints[1]);
        else if (n >= 6 && n % 2 === 0) G.ui.mono(L.hints[2]);
        return false;
      } });
      const sheet = h('.lock-sheet', { on: { click: (e) => e.stopPropagation() } },
        h('.lock-sheet-t', '비밀번호 입력'), pad.el,
        h('button.lock-cancel', { type: 'button', on: { click: closePad } }, '취소'));

      const info = h('button.lock-info', { type: 'button', on: { click: (e) => { e.stopPropagation(); openInfo(); } } }, '긴급 정보');
      root = h('#lock.lock', { on: { click: openPad } },
        photo(L.wall), h('.lock-shade'),
        h('.lock-top', h('.lock-date', `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일`), clock),
        cards,
        U.filmStamp(L.stamp, '.lock-stamp'),
        h('.lock-bottom', info, h('.lock-tap', '화면을 누르면 잠금 해제')),
        sheet);
      document.getElementById('overlays').appendChild(root);
      document.getElementById('navbar').classList.add('is-off');
      document.getElementById('screen').classList.add('st-dark');
    },
  };

  function openPad() {
    if (!root || root.classList.contains('is-pad')) return;
    root.classList.add('is-pad');
    pad.reset();
    pad.focus();
  }
  function closePad() {
    if (!root) return;
    root.classList.remove('is-pad');
    pad.blur();
  }
  function openInfo() {
    const L = G.data.lock;
    const box = h('.lock-infobox', { on: { click: (e) => e.stopPropagation() } },
      h('h3', '긴급 정보'),
      L.info.map((r) => h('.lock-inforow', h('span', r[0]), h('b', tpl(r[1])))),
      h('button', { type: 'button', on: { click: () => box.remove() } }, '닫기'));
    root.appendChild(box);
    G.ui.monoOnce('lockinfo', L.infoMono);
  }
  function unlock() {
    const el = root;
    pad.blur();
    root = null;
    el.classList.add('is-open');
    setTimeout(() => el.remove(), 420);
    document.getElementById('navbar').classList.remove('is-off');
    G.nav.theme();
    G.store.flag('unlocked', 1);
    G.bus.emit('unlock');
  }
})(window.G);
