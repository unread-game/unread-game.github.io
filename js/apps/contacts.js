/* 연락처. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<circle cx="12" cy="9" r="3.6"/><path d="M5 19.5c1-3.4 4-5 7-5s6 1.6 7 5"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_ADD = svg('<path d="M12 5v14M5 12h14"/>');
  const IC_FIND = svg('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>');
  const IC_CALL = svg('<path d="M6.7 4 8.8 3.8l1.7 4.4-2.1 1.7c1 2.3 3.4 4.7 5.7 5.7l1.7-2.1 4.4 1.7-.2 2.1c-.2 1.9-1.6 3-3.3 2.8C10.1 19.3 4.7 13.9 3.9 7.3 3.7 5.6 4.8 4.2 6.7 4z" fill="currentColor" stroke-width="1.4"/>');

  const person = (c) => (c.who && G.data.people[c.who]) || null;
  const nameOf = (c) => tpl((person(c) || c).name);
  const numOf = (c) => (person(c) || c).num || '';
  function avatar(c, cls) {
    // 톡에도 나오는 사람이면 같은 프로필 색을 쓴다
    const who = c.who || Object.keys(G.data.people).find((k) => G.data.people[k].name === c.name);
    return who ? G.contact.avatar({ who }, cls) : h('.av.ct-av' + (cls || ''), nameOf(c)[0]);
  }
  // 1968-03-08 → 1968년 3월 8일, 09-12 → 9월 12일
  function birth(s) {
    const p = s.split('-').map(Number), d = p.slice(-2);
    return `${p.length > 2 ? `${p[0]}년 ` : ''}${d[0]}월 ${d[1]}일`;
  }
  function clipLabel(c) {
    if (c.birthday) return `${nameOf(c)} · 생일 ${birth(c.birthday)}`;
    return c.memo ? `${nameOf(c)} · ${tpl(c.memo)}` : `${nameOf(c)} ${numOf(c)}`;
  }

  /* ---------- 목록 ---------- */
  function openList() {
    const all = (G.data.contacts || []).slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'ko'));
    const item = (c) => h('button.ml-item.ct-item', { type: 'button', data: { contact: c.id }, on: { click: () => openDetail(c) } },
      avatar(c), h('.ml-main', h('.ml-top', h('b', nameOf(c))), h('.ml-bot', h('span', numOf(c)))));
    const part = (title, cs) => (cs.length ? [h('.ml-sec', title), cs.map(item)] : null);
    const list = h('.ml-list',
      h('button.ct-find', { type: 'button', on: { click: () => G.ui.mono('몇 명 되지도 않는다. 그냥 훑어보면 된다.') } }, h('i', { html: IC_FIND }), '이름, 번호 검색'),
      part('즐겨찾기', all.filter((c) => c.star)), part('전체', all.filter((c) => !c.star)));
    G.nav.push({
      id: 'contacts',
      el: h('.app.a2', h('.app-head', h('h1', '연락처'),
        h('button.ic-btn.ct-add', { type: 'button', 'aria-label': '연락처 추가', html: IC_ADD, on: { click: () => G.ui.mono('지우 연락처에 내가 뭘 더할 건 없다.') } })), list),
      onShow() { list.querySelectorAll('[data-contact]').forEach((el) => el.classList.toggle('clipped', G.clip.has('contact', el.dataset.contact))); },
    });
  }

  /* ---------- 상세 ---------- */
  function openDetail(c) {
    const btn = h('button.clip-btn', { type: 'button' }), num = numOf(c);
    const has = () => G.clip.has('contact', c.id);
    const paint = () => { btn.textContent = has() ? '담음' : '수첩에 담기'; btn.classList.toggle('is-on', has()); btn.setAttribute('aria-pressed', String(has())); };
    btn.addEventListener('click', () => {
      if (has()) { G.clip.remove('contact', c.id); G.ui.toast('수첩에서 뺐다'); }
      else { G.clip.add({ k: 'contact', id: c.id, label: clipLabel(c), src: '연락처' }); G.ui.toast('수첩에 담았다'); }
      paint();
    });
    const dial = () => G.ui.mono((G.data.onCall && G.data.onCall(num)) || '지금 걸 번호는 아니다.');
    const row = (k, v) => (v ? h('.ct-row', h('span', k), h('p', v)) : null);
    G.nav.push({
      id: 'contact:' + c.id,
      el: h('.app.a2',
        h('.app-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), btn),
        h('.ph-body.scroll',
          h('.ph-top', avatar(c, '.av-big'), h('h2', nameOf(c)), h('p', num),
            h('button.ph-dial', { type: 'button', on: { click: dial } }, h('i', { html: IC_CALL }), '전화 걸기')),
          c.birthday || c.memo ? h('.ct-card', row('생일', c.birthday && birth(c.birthday)), row('메모', tpl(c.memo))) : null)),
      onShow() { paint(); G.store.see('contact:' + c.id); },
    });
  }

  const app = { id: 'contacts', name: '연락처', color: '#5a8dee', glyph: GLYPH, from: 2, badge: () => 0, open: openList };
  G.appsLater = G.appsLater || [];
  G.appsLater.push(app);
  G.apps.register(app);
})(window.G);
