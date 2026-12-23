/* 시계. 맞춰 둔 알람만 볼 수 있다. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>');
  const IC_ADD = svg('<path d="M12 5v14M5 12h14"/>');

  function alarmRow(a) {
    const time = U.time('2026-01-01 ' + a.time), [half, hm] = time.split(' '), days = tpl(a.days), label = tpl(a.label);
    const main = h('button.ck-main', { type: 'button', data: { clip: 1, id: a.id } },
      h('.ck-time', h('span', half), h('b', hm)),
      h('.ck-days', label ? h('b', label) : null, days));
    main.addEventListener('click', () => {
      G.store.see('alarm:' + a.id);
      G.ui.offerClip({ k: 'alarm', id: a.id, label: `알람 ${time} · ${days}`, src: '시계' }, main);
    });
    return h('.ck-row' + (a.on ? '' : '.is-off'), main,
      h('button.ck-sw', { type: 'button', role: 'switch', 'aria-checked': String(!!a.on), 'aria-label': `${time} 알람`,
        on: { click: () => G.ui.mono(a.on ? '지우가 맞춰 둔 알람이다. 끄지 말자.' : '지우가 꺼 둔 알람이다. 그대로 두자.') } }, h('i')));
  }

  function open() {
    const list = h('.ck-list.scroll', (G.data.alarms || []).map(alarmRow));
    const inert = (name, line) => h('button', { type: 'button', on: { click: () => G.ui.mono(line) } }, name);
    G.nav.push({
      id: 'clock',
      el: h('.app.a2', h('.app-head', h('h1', '시계'),
        h('button.ic-btn.ck-add', { type: 'button', 'aria-label': '알람 추가', html: IC_ADD, on: { click: () => G.ui.mono('새 알람은 필요 없다. 오늘은 나도 못 잘 것 같다.') } })),
      h('.ck-tabs', h('b', '알람'), inert('세계 시계', '지우가 외국에 간 건 아니다. 볼 필요 없다.'), inert('스톱워치', '스톱워치는 0에 멈춰 있다.')),
      list),
      onShow() { list.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('alarm', el.dataset.id))); },
    });
  }

  const app = { id: 'clock', name: '시계', color: '#2b2d33', glyph: GLYPH, from: 3, badge: () => 0, open };
  G.appsLater = G.appsLater || [];
  G.appsLater.push(app);
  G.apps.register(app);
})(window.G);
