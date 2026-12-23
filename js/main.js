/* 시작: 시작 화면 → 머리말 → 이름 → 폰 */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl } = U;
  const st = () => G.store.s;
  const curtain = () => document.getElementById('curtain');
  const Q = new URLSearchParams(location.search);

  G.applySpeed = function () { G.speed = Q.has('fast') ? 0 : st().opt.fast ? 0.45 : 1; };

  /* ---------- 화면 크기에 맞추기 ---------- */
  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const narrow = vw <= 620;
    const scale = narrow ? 1 : Math.max(0.5, Math.min(1.2, (vh - 28) / 844));
    document.documentElement.style.setProperty('--scale', String(scale));
    document.body.classList.toggle('nb-side', !narrow && vw >= 390 * scale + 28 + 356 + 40);
  }

  /* ---------- 시작 화면 ---------- */
  function showTitle() {
    const c = curtain();
    const has = G.store.hasSave();
    c.className = 'on';
    c.replaceChildren(h('.ti',
      h('.ti-kicker', '혼자 하는 추리 게임'),
      h('h1.ti-title', '읽지 않음', h('i', '1')),
      h('p.ti-sub', '사라진 친구의 폰이 내 손에 있다.'),
      h('.ti-btns',
        has ? h('button.ti-btn', { type: 'button', on: { click: resume } }, '이어서 하기') : null,
        h('button.ti-btn' + (has ? '.is-ghost' : ''), { type: 'button', on: { click: () => (has ? askReset() : begin()) } }, has ? '처음부터' : '시작하기')),
      h('p.ti-foot', '전 5장 · 결말 3개', h('br'), '진행은 이 브라우저에 자동으로 저장됩니다.')));
  }
  let resetArmed = 0;
  function askReset() {
    if (Date.now() - resetArmed < 4000) { G.store.reset(); begin(); return; }
    resetArmed = Date.now();
    const b = curtain().querySelector('.ti-btn.is-ghost');
    if (b) b.textContent = '저장이 지워집니다. 한 번 더 누르면 처음부터';
  }
  function resume() {
    hideCurtain();
    enter();
  }
  function begin() {
    st().stage = 'prologue';
    G.store.save();
    showPrologue();
  }

  /* ---------- 머리말 ---------- */
  const PRO = [
    '토요일 오전 9시 31분.\n모르는 번호로 전화가 왔다.',
    '"김포공항 하루24 편의점인데요.\n손님이 폰을 두고 가셨어요.\n긴급 연락처에 이 번호가 있어서요."',
    '한지우의 폰이었다.',
    '어젯밤 단톡방에서\n"나 좀 쉴게" 한마디를 남기고 나가 버린,\n그 한지우.',
    '밤새 전화를 안 받더니.\n폰은 여기 있었다.',
    '그럼 한지우는 어디 있는 거지.',
  ];
  /* 검은 화면에 한 줄씩 나오는 글. 머리말, 장 사이, 맺음말에 쓴다 */
  function cards(lines, cls) {
    return new Promise((res) => {
      const c = curtain();
      let i = 0;
      c.className = 'on' + (cls ? ' ' + cls : '');
      const draw = () => c.replaceChildren(h('.pro', { on: { click: next } }, h('p.pro-line', tpl(lines[i])), h('p.pro-next', '화면을 누르면 다음')));
      function next() { i += 1; if (i >= lines.length) { document.removeEventListener('keydown', key); res(); } else draw(); }
      function key(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); } }
      document.addEventListener('keydown', key);
      if (!lines.length || Q.has('fast')) { document.removeEventListener('keydown', key); return res(); }
      draw();
    });
  }
  G.cards = (lines, cls) => cards(lines, cls).then(hideCurtain);
  function showPrologue() {
    if (Q.has('fast')) { // 시험용: 머리말은 눌러서 넘기는 것까지 확인한다
      const c = curtain();
      let i = 0;
      c.className = 'on';
      const draw = () => c.replaceChildren(h('.pro', { on: { click: () => { i += 1; if (i >= PRO.length) showName(); else draw(); } } }, h('p.pro-line', PRO[i]), h('p.pro-next', '화면을 누르면 다음')));
      return draw();
    }
    cards(PRO).then(showName);
  }

  /* ---------- 이름 ---------- */
  function showName() {
    const c = curtain();
    const input = h('input', { type: 'text', maxlength: '4', placeholder: '하람', autocomplete: 'off', spellcheck: 'false', 'aria-label': '이름' });
    const err = h('.nmf-err');
    const go = () => {
      const v = input.value.trim() || '하람';
      if (!/^[가-힣]{1,4}$/.test(v)) { err.textContent = '한글로 네 글자까지 적어 주세요.'; return; }
      st().name = v;
      st().stage = 'play';
      st().ch = 1;
      st().chMs = 0;
      G.store.flush();
      hideCurtain();
      enter();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) go(); });
    c.className = 'on';
    c.replaceChildren(h('.nmf',
      h('h2', '한지우는 당신을', h('br'), '뭐라고 불렀나요?'),
      h('p', '성을 뺀 이름. 한글 네 글자까지.', h('br'), '비워 두면 \'하람\'이 됩니다.'),
      input, err,
      h('button.ti-btn', { type: 'button', on: { click: go } }, '폰을 켠다')));
    setTimeout(() => input.focus(), 100);
  }

  function hideCurtain() {
    const c = curtain();
    c.classList.add('fade');
    setTimeout(() => { c.className = ''; c.replaceChildren(); }, 720);
  }

  /* ---------- 폰 ---------- */
  function enter() {
    G.applySpeed();
    document.body.classList.add('playing');
    (G.appsLater || []).forEach((a) => G.apps.register(a));
    G.ui.statusbar();
    G.home.navbar();
    G.home.mount();
    G.notebook.mount();
    if (!st().flags.unlocked) { G.lock.show(); G.bus.emit('lock:shown'); }
    G.story.resume();
    if (/^end\d$/.test(st().stage)) showEnd();
    if (st().stage === 'credits' && G.showCredits) G.showCredits();
    if (st().stage === 'final' && G.final) G.final.start();
    G.bus.emit('state');
    G.bus.emit('enter');
  }

  /* ---------- 장 끝 ---------- */
  G.endChapter = function (n) {
    if (st().stage === 'end' + n) return;
    st().stage = 'end' + n;
    G.store.flush();
    if (G.sfx) G.sfx.play('end');
    showEnd();
  };
  function showEnd() {
    const s = st(), n = s.ch, C = G.data.chapters[n] || {}, E = C.end || {}, next = G.data.chapters[n + 1];
    const mins = Math.max(1, Math.round(s.playMs / 60000));
    const old = G.data.photos.filter((p) => p.album === 'old');
    const rec = old.filter((p) => s.seen['photo:' + p.id]).length;
    const hints = Object.keys(s.hints).reduce((a, k) => a + s.hints[k], 0);
    const prev = document.querySelector('#overlays .end');
    if (prev) prev.remove();
    const card = h('.end',
      h('.end-k', `${n}장 끝`),
      h('h2', C.title || ''),
      h('p.end-q', tpl(E.quote || ''), h('small', tpl(E.who || ''))),
      h('.end-stats',
        h('div', h('b', `${mins}분`), h('span', '걸린 시간')),
        h('div', h('b', `${s.clips.length}개`), h('span', '담은 단서')),
        h('div', h('b', `${hints}번`), h('span', '본 힌트')),
        h('div', h('b', `${rec}/${old.length}`), h('span', '지우의 기록'))),
      h('.end-left', h('b', '아직 모르는 것'), (E.left || []).map((t, i) => [i ? h('br') : null, tpl('· ' + t)])),
      h('.end-btns',
        next ? h('button.ti-btn', { type: 'button', on: { click: () => { card.remove(); G.startChapter(n + 1); } } }, `${n + 1}장 ${next.title}`) : null,
        h('button.ti-btn.is-ghost', { type: 'button', on: { click: () => { card.remove(); if (next) reopen(); } } }, '폰을 더 살펴본다')));
    document.getElementById('overlays').appendChild(card);
  }
  /* 장 끝 카드를 닫고 폰을 더 볼 때: 수첩 아래에 '다음 장으로' 단추를 둔다 */
  function reopen() {
    G.store.flag('end:peek', Date.now());
  }
  G.showEnd = showEnd;

  /* ---------- 다음 장 ---------- */
  G.startChapter = async function (n) {
    const s = st(), C = G.data.chapters[n];
    if (!C) return;
    s.ch = n;
    s.chMs = 0;
    s.stage = 'play';
    s.pending = null;
    G.store.flush();
    G.nav.home();
    G.bus.emit('chapter', n);
    G.bus.emit('state');
    if (C.intro && C.intro.length) await G.cards([`${n}장\n${C.title}`].concat(C.intro));
    G.bus.emit('chapter:start', n);
  };

  /* ---------- 처음부터 ---------- */
  let armed = 0;
  G.restart = function () {
    if (Date.now() - armed < 4000) { G.store.reset(); location.reload(); return; }
    armed = Date.now();
    G.ui.toast('한 번 더 누르면 저장을 지우고 처음으로 돌아간다', 3600);
  };

  /* ---------- 켜기 ---------- */
  function boot() {
    G.store.load();
    G.applySpeed();
    fit();
    window.addEventListener('resize', fit);
    if (st().stage === 'prologue') { st().stage = 'title'; G.store.flush(); } // 머리말 도중에 닫았으면 처음부터
    if (Q.has('skip') && st().stage === 'title') { st().name = '하람'; st().stage = 'play'; enter(); return; } // 개발용
    if (Q.has('ch')) { // 개발용: 앞 장들을 다 푼 상태로 그 장에서 시작한다
      const n = Math.max(1, Math.min(5, +Q.get('ch') || 1));
      G.store.reset();
      const s = st();
      s.name = Q.get('name') || '하람';
      for (let k = 1; k < n; k++) { const P = G.data.chapters[k].preset; if (P) P(s); }
      s.ch = n; s.stage = 'play'; s.chMs = 0;
      G.store.flush();
      enter();
      G.bus.emit('chapter:start', n);
      return;
    }
    showTitle();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.G);
