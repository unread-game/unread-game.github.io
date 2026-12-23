/* 1장 「나간 사람」 장면과 반응 */
(function (G) {
  'use strict';
  const st = () => G.store.s;
  const MS = 'minseo', DH = 'dohyun';

  /* ---------- 처음 볼 때 나오는 속마음 ---------- */
  const FIRST = {
    'app:msgr': ['모아톡. 한지우의 대화 목록이다.', '그 가운데 자물쇠가 걸린 방이 하나 있다.'],
    'room:g': ['어젯밤 그 방. 한지우 쪽에서는 \'나간 대화방\'으로 남아 있다.', '11월 8일부터의 대화만 있다. 폰을 바꾼 날부터.'],
    'room:mom': ['한지우가 어제 보낸 말 옆에 주황색 1이 붙어 있다.', '상대가 아직 안 읽었다는 표시다. 어머니는 톡을 늦게 보신다.'],
    'room:dohyun': ['권도현과의 방. 어젯밤 11시 52분. "나와".', '도현은 오늘 아침에 한 마디도 안 보냈다. 민서랑 나는 밤새 보냈는데.'],
    'sms:s-mgr': ['…이게 뭐야.', '저장도 안 된 번호가 한지우한테 300을 달라고 한다.'],
    'memo:m-count': '300에서 12까지. 줄어드는 숫자. 뭘 세고 있던 거지.',
    'memo:m-dont': ['"밥은 내가 살 것."', '…그래서 내가 산다고 할 때마다 됐다고 했나.'],
    'call:010-1560-4471': ['저장 안 된 번호. 11월 14일에는 한지우가 먼저 걸었다. 6분.', '그리고 오늘 아침, 그쪽에서 세 번이나 걸어 왔다.'],
    'photo:r7': ['오늘 0시 31분. 달리는 차 안에서 찍었다.', '한지우는 차가 없다.'],
    'photo:o1': '개총 날. 2019년 3월 4일. 이 사진을 아직도 배경으로 쓰고 있었네.',
    'album:hidden': '숨긴 항목. 네 자리 비밀번호. 지금은 짐작 가는 게 없다.',
  };
  G.bus.on('seen', (key) => {
    const lines = FIRST[key];
    if (!lines || st().stage !== 'play') return;
    if (key === 'room:dohyun' && st().flags['dohyun:go']) return;
    if (key === 'album:hidden' && st().flags.restored) return;
    if (st().ch > 1 && (key === 'room:dohyun' || key === 'room:g' || key === 'app:msgr')) return;
    setTimeout(() => G.ui.mono(lines), key.indexOf('app:') === 0 ? 450 : 700);
  });

  /* ---------- 잠금화면 ---------- */
  G.bus.on('lock:shown', () => {
    setTimeout(() => G.ui.monoOnce('lock:first', ['한지우의 폰. 2019년에 쓰던 그 옛날 폰이다.', '화면이 잠겨 있다. 여섯 자리.']), 900);
  });
  G.bus.on('unlock', () => {
    setTimeout(() => G.ui.monoOnce('unlock', ['열렸다. 한지우는 7년째 비밀번호가 그대로다.', '남의 폰을 뒤지는 건 처음이다. …미안, 한지우. 어디 있는지만 알면 덮을게.']), 650);
  });

  /* ---------- 잠긴 방 ---------- */
  G.bus.on('room:locked', (id) => {
    if (id !== 'me' || st().ch >= 5) return;
    setTimeout(() => G.ui.monoOnce('locked:me', ['잠긴 대화를 누르니 내 이름이 뜬다.', '한지우는 왜 나랑 하는 방만 잠가 놨을까.']), 500);
  });
  G.bus.on('album:locked', (id) => {
    if (id !== 'hidden' || st().flags.restored) return;
    setTimeout(() => G.ui.monoOnce('locked:album', ['숨긴 항목. 네 자리 비밀번호.', '지금은 짐작 가는 게 없다.']), 500);
  });
  G.bus.on('lock:fail', (id, n) => {
    if (id !== 'me' || st().ch >= 5) return;
    if (n === 1) G.ui.monoOnce('locked:me:1', '네 자리다. 잠금화면 번호와는 다르다.');
    if (n === 2) G.ui.monoOnce('locked:me:2', ['힌트가 떴다. "처음 말 건 시각".', '누가 누구한테? …지금은 알 방법이 없다. 나중에 다시 오자.']);
  });

  /* ---------- 민서 1: 읽었네?? ---------- */
  G.story.def('minseo1', async (S) => {
    await S.open(MS);
    await S.wait(1500);
    await S.say(MS, MS, '읽었네??', { typing: 700 });
    await S.say(MS, MS, '야');
    await S.say(MS, MS, '한지우');
    await S.say(MS, MS, '어디야');
    await S.say(MS, MS, '왜 이제 읽어');
    const c = await S.choose(MS, [
      { t: '민서야, 나 {me이야}. 한지우 폰을 내가 갖고 있어.' },
      { t: '미안.' },
      { t: '(아무 답도 하지 않는다)', quiet: true },
    ], '민서에게 뭐라고 답할까');
    if (c === 1) {
      await S.say(MS, MS, '미안이 다야??');
      await S.say(MS, MS, '어디냐고');
      await S.say(MS, MS, '사람이 밤새 걱정했는데');
      await S.mono('…못 하겠다. 민서를 속일 이유가 없다.');
      await S.send(MS, '민서야, 사실 나 {me이야}. 한지우 폰을 내가 갖고 있어.');
    } else if (c === 2) {
      await S.wait(2600);
      await S.say(MS, MS, '읽고 씹어??');
      await S.say(MS, MS, '야!!');
      await S.mono('이러다 민서가 신고부터 하겠다. 말하자.');
      await S.send(MS, '민서야, 나 {me이야}. 한지우 폰을 내가 갖고 있어.');
    }
    await S.say(MS, MS, '??', { typing: 500 });
    await S.say(MS, MS, '뭔 소리야');
    await S.say(MS, MS, '{me}?');
    await S.say(MS, MS, '왜 니가 지우 폰을 갖고 있어');
    await S.send(MS, '아침에 김포공항 편의점에서 전화 왔어. 손님이 폰을 두고 갔다고');
    await S.send(MS, '긴급 연락처에 내 번호가 있었대');
    await S.send(MS, '지금 폰 받아서 공항에 앉아 있어ㅋㅋㅋ 아니 웃을 일이 아닌데');
    await S.say(MS, MS, '공항???');
    await S.say(MS, MS, '걔가 공항을 왜 가');
    await S.say(MS, MS, '비행기 탔어??');
    await S.send(MS, '몰라. 그래서 폰을 열어 봤어');
    await S.say(MS, MS, '비번은 어떻게 알고');
    await S.send(MS, '옛날부터 그날이잖아. 개총 날');
    await S.say(MS, MS, '아');
    await S.say(MS, MS, '아직도 그거야');
    await S.say(MS, MS, '야 그럼 좀 뒤져 봐', { pause: 500 });
    await S.say(MS, MS, '걔 요즘 이상했잖아');
    await S.say(MS, MS, '돈도 그렇고');
    const c2 = await S.choose(MS, ['남의 폰을 뒤지는 건 좀 그런데', '이미 보고 있어'], '뭐라고 답할까');
    if (c2 === 0) {
      await S.say(MS, MS, '지금 그게 문제야??');
      await S.say(MS, MS, '사람이 없어졌는데');
    } else {
      await S.say(MS, MS, '잘했어');
    }
    await S.say(MS, MS, '문자랑 메모 같은 거 봐');
    await S.say(MS, MS, '사진도');
    await S.send(MS, '넌 요즘 한지우랑 연락했어? 뭐 들은 거 없어?');
    await S.wait(900);
    await S.say(MS, MS, '없어', { typing: 2600 });
    await S.say(MS, MS, '목요일에 카메라 판 거 톡으로 물어봤는데 대답 안 했어');
    await S.say(MS, MS, '통화도 못 했고');
    await S.say(MS, MS, '나 지금 그쪽으로 갈까', { pause: 600 });
    await S.send(MS, '아니야. 일단 내가 좀 볼게. 뭐 나오면 바로 말할게');
    await S.say(MS, MS, '알았어');
    await S.say(MS, MS, '이 방으로 톡해');
    await S.say(MS, MS, '지우 폰으로');
    S.flag('q:open', 1);
    await S.wait(500);
    G.ui.toast('수첩에 질문이 생겼다');
    G.notebook.nudge();
  });

  /* ---------- 민서 2: 알아낸 것을 말한다 ---------- */
  G.story.def('minseo2', async (S) => {
    await S.wait(1200);
    if (!G.msgr.isOpen(MS)) await S.say(MS, MS, '야 뭐 나왔어', { typing: 0 });
    await S.open(MS);
    await S.wait(700);
    await S.send(MS, '찾았어. 근데 좀 이상해');
    await S.send(MS, '저장도 안 된 번호가 문자로 300을 재촉했어. 말일까지라고');
    await S.send(MS, '한지우는 맞춰 드리겠다고 답했고, 어제 250을 줬나 봐');
    await S.say(MS, MS, '300???', { typing: 600 });
    await S.say(MS, MS, '누가');
    await S.say(MS, MS, '저장도 안 된 번호가 돈 달라고 문자를 보내?');
    await S.send(MS, '그리고 짐을 싸서 나갔어. 장화, 장갑, 멀미약. 공항 가는 길도 미리 찾아 놨고');
    await S.say(MS, MS, '뭐야 그게');
    await S.say(MS, MS, '도망간 거잖아');
    await S.say(MS, MS, '카메라 팔고 폰 팔고 우리한테 빌리고', { pause: 700 });
    await S.say(MS, MS, '그 돈이 다 그 번호한테 간 거네');
    await S.say(MS, MS, '야 이거 사채 아니야??');
    await S.wait(1400);
    await S.say(MS, MS, '…도박이네', { typing: 2200 });
    await S.say(MS, MS, '걔 도박한 거야');
    const c = await S.choose(MS, ['한지우가 도박을 한다고? 말이 돼?', '…나도 그 생각 했어'], '뭐라고 답할까');
    if (c === 0) {
      await S.say(MS, MS, '그럼 뭔데');
      await S.say(MS, MS, '설명되는 게 그거밖에 없잖아');
    } else {
      await S.say(MS, MS, '나도 믿기 싫어');
    }
    await S.say(MS, MS, '도현이는 뭔가 알아', { pause: 700 });
    await S.say(MS, MS, '목요일에 내가 물어봤거든');
    await S.say(MS, MS, '지우가 너한테도 빌렸냐고');
    await S.say(MS, MS, '한참 있다가 ㅇㅇ 이러더라');
    await S.say(MS, MS, '그러고는 내 톡을 안 봐');
    await S.send(MS, '권도현은 원래 그렇긴 한데ㅋㅋㅋ');
    await S.say(MS, MS, '아니야 이번엔 달라');
    await S.say(MS, MS, '걔 어제도 지우 편만 들었잖아');
    await S.say(MS, MS, '내가 물으면 입 닫아');
    await S.say(MS, MS, '지우 폰으로 보내 봐', { pause: 600 });
    await S.say(MS, MS, '지우인 척하고');
    const c2 = await S.choose(MS, ['그건 좀 아닌 것 같은데', '…해 볼게'], '뭐라고 답할까');
    if (c2 === 0) {
      await S.say(MS, MS, '지우가 어디 있는지도 모르잖아 지금');
      await S.say(MS, MS, '가릴 때야??');
      await S.send(MS, '…알았어. 해 볼게');
    }
    await S.say(MS, MS, '들키지 마');
    await S.say(MS, MS, '걔 말투 알지');
    await S.say(MS, MS, '짧게. 마침표.');
    S.flag('dohyun:go', 1);
    await S.wait(400);
    G.ui.toast('할 일이 생겼다: 도현을 떠본다');
    G.notebook.nudge();
    // 이미 도현 방에 들어가 있으면 다시 들어오지 않아도 시작한다
    if (G.msgr.isOpen(DH) && !G.story.started('dohyun')) G.story.run('dohyun');
  });

  /* ---------- 도현: ㅋ 하나만 쳐봐 ---------- */
  G.story.def('dohyun', async (S) => {
    await S.open(DH);
    await S.wait(500);
    await S.choose(DH, ['뭐 해.', '어제는 고마웠어.', '나 좀 도와줘.'], '지우인 척 보낼 말을 고른다', { unseen: true });
    await S.wait(4600); // 도현은 답이 늦다. 1이 한참 남아 있다
    S.seen(DH);
    await S.wait(1700);
    G.msgr.typing(DH, DH, true);
    await S.wait(2400);
    G.msgr.typing(DH, DH, false);
    await S.wait(2100);
    await S.say(DH, DH, 'ㅋ 하나만 쳐봐', { typing: 1500, after: 300 });
    const c = await S.choose(DH, ['ㅋ', 'ㅋ.', '갑자기 왜.'], '지우라면 어떻게 칠까', { seen: 1100 });
    await S.wait(900);
    await S.say(DH, DH, ['지우는 하라면 안 함', '지우는 ㅋ에 점 안 찍음', '지우면 안 물어봄'][c], { typing: 2300, after: 1500 });
    await S.say(DH, DH, '…너 지우 아니지?', { typing: 1900, after: 2800 });
    G.endChapter(1);
  });

  /* ---------- 장면을 여는 조건 ---------- */
  const Q1 = () => G.data.questions.filter((q) => (q.ch || 1) === 1);
  const allAnswered = () => Q1().every((q) => st().answers[q.id]);
  G.bus.on('room:open', (id) => {
    if (st().stage !== 'play' || st().ch !== 1) return;
    if (id === MS && !G.story.started('minseo1')) G.story.run('minseo1');
    if (id === DH && st().flags['dohyun:go'] && !G.story.started('dohyun')) G.story.run('dohyun');
  });
  G.bus.on('answer', (qid) => {
    if (st().ch !== 1) return;
    const n = Q1().filter((q) => st().answers[q.id]).length;
    if (!allAnswered()) { if (n === 1) G.ui.monoOnce('answer:1', '하나 맞췄다. 남은 질문도 폰 안에 답이 있을 것이다.'); return; }
    if (!G.story.started('minseo2')) G.story.run('minseo2');
  });
})(window.G);
