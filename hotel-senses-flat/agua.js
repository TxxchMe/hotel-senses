/* Hotel Senses · efectos en canvas: banda de agua sensorial y partículas doradas del hero.
   Procedural (sin imágenes). requestAnimationFrame, se pausa fuera de pantalla, DPR máximo 2.
   Con "reducir movimiento" el ambiente sigue animado, nunca estático: solo más lento y suave.
   Paleta académica: verde 1F3D2B, crema F6F1E7, arena E9DFC9, oro B08D57 / D2B078. */
(function () {
  'use strict';

  var reduce = false;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var TAU = Math.PI * 2;
  /* En "reducir movimiento" el agua sigue viva, pero a un ritmo muy suave. */
  var K = reduce ? 0.55 : 1;    /* velocidad: causticos ~8 px/s, deriva apreciable */
  var KA = reduce ? 0.35 : 1;   /* amplitud de las olas: más suaves, no planas */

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
    if (!cv || !cv.getContext) { return; }
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, parts = [], raf = 0, visible = false, last = 0;
    var N = window.innerWidth < 700 ? 24 : 44;

    function nueva() {
      return { x: rnd(0, W), y: rnd(0, H), r: rnd(0.6, 2.1), v: rnd(6, 20) * K, d: rnd(-4, 4) * K, a: rnd(0.25, 0.8), f: rnd(0, TAU), s: rnd(0.4, 1.1) * K };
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
        ctx.fillStyle = 'rgba(210,176,120,' + (al * 0.16).toFixed(3) + ')';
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

  /* ===================== Banda de agua sensorial =====================
     Rediseñada: sin peces. Agua serena y luminosa en la paleta del hotel.
     - Fondo: verde profundo de la marca (#122B1F -> #1F3D2B) con brillo dorado superior.
     - 3 capas de olas sinusoidales (crema/arena translúcidas) que se desplazan a
       velocidades distintas, con causticos dorados suaves encima.
     - Ondas concéntricas al tocar (interacción), con empuje en el agua.
     - Hojas de oro flotando a la deriva (guiño al brand, muy sutil).
     - Con "reducir movimiento": deriva muy suave (~8 px/s) y clic funcional. */
  function iniciarAgua() {
    var sec = document.querySelector('.agua');
    var cv = sec && sec.querySelector('.agua-lienzo');
    if (!cv || !cv.getContext) { return; }
    var ctx = cv.getContext('2d');

    var W = 0, H = 0, fondo = null, brillo = null;
    var hojas = [], ondas = [], puntero = null;
    var raf = 0, visible = false, last = 0, tiempo = 0;

    /* Paleta académica del hotel: crema, arena y oro sobre verde profundo */
    var COL = {
      verdeHondo: '#122B1F',
      verde: '#1F3D2B',
      crema: '246,241,231',      /* F6F1E7 en rgb */
      arena: '233,223,201',     /* E9DFC9 */
      oro: '210,176,120',       /* D2B078 */
      oroOsc: '176,141,87'      /* B08D57 */
    };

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
          /* Tinte dorado en vez de verdoso */
          d[i] = 255; d[i + 1] = 230; d[i + 2] = 178;
          d[i + 3] = Math.round(Math.pow(1 - m, 12) * 255);
        }
      }
      g.putImageData(img, 0, 0);
      return c;
    }
    var patron = ctx.createPattern(crearCaustica(), 'repeat');

    function crearHojas() {
      var n = W < 700 ? 7 : 12;
      hojas = [];
      for (var i = 0; i < n; i++) {
        hojas.push({
          x: rnd(0, W), y: rnd(0, H),
          r: rnd(6, 14), rot: rnd(0, TAU), vr: rnd(-0.3, 0.3) * K,
          vx: rnd(4, 12) * K, vy: rnd(-6, -1.5) * K,
          a: rnd(0.55, 0.9), f: rnd(0, TAU), s: rnd(0.4, 1.2) * K
        });
      }
    }

    function ajustar() {
      W = sec.clientWidth; H = sec.clientHeight;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      fondo = ctx.createLinearGradient(0, 0, 0, H);
      fondo.addColorStop(0, '#1F3D2B');
      fondo.addColorStop(0.55, '#16352A');
      fondo.addColorStop(1, '#0E2419');
      brillo = ctx.createRadialGradient(W * 0.5, -H * 0.1, 0, W * 0.5, -H * 0.1, Math.max(W, H) * 0.75);
      brillo.addColorStop(0, 'rgba(210,176,120,0.34)');
      brillo.addColorStop(0.45, 'rgba(210,176,120,0.12)');
      brillo.addColorStop(1, 'rgba(210,176,120,0)');
      if (!hojas.length) { crearHojas(); }
      else { hojas.forEach(function (h) { h.x = clamp(h.x, 10, W - 10); h.y = clamp(h.y, 10, H - 10); }); }
    }

    /* Ondas del fondo: sumas de senos suaves, cada capa con fase y velocidad propias */
    function dibujarOlas(t) {
      var capas = [
        { amp: 8 * KA, lon: 0.012, vel: 0.30 * K, y0: 0.30, color: COL.crema, al: 0.13, lw: 1.4 },
        { amp: 11 * KA, lon: 0.009, vel: 0.20 * K, y0: 0.48, color: COL.arena, al: 0.18, lw: 1.8 },
        { amp: 10 * KA, lon: 0.016, vel: 0.14 * K, y0: 0.66, color: COL.crema, al: 0.14, lw: 1.4 },
        { amp: 15 * KA, lon: 0.007, vel: 0.10 * K, y0: 0.84, color: COL.oro, al: 0.22, lw: 2.2 }
      ];
      for (var c = 0; c < capas.length; c++) {
        var L = capas[c];
        ctx.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var y = H * L.y0
            + Math.sin(x * L.lon + t * L.vel * TAU) * L.amp
            + Math.sin(x * L.lon * 0.37 + t * L.vel * 1.7 + c * 2.1) * L.amp * 0.5;
          if (x === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
        }
        ctx.strokeStyle = 'rgba(' + L.color + ',' + L.al + ')';
        ctx.lineWidth = L.lw;
        ctx.stroke();
      }
    }

    function actualizarHojas(dt) {
      for (var i = 0; i < hojas.length; i++) {
        var h = hojas[i];
        h.x += (h.vx + Math.sin(tiempo * h.s + h.f) * 4) * dt;
        h.y += h.vy * dt;
        h.rot += h.vr * dt;
        if (h.y < -12) { h.y = H + 12; h.x = rnd(0, W); }
        if (h.x > W + 12) { h.x = -12; }
        if (h.x < -12) { h.x = W + 12; }
        /* las hojas huyen suavemente del puntero, como hojas en el agua */
        if (puntero) {
          var dx = h.x - puntero.x, dy = h.y - puntero.y, d = Math.hypot(dx, dy);
          if (d < 90 && d > 0.1) {
            var k = (1 - d / 90) * 60 * dt;
            h.x += dx / d * k; h.y += dy / d * k;
          }
        }
      }
    }

    function dibujarHojas() {
      for (var i = 0; i < hojas.length; i++) {
        var h = hojas[i];
        var al = h.a * (0.7 + 0.3 * Math.sin(tiempo * h.s * 1.5 + h.f));
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        /* hoja dorada: elipse con vena central crema, como un reflejo del sol en el agua */
        ctx.fillStyle = 'rgba(' + COL.oro + ',' + al.toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(0, 0, h.r, h.r * 0.42, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + COL.crema + ',' + (al * 0.8).toFixed(3) + ')';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-h.r * 0.85, 0);
        ctx.lineTo(h.r * 0.85, 0);
        ctx.stroke();
        /* halo suave alrededor de la hoja */
        ctx.fillStyle = 'rgba(' + COL.oro + ',' + (al * 0.25).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(0, 0, h.r * 1.9, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    /* Cáusticos: dos capas de la textura desplazándose en pantalla (modo "screen") */
    function dibujarCausticos(t) {
      var capas = [
        { s: 1.9, vx: 14 * K, vy: 9 * K, a: 0.42, ph: 0 },
        { s: 3.2, vx: -8 * K, vy: 6 * K, a: 0.24, ph: 2.1 }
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

    function dibujarOndasTacto() {
      for (var j = 0; j < ondas.length; j++) {
        var o = ondas[j];
        if (o.r <= 0) { continue; }
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(' + COL.crema + ',' + (o.a * 0.55).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 0.45, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(' + COL.oro + ',' + (o.a * 0.30).toFixed(3) + ')';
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
      dibujarOlas(t);
      dibujarOndasTacto();
      dibujarHojas();
    }

    function marco(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      tiempo += dt;
      actualizarHojas(dt);
      for (var q = ondas.length - 1; q >= 0; q--) {
        var ond = ondas[q];
        ond.r += dt * 80 * K;
        ond.a = Math.max(0, 1 - ond.r / ond.R);
        if (ond.r >= ond.R) { ondas.splice(q, 1); }
      }
      dibujar(tiempo);
      if (visible && !document.hidden) { raf = requestAnimationFrame(marco); }
    }
    function arrancar() {
      if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(marco); }
    }

    /* Puntero: las hojas lo evitan; al pulsar o tocar sale una onda */
    sec.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      puntero = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    sec.addEventListener('pointerleave', function () { puntero = null; });
    sec.addEventListener('pointerdown', function (e) {
      var r = cv.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      ondas.push({ x: x, y: y, r: 0, R: 130, a: 1 });
      ondas.push({ x: x, y: y, r: -22, R: 130, a: 1 });
    });

    ajustar();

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
