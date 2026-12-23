/* 홈 화면과 아래 버튼 줄 */
(function (G) {
  'use strict';
  const U = G.util, { h, svg } = U;

  /* 아직 열 수 없는 앱. 누르면 속마음이 나온다. */
  const STUBS = [
    { id: 'contacts', name: '연락처', color: '#5a8dee', glyph: svg('<circle cx="12" cy="9" r="3.6"/><path d="M5 19.5c1-3.4 4-5 7-5s6 1.6 7 5"/>') },
    { id: 'cal', name: '달력', color: '#f3f1ec', fg: '#d9463e', glyph: svg('<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>') },
    { id: 'clock', name: '시계', color: '#2b2d33', glyph: svg('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>') },
    { id: 'bank', name: '새솔은행', color: '#1f7a63', glyph: svg('<path d="M4 10l8-5 8 5M6.5 10v7M10.2 10v7M13.8 10v7M17.5 10v7M4 19.5h16"/>') },
    { id: 'market', name: '도토리장터', color: '#b7773a', glyph: svg('<path d="M6.5 10c0-3 2.4-4.6 5.5-4.6s5.5 1.6 5.5 4.6z" fill="currentColor"/><path d="M7.6 10.4c.2 4.6 1.9 8.2 4.4 8.8 2.5-.6 4.2-4.2 4.4-8.8M12 5.4V3.2"/>') },
    { id: 'web', name: '인터넷', color: '#6c63d9', glyph: svg('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.6 2.4 2.6 13.6 0 16M12 4c-2.6 2.4-2.6 13.6 0 16"/>') },
    { id: 'settings', name: '설정', color: '#8c9098', glyph: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>') },
  ];
  STUBS.forEach((a) => { if (!G.apps.all[a.id]) G.apps.register(Object.assign(a, { stub: true, open() {} })); });

  function icon(id) {
    const a = G.apps.all[id];
    if (!a) return h('span');
    const n = a.badge ? a.badge() : 0;
    return h('button.hm-app', { type: 'button', 'aria-label': a.name, data: { app: id }, on: { click: () => G.apps.open(id) } },
      h('.hm-ic', { style: { background: a.color, color: a.fg || '#fff' }, html: a.glyph }, n ? h('em.badge', n > 99 ? '99+' : String(n)) : null),
      h('span', a.name));
  }

  G.home = {
    mount() {
      const H = G.data.home;
      const grid = h('.hm-grid'), dock = h('.hm-dock');
      const date = h('.hm-date'), clock = h('.hm-clock');
      const view = {
        id: 'home', dark: true,
        el: h('.home', G.lock.wallpaper(H.wall), h('.hm-shade'), H.stamp ? U.filmStamp(H.stamp, '.hm-stamp') : null, h('.hm-top', clock, date), grid, dock),
        onShow: paint,
      };
      function paint() {
        const d = G.clock.now();
        clock.textContent = `${d.getHours()}:${U.pad(d.getMinutes())}`;
        date.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`;
        grid.replaceChildren(...H.grid.map(icon));
        dock.replaceChildren(...H.dock.map(icon));
      }
      G.bus.on('state', () => { if (G.nav.top() === view) paint(); });
      G.bus.on('tick', () => { if (G.nav.top() === view) paint(); });
      G.nav.clear();
      G.nav.push(view);
    },
    navbar() {
      const bar = document.getElementById('navbar');
      bar.replaceChildren(
        h('button', { type: 'button', 'aria-label': '뒤로', html: svg('<path d="M15 5l-7 7 7 7"/>'), on: { click: () => G.nav.back() } }),
        h('button', { type: 'button', 'aria-label': '홈', html: svg('<circle cx="12" cy="12" r="7"/>'), on: { click: () => G.nav.home() } }),
        h('button', { type: 'button', 'aria-label': '수첩', html: svg('<path d="M7 4h10a1.5 1.5 0 0 1 1.5 1.5V20L12 16.5 5.5 20V5.5A1.5 1.5 0 0 1 7 4z"/>'), on: { click: () => G.notebook.toggle() } }));
    },
  };
})(window.G);
