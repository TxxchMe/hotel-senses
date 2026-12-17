/* Hotel Senses · interacción de la página (sin dependencias) */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var puedeHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Menú móvil ---------- */
  var btn = document.getElementById('menu-btn');
  var menu = document.getElementById('menu');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var abierto = menu.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        menu.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Imágenes que no cargan: se ocultan en lugar de mostrar un icono roto ---------- */
  function ocultarSiFalla(img) {
    var caja = img.closest('.media');
    if (caja) { caja.classList.add('media--missing'); }
    else { img.style.display = 'none'; }
  }
  document.querySelectorAll('img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) { ocultarSiFalla(img); }
    else { img.addEventListener('error', function () { ocultarSiFalla(img); }); }
  });

  /* ---------- Cabecera translúcida que cambia al desplazarse ---------- */
  var cabecera = document.querySelector('.site-header');

  /* ---------- Revelado al desplazar ---------- */
  var revelables = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    revelables.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var obsReveal = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          obsReveal.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revelables.forEach(function (el) { obsReveal.observe(el); });
  }

  /* ---------- Contadores animados ---------- */
  function contar(el) {
    var fin = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduce) { el.textContent = fin; return; }
    var t0 = null, dur = 1400;
    el.textContent = '0';
    function paso(t) {
      if (t0 === null) { t0 = t; }
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(fin * e));
      if (k < 1) { requestAnimationFrame(paso); }
    }
    requestAnimationFrame(paso);
  }
  var contadores = document.querySelectorAll('.contador');
  if (!reduce && 'IntersectionObserver' in window) {
    var obsCont = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { contar(en.target); obsCont.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    contadores.forEach(function (el) { obsCont.observe(el); });
  }

  /* ---------- Vídeos ----------
     - Hero: autoplay en bucle; solo se reproduce mientras es visible.
     - data-view: se reproduce cuando la sección está en pantalla.
     - data-start: al terminar vuelve a ese segundo (bucle desde ~4 s).
     - .clip de las habitaciones: hover en escritorio; en móvil, al verse en pantalla. */
  function reproducir(v) {
    var p = v.play();
    if (p && typeof p.catch === 'function') { p.catch(function () {}); }
  }
  document.querySelectorAll('video[data-start]').forEach(function (v) {
    var inicio = parseFloat(v.getAttribute('data-start')) || 0;
    v.addEventListener('loadedmetadata', function () { v.currentTime = inicio; });
    v.addEventListener('ended', function () { v.currentTime = inicio; reproducir(v); });
  });

  var heroVideo = document.querySelector('.hero-video');
  if (heroVideo) {
    heroVideo.muted = true;
    if (reduce) {
      heroVideo.removeAttribute('autoplay');
      heroVideo.pause();
    }
  }

  var videosVista = document.querySelectorAll('video[data-view]');
  videosVista.forEach(function (v) { v.muted = true; });

  if (!reduce && 'IntersectionObserver' in window) {
    if (heroVideo) {
      var obsHero = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) {
          if (en.isIntersecting) { reproducir(heroVideo); } else { heroVideo.pause(); }
        });
      }, { threshold: 0.05 });
      obsHero.observe(heroVideo);
    }

    var obsVista = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { reproducir(v); } else { v.pause(); }
      });
    }, { threshold: 0.25 });
    videosVista.forEach(function (v) { obsVista.observe(v); });

    /* Clips de habitaciones en móvil/tablet (sin hover): se reproducen al verse la tarjeta */
    if (!puedeHover) {
      var obsTarjeta = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) {
          var clip = en.target.querySelector('.clip');
          if (!clip) { return; }
          if (en.isIntersecting) { reproducir(clip); } else { clip.pause(); }
        });
      }, { threshold: 0.6 });
      document.querySelectorAll('.room').forEach(function (r) { obsTarjeta.observe(r); });
    }
  }

  /* Clips de habitaciones con cursor: hover en escritorio */
  if (!reduce && puedeHover) {
    document.querySelectorAll('.room').forEach(function (r) {
      var clip = r.querySelector('.clip');
      if (!clip) { return; }
      r.addEventListener('mouseenter', function () { reproducir(clip); });
      r.addEventListener('mouseleave', function () { clip.pause(); });
    });
  }
  /* Marca el clip como visible cuando de verdad se está reproduciendo */
  document.querySelectorAll('.room .clip').forEach(function (clip) {
    clip.addEventListener('playing', function () { clip.classList.add('is-on'); });
    clip.addEventListener('pause', function () { clip.classList.remove('is-on'); });
    clip.addEventListener('ended', function () { clip.classList.remove('is-on'); });
  });

  /* ---------- Parallax suave en imágenes y vídeos ---------- */
  var parallaxes = document.querySelectorAll('[data-parallax]');
  function actualizarParallax() {
    var vh = window.innerHeight;
    parallaxes.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) { return; }
      var centro = r.top + r.height / 2;
      var p = (centro - vh / 2) / (vh / 2 + r.height / 2);
      p = Math.max(-1, Math.min(1, p));
      el.style.setProperty('--py', (p * -34).toFixed(1) + 'px');
    });
  }

  /* ---------- Desplazamiento: cabecera + parallax (un frame por scroll) ---------- */
  var pendiente = false;
  function alDesplazar() {
    if (cabecera) { cabecera.classList.toggle('is-scrolled', window.scrollY > 24); }
    if (!reduce && !pendiente) {
      pendiente = true;
      requestAnimationFrame(function () { pendiente = false; actualizarParallax(); });
    }
  }
  window.addEventListener('scroll', alDesplazar, { passive: true });
  window.addEventListener('resize', alDesplazar);
  alDesplazar();

  /* ---------- Selector "Elige tu sentido" ---------- */
  var seccionHab = document.getElementById('habitaciones');
  var botonesTema = document.querySelectorAll('.selector-botones button');
  var textoTema = document.querySelector('.selector-texto');
  var tarjetas = document.querySelectorAll('.room');
  function elegirTema(tema, boton) {
    if (seccionHab) { seccionHab.setAttribute('data-theme', tema); }
    botonesTema.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-tema') === tema ? 'true' : 'false');
    });
    if (boton && textoTema) {
      textoTema.textContent = boton.getAttribute('data-texto');
    }
    tarjetas.forEach(function (t) {
      t.classList.toggle('is-current', t.getAttribute('data-room') === tema);
    });
  }
  botonesTema.forEach(function (b) {
    b.addEventListener('click', function () { elegirTema(b.getAttribute('data-tema'), b); });
  });
  if (botonesTema.length) { elegirTema('calma', botonesTema[0]); }

  /* ---------- Formulario sin backend: abre el correo con la solicitud.
     Sustituir el marcador [correo del hotel] por el correo real del hotel. */
  var CORREO_HOTEL = '[correo del hotel]';
  var form = document.getElementById('form-reserva');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var d = new FormData(form);
      var asunto = 'Solicitud de reserva: ' + d.get('habitacion');
      var cuerpo = [
        'Nombre: ' + d.get('nombre'),
        'Correo: ' + d.get('correo'),
        'Teléfono: ' + (d.get('telefono') || '-'),
        'Llegada: ' + d.get('llegada'),
        'Salida: ' + d.get('salida'),
        'Personas: ' + d.get('personas'),
        'Habitación: ' + d.get('habitacion'),
        '',
        d.get('mensaje') || ''
      ].join('\n');
      window.location.href = 'mailto:' + CORREO_HOTEL +
        '?subject=' + encodeURIComponent(asunto) +
        '&body=' + encodeURIComponent(cuerpo);
    });
  }
})();
