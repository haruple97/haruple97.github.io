/* Speedy-style speedometer drawn in SVG, with a short pretend drive. Shared by the hub and /speedy/. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = 150, R = 120, START = 150, SWEEP = 240;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pt(deg, r) { var a = deg * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; }

  function build(svg, max) {
    svg.textContent = '';
    var s = pt(START, R), e = pt(START + SWEEP, R);
    el('path', { 'class': 'g-track', d: 'M' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + ' A' + R + ' ' + R + ' 0 1 1 ' + e[0].toFixed(1) + ' ' + e[1].toFixed(1) }, svg);
    var ticks = el('g', { 'class': 'g-ticks' }, svg);
    for (var v = 0; v <= max; v += 10) {
      var big = v % 50 === 0, deg = START + SWEEP * v / max;
      var a = pt(deg, big ? 109 : 115), b = pt(deg, 127);
      el('line', { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1), 'class': big ? 'big' : '' }, ticks);
      if (big) {
        var l = pt(deg, 90), t = el('text', { x: l[0].toFixed(1), y: (l[1] + 5).toFixed(1), 'text-anchor': 'middle', 'class': 'g-label' }, svg);
        t.textContent = v;
      }
    }
    var needle = el('g', { 'class': 'g-needle' }, svg);
    el('path', { d: 'M150 146.6 L244 149 L244 151 L150 153.4 Z' }, needle);
    el('line', { x1: 150, y1: 150, x2: 134, y2: 150 }, needle);
    el('circle', { cx: 150, cy: 150, r: 8.5 }, needle);
    var num = el('text', { x: 150, y: 214, 'text-anchor': 'middle', 'class': 'g-num' }, svg);
    var unit = el('text', { x: 150, y: 240, 'text-anchor': 'middle', 'class': 'g-unit' }, svg);
    unit.textContent = 'km/h';
    return { needle: needle, num: num };
  }

  // A drive that loops: pull away, cruise, slow for traffic, speed up again, stop.
  var PLAN = [[0, 1.4], [46, 2.6], [63, 3.2], [58, 2.2], [31, 2.4], [82, 3.6], [97, 3.0], [74, 2.4], [40, 2.2], [0, 2.6]];

  function Gauge(svg, opts) {
    opts = opts || {};
    var max = +svg.getAttribute('data-max') || 200;
    var parts = [svg].concat(opts.copies || []).map(function (t) { return build(t, max); });
    var v = 41, top = 41, step = 1, left = PLAN[1][1], last = 0, running = false, t = 0, raf = 0;
    function draw() {
      var rot = 'rotate(' + (START + SWEEP * Math.min(v, max) / max).toFixed(2) + ' 150 150)', n = Math.round(v);
      parts.forEach(function (p) { p.needle.setAttribute('transform', rot); p.num.textContent = n; });
      if (opts.onSpeed) opts.onSpeed(v, top);
    }
    function frame(now) {
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      left -= dt;
      if (left <= 0) { step = (step + 1) % PLAN.length; left = PLAN[step][1]; if (step === 0) top = 0; }
      var target = PLAN[step][0];
      var wobble = target > 0 ? Math.sin(t * 1.7) * 1.2 + Math.sin(t * 4.3) * 0.5 : 0;
      v += (target + wobble - v) * (1 - Math.exp(-dt * 1.15));
      if (v < 0.4 && target === 0) v = 0;
      if (v > top) top = v;
      if (opts.onTick) opts.onTick(v, dt);
      draw();
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    if (reduce) { v = 63; top = 97; draw(); return; }
    draw();
    var inView = true;
    if ('IntersectionObserver' in window) {
      inView = false;
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { inView = e.isIntersecting; inView ? start() : stop(); });
      }, { threshold: 0.15 }).observe(opts.watch || svg);
    } else start();
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (inView) start(); });
  }

  window.SpeedyGauge = Gauge;
})();
