/* haruple hub. No dependencies. */
(function () {
  'use strict';
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Reveal on scroll */
  var rv = doc.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* Nav gets a hairline once the page moves */
  var nav = doc.getElementById('nav');
  var onScroll = function () { nav.classList.toggle('is-stuck', (window.scrollY || 0) > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Speedy tile gauge */
  var g = doc.querySelector('[data-gauge]');
  if (g && window.SpeedyGauge) {
    var topEl = doc.querySelector('[data-top]');
    window.SpeedyGauge(g, { onSpeed: function (v, top) { if (topEl) topEl.textContent = Math.round(top); } });
  }

  /* Copy the mail address */
  var copy = doc.getElementById('copyMail');
  if (copy) copy.addEventListener('click', function () {
    var addr = doc.getElementById('mailAddr').textContent;
    var done = function () { copy.textContent = '복사했어요'; setTimeout(function () { copy.textContent = '주소 복사'; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, function () {});
  });
})();
