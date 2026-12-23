/* 공통 화면 요소: 알림 배너, 속마음 자막, 숫자판, 토스트, 단서 담기 막대 */
(function (G) {
  'use strict';
  const { h, tpl, wait } = G.util;
  const ui = (G.ui = {});
  const layer = () => document.getElementById('overlays');

  /* ---------- 토스트 ---------- */
  let toastEl = null, toastT = null;
  ui.toast = function (text, ms) {
    if (toastEl) toastEl.remove();
    clearTimeout(toastT);
    toastEl = h('.toast', tpl(text));
    layer().appendChild(toastEl);
    toastT = setTimeout(() => { if (toastEl) { toastEl.classList.add('out'); const e = toastEl; setTimeout(() => e.remove(), 250); toastEl = null; } }, ms || 2200);
  };

  /* ---------- 알림 배너 ---------- */
  let bannerEl = null, bannerT = null;
  ui.banner = function (o) {
    if (bannerEl) bannerEl.remove();
    clearTimeout(bannerT);
    const el = (bannerEl = h('.banner', { on: { click: () => { close(); o.onTap && o.onTap(); } } },
      h('.banner-ic', { style: { background: o.color || '#888' }, html: o.glyph || '' }),
      h('.banner-tx', h('.banner-top', h('b', tpl(o.title || '')), h('span', o.app || '')), h('.banner-msg', tpl(o.text || '')))));
    function close() { clearTimeout(bannerT); el.classList.add('out'); setTimeout(() => el.remove(), 260); if (bannerEl === el) bannerEl = null; }
    layer().appendChild(el);
    bannerT = setTimeout(close, o.ms || 4600);
    G.bus.emit('banner', o);
  };

  /* ---------- 속마음 자막 ---------- */
  const monoQ = [];
  let monoBusy = false;
  ui.mono = function (lines) {
    lines = [].concat(lines).filter(Boolean).map(tpl);
    return new Promise((res) => { monoQ.push({ lines, res }); pump(); });
  };
  ui.monoOnce = function (key, lines) {
    if (G.store.s.seen['mono:' + key]) return Promise.resolve(false);
    G.store.see('mono:' + key);
    return ui.mono(lines).then(() => true);
  };
  async function pump() {
    if (monoBusy) return;
    monoBusy = true;
    while (monoQ.length) {
      const job = monoQ.shift();
      for (const line of job.lines) await showLine(line);
      job.res();
    }
    monoBusy = false;
  }
  function showLine(text) {
    return new Promise((res) => {
      const body = h('.mono-tx');
      const box = h('.mono', h('.mono-box', h('.mono-who', '속으로'), body, h('.mono-next', '▾')));
      layer().appendChild(box);
      let i = 0, done = false, t = null;
      const instant = G.speed === 0;
      const step = () => {
        i += 1;
        body.textContent = text.slice(0, i);
        if (i >= text.length) { done = true; box.classList.add('done'); if (instant) setTimeout(finish, 0); return; }
        t = setTimeout(step, /[.,…?!]/.test(text[i - 1]) ? 120 : 22);
      };
      const finish = () => { clearTimeout(t); document.removeEventListener('keydown', key); box.classList.add('out'); setTimeout(() => box.remove(), 160); res(); };
      const tap = () => { if (!done) { clearTimeout(t); i = text.length; body.textContent = text; done = true; box.classList.add('done'); } else finish(); };
      const key = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(); } };
      box.addEventListener('click', tap);
      document.addEventListener('keydown', key);
      if (instant) { body.textContent = text; done = true; setTimeout(finish, 0); } else step();
    });
  }
  ui.monoActive = () => monoBusy;

  /* ---------- 숫자판 ---------- */
  let activePad = null;
  ui.keypad = function (o) {
    const len = o.len;
    let code = '', lockd = false;
    const dots = h('.pad-dots', Array.from({ length: len }, () => h('i')));
    const paint = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < code.length));
    async function press(k) {
      if (lockd) return;
      if (k === 'del') code = code.slice(0, -1);
      else if (code.length < len) code += k;
      paint();
      if (code.length === len) {
        lockd = true;
        await wait(140);
        const ok = await o.onDone(code);
        if (ok === 'hold') { await wait(260); code = ''; paint(); }  // 맞지만 아직 열 때가 아니다
        else if (!ok) { dots.classList.add('shake'); await wait(420); dots.classList.remove('shake'); code = ''; paint(); }
        lockd = false;
      }
    }
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) =>
      k === '' ? h('span') : h('button.pad-key', { type: 'button', 'aria-label': k === 'del' ? '지우기' : k, on: { click: () => { if (G.sfx) G.sfx.play('key'); press(k); } } }, k === 'del' ? '⌫' : k));
    const el = h('.pad' + (o.dark ? '.pad-dark' : ''), dots, h('.pad-grid', keys));
    const api = { el, press, reset() { code = ''; paint(); }, focus() { activePad = api; }, blur() { if (activePad === api) activePad = null; } };
    return api;
  };
  document.addEventListener('keydown', (e) => {
    if (!activePad || ui.monoActive()) return;
    if (/^[0-9]$/.test(e.key)) activePad.press(e.key);
    else if (e.key === 'Backspace') activePad.press('del');
  });

  /* ---------- 단서 담기 막대 ---------- */
  let clipBar = null, clipTarget = null;
  ui.dismiss = function () {
    if (!clipBar) return false;
    clipBar.remove(); clipBar = null;
    if (clipTarget) clipTarget.classList.remove('picked');
    clipTarget = null;
    return true;
  };
  /* item: { k:'msg'|'sms'|'call'|'memo'|'photo', id, label, src }  target: 강조할 요소 */
  ui.offerClip = function (item, target) {
    ui.dismiss();
    const has = G.clip.has(item.k, item.id);
    clipTarget = target || null;
    if (clipTarget) clipTarget.classList.add('picked');
    clipBar = h('.clipbar', { on: { click: (e) => e.stopPropagation() } },
      h('.clipbar-tx', h('small', tpl(item.src || '')), h('span', tpl(item.label || ''))),
      h('button.clipbar-btn' + (has ? '.is-on' : ''), { type: 'button', on: { click: () => {
        if (has) { G.clip.remove(item.k, item.id); ui.toast('수첩에서 뺐다'); }
        else { G.clip.add(item); ui.toast('수첩에 담았다'); }
        const t = clipTarget; ui.dismiss();
        if (t) t.classList.toggle('clipped', !has);
      } } }, has ? '빼기' : '수첩에 담기'));
    layer().appendChild(clipBar);
  };
  document.addEventListener('click', (e) => {
    if (clipBar && !e.target.closest('.clipbar') && !e.target.closest('[data-clip]')) ui.dismiss();
  });

  /* ---------- 단서 보관 ---------- */
  G.clip = {
    has(k, id) { return G.store.s.clips.some((c) => c.k === k && c.id === id); },
    add(item) {
      if (this.has(item.k, item.id)) return;
      G.store.s.clips.push({ k: item.k, id: item.id, label: tpl(item.label || ''), src: tpl(item.src || '') });
      G.store.save();
      G.bus.emit('clip', item);
      G.bus.emit('state');
    },
    remove(k, id) {
      G.store.s.clips = G.store.s.clips.filter((c) => !(c.k === k && c.id === id));
      G.store.save();
      G.bus.emit('state');
    },
  };

  /* ---------- 상태 표시줄 ---------- */
  ui.statusbar = function () {
    const bar = document.getElementById('statusbar');
    const time = h('span.sb-time');
    bar.replaceChildren(time, h('span.sb-icons', { html:
      '<svg viewBox="0 0 18 12" width="17" height="11"><rect x="0" y="8" width="3" height="4" rx=".6"/><rect x="5" y="5" width="3" height="7" rx=".6"/><rect x="10" y="2.5" width="3" height="9.5" rx=".6" opacity=".35"/><rect x="15" y="0" width="3" height="12" rx=".6" opacity=".35"/></svg>' +
      '<span class="sb-net">LTE</span>' +
      '<svg viewBox="0 0 27 13" width="25" height="12"><rect x=".6" y=".6" width="22.8" height="11.8" rx="3.2" fill="none" stroke="currentColor" opacity=".45"/><rect x="2.2" y="2.2" width="6.4" height="8.6" rx="1.6"/><rect x="24.6" y="4" width="2" height="5" rx="1" opacity=".45"/></svg>' +
      '<span class="sb-bat">31%</span>' }));
    const paint = () => { const d = G.clock.now(); time.textContent = `${d.getHours()}:${G.util.pad(d.getMinutes())}`; };
    paint();
    G.bus.on('tick', paint);
    G.bus.on('chapter', paint);
  };
})(window.G);
