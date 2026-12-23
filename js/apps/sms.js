/* 문자. 읽기 전용. 연락처 표시(G.contact)는 전화 앱도 함께 쓴다. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<rect x="3" y="5" width="18" height="14" rx="3.4" fill="currentColor" stroke="none"/><path d="M6.8 9.2l5.2 4 5.2-4" stroke="#3f86c9" stroke-width="1.9"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_SEND = svg('<path d="M5 12h13M13 6l6 6-6 6"/>');
  const IC_PERSON = svg('<circle cx="12" cy="8.6" r="3.8" fill="currentColor" stroke="none"/><path d="M4.6 20c.4-4 3.4-6.2 7.4-6.2s7 2.2 7.4 6.2z" fill="currentColor" stroke="none"/>');

  /* ---------- 연락처 표시: x = { num, who } ---------- */
  const C = (G.contact = {
    person: (x) => (x.who && G.data.people[x.who]) || null,
    name(x) { const p = C.person(x); return tpl(p ? p.name : x.num); },
    tag: (x) => (C.person(x) ? null : h('span.unsaved', '저장 안 된 번호')),
    avatar(x, cls) {
      const p = C.person(x);
      if (!p) return h('.av.av-none' + (cls || ''), { html: IC_PERSON });
      return h('.av' + (cls || ''), { style: { background: `linear-gradient(140deg,hsl(${p.hue} 62% 66%),hsl(${(p.hue + 28) % 360} 58% 52%))` } }, tpl(p.av || ''));
    },
  });

  /* 지금 보이는 문자만: 장(ch)이나 표시(need)가 붙은 것은 때가 되어야 나온다. 플레이 중에 보낸 것은 뒤에 붙는다. */
  const msgsOf = (th) => th.msgs.filter(G.vis).concat((G.store.s.smsLive[th.id] || []).map((m, i) => ({ id: `${th.id}-L${i + 1}`, t: m.t, in: false, x: m.x, live: true })));
  const pendingFor = (th) => { const p = G.store.s.smsPending; return p && p.th === th.id ? p : null; };
  const threads = () => (G.data.sms || []).filter((th) => G.vis(th) && (msgsOf(th).length || pendingFor(th)));
  const lastMsg = (th) => { const a = msgsOf(th); return a[a.length - 1]; };
  const unread = (th) => { const n = G.store.s.smsNew[th.id]; return n != null ? n : G.store.s.seen['sms:' + th.id] ? 0 : th.unread || 0; };
  const total = () => threads().reduce((a, th) => a + unread(th), 0);
  const byId = (id) => (G.data.sms || []).find((t) => t.id === id);

  /* ---------- 목록 ---------- */
  function openList() {
    const list = h('.ml-list');
    let off = null;
    const item = (th) => {
      const m = lastMsg(th), n = unread(th);
      return h('button.ml-item' + (n ? '.is-new' : ''), { type: 'button', data: { sms: th.id }, on: { click: () => openThread(th) } },
        C.avatar(th),
        h('.ml-main', h('.ml-top', h('b', C.name(th)), C.tag(th), h('time', m ? U.when(m.t) : '')),
          h('.ml-bot', h('span', m ? tpl(m.x).replace(/\s*\n\s*/g, ' ') : pendingFor(th) ? '새 문자 쓰기' : ''), n ? h('em.badge', n > 99 ? '99+' : String(n)) : null)));
    };
    const key = (th) => (lastMsg(th) || { t: pendingFor(th) ? '9999' : '' }).t;
    const paint = () => {
      const all = threads().slice().sort((a, b) => (key(a) < key(b) ? 1 : -1));
      list.replaceChildren(...(all.length ? all.map(item) : [h('.a2-empty', '문자가 없습니다')]));
    };
    G.nav.push({
      id: 'sms', el: h('.app.a2', h('.app-head', h('h1', '문자')), list),
      onShow() { paint(); if (!off) off = G.bus.on('state', paint); },
      onLeave() { if (off) off(); off = null; },
    });
  }

  /* ---------- 대화 ---------- */
  let cur = null;
  function openThread(th) {
    const body = h('.mr-body'), foot = h('.mr-foot');
    const saved = C.person(th);
    function paint(stick) {
      const near = stick || body.scrollHeight - body.scrollTop - body.clientHeight < 120;
      const all = msgsOf(th);
      let prev = null, day = '';
      body.replaceChildren();
      all.forEach((m, i) => {
        if (U.day(m.t) !== day) { day = U.day(m.t); prev = null; body.appendChild(h('.mr-day', U.dateLong(m.t))); }
        const next = all[i + 1];
        const same = (a, b) => !!a && !!b && !!a.in === !!b.in && a.t === b.t;
        const bub = h('button.bub', { type: 'button', data: { clip: 1, id: m.id } }, tpl(m.x));
        bub.addEventListener('click', () => G.ui.offerClip({ k: 'sms', id: m.id, label: m.x, src: `문자 · ${C.name(th)} · ${U.dateMid(m.t)} ${U.time(m.t)}` }, bub));
        body.appendChild(h('.msg' + (m.in ? '.in' : '.out') + (same(prev, m) ? '' : '.first'), h('.mc', h('.row', bub, h('.meta', same(m, next) ? null : h('time', U.time(m.t)))))));
        prev = m;
      });
      body.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('sms', el.dataset.id)));
      const p = pendingFor(th);
      if (p) {
        foot.replaceChildren(h('.mr-pick', h('.mr-pick-h', tpl(p.title || '보낼 문자를 고른다')),
          p.opts.map((o, i) => h('button.mr-opt', { type: 'button', on: { click: () => pick(i) } }, tpl(o)))));
      } else {
        foot.replaceChildren(h('button.mr-input', { type: 'button', on: { click: () => G.ui.mono(th.noReply || '지우인 척 답할 수는 없다.') } }, h('span', '문자 입력'), h('i', { html: IC_SEND })));
      }
      if (near) body.scrollTop = body.scrollHeight;
    }
    const view = {
      id: 'sms:' + th.id,
      el: h('.app.room.sms-room',
        h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }),
          h('.mr-title', h('b', C.name(th)), saved ? h('span', th.num) : C.tag(th))),
        body, foot),
      onShow() {
        cur = { th, view, paint };
        paint(true);
        G.store.see('sms:' + th.id);
        if (G.store.s.smsNew[th.id]) { G.store.s.smsNew[th.id] = 0; G.store.save(); G.bus.emit('state'); }
        G.bus.emit('sms:open', th.id);
      },
      onLeave() { if (cur && cur.view === view) cur = null; },
    };
    G.nav.push(view);
    requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
  }

  /* ---------- 이야기가 쓰는 것 ---------- */
  let pickRes = null;
  function pick(i) {
    const s = G.store.s, p = s.smsPending, r = pickRes;
    if (!p) return;
    pickRes = null;
    (s.smsLive[p.th] = s.smsLive[p.th] || []).push({ t: G.clock.str(), x: tpl(p.opts[i]) });
    s.smsPending = null;
    G.store.save();
    if (cur && cur.th.id === p.th) cur.paint(true);
    G.bus.emit('state');
    if (r) r(i);
  }
  // 고르던 중에 껐다 켜면 장면이 처음부터 다시 묻는다. 남아 있던 선택지는 지운다
  G.bus.on('enter', () => { if (G.store.s.smsPending) { G.store.s.smsPending = null; G.store.save(); } });
  G.sms = {
    isOpen: (id) => !!(cur && cur.th.id === id && G.nav.top() === cur.view),
    /* 새 문자가 온다: 그 문자에 붙은 need 표시를 켠다 */
    deliver(thId, flag) {
      const th = byId(thId), s = G.store.s;
      if (!th || s.flags[flag]) return;
      G.store.flag(flag, 1);
      const m = lastMsg(th);
      if (G.sms.isOpen(thId)) cur.paint(true);
      else {
        s.smsNew[thId] = (s.smsNew[thId] != null ? s.smsNew[thId] : unread(th)) + 1;
        G.store.save();
        G.ui.banner({ color: '#3f86c9', glyph: GLYPH, title: C.name(th), app: '문자', text: m ? m.x : '', onTap: () => G.sms.open(thId) });
      }
      G.bus.emit('state');
    },
    /* 문자 보내기 고르기. 고른 번호를 돌려준다 */
    ask(thId, opts, title) {
      G.store.s.smsPending = { th: thId, opts, title };
      G.store.save();
      if (cur && cur.th.id === thId) cur.paint(true);
      G.bus.emit('state');
      return new Promise((res) => { pickRes = res; });
    },
    clearAsk() { G.store.s.smsPending = null; pickRes = null; },
    open(thId) { const th = byId(thId); if (th) openThread(th); },
    openList,
  };

  G.apps.register({ id: 'sms', name: '문자', color: '#3f86c9', glyph: GLYPH, badge: total, open: openList });
})(window.G);
