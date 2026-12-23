/* 소리. 음원 파일 없이 그 자리에서 만들어 낸다(Web Audio). 수첩 아래에서 끌 수 있다. */
(function (G) {
  'use strict';
  let ctx = null, master = null, ringT = null;
  const on = () => G.store.s.opt.sound !== false;
  function wake() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.2;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
  }
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));

  /* 한 음: 주파수 f0 → f1, 길이 d초, 시작 at초 뒤 */
  function tone(f0, f1, d, o) {
    if (!ctx || ctx.state !== 'running' || !on()) return;
    o = o || {};
    const t = ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + d);
    const v = o.v == null ? 0.5 : o.v;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.012, d / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + d + 0.03);
  }
  const S = {
    pop: () => { tone(720, 1040, 0.09, { v: 0.45 }); },
    send: () => { tone(520, 400, 0.08, { v: 0.3 }); },
    ding: () => { tone(880, 880, 0.14, { v: 0.4 }); tone(1175, 1175, 0.22, { v: 0.4, at: 0.13 }); },
    tick: () => { tone(1500, 1200, 0.035, { v: 0.22, type: 'triangle' }); },
    key: () => { tone(430, 380, 0.04, { v: 0.2, type: 'triangle' }); },
    ok: () => { tone(660, 660, 0.11, { v: 0.4 }); tone(990, 990, 0.2, { v: 0.4, at: 0.1 }); },
    no: () => { tone(190, 130, 0.2, { v: 0.5, type: 'triangle' }); },
    end: () => { [196, 293.7, 392].forEach((f, i) => tone(f, f, 1.9, { v: 0.3, at: i * 0.09 })); },
    buzz: () => { [0, 0.32].forEach((at) => tone(92, 88, 0.24, { v: 0.9, type: 'sawtooth', at })); },
    read: (i) => { const f = 900 + Math.min(900, (i || 0) * 9); tone(f, f * 1.2, 0.05, { v: 0.16 }); },
  };

  G.sfx = {
    play(name, arg) { try { if (S[name]) S[name](arg); } catch (e) { /* 소리는 없어도 된다 */ } },
    ring(start) {
      clearInterval(ringT);
      ringT = null;
      if (!start) return;
      G.sfx.play('buzz');
      ringT = setInterval(() => G.sfx.play('buzz'), 1500);
    },
    isOn: on,
    toggle() { G.store.s.opt.sound = !on(); G.store.save(); if (!on()) G.sfx.ring(false); return on(); },
  };

  G.bus.on('msg:new', (id, m) => {
    if (m.k === 'sys') return;
    if (m.f === 'jiwoo') G.sfx.play('send');
    else if (G.msgr && G.msgr.isOpen(id)) G.sfx.play('pop');
  });
  G.bus.on('banner', () => G.sfx.play('ding'));
  G.bus.on('clip', () => G.sfx.play('tick'));
  G.bus.on('lock:fail', () => G.sfx.play('no'));
  G.bus.on('unlock', () => G.sfx.play('ok'));
  G.bus.on('restored', () => G.sfx.play('ok'));
  G.bus.on('answer', () => G.sfx.play('ok'));
  G.bus.on('bank:open', () => G.sfx.play('ok'));
  G.bus.on('flag', (k, v) => { if (v && /^open:(me|album:hidden)$/.test(k)) G.sfx.play('ok'); });
  G.bus.on('call:ring', () => G.sfx.ring(true));
})(window.G);
