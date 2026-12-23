/* 공통 도구: DOM 생성, 한글 조사, 시간 표기, 이벤트 버스, 이야기 속 시계 */
window.G = window.G || {};
(function (G) {
  'use strict';
  const U = (G.util = {});

  /* ---------- DOM ---------- */
  U.h = function (tag, attrs, ...kids) {
    const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
    const el = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) {
      m[2].replace(/([.#])([\w-]+)/g, (_, s, n) => {
        if (s === '.') el.classList.add(n);
        else el.id = n;
      });
    }
    if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'on') for (const ev in v) el.addEventListener(ev, v[ev]);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'data') for (const d in v) el.dataset[d] = v[d];
      else if (k === 'cls') String(v).split(/\s+/).forEach((c) => c && el.classList.add(c));
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return el;
  };
  U.svg = (inner, vb) =>
    `<svg viewBox="${vb || '0 0 24 24'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  U.wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms * (G.speed == null ? 1 : G.speed))));
  U.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 필름 카메라 날짜 도장: 7칸 막대 숫자 ---------- */
  // 실제 인화지의 날짜처럼: 굵은 막대, 막대 사이가 끊김
  const SEG = {
    a: '2,0 8,0 9.1,1.4 8,2.8 2,2.8 0.9,1.4', g: '2,7.6 8,7.6 9.1,9 8,10.4 2,10.4 0.9,9', d: '2,15.2 8,15.2 9.1,16.6 8,18 2,18 0.9,16.6',
    f: '0,2.9 1.4,1.8 2.8,2.9 2.8,7.5 1.4,8.6 0,7.5', b: '7.2,2.9 8.6,1.8 10,2.9 10,7.5 8.6,8.6 7.2,7.5',
    e: '0,10.5 1.4,9.4 2.8,10.5 2.8,15.1 1.4,16.2 0,15.1', c: '7.2,10.5 8.6,9.4 10,10.5 10,15.1 8.6,16.2 7.2,15.1',
  };
  const DIGIT = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  // "'19 3 4" → 두 자리씩 끊어 찍는다. 한 자리 수는 앞칸을 비운다.
  U.filmStamp = function (text, cls) {
    let x = 0, out = '';
    const src = String(text).trim();
    if (src[0] === "'") { out += `<polygon points="${x + 1.4},0 ${x + 4.4},0 ${x + 3.4},5.2 ${x + 0.6},5.2"/>`; x += 8; }
    src.replace(/^'/, '').split(/\s+/).forEach((grp, gi) => {
      if (gi) x += 7;
      grp.padStart(2, ' ').split('').forEach((ch) => {
        (DIGIT[ch] || '').split('').forEach((k) => { out += `<polygon points="${SEG[k]}" transform="translate(${x} 0)"/>`; });
        x += 14.5;
      });
    });
    const w = x - 4.5 + 3; // 기울임 여유
    return U.h('span.film-stamp' + (cls || ''), { 'aria-hidden': 'true', html:
      `<svg viewBox="-1 -1 ${w + 2} 20" fill="currentColor" stroke="none"><g transform="skewX(-7) translate(2.4 0)">${out}</g></svg>` });
  };

  /* ---------- 한글 조사 ---------- */
  U.hasJong = function (word) {
    const c = String(word).charCodeAt(String(word).length - 1);
    if (c < 0xac00 || c > 0xd7a3) return false;
    return (c - 0xac00) % 28 !== 0;
  };
  // {me} 이름, {me아} 하람아/지우야, {me이} 하람이/지우, {me은} 은/는, {me을} 을/를, {me과} 과/와, {me이가} 이/가
  U.tpl = function (s) {
    if (typeof s !== 'string' || s.indexOf('{') < 0) return s;
    const name = (G.store && G.store.s.name) || '하람';
    const j = U.hasJong(name);
    const map = { '': '', 1: '', 아: j ? '아' : '야', 이: j ? '이' : '', 은: j ? '은' : '는', 을: j ? '을' : '를', 과: j ? '과' : '와', 이가: j ? '이' : '가', 이야: j ? '이야' : '야' };
    return s.replace(/\{me(1|아|이가|이야|이|은|을|과)?\}/g, (_, p) => (p === '1' ? name.slice(name.length > 2 ? 1 : 0, name.length > 2 ? 2 : 1) : name + map[p || '']));
  };

  /* ---------- 시간 ---------- */
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  U.date = function (t) {
    if (t instanceof Date) return t;
    const m = String(t).match(/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/);
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  };
  U.pad = (n) => String(n).padStart(2, '0');
  U.stamp = (d) => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())} ${U.pad(d.getHours())}:${U.pad(d.getMinutes())}`;
  U.day = (t) => String(t instanceof Date ? U.stamp(t) : t).slice(0, 10);
  U.time = function (t) {
    const d = U.date(t), h = d.getHours();
    return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${U.pad(d.getMinutes())}`;
  };
  U.dateLong = function (t) {
    const d = U.date(t);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`;
  };
  U.dateMid = function (t) {
    const d = U.date(t);
    return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
  };
  // 목록용: 오늘이면 시각, 어제면 '어제', 그 밖은 날짜
  U.when = function (t) {
    const d = U.date(t), now = G.clock.now();
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((b - a) / 864e5);
    if (diff <= 0) return U.time(d);
    if (diff === 1) return '어제';
    if (d.getFullYear() !== now.getFullYear()) return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  };
  U.dur = function (sec) {
    if (!sec) return '';
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? `${m}분${s ? ' ' + s + '초' : ''}` : `${s}초`;
  };

  /* ---------- 이벤트 버스 ---------- */
  const subs = {};
  G.bus = {
    on(ev, fn) {
      (subs[ev] = subs[ev] || []).push(fn);
      return () => (subs[ev] = subs[ev].filter((f) => f !== fn));
    },
    emit(ev, a, b) {
      (subs[ev] || []).slice().forEach((f) => {
        try { f(a, b); } catch (e) { console.error('[bus]', ev, e); }
      });
    },
  };

  /* ---------- 이야기 속 시계: 장의 시작 시각 + 실제로 흐른 분(상한 있음) ---------- */
  G.clock = {
    now() {
      const st = G.store.s, c = (G.data.chapters[st.ch] || G.data.chapters[1]);
      const base = U.date(c.start);
      const mins = Math.min(c.span || 45, Math.floor((st.chMs || 0) / 60000));
      return new Date(base.getTime() + mins * 60000);
    },
    str() { return U.stamp(this.now()); },
  };
})(window.G);
