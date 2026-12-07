/* Point-cloud renderer (canvas 2D, no dependencies).
   Procedurally samples simple scenes and renders them as a rotating,
   scanned "3D reconstruction". Respects prefers-reduced-motion. */
(function () {
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function Builder(seed) { this.r = rng(seed || 7); this.p = []; }
  Builder.prototype.add = function (x, y, z, g) { this.p.push(x, y, z, g); };
  Builder.prototype.n = function (s) { var r = this.r; return (r() + r() + r() - 1.5) * s; };
  Builder.prototype.box = function (cx, cy, cz, w, h, d, n, g, noBottom) {
    var faces = [[w * d, 1], [w * h, 2], [h * d, 0]], r = this.r, tot = 0, i;
    for (i = 0; i < 3; i++) tot += faces[i][0];
    for (i = 0; i < n; i++) {
      var pick = r() * tot, f = pick < faces[0][0] ? 1 : (pick < faces[0][0] + faces[1][0] ? 2 : 0);
      var sgn = r() < 0.5 ? -1 : 1;
      if (f === 1 && noBottom) sgn = 1;
      var x = cx + (r() - 0.5) * w, y = cy + (r() - 0.5) * h, z = cz + (r() - 0.5) * d;
      if (f === 0) x = cx + sgn * w / 2; else if (f === 1) y = cy + sgn * h / 2; else z = cz + sgn * d / 2;
      this.add(x + this.n(0.003), y + this.n(0.003), z + this.n(0.003), g);
    }
  };
  // tapered cylinder between two points
  Builder.prototype.cyl = function (ax, ay, az, bx, by, bz, r0, r1, n, g, caps) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1;
    dx /= L; dy /= L; dz /= L;
    var ux, uy, uz; if (Math.abs(dy) < 0.9) { ux = dz; uy = 0; uz = -dx; } else { ux = 0; uy = -dz; uz = dy; }
    var ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    var vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    var r = this.r;
    for (var i = 0; i < n; i++) {
      var t = r(), a = r() * Math.PI * 2, rad = r0 + (r1 - r0) * t;
      if (caps && r() < 0.18) { t = r() < 0.5 ? 0 : 1; rad = (t ? r1 : r0) * Math.sqrt(r()); }
      var c = Math.cos(a) * rad, s = Math.sin(a) * rad;
      this.add(ax + dx * L * t + ux * c + vx * s, ay + dy * L * t + uy * c + vy * s, az + dz * L * t + uz * c + vz * s, g);
    }
  };
  Builder.prototype.sphere = function (cx, cy, cz, rad, n, g, half) {
    var r = this.r;
    for (var i = 0; i < n; i++) {
      var u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      var y = u; if (half && y < 0) y = -y;
      this.add(cx + Math.cos(a) * s * rad, cy + y * rad, cz + Math.sin(a) * s * rad, g);
    }
  };
  Builder.prototype.plane = function (cx, cy, cz, w, d, n, g, axis, jitter) {
    var r = this.r;
    for (var i = 0; i < n; i++) {
      var a = (r() - 0.5) * w, b = (r() - 0.5) * d, j = this.n(jitter || 0.004);
      if (axis === 'z') this.add(cx + a, cy + b, cz + j, g); else this.add(cx + a, cy + j, cz + b, g);
    }
  };
  Builder.prototype.line = function (ax, ay, az, bx, by, bz, n, g) {
    for (var i = 0; i < n; i++) { var t = this.r(); this.add(ax + (bx - ax) * t + this.n(0.006), ay + (by - ay) * t + this.n(0.006), az + (bz - az) * t + this.n(0.006), g); }
  };

  var SCENES = {
    // desktop robot arm on a table with a few objects
    arm: function (k) {
      var b = new Builder(11);
      b.box(0, -0.025, 0, 1.7, 0.05, 0.95, 3200 * k | 0, 0);
      b.cyl(-0.3, 0, 0, -0.3, 0.09, 0, 0.11, 0.1, 520 * k | 0, 1, true);
      b.sphere(-0.3, 0.13, 0, 0.065, 260 * k | 0, 1);
      b.cyl(-0.3, 0.13, 0, -0.17, 0.5, 0.02, 0.042, 0.036, 620 * k | 0, 1);
      b.sphere(-0.17, 0.5, 0.02, 0.052, 220 * k | 0, 1);
      b.cyl(-0.17, 0.5, 0.02, 0.17, 0.43, 0.06, 0.034, 0.028, 560 * k | 0, 1);
      b.sphere(0.17, 0.43, 0.06, 0.036, 140 * k | 0, 1);
      b.cyl(0.17, 0.43, 0.06, 0.19, 0.32, 0.06, 0.03, 0.026, 200 * k | 0, 1, true);
      b.box(0.155, 0.27, 0.06, 0.016, 0.085, 0.035, 130 * k | 0, 1);
      b.box(0.225, 0.27, 0.06, 0.016, 0.085, 0.035, 130 * k | 0, 1);
      b.cyl(0.19, 0, 0.06, 0.19, 0.12, 0.06, 0.045, 0.05, 520 * k | 0, 2);
      b.box(0.5, 0.045, -0.18, 0.09, 0.09, 0.09, 420 * k | 0, 2);
      b.sphere(0.46, 0.045, 0.22, 0.045, 260 * k | 0, 2);
      b.box(-0.62, 0.016, 0.2, 0.26, 0.032, 0.19, 380 * k | 0, 2);
      b.box(-0.66, 0.05, -0.22, 0.12, 0.1, 0.12, 300 * k | 0, 2);
      return b.p;
    },
    // a care-room / hotel-room: bed, nightstand, lamp, armchair, window, small robot
    room: function (k) {
      var b = new Builder(23);
      b.plane(0, 0, 0, 4.2, 3.2, 3600 * k | 0, 0);
      b.plane(0, 1.15, -1.6, 4.2, 2.3, 2200 * k | 0, 0, 'z');
      // window
      var wx = 0.9, wy = 1.35, ww = 1.1, wh = 1.0, z = -1.58;
      b.line(wx - ww / 2, wy - wh / 2, z, wx + ww / 2, wy - wh / 2, z, 160 * k | 0, 1);
      b.line(wx - ww / 2, wy + wh / 2, z, wx + ww / 2, wy + wh / 2, z, 160 * k | 0, 1);
      b.line(wx - ww / 2, wy - wh / 2, z, wx - ww / 2, wy + wh / 2, z, 140 * k | 0, 1);
      b.line(wx + ww / 2, wy - wh / 2, z, wx + ww / 2, wy + wh / 2, z, 140 * k | 0, 1);
      b.line(wx, wy - wh / 2, z, wx, wy + wh / 2, z, 120 * k | 0, 1);
      // bed
      b.box(-1.05, 0.2, -0.55, 1.1, 0.3, 2.0, 1500 * k | 0, 1, true);
      b.box(-1.05, 0.42, -0.5, 1.04, 0.14, 1.9, 1100 * k | 0, 1, true);
      b.box(-1.05, 0.55, -1.28, 0.7, 0.12, 0.3, 380 * k | 0, 1);
      b.box(-1.05, 0.55, -1.57, 1.14, 1.1, 0.06, 700 * k | 0, 1);
      // nightstand + lamp + cup
      b.box(-0.18, 0.26, -1.3, 0.42, 0.52, 0.4, 700 * k | 0, 1, true);
      b.cyl(-0.24, 0.52, -1.32, -0.24, 0.8, -1.32, 0.015, 0.015, 90 * k | 0, 1);
      b.cyl(-0.24, 0.76, -1.32, -0.24, 0.92, -1.32, 0.13, 0.08, 320 * k | 0, 1);
      b.cyl(-0.06, 0.52, -1.24, -0.06, 0.6, -1.24, 0.03, 0.034, 90 * k | 0, 2);
      // armchair
      b.box(1.15, 0.22, -0.55, 0.75, 0.16, 0.7, 520 * k | 0, 1);
      b.box(1.15, 0.6, -0.86, 0.75, 0.7, 0.14, 520 * k | 0, 1);
      b.box(0.82, 0.38, -0.55, 0.12, 0.3, 0.7, 260 * k | 0, 1);
      b.box(1.48, 0.38, -0.55, 0.12, 0.3, 0.7, 260 * k | 0, 1);
      // small robot (accent)
      b.cyl(0.25, 0, -0.2, 0.25, 0.08, -0.2, 0.2, 0.19, 520 * k | 0, 2, true);
      b.cyl(0.25, 0.08, -0.2, 0.25, 0.55, -0.2, 0.15, 0.13, 900 * k | 0, 2, true);
      b.sphere(0.25, 0.68, -0.2, 0.13, 520 * k | 0, 2);
      b.cyl(0.13, 0.48, -0.15, -0.05, 0.62, -0.62, 0.025, 0.02, 260 * k | 0, 2);
      b.box(-0.07, 0.64, -0.68, 0.06, 0.05, 0.08, 80 * k | 0, 2);
      return b.p;
    }
  };

  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }

  function PointCloud(canvas, opt) {
    opt = opt || {};
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ctx = canvas.getContext('2d');
    var small = window.innerWidth < 760;
    var k = (opt.density || 1) * (small ? 0.6 : 1);
    var raw = SCENES[opt.scene || 'arm'](k);
    if (opt.envKeep != null) { var fr = rng(5), kept = []; for (var e = 0; e < raw.length; e += 4) { if (raw[e + 3] === 0 && fr() > opt.envKeep) continue; kept.push(raw[e], raw[e + 1], raw[e + 2], raw[e + 3]); } raw = kept; }
    var N = raw.length / 4, P = new Float32Array(raw), R = rng(99), key = new Float32Array(N), ph = new Float32Array(N);
    // center + normalise
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], i, j;
    for (i = 0; i < N; i++) for (j = 0; j < 3; j++) { var v = P[i * 4 + j]; if (v < mn[j]) mn[j] = v; if (v > mx[j]) mx[j] = v; }
    var c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], span = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
    for (i = 0; i < N; i++) {
      for (j = 0; j < 3; j++) P[i * 4 + j] = (P[i * 4 + j] - c[j]) / span;
      key[i] = (P[i * 4] + 0.5) * 0.85 + R() * 0.15; ph[i] = R() * 6.283;
    }
    var colors = (opt.colors || ['#888888', '#cccccc', '#ffffff']).map(hex);
    var accent = hex(opt.accent || '#38d9ff');
    var blend = opt.blend || 'lighter';
    var sprite = null;
    if (opt.splats !== false) {
      sprite = document.createElement('canvas'); sprite.width = sprite.height = 32;
      var sg = sprite.getContext('2d'), gr = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
      var sc = opt.splatColor ? hex(opt.splatColor) : accent;
      gr.addColorStop(0, 'rgba(' + sc + ',0.55)'); gr.addColorStop(1, 'rgba(' + sc + ',0)');
      sg.fillStyle = gr; sg.fillRect(0, 0, 32, 32);
    }
    var W = 0, H = 0, dpr = 1, visible = true, start = performance.now();
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, W * dpr | 0); canvas.height = Math.max(1, H * dpr | 0);
      draw(reduce ? (opt.still || 9) : (performance.now() - start) / 1000);
    }
    var LV = 6, buckets = [];
    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var lay = (W < 760 && opt.mobile) ? opt.mobile : opt;
      var yaw = (opt.yaw || 0.5) + (opt.spin ? t * opt.spin : Math.sin(t * (opt.speed || 0.15)) * (opt.swing || 0.45));
      var pitch = opt.pitch == null ? 0.38 : opt.pitch;
      var ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var cx = W * (lay.cx == null ? 0.5 : lay.cx), cy = H * (lay.cy == null ? 0.5 : lay.cy);
      var f = Math.min(W, H) * (lay.scale || 0.9) * 2.4, cam = 2.4;
      var ctl = opt.control, dens = 1;
      var rev = reduce ? 2 : Math.min(2, (t - (opt.delay || 0)) / (opt.reveal || 2.2));
      if (ctl) { rev = ctl.cur; dens = ctl.dcur; }
      if (opt.loopReveal && !reduce) { var cyc = (t % opt.loopReveal) / opt.loopReveal; rev = 0.08 + Math.min(1.12, cyc * 1.8); }
      var scanP = reduce ? -9 : (((t * (opt.scanSpeed || 0.22)) % 1.4) - 0.7);
      var band = 0.035, base = opt.alpha || 0.85, ps = (opt.size || 1.6);
      var sx, sy, x, y, z, xr, zr, yr, d, s, lvl, hi, g;
      for (j = 0; j < colors.length * 2; j++) { if (!buckets[j]) buckets[j] = []; for (var l = 0; l < LV; l++) { buckets[j][l] = buckets[j][l] || []; buckets[j][l].length = 0; } }
      var spl = [];
      for (i = 0; i < N; i++) {
        if (key[i] > rev) continue;
        if (ctl && ph[i] / 6.2832 > dens) continue;
        x = P[i * 4]; y = P[i * 4 + 1]; z = P[i * 4 + 2]; g = P[i * 4 + 3];
        xr = x * ca - z * sa; zr = x * sa + z * ca;
        yr = y * cp - zr * sp; zr = y * sp + zr * cp;
        d = cam + zr; s = f / d;
        sx = cx + xr * s; sy = cy - yr * s;
        if (sx < -10 || sy < -10 || sx > W + 10 || sy > H + 10) continue;
        var depth = Math.max(0, Math.min(1, (cam + 0.6 - d) / 1.2));
        hi = Math.abs(x - scanP) < band ? 1 : 0;
        var fresh = rev - key[i] < 0.04 ? 1 : 0;
        lvl = Math.min(LV - 1, (depth * (LV - 1) + 0.5) | 0);
        buckets[(hi || fresh) ? colors.length + g : g][lvl].push(sx, sy, ps * (0.6 + depth * 0.7) * (hi ? 1.3 : 1));
        if (sprite && (i % (opt.splatEvery || 9) === 0) && g > 0) spl.push(sx, sy, s * 0.012 * (opt.splatSize || 1), depth);
      }
      ctx.globalCompositeOperation = blend;
      if (sprite) {
        for (i = 0; i < spl.length; i += 4) { var r2 = spl[i + 2]; ctx.globalAlpha = (opt.splatAlpha || 1) * (0.08 + spl[i + 3] * 0.14); ctx.drawImage(sprite, spl[i] - r2, spl[i + 1] - r2, r2 * 2, r2 * 2); }
      }
      for (j = 0; j < buckets.length; j++) {
        var col = j < colors.length ? colors[j] : accent;
        ctx.fillStyle = 'rgb(' + col + ')';
        for (var L2 = 0; L2 < LV; L2++) {
          var arr = buckets[j][L2]; if (!arr.length) continue;
          ctx.globalAlpha = base * (0.28 + 0.72 * L2 / (LV - 1));
          ctx.beginPath();
          for (var q = 0; q < arr.length; q += 3) { var z2 = arr[q + 2]; ctx.rect(arr[q] - z2 / 2, arr[q + 1] - z2 / 2, z2, z2); }
          ctx.fill();
        }
      }
      // scan plane line
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    function loop(now) {
      if (opt.control) { var c = opt.control; c.cur += (c.rev - c.cur) * 0.07; c.dcur += (c.dens - c.dcur) * 0.07; }
      if (visible) draw((now - start) / 1000);
      requestAnimationFrame(loop);
    }
    window.addEventListener('resize', resize);
    resize();
    if (!reduce) {
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
      requestAnimationFrame(loop);
    } else draw(opt.still || 9);
    if (opt.control) { opt.control.cur = opt.control.rev; opt.control.dcur = opt.control.dens; }
    return { count: N, redraw: function () { if (reduce) { opt.control && (opt.control.cur = opt.control.rev, opt.control.dcur = opt.control.dens); draw(opt.still || 9); } } };
  }
  window.PointCloud = PointCloud;
})();
