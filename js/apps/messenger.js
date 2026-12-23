/* 메신저 '모아톡' (가칭). 이야기의 중심 앱. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const M = (G.msgr = {});
  const COLOR = '#ff7a4d';
  const GLYPH = svg('<path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.6 3.6c-.5.4-1.2 0-1.2-.6V16A3.5 3.5 0 0 1 4 12.5z" fill="currentColor" stroke="none"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_GEAR = svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.6M12 18.2v2.6M3.2 12h2.6M18.2 12h2.6M5.8 5.8l1.8 1.8M16.4 16.4l1.8 1.8M5.8 18.2l1.8-1.8M16.4 7.6l1.8-1.8"/>');
  const IC_LOCK = svg('<rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>');

  /* ---------- 자료 접근 ---------- */
  M.room = (id) => G.data.rooms.find((r) => r.id === id);
  /* 백업을 복원하면 11월 8일 이전 대화(old)가 앞에 붙는다 */
  M.base = (r) => (G.store.s.flags.restored && r.old ? r.old.concat(r.msgs) : r.msgs);
  M.msgs = (id) => M.base(M.room(id)).concat(G.store.s.live[id] || []);
  M.rooms = () => G.data.rooms.filter(G.vis);
  const isLeft = (r) => !!r.left && !G.store.s.flags.rejoined;
  M.isLocked = (r) => !!r.locked && !G.store.s.flags['open:' + r.id];
  M.readIdx = function (id) {
    const s = G.store.s;
    if (s.read[id] == null) { const r = M.room(id); s.read[id] = M.base(r).length - (r.unread || 0); }
    return s.read[id];
  };
  M.unread = function (id) {
    const r = M.room(id);
    if (M.isLocked(r)) return r.lockedUnread || 0;
    const all = M.msgs(id);
    let n = 0;
    for (let i = M.readIdx(id); i < all.length; i++) if (all[i].f !== 'jiwoo' && all[i].k !== 'sys') n++;
    return n;
  };
  M.totalUnread = () => M.rooms().reduce((a, r) => a + M.unread(r.id), 0);
  const person = (f) => G.data.people[f] || { name: f, av: '?', hue: 0 };
  const pname = (f) => tpl(person(f).name);
  const pav = (f) => tpl(person(f).av || '');
  function avatar(f, cls) {
    const p = person(f);
    return h('.av' + (cls || ''), { style: { background: `linear-gradient(140deg,hsl(${p.hue} 62% 66%),hsl(${(p.hue + 28) % 360} 58% 52%))` } }, pav(f));
  }
  function roomAvatar(r) {
    if (M.isLocked(r)) return h('.av.av-lock', { html: IC_LOCK });
    if (r.kind === 'group') return h('.av.av-group', (r.members || []).slice(0, 4).map((f) => avatar(f, '.av-mini')));
    return avatar(r.who);
  }
  const roomTitle = (r) => (M.isLocked(r) ? '잠긴 대화' : tpl(r.title));
  const lastMsg = (r) => { const a = M.msgs(r.id); return a[a.length - 1]; };
  function preview(r) {
    if (M.isLocked(r)) return '비밀번호를 입력해야 볼 수 있습니다';
    const m = lastMsg(r);
    if (!m) return '';
    if (m.k === 'img') return '사진';
    if (m.k === 'ev') return tpl(m.x);
    if (m.k === 'link') return m.x || '링크';
    return tpl(m.x).replace(/\n/g, ' ');
  }

  /* ---------- 읽음 처리 ---------- */
  function markRead(id) {
    const s = G.store.s, total = M.msgs(id).length, had = M.unread(id);
    if (s.read[id] === total) return 0;
    s.read[id] = total;
    G.store.save();
    if (had > 0) G.bus.emit('room:read', id, had);
    G.bus.emit('state');
    return had;
  }

  /* ---------- 새 메시지 ---------- */
  let cur = null; // 열려 있는 방
  const onTop = () => cur && G.nav.top() === cur.view && !document.getElementById('lock');
  M.append = function (id, msg) {
    const s = G.store.s;
    const arr = (s.live[id] = s.live[id] || []);
    if (!msg.id) msg.id = `${id}-L${arr.length + 1}-${msg.beat || 'x'}`;
    if (!msg.t) msg.t = G.clock.str();
    arr.push(msg);
    G.store.save();
    if (onTop() && cur.id === id) { cur.add(msg); markRead(id); }
    else if (msg.f !== 'jiwoo' && msg.k !== 'sys') {
      const r = M.room(id);
      G.ui.banner({ color: COLOR, glyph: GLYPH, title: r.kind === 'group' ? `${pname(msg.f)} · ${tpl(r.title)}` : pname(msg.f), app: '모아톡', text: msg.x, onTap: () => M.openRoom(id) });
    }
    G.bus.emit('msg:new', id, msg);
    G.bus.emit('state');
  };
  M.typing = function (id, who, on) { if (cur && cur.id === id) cur.typing(who, on); };
  M.isOpen = (id) => !!(onTop() && cur.id === id);
  /* 상대가 읽었다: 보낸 말 옆의 1을 지운다 */
  M.seen = function (id) {
    (G.store.s.live[id] || []).forEach((m) => { if (m.u) delete m.u; });
    G.store.save();
    if (cur && cur.id === id) cur.view.el.querySelectorAll('.msg.out .meta .u.live').forEach((e) => { e.classList.add('gone'); setTimeout(() => e.remove(), 400); });
  };
  /* 증거를 내밀라는 중에 단서를 새로 담으면 목록을 다시 그린다 */
  G.bus.on('clip', () => { const p = G.store.s.pending; if (cur && p && p.kind === 'present' && p.room === cur.id) cur.foot(); });
  M.setPending = function (p) { G.store.s.pending = p; G.store.save(); if (cur) cur.foot(); G.bus.emit('state'); };
  let pickRes = null;
  M.waitPick = () => new Promise((res) => { pickRes = res; });
  M.pick = function (i) { const r = pickRes; pickRes = null; G.store.s.pending = null; if (cur) cur.foot(); if (r) r(i); };

  /* ---------- 목록 ---------- */
  M.openList = function () {
    const list = h('.ml-list');
    const gear = h('button.ic-btn.ml-gear', { type: 'button', 'aria-label': '모아톡 설정', html: IC_GEAR, on: { click: openSettings } });
    const view = { id: 'msgr', el: h('.app.msgr', h('.app-head', h('h1', '모아톡'), h('.app-head-sub', '한지우'), gear), list), onShow: paint };
    function item(r) {
      const n = M.unread(r.id), m = lastMsg(r), locked = M.isLocked(r);
      return h('button.ml-item' + (locked ? '.is-locked' : ''), { type: 'button', data: { room: r.id }, on: { click: () => M.openRoom(r.id) } },
        roomAvatar(r),
        h('.ml-main', h('.ml-top', h('b', roomTitle(r)), r.kind === 'group' && !locked ? h('i', String(r.count || (r.members || []).length)) : null, h('time', m ? U.when(m.t) : r.lockedWhen ? U.when(r.lockedWhen) : '')),
          h('.ml-bot', h('span', preview(r)), n ? h('em.badge', n > 99 ? '99+' : String(n)) : null)));
    }
    function paint() {
      const key = (r) => { const m = lastMsg(r); return m ? m.t : r.lockedWhen || ''; };
      const live = M.rooms().filter((r) => !isLeft(r)).sort((a, b) => (key(a) < key(b) ? 1 : -1));
      const left = M.rooms().filter(isLeft);
      list.replaceChildren(...[...live.map(item), left.length ? h('.ml-sec', '나간 대화방') : null, ...left.map(item),
        h('.ml-note', G.store.s.flags.restored ? '백업을 복원했습니다. 2026년 11월 1일부터의 대화가 있습니다.' : '이 기기에는 2026년 11월 8일 이후의 대화만 있습니다.')].filter(Boolean));
    }
    const off = G.bus.on('state', () => { if (G.nav.top() === view) paint(); });
    view.onGone = off;
    G.nav.push(view);
  };

  /* ---------- 방 ---------- */
  M.openRoom = function (id) {
    const r = M.room(id);
    if (cur && cur.id === id && G.nav.top() === cur.view) return;
    if (M.isLocked(r)) return openLocked(r);
    const body = h('.mr-body'), foot = h('.mr-foot'), typing = h('.mr-typing');
    const all = M.msgs(id), firstUnread = M.unread(id) ? M.readIdx(id) : -1;
    const view = {
      id: 'room:' + id,
      el: h('.app.room',
        h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }),
          h('.mr-title', h('b', tpl(r.title)), r.kind === 'group' ? h('span', `${r.count || (r.members || []).length}명`) : null)),
        body, foot),
      onShow() { cur = api; api.foot(); const had = markRead(id); G.store.see('room:' + id); G.bus.emit('room:open', id, had); },
      onLeave() { if (cur === api) cur = null; },
    };

    if (r.since && !G.store.s.flags.restored) body.appendChild(h('.mr-since', r.since));
    if (r.old && G.store.s.flags.restored) body.appendChild(h('.mr-since', '백업에서 복원한 대화입니다.'));
    let prev = null, lastDay = '';
    function add(m, i, arr) {
      const day = U.day(m.t);
      if (day !== lastDay) { body.insertBefore(h('.mr-day', U.dateLong(m.t)), typing.parentNode === body ? typing : null); lastDay = day; prev = null; }
      const next = arr ? arr[i + 1] : null;
      const el = bubble(r, m, prev, next);
      body.insertBefore(el, typing.parentNode === body ? typing : null);
      prev = m;
      return el;
    }
    let divider = null;
    all.forEach((m, i) => {
      if (i === firstUnread) { divider = h('.mr-unread', '여기까지 읽었습니다'); body.appendChild(divider); prev = null; }
      add(m, i, all);
    });
    body.appendChild(typing);

    const api = {
      id, view,
      add(m) {
        // 바로 앞 말풍선과 묶이면 앞의 시각 표시를 지운다
        const last = typing.previousElementSibling;
        if (last && prev && grouped(prev, m)) { const t = last.querySelector('time'); if (t) t.remove(); }
        const near = body.scrollHeight - body.scrollTop - body.clientHeight < 160;
        const el = add(m);
        el.classList.add('pop');
        if (near || m.f === 'jiwoo') body.scrollTo({ top: body.scrollHeight, behavior: G.speed === 0 ? 'auto' : 'smooth' });
      },
      typing(who, on) {
        typing.replaceChildren(...(on ? [h('.msg.in.first', avatar(who), h('.mc', h('.nm', pname(who)), h('.row', h('.bub.dots', h('i'), h('i'), h('i')))))] : []));
        if (on && body.scrollHeight - body.scrollTop - body.clientHeight < 200) body.scrollTop = body.scrollHeight;
      },
      foot() {
        const p = G.store.s.pending;
        if (isLeft(r)) return foot.replaceChildren(h('.mr-left', '나간 대화방입니다. 대화 내용은 이 기기에만 남아 있습니다.'));
        if (p && p.room === id && p.kind === 'present') {
          const clips = G.store.s.clips;
          foot.replaceChildren(h('.mr-pick.is-present', h('.mr-pick-h', tpl(p.title || '내밀 증거를 고른다')),
            clips.length ? h('.mr-evs', clips.map((c) => h('button.mr-ev', { type: 'button', on: { click: () => M.pick(c) } }, h('small', tpl(c.src)), h('span', tpl(c.label)))))
              : h('p.mr-ev-empty', '수첩에 담아 둔 단서가 없다. 폰에서 찾아 담은 뒤 이 방으로 돌아온다.'),
            h('p.mr-ev-tip', '수첩에 담은 단서 가운데 하나를 고른다. 없으면 폰을 더 뒤져서 담아 온다.')));
          body.scrollTop = body.scrollHeight;
          return;
        }
        if (p && p.room === id) {
          foot.replaceChildren(h('.mr-pick', h('.mr-pick-h', p.title || '보낼 말을 고른다'),
            p.opts.map((o, i) => h('button.mr-opt' + (o.quiet ? '.is-quiet' : ''), { type: 'button', on: { click: () => M.pick(i) } }, tpl(o.t)))));
          body.scrollTop = body.scrollHeight;
          return;
        }
        foot.replaceChildren(h('button.mr-input', { type: 'button', on: { click: () => G.ui.mono(r.noReply || '지우인 척 답할 수는 없다.') } }, h('span', '메시지 입력'), h('i', { html: svg('<path d="M5 12h13M13 6l6 6-6 6"/>') })));
      },
    };
    /* 맨 아래까지 읽었는지: 잠겨 있던 방처럼 '끝까지 읽기'가 중요한 곳에서 쓴다 */
    const atBottom = () => { if (body.scrollHeight - body.scrollTop - body.clientHeight < 70 && G.nav.top() === view) { G.store.see('bottom:' + id); G.bus.emit('room:bottom', id); } };
    body.addEventListener('scroll', atBottom, { passive: true });
    G.nav.push(view);
    requestAnimationFrame(() => {
      if (r.startTop && !G.store.s.seen['bottom:' + id]) body.scrollTop = 0;
      else if (divider) body.scrollTop = Math.max(0, divider.offsetTop - 120);
      else body.scrollTop = body.scrollHeight;
      setTimeout(atBottom, 400);
    });
  };

  const grouped = (a, b) => a && b && a.f === b.f && a.k !== 'sys' && b.k !== 'sys' && a.t === b.t;
  function bubble(r, m, prev, next) {
    if (m.k === 'sys') return h('.mr-sys', { data: { id: m.id } }, tpl(m.x));
    const out = m.f === 'jiwoo', first = !grouped(prev, m), last = !grouped(m, next);
    let bub;
    if (m.k === 'img') bub = h('.bub.bub-img', { data: { clip: 1 } }, h('img', { src: m.src, alt: tpl(m.x || '사진') }));
    else if (m.k === 'link') bub = h('.bub.bub-link', { data: { clip: 1 } }, h('b', tpl(m.x)), h('span', m.url || ''));
    else if (m.k === 'ev') bub = h('.bub.bub-ev', { data: { clip: 1 } }, h('small', tpl(m.src || '')), h('span', tpl(m.x)));
    else bub = h('.bub', { data: { clip: 1 } }, tpl(m.x));
    if (G.clip.has('msg', m.id)) bub.classList.add('clipped');
    bub.addEventListener('click', (e) => {
      e.stopPropagation();
      const who = out ? (m.as ? pname(m.as) : '지우') : pname(m.f);
      G.ui.offerClip({ k: 'msg', id: m.id, label: tpl(m.x || '사진'), src: `${tpl(r.title)} · ${who} · ${U.dateMid(m.t)} ${U.time(m.t)}` }, bub);
    });
    const unread1 = m.u && !(r.id === 'me' && G.store.s.flags.allread);
    const meta = h('.meta', unread1 ? h('i.u' + (m.beat ? '.live' : ''), String(m.u)) : null, last ? h('time', U.time(m.t)) : null);
    return h('.msg' + (out ? '.out' : '.in') + (first ? '.first' : ''), { data: { id: m.id } },
      out ? null : first ? avatar(m.f) : h('.av.av-gap'),
      h('.mc', !out && first ? h('.nm', pname(m.f)) : null, h('.row', bub, meta)));
  }

  /* ---------- 잠긴 방 ---------- */
  function openLocked(r) {
    const hint = h('.lk-hint');
    const paintHint = () => { hint.textContent = (G.store.s.fails[r.id] || 0) >= 2 && r.lockHint ? `힌트: ${r.lockHint}` : ''; };
    const pad = G.ui.keypad({ len: r.lockLen || 4, async onDone(code) {
      if (r.lockCode && code === r.lockCode && (!r.lockNeeds || G.store.s.flags[r.lockNeeds])) {
        G.store.flag('open:' + r.id, 1);
        G.nav.back();
        M.openRoom(r.id);
        return true;
      }
      if (r.lockCode && code === r.lockCode) {  // 숫자는 맞는데 아직 때가 아니다. 틀린 것으로 세지 않는다
        G.ui.mono([`${code}. …맞는 것 같다.`, '그런데 지금은 못 열겠다. 이 안에 뭐가 있을지 알 것 같아서.', '조금만 있다가. 마음을 가라앉히고.']);
        return 'hold';
      }
      G.store.s.fails[r.id] = (G.store.s.fails[r.id] || 0) + 1;
      G.store.save();
      paintHint();
      G.bus.emit('lock:fail', r.id, G.store.s.fails[r.id]);
      return false;
    } });
    paintHint();
    const view = {
      id: 'locked:' + r.id,
      el: h('.app.room.locked',
        h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), h('.mr-title', h('b', '잠긴 대화'))),
        h('.lk-body', avatar(r.who, '.av-big'), h('.lk-name', tpl(r.title)), h('.lk-desc', '이 대화는 잠겨 있습니다.', h('br'), '비밀번호 4자리를 입력하세요.'), pad.el, hint)),
      onShow() { pad.focus(); G.bus.emit('room:locked', r.id); },
      onLeave() { pad.blur(); },
    };
    G.nav.push(view);
  }

  /* ---------- 설정: 대화 백업 복원 ---------- */
  M.restore = function () {
    const s = G.store.s;
    if (s.flags.restored) return;
    G.data.rooms.forEach((r) => { if (r.old && s.read[r.id] != null) s.read[r.id] += r.old.length; });
    G.store.flag('restored', 1);
    G.bus.emit('restored');
  };
  function openSettings() {
    const B = G.data.backup || {};
    const row = (t, sub, fn) => h('button.set-row', { type: 'button', on: { click: fn } }, h('b', t), sub ? h('span', sub) : null);
    const list = h('.set-list');
    const paint = () => {
      // 4장에서는 민서와 이야기한 뒤에 내려받기가 끝난다
      const s = G.store.s, early = s.ch === 4 && !s.flags['c4:backup'], pct = early ? 99 : (B.progress || {})[s.ch];
      list.replaceChildren(
        row('프로필', '한지우', () => G.ui.mono('프로필 사진이 기본 그림이다. 폰을 바꾸면서 다 날아갔다고 했다.')),
        row('알림', '켜짐', () => G.ui.mono('건드릴 일은 없다.')),
        row('대화 백업 복원', s.flags.restored ? '복원 완료 · 11월 1일부터' : pct != null ? `백업 내려받는 중 ${pct}%` : '비밀번호 입력', () => {
          if (s.flags.restored) return G.ui.mono('복원은 끝났다. 대화 목록으로 돌아가면 11월 1일부터의 대화가 있다.');
          if (early) return G.ui.mono('99%. 거의 다 됐다. 조금만 더 기다리자.');
          if (pct != null) return G.ui.mono((B.waiting || {})[s.ch] || '백업 파일을 내려받는 중이다. 옛날 폰이라 한참 걸린다.');
          openRestore();
        }),
        row('차단 친구 관리', '0명', () => G.ui.mono('한지우는 아무도 차단하지 않았다.')),
        h('p.set-note', '모아톡 9.2.1'));
    };
    G.nav.push({ id: 'msgr:set', el: h('.app.a2', h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), h('.mr-title', h('b', '모아톡 설정'))), list), onShow: paint });
  }
  function openRestore() {
    const B = G.data.backup || {}, key = 'backup', hint = h('.lk-hint');
    const paintHint = () => { hint.textContent = B.hint ? `비밀번호 힌트: ${B.hint}` : ''; };
    const pad = G.ui.keypad({ len: 6, async onDone(code) {
      if (code === B.code) { M.restore(); if (G.nav.top() === view) { G.nav.back(); G.nav.back(); } G.ui.toast('대화를 복원했다'); return true; }
      G.store.s.fails[key] = (G.store.s.fails[key] || 0) + 1;
      G.store.save();
      G.bus.emit('lock:fail', key, G.store.s.fails[key]);
      return false;
    } });
    paintHint();
    const view = {
      id: 'msgr:restore',
      el: h('.app.a2.locked', h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), h('.mr-title', h('b', '대화 백업 복원'))),
        h('.lk-body', h('.av.av-lock.av-big', { html: IC_LOCK }), h('.lk-name', '백업 파일 1개'), h('.lk-desc', '2026년 11월 7일에 만든 백업입니다.', h('br'), '백업 비밀번호 6자리를 입력하세요.'), pad.el, hint)),
      onShow() { pad.focus(); G.bus.emit('restore:shown'); },
      onLeave() { pad.blur(); },
    };
    G.nav.push(view);
  }
  M.openSettings = openSettings;

  G.apps.register({ id: 'msgr', name: '모아톡', color: COLOR, glyph: GLYPH, badge: () => M.totalUnread(), open: () => M.openList() });
})(window.G);
