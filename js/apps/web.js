/* 인터넷. 최근 검색 기록만 볼 수 있다. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.6 2.4 2.6 13.6 0 16M12 4c-2.6 2.4-2.6 13.6 0 16"/>');
  const IC_FIND = svg('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>');
  const IC_PAST = svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.7M4.5 4.5v4.2h4.2M12 8v4.3l2.8 1.7"/>');

  function row(x) {
    const q = tpl(x.q), when = `${U.dateMid(x.t)} ${U.time(x.t)}`;
    const el = h('button.wb-row', { type: 'button', data: { clip: 1, id: x.id } },
      h('i', { html: IC_PAST }), h('.wb-tx', h('b', q), h('time', when)));
    el.addEventListener('click', () => {
      G.store.see('web:' + x.id);
      G.ui.offerClip({ k: 'web', id: x.id, label: `검색: ${q}`, src: `인터넷 · ${when}` }, el);
    });
    return el;
  }

  function open() {
    const items = (G.data.web || []).slice().sort((a, b) => (a.t < b.t ? 1 : -1));
    const list = h('.wb-list', items.map(row));
    G.nav.push({
      id: 'web',
      el: h('.app.a2',
        h('.wb-bar',
          h('button.wb-find', { type: 'button', on: { click: () => G.ui.mono('찾을 게 있으면 내 폰으로 찾자. 지우 기록에 섞이면 안 된다.') } }, h('i', { html: IC_FIND }), '검색어 또는 주소 입력'),
          h('button.wb-tabs', { type: 'button', 'aria-label': '열린 탭 1개', on: { click: () => G.ui.mono('열린 창은 이것 하나뿐이다.') } }, '1')),
        h('.wb-body.scroll', h('.ml-sec', '최근 검색'), list, h('p.wb-foot', '이 기기에서 검색한 기록만 표시됩니다', h('br'), '(2026년 11월 8일부터)'))),
      onShow() { list.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('web', el.dataset.id))); },
    });
  }

  const app = { id: 'web', name: '인터넷', color: '#6c63d9', glyph: GLYPH, from: 2, badge: () => 0, open };
  G.appsLater = G.appsLater || [];
  G.appsLater.push(app);
  G.apps.register(app);
})(window.G);
