/* 화면 쌓기. 맨 아래는 홈 화면, 그 위에 앱 화면이 쌓인다. */
(function (G) {
  'use strict';
  const stack = [];
  const root = () => document.getElementById('views');
  const top = () => stack[stack.length - 1];

  function theme() {
    const v = top(), scr = document.getElementById('screen');
    scr.classList.toggle('st-dark', !!(v && v.dark)); // 어두운 배경 → 밝은 글자
    document.getElementById('navbar').classList.toggle('nav-clear', !!(v && v.dark));
  }

  const nav = (G.nav = {
    stack,
    top,
    /* view: { id, el, dark, onShow, onLeave, onBack } */
    push(view) {
      const prev = top();
      if (prev) { prev.onLeave && prev.onLeave(); prev.el.classList.add('under'); }
      view.el.classList.add('view');
      if (prev) view.el.classList.add('enter');
      root().appendChild(view.el);
      stack.push(view);
      void view.el.offsetWidth;
      view.el.classList.remove('enter');
      theme();
      view.onShow && view.onShow();
      G.bus.emit('nav', view);
      return view;
    },
    back() {
      const v = top();
      if (!v) return;
      if (G.ui && G.ui.dismiss && G.ui.dismiss()) return;
      if (v.onBack && v.onBack() === false) return;
      if (stack.length <= 1) return;
      stack.pop();
      v.onLeave && v.onLeave();
      v.el.classList.add('leave');
      setTimeout(() => v.el.remove(), 240);
      const p = top();
      p.el.classList.remove('under');
      theme();
      p.onShow && p.onShow();
      G.bus.emit('nav', p);
    },
    home() {
      if (G.ui && G.ui.dismiss) G.ui.dismiss();
      if (stack.length <= 1) return;
      while (stack.length > 1) {
        const v = stack.pop();
        v.onLeave && v.onLeave();
        v.el.remove();
      }
      const p = top();
      p.el.classList.remove('under');
      theme();
      p.onShow && p.onShow();
      G.bus.emit('nav', p);
    },
    clear() {
      while (stack.length) { const v = stack.pop(); v.onLeave && v.onLeave(); v.el.remove(); }
    },
    theme,
  });

  /* 앱 등록부 */
  const apps = {};
  G.apps = {
    all: apps,
    register(app) { apps[app.id] = Object.assign(apps[app.id] || {}, app); },
    open(id, params) {
      const app = apps[id];
      if (!app) return;
      // 아직 열리지 않는 장이면 속마음만 나온다
      if (app.stub || (app.from && G.store.s.ch < app.from)) {
        G.ui.mono((G.data.stubs && G.data.stubs[id]) || '지금은 볼 필요 없다.');
        return;
      }
      G.store.see('app:' + id);
      G.bus.emit('app:open', id);
      app.open(params || {});
    },
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') nav.back();
  });
})(window.G);
