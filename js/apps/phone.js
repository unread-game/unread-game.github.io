/* 전화. 최근 기록과 번호별 상세. */
(function (G) {
  'use strict';
  const U = G.util, { h, svg } = U;
  const HANDSET = '<path d="M6.7 4 8.8 3.8l1.7 4.4-2.1 1.7c1 2.3 3.4 4.7 5.7 5.7l1.7-2.1 4.4 1.7-.2 2.1c-.2 1.9-1.6 3-3.3 2.8C10.1 19.3 4.7 13.9 3.9 7.3 3.7 5.6 4.8 4.2 6.7 4z" fill="currentColor" stroke-width="1.4"/>';
  const GLYPH = svg(HANDSET);
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_DIR = {
    out: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
    in: svg('<path d="M17 7 7 17M15 17H7V9"/>'),
    miss: svg('<path d="M3.5 8l7 7L20 5.5M14 5.5h6v6"/>'),
  };
  const DIR = { out: '발신', in: '수신', miss: '부재중' };

  const calls = () => (G.data.calls || []).filter(G.vis).slice().sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0));
  const dirIcon = (c) => h('i.ph-dir', { cls: 'is-' + c.dir, html: IC_DIR[c.dir] });
  // 부재중 / 발신 · 6분 12초 / 발신 · 연결 안 됨
  const what = (c) => (c.dir === 'miss' ? DIR.miss : `${DIR[c.dir]} · ${U.dur(c.dur) || '연결 안 됨'}`);
  function clipLabel(c) {
    const len = c.dur >= 60 ? `${Math.floor(c.dur / 60)}분` : U.dur(c.dur) || '연결 안 됨';
    return `${G.contact.name(c)} · ${c.dir === 'miss' ? DIR.miss : `${DIR[c.dir]} ${len}`}`;
  }

  /* ---------- 최근 기록 ---------- */
  function openList() {
    const C = G.contact, list = h('.ml-list');
    const groups = [];
    calls().forEach((c) => {
      const g = groups[groups.length - 1];
      if (g && g.c.num === c.num && g.c.dir === c.dir && U.day(g.c.t) === U.day(c.t)) { g.n += 1; g.sum += c.dur || 0; }
      else groups.push({ c, n: 1, sum: c.dur || 0 });
    });
    list.append(...(groups.length ? groups.map(({ c, n, sum }) =>
      h('button.ml-item.ph-item' + (c.dir === 'miss' ? '.is-miss' : ''), { type: 'button', data: { call: c.id }, on: { click: () => openDetail(c) } },
        C.avatar(c),
        h('.ml-main', h('.ml-top', h('b', C.name(c)), n > 1 ? h('i', `(${n})`) : null, h('time', U.when(c.t))),
          h('.ml-bot', dirIcon(c), h('span', what(n > 1 ? { dir: c.dir, dur: sum } : c)), C.tag(c))))) : [h('.a2-empty', '통화 기록이 없습니다')]));
    G.nav.push({ id: 'phone', el: h('.app.a2', h('.app-head', h('h1', '최근 기록')), list) });
  }

  /* ---------- 번호별 상세 ---------- */
  function openDetail(x) {
    const C = G.contact, saved = C.person(x);
    const list = h('.ph-list');
    let day = '';
    calls().filter((c) => c.num === x.num).forEach((c) => {
      if (U.day(c.t) !== day) { day = U.day(c.t); list.appendChild(h('.ph-day', U.dateMid(c.t))); }
      const row = h('button.ph-row' + (c.dir === 'miss' ? '.is-miss' : ''), { type: 'button', data: { clip: 1, id: c.id } }, dirIcon(c), h('span', what(c)), h('time', U.time(c.t)));
      row.addEventListener('click', () => G.ui.offerClip({ k: 'call', id: c.id, label: clipLabel(c), src: `통화 기록 · ${U.dateMid(c.t)} ${U.time(c.t)}` }, row));
      list.appendChild(row);
    });
    const dial = () => { const lines = G.data.onCall && G.data.onCall(x.num); if (lines) G.ui.mono(lines); };
    G.nav.push({
      id: 'call:' + x.num,
      el: h('.app.a2',
        h('.app-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } })),
        h('.ph-body.scroll',
          h('.ph-top', C.avatar(x, '.av-big'), h('h2', C.name(x)), saved ? h('p', x.num) : C.tag(x),
            h('button.ph-dial', { type: 'button', on: { click: dial } }, h('i', { html: GLYPH }), '전화 걸기')),
          list)),
      onShow() {
        list.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('call', el.dataset.id)));
        G.store.see('call:' + x.num);
      },
    });
  }

  G.apps.register({
    id: 'phone', name: '전화', color: '#3a9d6c', glyph: GLYPH, open: openList,
    badge: () => (G.store.s.seen['app:phone'] ? 0 : (G.data.calls || []).filter((c) => G.vis(c) && c.fresh && c.dir === 'miss').length),
  });
})(window.G);
