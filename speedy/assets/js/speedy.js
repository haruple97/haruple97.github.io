/* 스피디 page. Needs ../assets/js/gauge.js. */
(function () {
  'use strict';
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var rv = doc.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  var nav = doc.getElementById('nav');
  var onScroll = function () { nav.classList.toggle('is-stuck', (window.scrollY || 0) > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Ad links: pass utm_* on to Google Play as the install referrer. */
  (function () {
    var q = new URLSearchParams(location.search), parts = [];
    q.forEach(function (v, k) { if (k.indexOf('utm_') === 0) parts.push(k + '=' + v); });
    if (!parts.length) return;
    var ref = encodeURIComponent(parts.join('&'));
    doc.querySelectorAll('a[data-store-link]').forEach(function (a) { a.href += '&referrer=' + ref; });
  })();

  if (!window.SpeedyGauge) return;

  /* Hero: a trip already under way. Distance and time keep counting while the gauge moves. */
  var hero = doc.getElementById('heroGauge');
  if (hero) {
    var topEl = doc.querySelector('[data-top]'), distEl = doc.querySelector('[data-dist]'),
      timeEl = doc.querySelector('[data-time]'), avgEl = doc.querySelector('[data-avg]');
    var km = 8.4, sec = 12 * 60 + 40, shownSec = -1;
    window.SpeedyGauge(hero, {
      onSpeed: function (v, top) { topEl.textContent = Math.round(top); },
      onTick: function (v, dt) {
        km += v * dt / 3600; sec += dt;
        var s = Math.floor(sec);
        if (s !== shownSec) {
          shownSec = s;
          timeEl.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
          avgEl.textContent = Math.round(km / (sec / 3600));
        }
        distEl.textContent = km.toFixed(1);
      }
    });
  }

  /* HUD: the phone shows the gauge mirrored; the windshield shows the same gauge the right way round. */
  var hud = doc.getElementById('hudPhone');
  if (hud) window.SpeedyGauge(hud, { copies: [doc.getElementById('hudReflect')], watch: doc.querySelector('.hud-scene') });
})();
