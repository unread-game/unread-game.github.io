/* 마지막 접속일 — 체험판(1장) */
(function () {
  'use strict';
  const D = window.D;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = new URLSearchParams(location.search);
  const FAST = P.get('fast') === '1';
  const KEY = 'lastlogin.demo.v1';
  const CAP = 12;

  const fresh = () => ({ started: false, siteOpen: false, where: 'mail', mail: null, tab: 'front', sub: '', photo: null,
    login: false, lockOpen: false, twist: false, done: false, endShown: false,
    seen: {}, q: {}, hint: {}, keep: [], fails: { find: 0, lock: 0 }, msg: '' });
  let S = fresh();
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) S = Object.assign(fresh(), d); } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ } };

  /* ---------- 속마음 ---------- */
  let monoQ = [], monoCb = null;
  const monoEl = $('#mono');
  function say(lines, cb) {
    if (!lines || !lines.length || FAST) { if (cb) cb(); return; }
    if (monoQ.length) { monoQ = monoQ.concat(lines); const prev = monoCb; monoCb = () => { if (prev) prev(); if (cb) cb(); }; return; }
    monoQ = lines.slice(); monoCb = cb || null; stepMono();
  }
  function stepMono() {
    if (!monoQ.length) { monoEl.hidden = true; const cb = monoCb; monoCb = null; if (cb) cb(); return; }
    monoEl.hidden = false;
    const p = $('p', monoEl); p.textContent = monoQ[0];
    p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
  }
  monoEl.addEventListener('click', () => { monoQ.shift(); stepMono(); });
  document.addEventListener('keydown', (e) => {
    if (monoEl.hidden) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); monoQ.shift(); stepMono(); }
  });
  function once(key, cb) {
    if (S.seen['m:' + key]) { if (cb) cb(); return false; }
    S.seen['m:' + key] = 1; save(); say(D.mono[key], cb); return true;
  }
  const monoBusy = () => !monoEl.hidden;

  /* ---------- 알림 ---------- */
  let toastT = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }

  /* ---------- 수첩 ---------- */
  const qVisible = (q) => q.when === 'start' || (q.when === 'login' && S.login) || (q.when === 'twist' && S.twist);
  function doneQ(id) { if (S.q[id]) return; S.q[id] = 1; save(); toast('수첩에 적었다'); renderPad(); }

  /* ---------- 픽셀 얼굴 ---------- */
  const PIX = {
    me: ['...33...', '..3223..', '.322223.', '32122123', '32222223', '32211223', '37777773', '.777777.'],
    haru: ['...44...', '.4.44.4.', '..4554..', '44555544', '44555544', '..4554..', '.4.44.4.', '...44...'],
    peanut: ['..666...', '.67776..', '.67776..', '..676...', '.67776..', '6777776.', '6777776.', '.66666..'],
    nuri: ['..8..8..', '.898898.', '..8998..', '.899998.', '..8998..', '.898898.', '..8aa8..', '...aa...'],
    sys: ['...bb...', '..bccb..', '.bccccb.', 'bccccccb', '.cddddc.', '.cdccdc.', '.cdccdc.', '.cccccc.'],
  };
  const PAL = { 1: '#2b1d14', 2: '#c98a4b', 3: '#6b3f22', 4: '#f2a93b', 5: '#ffe08a', 6: '#8a6a3a', 7: '#e2c58f', 8: '#e77fa3', 9: '#ffd6e3', a: '#5fa35a', b: '#3d5f9e', c: '#dfe9f7', d: '#7fa4d8' };
  function face(who, size) {
    const rows = PIX[who] || PIX.sys; let r = '';
    rows.forEach((row, y) => row.split('').forEach((c, x) => { if (c !== '.') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[c]}"/>`; }));
    return `<svg class="face" viewBox="0 0 8 8" width="${size || 32}" height="${size || 32}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }
  const nickOf = (w) => (w === 'me' ? D.me.nick : w === 'sys' ? '모아홈' : (D.people[w] || {}).nick || w);
  const nameLink = (w) => (w === 'me' || w === 'sys' ? `<b class="nm is-${w}">${esc(nickOf(w))}</b>` : `<button type="button" class="nm" data-act="who" data-id="${w}">${esc(nickOf(w))}</button>`);

  /* ---------- 백업 바구니 ---------- */
  const kept = (id) => S.keep.some((k) => k.id === id);
  function keepBtn(id, label) {
    if (!S.login) return '';
    return `<button type="button" class="keep${kept(id) ? ' on' : ''}" data-act="keep" data-id="${esc(id)}" data-label="${esc(label)}">${kept(id) ? '담음 ✓' : '바구니에 담기'}</button>`;
  }

  /* ================= 위쪽 탭 ================= */
  function renderChrome() {
    const tabs = [['mail', '메일함']].concat(S.siteOpen ? [['site', '모아홈 · 톨이네 다락방']] : []);
    $('#chrome').innerHTML = `<div class="tabs">${tabs.map(([k, t]) => `<button type="button" class="tab${S.where === k ? ' on' : ''}" data-act="where" data-id="${k}">${t}</button>`).join('')}</div>` +
      `<div class="addr"><span>${S.where === 'site' ? 'home.moa.example/tol0412' : 'mail.example/inbox'}</span></div>`;
  }

  /* ================= 메일함 ================= */
  function renderMail() {
    const el = $('#mail');
    if (!S.started) {
      el.innerHTML = `<div class="title"><p class="t-kicker">체험판 · 1장</p><h1>마지막 접속일</h1>
        <p class="t-sub">스무 해 전에 쓰던 홈이 일주일 뒤에 사라진다.<br>지워지기 전에, 내가 뭘 남겼는지 보러 간다.</p>
        <button type="button" class="t-btn" data-act="start">시작</button>
        ${localStorage.getItem(KEY) ? '<button type="button" class="t-link" data-act="reset">처음부터 다시</button>' : ''}
        <p class="t-note">지어낸 이야기입니다. 나오는 서비스, 사람, 노래는 실제와 관계없습니다.<br>컴퓨터와 휴대폰에서 할 수 있는 체험판입니다.</p></div>`;
      return;
    }
    const m = D.mails.find((x) => x.id === S.mail);
    const list = D.mails.map((x) => `<button type="button" class="ml${x.id === S.mail ? ' on' : ''}${x.unread && !S.seen['mail:' + x.id] ? ' unread' : ''}" data-act="mail" data-id="${x.id}">
      <b>${esc(x.from)}</b><time>${esc(x.time)}</time><span>${esc(x.title)}</span></button>`).join('');
    let body = '<div class="mb-empty">메일을 골라 주세요.</div>';
    if (m) {
      body = `<article class="mb"><h2>${esc(m.title)}</h2><p class="mb-from">${esc(m.from)} · ${D.today} ${esc(m.time)}</p>` +
        m.body.map((t) => `<p>${esc(t)}</p>`).join('') +
        (m.table ? `<table>${m.table.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</table>` : '') +
        (m.tail || []).map((t) => `<p>${esc(t)}</p>`).join('') +
        (m.cta ? `<button type="button" class="mb-cta" data-act="open-site">${esc(m.cta)}</button>` : '') + '</article>';
    }
    el.innerHTML = `<div class="mailapp"><div class="mlist"><h3>받은 편지함</h3>${list}</div><div class="mbody">${body}</div></div>`;
  }

  /* ================= 모아홈 ================= */
  const MENU = () => [['front', '대문'], ['diary', '일기장'], ['album', '사진첩'], ['guest', '발자국'], ['pals', '단짝']]
    .concat(S.login ? [['notes', '쪽지함'], ['admin', '관리']] : []);

  function renderSite() {
    const el = $('#site'), F = D.front;
    const today = S.twist ? 3 : F.todayN, total = F.total + (S.twist ? 1 : 0);
    const menu = MENU().map(([k, t]) => `<button type="button" class="mn${S.tab === k ? ' on' : ''}" data-act="tab" data-id="${k}">${t}${k === 'guest' && S.twist && !S.done ? '<i class="new">N</i>' : ''}${k === 'notes' && !S.seen['tab:notes'] ? '<i class="new">N</i>' : ''}</button>`).join('');
    const loginBox = S.login
      ? `<div class="lg in"><p><b>${esc(D.me.nick)}</b> 님, 어서 오세요.</p><p class="lg-s">임시 비밀번호로 들어와 있습니다.</p><p class="lg-s">백업 바구니 <b>${S.keep.length}</b> / ${CAP}</p></div>`
      : `<form class="lg" data-form="login"><label>아이디<input value="${D.me.id}" readonly tabindex="-1"></label><label>비밀번호<input type="password" name="pw" autocomplete="off" placeholder="기억나지 않는다"></label>
          <div class="lg-b"><button type="submit">로그인</button><button type="button" class="lk" data-act="tab" data-id="find">비밀번호 찾기</button></div>${S.msg === 'pw' ? '<p class="err">비밀번호가 맞지 않습니다.</p>' : ''}</form>`;
    el.innerHTML = `<div class="moa" id="moa">
      <div class="notice"><b>[공지]</b> 모아홈 서비스가 2026년 12월 31일 23시 59분에 종료됩니다. <b class="dday">D-7</b> 종료 뒤에는 모든 글과 사진, 쪽지가 삭제됩니다.</div>
      <div class="top"><div class="logo"><span class="lg-m">moa</span><span class="lg-h">홈</span><small>모이면 집이 된다</small></div>
        <div class="top-r">오늘은 ${D.today} · <span class="lk-off">랜덤 홈 구경</span> · <span class="lk-off">조약돌 가게</span></div></div>
      <div class="home">
        <div class="home-h"><h1>${esc(F.title)}</h1><span>${esc(F.since)}</span></div>
        <div class="cols">
          <div class="left">
            <div class="prof">${face('me', 96)}<p class="pf-n">${esc(D.me.nick)}</p><p class="pf-s">“${esc(F.status)}”</p></div>
            <div class="cnt"><span>TODAY <b class="${S.twist && !S.done ? 'blink' : ''}">${today}</b></span><span>TOTAL <b>${total.toLocaleString()}</b></span></div>
            <div class="bgm"><i>♪</i><div class="mq"><span>${esc(F.bgm)} &nbsp;&nbsp;&nbsp; ${esc(F.bgm)}</span></div></div>
            <p class="peb">조약돌 <b>${F.pebbles}</b>개 · 마지막 접속 2006.02.20</p>
            ${loginBox}
          </div>
          <div class="right"><div class="menu">${menu}</div><div class="page" id="page">${page()}</div></div>
        </div>
      </div>
      <div class="foot">Copyright 2003-2026 moa홈. All rights reserved. · 이 화면은 1024×768에 맞춰져 있습니다.</div>
    </div>`;
    fit();
  }
  function fit() {
    const m = $('#moa'); if (!m) return;
    const w = $('#view').clientWidth; m.style.zoom = !narrow() && w < 980 ? String(Math.max(0.36, w / 980)) : '';
  }
  // 휴대폰 화면: 축소하지 않고 한 줄로 다시 쌓는다 (style.css 의 720px 이하 규칙)
  const narrow = () => window.innerWidth <= 720;
  // 휴대폰에서는 화면을 바꾼 뒤 메뉴 줄이 맨 위에 오도록 맞춘다. 대문은 프로필부터 보여 준다.
  function toPage(top) {
    const v = $('#view'), r = $('#site .right');
    if (!narrow() || top || !r) { v.scrollTop = 0; return; }
    v.scrollTop += r.getBoundingClientRect().top - v.getBoundingClientRect().top;
  }
  window.addEventListener('resize', fit);

  const box = (title, inner, extra) => `<div class="bx"><div class="bx-h"><b>${title}</b>${extra || ''}</div><div class="bx-b">${inner}</div></div>`;
  const reList = (re) => (re && re.length ? `<ul class="re">${re.map(([w, x]) => `<li>${face(w, 16)}${nameLink(w)} <span>${esc(x)}</span></li>`).join('')}</ul>` : '');

  function page() {
    const t = S.tab;
    if (t === 'front') return pgFront();
    if (t === 'diary') return pgDiary();
    if (t === 'album') return S.photo ? pgPhoto() : pgAlbum();
    if (t === 'guest') return pgGuest();
    if (t === 'pals') return pgPals();
    if (t === 'find') return pgFind();
    if (t === 'notes' && S.login) return pgNotes();
    if (t === 'admin' && S.login) return pgAdmin();
    return pgFront();
  }

  function pgFront() {
    const F = D.front, g = guestList()[0], d = D.diary.find((x) => !x.locked), a = D.album[0];
    return box('대문글', `<div class="front">${F.text.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`) +
      `<div class="two">` +
      box('최근 발자국', `<p class="mini">${face(g.who, 16)} ${esc(nickOf(g.who))} <time>${esc(g.t)}</time></p><p class="mini-x">${esc(g.x)}</p>`, `<button type="button" class="more" data-act="tab" data-id="guest">더 보기 ▶</button>`) +
      box('최근 일기', `<p class="mini"><b>${esc(d.title)}</b> <time>${esc(d.t)}</time></p><p class="mini-x">${esc(d.x[0])}</p>`, `<button type="button" class="more" data-act="tab" data-id="diary">더 보기 ▶</button>`) +
      `</div>` +
      box('최근 사진', `<button type="button" class="thumb wide" data-act="photo" data-id="${a.id}"><img src="img/${a.id}.jpg" alt="" onerror="this.remove()"><span>${esc(a.cap)}</span></button>`, `<button type="button" class="more" data-act="tab" data-id="album">더 보기 ▶</button>`);
  }

  function entry(e, sec) {
    return `<article class="en${sec ? ' sec' : ''}"><h4>${sec ? '<i class="lock">자물쇠</i> ' : ''}${esc(e.title)} <time>${esc(e.t)}</time>${keepBtn(e.id, '일기 · ' + e.title + ' (' + e.t + ')')}</h4>${e.x.map((x) => `<p>${esc(x)}</p>`).join('')}</article>`;
  }
  function pgDiary() {
    let h = '';
    if (S.sub === 'lock' && S.login && !S.lockOpen) {
      h += box('자물쇠 일기 열기', `<form class="lockf" data-form="lock"><p>숫자 네 자리를 넣어 주세요.</p><p class="hint-l">내가 적어 둔 힌트: <b>${esc(D.lock.hint)}</b></p>
        <input name="code" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000"><button type="submit">열기</button>${S.msg === 'lock' ? '<p class="err">번호가 맞지 않습니다.</p>' : ''}</form>`);
    }
    if (S.lockOpen) h += box(`자물쇠 일기 (${D.secret.length})`, D.secret.slice().reverse().map((e) => entry(e, true)).join(''));
    h += box(`일기장 (${D.diary.length})`, D.diary.map((e) => e.locked
      ? (S.lockOpen ? '' : `<article class="en locked"><h4><i class="lock">자물쇠</i> 자물쇠 일기입니다 <time>${esc(e.t)}</time></h4><p>${S.login ? `<button type="button" class="lk" data-act="lock">번호를 넣어 열기</button>` : '로그인한 주인만 열 수 있습니다.'}</p></article>`)
      : entry(e)).join(''));
    return h;
  }

  function pgAlbum() {
    return box(`사진첩 (${D.album.length})`, `<div class="grid">${D.album.map((a) => `<button type="button" class="thumb" data-act="photo" data-id="${a.id}"><img src="img/${a.id}.jpg" alt="" onerror="this.remove()"><span>${esc(a.cap)}</span><time>${esc(a.t)}</time></button>`).join('')}</div>`);
  }
  function pgPhoto() {
    const a = D.album.find((x) => x.id === S.photo);
    return box('사진첩', `<div class="ph"><div class="ph-i"><img src="img/${a.id}.jpg" alt="" onerror="this.remove()"></div>
      <p class="ph-c">${esc(a.cap)}</p><p class="ph-m">${esc(a.t)} · 조회 ${a.views} · 댓글 ${a.re.length} ${keepBtn(a.id, '사진 · ' + a.cap)}</p>${reList(a.re)}</div>`,
      `<button type="button" class="more" data-act="photo" data-id="">◀ 목록</button>`);
  }

  function guestList() { return (S.twist ? [D.guestNew] : []).concat(D.guest); }
  function pgGuest() {
    const L = guestList();
    return box(`발자국 (${(1204 + (S.twist ? 1 : 0)).toLocaleString()})`, L.map((g) => {
      const hidden = g.secret && !S.login;
      return `<article class="gb${g.fresh ? ' fresh' : ''}">${face(g.who, 40)}<div><p class="gb-h">${nameLink(g.who)} <time>${esc(g.t)}</time>${g.secret ? ' <i class="lock">비밀</i>' : ''}${g.fresh ? ' <i class="new">N</i>' : ''}${hidden ? '' : keepBtn(g.id, '발자국 · ' + nickOf(g.who) + ' (' + g.t + ')')}</p>
        <p class="gb-x">${hidden ? '<span class="dim">비밀 발자국입니다. 주인과 글쓴이만 볼 수 있습니다.</span>' : esc(g.x)}</p>${reList(g.re)}</div></article>`;
    }).join('') + `<p class="pager">◀ <b>1</b> 2 3 4 5 … 87 ▶ <span class="dim">(오래된 발자국은 종료 준비로 닫혀 있습니다)</span></p>`);
  }

  function pgPals() {
    return box(`단짝 (${D.pals.length})`, D.pals.map((p) => `<div class="pal">${face(p.who, 40)}<div>${nameLink(p.who)}<p class="dim">${esc(p.since)}부터 단짝</p></div></div>`).join('') +
      `<p class="dim sm">끊긴 단짝은 목록에 나오지 않습니다.</p>`);
  }

  function pgFind() {
    return box('비밀번호 찾기', `<form class="findf" data-form="find"><p>아이디 <b>${D.me.id}</b></p><p>가입할 때 정한 질문에 답하면 임시 비밀번호로 바로 들어갈 수 있습니다.</p>
      <p class="fq">질문: <b>${esc(D.find.q)}</b></p><input name="ans" autocomplete="off" placeholder="답"><button type="submit">확인</button>
      ${S.msg === 'find' ? '<p class="err">답이 맞지 않습니다.</p>' : ''}<p class="dim sm">답은 홈 안에 있습니다. 위 메뉴에서 일기장, 사진첩, 발자국을 둘러보세요.</p></form>`);
  }

  function pgNotes() {
    const sub = S.sub === 'out' || S.sub === 'draft' ? S.sub : 'in';
    const tabs = `<div class="subs">${[['in', `받은 쪽지 (${D.notes.length})`], ['out', `보낸 쪽지 (${D.sent.length})`], ['draft', '임시 글 (1)']].map(([k, t]) => `<button type="button" class="${sub === k ? 'on' : ''}" data-act="sub" data-id="${k}">${t}</button>`).join('')}</div>`;
    let h = '';
    if (sub === 'in') h = D.notes.map((n) => `<article class="nt">${face(n.who, 24)}<div><p class="gb-h">${nameLink(n.who)} <time>${esc(n.t)}</time>${keepBtn(n.id, '쪽지 · ' + nickOf(n.who) + ' (' + n.t + ')')}</p><p>${esc(n.x)}</p></div></article>`).join('');
    else if (sub === 'out') h = D.sent.map((n) => `<article class="nt">${face('me', 24)}<div><p class="gb-h">받는 사람 ${nameLink(n.to)} <time>${esc(n.t)}</time>${keepBtn(n.id, '보낸 쪽지 · ' + nickOf(n.to) + '에게 (' + n.t + ')')}</p><p>${esc(n.x)}</p></div></article>`).join('') + `<p class="dim sm">보낸 쪽지는 지우거나 회수할 수 없습니다.</p>`;
    else h = `<article class="nt">${face('me', 24)}<div><p class="gb-h">받는 사람 ${nameLink(D.draft.to)} <time>${esc(D.draft.t)}</time> <i class="lock">보내지 않음</i></p><p class="dim">${esc(D.draft.x)}</p></div></article>`;
    return box('쪽지함', tabs + h);
  }

  function pgAdmin() {
    const sub = ['pal', 'visit'].includes(S.sub) ? S.sub : 'login';
    const tabs = `<div class="subs">${[['login', '접속 기록'], ['pal', '단짝 기록'], ['visit', '방문 기록']].map(([k, t]) => `<button type="button" class="${sub === k ? 'on' : ''}" data-act="sub" data-id="${k}">${t}</button>`).join('')}</div>`;
    let rows = '';
    if (sub === 'login') rows = D.logins.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('') + `<tr><td colspan="2" class="dim">그 사이 20년 10개월 동안 접속 기록이 없습니다.</td></tr>`;
    else if (sub === 'pal') rows = D.palLog.map(([a, b, c, hot]) => `<tr class="${hot ? 'hot' : ''}"><td>${esc(a)}</td><td>${esc(b)}${c ? `<br><b>${esc(c)}</b>` : ''}</td></tr>`).join('');
    else rows = (S.twist ? [['2026.12.24 방금', S.done ? '하루' : '이름을 숨긴 방문자']] : []).concat(D.visits).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('') + `<tr><td colspan="2" class="dim">단짝이 아닌 방문자의 이름은 가려집니다.</td></tr>`;
    return box('관리', tabs + `<table class="log">${rows}</table>`);
  }

  /* ================= 수첩 ================= */
  function renderPad() {
    const el = $('#pad');
    if (!S.started) { el.innerHTML = ''; return; }
    const qs = D.qs.filter(qVisible).map((q) => {
      const n = S.hint[q.id] || 0, done = !!S.q[q.id];
      return `<div class="pq${done ? ' done' : ''}"><p class="pq-t"><i>${done ? '✓' : '·'}</i>${esc(q.t)}</p>${done ? '' : `<p class="pq-s">${esc(q.sub)}</p>` +
        q.hints.slice(0, n).map((x) => `<p class="pq-h">${esc(x)}</p>`).join('') + (n < q.hints.length ? `<button type="button" class="pq-b" data-act="hint" data-id="${q.id}">힌트 보기 (${n}/${q.hints.length})</button>` : '')}</div>`;
    }).join('');
    const keep = S.keep.length ? S.keep.map((k) => `<li><span>${esc(k.label)}</span><button type="button" data-act="unkeep" data-id="${esc(k.id)}" aria-label="빼기">×</button></li>`).join('') : `<li class="dim">${S.login ? '글이나 사진 옆의 "바구니에 담기"를 누르면 여기 모입니다.' : '로그인하면 담을 수 있습니다.'}</li>`;
    el.innerHTML = `<div class="pad-in"><button type="button" class="pad-x" data-act="pad">닫기</button><h2>기억 수첩</h2><p class="pad-d">2026년 12월 24일 · 종료까지 7일</p>
      <h3>지금 할 일</h3>${qs}
      <h3>백업 바구니 <b>${S.keep.length}</b> / ${CAP}</h3><ul class="kp">${keep}</ul>
      <p class="pad-n">종료 뒤에 남는 것은 바구니에 담은 것뿐입니다.</p>
      <button type="button" class="pad-r" data-act="reset">처음부터 다시</button></div>`;
  }

  /* ================= 창 ================= */
  function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="md">${html}</div>`; m.hidden = false; }
  function closeModal() { $('#modal').hidden = true; }
  function showWho(id) {
    const p = D.people[id]; if (!p) return;
    modal(`<div class="who">${face(id, 72)}<h3>${esc(p.nick)}</h3>${p.home !== '-' ? `<p class="who-h">${esc(p.home)}</p>` : ''}${p.status ? `<p class="who-s">“${esc(p.status)}”</p>` : ''}<p>${esc(p.line)}</p>${p.last ? `<p class="dim">${esc(p.last)}</p>` : ''}<button type="button" data-act="close">닫기</button></div>`);
    if (id === 'haru') once('haru');
  }
  function showEnd() {
    S.endShown = true; save();
    modal(`<div class="end"><p class="t-kicker">체험판은 여기까지</p><h2>1장 끝</h2>
      <p>정식판에서는 종료일까지 남은 일주일 동안 이야기가 이어집니다.</p>
      <ul><li>보내지 않은 쪽지의 본문</li><li>2월 18일 오후 4시에 나가지 않은 까닭</li><li>하루의 홈, 그리고 하루가 남긴 것</li><li>바구니 12칸에 무엇을 담았는지가 결말을 정합니다</li></ul>
      <p class="dim">지금 담은 것: ${S.keep.length}개</p>
      <div class="end-b"><button type="button" data-act="close">계속 둘러보기</button><button type="button" class="lk" data-act="reset">처음부터 다시</button></div></div>`);
  }

  /* ================= 진행 ================= */
  function checkTwist() {
    if (S.twist || !(S.seen.palLog && S.lockOpen)) return;
    S.twist = true; save();
    say(D.mono.twist, () => { renderSite(); renderPad(); });
  }
  function onTab() {
    const t = S.tab;
    if (t === 'guest') {
      if (S.twist && !S.done) { S.done = true; save(); renderSite(); once('now', () => { doneQ('q5'); showEnd(); }); }
      else once('guest');
    } else if (t === 'diary') once('diary');
    else if (t === 'album') once('album');
    else if (t === 'pals') once('pals');
    else if (t === 'find') once('find');
    else if (t === 'notes') { S.seen['tab:notes'] = 1; onSub(); }
    else if (t === 'admin') onSub();
  }
  function onSub() {
    if (S.tab === 'notes') {
      const sub = S.sub === 'out' || S.sub === 'draft' ? S.sub : 'in';
      if (sub === 'in') { if (!S.seen['m:notes']) { S.seen['m:notes'] = 1; S.seen['m:n4pm'] = 1; S.seen.nIn = 1; save(); say(D.mono.notes.concat(D.mono.n4pm)); } }
      else if (sub === 'out') { S.seen.nOut = 1; save(); once('sent'); }
      else once('draft');
      if (S.seen.nIn && S.seen.nOut) doneQ('q2');
    } else if (S.tab === 'admin') {
      if (S.sub === 'pal' && !S.seen.palLog) {
        S.seen.palLog = 1; save();
        say(S.lockOpen ? D.mono.palLog.concat(D.mono.secretAfterLog) : D.mono.palLogBefore, () => { doneQ('q4'); checkTwist(); });
      } else if (S.sub === 'visit') once('visits');
    }
  }

  const ACT = {
    start() { S.started = true; save(); renderAll(); once('start'); },
    reset() { try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ } location.href = location.pathname + (FAST ? '?fast=1' : ''); },
    where(id) { if (id === 'site' && !S.siteOpen) return; S.where = id; save(); renderAll(); $('#view').scrollTop = 0; },
    mail(id) { S.mail = id; S.seen['mail:' + id] = 1; save(); renderMail(); if (id === 'moa') once('mail'); },
    'open-site'() { S.siteOpen = true; S.where = 'site'; save(); renderAll(); $('#view').scrollTop = 0; once('site'); },
    tab(id) { S.tab = id; S.sub = ''; S.photo = null; S.msg = ''; save(); renderSite(); toPage(id === 'front'); onTab(); },
    sub(id) { S.sub = id; save(); renderSite(); onSub(); },
    photo(id) { S.tab = 'album'; S.photo = id || null; save(); renderSite(); if (narrow()) toPage(); },
    who(id) { showWho(id); },
    close() { closeModal(); },
    lock() { S.sub = 'lock'; S.msg = ''; save(); renderSite(); const i = $('.lockf input'); if (i) i.focus(); },
    hint(id) { S.hint[id] = (S.hint[id] || 0) + 1; save(); renderPad(); },
    pad() { document.body.classList.toggle('pad-open'); },
    keep(id, el) {
      if (kept(id)) S.keep = S.keep.filter((k) => k.id !== id);
      else if (S.keep.length >= CAP) { toast('바구니가 가득 찼다. 하나를 빼야 담을 수 있다.'); return; }
      else { S.keep.push({ id, label: el.dataset.label }); toast(`바구니에 담았다 (${S.keep.length}/${CAP})`); }
      save(); renderSite(); renderPad();
    },
    unkeep(id) { S.keep = S.keep.filter((k) => k.id !== id); save(); renderSite(); renderPad(); },
  };
  const FORM = {
    login() { S.msg = 'pw'; save(); renderSite(); once('loginTry'); },
    find(f) {
      const a = f.ans.value.replace(/\s+/g, '');
      if (!a) return;
      if (D.find.a.includes(a)) {
        S.login = true; S.tab = 'front'; S.msg = ''; save(); renderAll(); toast('임시 비밀번호로 로그인했습니다'); doneQ('q1'); once('login');
        return;
      }
      S.fails.find++; S.msg = 'find'; save(); renderSite();
      if (a === '번개호' || a === '자전거') say(D.mono.findBike);
      else if (S.fails.find === 2) say(D.mono.findHint);
      else if (S.fails.find === 4) say(D.mono.findHint2);
    },
    lock(f) {
      const c = f.code.value.trim();
      if (c === D.lock.code) {
        S.lockOpen = true; S.sub = ''; S.msg = ''; S.seen.secret = 1; save(); renderSite(); doneQ('q3');
        say(S.seen.palLog ? [D.mono.secret[0]].concat(D.mono.secretAfterLog) : D.mono.secret, checkTwist);
        return;
      }
      S.fails.lock++; S.msg = 'lock'; save(); renderSite();
      if (c === '0412') say(D.mono.lockMe);
      else if (S.fails.lock === 2) say(D.mono.lockHint);
    },
  };

  document.addEventListener('click', (e) => {
    if (monoBusy()) return;
    if (e.target.id === 'padbtn') { ACT.pad(); return; }
    if (e.target.id === 'modal') { closeModal(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const f = ACT[b.dataset.act]; if (f) f(b.dataset.id, b);
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault(); if (monoBusy()) return;
    FORM[f.dataset.form](f);
  });

  function renderAll() {
    renderChrome(); renderMail(); renderPad();
    $('#mail').hidden = S.where !== 'mail'; $('#site').hidden = S.where !== 'site';
    document.body.classList.toggle('started', !!S.started);
    if (S.where === 'site') renderSite();
  }
  renderAll();
  if (S.done && !S.endShown) showEnd();
  window.__S = () => S;
})();
