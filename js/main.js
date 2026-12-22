/* ==========================================================================
   La Boutique Cat & Dog — Interacciones del sitio
   Menú móvil, carrusel de portada, enlaces de WhatsApp/Maps, visibilidad de
   datos configurables y animaciones de aparición.
   ========================================================================== */
(function () {
  "use strict";

  var config = {};

  /* ---------------------- Listeners globales sin duplicar --------------- */
  /* El panel visual re-renderiza esta página muchas veces (cada tecla en
     el formulario). Si cada pasada colgara un listener nuevo de document
     o window, se acumularían: fuga de memoria y timers de carruseles
     huérfanos que siguen corriendo. Este puente instala UN listener por
     clave y siempre ejecuta la función más reciente (que apunta al DOM
     actual). */
  var puentesGlobales = {};

  function oyenteGlobal(clave, objetivo, evento, fn, opciones) {
    var p = puentesGlobales[clave];
    if (!p) {
      p = puentesGlobales[clave] = { objetivo: objetivo, evento: evento, opciones: opciones, fn: fn };
      p.handler = function (ev) { p.fn(ev); };
      objetivo.addEventListener(evento, p.handler, opciones);
      return;
    }
    if (p.objetivo !== objetivo || p.evento !== evento) {
      p.objetivo.removeEventListener(p.evento, p.handler, p.opciones);
      p.objetivo = objetivo;
      p.evento = evento;
      p.opciones = opciones;
      p.handler = function (ev) { p.fn(ev); };
      objetivo.addEventListener(evento, p.handler, opciones);
    }
    p.fn = fn;
  }

  function isConfigured(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  /* ---------------------- WhatsApp y Google Maps ------------------------ */
  function buildWhatsAppUrl(message) {
    var number = String(config.whatsapp || "").replace(/[^0-9]/g, "");
    var text = encodeURIComponent(message || config.whatsappDefaultMessage || "");
    return "https://wa.me/" + number + "?text=" + text;
  }

  function setupWhatsAppLinks() {
    if (!isConfigured(config.whatsapp)) return;
    var links = document.querySelectorAll("[data-wa-link]");
    Array.prototype.forEach.call(links, function (el) {
      el.setAttribute("href", buildWhatsAppUrl(el.getAttribute("data-wa-msg")));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    });
  }

  function setupMapsLinks() {
    if (!isConfigured(config.mapsQuery)) return;
    var links = document.querySelectorAll("[data-maps-link]");
    Array.prototype.forEach.call(links, function (el) {
      el.setAttribute(
        "href",
        "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(config.mapsQuery)
      );
    });
  }

  /* ------------- Visibilidad según datos cargados en config.js ---------- */
  /* [data-if="clave"]      -> visible solo si esa clave tiene valor.
     [data-if-any="a,b"]    -> visible si al menos una clave tiene valor. */
  function setupVisibility() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-if]"), function (el) {
      el.hidden = !isConfigured(config[el.getAttribute("data-if")]);
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-if-any]"), function (el) {
      var keys = el.getAttribute("data-if-any").split(",");
      var any = keys.some(function (k) { return isConfigured(config[k.trim()]); });
      el.hidden = !any;
    });

    if (!isConfigured(config.whatsapp)) {
      Array.prototype.forEach.call(document.querySelectorAll("[data-wa-link]"), function (el) {
        el.hidden = true;
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-maps-link]"), function (el) {
      el.hidden = !isConfigured(config.mapsQuery);
    });
  }

  /* ---------------- Campos de texto / enlaces configurables ------------- */
  function setupConfigFields() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-config]"), function (el) {
      var key = el.getAttribute("data-config");
      var value = config[key];
      if (!isConfigured(value)) return;

      var isLink = el.tagName === "A";
      var hasIcon = !!el.querySelector("svg");

      if (isLink) {
        el.setAttribute("href", key === "email" ? "mailto:" + value : value);
      }
      /* No pisar el texto interno de enlaces con íconos (redes sociales) */
      if (!hasIcon) {
        el.textContent = value;
      }
    });
  }

  /* ------------------------------ Año ----------------------------------- */
  function setupYear() {
    var nodes = document.querySelectorAll("[data-year]");
    var year = String(new Date().getFullYear());
    Array.prototype.forEach.call(nodes, function (el) { el.textContent = year; });
  }

  /* --------------------------- Carruseles ------------------------------- */
  /* Un mismo componente para la portada y para cada categoría de productos.
     La portada lleva el atributo [data-autoplay] y cambia sola cada
     config.carouselDelay ms (3 s). El resto se maneja con flechas, indicadores
     y teclado. Respeta "prefers-reduced-motion" y reinicia el temporizador
     tras una interacción manual. */
  function setupCarousels() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-carousel]"), function (root) {
      /* Idempotente: si el panel vuelve a reiniciar la vista previa sin
         reemplazar el DOM, el carrusel no se inicializa dos veces (si no,
         se duplicaban los puntitos y los listeners). */
      if (root.__bqIniciado) { return; }
      root.__bqIniciado = true;
      initCarousel(root);
    });
  }

  /* Carruseles con autoplay registrados. Un único listener de
     visibilitychange los maneja a todos, y los que ya no están en el
     documento se descartan (cortando su timer). */
  var carruselesAutoplay = [];

  function registrarCarruselAutoplay(c) {
    carruselesAutoplay = carruselesAutoplay.filter(function (x) {
      if (x.root.isConnected) { return true; }
      x.stop();
      return false;
    });
    carruselesAutoplay.push(c);
  }

  oyenteGlobal("carousel-visibility", document, "visibilitychange", function () {
    carruselesAutoplay.forEach(function (c) {
      if (document.hidden) { c.stop(); } else { c.start(); }
    });
  });

  function initCarousel(root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll("[data-slide]"));
    var dotsWrap = root.querySelector("[data-carousel-dots]");
    var prevBtn = root.querySelector("[data-carousel-prev]");
    var nextBtn = root.querySelector("[data-carousel-next]");
    if (!slides.length) return;

    var autoplay = root.hasAttribute("data-autoplay");

    slides.forEach(function (slide) {
      var img = slide.tagName === "IMG" ? slide : slide.querySelector("img");
      if (img) {
        img.addEventListener("error", function () { slide.classList.add("is-error"); });
      }
    });

    if (slides.length < 2) {
      slides[0].classList.add("is-active");
      if (prevBtn) prevBtn.hidden = true;
      if (nextBtn) nextBtn.hidden = true;
      return;
    }

    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var delay = (typeof config.carouselDelay === "number" && config.carouselDelay > 0)
      ? config.carouselDelay : 3000;

    var index = 0;
    var timer = null;
    var dots = [];

    if (dotsWrap) {
      slides.forEach(function (slide, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel-dot";
        dot.setAttribute("aria-label", "Ir a la foto " + (i + 1) + " de " + slides.length);
        dot.addEventListener("click", function () { goTo(i, true); });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    function render() {
      slides.forEach(function (slide, i) {
        var active = i === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });
      dots.forEach(function (dot, i) {
        var active = i === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
    }

    function stop() {
      if (timer) { window.clearInterval(timer); timer = null; }
    }

    function start() {
      if (!autoplay || reduce) return;
      stop();
      timer = window.setInterval(function () { step(1); }, delay);
    }

    function goTo(i, user) {
      index = (i % slides.length + slides.length) % slides.length;
      render();
      if (user) start();
    }

    function step(delta) { goTo(index + delta, false); }

    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(index + 1, true); });
    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(index - 1, true); });

    root.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") { goTo(index - 1, true); }
      else if (event.key === "ArrowRight") { goTo(index + 1, true); }
    });

    /* Deslizar con el dedo (pantallas táctiles).
       Solo se activa con gestos claramente horizontales, para no
       interferir con el scroll vertical de la página. */
    var touchX = 0, touchY = 0, tracking = false;
    root.addEventListener("touchstart", function (event) {
      if (event.touches.length !== 1) return;
      touchX = event.touches[0].clientX;
      touchY = event.touches[0].clientY;
      tracking = true;
      stop();
    }, { passive: true });

    root.addEventListener("touchend", function (event) {
      if (!tracking) return;
      tracking = false;
      var touch = event.changedTouches[0];
      var dx = touch.clientX - touchX;
      var dy = touch.clientY - touchY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        goTo(dx < 0 ? index + 1 : index - 1, true);
      } else {
        start();
      }
    }, { passive: true });

    root.addEventListener("touchcancel", function () { tracking = false; start(); }, { passive: true });

    if (autoplay) {
      root.addEventListener("mouseenter", stop);
      root.addEventListener("mouseleave", start);
      root.addEventListener("focusin", stop);
      root.addEventListener("focusout", start);

      /* Registro con limpieza: el panel re-renderiza la vista previa y el
         carrusel viejo queda huérfano. Se corta su timer para que no siga
         corriendo solo. */
      registrarCarruselAutoplay({ root: root, start: start, stop: stop });
    }

    render();
    start();
  }

  /* --------------------------- Menú móvil ------------------------------- */
  function setupMobileMenu() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("main-nav");
    var overlay = document.getElementById("nav-overlay");
    if (!toggle || !nav) return;

    /* El panel lateral sólo existe en el corte móvil (≤860 px). Por encima de
       eso el mismo <nav> es la barra normal del escritorio: marcarlo inerte
       ahí dejaría el menú roto. */
    function esMovil() {
      return !!(window.matchMedia && window.matchMedia("(max-width: 860px)").matches);
    }

    /* Cerrado, el panel queda fuera de la pantalla Y fuera del flujo del
       teclado: `inert` saca sus enlaces del tab order y de los lectores de
       pantalla. Sin esto el foco podía entrar a un menú que no se ve. */
    function marcarInerte(si) {
      if (!esMovil()) { nav.removeAttribute("inert"); return; }
      if (si) { nav.setAttribute("inert", ""); }
      else { nav.removeAttribute("inert"); }
    }

    function close() {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menú de navegación");
      document.body.style.overflow = "";
      marcarInerte(true);
      if (overlay) {
        overlay.classList.remove("is-visible");
        window.setTimeout(function () { overlay.hidden = true; }, 300);
      }
    }

    function open() {
      nav.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Cerrar menú de navegación");
      document.body.style.overflow = "hidden";
      marcarInerte(false);
      if (overlay) {
        overlay.hidden = false;
        window.requestAnimationFrame(function () { overlay.classList.add("is-visible"); });
      }
    }

    toggle.addEventListener("click", function () {
      if (nav.classList.contains("is-open")) close();
      else open();
    });

    if (overlay) overlay.addEventListener("click", close);

    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (link) {
      link.addEventListener("click", close);
    });

    oyenteGlobal("menu-key", document, "keydown", function (event) {
      if (event.key === "Escape") close();
    });

    oyenteGlobal("menu-resize", window, "resize", function () {
      if (window.innerWidth > 860) close();
      else marcarInerte(!nav.classList.contains("is-open"));
    });

    /* Estado inicial: si la página arrancó en el corte móvil con el menú
       cerrado (lo normal), ya queda fuera del flujo del teclado. */
    marcarInerte(!nav.classList.contains("is-open"));
  }

  /* --------------------- Header con sombra al scrollear ---------------- */
  function setupHeaderScroll() {
    var header = document.getElementById("site-header");
    if (!header) return;
    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 10);
    }
    update();
    oyenteGlobal("header-scroll", window, "scroll", update, { passive: true });
  }

  /* ------------------- Enlace activo según la sección ------------------- */
  function setupScrollSpy() {
    var links = document.querySelectorAll(".nav-link");
    if (!links.length || !("IntersectionObserver" in window)) return;

    var map = {};
    Array.prototype.forEach.call(links, function (link) {
      var id = link.getAttribute("href");
      if (id && id.charAt(0) === "#") map[id.slice(1)] = link;
    });

    var sections = Object.keys(map)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        Array.prototype.forEach.call(links, function (l) { l.classList.remove("is-active"); });
        if (map[entry.target.id]) map[entry.target.id].classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ----------------------- Filtros de productos ------------------------- */
  /* Botonera de filtros (mascota + categoría de producto) y buscador del
     catálogo. Cada tarjeta lleva [data-pets] y [data-cats] con los ids
     que le corresponden, y el texto para buscar en [data-buscar-*].
     Los filtros se combinan con Y entre grupos (una mascota y una
     categoría) y con O dentro de cada grupo. El buscador busca por
     título, descripción, categoría, mascota, presentación y precio, con
     normalización (sin acentos) y palabras combinadas con Y. */

  /* Normalización para buscar: sin mayúsculas, sin acentos y con la «ñ»
     intacta (la «ñ» NO se convierte en «n»: si lo hiciera, "n" encontraría
     "ñ" y las búsquedas darían resultados equivocados). */
  function idProductoTemporario(titulo) {
    return String(titulo == null ? "" : titulo).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function normalizarBusqueda(v) {
    return String(v == null ? "" : v).toLowerCase()
      .replace(/ñ/g, "\u0001")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\u0001/g, "ñ")
      .replace(/[^a-z0-9ñ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  /* Botonera de filtros (mascota + categoría de producto) y buscador del
     catálogo. Cada tarjeta lleva [data-pets] y [data-cats] con los ids
     que le corresponden. Los filtros se combinan con Y entre grupos (una
     mascota y una categoría) y con O dentro de cada grupo. El buscador
     busca por título, descripción y nombre de categoría. */
  function setupProductFilters() {
    var zona = document.querySelector("[data-product-filters]");
    var buscador = document.querySelector("[data-catalog-search]");
    var contador = document.querySelector("[data-catalog-count]");
    var vacio = document.querySelector("[data-catalog-empty]");
    var cards = Array.prototype.slice.call(document.querySelectorAll(".product-card[data-pets]"));
    if (!cards.length) { return; }

    var grupos = zona ? Array.prototype.slice.call(zona.querySelectorAll("[data-filter-group]")) : [];
    var seleccion = {};
    grupos.forEach(function (grupo) {
      seleccion[grupo.getAttribute("data-filter-group")] = "all";
    });

    /* Índice de búsqueda de cada producto, calculado una sola vez:
       título (peso alto), categoría/mascota (medio) y el resto (bajo). */
    cards.forEach(function (card, i) {
      card.__bqOrden = i;
      card.__bqIndice = {
        titulo: normalizarBusqueda(card.getAttribute("data-buscar-titulo") || card.getAttribute("data-buscar") || ""),
        categoria: normalizarBusqueda(card.getAttribute("data-buscar-categoria") || ""),
        extra: normalizarBusqueda(card.getAttribute("data-buscar-extra") || "")
      };
    });

    /* Botón «Filtros»: pliega/despliega los grupos sin perder la
       selección. Por defecto van PLEGADOS (el usuario los despliega);
       la preferencia se guarda en la sesión del navegador. */
    var botonFiltros = document.querySelector("[data-filtros-toggle]");
    if (botonFiltros && zona) {
      var CLAVE_FILTROS = "BQ_FILTROS";
      var aplicarEstadoFiltros = function (abierto) {
        zona.classList.toggle("is-cerrado", !abierto);
        botonFiltros.setAttribute("aria-expanded", abierto ? "true" : "false");
        try { sessionStorage.setItem(CLAVE_FILTROS, abierto ? "1" : "0"); } catch (e) {}
      };
      var guardado = null;
      try { guardado = sessionStorage.getItem(CLAVE_FILTROS); } catch (e2) {}
      /* Sin preferencia guardada: plegados por defecto */
      aplicarEstadoFiltros(guardado === "1");
      botonFiltros.addEventListener("click", function () {
        aplicarEstadoFiltros(zona.classList.contains("is-cerrado"));
      });
    }

    var texto = "";
    var tokens = [];

    /* Puntaje de relevancia: primero el nombre del producto, después la
       categoría o la mascota y por último la descripción. */
    function puntuar(card) {
      if (!tokens.length) { return 0; }
      var indice = card.__bqIndice || {};
      var puntos = 0;
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i];
        if (!t) { continue; }
        if (indice.titulo.indexOf(t) !== -1) { puntos += 10; }
        else if (indice.categoria.indexOf(t) !== -1) { puntos += 5; }
        else if (indice.extra.indexOf(t) !== -1) { puntos += 2; }
        else { return -1; }  /* una palabra que no aparece: no coincide */
      }
      return puntos;
    }

    function coincide(card) {
      var pets = (card.getAttribute("data-pets") || "").split(/\s+/).filter(Boolean);
      var cats = (card.getAttribute("data-cats") || "").split(/\s+/).filter(Boolean);
      var m = seleccion.mascota;
      var c = seleccion.categoria;
      if (m && m !== "all" && pets.indexOf(m) === -1) { return false; }
      /* Búsqueda, mascota y categoría se combinan: lo que se busca tiene
         que estar Y además ser de la mascota/categoría elegidas. */
      if (c && c !== "all" && cats.indexOf(c) === -1) { return false; }
      if (tokens.length && puntuar(card) < 0) { return false; }
      return true;
    }

    function hayFiltro() {
      if (texto) { return true; }
      return grupos.some(function (grupo) {
        return seleccion[grupo.getAttribute("data-filter-group")] !== "all";
      });
    }

    function aplicar() {
      var visibles = 0;
      /* Con texto, las coincidencias más relevantes se muestran primero.
         Sin texto se restaura siempre el orden original del catálogo. */
      var orden = cards.slice();
      if (tokens.length) {
        orden.sort(function (a, b) {
          var pa = puntuar(a);
          var pb = puntuar(b);
          if (pa !== pb) { return pb - pa; }
          return a.__bqOrden - b.__bqOrden;
        });
      } else {
        orden.sort(function (a, b) { return a.__bqOrden - b.__bqOrden; });
      }
      var grid = orden[0].parentNode;
      if (grid) {
        orden.forEach(function (card) { grid.appendChild(card); });
      }

      cards.forEach(function (card) {
        var show = coincide(card);
        card.hidden = !show;
        if (show) {
          visibles++;
          /* Si la tarjeta vuelve a mostrarse, asegurar su animación de
             aparición (pudo quedar sin observar mientras estaba oculta). */
          card.classList.add("in-view");
        }
      });

      if (contador) {
        contador.textContent = hayFiltro()
          ? visibles + " de " + cards.length + (cards.length === 1 ? " producto" : " productos")
          : cards.length + (cards.length === 1 ? " producto" : " productos");
      }
      if (vacio) { vacio.hidden = visibles !== 0; }

      /* El filtro cambia el catálogo visible: rearmar la paginación
         desde la primera página. */
      repaginarTodo();
    }

    grupos.forEach(function (grupo) {
      var nombre = grupo.getAttribute("data-filter-group");
      var chips = Array.prototype.slice.call(grupo.querySelectorAll("[data-filter]"));
      chips.forEach(function (chip, i) {
        chip.addEventListener("click", function () {
          seleccion[nombre] = chip.getAttribute("data-filter");
          chips.forEach(function (otro) {
            var active = otro === chip;
            otro.classList.toggle("is-active", active);
            otro.setAttribute("aria-pressed", active ? "true" : "false");
          });
          aplicar();
        });
        chip.addEventListener("keydown", function (event) {
          var dir = event.key === "ArrowRight" ? 1 : (event.key === "ArrowLeft" ? -1 : 0);
          if (!dir) { return; }
          event.preventDefault();
          var next = chips[(i + dir + chips.length) % chips.length];
          next.focus();
          next.click();
        });
      });
    });

    /* Buscador del catálogo */
    if (buscador) {
      var input = buscador.querySelector("input");
      var limpiar = buscador.querySelector("[data-search-clear]");
      var timer = 0;
      if (input) {
        input.addEventListener("input", function () {
          window.clearTimeout(timer);
          /* Espera mínima: filtra casi en tiempo real al tipear */
          timer = window.setTimeout(function () {
            texto = input.value.trim().toLowerCase();
            /* Palabras separadas: todas tienen que aparecer (Y). */
            tokens = normalizarBusqueda(input.value).split(" ").filter(Boolean);
            if (limpiar) { limpiar.hidden = !input.value; }
            aplicar();
          }, 80);
        });
        /* Enter no envía el formulario: filtra y nada más. */
        buscador.addEventListener("submit", function (event) { event.preventDefault(); });
      }
      if (limpiar) {
        limpiar.addEventListener("click", function () {
          if (input) { input.value = ""; input.focus(); }
          texto = "";
          tokens = [];
          limpiar.hidden = true;
          aplicar();
        });
      }
    }

    aplicar();
  }

  /* ---------------- Paginación del catálogo ------------------------------- */
  /* Bloques de 6 productos por página con flechas y números que se generan
     solos a medida que crece el catálogo. Pagina sobre los productos que el
     filtro deja visibles. Sin JS (o con ≤6 productos) no cambia nada. */
  var POR_PAGINA = 6;
  /* Página en la que quedó el catálogo. Vive fuera de
     setupProductPagination() a propósito: cada vez que se repinta la vista
     previa (al editar algo, al quitar un producto…) el montaje se hace de
     nuevo y sin esta variable la paginación volvía a la página 1. */
  var paginaRecordada = 1;

  function repaginarTodo() {
    /* Al filtrar/buscar solo se repinta: sin tocar el scroll ni el
       foco (si se restaurara en cada tecla, la página saltaría
       mientras se escribe en el buscador). */
    Array.prototype.forEach.call(document.querySelectorAll("[data-product-pagination]"), function (z) {
      if (z.__bqIr) { z.__bqIr(1, true); }
    });
  }

  function setupProductPagination() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-product-pagination]"), function (zona) {
      var seccion = zona.closest ? (zona.closest("section") || document) : document;
      var grid = seccion.querySelector(".product-grid");
      if (!grid) return;

      /* Arranca donde había quedado, no en la 1. */
      var pagina = paginaRecordada;

      function visibles() {
        return Array.prototype.filter.call(grid.querySelectorAll(".product-card"), function (c) {
          return !c.hidden;
        });
      }
      function totalPaginas() {
        return Math.max(1, Math.ceil(visibles().length / POR_PAGINA));
      }

      function boton(cls, texto, etiqueta, alClic, deshabilitado) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = cls;
        b.textContent = texto;
        if (etiqueta) { b.setAttribute("aria-label", etiqueta); }
        if (deshabilitado) { b.disabled = true; }
        b.addEventListener("click", alClic);
        return b;
      }

      function pintar() {
        var lista = visibles();
        var total = totalPaginas();

        /* Si quedaron menos productos, la página guardada puede pasarse del
           total: se ajusta y se guarda el valor corregido. */
        if (pagina > total) {
          pagina = total;
          paginaRecordada = pagina;
        }

        Array.prototype.forEach.call(lista, function (card, i) {
          var paginaDeCard = Math.floor(i / POR_PAGINA) + 1;
          var mostrar = paginaDeCard === pagina;
          card.classList.toggle("fuera-de-pagina", !mostrar);
          if (mostrar) { card.classList.add("in-view"); }
        });

        if (total <= 1) {
          zona.hidden = true;
          zona.innerHTML = "";
          return;
        }

        zona.hidden = false;
        zona.innerHTML = "";

        zona.appendChild(boton("pp-btn", "‹", "Página anterior", function () { ir(pagina - 1); }, pagina === 1));

        /* Ventana de números: como máximo 7 botones, con «…» si hace falta */
        var desde = Math.max(1, pagina - 3);
        var hasta = Math.min(total, desde + 6);
        desde = Math.max(1, hasta - 6);

        if (desde > 1) {
          zona.appendChild(boton("pp-num", "1", "Página 1", function () { ir(1); }));
          var sep1 = document.createElement("span");
          sep1.className = "pp-sep";
          sep1.textContent = "…";
          zona.appendChild(sep1);
        }
        for (var n = desde; n <= hasta; n++) {
          (function (n) {
            zona.appendChild(boton(
              "pp-num" + (n === pagina ? " is-activa" : ""),
              String(n),
              "Página " + n,
              function () { ir(n); }
            ));
          })(n);
        }
        if (hasta < total) {
          var sep2 = document.createElement("span");
          sep2.className = "pp-sep";
          sep2.textContent = "…";
          zona.appendChild(sep2);
          zona.appendChild(boton("pp-num", String(total), "Página " + total, function () { ir(total); }));
        }

        zona.appendChild(boton("pp-btn", "›", "Página siguiente", function () { ir(pagina + 1); }, pagina === total));

        var info = document.createElement("span");
        info.className = "pp-info";
        info.setAttribute("aria-live", "polite");
        info.textContent = "Página " + pagina + " de " + total;
        zona.appendChild(info);
      }

      function ir(n, silencioso) {
        var total = totalPaginas();
        pagina = Math.min(Math.max(1, n), total);
        /* Se anota para el próximo repintado. */
        paginaRecordada = pagina;
        if (silencioso) {
          /* Sin tocar scroll ni foco, pero sin "ancla de scroll":
             si no, el navegador desplaza la página al filtrar. */
          var raiz0 = document.documentElement;
          var anchor0 = raiz0.style.overflowAnchor;
          raiz0.style.overflowAnchor = "none";
          pintar();
          raiz0.style.overflowAnchor = anchor0;
          return;
        }
        /* pintar() destruye los botones (innerHTML) y con ellos el
           foco; además, si la página nueva tiene menos filas, el
           catálogo se achica y todo lo de abajo (esta paginación)
           sube. Mantener el scrollY no alcanza: hay que ANCLAR la
           paginación en su lugar de pantalla, compensando el
           corrimiento del catálogo, de forma INSTANTÁNEA (sin animar),
           sin robar el foco si veníamos del buscador o de los filtros
           (repaginarTodo al filtrar). */
        var y = window.scrollY || 0;
        var topAntes = zona.getBoundingClientRect().top;
        var teniaFoco = document.activeElement && zona.contains(document.activeElement);
        /* Sin "ancla de scroll" durante el repintado: si no, el
           navegador ajusta la posición en los frames siguientes y el
           salto vuelve (con animación suave, se siente peor). */
        var raiz = document.documentElement;
        var anchorPrevio = raiz.style.overflowAnchor;
        raiz.style.overflowAnchor = "none";
        pintar();
        raiz.style.overflowAnchor = anchorPrevio;
        var restaurarScroll = function () {
          var corrimiento = zona.getBoundingClientRect().top - topAntes;
          var destino = (window.scrollY || 0) + corrimiento;
          if (destino < 0) { destino = 0; }
          if (Math.abs(destino - (window.scrollY || 0)) > 1) {
            try { window.scrollTo({ top: destino, behavior: "instant" }); }
            catch (e) { window.scrollTo(0, destino); }
          }
        };
        restaurarScroll();
        /* El layout (reveal, alturas) se asienta en el frame siguiente:
           se ajusta de nuevo por si el navegador movió después. */
        if (window.requestAnimationFrame) {
          window.requestAnimationFrame(restaurarScroll);
        }
        if (teniaFoco) {
          zona.tabIndex = -1;
          try { zona.focus({ preventScroll: true }); } catch (e2) { zona.focus(); }
        }
      }

      zona.__bqIr = ir;
      pintar();
    });
  }

  /* --------------------- Animaciones de aparición ----------------------- */
  function setupReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;

    function revealAll() {
      Array.prototype.forEach.call(items, function (el) { el.classList.add("in-view"); });
    }

    if (!("IntersectionObserver" in window)) { revealAll(); return; }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    Array.prototype.forEach.call(items, function (el) { observer.observe(el); });

    /* Red de seguridad: si algo falla, mostrar todo a los 1.6 s */
    window.setTimeout(revealAll, 1600);
  }

  /* --------------------- Secuencia de entrada (hero) -------------------- */
  /* El hero entra en cascada (CSS con .is-entered y --i) y el título se ve
     COMPLETO desde el primer momento.

     Antes había un efecto de máquina de escribir: se quitó (2026-12-10) porque
     retrasaba la lectura del mensaje principal y, al reescribir el H1, hacía
     crecer su alto línea a línea — subtítulo, botones y carrusel se movían
     mientras se escribía. Ahora el texto no cambia: no hay salto de layout.
     Se respeta prefers-reduced-motion y, sin JS, todo se ve directamente. */
  function setupIntro() {
    var hero = document.querySelector(".hero.intro");
    if (!hero) return;

    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

    function enter() { hero.classList.add("is-entered"); }

    /* Con movimiento reducido no hay nada que esperar: se muestra ya. */
    if (reduce) { enter(); return; }
    window.setTimeout(enter, 60);
  }

  /* ------------------- Acceso al panel (ícono de usuario) ---------------- */
  /* El acceso es el ícono de usuario de la esquina superior derecha
     (un enlace simple a /admin/editor.html; el login con usuario y
     contraseña sigue siendo obligatorio). Dentro de la vista previa
     del editor (iframe) el ícono se oculta: ahí no tiene que navegar. */
  function setupAccesoPanel() {
    var link = document.querySelector(".admin-link");
    if (!link) { return; }
    if (window.top !== window.self) { link.hidden = true; }
  }

  /* ------------------------ Progreso de scroll -------------------------- */
  /* Barra fina de marca en el borde superior. Detalle funcional, sin costo. */
  function setupScrollProgress() {
    if (document.querySelector(".scroll-progress")) return;
    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var ticking = false;
    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var ratio = max > 0 ? (doc.scrollTop || window.pageYOffset) / max : 0;
      if (ratio < 0) ratio = 0; else if (ratio > 1) ratio = 1;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      ticking = false;
    }
    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    update();
    oyenteGlobal("progress-scroll", window, "scroll", onScroll, { passive: true });
    oyenteGlobal("progress-resize", window, "resize", onScroll, { passive: true });
  }

  /* ------------------------------- Datos -------------------------------- */
  /* Traduce data/sitio.json al formato que ya consumen las funciones de
     arriba, para no duplicar la lógica de WhatsApp / Maps / visibilidad. */
  function setConfig(sitio) {
    var neg = (sitio && sitio.negocio) || {};
    var redes = (sitio && sitio.redes) || {};
    function url(key) { return redes[key] && redes[key].url; }

    config = {
      whatsapp: neg.whatsapp,
      whatsappDisplay: neg.whatsappDisplay,
      whatsappDefaultMessage: neg.whatsappMensaje,
      pedidoIntro: (sitio.pedidos && sitio.pedidos.mensajeIntro) || "",
      pedidoCierre: (sitio.pedidos && sitio.pedidos.mensajeCierre) || "",
      phone: neg.phone,
      email: neg.email,
      address: neg.address,
      hours: neg.hours,
      mapsQuery: neg.mapsQuery,
      carouselDelay: neg.carouselDelay,
      instagram: url("instagram"),
      tiktok: url("tiktok"),
      facebook: url("facebook")
    };
    window.SITE_CONFIG = config;
  }

  /* ---------------------- Metadatos y SEO dinÃ¡micos --------------------- */
  /* Mantiene <title>, description y Open Graph sincronizados con
     data/sitio.json (evita que queden desactualizados). El <head> conserva
     valores estÃ¡ticos de respaldo para buscadores que no ejecutan JS. */
  function setMeta(selector, attr, value) {
    if (!isConfigured(value)) return;
    var el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  }

  function updateSEO(sitio) {
    var m = (sitio && sitio.marca) || {};
    var neg = (sitio && sitio.negocio) || {};
    var seo = (sitio && sitio.seo) || {};
    var nombre = ((m.nombre || "") + " " + (m.nombreSecundario || "")).trim();
    if (!nombre) nombre = "La Boutique Cat & Dog";

    /* Título y descripción: editables desde el panel (sitio.seo), con
       valores locales por defecto. Se recomienda título ≤ 60 caracteres
       y descripción ≤ 155 para que Google no los corte. */
    var title = isConfigured(seo.titulo)
      ? String(seo.titulo)
      : nombre + " | Tienda de mascotas en Salta";
    var descripcion = isConfigured(seo.descripcion)
      ? String(seo.descripcion)
      : "Alimento, accesorios y productos de cuidado para perros y gatos en Salta. " +
        "Consultanos por WhatsApp las marcas y la disponibilidad en el local.";

    document.title = title;
    setMeta('meta[name="description"]', "content", descripcion);
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", descripcion);
    setMeta('meta[property="og:site_name"]', "content", nombre);
    setMeta('meta[name="twitter:title"]', "content", title);
    setMeta('meta[name="twitter:description"]', "content", descripcion);
    setMeta('meta[name="author"]', "content", nombre);

    /* Las URLs absolutas se calculan con el dominio donde el sitio está
       publicado. Así, si el negocio compra un dominio propio, las etiquetas
       de SEO y de redes sociales apuntan al dominio nuevo sin tocar código.
       En index.html quedan los valores del dominio propio como respaldo para
       los rastreadores que no ejecutan JavaScript. */
    var origenSitio = location.origin === "null" ? "https://laboutiquecatydog.com.ar" : location.origin;
    var urlInicio = origenSitio + "/";
    var urlImagen = origenSitio + "/assets/img/og-image.jpg";
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", urlInicio);
    setMeta('meta[property="og:url"]', "content", urlInicio);
    setMeta('meta[name="twitter:url"]', "content", urlInicio);
    setMeta('meta[property="og:image"]', "content", urlImagen);
    setMeta('meta[name="twitter:image"]', "content", urlImagen);

    /* Datos estructurados (SEO local): se regeneran con los datos reales.
       Las URLs van absolutas (los rastreadores las prefieren) y los
       horarios se leen de negocio.hours, no hardcodeados. */
    var ld = document.querySelector('script[type="application/ld+json"]');
    if (ld && isConfigured(neg.whatsapp)) {
      try {
        var origen = location.origin;
        var redes = (sitio && sitio.redes) || {};
        var sameAs = ["instagram", "tiktok", "facebook"]
          .map(function (k) { return redes[k] && redes[k].url; })
          .filter(isConfigured);

        /* Horarios: "Lun a Sáb de 10:00 a 13:00" → días + apertura/cierre.
           Tolerante a variaciones; si no puede leerlos, usa el clásico
           Lun-Sáb 10:00-13:00 del local. */
        var dias = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        var abre = "10:00";
        var cierra = "13:00";
        var horasTexto = String(neg.hours || "");
        var mAbre = horasTexto.match(/(\d{1,2}:\d{2})\s*(?:a|-|a las|hasta)\s*(\d{1,2}:\d{2})/i);
        if (mAbre) {
          abre = mAbre[1].length === 4 ? "0" + mAbre[1] : mAbre[1];
          cierra = mAbre[2].length === 4 ? "0" + mAbre[2] : mAbre[2];
        }

        var data = {
          "@context": "https://schema.org",
          "@type": "PetStore",
          "@id": origen + "/#negocio",
          name: nombre,
          description: descripcion,
          url: origen + "/",
          logo: origen + "/" + String(m.logo || "assets/img/logo-b00865.png?v=2"),
          image: origen + "/assets/img/og-image.jpg",
          priceRange: "$",
          telephone: "+" + String(neg.whatsapp).replace(/[^0-9]/g, ""),
          email: neg.email,
          address: {
            "@type": "PostalAddress",
            streetAddress: neg.address,
            addressLocality: "Salta",
            addressRegion: "Salta",
            addressCountry: "AR"
          },
          openingHoursSpecification: [{
            "@type": "OpeningHoursSpecification",
            dayOfWeek: dias,
            opens: abre,
            closes: cierra
          }],
          sameAs: sameAs
        };
        if (isConfigured(neg.mapsQuery)) {
          var parts = String(neg.mapsQuery).split(",");
          var lat = parseFloat(parts[0]), lng = parseFloat(parts[1]);
          if (!isNaN(lat) && !isNaN(lng)) {
            data.geo = { "@type": "GeoCoordinates", latitude: lat, longitude: lng };
            data.hasMap = "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(neg.mapsQuery);
          }
        }
        ld.textContent = JSON.stringify(data);
      } catch (e) { /* SEO nunca debe romper el sitio */ }
    }
  }

  function loadJSON(path) {
    function intento(n) {
      return fetch(path, { cache: "no-store" }).then(function (res) {
        if (!res.ok) {
          var error = new Error("HTTP " + res.status + " al cargar " + path);
          error.status = res.status;
          throw error;
        }
        return res.json();
      }).catch(function (error) {
        /* Un corte momentáneo de red o un 5xx no debería dejar la portada
           vacía: se reintenta una vez antes de mostrar el aviso. */
        var transitorio = (!error.status && !(error instanceof SyntaxError)) ||
          error.status === 429 || error.status >= 500;
        if (n < 2 && transitorio) {
          return new Promise(function (listo) { window.setTimeout(listo, 600); })
            .then(function () { return intento(n + 1); });
        }
        throw error;
      });
    }
    return intento(1);
  }

  /* ------------------------------- Carrito ------------------------------- */
  /* js/carrito.js guarda el pedido y arma el mensaje; acá se pinta la
     interfaz: botón del header, panel lateral, cantidades, avisos y envío.
     Los eventos se delegan en el documento para que el botón del header
     siga funcionando aunque el sitio se vuelva a dibujar. */
  var carritoAbierto = false;
  var elementoPrevio = null;
  var timerCerrar = null;

  function crearEl(tag, clase, texto) {
    var el = document.createElement(tag);
    if (clase) { el.className = clase; }
    if (texto != null) { el.textContent = texto; }
    return el;
  }

  /* Catálogo actual (id, título, presentación, foto y precio) para poder
     reconciliar lo que está en el carrito con lo que existe hoy. */
  function catalogoDesdePagina(pagina) {
    var salida = [];
    var secciones = (pagina && pagina.secciones) || [];
    secciones.forEach(function (s) {
      if (!s || s.tipo !== "productos" || !Array.isArray(s.productos)) { return; }
      s.productos.forEach(function (p) {
        if (!p) { return; }
        var id = String(p.id || "").trim() || idProductoTemporario(p.titulo);
        if (!id) { return; }
        salida.push({
          id: id,
          titulo: p.titulo,
          presentacion: p.presentacion,
          foto: (p.fotos && p.fotos[0]) ? p.fotos[0].foto : "",
          precio: p.precio
        });
      });
    });
    return salida;
  }

  function formatoPrecio(valor) {
    if (window.BQPrecio) { return window.BQPrecio.formatear(valor); }
    return String(valor == null ? "" : valor);
  }

  function textoAviso() {
    return window.BQPrecio ? window.BQPrecio.ETIQUETA_CONSULTAR : "Precio a consultar";
  }

  function mostrarToast(mensaje, accion) {
    var toast = document.querySelector("[data-carrito-toast]");
    if (!toast) { return; }
    toast.innerHTML = "";
    toast.appendChild(crearEl("span", "carrito-toast-texto", mensaje));
    if (accion) {
      var b = crearEl("button", "carrito-toast-accion", accion.texto);
      b.type = "button";
      b.addEventListener("click", function () { accion.alClic(); });
      toast.appendChild(b);
    }
    toast.hidden = false;
    toast.classList.add("is-visible");
    if (toast.__bqTimer) { window.clearTimeout(toast.__bqTimer); }
    toast.__bqTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
      toast.hidden = true;
    }, 4200);
  }

  function filaCarrito(it) {
    var fila = crearEl("li", "carrito-item");
    if (!it.disponible) { fila.classList.add("no-disponible"); }

    var foto = crearEl("img", "carrito-item-foto");
    /* La foto acompaña al título del producto, que ya está al lado: con un
       alt vacío se evita que el lector de pantalla lo repita dos veces. */
    foto.alt = "";
    foto.loading = "lazy";
    foto.setAttribute("aria-hidden", "true");
    if (it.foto) { foto.src = it.foto; } else { fila.classList.add("sin-foto"); }
    fila.appendChild(foto);

    var info = crearEl("div", "carrito-item-info");
    info.appendChild(crearEl("p", "carrito-item-titulo", it.titulo));
    if (it.presentacion) {
      info.appendChild(crearEl("p", "carrito-item-presentacion", it.presentacion));
    }

    var precio = crearEl("p", "carrito-item-precio");
    if (it.precioActual !== null && it.precioActual !== undefined) {
      precio.textContent = it.precioActualTexto + " c/u";
    } else {
      precio.textContent = it.precioActualTexto || textoAviso();
      precio.classList.add("sin-precio");
    }
    info.appendChild(precio);

    if (!it.disponible) {
      var aviso = crearEl("p", "carrito-item-nota", "No disponible: ya no está en el catálogo. No se incluye en el pedido.");
      info.appendChild(aviso);
    }

    if (it.precioCambiado) {
      var cambio = crearEl("div", "carrito-item-cambio");
      cambio.appendChild(crearEl("p", "carrito-item-nota",
        "El precio cambió: " + (it.precioVistoTexto || textoAviso()) + " → " + (it.precioActualTexto || textoAviso()) + "."));
      var btnConf = crearEl("button", "carrito-mini-boton", "Confirmar el precio nuevo");
      btnConf.type = "button";
      btnConf.setAttribute("data-carrito-accion", "confirmar");
      btnConf.setAttribute("data-carrito-item-id", it.id);
      btnConf.addEventListener("click", function () {
        window.BQCarrito.confirmarPrecios();
      });
      cambio.appendChild(btnConf);
      info.appendChild(cambio);
    }

    var controles = crearEl("div", "carrito-item-controles");
    if (it.disponible) {
      var menos = crearEl("button", "carrito-cantidad-boton", "−");
      menos.type = "button";
      menos.setAttribute("data-carrito-accion", "menos");
      menos.setAttribute("data-carrito-item-id", it.id);
      menos.setAttribute("aria-label", "Quitar una unidad de " + it.titulo);
      menos.addEventListener("click", function () {
        window.BQCarrito.cambiarCantidad(it.id, it.cantidad - 1);
      });

      var input = document.createElement("input");
      input.type = "number";
      input.className = "carrito-cantidad-input";
      input.setAttribute("data-carrito-accion", "input");
      input.setAttribute("data-carrito-item-id", it.id);
      input.min = "1";
      input.max = "99";
      input.value = String(it.cantidad);
      input.setAttribute("aria-label", "Cantidad de " + it.titulo);
      input.addEventListener("change", function () {
        window.BQCarrito.cambiarCantidad(it.id, input.value);
        /* El cambio puede repintar la fila y reemplazar el input. Se
           devuelve el foco al control equivalente para no interrumpir la
           navegación por teclado. */
        var candidatos = document.querySelectorAll("[data-carrito-accion='input'][data-carrito-item-id]");
        for (var i = 0; i < candidatos.length; i++) {
          if (candidatos[i].getAttribute("data-carrito-item-id") === it.id) {
            try { candidatos[i].focus(); } catch (e1) {}
            break;
          }
        }
      });

      var mas = crearEl("button", "carrito-cantidad-boton", "+");
      mas.type = "button";
      mas.setAttribute("data-carrito-accion", "mas");
      mas.setAttribute("data-carrito-item-id", it.id);
      mas.setAttribute("aria-label", "Agregar una unidad de " + it.titulo);
      mas.addEventListener("click", function () {
        window.BQCarrito.cambiarCantidad(it.id, it.cantidad + 1);
      });

      controles.appendChild(menos);
      controles.appendChild(input);
      controles.appendChild(mas);
    }

    var quitar = crearEl("button", "carrito-item-quitar", "Quitar");
    quitar.type = "button";
    quitar.setAttribute("data-carrito-accion", "quitar");
    quitar.setAttribute("data-carrito-item-id", it.id);
    quitar.setAttribute("aria-label", "Quitar " + it.titulo + " del pedido");
    quitar.addEventListener("click", function () {
      window.BQCarrito.quitar(it.id);
    });
    controles.appendChild(quitar);
    info.appendChild(controles);

    fila.appendChild(info);

    var subtotal = crearEl("p", "carrito-item-subtotal");
    if (it.precioActual !== null && it.precioActual !== undefined) {
      var sub = it.precioActual * it.cantidad;
      subtotal.textContent = "$" + (window.BQPrecio ? window.BQPrecio.numeroATexto(sub) : String(sub));
    } else {
      subtotal.textContent = "—";
    }
    fila.appendChild(subtotal);

    return fila;
  }

  function pintarCarrito() {
    if (!window.BQCarrito) { return; }
    var items = window.BQCarrito.vista();
    var lista = document.querySelector("[data-carrito-lista]");
    var contador = document.querySelector("[data-carrito-contador]");
    var resumen = document.querySelector("[data-carrito-resumen]");
    var totalEl = document.querySelector("[data-carrito-total]");
    var aviso = document.querySelector("[data-carrito-aviso]");
    var enviar = document.querySelector("[data-carrito-enviar]");
    var copiar = document.querySelector("[data-carrito-copiar]");
    var vaciar = document.querySelector("[data-carrito-vaciar]");

    var validos = items.filter(function (it) { return it.disponible; });
    var unidades = window.BQCarrito.unidades();
    var conPrecio = validos.filter(function (it) { return it.precioActual !== null && it.precioActual !== undefined; });
    var sinPrecio = validos.length - conPrecio.length;
    var total = 0;
    conPrecio.forEach(function (it) { total += it.precioActual * it.cantidad; });
    var hayCambios = window.BQCarrito.hayCambiosDePrecio();

    if (contador) {
      contador.textContent = String(unidades);
      contador.hidden = unidades === 0;
    }

    if (resumen) {
      if (!items.length) {
        resumen.textContent = "Todavía no agregaste productos";
      } else {
        resumen.textContent = items.length + (items.length === 1 ? " producto" : " productos") +
          " · " + unidades + (unidades === 1 ? " unidad" : " unidades");
      }
    }

    if (totalEl) {
      totalEl.classList.remove("es-parcial");
      if (!validos.length) {
        totalEl.textContent = "$0";
      } else if (!conPrecio.length) {
        /* Si ningún producto tiene un importe interpretable, no se muestra
           un total de $0: el pedido es de importe a confirmar. */
        totalEl.textContent = "A confirmar";
        totalEl.classList.add("es-parcial");
      } else {
        /* El total suma los productos que SÍ tienen precio. Los que no lo
           tienen no se inventan: se aclaran aparte (el aviso de arriba y
           el mensaje de WhatsApp), pero no tapan la suma. */
        totalEl.textContent = "$" + (window.BQPrecio ? window.BQPrecio.numeroATexto(total) : String(total));
        if (sinPrecio > 0) { totalEl.classList.add("es-parcial"); }
      }
    }

    /* Nota debajo del total: qué falta confirmar (el aviso principal
       «X producto está sin precio…» se mantiene). */
    var notaTotal = document.querySelector("[data-carrito-total-nota]");
    if (notaTotal) {
      if (sinPrecio > 0) {
        notaTotal.textContent = sinPrecio === 1
          ? "+ 1 producto sin precio: se confirma por WhatsApp"
          : "+ " + sinPrecio + " productos sin precio: se confirman por WhatsApp";
        notaTotal.hidden = false;
      } else {
        notaTotal.textContent = "";
        notaTotal.hidden = true;
      }
    }

    var focoCarrito = null;
    if (lista && document.activeElement && lista.contains(document.activeElement)) {
      focoCarrito = {
        accion: document.activeElement.getAttribute("data-carrito-accion") || "",
        id: document.activeElement.getAttribute("data-carrito-item-id") || ""
      };
    }

    if (lista) {
      lista.innerHTML = "";
      if (!items.length) {
        var vacio = crearEl("div", "carrito-vacio");
        vacio.appendChild(crearEl("p", "carrito-vacio-titulo", "Tu pedido está vacío"));
        vacio.appendChild(crearEl("p", "carrito-vacio-texto", "Agregá productos del catálogo y armá tu pedido aquí."));
        var ver = crearEl("a", "btn btn-outline btn-sm", "Ver productos");
        ver.href = "#productos";
        ver.addEventListener("click", function () { cerrarCarrito(); });
        vacio.appendChild(ver);
        lista.appendChild(vacio);
      } else {
        var ul = crearEl("ul", "carrito-items");
        items.forEach(function (it) { ul.appendChild(filaCarrito(it)); });
        lista.appendChild(ul);
      }
      /* El repintado reemplaza los nodos: se restaura el foco en el control
         equivalente para no obligar a la persona a volver a recorrer la
         lista con Tab después de cambiar una cantidad. */
      if (focoCarrito && focoCarrito.accion && focoCarrito.id) {
        var candidatos = lista.querySelectorAll("[data-carrito-accion][data-carrito-item-id]");
        for (var i = 0; i < candidatos.length; i++) {
          if (candidatos[i].getAttribute("data-carrito-accion") === focoCarrito.accion &&
              candidatos[i].getAttribute("data-carrito-item-id") === focoCarrito.id) {
            try { candidatos[i].focus(); } catch (e1) {}
            break;
          }
        }
      }
    }

    if (aviso) {
      var textos = [];
      if (hayCambios) {
        textos.push("Hay cambios de precio sin confirmar: revisá el pedido antes de enviarlo.");
      }
      if (sinPrecio > 0) {
        textos.push(sinPrecio === 1
          ? "1 producto está sin precio: el total se confirma por WhatsApp."
          : sinPrecio + " productos están sin precio: el total se confirma por WhatsApp.");
      }
      var mensaje = window.BQCarrito.mensajeActual();
      if (mensaje.length > 1800) {
        textos.push("Tu pedido es largo: si WhatsApp lo recorta, usá «Copiar el pedido» y pegalo en el chat.");
      }
      if (textos.length) {
        aviso.textContent = textos.join(" ");
        aviso.hidden = false;
      } else {
        aviso.textContent = "";
        aviso.hidden = true;
      }
    }

    if (enviar) {
      enviar.disabled = !validos.length || hayCambios;
      enviar.title = hayCambios
        ? "Primero confirmá los cambios de precio."
        : (!validos.length ? "Agregá al menos un producto disponible." : "Enviar el pedido por WhatsApp");
    }
    if (copiar) { copiar.disabled = !validos.length; }
    if (vaciar) { vaciar.disabled = !items.length; }
  }

  function abrirCarrito() {
    var panel = document.getElementById("carrito-panel");
    if (!panel) { return; }
    if (!carritoAbierto) {
      if (timerCerrar) { window.clearTimeout(timerCerrar); timerCerrar = null; }
      elementoPrevio = document.activeElement;
      var fondo = document.querySelector(".carrito-fondo");
      if (fondo) { fondo.hidden = false; }
      panel.hidden = false;
      document.body.classList.add("carrito-abierto");
      carritoAbierto = true;
      /* La animación de entrada necesita un reflow: primero se muestra y
         al siguiente frame se marca como abierta. Si el navegador pausa la
         animación (pestaña en segundo plano, ahorro de energía), el
         temporizador la abre igual: el pedido tiene que poder verse siempre. */
      var marcarAbierto = function () {
        panel.classList.add("is-abierto");
        if (fondo) { fondo.classList.add("is-visible"); }
      };
      window.requestAnimationFrame(marcarAbierto);
      window.setTimeout(marcarAbierto, 120);
      var cerrar = panel.querySelector("[data-carrito-cerrar]");
      if (cerrar) { cerrar.focus(); }
    }
    pintarCarrito();
  }

  function cerrarCarrito() {
    var panel = document.getElementById("carrito-panel");
    if (!panel || !carritoAbierto) { return; }
    carritoAbierto = false;
    panel.classList.remove("is-abierto");
    var fondo = document.querySelector(".carrito-fondo");
    if (fondo) { fondo.classList.remove("is-visible"); }
    document.body.classList.remove("carrito-abierto");
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var cerrarYa = function () {
      panel.hidden = true;
      if (fondo) { fondo.hidden = true; }
    };
    if (timerCerrar) { window.clearTimeout(timerCerrar); timerCerrar = null; }
    if (reduce) { cerrarYa(); } else { timerCerrar = window.setTimeout(cerrarYa, 260); }
    /* El foco vuelve al botón que abrió el panel. */
    if (elementoPrevio && typeof elementoPrevio.focus === "function") {
      try { elementoPrevio.focus(); } catch (e2) {}
    }
    elementoPrevio = null;
  }

  /* Mantiene el foco dentro del panel mientras está abierto. */
  function atraparFoco(evento) {
    if (!carritoAbierto || evento.key !== "Tab") { return; }
    var panel = document.getElementById("carrito-panel");
    if (!panel) { return; }
    var focuses = Array.prototype.slice.call(
      panel.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), textarea, select")
    ).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
    if (!focuses.length) { return; }
    var primero = focuses[0];
    var ultimo = focuses[focuses.length - 1];
    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }

  function enviarPedido() {
    if (!window.BQCarrito) { return; }
    var validos = window.BQCarrito.vista().filter(function (it) { return it.disponible; });
    if (!validos.length) { return; }
    if (!isConfigured(config.whatsapp)) {
      mostrarToast("No hay un número de WhatsApp configurado.");
      return;
    }
    if (window.BQCarrito.hayCambiosDePrecio()) {
      pintarCarrito();
      mostrarToast("Primero confirmá los cambios de precio del pedido.");
      return;
    }
    var mensaje = window.BQCarrito.mensajeActual();
    if (!mensaje) { return; }
    /* Abrir WhatsApp NO vacía el carrito: el visitante decide cuándo. */
    window.open(buildWhatsAppUrl(mensaje), "_blank", "noopener");
    mostrarToast("Abrimos WhatsApp con tu pedido. Si se corta, copiá el pedido.");
  }

  function copiarPedido() {
    if (!window.BQCarrito) { return; }
    var mensaje = window.BQCarrito.mensajeActual();
    if (!mensaje) { return; }
    var listo = function () { mostrarToast("Pedido copiado. Pegalo en el chat de WhatsApp."); };
    var fallo = function () { mostrarToast("No se pudo copiar: seleccioná el texto del pedido y copialo."); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(mensaje).then(listo).catch(fallo);
      return;
    }
    /* Respaldo para navegadores sin API de portapapeles. */
    try {
      var area = document.createElement("textarea");
      area.value = mensaje;
      area.setAttribute("readonly", "readonly");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      if (ok) { listo(); } else { fallo(); }
    } catch (e) { fallo(); }
  }

  function setupCarrito() {
    if (!window.BQCarrito) { return; }
    if (!document.__bqCarritoListo) {
      document.__bqCarritoListo = true;

      document.addEventListener("click", function (evento) {
        var boton = evento.target.closest ? evento.target.closest("[data-agregar-carrito]") : null;
        if (boton) {
          /* La vista previa del panel es un iframe del mismo origen: no
             debe modificar el carrito real del sitio publicado. */
          try { if (window.top !== window.self) { return; } } catch (e0) { return; }
          var id = boton.getAttribute("data-producto-id") || "";
          var huella = boton.getAttribute("data-producto-huella") || "";
          if (!id && !huella) { return; }
          window.BQCarrito.agregar({
            id: id || huella,
            titulo: boton.getAttribute("data-producto-titulo") || "",
            presentacion: boton.getAttribute("data-producto-presentacion") || "",
            precio: boton.getAttribute("data-producto-precio") || "",
            foto: boton.getAttribute("data-producto-foto") || ""
          });
          var persistio = window.BQCarrito.persistenciaDisponible();
          boton.classList.add("is-agregado");
          var textoBoton = boton.querySelector("span");
          var original = textoBoton ? textoBoton.textContent : "";
          if (textoBoton) { textoBoton.textContent = "Agregado ✓"; }
          window.setTimeout(function () {
            boton.classList.remove("is-agregado");
            if (textoBoton) { textoBoton.textContent = original; }
          }, 1400);
          mostrarToast(persistio
            ? (boton.getAttribute("data-producto-titulo") || "Producto") + " se agregó a tu pedido."
            : "El producto se agregó, pero el navegador no permite guardar el pedido. No cierres esta pestaña.", {
            texto: "Ver pedido",
            alClic: function () { abrirCarrito(); }
          });
          return;
        }

        if (evento.target.closest && evento.target.closest("[data-carrito-abrir]")) {
          abrirCarrito();
          return;
        }
        if (evento.target.closest && evento.target.closest("[data-carrito-cerrar]")) {
          cerrarCarrito();
          return;
        }
        if (evento.target.closest && evento.target.closest("[data-carrito-enviar]")) {
          enviarPedido();
          return;
        }
        if (evento.target.closest && evento.target.closest("[data-carrito-copiar]")) {
          copiarPedido();
          return;
        }
        if (evento.target.closest && evento.target.closest("[data-carrito-vaciar]")) {
          window.BQCarrito.vaciar();
          mostrarToast("Vaciamos tu pedido.");
          return;
        }
        if (evento.target.closest && evento.target.closest("[data-carrito-confirmar-precios]")) {
          window.BQCarrito.confirmarPrecios();
          return;
        }
      });

      document.addEventListener("keydown", function (evento) {
        if (evento.key === "Escape" && carritoAbierto) {
          cerrarCarrito();
          return;
        }
        atraparFoco(evento);
      });
    }

    window.BQCarrito.suscribir(function () { pintarCarrito(); });
    pintarCarrito();
  }

  /* ------------------------------- Init --------------------------------- */
  function startup() {
    try {
      setupVisibility();
      setupWhatsAppLinks();
      setupMapsLinks();
      setupConfigFields();
      setupYear();
    setupCarousels();
    setupProductFilters();
    setupProductPagination();
    setupAccesoPanel();
      setupMobileMenu();
      setupHeaderScroll();
      setupScrollSpy();
      setupReveal();
      setupIntro();
      setupScrollProgress();
      setupCarrito();
    } catch (error) {
      /* Nunca dejar contenido oculto por un error de JS */
      document.documentElement.classList.remove("js");
      if (window.console) console.error("Error al iniciar el sitio:", error);
    }
  }

  function showLoadError(error) {
    document.documentElement.classList.remove("js");
    if (window.console) console.error("No se pudo cargar el contenido del sitio:", error);
    var main = document.querySelector("main");
    if (!main) return;
    /* <main> ya trae un bloque <noscript> (que con JS activo no se ve pero
       cuenta como contenido): por eso no se puede usar innerHTML vacío como
       señal de "ya se renderizó". Si el render real ya ocurrió, no se toca. */
    if (main.querySelector(".section")) return;
    var abiertoComoArchivo = location.protocol === "file:";
    var sinConexion = typeof navigator !== "undefined" && navigator.onLine === false;
    main.innerHTML =
      '<section class="section"><div class="container">' +
      (abiertoComoArchivo
        ? "<h2>Abrí la web desde un servidor, no desde el archivo</h2>" +
          "<p>El sitio carga sus textos y sus fotos desde archivos JSON y el navegador no los puede leer " +
          "cuando abrís <code>index.html</code> con doble clic. Hay dos formas de verlo:</p>" +
          "<ul>" +
          "<li><strong>En producción</strong>: <a href=\"https://laboutiquecatydog.com.ar/\">laboutiquecatydog.com.ar</a></li>" +
          "<li><strong>En esta computadora</strong>: doble clic en <code>preview.cmd</code> (levanta un servidor local y abre la web solo).</li>" +
          "</ul>"
        : "<h2>No se pudo cargar el contenido</h2>" +
          "<p>" + (sinConexion
            ? "Parece que no hay conexión a internet. Revisala y volvé a intentar."
            : "Revisá tu conexión a internet y volvé a intentar.") + "</p>" +
          '<p><button type="button" class="btn btn-dark" id="reintentar-carga">Reintentar</button></p>') +
      "</div></section>";
    if (!abiertoComoArchivo) {
      var reintentar = document.getElementById("reintentar-carga");
      if (reintentar) {
        reintentar.addEventListener("click", function () { location.reload(); });
      }
    }
  }

  /* 1) cargar datos  2) renderizar  3) iniciar interacciones  4) huellas */
  function boot() {
    /* Las historias de clientes son un archivo opcional: si todavía no
       existe (o no se puede leer), la portada sigue funcionando igual y
       la franja de clientes simplemente no se dibuja. */
    var cargaClientes = loadJSON("data/clientes.json").catch(function () {
      return { pagina: {}, historias: [] };
    });
    Promise.all([loadJSON("data/sitio.json"), loadJSON("data/pagina.json"), cargaClientes])
      .then(function (res) {
        setConfig(res[0]);
        updateSEO(res[0]);
        if (typeof window.renderSite === "function") {
          window.renderSite(res[0], res[1], res[2]);
        }
        iniciarCarrito(res[0], res[1]);
        startup();
      })
      .catch(showLoadError);
  }

  /* El carrito arranca con el catálogo actual y el mensaje general de
     pedidos configurado por el administrador (data/sitio.json → pedidos). */
  function iniciarCarrito(sitio, pagina) {
    if (!window.BQCarrito) { return; }
    var problema = window.BQCarrito.iniciar({
      catalogo: catalogoDesdePagina(pagina),
      pedido: {
        mensajeIntro: (sitio && sitio.pedidos && sitio.pedidos.mensajeIntro) || config.pedidoIntro,
        mensajeCierre: (sitio && sitio.pedidos && sitio.pedidos.mensajeCierre) || config.pedidoCierre
      }
    });
    window.BQCarrito.escucharStorage();
    if (problema === "corrupto") {
      window.setTimeout(function () {
        mostrarToast("Tu pedido guardado tenía un error y se reinició.");
      }, 600);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* Gancho para el panel visual (/admin/editor.html): permite re-renderizar
     la vista previa con los datos en edición y re-iniciar las interacciones
     (carruseles, reveal, menú, filtros). En el sitio público nadie lo
     llama; es inocuo. */
  window.BQPreview = {
    renderizar: function (sitio, pagina, clientes) {
      try {
        /* La vista previa tiene que usar la config del MISMO borrador: si
           no, cambiar el WhatsApp, el mapa o el carrusel en «Datos del
           local» dejaba los enlaces y metadatos con el valor publicado. */
        if (sitio && typeof sitio === "object") {
          setConfig(sitio);
          updateSEO(sitio);
        }
        if (typeof window.renderSite === "function") {
          window.renderSite(sitio, pagina, clientes);
        }
        if (window.BQCarrito) {
          window.BQCarrito.setCatalogo(catalogoDesdePagina(pagina));
          window.BQCarrito.setPedido({
            mensajeIntro: (sitio && sitio.pedidos && sitio.pedidos.mensajeIntro) || config.pedidoIntro,
            mensajeCierre: (sitio && sitio.pedidos && sitio.pedidos.mensajeCierre) || config.pedidoCierre
          });
        }
        this.reiniciar();
      } catch (e) {
        if (window.console) { console.warn("BQPreview.renderizar:", e); }
      }
    },
    reiniciar: function () {
      try {
        setupVisibility();
        setupConfigFields();
        setupYear();
        setupWhatsAppLinks();
        setupMapsLinks();
        setupMobileMenu();
        setupCarousels();
        setupReveal();
        setupProductFilters();
        setupProductPagination();
        setupScrollSpy();
        setupScrollProgress();
        setupAccesoPanel();
        setupCarrito();
        /* En la vista previa el hero se muestra completo, sin esperar la
           cascada de entrada. */
        var hero = document.querySelector(".hero.intro");
        if (hero) { hero.classList.add("is-entered"); }
      } catch (e) {
        if (window.console) { console.warn("BQPreview.reiniciar:", e); }
      }
    }
  };
})();

