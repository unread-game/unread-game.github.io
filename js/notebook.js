/* 내 수첩. 할 일, 질문, 담은 단서. 넓은 화면에서는 폰 옆에, 좁은 화면에서는 위로 덮인다. */
(function (G) {
  'use strict';
  const U = G.util, { h, tpl } = U;
  let root = null, openQ = null, note = null; // 펼친 질문, 방금 받은 대답
  const S = () => G.store.s;
  const KIND = { msg: '톡', sms: '문자', call: '통화', memo: '메모', photo: '사진', bank: '은행', mkt: '장터', contact: '연락처', cal: '달력', alarm: '알람', web: '검색' };

  const visible = (g) => !g.show || g.show(S());
  const goals = () => G.data.goals.filter((g) => (g.ch || 1) === S().ch && visible(g));
  const qList = () => G.data.questions.filter((q) => (q.ch || 1) === S().ch && (!q.need || S().flags[q.need]));
  const current = () => goals().find((g) => !g.done(S()));

  function hintBox(key, hints) {
    const n = S().hints[key] || 0;
    const box = h('.nb-hints');
    hints.slice(0, n).forEach((t, i) => box.appendChild(h('p', h('b', `힌트 ${i + 1}`), tpl(t))));
    if (n < hints.length) {
      box.appendChild(h('button.nb-link', { type: 'button', on: { click: () => { S().hints[key] = n + 1; G.store.save(); paint(); } } },
        n === 0 ? '힌트 보기' : `힌트 더 보기 (${n}/${hints.length})`));
    }
    return box;
  }

  function goalList() {
    const cur = current();
    return h('section.nb-sec',
      h('h3', '할 일'),
      h('ul.nb-goals', goals().map((g) => {
        const done = g.done(S());
        return h('li' + (done ? '.is-done' : g === cur ? '.is-cur' : ''), h('i'), h('span', tpl(g.text)));
      })),
      cur && cur.hints ? hintBox('goal:' + cur.id, cur.hints) : null);
  }

  function answer(q, c) {
    const key = c.k + ':' + c.id;
    if (q.accept.indexOf(key) >= 0) {
      if (q.multi) {
        // 여러 개를 붙여야 풀린다. 같은 얘기를 하는 단서(group)는 한 번만 센다
        const arr = (S().multi[q.id] = S().multi[q.id] || []);
        const grp = (q.group && q.group[key]) || key;
        if (arr.some((a) => a.g === grp)) { note = { q: q.id, key, text: q.dup || '같은 얘기를 하는 단서는 이미 붙였다. 다른 기록을 찾자.' }; paint(); return; }
        arr.push({ k: c.k, id: c.id, label: c.label, src: c.src, g: grp });
        G.store.save();
        if (arr.length < q.multi) { note = null; G.ui.toast(`맞다. ${arr.length}/${q.multi}`); G.bus.emit('state'); return; }
        S().answers[q.id] = { multi: arr };
      } else S().answers[q.id] = { k: c.k, id: c.id, label: c.label, src: c.src };
      openQ = null; note = null;
      G.store.save();
      G.bus.emit('answer', q.id);
      G.bus.emit('state');
      G.ui.toast('맞아떨어진다');
      return;
    }
    const n = (S().fails[q.id] = (S().fails[q.id] || 0) + 1);
    G.store.save();
    const d = G.data.wrongDefault;
    note = { q: q.id, key, text: (q.near && q.near[key]) || d[(n - 1) % d.length] };
    paint();
  }

  function qCard(q, i) {
    const a = S().answers[q.id];
    if (a) {
      return h('.nb-q.is-done', h('.nb-q-n', `질문 ${i + 1}`, h('em', '풀림')), h('p.nb-q-ask', tpl(q.ask)),
        (a.multi || [a]).map((e) => h('.nb-ev', h('small', tpl(e.src)), h('span', tpl(e.label)))), h('p.nb-q-done', tpl(q.done)));
    }
    const open = openQ === q.id, clips = S().clips;
    const got = (q.multi && S().multi[q.id]) || [];
    const card = h('.nb-q' + (open ? '.is-open' : ''), h('.nb-q-n', `질문 ${i + 1}`, q.multi ? h('em.is-count', `${got.length}/${q.multi}`) : null), h('p.nb-q-ask', tpl(q.ask)),
      got.map((e) => h('.nb-ev', h('small', tpl(e.src)), h('span', tpl(e.label)))));
    if (!open) {
      card.appendChild(h('button.nb-btn', { type: 'button', on: { click: () => { openQ = q.id; note = null; paint(); } } }, '증거 붙이기'));
    } else {
      if (!clips.length) card.appendChild(h('p.nb-empty', '아직 담은 단서가 없다. 폰에서 말풍선이나 문자, 사진을 누르면 \'수첩에 담기\'가 나온다.'));
      else {
        card.appendChild(h('p.nb-pick-h', '담아 둔 단서 가운데 하나를 고른다'));
        card.appendChild(h('.nb-pick', clips.map((c) => {
          const key = c.k + ':' + c.id, miss = note && note.q === q.id && note.key === key;
          return h('button.nb-clip' + (miss ? '.is-miss' : ''), { type: 'button', on: { click: () => answer(q, c) } },
            h('em', KIND[c.k] || ''), h('span', h('small', tpl(c.src)), tpl(c.label)));
        })));
      }
      if (note && note.q === q.id) card.appendChild(h('p.nb-note', note.text));
      card.appendChild(hintBox('q:' + q.id, q.hints));
      card.appendChild(h('button.nb-link.nb-close', { type: 'button', on: { click: () => { openQ = null; note = null; paint(); } } }, '접기'));
    }
    return card;
  }

  function questions() {
    const qs = qList();
    if (!qs.length) return null;
    return h('section.nb-sec', h('h3', '질문'), qs.map(qCard));
  }

  function clipList() {
    const clips = S().clips;
    return h('section.nb-sec',
      h('h3', '담은 단서', h('em', String(clips.length))),
      clips.length
        ? h('.nb-clips', clips.map((c) => h('.nb-clip', h('em', KIND[c.k] || ''), h('span', h('small', tpl(c.src)), tpl(c.label)),
          h('button.nb-x', { type: 'button', 'aria-label': '빼기', on: { click: () => G.clip.remove(c.k, c.id) } }, '×'))))
        : h('p.nb-empty', '폰 안의 말풍선, 문자, 통화, 메모, 사진을 누르면 여기에 담을 수 있다.'));
  }

  function records() {
    if (!S().flags.unlocked) return null;
    const old = G.data.photos.filter((p) => p.album === 'old');
    const n = old.filter((p) => S().seen['photo:' + p.id]).length;
    if (!n) return null;
    return h('section.nb-sec.nb-rec', h('h3', '지우의 기록', h('em', `${n}/${old.length}`)),
      h('p.nb-empty', n < old.length ? '옛날 사진마다 지우가 한 줄씩 적어 놓았다.' : '옛날 사진을 전부 봤다. 지우가 적어 둔 열두 줄.'));
  }

  function paint() {
    if (!root) return;
    const ch = G.data.chapters[S().ch] || {};
    const top = root.scrollTop;
    root.replaceChildren(...[
      h('header.nb-head',
        h('div', h('h2', '내 수첩'), h('p', `${S().ch}장 · ${ch.title || ''}`)),
        h('button.nb-shut', { type: 'button', 'aria-label': '수첩 닫기', on: { click: () => G.notebook.toggle(false) } }, '닫기')),
      /^end\d$/.test(S().stage) ? h('section.nb-sec', h('button.nb-btn.nb-next', { type: 'button', on: { click: () => G.showEnd && G.showEnd() } }, '이 장은 끝났다 · 다음 장으로')) : null,
      S().stage === 'credits' ? h('section.nb-sec', h('button.nb-btn.nb-next', { type: 'button', on: { click: () => G.showCredits && G.showCredits() } }, '이야기는 끝났다 · 맺음말 보기')) : null,
      goalList(), questions(), clipList(), records(),
      h('footer.nb-foot',
        h('button.nb-link', { type: 'button', on: { click: () => { S().opt.fast = !S().opt.fast; G.applySpeed(); G.store.save(); paint(); } } }, S().opt.fast ? '글자 속도: 빠르게' : '글자 속도: 보통'),
        G.sfx ? h('button.nb-link', { type: 'button', on: { click: () => { G.sfx.toggle(); paint(); } } }, G.sfx.isOn() ? '소리: 켬' : '소리: 끔') : null,
        h('button.nb-link', { type: 'button', on: { click: () => G.restart && G.restart() } }, '처음부터 다시'))].filter(Boolean));
    root.scrollTop = top;
  }

  G.notebook = {
    mount() {
      root = document.getElementById('notebook');
      G.bus.on('state', paint);
      paint();
    },
    paint,
    toggle(on) {
      if (!root) return;
      const want = on == null ? !document.body.classList.contains('nb-open') : on;
      document.body.classList.toggle('nb-open', want);
      if (want) { root.classList.remove('pulse'); void root.offsetWidth; root.classList.add('pulse'); }
    },
    /* 눈길 끌기: 새 질문이 생겼을 때 */
    nudge() {
      const b = document.querySelector('#navbar button[aria-label="수첩"]');
      if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
      if (root) { root.classList.remove('pulse'); void root.offsetWidth; root.classList.add('pulse'); }
    },
  };
})(window.G);
