/* 밤사이 website. No dependencies. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* Hero entrance */
  requestAnimationFrame(function () { requestAnimationFrame(function () { body.classList.add('is-ready'); }); });

  /* Ad links: pass utm_* on to Google Play as the install referrer, so installs can be traced back to the ad. */
  (function () {
    var q = new URLSearchParams(location.search), parts = [];
    q.forEach(function (v, k) { if (k.indexOf('utm_') === 0) parts.push(k + '=' + v); });
    if (!parts.length) return;
    var ref = encodeURIComponent(parts.join('&'));
    doc.querySelectorAll('a[data-store-link]').forEach(function (a) {
      a.href += (a.href.indexOf('?') < 0 ? '?' : '&') + 'referrer=' + ref;
    });
  })();

  /* Reveal on scroll */
  var rv = doc.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  /* Diary: which sentence came from which trace */
  (function () {
    var card = doc.querySelector('.diary-card');
    if (!card) return;
    var srcs = doc.querySelectorAll('.src'), marks = card.querySelectorAll('mark'), timer = null;
    function light(s) {
      marks.forEach(function (m) { m.classList.toggle('is-hot', m.dataset.s === s); });
      srcs.forEach(function (b) { b.classList.toggle('is-hot', b.dataset.s === s); });
    }
    function clear() { light(null); }
    srcs.forEach(function (b) {
      b.addEventListener('mouseenter', function () { clearTimeout(timer); light(b.dataset.s); });
      b.addEventListener('mouseleave', clear);
      b.addEventListener('focus', function () { light(b.dataset.s); });
      b.addEventListener('blur', clear);
      b.addEventListener('click', function () {
        clearTimeout(timer); light(b.dataset.s);
        var first = card.querySelector('mark[data-s="' + b.dataset.s + '"]');
        if (first && window.innerWidth <= 900) first.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
        timer = setTimeout(clear, 2600);
      });
    });
  })();

  /* Contact form: opens the mail app with what was typed (no server involved). */
  (function () {
    var form = doc.getElementById('contactForm');
    if (!form) return;
    var TO = 'ghfnrktl23@gmail.com', err = doc.getElementById('formErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var kind = (form.querySelector('input[name="kind"]:checked') || {}).value || '기타';
      var text = form.elements.message.value.trim();
      if (text.length < 5) { err.textContent = '어떤 일인지 조금만 적어 주세요.'; form.elements.message.focus(); return; }
      err.textContent = '';
      var lines = [text, '', '---'];
      if (form.elements.device.value.trim()) lines.push('폰 기종: ' + form.elements.device.value.trim());
      if (form.elements.version.value.trim()) lines.push('앱 버전: ' + form.elements.version.value.trim());
      lines.push('문의 종류: ' + kind);
      location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('[밤사이 문의] ' + kind) + '&body=' + encodeURIComponent(lines.join('\n'));
    });
    var copy = doc.getElementById('copyMail');
    if (copy) copy.addEventListener('click', function () {
      var done = function () { copy.textContent = '복사했어요'; setTimeout(function () { copy.textContent = '주소 복사'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(TO).then(done, function () {});
      else { var r = doc.createRange(); r.selectNode(doc.getElementById('mailAddr')); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); try { doc.execCommand('copy'); done(); } catch (x) {} }
    });
  })();

  /* Scroll-driven parts */
  var nav = doc.querySelector('.nav');
  var story = doc.querySelector('.story');
  var dock = doc.getElementById('dock');
  var hero = doc.querySelector('.hero');
  var finalSec = doc.querySelector('.final');
  var par = doc.querySelectorAll('[data-parallax]');
  var subHero = doc.querySelector('.sub-hero');
  var S = null;

  if (story) {
    S = {
      sticky: story.querySelector('.story-sticky'),
      caps: story.querySelectorAll('.cap'),
      rail: story.querySelectorAll('.rail i'),
      stage: story.querySelector('.stage'),
      phone: story.querySelector('.phone'),
      moon: story.querySelector('.moon-wrap'),
      shade: doc.getElementById('moonShade'),
      clock: doc.getElementById('lockClock'),
      date: doc.getElementById('lockDate'),
      traces: story.querySelectorAll('.trace'),
      phase: -1, geo: null, lastClock: ''
    };
  }

  function measure() {
    if (!S) return;
    var st = S.stage.getBoundingClientRect(), ph = S.phone.getBoundingClientRect(), mo = S.moon.getBoundingClientRect();
    var px = ph.left - st.left, py = ph.top - st.top, pw = ph.width, phh = ph.height;
    var starts = [[-0.46, 0.2], [0.66, 0.12], [-0.62, 0.48], [0.72, 0.4]];
    S.geo = {
      w: st.width,
      mx: mo.left - st.left + mo.width / 2, my: mo.top - st.top + mo.height / 2,
      from: Array.prototype.map.call(S.traces, function (el, i) {
        var w = el.offsetWidth, h = el.offsetHeight;
        var x = clamp(px + pw * starts[i][0], 8 - st.left, window.innerWidth - 8 - w - st.left);
        return { x: x, y: py + phh * starts[i][1], w: w, h: h };
      })
    };
  }

  function fmtClock(min) {
    var h = Math.floor(min / 60) % 24, m = min % 60, h12 = h % 12 || 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m;
  }

  function onStory(vh) {
    var r = story.getBoundingClientRect();
    var total = r.height - vh;
    var p = clamp(-r.top / total, 0, 1);
    S.sticky.style.setProperty('--p', p.toFixed(4));

    var phase = p < 0.26 ? 0 : p < 0.72 ? 1 : 2;
    if (phase !== S.phase) {
      S.phase = phase;
      S.caps.forEach(function (c, i) { c.classList.toggle('is-on', i === phase); });
      S.rail.forEach(function (c, i) { c.classList.toggle('is-on', i === phase); });
    }
    S.sticky.classList.toggle('is-collecting', p > 0.3 && p < 0.68);
    S.sticky.classList.toggle('is-arrived', p > 0.76);
    S.sticky.classList.toggle('is-morning', p > 0.74);

    // The lock screen clock runs from 11:48 pm to 7:40 am as you scroll.
    var t = clamp((p - 0.24) / 0.48, 0, 1);
    var min = Math.round(lerp(23 * 60 + 48, 24 * 60 + 7 * 60 + 40, ease(t)));
    var txt = fmtClock(min);
    if (txt !== S.lastClock) {
      S.lastClock = txt;
      S.clock.textContent = txt;
      S.date.textContent = min >= 1440 ? '12월 24일 목요일' : '12월 23일 수요일';
    }

    // The moon fills while the day's traces rise into it.
    var mt = clamp((p - 0.28) / 0.4, 0, 1);
    S.shade.setAttribute('cx', lerp(-26, -106, ease(mt)).toFixed(1));
    S.shade.setAttribute('cy', lerp(-6, 0, mt).toFixed(1));

    if (!S.geo) measure();
    var g = S.geo;
    S.traces.forEach(function (el, i) {
      var start = 0.29 + 0.065 * i, tt = clamp((p - start) / 0.24, 0, 1);
      if (tt <= 0 || tt >= 1) { el.style.opacity = 0; return; }
      var f = g.from[i], e = ease(clamp((tt - 0.25) / 0.75, 0, 1));
      var x = lerp(f.x, g.mx - f.w / 2, e), y = lerp(f.y, g.my - f.h / 2, e) - Math.sin(tt * Math.PI) * 14;
      var sc = lerp(1, 0.38, e);
      el.style.opacity = tt < 0.14 ? tt / 0.14 : tt > 0.82 ? (1 - tt) / 0.18 : 1;
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
    });
    return { p: p, top: r.top, bottom: r.bottom };
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset, vh = window.innerHeight;
    var tone = 'dark';
    if (story) {
      var s = onStory(vh);
      tone = (s.bottom < 40 || (s.top <= 0 && s.p > 0.74)) ? 'light' : 'dark';
    } else if (subHero) {
      tone = subHero.getBoundingClientRect().bottom < 40 ? 'light' : 'dark';
    }
    nav.classList.toggle('is-stuck', y > 8);
    if (nav.dataset.tone !== tone) nav.dataset.tone = tone;

    if (!reduce) par.forEach(function (el) {
      if (y < vh * 1.5) el.style.transform = 'translate3d(0,' + (y * parseFloat(el.dataset.parallax)).toFixed(1) + 'px,0)';
    });

    if (dock && hero && finalSec) {
      var pastHero = (story || hero).getBoundingClientRect().bottom < vh * 0.6;
      var atEnd = finalSec.getBoundingClientRect().top < vh * 0.75;
      var on = pastHero && !atEnd;
      dock.classList.toggle('is-on', on);
      dock.setAttribute('aria-hidden', on ? 'false' : 'true');
      dock.querySelectorAll('a').forEach(function (a) { a.tabIndex = on ? 0 : -1; });
    }
  }
  function requestFrame() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', function () { if (S) S.geo = null; requestFrame(); });
  window.addEventListener('load', function () { if (S) S.geo = null; requestFrame(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (S) S.geo = null; requestFrame(); });
  frame();
})();
