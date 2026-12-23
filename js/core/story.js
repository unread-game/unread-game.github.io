/* 이야기 진행기. '비트'는 한 번에 끝까지 가는 장면 단위다.
   도중에 창을 닫으면, 다음에 그 비트를 처음부터 다시 틀어 준다. */
(function (G) {
  'use strict';
  const U = G.util;
  const beats = {}, running = {};

  function purge(id) {
    const st = G.store.s;
    for (const r in st.live) {
      const n = st.live[r].length;
      st.live[r] = st.live[r].filter((m) => m.beat !== id);
      if (st.live[r].length !== n) {
        const total = G.msgr.room(r).msgs.length + st.live[r].length;
        if (st.read[r] > total) st.read[r] = total;
      }
    }
    if (st.pending && st.pending.beat === id) st.pending = null;
  }

  function ctx(id) {
    const S = {
      asWho: null, // 이 폰으로 보내는 말을 누가 쓴 것으로 적을지 (2장부터는 'me')
      wait: U.wait,
      flag: (k, v) => G.store.flag(k, v),
      mono: (l) => G.ui.mono(l),
      seen: (room) => G.msgr.seen(room),
      /* 그 방이 화면에 열릴 때까지 기다린다 */
      open(room) {
        if (G.msgr.isOpen(room)) return Promise.resolve();
        return new Promise((res) => { const off = G.bus.on('room:open', (r) => { if (r === room) { off(); res(); } }); });
      },
      /* 조건이 참이 될 때까지 기다린다 */
      when(test) {
        return new Promise((res) => {
          if (test()) return res();
          const off = G.bus.on('state', () => { if (test()) { off(); res(); } });
        });
      },
      /* 상대가 보낸다: 입력 중 표시 → 말풍선 */
      async say(room, from, text, o) {
        o = o || {};
        if (o.pause) await U.wait(o.pause);
        G.msgr.typing(room, from, true);
        await U.wait(o.typing != null ? o.typing : Math.min(2300, 420 + String(text).length * 46));
        G.msgr.typing(room, from, false);
        const m = { f: from, x: text, beat: id };
        if (o.id) m.id = o.id;
        if (o.k) { m.k = o.k; m.src = o.src; }
        G.msgr.append(room, m);
        await U.wait(o.after != null ? o.after : 430);
      },
      /* 이 폰에서 보낸다 */
      async send(room, text, o) {
        o = o || {};
        await U.wait(o.pause != null ? o.pause : 240);
        const m = { f: 'jiwoo', x: text, beat: id, as: o.as || S.asWho, u: 1 };
        if (o.id) m.id = o.id;
        G.msgr.append(room, m);
        if (o.unseen) return;
        await U.wait(o.seen != null ? o.seen : 520);
        G.msgr.seen(room);
        await U.wait(o.after != null ? o.after : 260);
      },
      /* 선택지. 고른 번호를 돌려준다 */
      async choose(room, opts, title, so) {
        opts = opts.map((o) => (typeof o === 'string' ? { t: o } : o));
        G.msgr.setPending({ room, opts, title, beat: id });
        const i = await G.msgr.waitPick();
        const o = opts[i];
        if (!o.quiet) await S.send(room, o.say || o.t, Object.assign({ pause: 100, as: o.as }, so));
        return i;
      },
      /* 증거 내밀기: 맞는 단서를 고를 때까지. 고른 단서를 돌려준다 */
      async present(room, o) {
        let n = 0;
        for (;;) {
          G.msgr.setPending({ room, kind: 'present', title: o.title, beat: id });
          const c = await G.msgr.waitPick();
          const key = c.k + ':' + c.id;
          if (o.accept.indexOf(key) >= 0) {
            await U.wait(120);
            G.msgr.append(room, { f: 'jiwoo', k: 'ev', x: c.label, src: c.src, beat: id, as: S.asWho, u: 1 });
            await U.wait(700);
            G.msgr.seen(room);
            return c;
          }
          const d = o.wrong || ['이걸 내밀어도 달라질 게 없다.', '이건 지금 할 얘기와 상관이 없다.'];
          await G.ui.mono((o.near && o.near[key]) || d[n++ % d.length]);
        }
      },
    };
    return S;
  }

  /* 장면을 여는 규칙: 그 장에서 조건이 맞으면 한 번 튼다 */
  const rules = [];
  function kick() {
    const st = G.store.s;
    if (st.stage !== 'play') return;
    rules.forEach((r) => { if (r.ch === st.ch && !st.flags['beat:' + r.id] && r.when(st)) G.story.run(r.id); });
  }
  let kickT = null;
  const kickSoon = () => { clearTimeout(kickT); kickT = setTimeout(kick, 30); };
  ['enter', 'chapter:start', 'answer', 'room:open', 'beat:done', 'flag', 'seen', 'restored', 'room:bottom'].forEach((ev) => G.bus.on(ev, kickSoon));

  G.story = {
    rule(ch, id, when) { rules.push({ ch, id, when: when || (() => true) }); },
    kick: kickSoon,
    def(id, fn) { beats[id] = fn; },
    done: (id) => G.store.s.flags['beat:' + id] === 'done',
    started: (id) => !!G.store.s.flags['beat:' + id],
    async run(id) {
      const st = G.store.s;
      if (!beats[id] || running[id] || st.flags['beat:' + id] === 'done') return;
      running[id] = true;
      purge(id);
      st.flags['beat:' + id] = 'run';
      G.store.save();
      G.bus.emit('state');
      try {
        await beats[id](ctx(id));
        st.flags['beat:' + id] = 'done';
        G.store.save();
        G.bus.emit('beat:done', id);
        G.bus.emit('state');
      } catch (e) {
        console.error('[story]', id, e);
      } finally {
        running[id] = false;
      }
    },
    resume() {
      const f = G.store.s.flags;
      Object.keys(f).filter((k) => k.indexOf('beat:') === 0 && f[k] === 'run').forEach((k) => this.run(k.slice(5)));
    },
  };
})(window.G);
