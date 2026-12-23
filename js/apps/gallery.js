/* 사진. 앨범 목록, 앨범, 잠긴 앨범, 사진 보기. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<path d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 16.5v-9A3.5 3.5 0 0 1 6.5 4z" fill="currentColor" stroke="none"/><circle cx="8.6" cy="9.2" r="1.7" fill="#7f6bb8" stroke="none"/><path d="M5.5 17l4.6-4.4 2.7 2.5 3-3.3 2.9 5.2z" fill="#7f6bb8" stroke="#7f6bb8" stroke-width="1"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_NEXT = svg('<path d="M9 5l7 7-7 7"/>');
  const IC_LOCK = svg('<rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>');
  const IC_IN = svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M10.5 8v5M8 10.5h5"/>');
  const IC_OUT = svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M8 10.5h5"/>');

  const photosOf = (a) => (G.data.photos || []).filter((p) => p.album === a.id && G.vis(p)).sort((x, y) => (x.t < y.t ? 1 : x.t > y.t ? -1 : 0));
  const isLocked = (a) => !!a.locked && !G.store.s.flags['open:album:' + a.id];
  // 올해가 아니면 연도까지 쓴다
  const day = (t) => (U.date(t).getFullYear() === G.clock.now().getFullYear() ? U.dateMid(t) : U.dateLong(t));
  const backBtn = () => h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } });

  /* 실제 사진이 있으면 쓰고, 없으면 그림으로 대신한다. 없는 파일은 다시 찾지 않는다. */
  const missing = new Set();
  function picture(p, onReady) {
    const img = h('img', { alt: tpl(p.cap || '사진'), draggable: 'false', decoding: 'async' });
    if (onReady) img.addEventListener('load', onReady);
    img.addEventListener('error', () => {
      if (p.real && !missing.has(p.real)) { missing.add(p.real); img.src = p.src; }
      else img.classList.add('broken');
    });
    img.src = p.real && !missing.has(p.real) ? p.real : p.src;
    return img;
  }

  /* ---------- 앨범 목록 ---------- */
  function openAlbums() {
    const grid = h('.ga-albums.scroll');
    const paint = () => grid.replaceChildren(...(G.data.albums || []).filter(G.vis).map((a) => {
      const lock = isLocked(a), ps = lock ? [] : photosOf(a);
      return h('button.ga-album', { type: 'button', data: { album: a.id }, on: { click: () => openAlbum(a) } },
        lock ? h('.ga-cover.is-lock', { html: IC_LOCK }) : h('.ga-cover', ps[0] ? picture(ps[0]) : null),
        h('b', tpl(a.name)), h('span', lock ? '잠김' : `${ps.length}장`));
    }));
    G.nav.push({ id: 'gallery', el: h('.app.a2', h('.app-head', h('h1', '사진')), grid), onShow: paint });
  }

  /* ---------- 앨범 ---------- */
  function openAlbum(a) {
    if (isLocked(a)) return openLocked(a);
    const ps = photosOf(a), body = h('.ga-body.scroll');
    let grid = null, month = '';
    ps.forEach((p, i) => {
      const d = U.date(p.t), mon = a.id === 'old' ? `${d.getFullYear()}년 ${d.getMonth() + 1}월` : '';
      if (!grid || mon !== month) {
        month = mon;
        if (mon) body.appendChild(h('.ga-month', mon));
        body.appendChild((grid = h('.ga-grid')));
      }
      grid.appendChild(h('button.ga-th', { type: 'button', data: { photo: p.id }, on: { click: () => openPhoto(ps, i) } }, picture(p)));
    });
    if (!ps.length) body.appendChild(h('.a2-empty', '사진이 없습니다'));
    G.nav.push({
      id: 'album:' + a.id,
      el: h('.app.a2', h('.app-head.mr-head', backBtn(), h('.mr-title', h('b', tpl(a.name)), h('span', `${ps.length}장`))), body),
      onShow() {
        body.querySelectorAll('.ga-th').forEach((el) => el.classList.toggle('clipped', G.clip.has('photo', el.dataset.photo)));
        G.store.see('album:' + a.id);
      },
    });
  }

  /* ---------- 잠긴 앨범 ---------- */
  function openLocked(a) {
    const key = 'album:' + a.id, len = a.lockLen || 4, hint = h('.lk-hint', { role: 'status' });
    const paintHint = () => { hint.textContent = (G.store.s.fails[key] || 0) >= 2 && a.lockHint && (!a.lockNeeds || G.store.s.flags[a.lockNeeds]) ? `힌트: ${tpl(a.lockHint)}` : ''; };
    const pad = G.ui.keypad({ len, async onDone(code) {
      if (typeof a.lockCode === 'string' && code === a.lockCode && (!a.lockNeeds || G.store.s.flags[a.lockNeeds])) {
        G.store.flag('open:' + key, 1);
        // 확인하는 사이에 이미 뒤로 나갔으면 앨범을 띄우지 않는다
        if (G.nav.top() === view) { G.nav.back(); openAlbum(a); }
        return true;
      }
      G.store.s.fails[key] = (G.store.s.fails[key] || 0) + 1;
      G.store.save();
      paintHint();
      G.bus.emit('lock:fail', key, G.store.s.fails[key]);
      return false;
    } });
    paintHint();
    const view = {
      id: 'locked:' + key,
      el: h('.app.a2.locked', h('.app-head.mr-head', backBtn(), h('.mr-title', h('b', tpl(a.name)))),
        h('.lk-body', h('.av.av-lock.av-big', { html: IC_LOCK }), h('.lk-name', tpl(a.name)), h('.lk-desc', '이 앨범은 잠겨 있습니다.', h('br'), `비밀번호 ${len}자리를 입력하세요.`), pad.el, hint)),
      onShow() { pad.focus(); G.bus.emit('album:locked', a.id); },
      onLeave() { pad.blur(); },
    };
    G.nav.push(view);
  }

  /* ---------- 사진 보기 ---------- */
  function openPhoto(ps, start) {
    let i = start, img = null, frame = null, zoomed = false;
    const count = h('.pv-count');
    const zoomBtn = h('button.ic-btn.pv-zoom', { type: 'button', on: { click: () => zoom(!zoomed) } });
    const stage = h('.pv-stage');
    const date = h('.pv-date'), cap = h('.pv-cap');
    const prev = h('button.pv-arrow', { type: 'button', 'aria-label': '이전 사진', html: IC_BACK, on: { click: () => go(-1) } });
    const next = h('button.pv-arrow', { type: 'button', 'aria-label': '다음 사진', html: IC_NEXT, on: { click: () => go(1) } });
    const btn = h('button.clip-btn', { type: 'button', on: { click: toggleClip } });
    const el = h('.app.pv', h('.app-head', backBtn(), count, zoomBtn), stage, h('.pv-panel', date, cap, h('.pv-act', prev, btn, next)));

    /* 사진 틀을 실제 그림 크기에 딱 맞춘다. 날짜 도장이 그림 모서리에 붙어야 하기 때문. */
    function layout() {
      if (!img || !img.naturalWidth) return;
      const W = stage.clientWidth, H = stage.clientHeight, r = img.naturalWidth / img.naturalHeight;
      let w = Math.min(W, H * r);
      if (zoomed) w = Math.max(w * 2, W * 1.7);
      frame.style.width = `${w}px`;
      frame.style.height = `${w / r}px`;
      frame.style.fontSize = `${Math.max(11, w * 0.042)}px`;
      frame.classList.add('ready');
    }
    function zoom(on, x, y) {
      if (!img || !img.naturalWidth) return;
      const b = frame.getBoundingClientRect();
      const fx = x == null ? 0.5 : (x - b.left) / b.width, fy = y == null ? 0 : (y - b.top) / b.height;
      zoomed = on;
      paintZoom();
      layout();
      stage.scrollLeft = on ? fx * frame.offsetWidth - stage.clientWidth / 2 : 0;
      stage.scrollTop = on ? fy * frame.offsetHeight - stage.clientHeight / 2 : 0;
    }
    function paintZoom() {
      el.classList.toggle('is-zoom', zoomed);
      zoomBtn.innerHTML = zoomed ? IC_OUT : IC_IN;
      zoomBtn.setAttribute('aria-label', zoomed ? '원래 크기로' : '크게 보기');
    }
    function paintClip() {
      const on = G.clip.has('photo', ps[i].id);
      btn.textContent = on ? '담음' : '수첩에 담기';
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    function toggleClip() {
      const p = ps[i];
      if (G.clip.has('photo', p.id)) { G.clip.remove('photo', p.id); G.ui.toast('수첩에서 뺐다'); }
      else { G.clip.add({ k: 'photo', id: p.id, label: p.cap || p.name || '사진', src: `사진 · ${day(p.t)} ${U.time(p.t)}` }); G.ui.toast('수첩에 담았다'); }
      paintClip();
    }
    function show(dir) {
      const p = ps[i];
      zoomed = false;
      paintZoom();
      count.textContent = `${i + 1} / ${ps.length}`;
      date.textContent = `${U.dateLong(p.t)} ${U.time(p.t)}`;
      cap.textContent = tpl(p.cap || '');
      prev.disabled = i === 0;
      next.disabled = i === ps.length - 1;
      paintClip();
      img = picture(p, layout);
      frame = h('.pv-frame' + (dir ? (dir > 0 ? '.from-r' : '.from-l') : ''), { data: { kind: p.kind || 'photo' } }, img, p.stamp ? U.filmStamp(p.stamp) : null);
      stage.replaceChildren(frame);
      stage.scrollTop = stage.scrollLeft = 0;
      G.store.see('photo:' + p.id);
      G.bus.emit('photo:open', p.id);
    }
    function go(d) { if (ps[i + d]) { i += d; show(d); } }

    /* 누르면 확대, 옆으로 밀면 넘기기. 확대 중 마우스로는 끌어서 움직인다(손가락은 기본 스크롤). */
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button) return;
      drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop, k: stage.getBoundingClientRect().width / stage.offsetWidth || 1, moved: false };
      if (!zoomed || e.pointerType === 'mouse') stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (!drag.moved) return;
      if (!zoomed) frame.style.transform = `translateX(${ps[i + (dx < 0 ? 1 : -1)] ? dx : dx / 4}px)`;
      else if (e.pointerType === 'mouse') { stage.scrollLeft = drag.l - dx; stage.scrollTop = drag.t - dy; }
    });
    stage.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const d = drag, dx = (e.clientX - d.x) / d.k, dy = (e.clientY - d.y) / d.k;
      drag = null;
      frame.style.transform = '';
      if (!d.moved) { if (zoomed || inFrame(e)) zoom(!zoomed, e.clientX, e.clientY); }
      else if (!zoomed && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });
    stage.addEventListener('pointercancel', () => { drag = null; frame.style.transform = ''; });
    // 포인터를 잡아 두면 e.target 이 항상 stage 라서 좌표로 확인한다
    function inFrame(e) { const b = frame.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; }

    const onKey = (e) => {
      if (G.ui.monoActive() || document.getElementById('lock')) return;
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else return;
      e.preventDefault();
    };
    const ro = new ResizeObserver(layout);
    G.nav.push({
      id: 'photo', el, dark: true,
      onShow() { document.addEventListener('keydown', onKey); ro.observe(stage); show(0); },
      onLeave() { document.removeEventListener('keydown', onKey); ro.disconnect(); },
    });
  }

  G.apps.register({ id: 'gallery', name: '사진', color: '#7f6bb8', glyph: GLYPH, badge: () => 0, open: openAlbums });
})(window.G);
