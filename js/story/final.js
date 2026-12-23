/* 마지막 장면과 맺음말. 결말 내용이 들어 있다. 직접 플레이하며 판단하려면 읽지 않는다. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const st = () => G.store.s;
  const layer = () => document.getElementById('overlays');
  const IC_BACK = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_GEAR = svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.6M12 18.2v2.6M3.2 12h2.6M18.2 12h2.6M5.8 5.8l1.8 1.8M16.4 16.4l1.8 1.8M5.8 18.2l1.8-1.8M16.4 7.6l1.8-1.8"/>');
  const IC_TALK = svg('<path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.6 3.6c-.5.4-1.2 0-1.2-.6V16A3.5 3.5 0 0 1 4 12.5z" fill="currentColor" stroke="none"/>');
  const NAMES = { A: '다 읽었어', B: '언제 와', C: '다 같이' };

  const BRIDGE = {
    A: ['전화가 끊겼다.', '나는 한지우의 폰을 내려놓고,\n내 폰을 꺼냈다.', '3주 동안 내 폰 안에 있던 것을\n이제 지울 차례다.'],
    B: ['거짓말을 했다.', '한지우가 3주 동안 지켜 온 것을\n전화 한 통으로 깨고 싶지 않았다.', '대신, 할 수 있는 일이 하나 있다.\n나는 내 폰을 꺼냈다.'],
    C: ['전화가 끊겼다.', '민서와 도현을 부르기 전에\n먼저 할 일이 있다.', '나는 한지우의 폰을 내려놓고,\n내 폰을 꺼냈다.'],
  };
  const EPI = {
    A: ['11월 28일 토요일. 제주.', '귤밭 끝에서 한지우가\n장갑을 벗으며 걸어왔다.', '나는 폰을 내밀었다.', '한지우는 잠긴 방을 열고,\n한참을 내려 보다가 말했다.', '"…진짜 다 읽었네."', '"응."', '"1이 하나도 없어."', '"응. 이제 없어."', '그날 저녁은 내가 샀다.\n한지우는 끝까지 얻어먹었다.'],
    B: ['12월 5일 토요일. 김포공항.', '한지우는 귤 두 박스를 들고 나왔다.', '"무겁다니까."', '나는 서랍에 넣어 뒀던 폰을 돌려줬다.\n아무 말도 하지 않았다.', '그날 밤, 내 폰이 한 번 울렸다.', '한지우: 읽었네.', '{me}: 응. 다 읽었어.', '한지우: …그래.', '그게 전부였다.\n그걸로 충분했다.'],
    C: ['그날 밤, 한지우는 사장님 폰으로\n민서에게 전화를 걸었다. 41분.', '전화를 끊은 민서가\n도현과 나를 불렀다.', '셋이서 도토리장터의 구매자에게 연락했다.', '"그 카메라, 다시 파실 수 있을까요.\n친구 거예요."', '10만 원을 더 드리겠다고 했는데,\n그분은 85만 원만 받았다.', '"필름 넣는 법을\n20분이나 알려 주신 분이라서요."', '12월 6일 일요일.', '돌아온 한지우에게\n민서가 카메라를 내밀었다.', '한지우는 아무 말도 못 하고,\n필름부터 넣었다.', '"…3번에서 틀리지 말고 잘 봐."'],
  };
  const LAST = '네 잘못 아니야. 근데 넌 그렇게 생각 안 할 거잖아. 돈은 다시 벌면 되는데, 네가 나한테 미안해하는 건 내가 못 고쳐.';

  const oldPhotos = () => G.data.photos.filter((p) => p.album === 'old');
  const recCount = () => oldPhotos().filter((p) => st().seen['photo:' + p.id]).length;
  const person = (f) => G.data.people[f];
  function avatar(f, cls) {
    const p = person(f);
    return h('.av' + (cls || ''), { style: { background: `linear-gradient(140deg,hsl(${p.hue} 62% 66%),hsl(${(p.hue + 28) % 360} 58% 52%))` } }, tpl(p.av));
  }

  /* ================= 내 폰 ================= */
  let myp = null;
  function showMyPhone() {
    if (myp) myp.remove();
    const screen = h('.myp-screen');
    myp = h('.myp', screen);
    layer().insertBefore(myp, layer().firstChild);
    const stack = [];
    const show = (el) => { screen.replaceChildren(el); };
    const push = (make) => { stack.push(make); show(make()); };
    const back = () => { if (stack.length > 1) { stack.pop(); show(stack[stack.length - 1]()); } };
    const head = (title, extra) => h('.app-head.mr-head', h('button.ic-btn', { type: 'button', 'aria-label': '뒤로', html: IC_BACK, on: { click: back } }), h('.mr-title', h('b', tpl(title))), extra || null);
    const blocked = () => !st().flags.unblocked;

    /* ---- 홈 ---- */
    const home = () => h('.myp-home',
      h('.myp-chip', tpl('{me}의 폰')),
      h('.myp-clock', G.clock.str().slice(11, 16)),
      h('.myp-date', '11월 22일 일요일'),
      h('.myp-dock',
        [['전화', '<path d="M6.6 3.8h2.6l1.3 3.6-1.8 1.4a12 12 0 0 0 6.5 6.5l1.4-1.8 3.6 1.3v2.6a2 2 0 0 1-2.2 2A16.4 16.4 0 0 1 4.6 6a2 2 0 0 1 2-2.2z" fill="currentColor" stroke="none"/>'],
          ['문자', '<rect x="3.5" y="5.5" width="17" height="13" rx="2.6"/><path d="M4.5 7.5l7.5 5.6 7.5-5.6"/>'],
          ['사진', '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><circle cx="9" cy="10" r="1.7"/><path d="M4.5 17l5-4.6 3.6 3.2 2.4-2 4 3.6"/>'],
        ].map(([t, d]) => h('button.myp-app.is-dim', { type: 'button', on: { click: () => G.ui.mono('지금 열 건 그게 아니다.') } }, h('i', { html: svg(d) }), h('span', t))),
        h('button.myp-app.is-talk', { type: 'button', 'aria-label': '모아톡', on: { click: () => push(list) } }, h('i', { html: IC_TALK }), h('span', '모아톡'))));

    /* ---- 모아톡 목록 ---- */
    const item = (f, title, text, time, fn, n) => h('button.ml-item', { type: 'button', on: { click: fn } }, avatar(f),
      h('.ml-main', h('.ml-top', h('b', tpl(title)), h('time', time)), h('.ml-bot', h('span', tpl(text)), n ? h('em.badge', String(n)) : null)));
    const busy = () => G.ui.mono('지금은 이 방이 아니다.');
    const list = () => h('.app.msgr',
      h('.app-head', h('h1', '모아톡'), h('.app-head-sub', tpl('{me}')), h('button.ic-btn.ml-gear', { type: 'button', 'aria-label': '모아톡 설정', html: IC_GEAR, on: { click: () => push(settings) } })),
      h('.ml-list',
        item('minseo', '서민서', '전화 왔어? 뭐래', '방금', busy, 2),
        item('dohyun', '권도현', 'ㅇㅇ', '오후 7:02', busy),
        item('jiwoo', '한지우', '한지우 제발', '어제', () => push(room)),
        item('mom', '엄마', '밥은 먹었니', '어제', busy),
        h('.ml-note', '맨 위 오른쪽의 톱니바퀴에서 설정을 엽니다.')));

    /* ---- 내 폰에서 본 한지우와의 방: 11월 3일 뒤로는 내 말뿐이다 ---- */
    const room = () => {
      const R = G.msgr.room('me');
      const all = (R.old || []).concat(R.msgs).filter((m) => m.t < '2026-11-03' || (m.f === 'me' && m.t > '2026-11-04'));
      const body = h('.mr-body');
      let day = '';
      all.forEach((m) => {
        if (U.day(m.t) !== day) { day = U.day(m.t); body.appendChild(h('.mr-day', U.dateLong(m.t))); }
        const out = m.f === 'me';
        body.appendChild(h('.msg' + (out ? '.out' : '.in') + '.first', out ? null : avatar('jiwoo'),
          h('.mc', out ? null : h('.nm', '한지우'), h('.row', h('.bub', tpl(m.x)), h('.meta', h('time', U.time(m.t)))))));
      });
      const el = h('.app.room', head('한지우'), body, h('.mr-foot', h('.mr-left', blocked() ? '10월 30일 뒤로, 이 방에는 내가 보낸 말만 있다.' : '차단을 해제했습니다.')));
      requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
      setTimeout(() => G.ui.monoOnce('myp:room', ['내 폰의 이 방.', '11월 3일 뒤로는 내가 보낸 말뿐이다. 한지우의 말은 한 줄도 오지 않았다.', '나는 그걸 "한지우가 갠톡을 씹는다"고만 생각했다.']), 600);
      return el;
    };

    /* ---- 설정 ---- */
    const row = (t, sub, fn) => h('button.set-row', { type: 'button', on: { click: fn } }, h('b', t), sub ? h('span', sub) : null);
    const settings = () => h('.app.a2', head('모아톡 설정'),
      h('.set-list',
        row('프로필', tpl('{me}'), () => G.ui.mono('프로필은 그대로다. 그놈이 쓰고 간 내 이름, 내 사진.')),
        row('알림', '켜짐', () => G.ui.mono('건드릴 일은 없다.')),
        row('차단 친구 관리', blocked() ? '1명' : '0명', () => push(blockList)),
        h('p.set-note', '모아톡 9.2.1')));

    /* ---- 차단 친구 관리 ---- */
    const blockList = () => {
      const el = h('.app.a2', head('차단 친구 관리'),
        blocked()
          ? h('.set-list',
            h('.blk-row', avatar('jiwoo'), h('.blk-main', h('b', '한지우'), h('span', '2026. 11. 3. 오후 2:22에 차단함')),
              h('button.blk-btn', { type: 'button', on: { click: confirm } }, '차단 해제')),
            h('p.set-note', '차단한 친구가 보낸 메시지는 받지 않습니다.\n상대방은 차단된 사실을 알 수 없습니다.'))
          : h('.a2-empty', '차단한 친구가 없습니다'));
      if (blocked()) setTimeout(() => G.ui.monoOnce('myp:blocked', ['…있다.', '한지우. 11월 3일 오후 2시 22분에 차단함.', '"보냈어." 그 말을 받자마자, 자기가 쓴 말을 지우고 눌러 놓고 간 것이다.']), 500);
      return el;
    };
    function confirm() {
      const sheet = h('.blk-sheet', h('.blk-card', h('b', '한지우 님의 차단을 해제할까요?'), h('p', '해제하면 한지우 님이 보낸 메시지를 다시 받습니다.'),
        h('.blk-acts', h('button', { type: 'button', on: { click: () => sheet.remove() } }, '취소'), h('button.is-go', { type: 'button', on: { click: () => { sheet.remove(); unblock(); } } }, '해제'))));
      myp.appendChild(sheet);
    }
    async function unblock() {
      G.store.flag('unblocked', 1);
      show(blockList());
      G.ui.toast('한지우 님의 차단을 해제했습니다');
      await U.wait(1500);
      await G.ui.mono(['3주 동안, 이 한 줄이 우리 사이에 있었다.', '한지우의 폰을 다시 집어 들었다.']);
      myp.classList.add('out');
      await U.wait(600);
      myp.remove();
      myp = null;
      vanish();
    }

    push(home);
    setTimeout(() => G.ui.monoOnce('myp:home', ['내 폰이다.', '모아톡. 그놈은 내 계정으로 들어와 한지우에게 말을 걸었다.', '그리고 무언가를 해 놓고 나갔다.']), 700);
  }

  /* ================= 숫자 1이 사라진다 ================= */
  async function vanish() {
    const s = st();
    G.nav.home();
    await U.wait(350);
    G.store.flag('open:me', 1);
    G.msgr.openRoom('me');
    await U.wait(700);
    const view = G.nav.top();
    const body = view && view.el.querySelector('.mr-body');
    if (body && !s.flags.allread) {
      const foot = view.el.querySelector('.mr-foot');
      if (foot) foot.replaceChildren(h('.mr-left', ' '));
      body.scrollTop = 0;
      await U.wait(900);
      const us = Array.from(body.querySelectorAll('.msg.out .meta .u'));
      const fast = G.speed === 0;
      for (let i = 0; i < us.length; i++) {
        const u = us[i], msg = u.closest('.msg');
        const left = us.length - 1 - i;
        if (!fast) {
          const top = msg.offsetTop - body.clientHeight * 0.42;
          body.scrollTo({ top: Math.max(0, top), behavior: i < 8 || left < 8 ? 'smooth' : 'auto' });
        }
        u.classList.add('gone');
        if (G.sfx && !fast) G.sfx.play('read', i);
        msg.classList.add('is-read');
        setTimeout(() => u.remove(), 380);
        if (!fast) await U.wait(left < 3 ? 1300 : left < 8 ? 620 : i < 5 ? 640 : i < 12 ? 300 : 75);
      }
      G.store.flag('allread', 1);
      if (!fast) await U.wait(1400);
    }
    await G.ui.mono(['1이 전부 사라졌다.', '읽는 데 3주가 걸렸다.']);
    const all = recCount() >= oldPhotos().length;
    const foot = view && view.el.querySelector('.mr-foot');
    const next = h('button.mr-opt.fin-next', { type: 'button', on: { click: epilogue } }, '폰을 덮는다');
    if (foot && all) {
      foot.replaceChildren(h('.fin-draft', h('small', '보내지 않은 메시지'), h('p', LAST)), h('.mr-pick', next));
      if (body) body.scrollTop = body.scrollHeight;
      await U.wait(900);
      await G.ui.mono(['입력창에, 보내지 않은 말이 남아 있다.', '한지우가 썼다가 끝내 보내지 않은 말.']);
    } else if (foot) {
      foot.replaceChildren(h('.mr-pick', next));
    } else epilogue();
  }

  /* ================= 뒷이야기 ================= */
  let epiBusy = false;
  async function epilogue() {
    if (epiBusy) return;
    epiBusy = true;
    const s = st(), e = s.ending || 'A';
    if (e === 'C' && !s.flags.rejoined) {
      G.store.flag('rejoined', 1);
      G.msgr.append('g', { k: 'sys', f: 'sys', x: '{me} 님이 한지우 님을 초대했습니다.', beat: 'final' });
    }
    if (G.sfx) G.sfx.play('end');
    await G.cards(EPI[e], 'is-epi');
    const pic = (G.data.finalPhotos || {})[e];
    if (pic) await photoCard(pic, e === 'C' ? "'26 12 6" : '', e === 'C' ? '되찾은 카메라의 첫 장.' : '볕뉘농원. 11월 28일.');
    epiBusy = false;
    s.stage = 'credits';
    G.store.flush();
    G.bus.emit('state');
    showCredits();
  }
  /* 그림 파일이 있을 때만 보여 준다 */
  function photoCard(src, stamp, cap) {
    return new Promise((res) => {
      const img = new Image();
      img.onerror = () => res();
      img.onload = () => {
        const card = h('.fin-photo', { on: { click: () => { card.classList.add('out'); setTimeout(() => { card.remove(); res(); }, 400); } } },
          h('.fin-frame', img, stamp ? U.filmStamp(stamp) : null), h('p', cap), h('small', '화면을 누르면 다음'));
        layer().appendChild(card);
      };
      img.src = src;
    });
  }

  /* ================= 맺음말 ================= */
  function showCredits() {
    const s = st(), e = s.ending || 'A';
    const prev = document.querySelector('#overlays .end');
    if (prev) prev.remove();
    const mins = Math.max(1, Math.round(s.playMs / 60000));
    const hints = Object.keys(s.hints).reduce((a, k) => a + s.hints[k], 0);
    const rec = recCount(), total = oldPhotos().length;
    const card = h('.end.credits',
      h('.cr-scroll',
        h('.end-k', `결말 ${e}`),
        h('h2', NAMES[e]),
        h('p.end-q', '「읽지 않음 1」', h('small', '끝')),
        h('.end-stats',
          h('div', h('b', mins >= 60 ? `${Math.floor(mins / 60)}시간 ${mins % 60}분` : `${mins}분`), h('span', '걸린 시간')),
          h('div', h('b', `${s.clips.length}개`), h('span', '담은 단서')),
          h('div', h('b', `${hints}번`), h('span', '본 힌트')),
          h('div', h('b', `${rec}/${total}`), h('span', '지우의 기록'))),
        rec < total ? h('p.cr-tip', `옛날 사진 ${total}장을 모두 열어 보면, 마지막 장면에서 한 가지가 더 보입니다.`) : h('p.cr-tip', '지우의 기록을 모두 찾았습니다.'),
        h('.end-btns',
          h('button.ti-btn', { type: 'button', on: { click: () => replay(card) } }, '다른 결말 보기 (마지막 통화부터)'),
          h('button.ti-btn.is-ghost', { type: 'button', on: { click: () => card.remove() } }, '폰을 더 살펴본다'),
          h('button.ti-btn.is-ghost', { type: 'button', on: { click: () => G.restart && G.restart() } }, '처음부터')),
        h('.cr-notes',
          h('b', '꼭 알아 두세요'),
          h('p', '메신저로 돈을 부탁받으면, 보내기 전에 먼저 전화로 목소리를 확인하세요. 이미 보냈다면 곧바로 경찰(112)과 거래 은행에 알려 지급정지를 요청해야 합니다. 빠를수록 돌려받을 가능성이 커집니다.'),
          h('b', '만든 방법'),
          h('p', '이 게임의 사진은 생성형 AI(ChatGPT, Gemini)로 만든 이미지입니다. 실제 인물이나 장소를 찍은 것이 아닙니다.'),
          h('p', '글과 프로그램은 AI(Claude)와 함께 만들었습니다.'),
          h('p', '글꼴: Pretendard (SIL Open Font License).'),
          h('b', '지어낸 이야기'),
          h('p', '이 이야기에 나오는 사람, 전화번호, 계좌번호, 앱, 은행, 가게, 농원은 모두 지어낸 것입니다. 실제와 같은 것이 있다면 우연입니다.'))));
    layer().appendChild(card);
  }
  function replay(card) {
    const s = st();
    delete s.flags['beat:c5-call'];
    delete s.flags.unblocked;
    delete s.flags.allread;
    delete s.flags.rejoined;
    ['myp:home', 'myp:room', 'myp:blocked'].forEach((k) => delete s.seen['mono:' + k]);
    if (s.live.g) s.live.g = s.live.g.filter((m) => m.beat !== 'final');
    s.ending = '';
    s.stage = 'play';
    G.store.flush();
    card.remove();
    G.nav.home();
    G.bus.emit('state');
    G.story.kick();
  }

  G.showCredits = showCredits;
  G.final = {
    async start() {
      const e = st().ending || 'A';
      if (st().flags.unblocked) return vanish();
      await G.cards(BRIDGE[e]);
      showMyPhone();
    },
  };
})(window.G);
