/* 새솔은행. 간편비밀번호를 풀면 입출금 내역을 볼 수 있다. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<path d="M4 10l8-5 8 5M6.5 10v7M10.2 10v7M13.8 10v7M17.5 10v7M4 19.5h16"/>');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const FLAG = 'open:bank', LEN = 6;

  const won = (n) => `${Math.abs(n).toLocaleString('ko-KR')}원`;
  const signed = (n) => (n > 0 ? '+' : '-') + won(n);
  const masked = (no) => { const p = no.split('-'); return `${p[0]}-***-**${p[p.length - 1].slice(-4)}`; };
  const head = (title) => h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: () => G.nav.back() } }), h('.mr-title', h('b', title)));

  const open = () => (G.store.s.flags[FLAG] ? openAccount() : openLocked());

  /* ---------- 간편비밀번호 ---------- */
  function openLocked() {
    const B = G.data.bank, hint = h('.lk-hint', { role: 'status' });
    const paintHint = () => { hint.textContent = (G.store.s.fails.bank || 0) >= 2 ? `힌트: ${tpl(B.pinHint)}` : ''; };
    const pad = G.ui.keypad({ len: LEN, async onDone(code) {
      if (code === B.pin) {
        G.store.flag(FLAG, 1);
        G.bus.emit('bank:open');
        // 확인하는 사이에 이미 뒤로 나갔으면 계좌를 띄우지 않는다
        if (G.nav.top() === view) { G.nav.back(); openAccount(); }
        return true;
      }
      G.store.s.fails.bank = (G.store.s.fails.bank || 0) + 1;
      G.store.save();
      paintHint();
      G.bus.emit('lock:fail', 'bank', G.store.s.fails.bank);
      return false;
    } });
    paintHint();
    const view = {
      id: 'locked:bank',
      el: h('.app.a2.locked', head('새솔은행'),
        h('.lk-body', h('.av.av-big.bk-logo', { html: GLYPH }), h('.lk-name', `간편비밀번호 ${LEN}자리`), h('.lk-desc', `${tpl(B.owner)} 님, 비밀번호를 입력하세요.`), pad.el, hint)),
      onShow() { pad.focus(); },
      onLeave() { pad.blur(); },
    };
    G.nav.push(view);
  }

  /* ---------- 계좌 ---------- */
  function txRow(x) {
    const amt = signed(x.amt), name = tpl(x.name);
    const row = h('button.bk-row', { type: 'button', data: { clip: 1, id: x.id } },
      h('time', U.time(x.t)),
      h('.bk-what', h('b', name), h('span', tpl(x.kind))),
      h('.bk-nums', h('b' + (x.amt > 0 ? '.is-in' : ''), amt), h('span', `잔액 ${won(x.bal)}`)));
    row.addEventListener('click', () => {
      G.store.see('bank:' + x.id);
      G.ui.offerClip({ k: 'bank', id: x.id, label: `${name} ${amt}`, src: `새솔은행 · ${U.dateMid(x.t)} ${U.time(x.t)}` }, row);
    });
    return row;
  }

  function openAccount() {
    const B = G.data.bank, list = h('.bk-list');
    let day = '', card = null;
    B.tx.slice().reverse().forEach((x) => {
      if (U.day(x.t) !== day) {
        day = U.day(x.t);
        list.append(h('.bk-day', U.dateMid(x.t)), (card = h('.bk-card')));
      }
      card.appendChild(txRow(x));
    });
    const s = U.date(B.start.t), last = B.tx[B.tx.length - 1];
    list.appendChild(h('.bk-start', `${s.getMonth() + 1}월 ${s.getDate()}일 잔액 ${won(B.start.bal)}`));
    const act = (name, line) => h('button', { type: 'button', on: { click: () => G.ui.mono(line) } }, name);
    G.nav.push({
      id: 'bank',
      el: h('.app.a2', head('새솔은행'),
        h('.bk-body.scroll',
          h('.bk-acct',
            h('.bk-name', tpl(B.acct)), h('.bk-no', masked(B.acctNo)),
            h('.bk-bal', won(last ? last.bal : B.start.bal)),
            h('.bk-act', act('이체', '지우 돈이다. 건드릴 일은 없다.'), act('채우기', '돈을 넣어 준다고 풀릴 일이면 좋겠다.'))),
          h('.ml-sec', '거래 내역'), list)),
      onShow() { list.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('bank', el.dataset.id))); },
    });
  }

  const app = { id: 'bank', name: '새솔은행', color: '#1f7a63', glyph: GLYPH, from: 2, badge: () => 0, open };
  G.appsLater = G.appsLater || [];
  G.appsLater.push(app);
  G.apps.register(app);
})(window.G);
