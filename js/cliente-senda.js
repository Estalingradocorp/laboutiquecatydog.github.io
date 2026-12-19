/* ==========================================================================
   La Boutique Cat & Dog — El camino del recorrido de Clientes
   --------------------------------------------------------------------------
   Motor del trazo: mide las tarjetas YA renderizadas y dibuja una curva
   continua que las conecta, alternadas a izquierda y derecha.

   Reglas de diseño (requisitos del encargo):
     · El SVG se dimensiona con el contenido real: en cada recálculo se miden
       las dimensiones del contenedor y se escribe el viewBox con esos valores.
       No hay viewBox fijo ni coordenadas de diseño: el trazo se re-mide, no se
       estira.
     · La geometría sale de las tarjetas renderizadas (getBoundingClientRect).
     · Se recalcula con dimensiones, imágenes y fuentes.
     · Sirve para 2, 4, 10 o 20 historias: no hay posiciones individuales
       programadas, sólo una regla de alternancia y medición.
     · El trazo se dibuja con el scroll de la página, sin capturarlo (listener
       pasivo + un único requestAnimationFrame).
     · prefers-reduced-motion: el camino queda dibujado completo y quieto.

   API: window.BQSendaCliente.montar(contenedor, opciones) →
        { recalcular, mostrarTodo, destruir, estado }
   ========================================================================== */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  function menosMovimiento() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* Traslación que aplica el estilo computado de un elemento. */
  function traslacion(el) {
    var t = "";
    try { t = window.getComputedStyle(el).transform || ""; } catch (e) { t = ""; }
    if (!t || t === "none") { return { dx: 0, dy: 0 }; }
    var m = /matrix\(([^)]+)\)/.exec(t);
    if (!m) { return { dx: 0, dy: 0 }; }
    var p = m[1].split(",");
    return { dx: parseFloat(p[4]) || 0, dy: parseFloat(p[5]) || 0 };
  }

  /* Rectángulo de layout (sin los desplazamientos de la animación de
     aparición). getBoundingClientRect devuelve la caja YA desplazada por los
     transforms: durante la entrada, la tarjeta baja 18 px y el nodo quedaría
     18 px más abajo que la foto. Se miden las cajas reales y se les resta la
     traslación (la del elemento y la que hereda de su padre). */
  function cajaDeLayout(el, heredada) {
    var r = el.getBoundingClientRect();
    var propia = traslacion(el);
    var dx = propia.dx + (heredada ? heredada.dx : 0);
    var dy = propia.dy + (heredada ? heredada.dy : 0);
    return {
      left: r.left - dx, top: r.top - dy,
      right: r.right - dx, bottom: r.bottom - dy,
      width: r.width, height: r.height
    };
  }

  /* Catmull-Rom → Bézier cúbica: una curva suave que pasa por todos los puntos.
     La tensión se modula con la altura del salto: saltos largos, curva más
     tendida; saltos cortos, más arqueada. */
  function curva(puntos) {
    if (!puntos.length) { return ""; }
    if (puntos.length === 1) { return "M " + puntos[0].x + " " + puntos[0].y; }
    var d = "M " + puntos[0].x.toFixed(2) + " " + puntos[0].y.toFixed(2);
    for (var i = 0; i < puntos.length - 1; i++) {
      var p0 = puntos[i - 1] || puntos[i];
      var p1 = puntos[i];
      var p2 = puntos[i + 1];
      var p3 = puntos[i + 2] || p2;
      var alto = Math.abs(p2.y - p1.y);
      var tension = alto > 260 ? 0.75 : 0.95;
      var c1x = p1.x + (p2.x - p0.x) / 6 * tension;
      var c1y = p1.y + (p2.y - p0.y) / 6 * tension;
      var c2x = p2.x - (p3.x - p1.x) / 6 * tension;
      var c2y = p2.y - (p3.y - p1.y) / 6 * tension;
      d += " C " + c1x.toFixed(2) + " " + c1y.toFixed(2) + ", " +
        c2x.toFixed(2) + " " + c2y.toFixed(2) + ", " +
        p2.x.toFixed(2) + " " + p2.y.toFixed(2);
    }
    return d;
  }

  function montar(contenedor, opciones) {
    if (!contenedor) { return null; }
    var op = opciones || {};
    var lista = op.lista || contenedor.querySelector("ol, ul");
    var factorLectura = typeof op.lineaLectura === "number" ? op.lineaLectura : 0.62;
    var esMini = op.mini === true;

    /* --- El SVG: una sola capa de dibujo, detrás de las tarjetas --- */
    var svg = contenedor.querySelector(":scope > svg.cl-senda");
    if (!svg) {
      svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "cl-senda");
      svg.setAttribute("aria-hidden", "true");
      contenedor.insertBefore(svg, contenedor.firstChild);
    }
    svg.innerHTML = "";
    var base = document.createElementNS(SVG_NS, "path");
    base.setAttribute("class", "cl-senda-base");
    var roja = document.createElementNS(SVG_NS, "path");
    roja.setAttribute("class", "cl-senda-roja");
    var cabeza = document.createElementNS(SVG_NS, "circle");
    cabeza.setAttribute("class", "cl-senda-cabeza");
    cabeza.setAttribute("r", "3.5");
    svg.appendChild(base);
    svg.appendChild(roja);
    svg.appendChild(cabeza);

    var grupoNodos = document.createElementNS(SVG_NS, "g");
    grupoNodos.setAttribute("class", "cl-senda-nodos");
    svg.insertBefore(grupoNodos, cabeza);

    var estado = {
      anclas: [], longitud: 0, tabla: [], nodos: [], estaciones: [],
      dibujado: 0, activa: -1, modo: "zigzag", listo: false
    };

    var muerto = false;
    var todoVisible = false;
    var temporizador = null;
    var frameScroll = null;

    function estaciones() {
      if (!lista) { return []; }
      return Array.prototype.slice.call(lista.querySelectorAll(":scope > .cl-estacion"));
    }

    /* ------------------------- Medición del trazo ------------------------ */
    function medir() {
      if (muerto) { return; }
      var items = estaciones();
      estado.estaciones = items;
      if (!items.length) {
        svg.setAttribute("viewBox", "0 0 0 0");
        base.setAttribute("d", "");
        roja.setAttribute("d", "");
        grupoNodos.innerHTML = "";
        estado.anclas = [];
        estado.nodos = [];
        estado.listo = false;
        return;
      }

      /* Dimensiones reales del contenido: el viewBox se escribe con ellas en
         cada recálculo (requisito: nada de viewBox fijo). */
      var W = contenedor.offsetWidth;
      var H = contenedor.offsetHeight;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);

      var cont = contenedor.getBoundingClientRect();
      var canal = W < 600 || esMini;
      estado.modo = canal ? "canal" : "zigzag";

      var puntos = [];
      var anclas = [];
      items.forEach(function (item, i) {
        var cuerpo = item.querySelector(".cl-estacion-cuerpo") || item;
        /* El anclaje es el bloque de la foto, no la columna: la curva queda
           pegada a la imagen en vez de flotar en el vacío. */
        var media = item.querySelector(".cl-estacion-media") || cuerpo;
        var marco = item.querySelector(".cl-estacion-marco");
        /* La tarjeta aparece desplazada: esa traslación se descuenta para
           medir la posición que tiene en el layout (la que vale después). */
        var off = traslacion(item);
        var rc = cajaDeLayout(media, off);
        var rf = cajaDeLayout(marco || media, off);
        var y = (rf.top - cont.top) + rf.height * 0.42;
        var x;
        if (canal) {
          /* El canal es lo que queda a la izquierda de la tarjeta: se mide, no
             se supone. Un vaivén mínimo y determinista para que no sea una
             recta perfecta (regla general, no posiciones programadas). */
          var anchoCanal = Math.max(24, rc.left - cont.left);
          x = anchoCanal / 2 + Math.sin(i * 1.3) * Math.min(6, anchoCanal * 0.12);
        } else if (i % 2 === 0) {
          x = (rc.right - cont.left) + 24;   // tarjeta a la izquierda
        } else {
          x = (rc.left - cont.left) - 24;    // tarjeta a la derecha
        }
        anclas.push({ x: x, y: y, indice: i });
        puntos.push({ x: x, y: y });
      });

      /* Entrada y salida: la línea nace arriba de la primera estación y muere
         debajo de la última, para que el recorrido no quede suelto. */
      puntos.unshift({ x: puntos[0].x, y: -10 });
      puntos.push({ x: puntos[puntos.length - 1].x, y: H + 10 });

      var d = curva(puntos);
      base.setAttribute("d", d);
      roja.setAttribute("d", d);
      estado.anclas = anclas;

      /* Nodos: uno por historia, en su ancla. */
      grupoNodos.innerHTML = "";
      estado.nodos = anclas.map(function (a) {
        var c = document.createElementNS(SVG_NS, "circle");
        c.setAttribute("class", "cl-senda-nodo");
        c.setAttribute("cx", a.x.toFixed(2));
        c.setAttribute("cy", a.y.toFixed(2));
        c.setAttribute("r", "5");
        grupoNodos.appendChild(c);
        return c;
      });

      /* Longitud real del trazo y tabla de muestreo longitud ↔ altura. */
      var L = 0;
      try { L = roja.getTotalLength(); } catch (e) { L = 0; }
      estado.longitud = L;
      var tabla = [];
      if (L > 0) {
        var pasos = 240;
        for (var k = 0; k <= pasos; k++) {
          var len = L * k / pasos;
          var p = roja.getPointAtLength(len);
          tabla.push({ len: len, y: p.y });
        }
      }
      estado.tabla = tabla;
      roja.style.strokeDasharray = L + " " + L;
      estado.listo = true;
      pintar();
    }

    /* ¿Qué longitud de trazo corresponde a una altura de la sección? */
    function longitudHasta(y) {
      var t = estado.tabla;
      if (!t.length) { return 0; }
      if (y <= t[0].y) { return 0; }
      for (var i = 1; i < t.length; i++) {
        if (t[i].y >= y) {
          var previo = t[i - 1];
          var tramo = t[i].y - previo.y;
          var f = tramo > 0 ? (y - previo.y) / tramo : 0;
          return previo.len + (t[i].len - previo.len) * Math.min(Math.max(f, 0), 1);
        }
      }
      return estado.longitud;
    }

    /* --------------------- Dibujo según el scroll ------------------------ */
    function pintar() {
      if (muerto || !estado.listo) { return; }
      var cont = contenedor.getBoundingClientRect();
      var quieto = menosMovimiento() || todoVisible;
      /* La línea de lectura: dónde está el ojo, en coordenadas de la sección. */
      var lectura = window.innerHeight * factorLectura;
      var yLocal = quieto ? cont.height + 20 : (lectura - cont.top);
      /* Cuando el final de la sección ya está a la vista no hay nada más que
         leer: el camino se dibuja entero (si no, los últimos centímetros del
         trazo nunca se verían). */
      if (!quieto && cont.bottom <= window.innerHeight + 2) {
        yLocal = cont.height + 20;
      }

      var dibujado = quieto ? estado.longitud : longitudHasta(yLocal);
      estado.dibujado = dibujado;
      roja.style.strokeDashoffset = String(estado.longitud - dibujado);

      if (estado.longitud > 0 && !quieto) {
        try {
          var p = roja.getPointAtLength(Math.min(Math.max(dibujado, 0), estado.longitud));
          cabeza.setAttribute("cx", p.x.toFixed(2));
          cabeza.setAttribute("cy", p.y.toFixed(2));
          cabeza.style.opacity = dibujado > 2 && dibujado < estado.longitud - 2 ? "0.9" : "0";
        } catch (e) { cabeza.style.opacity = "0"; }
      } else {
        cabeza.style.opacity = "0";
      }

      /* Nodos dibujados al pasar la lectura; estación activa = la más cercana. */
      var mejor = -1;
      var mejorDistancia = Infinity;
      estado.anclas.forEach(function (a, i) {
        var pasado = quieto || a.y <= yLocal;
        if (estado.nodos[i]) {
          estado.nodos[i].classList.toggle("es-dibujado", pasado);
        }
        /* Lo que ya quedó por encima de la línea de lectura se revela siempre.
           Un salto brusco (la tecla Fin, un ancla, un scroll muy rápido) puede
           saltarse el IntersectionObserver y dejar una tarjeta invisible: con
           esta regla, lo que ya pasó por la línea de lectura está en pantalla. */
        if (pasado && estado.estaciones[i] &&
            !estado.estaciones[i].classList.contains("in-view")) {
          estado.estaciones[i].classList.add("in-view");
        }
        var distancia = Math.abs(a.y - yLocal);
        if (distancia < mejorDistancia) { mejorDistancia = distancia; mejor = i; }
      });
      if (mejor !== estado.activa) {
        estado.activa = mejor;
        estado.estaciones.forEach(function (item, i) {
          item.classList.toggle("es-activa", i === mejor);
        });
        estado.nodos.forEach(function (n, i) {
          n.classList.toggle("es-activo", i === mejor);
        });
      }
    }

    function enScroll() {
      if (frameScroll) { return; }
      frameScroll = window.requestAnimationFrame(function () {
        frameScroll = null;
        pintar();
      });
    }

    function programarRecalculo() {
      if (temporizador) { window.clearTimeout(temporizador); }
      temporizador = window.setTimeout(function () {
        temporizador = null;
        medir();
      }, 120);
    }

    /* ---------------------- Revelado de las estaciones ------------------- */
    var observador = null;
    function observar() {
      var items = estaciones();
      if (!window.IntersectionObserver || menosMovimiento() || todoVisible) {
        items.forEach(function (i) { i.classList.add("in-view"); });
        return;
      }
      observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("in-view");
            observador.unobserve(entrada.target);
          }
        });
      }, { rootMargin: "-12% 0px -22% 0px", threshold: 0.05 });
      items.forEach(function (i) { observador.observe(i); });
    }

    /* ------------------------------ Eventos ------------------------------ */
    function alRedimensionar() { programarRecalculo(); }
    window.addEventListener("scroll", enScroll, { passive: true });
    window.addEventListener("resize", alRedimensionar);

    var resizeObs = null;
    if (window.ResizeObserver) {
      resizeObs = new ResizeObserver(alRedimensionar);
      resizeObs.observe(contenedor);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(alRedimensionar).catch(function () {});
    }
    /* Las imágenes pueden cambiar el alto de su tarjeta al cargar. */
    function engancharImagenes() {
      Array.prototype.forEach.call(contenedor.querySelectorAll(".cl-estacion-marco img"), function (img) {
        if (img.complete) { return; }
        img.addEventListener("load", alRedimensionar, { once: true });
        img.addEventListener("error", alRedimensionar, { once: true });
      });
    }
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var alCambiarMovimiento = function () { programarRecalculo(); };
      if (mq.addEventListener) { mq.addEventListener("change", alCambiarMovimiento); }
    }

    function mostrarTodo() {
      /* Para la vista previa del panel: todo visible y el camino completo. */
      todoVisible = true;
      estaciones().forEach(function (i) { i.classList.add("in-view"); });
      medir();
    }

    medir();
    observar();
    engancharImagenes();

    return {
      recalcular: function () {
        engancharImagenes();
        medir();
      },
      mostrarTodo: mostrarTodo,
      estado: estado,
      destruir: function () {
        muerto = true;
        window.removeEventListener("scroll", enScroll);
        window.removeEventListener("resize", alRedimensionar);
        if (resizeObs) { resizeObs.disconnect(); }
        if (observador) { observador.disconnect(); }
        if (temporizador) { window.clearTimeout(temporizador); }
        if (frameScroll) { window.cancelAnimationFrame(frameScroll); }
      }
    };
  }

  window.BQSendaCliente = { montar: montar };
})();
