/* ==========================================================================
   La Boutique Cat & Dog — El mini recorrido de la portada
   --------------------------------------------------------------------------
   La franja “Nuestros clientes” de la home es una versión corta del recorrido
   de /clientes/: mismo motor de dibujo (js/cliente-senda.js), misma tarjeta
   (js/cliente-tarjeta.js), misma línea. Aquí sólo se monta, se vuelve a
   montar cuando la portada se vuelve a pintar y se lleva el clic a la
   subpágina, donde vive la historia completa.

   En la portada no hay visor: la franja es una invitación. Por eso toda la
   tarjeta lleva a /clientes/ y el “Ver la historia” es un enlace real.
   ========================================================================== */
(function () {
  "use strict";

  var instancias = [];   // { el, senda } de cada franja montada
  var pendiente = null;  // temporizador del re-montaje
  var montando = false;  // evita re-entrar mientras se monta

  /* La ruta de la subpágina sale del propio CTA de la portada: si algún día
     el sitio se sirve en un subdirectorio, la franja no queda apuntando al
     lugar equivocado. */
  function rutaClientes() {
    var cta = document.querySelector(".clientes-mini-cta");
    var href = cta && cta.getAttribute("href");
    return href || "/clientes/";
  }

  /* Las instancias cuyo contenedor ya no está en el documento (la portada se
     repintó) se sueltan: si no, quedarían escuchando el scroll para siempre. */
  function limpiar() {
    var quedan = [];
    for (var i = 0; i < instancias.length; i++) {
      var inst = instancias[i];
      if (inst.el && document.contains(inst.el)) {
        quedan.push(inst);
      } else if (inst.senda) {
        inst.senda.destruir();
      }
    }
    instancias = quedan;
  }

  function montar() {
    if (!window.BQSendaCliente) { return; }
    montando = true;
    try {
      limpiar();
      var cajas = document.querySelectorAll("[data-clientes-mini]");
      for (var i = 0; i < cajas.length; i++) {
        var el = cajas[i];
        var existe = null;
        for (var j = 0; j < instancias.length; j++) {
          if (instancias[j].el === el) { existe = instancias[j]; break; }
        }
        if (existe) {
          /* La franja sigue en el sitio: sólo hay que volver a medirla (por
             ejemplo, cambió el ancho de la ventana o cargó una imagen). */
          existe.senda.recalcular();
          continue;
        }
        var senda = window.BQSendaCliente.montar(el, {
          mini: true,
          lista: el.querySelector("ol, ul"),
          /* La línea de lectura va un poco más abajo: en la portada el
             recorrido es corto y se quiere que el camino ya esté avanzado
             cuando la franja entra en pantalla. */
          lineaLectura: 0.72
        });
        instancias.push({ el: el, senda: senda });
      }
    } finally {
      montando = false;
    }
  }

  function programar() {
    if (pendiente) { window.clearTimeout(pendiente); }
    pendiente = window.setTimeout(function () {
      pendiente = null;
      montar();
    }, 80);
  }

  /* La portada se vuelve a pintar cuando cambian los datos (por ejemplo,
     desde el panel). js/render.js reemplaza el contenido de <main>, así que
     con observar sus hijos directos alcanza para enterarse del repintado
     (sin mirar dentro, para no reaccionar a los propios nodos del camino). */
  function observar() {
    if (!window.MutationObserver) { return; }
    var main = document.querySelector("main");
    if (!main) { return; }
    var obs = new MutationObserver(function () {
      if (!montando) { programar(); }
    });
    obs.observe(main, { childList: true });
  }

  /* Toda la tarjeta de la franja lleva a /clientes/. El enlace “Ver la
     historia” ya es un <a>: se deja que el navegador haga su trabajo. */
  function alClic(event) {
    var destino = event.target.closest ? event.target.closest("[data-clientes-mini]") : null;
    if (!destino) { return; }
    if (event.target.closest && event.target.closest("a[href]")) { return; }
    var estacion = event.target.closest ? event.target.closest(".cl-estacion") : null;
    if (!estacion) { return; }
    event.preventDefault();
    window.location.href = rutaClientes();
  }

  function arrancar() {
    montar();
    observar();
    document.addEventListener("click", alClic);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
