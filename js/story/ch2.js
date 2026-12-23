/* 2장 「사라진 돈」, 3장 「거짓말」 장면과 반응.
   결말로 이어지는 내용이 들어 있다. 직접 플레이하며 판단하려면 읽지 않는다. */
(function (G) {
  'use strict';
  const st = () => G.store.s;
  const MS = 'minseo', DH = 'dohyun';
  const answered = (ids) => ids.every((q) => st().answers[q]);
  const news = (text) => { G.ui.toast(text); G.notebook.nudge(); };

  /* ---------- 처음 볼 때 나오는 속마음 (2장부터) ---------- */
  const FIRST = {
    'bank:b-scam': ['3,000,000원.', '11월 3일 오후 2시 22분. 받는 사람 박성호.', '한 번에. 전부.'],
    'bank:b-gamja': ['11월 6일, 감자탕 38,000원.', '나랑 먹은 날이다. 내가 낸다니까 한지우가 됐다고 했다.', '그날 한지우 통장에는 20만 원도 없었다.'],
    'bank:b-deposit': '11월 20일 금요일 오후. 최영숙에게 2,500,000원. 통장에 8,000원이 남았다.',
    'bank:b-airport': '토요일 새벽 5시 31분. 김포공항 편의점. 여기서 폰을 두고 갔다.',
    'mkt:mk-cam': ['"대학 때부터 쓰던 카메라입니다. 급하게 팝니다."', '옛날 사진첩의 사진은 거의 다 이 카메라로 찍은 것이다.', '7년을 쓴 카메라를, 이틀 만에 팔았다.'],
    'mkt:mk-phone': '폰도 고장이 아니었다. 팔았다. 그래서 서랍 속 옛날 폰을 꺼낸 것이다.',
    'web:w-01': ['"모아톡 차단당하면 1 안 없어지나".', '한지우가 누구한테 차단을 당해.'],
    'web:w-04': ['"소액 대출 무직".', '…여기까지 갔었구나. 대출 광고 문자가 온 게 이것 때문이다.'],
    'web:w-10': '"친구한테 거짓말 들켰을 때". 목요일 밤 11시에 찾아본 것이다.',
    'cal:c-1205': '12월 5일. "끝." 뭐가 끝나는 걸까.',
    'cal:c-1105': '11월 5일. "10시. 민원실." 무슨 민원실.',
    'contact:ct-mom': '어머니. 생일이 적혀 있다. 1968년 3월 8일.',
    'alarm:a-0410': '토요일 새벽 4시 10분에 한 번 울리게 해 둔 알람.',
    'alarm:a-0540': ['매일 5시 40분. 11월 22일 일요일부터.', '한지우는 그날부터 매일 새벽에 일어날 생각이다. 어디서?'],
    'room:self': ['\'나와의 채팅\'. 한지우가 자기한테 적어 두는 방이다.', '한지우는 뭐든 적어 두는 애다.'],
  };
  const STALE = {
    'web:w-01': (s) => !!s.flags['saw:scam'] || s.ch >= 5,
    'cal:c-1105': (s) => !!s.answers.q10,
    'cal:c-1205': (s) => s.ch >= 5,
    'alarm:a-0540': (s) => s.ch >= 4,
    'mkt:mk-phone': (s) => false,
  };
  G.bus.on('seen', (key) => {
    const lines = FIRST[key];
    if (!lines || st().stage !== 'play' || st().ch < 2) return;
    if (STALE[key] && STALE[key](st())) return;  // 이미 답을 안 뒤에 처음 누르면 엉뚱한 말이 된다
    setTimeout(() => G.ui.mono(lines), 600);
  });

  /* ================= 2장 ================= */
  G.bus.on('bank:open', () => {
    if (st().ch < 2) return;
    setTimeout(async () => {
      const first = await G.ui.monoOnce('bank:open', ['열렸다.', '엄마 생일을 뒤집은 숫자. 한지우답다.', '은행 인증이 되니, 이제 도토리장터에도 들어갈 수 있다.']);
      if (first) news('수첩에 질문이 생겼다');
    }, 500);
  });
  G.bus.on('lock:fail', (id, n) => {
    if (id !== 'bank' || st().ch < 2) return;
    if (n === 1) G.ui.monoOnce('bank:fail1', '아니다. 잠금화면 번호와는 다른 여섯 자리다.');
    if (n === 3) G.ui.monoOnce('bank:fail3', '한지우는 비밀번호를 외우는 애가 아니다. 어딘가 적어 뒀을 것이다. 메모장.');
  });

  /* ---------- 도현: 누구냐 ---------- */
  G.story.def('c2-open', async (S) => {
    S.asWho = 'me';
    await S.wait(1500);
    if (!st().flags['c2:sync']) { S.flag('c2:sync', 1); news('연락처와 달력의 동기화가 끝났다'); await S.wait(900); }
    await S.say(DH, DH, '누구냐', { typing: 0 });
    await S.open(DH);
    await S.wait(700);
    await S.say(DH, DH, '지우 폰 왜 너한테 있어');
    const c = await S.choose(DH, ['나 {me이야}. 권도현, 나라고.', '그러는 넌 한지우가 어디 있는지 알아?'], '도현에게 뭐라고 답할까');
    if (c === 1) {
      await S.say(DH, DH, '누구냐고', { typing: 1300 });
      await S.mono('숨길 이유가 없다.');
      await S.send(DH, '나 {me이야}.');
    }
    await S.say(DH, DH, '{me}', { typing: 1900 });
    await S.say(DH, DH, '폰은');
    await S.send(DH, '김포공항 편의점. 한지우가 두고 갔대. 긴급 연락처가 나라서 나한테 전화가 왔어');
    await S.say(DH, DH, '편의점에 있었구나', { typing: 2400 });
    await S.send(DH, '있었구나? 너 뭐 알아?');
    await S.say(DH, DH, 'ㄴㄴ', { typing: 1700 });
    await S.say(DH, DH, '모름');
    await S.send(DH, '너 어젯밤 11시 52분에 한지우한테 "나와"라고 보냈잖아');
    await S.say(DH, DH, '봤냐', { typing: 1500 });
    await S.say(DH, DH, 'ㅇㅇ 보냄');
    await S.say(DH, DH, '근데 안 나옴');
    await S.say(DH, DH, '못 봤어');
    await S.choose(DH, ['진짜야?', '그럼 한지우는 그 밤에 어디로 갔는데'], '뭐라고 답할까');
    await S.say(DH, DH, '모름', { typing: 2000 });
    await S.say(DH, DH, '근데', { pause: 600 });
    await S.say(DH, DH, '신고는 하지 마');
    await S.send(DH, '왜');
    await S.say(DH, DH, '걔 멀쩡해', { typing: 1800 });
    await S.send(DH, '어디 있는지도 모른다며. 멀쩡한 건 어떻게 알아');
    await S.wait(1200);
    G.msgr.typing(DH, DH, true);
    await S.wait(2600);
    G.msgr.typing(DH, DH, false);
    await S.wait(1800);
    await S.say(DH, DH, '그냥 암', { typing: 1400 });
    await S.say(DH, DH, '기다려', { after: 900 });
    await S.mono(['권도현은 뭔가 안다.', '그런데 말을 안 한다. 누구를 위해서?']);
  });
  G.story.rule(2, 'c2-open');

  /* ---------- 민서: 30분 준다 ---------- */
  G.story.def('c2-plan', async (S) => {
    S.asWho = 'me';
    await S.wait(1100);
    await S.say(MS, MS, '야 도현이 뭐래', { typing: 0 });
    await S.open(MS);
    await S.wait(500);
    await S.send(MS, '들켰어ㅋㅋㅋ ㅋ 하나만 쳐 보라더니 바로 알더라');
    await S.say(MS, MS, '아 진짜');
    await S.say(MS, MS, '그래서');
    await S.send(MS, '어젯밤에 한지우를 못 봤대. 근데 신고는 하지 말래. 멀쩡하다고');
    await S.say(MS, MS, '뭐??');
    await S.say(MS, MS, '못 봤는데 멀쩡한 건 어떻게 알아');
    await S.say(MS, MS, '말이 돼??');
    await S.say(MS, MS, '됐고', { pause: 500 });
    await S.say(MS, MS, '신고하자');
    await S.say(MS, MS, '실종 신고');
    await S.say(MS, MS, '도박 빚에 쫓기는 거면 진짜 위험해');
    const c = await S.choose(MS, ['잠깐만. 폰에 은행 앱이 있어. 돈이 어디로 갔는지부터 보자', '권도현이 하지 말라는 데는 이유가 있을 거야'], '뭐라고 답할까');
    if (c === 1) {
      await S.say(MS, MS, '그 이유를 걔가 말을 안 하잖아');
      await S.send(MS, '폰에 은행 앱이 있어. 그것부터 볼게');
    }
    if (st().flags['open:bank']) {
      await S.say(MS, MS, '비번은');
      await S.send(MS, '벌써 열었어. 한지우는 뭐든 적어 두잖아');
      await S.say(MS, MS, '…그걸 풀었어?');
    } else {
      await S.say(MS, MS, '비번은');
      await S.send(MS, '몰라. 찾아볼게. 한지우는 뭐든 적어 두잖아');
    }
    await S.say(MS, MS, '30분', { pause: 500 });
    await S.say(MS, MS, '그 안에 뭐 안 나오면 나 112 누른다');
  });
  G.story.rule(2, 'c2-plan', () => G.story.done('c2-open'));

  /* ---------- 민서: 도박이 아니다 ---------- */
  G.story.def('c2-report', async (S) => {
    S.asWho = 'me';
    await S.wait(1500);
    if (!G.msgr.isOpen(MS)) await S.say(MS, MS, '30분 다 돼 간다', { typing: 0 });
    await S.open(MS);
    await S.wait(600);
    await S.send(MS, '서민서. 도박 아니야');
    await S.send(MS, '300을 재촉한 번호는 집 관리인이야. 재계약하려면 보증금을 300 올려야 했대. 말일까지');
    await S.say(MS, MS, '보증금??', { typing: 600 });
    await S.say(MS, MS, '사채가 아니고?');
    await S.send(MS, '어제 250을 냈어. 카메라 85, 폰 61, 패드 42. 거기에 너한테 50, 권도현한테 50');
    await S.say(MS, MS, '잠깐');
    await S.say(MS, MS, '폰도 진짜 판 거였네');
    await S.say(MS, MS, '고장은 무슨');
    await S.say(MS, MS, '근데 이상하잖아', { pause: 700 });
    await S.say(MS, MS, '걔 보증금 올려 줄 돈은 모아 놨다고 했었어');
    await S.say(MS, MS, '이번 달 초에 단톡에서');
    await S.send(MS, '있었어. 11월 3일까지는');
    await S.send(MS, '그날 오후 2시 22분에 박성호라는 사람한테 300만 원을 한 번에 보냈어. 통장에 21만 원 남기고');
    await S.say(MS, MS, '박성호가 누군데', { typing: 900 });
    await S.send(MS, '몰라. 연락처에도 없어');
    await S.wait(1300);
    await S.say(MS, MS, '야', { typing: 2200 });
    await S.say(MS, MS, '그거 사기 아니야?');
    const c = await S.choose(MS, ['…나도 그 생각 했어', '한지우가? 그 꼼꼼한 애가?'], '뭐라고 답할까');
    if (c === 1) {
      await S.say(MS, MS, '꼼꼼한 애도 당해');
      await S.say(MS, MS, '우리 엄마도 당할 뻔했어');
    }
    await S.say(MS, MS, '근데 그럼 왜 말을 안 해', { pause: 500 });
    await S.say(MS, MS, '당했으면 당했다고 하면 되잖아');
    await S.say(MS, MS, '왜 혼자 카메라를 팔아');
    await S.wait(1700);
    G.sms.deliver('s-bank', 'c2:result');
    await S.wait(900);
    G.notebook.nudge();
    await S.when(() => !!st().seen['sms:s-bank']);
    await S.wait(3200);
    await S.mono(['피해구제 신청. 11월 5일 접수.', '한지우는 사기를 당했다. 혼자 신고했다.', '그리고 한 푼도 돌려받지 못했다.']);
    G.endChapter(2);
  });
  G.story.rule(2, 'c2-report', () => answered(['q4', 'q5', 'q6']) && G.story.done('c2-plan'));
  G.bus.on('answer', (qid) => {
    if (st().ch !== 2 || answered(['q4', 'q5', 'q6'])) return;
    if (['q4', 'q5', 'q6'].filter((q) => st().answers[q]).length === 1) G.ui.monoOnce('c2:answer1', '하나씩 풀린다. 한지우가 숨긴 건 도박이 아닐지도 모른다.');
  });

  /* ================= 3장 ================= */
  G.story.def('c3-open', async (S) => {
    S.asWho = 'me';
    await S.wait(1300);
    await S.say(MS, MS, '야', { typing: 0 });
    await S.open(MS);
    await S.wait(500);
    await S.say(MS, MS, '사기당한 건 알겠어');
    await S.say(MS, MS, '근데 그걸 왜 숨겨');
    await S.say(MS, MS, '우리가 남이야?');
    await S.send(MS, '그건 나도 모르겠어');
    await S.say(MS, MS, '그리고 지금 어디 있는데', { pause: 500 });
    await S.say(MS, MS, '그게 먼저야');
    await S.say(MS, MS, '단톡 나간 게 11시 40분이잖아');
    await S.say(MS, MS, '아침엔 공항이고');
    await S.say(MS, MS, '그 사이에 뭘 했는지 폰에 남아 있을 거 아냐');
    await S.send(MS, '찾아볼게. 톡, 사진, 결제 내역. 다 시각이 찍혀 있으니까');
    await S.say(MS, MS, '도현이 "못 봤어"도 난 못 믿겠어');
    S.flag('q3:open', 1);
    await S.wait(500);
    news('수첩에 질문이 생겼다');
  });
  G.story.rule(3, 'c3-open');

  /* ---------- 민서의 거짓말 ---------- */
  G.story.def('c3-minseo', async (S) => {
    S.asWho = 'me';
    await S.wait(1500);
    if (!G.msgr.isOpen(MS)) await S.say(MS, MS, '뭐 나왔어', { typing: 0 });
    await S.open(MS);
    await S.wait(600);
    await S.send(MS, '금요일 밤 11시 52분에 권도현이 "나와"라고 보냈어');
    await S.send(MS, '0시 31분에 달리는 차 안에서 찍은 사진이 있고, 1시 10분에는 망원동 편의점에서 결제했어');
    await S.send(MS, '4시 10분에 알람, 5시 31분에 김포공항');
    await S.say(MS, MS, '망원?', { typing: 700 });
    await S.say(MS, MS, '망원이면 도현이네잖아');
    await S.say(MS, MS, '걔 못 봤다며!!');
    await S.say(MS, MS, '내가 진작 알아봤어');
    await S.say(MS, MS, '걔 처음부터 이상했다니까');
    await S.wait(700);
    await S.mono(['…그런데 서민서도.', '아침에 목요일 얘기를 하면서 "통화도 못 했고"라고 했다. 정말일까.']);
    await S.present(MS, {
      title: '민서의 말과 맞지 않는 기록을 내민다',
      accept: ['call:c-minseo', 'msg:ms-call'],
      near: {
        'call:c-13': '금요일 밤의 부재중이다. 민서가 못 했다고 한 건 목요일 통화다.',
        'call:c-14': '금요일 밤의 부재중이다. 민서가 못 했다고 한 건 목요일 통화다.',
        'call:c-19': '오늘 아침의 부재중이다. 민서가 못 했다고 한 건 목요일 통화다.',
        'sms:s-minseo-1': '오늘 아침의 문자다. 민서의 말과 부딪히지 않는다.',
        'msg:g-sold': '민서가 단톡방에서 터뜨린 말이다. 지금 따질 건 목요일의 통화다.',
      },
      wrong: ['이건 민서의 말과 부딪히지 않는다.', '민서는 목요일에 "통화도 못 했고"라고 했다. 그 말과 맞지 않는 기록이 필요하다. 통화 기록.'],
    });
    await S.send(MS, '목요일 밤 10시 10분. 37분 통화했네');
    await S.wait(900);
    await S.say(MS, MS, '…', { typing: 2800 });
    await S.say(MS, MS, '봤네');
    await S.say(MS, MS, '미안');
    await S.say(MS, MS, '숨기려던 건 아니고');
    await S.say(MS, MS, '아니다 숨겼어');
    await S.say(MS, MS, '그날 내가 전화로 물었어', { pause: 700 });
    await S.say(MS, MS, '너 도박하냐고');
    await S.say(MS, MS, '걔가 웃더라');
    await S.say(MS, MS, '웃고 나서 그랬어');
    await S.say(MS, MS, '"말할 수 없는 건 내 일이 아니라서야"', { id: 'ms-notmine' });
    await S.say(MS, MS, '난 그게 무슨 소린지 몰라서 더 화냈고');
    await S.say(MS, MS, '37분 중에 30분은 내가 소리 지른 거야');
    await S.say(MS, MS, '그러고 다음 날 단톡에서 내가 다 터뜨렸잖아', { pause: 700 });
    await S.say(MS, MS, '걔가 나간 게 나 때문인 것 같아서');
    await S.say(MS, MS, '그래서 말 못 했어');
    const c = await S.choose(MS, ['네 탓 아니야. 걱정돼서 그런 거잖아', '…왜 거짓말했어. 우린 지금 한지우를 찾고 있는데'], '뭐라고 답할까');
    if (c === 0) {
      await S.say(MS, MS, '난 걱정을 그렇게밖에 못 해');
      await S.say(MS, MS, '알아');
    } else {
      await S.say(MS, MS, '미안');
      await S.say(MS, MS, '무서웠어');
      await S.say(MS, MS, '내가 쫓아낸 걸까 봐');
    }
    await S.mono('"말할 수 없는 건 내 일이 아니라서야." …그럼 누구의 일인데.');
    await S.say(MS, MS, '도현이 잡아', { pause: 400 });
    await S.say(MS, MS, '차 사진 있다며');
    await S.say(MS, MS, '그거 내밀어');
    await S.say(MS, MS, '이번엔 지우인 척하지 말고');
    S.flag('c3:dohyun', 1);
    await S.wait(400);
    news('할 일이 생겼다: 도현에게 증거를 내민다');
  });
  G.story.rule(3, 'c3-minseo', () => !!st().answers.q7);

  /* ---------- 도현의 거짓말 ---------- */
  G.story.def('c3-dohyun', async (S) => {
    S.asWho = 'me';
    await S.open(DH);
    await S.wait(600);
    await S.send(DH, '권도현. 어젯밤에 한지우 못 봤다고 했지', { seen: 2600 });
    await S.say(DH, DH, 'ㅇㅇ', { typing: 1600 });
    await S.present(DH, {
      title: '도현의 말과 맞지 않는 기록을 내민다',
      accept: ['photo:r7'],
      near: {
        'msg:dh-out': '"나와"라고 보낸 건 도현도 인정했다. 안 나왔다고 우기면 그만이다. 둘이 만난 흔적을 내밀어야 한다.',
        'bank:b-mangwon': '망원동 편의점 결제. 도현의 동네다. 하지만 "망원에 편의점이 거기 하나냐"고 하면 할 말이 없다. 더 확실한 걸 찾자.',
        'contact:ct-dohyun': '"망원동. 차 있음." 도현에게 차가 있다는 건 알겠다. 어젯밤 그 차에 한지우가 탔다는 걸 보여 줘야 한다.',
        'photo:o10': '이건 2021년의 도현 차다. 먼저, 어젯밤 한지우가 누군가의 차에 탔다는 것부터 내밀자.',
        'bank:b-airport': '공항 편의점 결제. 한지우가 공항에 간 건 맞다. 도현과 만났다는 증거는 아니다.',
      },
      wrong: ['이걸 내밀어도 도현은 "못 봤어"라고 할 것이다.', '어젯밤 한지우가 혼자가 아니었다는 걸 보여 줄 기록이 필요하다.'],
    });
    await S.send(DH, '오늘 0시 31분. 달리는 차 안에서 찍은 사진이야. 한지우는 차가 없어');
    await S.say(DH, DH, '택시겠지', { typing: 2400 });
    await S.say(DH, DH, '차 사진 하나로 뭘');
    await S.mono(['택시 룸미러에 저런 게 달려 있을 리가 없다.', '저 필름통. 어디서 봤다.']);
    await S.present(DH, {
      title: '그 차가 누구 차인지 보여 주는 것을 내민다',
      accept: ['photo:o10'],
      near: {
        'photo:r7': '방금 내민 사진이다. 이 차가 누구 차인지 보여 줄 다른 사진이 필요하다.',
        'contact:ct-dohyun': '"망원동. 차 있음." 도현에게 차가 있다는 건 알겠다. 그 차가 사진 속 그 차라는 걸 보여 줘야 한다.',
        'bank:b-mangwon': '망원동 편의점. 정황은 맞는다. 하지만 도현은 또 발뺌할 것이다. 룸미러의 필름통을 보여 주자.',
        'photo:o11': '강릉에서 찍은 사진이다. 차는 안 나온다. 같은 날 아침 사진을 보자.',
      },
      wrong: ['이걸로는 그 차가 누구 차인지 알 수 없다.', '룸미러에 달린 필름통. 옛날 사진첩에 같은 것이 찍힌 사진이 있다.'],
    });
    await S.send(DH, '2021년 8월. 강릉 가는 길. 네 차야');
    await S.send(DH, '룸미러의 필름통은 한지우가 달아 준 거고. 어젯밤 사진에도 똑같은 게 달려 있어', { seen: 3000 });
    await S.wait(1500);
    G.msgr.typing(DH, DH, true);
    await S.wait(2800);
    G.msgr.typing(DH, DH, false);
    await S.wait(2400);
    await S.say(DH, DH, 'ㅇㅇ', { typing: 1500 });
    await S.say(DH, DH, '내 차');
    await S.say(DH, DH, '어젯밤에 우리 집에서 재움');
    await S.say(DH, DH, '새벽에 공항까지 태워다 줬고');
    await S.send(DH, '어디로 갔는데');
    await S.say(DH, DH, '제주', { typing: 2500 });
    await S.say(DH, DH, '귤 농장', { id: 'dh-farm' });
    await S.say(DH, DH, '볕뉘농원이라는 데');
    await S.say(DH, DH, '2주면 옴');
    await S.say(DH, DH, '삼촌 아는 분 농장이라 안전함');
    await S.send(DH, '귤 농장?? 한지우가 왜');
    await S.say(DH, DH, '돈', { typing: 1700 });
    await S.say(DH, DH, '일당 11', { id: 'dh-pay' });
    await S.say(DH, DH, '숙식 줌');
    await S.send(DH, '아침에 010-1560-4471에서 부재중이 세 통 왔어. 거기야?');
    await S.say(DH, DH, '사장님 폰', { id: 'dh-boss' });
    await S.say(DH, DH, '지우가 빌려서 건 거임');
    await S.say(DH, DH, '자기 폰에');
    await S.say(DH, DH, '나한테도 한 통 왔었음');
    await S.say(DH, DH, '폰 잃어버렸다고');
    await S.say(DH, DH, '그래서 멀쩡하다고 한 거');
    await S.send(DH, '왜 말 안 했어. 서민서랑 나는 밤새');
    await S.say(DH, DH, '지우가 말하지 말랬음', { typing: 2200 });
    await S.choose(DH, ['돈이 없으면 우리한테 말하면 되잖아. 왜 제주까지 가', '왜. 왜 우리한테 숨겨'], '뭐라고 답할까');
    await S.say(DH, DH, '그건 내가 말 못 함', { typing: 2400 });
    await S.say(DH, DH, '약속함');
    await S.wait(1800);
    G.msgr.typing(DH, DH, true);
    await S.wait(2600);
    G.msgr.typing(DH, DH, false);
    await S.wait(1600);
    await S.say(DH, DH, '근데', { typing: 1200, after: 2200 });
    await S.say(DH, DH, '걔가, 너한테만은 절대 말하지 말랬어', { typing: 2800, after: 3400 });
    G.endChapter(3);
  });
  G.story.rule(3, 'c3-dohyun', () => !!st().flags['c3:dohyun']);
})(window.G);
