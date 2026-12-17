/* Hotel Senses · efectos en canvas: banda de agua sensorial y partículas doradas del hero.
   Procedural (sin imágenes). requestAnimationFrame, se pausa fuera de pantalla, DPR máximo 2. */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var TAU = Math.PI * 2;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function difAngulo(a, b) {
    var d = b - a;
    while (d > Math.PI) { d -= TAU; }
    while (d < -Math.PI) { d += TAU; }
    return d;
  }

  /* ===================== Partículas doradas (hero) ===================== */
  function iniciarParticulas() {
    var hero = document.getElementById('inicio');
    var cv = hero && hero.querySelector('.hero-particulas');
    if (!cv || !cv.getContext || reduce) { return; }
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, parts = [], raf = 0, visible = false, last = 0;
    var N = window.innerWidth < 700 ? 24 : 44;

    function nueva() {
      return { x: rnd(0, W), y: rnd(0, H), r: rnd(0.6, 2.1), v: rnd(6, 20), d: rnd(-4, 4), a: rnd(0.25, 0.8), f: rnd(0, TAU), s: rnd(0.4, 1.1) };
    }
    function ajustar() {
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      parts = [];
      for (var i = 0; i < N; i++) { parts.push(nueva()); }
    }
    function marco(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      var sec = t / 1000;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.v * dt;
        p.x += (p.d + Math.sin(sec * p.s + p.f) * 6) * dt;
        if (p.y < -6) { p.y = H + 6; p.x = rnd(0, W); }
        var al = p.a * (0.55 + 0.45 * Math.sin(sec * p.s * 1.7 + p.f));
        ctx.fillStyle = 'rgba(212,178,110,' + (al * 0.16).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(246,225,170,' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      }
      if (visible && !document.hidden) { raf = requestAnimationFrame(marco); }
    }
    function arrancar() {
      if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(marco); }
    }

    ajustar();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { visible = e.isIntersecting; });
        arrancar();
      }).observe(hero);
    } else {
      visible = true; arrancar();
    }
    document.addEventListener('visibilitychange', arrancar);
    var tRes = null;
    window.addEventListener('resize', function () { clearTimeout(tRes); tRes = setTimeout(ajustar, 150); });
  }

  /* ===================== Banda de agua sensorial ===================== */
  function iniciarAgua() {
    var sec = document.querySelector('.agua');
    var cv = sec && sec.querySelector('.agua-lienzo');
    if (!cv || !cv.getContext) { return; }
    var ctx = cv.getContext('2d');

    var W = 0, H = 0, fondo = null, brillo = null;
    var peces = [], ondas = [], puntero = null;
    var raf = 0, visible = false, last = 0, tiempo = 0;

    /* Paleta: dorado, terracota y crema sobre verde-azulado profundo */
    var paletas = [
      { base: '#E9CB8E', mancha: '#A85A3C', borde: '#6E3F26' },
      { base: '#F6F1E7', mancha: '#C0503A', borde: '#7C6A45' },
      { base: '#C7784F', mancha: '#F6F1E7', borde: '#5C3322' },
      { base: '#D4B26E', mancha: '#7B3A26', borde: '#5A4420' },
      { base: '#EFE6D2', mancha: '#B8975A', borde: '#6F5F3C' },
      { base: '#A85A3C', mancha: '#E9CB8E', borde: '#4E2A1C' }
    ];

    /* Textura de cáusticos precalculada (mosaico periódico de 160 px) */
    function crearCaustica() {
      var S = 160;
      var c = document.createElement('canvas');
      c.width = S; c.height = S;
      var g = c.getContext('2d');
      var img = g.createImageData(S, S);
      var d = img.data;
      for (var y = 0; y < S; y++) {
        for (var x = 0; x < S; x++) {
          var u = x / S * TAU, v = y / S * TAU;
          var s = Math.sin(2 * u + 1.4 * Math.sin(3 * v)) + Math.sin(3 * v + 1.2 * Math.sin(2 * u + 0.7)) + 0.5 * Math.sin(u + v);
          var m = Math.abs(Math.sin(s * 1.6));
          var i = (y * S + x) * 4;
          d[i] = 200; d[i + 1] = 240; d[i + 2] = 230;
          d[i + 3] = Math.round(Math.pow(1 - m, 12) * 255);
        }
      }
      g.putImageData(img, 0, 0);
      return c;
    }
    var patron = ctx.createPattern(crearCaustica(), 'repeat');

    function objetivo(f) {
      f.ox = rnd(0.08, 0.92) * W;
      f.oy = rnd(0.2, 0.8) * H;
      f.tObj = rnd(3, 7);
    }
    function crearPeces() {
      var n = W < 700 ? 6 : 8;
      var largo = clamp(H * 0.16, 34, 62);
      peces = [];
      for (var i = 0; i < n; i++) {
        var f = {
          x: rnd(0.1, 0.9) * W, y: rnd(0.2, 0.8) * H,
          vx: 0, vy: 0, ang: rnd(-Math.PI, Math.PI), fase: rnd(0, TAU),
          len: largo * rnd(0.85, 1.25), vel: clamp(W / 16, 28, 56) * rnd(0.8, 1.2),
          ox: 0, oy: 0, tObj: 0,
          pal: paletas[i % paletas.length],
          manchas: [rnd(0.15, 0.35), rnd(0.5, 0.7)]
        };
        objetivo(f);
        peces.push(f);
      }
    }

    function ajustar() {
      W = sec.clientWidth; H = sec.clientHeight;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      fondo = ctx.createLinearGradient(0, 0, 0, H);
      fondo.addColorStop(0, '#0B2A2F');
      fondo.addColorStop(0.5, '#0F3D44');
      fondo.addColorStop(1, '#071F24');
      brillo = ctx.createRadialGradient(W * 0.5, -H * 0.15, 0, W * 0.5, -H * 0.15, Math.max(W, H) * 0.7);
      brillo.addColorStop(0, 'rgba(212,178,110,0.16)');
      brillo.addColorStop(1, 'rgba(212,178,110,0)');
      if (!peces.length) { crearPeces(); }
      else { peces.forEach(function (f) { f.x = clamp(f.x, 20, W - 20); f.y = clamp(f.y, 20, H - 20); }); }
      if (reduce) { dibujar(0); }
    }

    /* Física suave: deriva hacia un objetivo, esquiva el cursor y se aparta de las ondas */
    function actualizar(dt) {
      for (var i = 0; i < peces.length; i++) {
        var f = peces[i];
        f.tObj -= dt;
        if (f.tObj <= 0 || Math.hypot(f.ox - f.x, f.oy - f.y) < 40) { objetivo(f); }
        var dx = f.ox - f.x, dy = f.oy - f.y, d = Math.hypot(dx, dy) || 1;
        var sx = dx / d * f.vel, sy = dy / d * f.vel;
        if (puntero) {
          var px = f.x - puntero.x, py = f.y - puntero.y, pd = Math.hypot(px, py) || 1;
          if (pd < 110) { var k = (110 - pd) / 110 * 170; sx += px / pd * k; sy += py / pd * k; }
        }
        for (var j = 0; j < ondas.length; j++) {
          var o = ondas[j];
          var ex = f.x - o.x, ey = f.y - o.y, ed = Math.hypot(ex, ey) || 1;
          var banda = Math.abs(ed - o.r);
          if (banda < 20) { var kk = (1 - banda / 20) * o.a * 150; sx += ex / ed * kk; sy += ey / ed * kk; }
        }
        var mezcla = Math.min(1, dt * 1.8);
        f.vx += (sx - f.vx) * mezcla;
        f.vy += (sy - f.vy) * mezcla;
        var sp = Math.hypot(f.vx, f.vy), max = f.vel * 2;
        if (sp > max) { f.vx *= max / sp; f.vy *= max / sp; sp = max; }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        var m = 40;
        if (f.x < m) { f.vx += (m - f.x) * dt * 4; }
        if (f.x > W - m) { f.vx -= (f.x - (W - m)) * dt * 4; }
        if (f.y < m) { f.vy += (m - f.y) * dt * 4; }
        if (f.y > H - m) { f.vy -= (f.y - (H - m)) * dt * 4; }
        if (sp > 4) { f.ang += difAngulo(f.ang, Math.atan2(f.vy, f.vx)) * Math.min(1, dt * 6); }
        f.fase += dt * (3.2 + sp * 0.04);
      }
      for (var q = ondas.length - 1; q >= 0; q--) {
        var ond = ondas[q];
        ond.r += dt * 70;
        ond.a = Math.max(0, 1 - ond.r / ond.R);
        if (ond.r >= ond.R) { ondas.splice(q, 1); }
      }
    }

    /* Pez estilizado: cuerpo con curvas de Bézier, cola ondulante, manchas y ojo */
    function curva(path, pts) {
      path.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        path.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      var ult = pts[pts.length - 1];
      path.lineTo(ult[0], ult[1]);
    }
    function dibujarPez(f) {
      var L = f.len, hw = L * 0.14, fase = f.fase;
      function lat(s) { return Math.sin(fase - s * 4.6) * L * 0.11 * (0.2 + s * s); }
      function anch(s) { return hw * Math.sqrt(Math.max(0, (1 - s) * (1 + 0.6 * s))); }
      var N = 8, arriba = [], abajo = [], i;
      for (i = 0; i <= N; i++) {
        var s = i / N, x = L * (0.5 - s), y = lat(s), w = anch(s);
        arriba.push([x, y - w]);
        abajo.push([x, y + w]);
      }
      var cuerpo = new Path2D();
      curva(cuerpo, arriba);
      curva(cuerpo, abajo.slice().reverse());
      cuerpo.quadraticCurveTo(L * 0.5 + hw * 0.6, lat(0), arriba[0][0], arriba[0][1]);
      cuerpo.closePath();

      var xe = -L * 0.5, ye = lat(1);
      var aleta = Math.sin(fase - 5.5) * L * 0.12;
      var cola = new Path2D();
      cola.moveTo(xe + L * 0.03, ye - hw * 0.05);
      cola.quadraticCurveTo(xe - L * 0.1, ye - L * 0.06, xe - L * 0.3, ye - L * 0.22 + aleta);
      cola.quadraticCurveTo(xe - L * 0.18, ye + aleta * 0.25, xe - L * 0.3, ye + L * 0.22 + aleta);
      cola.quadraticCurveTo(xe - L * 0.1, ye + L * 0.06, xe + L * 0.03, ye + hw * 0.05);
      cola.closePath();

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.ang);

      ctx.fillStyle = f.pal.mancha;
      ctx.globalAlpha = 0.9;
      ctx.fill(cola);

      ctx.globalAlpha = 1;
      ctx.fillStyle = f.pal.base;
      ctx.fill(cuerpo);

      ctx.save();
      ctx.clip(cuerpo);
      ctx.fillStyle = f.pal.mancha;
      ctx.globalAlpha = 0.85;
      for (i = 0; i < f.manchas.length; i++) {
        var k2 = f.manchas[i];
        ctx.beginPath();
        ctx.ellipse(L * (0.5 - k2), lat(k2) - hw * 0.1, L * 0.11, hw * 0.62, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1;
      ctx.strokeStyle = f.pal.borde;
      ctx.stroke(cuerpo);
      ctx.stroke(cola);

      ctx.globalAlpha = 0.5;
      ctx.fillStyle = f.pal.mancha;
      ctx.beginPath();
      ctx.ellipse(L * 0.18, lat(0.2) + hw * 0.7, L * 0.09, hw * 0.3, -0.5, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#1E2A22';
      ctx.beginPath();
      ctx.arc(L * 0.36, lat(0.02) - hw * 0.28, Math.max(1.1, hw * 0.16), 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    /* Cáusticos: dos capas de la textura desplazándose en pantalla (modo "screen") */
    function dibujarCausticos(t) {
      var capas = [
        { s: 1.9, vx: 14, vy: 9, a: 0.5, ph: 0 },
        { s: 3.2, vx: -8, vy: 6, a: 0.3, ph: 2.1 }
      ];
      for (var c = 0; c < capas.length; c++) {
        var L = capas[c];
        var mod = 160 * L.s;
        var ox = ((t * L.vx) + Math.sin(t * 0.21 + L.ph) * 40) % mod;
        var oy = ((t * L.vy) % mod);
        if (ox < 0) { ox += mod; }
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = L.a;
        ctx.setTransform(DPR * L.s, 0, 0, DPR * L.s, -ox * DPR, -oy * DPR);
        ctx.fillStyle = patron;
        ctx.fillRect(-1000, -1000, 4000, 4000);
        ctx.restore();
      }
    }

    function dibujarOndas() {
      for (var j = 0; j < ondas.length; j++) {
        var o = ondas[j];
        if (o.r <= 0) { continue; }
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(226,244,236,' + (o.a * 0.55).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 0.45, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(226,244,236,' + (o.a * 0.28).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * 0.6, o.r * 0.27, 0, 0, TAU); ctx.stroke();
      }
    }

    function dibujar(t) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = brillo;
      ctx.fillRect(0, 0, W, H);
      dibujarCausticos(t);
      dibujarOndas();
      for (var i = 0; i < peces.length; i++) { dibujarPez(peces[i]); }
    }

    function marco(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      tiempo += dt;
      actualizar(dt);
      dibujar(tiempo);
      if (visible && !document.hidden) { raf = requestAnimationFrame(marco); }
    }
    function arrancar() {
      if (!reduce && !raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(marco); }
    }

    /* Puntero: los peces lo evitan; al pulsar o tocar sale una onda */
    sec.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      puntero = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    sec.addEventListener('pointerleave', function () { puntero = null; });
    sec.addEventListener('pointerdown', function (e) {
      var r = cv.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (reduce) {
        ondas = [{ x: x, y: y, r: 60, R: 130, a: 0.6 }];
        dibujar(tiempo);
        return;
      }
      ondas.push({ x: x, y: y, r: 0, R: 130, a: 1 });
      ondas.push({ x: x, y: y, r: -22, R: 130, a: 1 });
    });

    ajustar();
    if (reduce) { return; }  // movimiento reducido: un único fotograma estático

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { visible = e.isIntersecting; });
        arrancar();
      }).observe(sec);
    } else {
      visible = true; arrancar();
    }
    document.addEventListener('visibilitychange', arrancar);
    var tRes = null;
    window.addEventListener('resize', function () { clearTimeout(tRes); tRes = setTimeout(ajustar, 150); });
  }

  function arrancarTodo() {
    try { iniciarParticulas(); } catch (e) { /* sin partículas si el navegador no admite canvas */ }
    try { iniciarAgua(); } catch (e) { /* la banda queda vacía si falla */ }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancarTodo);
  } else {
    arrancarTodo();
  }
})();
