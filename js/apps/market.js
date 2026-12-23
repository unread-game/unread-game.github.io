/* 도토리장터. 지우의 판매 내역과 거래 채팅. 은행 인증이 풀려야 열린다. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<path d="M6.5 10c0-3 2.4-4.6 5.5-4.6s5.5 1.6 5.5 4.6z" fill="currentColor"/><path d="M7.6 10.4c.2 4.6 1.9 8.2 4.4 8.8 2.5-.6 4.2-4.2 4.4-8.8M12 5.4V3.2"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_SEND = svg('<path d="M5 12h13M13 6l6 6-6 6"/>');

  const won = (n) => `${n.toLocaleString('ko-KR')}원`;
  const head = (title, extra) => h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), h('.mr-title', h('b', title)), extra);
  // 파일이 없으면 뒤의 회색 바탕만 보인다
  function picture(id, alt) {
    const img = h('img', { alt, draggable: 'false', decoding: 'async' });
    img.addEventListener('error', () => img.classList.add('broken'));
    img.src = G.data.imgSrc(id);
    return img;
  }

  function open() {
    if (!G.store.s.flags['open:bank']) {
      G.ui.mono(['도토리장터. 로그인이 풀려 있다.', '\'새솔은행 간편인증으로 로그인\'. …은행 앱부터 열어야 한다.']);
      return;
    }
    openList();
  }

  /* ---------- 판매 내역 ---------- */
  function openList() {
    const M = G.data.market, items = M.items.slice().sort((a, b) => (a.t < b.t ? 1 : -1));
    const list = h('.mk-list', items.map((it) =>
      h('button.mk-item', { type: 'button', data: { item: it.id }, on: { click: () => openItem(it) } },
        h('.mk-th', picture(it.imgs[0], '')),
        h('.mk-main', h('b', tpl(it.title)), h('time', U.dateMid(it.t)),
          h('.mk-pr', h('em', it.status), h('strong', won(it.price)))))));
    G.nav.push({
      id: 'market',
      el: h('.app.a2', h('.app-head', h('h1', '도토리장터')),
        h('.mk-body.scroll',
          h('.mk-me', h('.av.mk-av', { html: GLYPH }),
            h('.mk-who', h('b', tpl(M.nick)), h('span', M.region)),
            h('.mk-temp', h('span', '매너온도 ', h('b', `${M.temp}℃`)), h('i', h('u', { style: { width: `${M.temp}%` } })))),
          h('.mk-tab', h('b', '판매 내역'), h('span', String(items.length))),
          list)),
      onShow() { list.querySelectorAll('[data-item]').forEach((el) => el.classList.toggle('clipped', G.clip.has('mkt', el.dataset.item))); },
    });
  }

  /* ---------- 판매 글 ---------- */
  function photos(it) {
    const n = it.imgs.length, title = tpl(it.title);
    if (n < 2) return h('.mk-photos', h('.mk-strip', h('.mk-ph', picture(it.imgs[0], title))));
    const count = h('.mk-count', `1 / ${n}`);
    const at = () => Math.round(strip.scrollLeft / strip.clientWidth);
    // 옆으로 밀거나, 눌러서 다음 사진으로
    const next = () => strip.scrollTo({ left: ((at() + 1) % n) * strip.clientWidth, behavior: 'smooth' });
    const strip = h('.mk-strip', { on: { scroll: () => { count.textContent = `${at() + 1} / ${n}`; } } },
      it.imgs.map((id, i) => h('button.mk-ph', { type: 'button', 'aria-label': `사진 ${i + 1}, 다음 사진 보기`, on: { click: next } }, picture(id, title))));
    return h('.mk-photos', strip, count);
  }

  function chat(it) {
    const buyer = tpl(it.buyer);
    let prev = '';
    return it.chat.map(([who, text, id]) => {
      const mine = who === 'me', first = who !== prev;
      prev = who;
      const t = tpl(text);
      // 전화번호는 폰이 알아서 밑줄을 긋는다
      const parts = t.split(/(01\d-\d{4}-\d{4})/).map((s, i) => (i % 2 ? h('u', s) : s));
      const bub = h(id ? 'button.bub' : 'div.bub', id ? { type: 'button', data: { clip: 1, id } } : null, parts);
      if (id) bub.addEventListener('click', () => {
        G.store.see('mkt:' + id);
        G.ui.offerClip({ k: 'mkt', id, label: t, src: `도토리장터 · 거래 채팅 · ${buyer}` }, bub);
      });
      return h('.msg' + (mine ? '.out' : '.in') + (first ? '.first' : ''),
        mine ? null : first ? h('.av.mk-buyer', buyer[0]) : h('.av-gap'),
        h('.mc', h('.row', bub)));
    });
  }

  function openItem(it) {
    const title = tpl(it.title), btn = h('button.clip-btn', { type: 'button' });
    const has = () => G.clip.has('mkt', it.id);
    const paint = () => { btn.textContent = has() ? '담음' : '수첩에 담기'; btn.classList.toggle('is-on', has()); btn.setAttribute('aria-pressed', String(has())); };
    btn.addEventListener('click', () => {
      if (has()) { G.clip.remove('mkt', it.id); G.ui.toast('수첩에서 뺐다'); }
      else { G.clip.add({ k: 'mkt', id: it.id, label: `${title} ${won(it.price)} · ${it.status}`, src: '도토리장터 · 판매 내역' }); G.ui.toast('수첩에 담았다'); }
      paint();
    });
    const room = h('.mk-chat', chat(it));
    G.nav.push({
      id: 'market:' + it.id,
      el: h('.app.a2', head('판매 글', btn),
        h('.mk-view.scroll', photos(it),
          h('.mk-post',
            h('em', it.status), h('h2', title), h('.mk-price', won(it.price)),
            h('.mk-dates', `${U.dateMid(it.t)} ${U.time(it.t)} 올림`, h('br'), `${U.dateMid(it.soldT)} ${U.time(it.soldT)} 거래완료`),
            h('.mk-text', tpl(it.body)),
            h('.mk-stat', `조회 ${it.views} · 관심 ${it.likes}`)),
          h('.mk-sec', `거래 채팅 · ${tpl(it.buyer)}`), room,
          h('button.mr-input.mk-input', { type: 'button', on: { click: () => G.ui.mono('이미 끝난 거래다. 지우인 척 말을 걸 수는 없다.') } }, h('span', '메시지 입력'), h('i', { html: IC_SEND })))),
      onShow() {
        paint();
        room.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('mkt', el.dataset.id)));
        G.store.see('mkt:' + it.id);
      },
    });
  }

  const app = { id: 'market', name: '도토리장터', color: '#b7773a', glyph: GLYPH, from: 2, badge: () => 0, open };
  G.appsLater = G.appsLater || [];
  G.appsLater.push(app);
  G.apps.register(app);
})(window.G);
