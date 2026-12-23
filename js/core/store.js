/* 진행 상태와 저장. localStorage 한 곳에만 쓴다. */
(function (G) {
  'use strict';
  const KEY = 'unread1.save.v1';
  const fresh = () => ({
    v: 1,
    name: '',
    stage: 'title', // title → prologue → play → end1
    ch: 1,
    chMs: 0, // 이번 장에서 흐른 시간
    playMs: 0, // 전체 플레이 시간
    flags: {}, // 이야기 진행 표시
    read: {}, // 방별로 읽은 메시지 수
    live: {}, // 방별로 플레이 중에 새로 온 메시지
    pending: null, // 고르기를 기다리는 선택지
    clips: [], // 수첩에 담은 단서
    answers: {}, // 푼 질문
    hints: {}, // 본 힌트 수
    seen: {}, // 열어 본 것들
    fails: {}, // 비밀번호 틀린 횟수
    multi: {}, // 여러 개를 붙여야 풀리는 질문에 붙인 단서
    smsNew: {}, // 문자 대화별 새로 온 수
    smsLive: {}, // 플레이 중에 보낸 문자
    smsPending: null, // 고르기를 기다리는 문자
    ending: '', // 고른 결말 A/B/C
    opt: { fast: false },
  });
  let timer = null;
  const store = (G.store = {
    s: fresh(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const d = JSON.parse(raw);
          if (d && d.v === 1) { this.s = Object.assign(fresh(), d); return true; }
        }
      } catch (e) { console.warn('저장 불러오기 실패', e); }
      return false;
    },
    save() {
      clearTimeout(timer);
      timer = setTimeout(() => this.flush(), 250);
    },
    flush() {
      clearTimeout(timer);
      try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { console.warn('저장 실패', e); }
    },
    reset() {
      this.s = fresh();
      try { localStorage.removeItem(KEY); } catch (e) {}
    },
    hasSave() {
      try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(d && d.stage && d.stage !== 'title'); } catch (e) { return false; }
    },
    flag(k, v) {
      if (v === undefined) return this.s.flags[k];
      if (this.s.flags[k] === v) return v;
      this.s.flags[k] = v;
      this.save();
      G.bus.emit('flag', k, v);
      G.bus.emit('state');
      return v;
    },
    see(k) {
      if (this.s.seen[k]) return false;
      this.s.seen[k] = 1;
      this.save();
      G.bus.emit('seen', k);
      G.bus.emit('state');
      return true;
    },
  });

  /* 지금 보여도 되는 자료인가: ch(그 장부터), need(그 표시가 켜졌을 때), until(그 표시가 켜지면 숨김) */
  G.vis = (x) => !x || ((!x.ch || store.s.ch >= x.ch) && (!x.need || !!store.s.flags[x.need]) && (!x.until || !store.s.flags[x.until]));

  // 플레이 시간: 탭이 보일 때만 흐른다
  let last = Date.now();
  setInterval(() => {
    const now = Date.now(), dt = Math.min(now - last, 2000);
    last = now;
    if (document.hidden || store.s.stage !== 'play') return;
    store.s.playMs += dt;
    store.s.chMs += dt;
    if (Math.floor(store.s.playMs / 15000) !== Math.floor((store.s.playMs - dt) / 15000)) store.save();
    if (Math.floor(store.s.chMs / 60000) !== Math.floor((store.s.chMs - dt) / 60000)) G.bus.emit('tick');
  }, 1000);
  window.addEventListener('pagehide', () => store.flush());
  window.addEventListener('beforeunload', () => store.flush());
})(window.G);
