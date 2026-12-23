/* 메모. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<path d="M7 3.5h7.5L19 8v9.5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-12a2 2 0 0 1 2-2z" fill="currentColor" stroke="none"/><path d="M8.5 11h7M8.5 15h4.5" stroke="#d99a1c" stroke-width="1.8"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_PIN = svg('<path d="M8.5 3.5h7l-1 6 3 3.5h-11l3-3.5z" fill="currentColor"/><path d="M12 13v7.5"/>');

  const lines = (m) => tpl(m.body || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const title = (m) => tpl(m.title || '') || lines(m)[0] || '새 메모';
  const preview = (m) => lines(m).slice(m.title ? 0 : 1).join(' ');
  // 올해가 아니면 연도까지 쓴다
  const day = (t) => (U.date(t).getFullYear() === G.clock.now().getFullYear() ? U.dateMid(t) : U.dateLong(t));

  function openList() {
    const memos = (G.data.memos || []).filter(G.vis).slice().sort((a, b) => !!b.pin - !!a.pin || (a.t < b.t ? 1 : -1));
    const list = h('.mm-list.scroll', memos.length ? memos.map((m) => {
      const p = preview(m);
      return h('button.mm-card', { type: 'button', data: { memo: m.id }, on: { click: () => openMemo(m) } },
        h('.mm-t', h('b', title(m)), m.pin ? h('i.mm-pin', { role: 'img', 'aria-label': '고정됨', html: IC_PIN }) : null),
        p ? h('.mm-p', p) : null,
        h('time', U.when(m.t)));
    }) : h('.a2-empty', '메모가 없습니다'));
    G.nav.push({ id: 'memo', el: h('.app', h('.app-head', h('h1', '메모'), h('.app-head-sub', `${memos.length}개`)), list) });
  }

  function openMemo(m) {
    const btn = h('button.clip-btn', { type: 'button' });
    const has = () => G.clip.has('memo', m.id);
    const paint = () => { btn.textContent = has() ? '담음' : '수첩에 담기'; btn.classList.toggle('is-on', has()); btn.setAttribute('aria-pressed', String(has())); };
    btn.addEventListener('click', () => {
      if (has()) { G.clip.remove('memo', m.id); G.ui.toast('수첩에서 뺐다'); }
      else { G.clip.add({ k: 'memo', id: m.id, label: title(m), src: `메모 · ${day(m.t)}` }); G.ui.toast('수첩에 담았다'); }
      paint();
    });
    G.nav.push({
      id: 'memo:' + m.id,
      el: h('.app.a2',
        h('.app-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), btn),
        h('.mm-view.scroll', h('time', `${U.dateLong(m.t)} ${U.time(m.t)}`), m.title ? h('h2', tpl(m.title)) : null, h('.mm-body', tpl(m.body || '')))),
      onShow() { paint(); G.store.see('memo:' + m.id); },
    });
  }

  G.apps.register({ id: 'memo', name: '메모', color: '#d99a1c', glyph: GLYPH, badge: () => 0, open: openList });
})(window.G);
