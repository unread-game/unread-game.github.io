/* 4장 「내가 보내지 않은 톡」, 5장 「모르는 번호」 장면과 반응.
   결말 내용이 들어 있다. 직접 플레이하며 판단하려면 읽지 않는다. */
(function (G) {
  'use strict';
  const st = () => G.store.s;
  const MS = 'minseo';
  const FARM = '010-1560-4471';
  const answered = (ids) => ids.every((q) => st().answers[q]);
  const news = (text) => { G.ui.toast(text); G.notebook.nudge(); };

  /* ================= 4장 ================= */
  /* ---------- 말 없는 전화 ---------- */
  G.story.def('c4-call', async (S) => {
    await S.wait(1700);
    const call = await G.call.incoming({ num: FARM, declineLine: '아침에 세 번 걸려 온 그 번호다. 받아야 한다.' });
    await call.silence(1600);
    await call.say('note', '(바람 소리.)', 2200);
    await call.choose(['여보세요?', '…한지우?']);
    await call.silence(2000);
    await call.say('note', '(누군가 숨을 들이쉰다.)', 2400);
    await call.say('me', '한지우 맞지? 나야. {me}.', 1600);
    await call.silence(2400);
    await call.say('note', '(숨소리. 그리고 끊겼다.)', 2600);
    await call.end('통화 종료');
    S.flag('c4:called', 1);
    await S.mono(['끊겼다.', '아무 말도 없었다. 숨소리뿐이었다.', '바로 다시 걸었다. "전원이 꺼져 있어…"']);
    S.flag('c4:redial', 1);
    await S.mono(['한지우다.', '사장님 폰을 빌려 자기 폰에 걸었는데, 내 목소리가 나온 것이다.', '그래서 끊었다. …내 목소리라서.']);
  });
  G.story.rule(4, 'c4-call');

  /* ---------- 민서: 백업을 열어 봐 ---------- */
  G.story.def('c4-minseo', async (S) => {
    S.asWho = 'me';
    await S.wait(900);
    await S.say(MS, MS, '도현이한테 다 들었어', { typing: 0 });
    await S.open(MS);
    await S.wait(500);
    await S.say(MS, MS, '제주라며');
    await S.say(MS, MS, '귤');
    await S.say(MS, MS, '하 진짜');
    await S.say(MS, MS, '살아 있으면 됐다');
    await S.send(MS, '방금 그 번호에서 전화가 왔어. 아무 말도 없이 숨소리만 내다가 끊었어');
    await S.say(MS, MS, '지우네', { typing: 900 });
    await S.say(MS, MS, '왜 말을 안 해');
    await S.send(MS, '내 목소리를 듣고 끊은 것 같아');
    await S.wait(900);
    await S.say(MS, MS, '도현이가 그러더라', { typing: 2200 });
    await S.say(MS, MS, '지우가 너한테만은 말하지 말랬다고');
    await S.say(MS, MS, '너 걔한테 뭐 잘못했어?');
    const c = await S.choose(MS, ['없어. 진짜로 없어', '…모르겠어. 있나 봐'], '뭐라고 답할까');
    if (c === 0) await S.say(MS, MS, '그럼 왜 너만이야');
    else await S.say(MS, MS, '생각해 봐');
    await S.say(MS, MS, '사기당한 게 11월 3일이라며', { pause: 500 });
    await S.say(MS, MS, '그때 톡은 이 폰에 없잖아');
    await S.say(MS, MS, '백업 있다고 뜨지 않았어?');
    await S.say(MS, MS, '그거 열어 봐');
    S.flag('c4:backup', 1);
    await S.wait(500);
    news('백업 내려받기가 끝났다');
  });
  G.story.rule(4, 'c4-minseo', () => G.story.done('c4-call'));

  G.bus.on('restore:shown', () => {
    if (st().ch !== 4) return;
    setTimeout(() => G.ui.monoOnce('c4:restore', ['백업 비밀번호. 여섯 자리.', '힌트는 "카메라 산 날".']), 500);
  });
  G.bus.on('restored', () => {
    setTimeout(async () => {
      await G.ui.mono(['대화가 돌아왔다. 11월 1일부터.', '대화 목록에 못 보던 방도 하나 생겼다. \'나와의 채팅\'.']);
      news('수첩에 질문이 생겼다');
    }, 900);
  });
  G.bus.on('answer', () => {
    if (st().ch !== 4) return;
    if (answered(['q8', 'q9'])) {
      setTimeout(() => G.ui.monoOnce('c4:link', ['11월 1일, 나는 모르는 링크를 눌렀다.', '11월 3일, 한지우는 300만 원을 보냈다.', '11월 4일, 나는 해킹당했다고 웃었다.', '…설마.']), 2600);
    }
  });
  G.bus.on('lock:fail', (id, n) => {
    if (st().ch !== 4) return;
    if (id === 'album:hidden' && n === 1 && st().flags.restored) G.ui.monoOnce('c4:album1', '네 자리. 한지우는 어딘가에 적어 뒀을 것이다.');
  });

  /* ---------- 숨긴 사진첩의 캡처 ---------- */
  G.story.def('c4-end', async (S) => {
    S.flag('saw:scam', 1);
    await S.wait(2000);
    await S.mono(['…내 이름이다.', '내 프로필. 내 이름. "지우야 바빠?"', '11월 3일 오후 2시 2분. 나는 그때 회사에 있었다.', '나는 이 톡을 보낸 적이 없다.']);
    if (!answered(['q8', 'q9', 'q10'])) {
      await S.mono('어떻게 이런 일이 생긴 걸까. 돌아온 대화에 답이 있을 것이다. 수첩의 질문을 마저 풀자.');
      await S.when(() => answered(['q8', 'q9', 'q10']));
      await S.wait(4200);
    }
    await S.wait(1200);
    await S.mono(['11월 1일에 내가 누른 링크.', '누군가 내 이름으로 한지우에게 말을 걸었다.', '한지우는 20분 만에, 가진 돈을 전부 보냈다.', '내가 아프다는 말 한마디에.']);
    G.endChapter(4);
  });
  G.story.rule(4, 'c4-end', () => !!st().seen['photo:h1']);

  /* ================= 5장 ================= */
  G.bus.on('chapter:start', (n) => { if (n === 5) G.store.flag('c5:go', 1); });
  G.bus.on('enter', () => { if (st().ch === 5) G.store.flag('c5:go', 1); });
  G.bus.on('room:locked', (id) => {
    if (id !== 'me' || st().ch !== 5) return;
    setTimeout(() => G.ui.monoOnce('c5:locked', ['"처음 말 건 시각".', '이제는 안다. 그놈이 한지우에게 처음 말을 건 시각.']), 500);
  });
  G.bus.on('lock:fail', (id) => {
    if (id !== 'me' || st().ch !== 5) return;
    setTimeout(() => G.ui.monoOnce('c5:fail', ['아니다.', '오후 2시 2분. 네 자리로 적는 방법이 하나 더 있다.']), 300);
  });
  G.bus.on('flag', (k) => {
    if (k !== 'open:me' || st().ch !== 5) return;
    setTimeout(() => G.ui.monoOnce('c5:opened', ['열렸다.', '…11월 3일부터, 한지우의 말마다 1이 붙어 있다. 나에게 닿지 않은 말들이다.', '맨 위부터 읽자. 하나도 빼지 않고.']), 700);
  });

  /* ---------- 끝까지 읽었다 ---------- */
  G.story.def('c5-read', async (S) => {
    await S.wait(1800);
    await S.mono(['안 씹었다. 여기 다 있었다.', '한지우는 3주 동안, 닿지 않는 방에 혼자 말을 걸고 있었다.', '내 폰에서 이 방은 그냥 조용한 방이었는데.', '"너라서."', '…전화해야 한다. 한지우한테.']);
    S.flag('q5:open', 1);
    await S.wait(400);
    news('수첩에 질문이 생겼다');
  });
  G.story.rule(5, 'c5-read', () => !!st().flags['open:me'] && !!st().seen['bottom:me']);

  /* ---------- 그 번호로 문자를 보낸다 ---------- */
  G.story.def('c5-sms', async (S) => {
    await S.wait(2800);
    S.flag('c5:sms', 1);
    if (!st().flags['c5:sent']) {
      await S.mono(['한지우에게는 폰이 없다. 닿을 수 있는 번호는 하나뿐이다.', '사장님 번호로 문자를 남기자.']);
      news('할 일이 생겼다: 그 번호로 문자를 보낸다');
      const i = await G.sms.ask('s-farm', [
        '한지우. 나 {me이야}. 네 폰은 내가 갖고 있어. 전화 줘.',
        '사장님, 한지우 친구 {me}입니다. 한지우에게 폰을 찾았다고 전해 주세요. 전화 기다리겠습니다.',
        '한지우. 네 폰 나한테 있어. 할 말도 있고. 전화해.',
      ], '010-1560-4471로 보낼 문자를 고른다');
      S.flag('c5:sent', i + 1);
    }
    await S.wait(2200);
    await S.mono(['보냈다.', '사장님 폰이다. 한지우가 언제 볼지는 모른다.', '기다린다.']);
  });
  G.story.rule(5, 'c5-sms', () => answered(['q11', 'q12']));

  /* ---------- 전화 ---------- */
  G.story.def('c5-call', async (S) => {
    const s = st();
    await S.wait(s.flags['c5:called'] ? 1200 : 7000);
    const call = await G.call.incoming({ num: FARM, declineLine: '한지우다. 받아야 한다.' });
    if (!s.flags['c5:called']) S.flag('c5:called', G.clock.str());
    await call.silence(1200);
    await call.say('note', '(바람 소리. 멀리서 개가 짖는다.)', 2400);
    await call.say('them', '…여보세요.');
    await call.choose(['한지우.', '나야.']);
    await call.say('them', '…{me}.', 2000);
    await call.say('them', '문자 봤어. 사장님이 보여 주셨어.');
    await call.say('them', '폰은 네가 갖고 있다며.');
    await call.say('me', '공항 편의점에서 전화가 왔어. 긴급 연락처가 나라서.');
    await call.say('them', '…아. 그거.');
    await call.say('them', '2019년에 넣어 놓고 안 바꿨네.');
    await call.say('them', '서랍에 넣어 둬. 올라가서 찾을게.');
    await call.silence(1400);
    await call.say('me', '한지우. 나 폰 열어 봤어.');
    await call.say('note', '(대답이 없다.)', 2600);
    await call.say('them', '…비밀번호는.');
    await call.say('me', '개총 날. 7년째 그대로더라.');
    await call.say('them', '…바꿀걸.');
    await call.say('them', '어디까지 봤어.', 1800);
    const e = await call.choose([
      '전부. 잠긴 방까지 다 읽었어.',
      '별거 안 봤어. …언제 와?',
      '혼자 읽기엔 너무 많더라. 민서도 알아야 해.',
    ], '뭐라고 말할까');
    s.ending = 'ABC'[e];
    G.store.save();
    if (e === 0) {
      await call.say('note', '(한참, 아무 소리도 나지 않는다.)', 3400);
      await call.say('them', '…그건 보라고 쓴 게 아닌데.');
      await call.say('me', '알아. 그래서 다 읽었어.');
      await call.say('them', '1402까지 풀었어?');
      await call.say('me', '응.');
      await call.say('them', '…', 1800);
      await call.say('them', '남의 폰 잠금은 누가 풀래.');
      await call.say('note', '(웃음소리. 그러다 소리가 젖는다.)', 3200);
      await call.say('them', '미안해하지 마.');
      await call.say('them', '그 말 들으려고 숨긴 게 아니야.');
      const k = await call.choose(['미안하다고 안 할게. 대신 고맙다고 할게.', '미안해. 딱 한 번만 말할게. 미안해.']);
      if (k === 0) await call.say('them', '…그건 받을게.');
      else { await call.say('them', '…한 번이다.'); await call.say('them', '두 번 하면 끊어.'); }
      await call.say('me', '다음 주 토요일에 갈게. 귤 따는 거 나도 시켜 줘.');
      await call.say('them', '일당 없어.');
      await call.say('me', '밥은 내가 살게.');
      await call.say('them', '…', 1600);
      await call.say('them', '그래. 이번엔 네가 사.');
      await call.say('note', '(바람 소리.)', 2000);
      await call.say('them', '끊는다. 사장님 폰이야.');
    } else if (e === 1) {
      await call.say('note', '(길게 숨을 내쉬는 소리.)', 2800);
      await call.say('them', '…그래.');
      await call.say('them', '12월 5일.');
      await call.say('them', '별일 아니야. 일 좀 하러 왔어.');
      await call.say('me', '귤 농장이라며. 권도현이 불었어ㅋㅋㅋ');
      await call.say('them', '…걔는 진짜.');
      await call.say('me', '올 때 귤 사 와. 한 박스.');
      await call.say('them', '무거워.');
      await call.say('me', '그럼 두 박스.');
      await call.say('note', '(짧게, 웃는 소리.)', 2200);
      await call.say('them', '알았어.');
      await call.say('them', '폰은 서랍에 넣어 둬. 보지 말고.');
      await call.say('me', '응. 안 봐.');
      await call.say('them', '끊는다.');
    } else {
      await call.say('them', '안 돼.', 1600);
      await call.say('them', '민서는 몰라도 돼.');
      await call.say('me', '서민서는 네가 도박하는 줄 알고 실종 신고를 하려고 했어.');
      await call.say('me', '권도현은 약속 지키느라 우리한테 거짓말을 했고.');
      await call.say('them', '…', 2000);
      await call.say('me', '네가 혼자 지려던 거, 넷이 나눠 들면 4분의 1이야. 내가 계산해 봤어.');
      await call.say('them', '네가 계산을 해.');
      await call.say('me', '150 나누기 11보다는 쉽더라.');
      await call.say('note', '(한참 뒤, 코를 훌쩍이는 소리.)', 3200);
      await call.say('them', '…메모까지 봤구나.');
      await call.say('them', '마음대로 해.');
      await call.say('them', '근데 민서한테는 내가 먼저 전화할게. 걔는 직접 안 들으면 또 화내.');
      await call.say('me', '응.');
      await call.say('them', '끊는다. 사장님 폰이야.');
    }
    await call.end('통화 종료');
    s.stage = 'final';
    G.store.flush();
    G.bus.emit('state');
    G.final.start();
  });
  G.story.rule(5, 'c5-call', () => !!st().flags['c5:sent'] && G.story.done('c5-sms'));
})(window.G);
