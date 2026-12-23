/* 달력. 한 달 보기와 그 달의 일정. 읽기 전용. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl, svg } = U;
  const GLYPH = svg('<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>');
  const IC_PREV = svg('<path d="M15 5l-7 7 7 7"/>');
  const IC_NEXT = svg('<path d="M9 5l7 7-7 7"/>');
  const IC_ADD = svg('<path d="M12 5v14M5 12h14"/>');
  const DOW = '일월화수목금토';
  const DOW_CLS = (i) => (i === 0 ? '.is-sun' : i === 6 ? '.is-sat' : '');
  // 달은 '연 × 12 + 월(0부터)' 숫자 하나로 센다
  const MIN = 2026 * 12 + 9, MAX = 2027 * 12;

  function open() {
    const now = G.clock.now(), today = U.day(now);
    let cur = Math.max(MIN, Math.min(MAX, now.getFullYear() * 12 + now.getMonth()));
    const title = h('h2');
    const arrow = (name, icon, d) => h('button.ic-btn', { type: 'button', 'aria-label': name, html: icon, on: { click: () => { cur += d; paint(); body.scrollTop = 0; } } });
    const prev = arrow('이전 달', IC_PREV, -1), next = arrow('다음 달', IC_NEXT, 1);
    const grid = h('.cl-grid'), list = h('.cl-list');
    const body = h('.cl-body.scroll', h('.cl-card', h('.cl-dow', DOW.split('').map((d, i) => h('span' + DOW_CLS(i), d))), grid), list);

    function eventRow(e) {
      const d = U.date(e.d), t = tpl(e.title);
      const row = h('button.cl-ev' + (e.d === today ? '.is-today' : ''), { type: 'button', data: { clip: 1, id: e.id, day: e.d } },
        h('.cl-date', h('b', String(d.getDate())), h('span' + DOW_CLS(d.getDay()), DOW[d.getDay()])),
        h('.cl-tx', h('b', t), e.note ? h('span', tpl(e.note)) : null));
      row.addEventListener('click', () => {
        G.store.see('cal:' + e.id);
        G.ui.offerClip({ k: 'cal', id: e.id, label: `${d.getMonth() + 1}월 ${d.getDate()}일 ${t}`, src: '달력' }, row);
      });
      return row;
    }
    function goTo(day) {
      const rows = [...list.querySelectorAll('[data-day]')].filter((el) => el.dataset.day === day);
      rows[0].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      rows.forEach((el) => { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); });
    }
    function paint() {
      const y = Math.floor(cur / 12), m = cur % 12, ym = `${y}-${U.pad(m + 1)}`;
      const evs = (G.data.cal || []).filter((e) => e.d.startsWith(ym)).sort((a, b) => (a.d < b.d ? -1 : 1));
      title.textContent = `${y}년 ${m + 1}월`;
      prev.disabled = cur === MIN;
      next.disabled = cur === MAX;
      const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      grid.replaceChildren(...Array.from({ length: first }, () => h('span')), ...Array.from({ length: days }, (_, i) => {
        const day = `${ym}-${U.pad(i + 1)}`, has = evs.some((e) => e.d === day);
        const cls = '.cl-day' + DOW_CLS((first + i) % 7) + (day === today ? '.is-today' : '') + (has ? '.has-ev' : '');
        return h((has ? 'button' : 'div') + cls, has ? { type: 'button', data: { d: day }, 'aria-label': `${m + 1}월 ${i + 1}일, 일정 있음`, on: { click: () => goTo(day) } } : null, h('b', String(i + 1)));
      }));
      list.replaceChildren(h('.ml-sec', `${m + 1}월 일정`), ...(evs.length ? evs.map(eventRow) : [h('.cl-none', '일정이 없습니다')]));
      sync();
    }
    const sync = () => list.querySelectorAll('[data-clip]').forEach((el) => el.classList.toggle('clipped', G.clip.has('cal', el.dataset.id)));
    paint();
    G.nav.push({
      id: 'cal',
      el: h('.app.a2', h('.app-head.cl-head', prev, title, next,
        h('button.ic-btn.cl-add', { type: 'button', 'aria-label': '일정 추가', html: IC_ADD, on: { click: () => G.ui.mono('지우의 날짜들이다. 내가 채울 칸은 없다.') } })), body),
      onShow: sync,
    });
  }

  const app = { id: 'cal', name: '달력', color: '#f3f1ec', fg: '#d9463e', glyph: GLYPH, from: 2, badge: () => 0, open };
  G.appsLater = G.appsLater || [];
  G.appsLater.push(app);
  G.apps.register(app);
})(window.G);
