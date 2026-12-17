/* Hotel Senses · interacción de la página (sin dependencias)

   Bloques:
   1.  Menú móvil
   2.  Imágenes caídas: se ocultan en vez del icono roto
   3.  Máquina de escribir (data-maq): textos que se van escribiendo
   4.  Ondas de los títulos: se dibujan al entrar en pantalla y luego fluyen
   5.  Revelado + cascadas escalonadas al desplazar
   6.  Contadores animados
   7.  Vídeos (visibilidad, hover, bucle data-start)
   8.  Parallax suave
   9.  Desplazamiento: cabecera, marea de progreso, fundido del hero, fondo de la guía
   10. Selector "Elige tu sentido" (retipea el texto al cambiar)
   11. Guía de respiración (inhala / exhala, 4 + 4 s)
   12. Formulario sin backend (abre el correo)
   13. Preguntas frecuentes (acordeón)
   14. Sonido ambiente del mar (opcional, Web Audio)
   15. Volver arriba (botón con anillo de progreso)
   0.  Cortinilla de entrada (se cierra a 1,2 s tras cargar, nunca más tarde de 3 s)
*/
(function () {
  'use strict';

  var reduce = false; /* animaciones activas siempre (Windows con efectos de animación desactivados también las verá) */
  var puedeHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 0. Cortinilla de entrada ----------
     Se cierra 1,2 s después de cargar la página, y nunca más tarde de 3 s.
     Es solo visual (pointer-events: none): la página responde desde el primer instante. */
  var intro = document.getElementById('intro');
  var trasIntro = [];
  var introFuera = !intro;
  /* Las escrituras que deben esperar a que se vaya la cortinilla usan esta cola */
  function alSalirIntro(fn) { if (introFuera) { fn(); } else { trasIntro.push(fn); } }
  if (intro) {
    var inicioIntro = Date.now();
    var cerrarIntro = function () {
      if (introFuera) { return; }
      introFuera = true;
      intro.classList.add('is-fuera');
      setTimeout(function () {
        trasIntro.forEach(function (f) { f(); });
        trasIntro = [];
        if (intro.parentNode) { intro.parentNode.removeChild(intro); }
      }, 700);
    };
    var alCargar = function () {
      setTimeout(cerrarIntro, Math.max(0, 1200 - (Date.now() - inicioIntro)));
    };
    if (document.readyState === 'complete') { alCargar(); }
    else { window.addEventListener('load', alCargar); }
    setTimeout(cerrarIntro, 3000);
  }

  /* ---------- 1. Menú móvil ---------- */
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

  /* ---------- 2. Imágenes que no cargan ---------- */
  function ocultarSiFalla(img) {
    var caja = img.closest('.media');
    if (caja) { caja.classList.add('media--missing'); }
    else { img.style.display = 'none'; }
  }
  document.querySelectorAll('img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) { ocultarSiFalla(img); }
    else { img.addEventListener('error', function () { ocultarSiFalla(img); }); }
  });

  /* ---------- 3. Máquina de escribir ----------
     El texto original se guarda en data-texto; el nodo se vacía y se rellena
     letra a letra con un cursor. Ritmo con variaciones: pausas en , ; : « »
     y puntos suspensivos. Velocidad base configurable con data-maq-vel (ms/letra).
     Con «reducir movimiento» no se escribe: queda el texto completo (CSS lo muestra). */
  var maquinas = [];   /* Cola global: solo una escritura a la vez, en orden de llegada */
  var maqOcupada = false;

  function escribirNodo(el, texto, vel, alTerminar) {
    /* Token de la tirada: si el elemento se retipea, la tirada vieja se cancela */
    var tirada = { cancelada: false };
    el.__maqTirada = tirada;
    /* Reserva la altura del texto completo: los saltos de línea durante la
       escritura no empujan el contenido de abajo (sin layout shift). */
    if (!el.style.minHeight) { el.style.minHeight = el.offsetHeight + 'px'; }
    var h1 = el.tagName === 'H1';
    var cursor = document.createElement('span');
    cursor.className = h1 ? 'hero-cursor is-quieto' : 'cursor-maq is-quieto';
    cursor.setAttribute('aria-hidden', 'true');
    var dato = document.createTextNode('');
    el.textContent = '';
    el.appendChild(dato);
    el.appendChild(cursor);
    var i = 0;
    var n = texto.length;
    function paso() {
      if (tirada.cancelada) { siguienteMaquina(); return; }
      if (i < n) {
        var c = texto.charAt(i);
        dato.appendData ? dato.appendData(c) : (dato.data += c);
        i++;
        var t = vel;
        if (c === ' ') { t = vel * 1.6; }
        else if (',;:·'.indexOf(c) !== -1) { t = vel * 6; }
        else if ('.!?…'.indexOf(c) !== -1) { t = vel * 9; }
        else if ('«»"'.indexOf(c) !== -1) { t = vel * 3; }
        setTimeout(paso, t);
      } else {
        cursor.classList.remove('is-quieto');   /* al terminar, el cursor parpadea */
        el.style.minHeight = '';                  /* de nuevo altura natural */
        if (alTerminar) { alTerminar(); }
        siguienteMaquina();
      }
    }
    setTimeout(paso, vel);
  }

  function siguienteMaquina() {
    maqOcupada = false;
    var sig = maquinas.shift();
    if (sig) { maqOcupada = true; escribirNodo(sig.el, sig.texto, sig.vel, sig.fin); }
  }

  /* Cancela toda escritura pendiente de un elemento (cola y tirada en curso) */
  function cancelarMaquina(el) {
    maquinas = maquinas.filter(function (m) { return m.el !== el; });
    if (el.__maqTirada) { el.__maqTirada.cancelada = true; el.__maqTirada = null; }
  }

  function encolarMaquina(el, alTerminar) {
    var texto = el.getAttribute('data-maq-texto');
    if (!texto) {
      texto = el.textContent.replace(/\s+/g, ' ').trim();
      el.setAttribute('data-maq-texto', texto);
    }
    var vel = parseFloat(el.getAttribute('data-maq-vel')) || 26;
    maquinas.push({ el: el, texto: texto, vel: vel, fin: alTerminar });
    if (!maqOcupada) { siguienteMaquina(); }
  }

  var pistaAgua = document.querySelector('.agua-pista');
  document.querySelectorAll('[data-maq]').forEach(function (el) {
    if (reduce) { return; }   /* texto completo, sin escritura */
    if (el.closest('.hero')) {
      /* El H1 de la portada se escribe al cargar la página, tras el destello de entrada */
      alSalirIntro(function () { setTimeout(function () { encolarMaquina(el); }, 200); });
    } else if (el.classList.contains('agua-eslogan')) {
      /* El eslogan del agua arranca al ver la banda; al terminar, la pista "Toca el agua" */
      observarUnaVez(el, function () {
        encolarMaquina(el, function () {
          if (pistaAgua) { pistaAgua.classList.add('is-visible'); }
        });
      });
    } else if (el.classList.contains('selector-texto')) {
      /* El texto del selector se prepara, pero lo escribe elegirTema() (retipeo) */
      el.setAttribute('data-maq-texto', el.textContent.replace(/\s+/g, ' ').trim());
    } else {
      /* El resto (la cita del hotel) al llegar a pantalla */
      var retardo = parseInt(el.getAttribute('data-maq-retardo'), 10) || 0;
      observarUnaVez(el, function () {
        setTimeout(function () { encolarMaquina(el); }, retardo);
      });
    }
  });

  function observarUnaVez(el, alVer) {
    if (!('IntersectionObserver' in window)) { alVer(); return; }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { obs.unobserve(en.target); alVer(); }
      });
    }, { threshold: 0.4 });
    obs.observe(el);
  }

  /* ---------- 4. Ondas de los títulos: dibujarse al entrar, luego fluir ---------- */
  var olas = document.querySelectorAll('.onda-titulo');
  if (reduce || !('IntersectionObserver' in window)) {
    olas.forEach(function (o) { o.classList.add('is-dibujada', 'is-fluyendo'); });
  } else {
    var obsOlas = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) { return; }
        var o = en.target;
        obsOlas.unobserve(o);
        o.classList.add('is-dibujada');                     /* el trazo se traza */
        setTimeout(function () { o.classList.add('is-fluyendo'); }, 1700);  /* y fluye */
      });
    }, { threshold: 0.6 });
    olas.forEach(function (o) { obsOlas.observe(o); });
  }

  /* ---------- 5. Revelado y cascadas escalonadas ---------- */
  var revelables = document.querySelectorAll('.reveal');
  var escalares = document.querySelectorAll(
    '.stats div,.checks li,.chips li,.contacto-datos li,' +
    '.rooms .room,.tarifas .tarifa,.dos .tarjeta,.tres article,.faq-item'
  );
  if (reduce || !('IntersectionObserver' in window)) {
    revelables.forEach(function (el) { el.classList.add('is-visible'); });
    escalares.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var obsReveal = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          obsReveal.unobserve(en.target);
        } else if (en.boundingClientRect.top < 0) {
          /* Quedó por encima sin cruzar el umbral (salto brusco): se revela igual */
          en.target.classList.add('is-visible');
          obsReveal.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revelables.forEach(function (el) { obsReveal.observe(el); });

    /* Cascadas: dentro de cada grupo, cada elemento entra tras el anterior.
       El grupo arranca cuando su PRIMER elemento ya es visible (no al vuelo sobre
       elementos aún ocultos: el padre .reveal contiene la rejilla entera). */
    var obsEscalera = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting && en.boundingClientRect.top >= 0) { return; }
        var el = en.target;
        obsEscalera.unobserve(el);
        var grupo = el.parentElement;
        var hermanos = Array.prototype.slice.call(grupo.children).filter(function (h) {
          return h.classList.contains('room') || h.classList.contains('tarifa') ||
                 h.classList.contains('tarjeta') || h.tagName === 'ARTICLE' || h.tagName === 'DIV' || h.tagName === 'LI';
        });
        var idx = hermanos.indexOf(el);
        el.style.setProperty('--d', (Math.max(0, idx) * 0.12).toFixed(2) + 's');
        el.classList.add('is-visible');
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -30px 0px' });
    escalares.forEach(function (el) { obsEscalera.observe(el); });
  }

  /* ---------- 6. Contadores animados ---------- */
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

  /* ---------- 7. Vídeos ---------- */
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

  if (!reduce && puedeHover) {
    document.querySelectorAll('.room').forEach(function (r) {
      var clip = r.querySelector('.clip');
      if (!clip) { return; }
      r.addEventListener('mouseenter', function () { reproducir(clip); });
      r.addEventListener('mouseleave', function () { clip.pause(); });
    });
  }
  document.querySelectorAll('.room .clip').forEach(function (clip) {
    clip.addEventListener('playing', function () { clip.classList.add('is-on'); });
    clip.addEventListener('pause', function () { clip.classList.remove('is-on'); });
    clip.addEventListener('ended', function () { clip.classList.remove('is-on'); });
  });

  /* ---------- 8. Parallax suave ---------- */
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

  /* ---------- 9. Desplazamiento: cabecera, marea, fundido del hero, fondo de la guía ---------- */
  var cabecera = document.querySelector('.site-header');
  var marea = document.querySelector('.marea');
  var hero = document.querySelector('.hero');
  var seccionesOscuras = document.querySelectorAll('.seccion--verde,.agua,.site-footer');
  var pendiente = false;
  var diaLista = document.getElementById('dia');
  var volverBtn = document.getElementById('volver-arriba');
  var volverAro = document.getElementById('volver-progreso');
  var CIRC = 2 * Math.PI * 21;   /* perímetro del anillo (r = 21) */

  function alDesplazar() {
    var y = window.scrollY;
    if (cabecera) { cabecera.classList.toggle('is-scrolled', y > 24); }
    if (marea) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? y / max : 0;
      marea.style.setProperty('--progreso', p.toFixed(4));
    }
    /* El hero se apaga al bajar: la atención pasa al contenido */
    if (hero) {
      var altoHero = hero.offsetHeight || 1;
      var k = Math.min(1, Math.max(0, (y - altoHero * 0.25) / (altoHero * 0.5)));
      hero.classList.toggle('is-alejando', k > 0.55);
    }
    /* Fondo de la guía de respiración: oscura si el centro de pantalla cae
       en una sección verde / agua / footer */
    var fondoOscuro = false;
    var cy = window.innerHeight / 2;
    for (var i = 0; i < seccionesOscuras.length; i++) {
      var r = seccionesOscuras[i].getBoundingClientRect();
      if (r.top <= cy && r.bottom >= cy) { fondoOscuro = true; break; }
    }
    document.documentElement.setAttribute('data-fondo', fondoOscuro ? 'oscuro' : 'claro');
    /* Línea de tiempo "Un día": la línea dorada crece según avanza la lectura */
    if (diaLista) {
      var rd = diaLista.getBoundingClientRect();
      var pd = (window.innerHeight * 0.6 - rd.top) / (rd.height || 1);
      diaLista.style.setProperty('--p', Math.max(0, Math.min(1, pd)).toFixed(4));
    }
    /* Volver arriba: aparece tras 600 px y el anillo marca el progreso total */
    if (volverBtn) {
      var totalVolver = document.documentElement.scrollHeight - window.innerHeight;
      var pv = totalVolver > 0 ? y / totalVolver : 0;
      volverBtn.classList.toggle('is-visible', y > 600);
      if (volverAro) { volverAro.style.strokeDashoffset = (CIRC * (1 - Math.min(1, pv))).toFixed(2); }
    }
    if (!reduce && !pendiente) {
      pendiente = true;
      requestAnimationFrame(function () { pendiente = false; actualizarParallax(); });
    }
  }
  window.addEventListener('scroll', alDesplazar, { passive: true });
  window.addEventListener('resize', alDesplazar);
  alDesplazar();

  /* ---------- 10. Selector "Elige tu sentido" ----------
     Al cambiar de tema, el texto se borra y se reescribe (máquina de escribir). */
  var seccionHab = document.getElementById('habitaciones');
  var botonesTema = document.querySelectorAll('.selector-botones button');
  var textoTema = document.querySelector('.selector-texto');
  var textoTemaSR = document.querySelector('.selector .sr-solo');
  var tarjetas = document.querySelectorAll('.room');
  var retipeoProgramado = null;

  function escribirTema(texto) {
    if (reduce || !textoTema) { return; }
    if (retipeoProgramado) { clearTimeout(retipeoProgramado); }
    cancelarMaquina(textoTema);
    textoTema.classList.add('is-borrando');
    retipeoProgramado = setTimeout(function () {
      retipeoProgramado = null;
      textoTema.classList.remove('is-borrando');
      textoTema.setAttribute('data-maq-texto', texto);
      encolarMaquina(textoTema);
    }, 380);
  }

  function elegirTema(tema, boton) {
    if (seccionHab) { seccionHab.setAttribute('data-theme', tema); }
    botonesTema.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-tema') === tema ? 'true' : 'false');
    });
    var texto = boton ? boton.getAttribute('data-texto') : '';
    if (boton && textoTema) {
      if (reduce) {
        textoTema.textContent = texto;   /* sin animación: cambio directo */
      } else {
        escribirTema(texto);
      }
    }
    /* Región viva para lectores de pantalla: el texto completo, una sola vez */
    if (texto && textoTemaSR) { textoTemaSR.textContent = texto; }
    tarjetas.forEach(function (t) {
      t.classList.toggle('is-current', t.getAttribute('data-room') === tema);
    });
  }
  botonesTema.forEach(function (b) {
    b.addEventListener('click', function () { elegirTema(b.getAttribute('data-tema'), b); });
  });
  /* El primer texto se escribe cuando la sección llega a pantalla (no antes) */
  if (botonesTema.length) {
    if (reduce || !textoTema || !('IntersectionObserver' in window)) {
      elegirTema('calma', botonesTema[0]);
    } else {
      /* Marca el tema sin escribir aún: el texto arranca al verse la sección */
      seccionHab.setAttribute('data-theme', 'calma');
      botonesTema.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-tema') === 'calma' ? 'true' : 'false');
      });
      tarjetas.forEach(function (t) {
        t.classList.toggle('is-current', t.getAttribute('data-room') === 'calma');
      });
      var inicial = botonesTema[0].getAttribute('data-texto');
      if (textoTemaSR) { textoTemaSR.textContent = inicial; }
      observarUnaVez(textoTema, function () { escribirTema(inicial); });
    }
  }

  /* ---------- 11. Guía de respiración (4 s inhala + 4 s exhala) ---------- */
  var respEtiqueta = document.getElementById('respiracion-etiqueta');
  var respFase = document.getElementById('respiracion-fase');
  var resp = document.getElementById('respiracion');
  if (resp) {
    setTimeout(function () { resp.classList.add('is-in'); }, 2600);
    if (reduce) {
      /* Con movimiento reducido la guía no cuenta segundos: queda como sello fijo */
      if (respFase) { respFase.textContent = 'con calma'; }
    } else {
      var t0Resp = Date.now();
      var ultFase = '';
      function ticRespiracion() {
        var transcurrido = (Date.now() - t0Resp) / 1000;
        var ciclo = transcurrido % 8;          /* 0-4 inhala, 4-8 exhala */
        var seg = Math.floor(ciclo % 4) + 1;
        var fase = ciclo < 4 ? 'inhala' : 'exhala';
        var texto = fase + ' · ' + seg + ' de 4';
        if (texto !== ultFase && respFase) {
          respFase.textContent = texto;
          ultFase = texto;
        }
        requestAnimationFrame(ticRespiracion);
      }
      requestAnimationFrame(ticRespiracion);
    }
  }

  /* ---------- 12. Formulario sin backend ---------- */
  var CORREO_HOTEL = 'reservas@hotelsenses.es';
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

  /* ---------- 13. Preguntas frecuentes (acordeón; la altura la anima el CSS) ---------- */
  document.querySelectorAll('.faq-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var abierta = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', abierta ? 'false' : 'true');
      b.closest('.faq-item').classList.toggle('is-abierta', !abierta);
    });
  });

  /* ---------- 14. Sonido ambiente del mar ----------
     Opcional y apagado al entrar. Sin archivos de audio: ruido filtrado con
     oleaje lento (la luz del filtro y el volumen suben y bajan con LFO). */
  var sonidoBtn = document.getElementById('sonido-btn');
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (sonidoBtn && !AudioCtx) { sonidoBtn.style.display = 'none'; }
  if (sonidoBtn && AudioCtx) {
    var audio = null;
    var sonando = false;

    function crearMar(ac) {
      var largo = ac.sampleRate * 4;
      var buf = ac.createBuffer(1, largo, ac.sampleRate);
      var datos = buf.getChannelData(0);
      for (var i = 0; i < largo; i++) { datos[i] = (Math.random() * 2 - 1) * 0.6; }
      var ruido = ac.createBufferSource();
      ruido.buffer = buf;
      ruido.loop = true;
      var filtro = ac.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 500;
      filtro.Q.value = 0.8;
      /* Oleaje de filtro: la luz sube y baja cada ~7 s */
      var lfoFiltro = ac.createOscillator();
      lfoFiltro.frequency.value = 1 / 7;
      var profFiltro = ac.createGain();
      profFiltro.gain.value = 320;
      lfoFiltro.connect(profFiltro);
      profFiltro.connect(filtro.frequency);
      /* Oleaje de volumen: cada ola crece y se retira en ~9 s */
      var olas = ac.createGain();
      olas.gain.value = 0.22;
      var lfoOlas = ac.createOscillator();
      lfoOlas.frequency.value = 1 / 9;
      var profOlas = ac.createGain();
      profOlas.gain.value = 0.18;
      lfoOlas.connect(profOlas);
      profOlas.connect(olas.gain);
      /* Master: fundido de entrada y salida */
      var master = ac.createGain();
      master.gain.value = 0;
      ruido.connect(filtro);
      filtro.connect(olas);
      olas.connect(master);
      master.connect(ac.destination);
      ruido.start();
      lfoFiltro.start();
      lfoOlas.start();
      return master;
    }

    sonidoBtn.addEventListener('click', function () {
      /* El contexto de audio nace con el primer clic (los navegadores lo exigen) */
      if (!audio) {
        var ac = new AudioCtx();
        audio = { ctx: ac, master: crearMar(ac) };
      }
      sonando = !sonando;
      var t = audio.ctx.currentTime;
      audio.master.gain.cancelScheduledValues(t);
      if (sonando) {
        audio.ctx.resume();
        audio.master.gain.setTargetAtTime(0.5, t, 1.1);
      } else {
        audio.master.gain.setTargetAtTime(0, t, 0.35);
        setTimeout(function () { if (!sonando && audio) { audio.ctx.suspend(); } }, 1500);
      }
      sonidoBtn.setAttribute('aria-pressed', sonando ? 'true' : 'false');
      sonidoBtn.classList.toggle('is-sonando', sonando);
    });

    /* En una pestaña oculta el mar se calla y vuelve al mostrarla */
    document.addEventListener('visibilitychange', function () {
      if (!audio || !sonando) { return; }
      if (document.hidden) { audio.ctx.suspend(); } else { audio.ctx.resume(); }
    });
  }

  /* ---------- 15. Volver arriba ---------- */
  if (volverBtn) {
    volverBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
