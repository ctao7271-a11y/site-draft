(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* point clouds */
  var cyan = ['#3A6A82', '#CFF4FF', '#7FD8F0'];
  var hero = PointCloud($('#pc-hero'), { scene: 'arm', colors: cyan, accent: '#3FD5FF', yaw: 0.7, swing: 0.5, speed: 0.12, pitch: 0.42, cx: 0.7, cy: 0.44, scale: 0.85, size: 1.6, alpha: 0.8, mobile: { cx: 0.5, cy: 0.34, scale: 0.95 }, density: 1.4, splatEvery: 6, splatAlpha: 0.9 });
  PointCloud($('#pc-room'), { scene: 'room', colors: cyan, accent: '#3FD5FF', yaw: 0.6, swing: 0.3, speed: 0.1, pitch: 0.42, scale: 0.78, size: 1.5, alpha: 0.85, density: 1.1, loopReveal: 9, splatEvery: 8, splatAlpha: 0.8, envKeep: 0.6 });
  PointCloud($('#pc-end'), { scene: 'arm', colors: cyan, accent: '#3FD5FF', yaw: 0.7, swing: 0.3, speed: 0.1, pitch: 0.32, cx: 0.84, cy: 0.74, scale: 0.9, size: 1.5, alpha: 0.9, density: 1.3, splats: false, mobile: { cx: 0.5, cy: 0.97, scale: 0.9 } });
  var ctl = { rev: 1.1, dens: 1, cur: 1.1, dcur: 1 };
  var tech = PointCloud($('#pc-tech'), { scene: 'arm', colors: cyan, accent: '#3FD5FF', yaw: 0.7, swing: 0.05, speed: 0.2, pitch: 0.4, cx: 0.5, cy: 0.5, scale: 1.12, size: 1.5, alpha: 0.85, density: 1.2, splatEvery: 8, splatAlpha: 0.8, control: ctl });

  /* tech stepper */
  var steps = $$('.step'), ovs = [0, 2, 3, 4].map(function (i) { return [i, $('#ov' + i)]; });
  var names = ['腕部深度相机', '实时 3D 重建', '开源 VLA / 世界动作模型', '记忆与可靠性层', '低成本硬件'];
  var cfg = [{ rev: 1.1, dens: 0.3 }, { rev: 1.1, dens: 1 }, { rev: 1.1, dens: 1 }, { rev: 1.1, dens: 1 }, { rev: 1.1, dens: 1 }];
  var cur = -1, timer = null, userPicked = false, techVisible = false;
  function setStep(i) {
    cur = i;
    steps.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    ovs.forEach(function (p) { p[1].classList.toggle('on', p[0] === i); });
    $('#st-no').textContent = 'STEP 0' + (i + 1) + ' / 05';
    $('#st-name').textContent = names[i];
    ctl.rev = cfg[i].rev; ctl.dens = cfg[i].dens;
    if (tech && tech.redraw) tech.redraw();
  }
  function play() { stop(); if (reduce || userPicked || !techVisible) return; timer = setInterval(function () { setStep((cur + 1) % 5); }, 4500); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  steps.forEach(function (b) {
    b.addEventListener('click', function () { userPicked = true; stop(); setStep(+b.dataset.i); });
  });
  setStep(reduce ? 1 : 0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { techVisible = e[0].isIntersecting; if (techVisible) play(); else stop(); }, { threshold: 0.3 }).observe($('#steps'));
  }

  /* reveal */
  var rvs = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(function (el) { el.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rvs.forEach(function (el) { io.observe(el); });
  }

  /* header + scrollspy */
  var hdr = $('#hdr');
  function onScroll() { hdr.classList.toggle('solid', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var links = $$('#links a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* mobile menu */
  var burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    menu.classList.toggle('open', open); menu.setAttribute('aria-hidden', !open);
    document.body.classList.toggle('lock', open);
    if (open) hdr.classList.add('solid'); else onScroll();
    $$('a,button', menu).forEach(function (el) { el.tabIndex = open ? 0 : -1; });
  }
  setMenu(false);
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
  window.addEventListener('resize', function () { if (window.innerWidth > 1000 && menu.classList.contains('open')) setMenu(false); });

  /* placeholder button does nothing */
  $$('[aria-disabled="true"]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); }); });
})();
