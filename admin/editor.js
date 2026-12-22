/* ==========================================================================
   La Boutique Cat & Dog — Editor visual (W1: estructura de secciones)
   --------------------------------------------------------------------------
   Panel tipo constructor de páginas:
   - Login con GitHub (vía el Worker de Cloudflare extendido para el editor)
     o, como respaldo, con un token personal (PAT).
   - Carga data/pagina.json desde la API de GitHub.
   - Lista de secciones: reordenar (arrastrar o botones), ocultar/mostrar,
     duplicar, eliminar y agregar desde plantillas.
   - Vista previa del sitio publicado en un iframe (mismo origen).
   - Publicar = un commit a data/pagina.json por la API de GitHub.
   Sin dependencias, sin build. Los campos desconocidos del JSON se
   conservan tal cual (el editor solo toca la lista y los campos propios).
   ========================================================================== */
(function () {
  "use strict";

  /* ----------------------------- Constantes ----------------------------- */
  var WORKER_BASE = "https://sveltia-cms-auth.nicotips27.workers.dev";
  var REPO = "Estalingradocorp/laboutiquecatydog.github.io";

  /* Modo local: en localhost/127.0.0.1 el panel carga los JSON de esta
     carpeta sin pasar por el Worker ni GitHub (para ver y probar el
     panel sin credenciales). Publicar queda deshabilitado: en local
     solo se revisa; publicar se hace desde el dominio publicado. */
  var MODO_LOCAL = (location.hostname === "localhost" ||
    location.hostname === "127.0.0.1");
  var BRANCH = "main";
  var ARCHIVO_PAGINA = "data/pagina.json";
  var ARCHIVO_SITIO = "data/sitio.json";
  var ARCHIVO_CLIENTES = "data/clientes.json";
  var ESTADO = "https://api.github.com";

  var CLAVE_TOKEN = "BQ_TOKEN";
  var CLAVE_BORRADOR = "BQ_DRAFT_PAGINA";
  var CLAVE_BORRADOR_SITIO = "BQ_DRAFT_SITIO";
  var CLAVE_BORRADOR_CLIENTES = "BQ_DRAFT_CLIENTES";
  var CLAVE_COPIAS = "BQ_COPIAS";
  var MAX_COPIAS = 15;

  var TIPOS = ["hero", "categorias", "productos", "clientes", "imagenTexto", "contacto"];

  /* Etiquetas legibles por tipo de bloque */
  var ETIQUETAS = {
    hero: "Portada con fotos",
    categorias: "Categorías (Perros y Gatos)",
    productos: "Productos",
    clientes: "Nuestros clientes",
    imagenTexto: "Imagen y texto",
    contacto: "Contacto"
  };

  /* Descripciones cortas para la vista de plantillas */
  var DESCRIPCIONES = {
    hero: "Título, botones y carrusel de imágenes.",
    categorias: "Tarjetas con foto para Perros y Gatos.",
    productos: "Galería con filtros y tarjetas de producto.",
    clientes: "Franja con historias de clientes y sus mascotas.",
    imagenTexto: "Foto a un lado y texto con viñetas al otro.",
    contacto: "WhatsApp, redes, ubicación y horarios."
  };

  /* Íconos (SVG de trazo, coherentes con el sitio) */
  var ICONOS = {
    hero: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 9h18"/><path d="M7 19h10"/></svg>',
    categorias: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg>',
    productos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/></svg>',
    clientes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H6.4A3.4 3.4 0 0 0 3 18.4V20"/><circle cx="9.5" cy="8" r="3.2"/><path d="M16.5 11.2a3 3 0 1 0-1.2-5.8"/><path d="M21 20v-1.5a3.4 3.4 0 0 0-2.6-3.3"/></svg>',
    imagenTexto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="8" height="16" rx="1.5"/><path d="M14 6h7M14 10h7M14 14h4"/></svg>',
    contacto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/></svg>'
  };

  var SVG_ARRIBA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  var SVG_ABAJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg>';
  var SVG_TIRADOR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>';
  var SVG_OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>';
  var SVG_OJO_CORTADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><path d="M4 4l16 16"/></svg>';
  var SVG_COPIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  var SVG_PAPELERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/></svg>';

  /* Plantillas para "Agregar sección": contenido inicial razonable en
     español, sin datos inventados más allá de lo que ya usa el sitio. */
  var PLANTILLAS = {
    hero: {
      tipo: "hero", id: "portada-nueva", aria: "Portada",
      eyebrow: "Nueva sección", titulo: "Título de la portada",
      texto: "Texto breve que explique qué ofrecen.",
      botonPrincipal: { texto: "Consultar por WhatsApp", mensaje: "" },
      botonSecundario: { texto: "Ver productos", enlace: "#productos" },
      carruselAria: "Fotografías del local", slides: []
    },
    categorias: {
      tipo: "categorias", id: "categorias-nueva",
      eyebrow: "Categorías", titulo: "¿Para quién estás buscando?",
      intro: "", ctaTexto: "Ver productos", tarjetas: []
    },
    productos: {
      tipo: "productos", id: "productos-nueva",
      eyebrow: "Productos", titulo: "Nuestra selección",
      intro: "", mostrarFiltros: true, buscador: true,
      categoriasProducto: [], ctaTexto: "Consultar disponibilidad",
      productos: []
    },
    clientes: {
      tipo: "clientes", id: "clientes-nueva",
      eyebrow: "Historias que nos mueven", titulo: "Nuestros clientes",
      intro: "Personas y mascotas que confiaron en nosotros.",
      ctaTexto: "Ver todas las historias", mostrar: true
    },
    imagenTexto: {
      tipo: "imagenTexto", id: "nosotros-nueva",
      eyebrow: "Nuestro local", titulo: "Una tienda pensada para ellos",
      texto: "", vinetas: [],
      imagen: "assets/img/local.jpg", imagenAlt: "",
      boton: { texto: "Hacé tu consulta", mensaje: "" }
    },
    contacto: {
      tipo: "contacto", id: "contacto-nueva",
      eyebrow: "Contacto", titulo: "¿Buscás algo en particular?",
      intro: "",
      botonWhatsapp: { texto: "Escribinos por WhatsApp", mensaje: "" },
      botonMapsTexto: "Cómo llegar",
      ordenSocial: ["instagram", "tiktok", "facebook"]
    }
  };

  /* ----------------------------- Utilidades ----------------------------- */
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* Escapa texto para insertarlo como HTML (los datos pueden venir del JSON) */
  function e(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function ea(v) { return e(v).replace(/"/g, "&quot;"); }

  /* Copia profunda simple (los datos son JSON puro) */
  function clon(o) { return JSON.parse(JSON.stringify(o)); }

  function unicaId(base, secciones) {
    var usadas = {};
    secciones.forEach(function (s) { if (s && s.id) { usadas[s.id] = true; } });
    var propuesto = base || "seccion";
    if (!usadas[propuesto]) { return propuesto; }
    propuesto += "-copia";
    var n = 2;
    while (usadas[propuesto + n]) { n += 1; }
    return propuesto + n;
  }

  /* Los identificadores de producto son globales: el carrito indexa el
     catálogo por id, así que dos productos con el mismo id terminarían
     fusionados o mostrando el precio del equivocado. */
  function idsProductosUsados(secciones) {
    var usados = {};
    (secciones || []).forEach(function (s) {
      if (!s || s.tipo !== "productos" || !Array.isArray(s.productos)) { return; }
      s.productos.forEach(function (p) { if (p && p.id) { usados[p.id] = true; } });
    });
    return usados;
  }

  function idProductoUnico(base, usados) {
    var propuesto = base || "producto-copia";
    if (!usados[propuesto]) { return propuesto; }
    var n = 2;
    while (usados[propuesto + "-" + n]) { n += 1; }
    return propuesto + "-" + n;
  }

  /* Base64 <-> UTF-8 (los textos tienen acentos y ñ) */
  function b64DeTexto(texto) {
    var bytes = new TextEncoder().encode(texto);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) { bin += String.fromCharCode(bytes[i]); }
    return btoa(bin);
  }
  function textoDeB64(b64) {
    var limpio = b64.replace(/\s/g, "");
    var bin = atob(limpio);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) { bytes[i] = bin.charCodeAt(i); }
    return new TextDecoder().decode(bytes);
  }
  function b64Url(valor) {
    return b64DeTexto(valor).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deB64Url(valor) {
    var b64 = valor.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) { b64 += "="; }
    return textoDeB64(b64);
  }

  /* ------------------------------ Toasts -------------------------------- */
  function toast(texto, tipo, duracion) {
    var zona = $("#toasts");
    var t = document.createElement("div");
    t.className = "toast" + (tipo ? " is-" + tipo : "");
    t.textContent = texto;
    zona.appendChild(t);
    window.setTimeout(function () { t.classList.add("is-saliendo"); }, duracion || 3400);
    window.setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, (duracion || 3400) + 320);
  }

  /* Disponible para el motor de imágenes (mensajes que aparecen cuando el
     modal de subida ya está cerrado). */
  window.BQToast = toast;

  /* ------------------------------- Modales ------------------------------- */
  /* Abrir y cerrar modales de forma consistente: cada ventana recuerda el
     elemento que tenía el foco al abrirse para devolvérselo al cerrar (si
     hay ventanas apiladas, devuelve el foco al modal de abajo y recién al
     cerrar la última vuelve a la página). */
  var ordenModal = 0;

  function zIndexDeModal(modal) {
    var z = 0;
    try { z = parseInt(window.getComputedStyle(modal).zIndex, 10); } catch (e2) {}
    return isNaN(z) ? 0 : z;
  }

  /* La ventana que se ve arriba de todo: mayor z-index y, si empatan, la
     que se abrió última. Antes se devolvía la última del DOM, así que
     Escape/Tab podían actuar sobre la ficha de producto que estaba DEBAJO
     del selector de imágenes. */
  function modalAbierto() {
    var abierto = null;
    var mejorZ = -Infinity;
    var mejorOrden = -Infinity;
    $$(".modal").forEach(function (m) {
      if (m.hidden) { return; }
      var z = zIndexDeModal(m);
      var orden = Number(m.getAttribute("data-bq-orden") || 0);
      if (!abierto || z > mejorZ || (z === mejorZ && orden >= mejorOrden)) {
        abierto = m;
        mejorZ = z;
        mejorOrden = orden;
      }
    });
    return abierto;
  }

  function controlesDelModal(modal) {
    if (!modal) { return []; }
    var nodos = modal.querySelectorAll(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), " +
      "textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
    );
    return Array.prototype.slice.call(nodos).filter(function (el) {
      return el.offsetParent !== null || el === document.activeElement;
    });
  }

  function enfocarPrimeroDelModal(modal) {
    if (!modal) { return; }
    var primero = controlesDelModal(modal).filter(function (el) {
      return !el.hidden && el.getAttribute("aria-hidden") !== "true";
    })[0];
    if (primero) { try { primero.focus(); } catch (e2) {} }
  }

  function abrirModal(modal) {
    if (!modal) { return; }
    if (modal.hidden) {
      modal.__bqFocoPrevio = document.activeElement;
      ordenModal += 1;
      modal.setAttribute("data-bq-orden", String(ordenModal));
    }
    modal.hidden = false;
    enfocarPrimeroDelModal(modal);
  }

  function cerrarModal(modal) {
    if (!modal || modal.hidden) { return; }
    var focoPrevio = modal.__bqFocoPrevio;
    modal.hidden = true;
    modal.removeAttribute("data-bq-orden");
    modal.__bqFocoPrevio = null;
    /* La prueba del carrito se reinicia siempre que se cierra la ventana,
       incluso si se cerró con Escape o haciendo clic afuera. */
    if (modal.id === "modal-carrito-prueba" && window.BQCarritoPrueba &&
        typeof window.BQCarritoPrueba.limpiar === "function") {
      window.BQCarritoPrueba.limpiar();
    }
    /* La ventana de edición (producto, foto, tarjeta) guarda su estado en
       el módulo de formularios: hay que soltarlo para que no se repinte
       sola. */
    if (modal.id === "modal-item" && window.BQItemCerrar) {
      window.BQItemCerrar();
      /* Al cerrar la ventana, la vista previa se repinta con lo último
         editado (fotos incluidas), por si la actualización quedó
         diferida mientras se editaba. */
      if (datos && datosSitio) { programarRerender(); }
    }
    /* El selector de imágenes suelta su estado (galería, recortes, subida
       en curso) también cuando se cierra con Escape, la X o un clic
       afuera, no solo al terminar de elegir. */
    if (modal.id === "modal-imagenes" && window.BQMedia &&
        typeof window.BQMedia.cerrar === "function") {
      window.BQMedia.cerrar();
    }
    var siguiente = modalAbierto();
    if (siguiente) {
      /* Si se cerró una ventana que estaba encima de otra (p. ej. el
         selector de fotos sobre la ficha del producto), el foco vuelve al
         control que la abrió dentro del modal de abajo; si ese control ya
         no existe, va al primer control del modal que queda. */
      if (focoPrevio && focoPrevio.focus && document.contains(focoPrevio) &&
          siguiente.contains(focoPrevio)) {
        try { focoPrevio.focus(); } catch (e3) {}
      } else if (!siguiente.contains(document.activeElement)) {
        enfocarPrimeroDelModal(siguiente);
      }
      return;
    }
    if (focoPrevio && focoPrevio.focus && document.contains(focoPrevio)) {
      try { focoPrevio.focus(); } catch (e4) {}
    }
  }

  /* Expuesto para que el selector de imágenes use el mismo mecanismo. */
  window.BQModales = { abrir: abrirModal, cerrar: cerrarModal, enfocar: enfocarPrimeroDelModal };

  /* --------------------------- Modal confirmar -------------------------- */
  var confirmarAccion = null;
  function pedirConfirmacion(texto, alAceptar) {
    confirmarAccion = alAceptar;
    $("#modal-confirmar-texto").textContent = texto;
    abrirModal($("#modal-confirmar"));
  }
  function cerrarConfirmar(ok) {
    var modal = $("#modal-confirmar");
    var accion = confirmarAccion;
    confirmarAccion = null;
    cerrarModal(modal);
    if (ok && accion) { accion(); }
  }

  /* El formulario de productos también necesita pedir confirmación. */
  window.BQConfirmar = pedirConfirmacion;

  /* ------------------------------- Estado ------------------------------- */
  var token = "";
  var tokenEnPrueba = ""; // token pegado a mano: se guarda recién al validarlo
  var secuenciaCarga = 0;
  var shaPagina = "";
  var shaSitio = "";
  var shaClientes = "";
  var datos = null;          // contenido completo de data/pagina.json
  var datosSitio = null;      // contenido completo de data/sitio.json
  var datosClientes = null;   // contenido completo de data/clientes.json
  var borrador = false;      // cambios en la portada sin publicar
  var borradorSitio = false; // cambios en datos del local sin publicar
  var borradorClientes = false; // cambios en clientes sin publicar
  var seccionAbierta = -1;    // índice de la sección en el formulario
  var pestanaActual = "secciones"; // secciones | clientes | sitio
  var modoPanel = "vista";   // vista | texto (panel derecho)

  /* Historial de deshacer/rehacer: instantáneas del modelo (pagina + sitio) */
  var HISTORIAL_MAX = 60;
  var historial = [];
  var punteroHistorial = -1;
  var instantaneaPublicada = ""; // estado tal cual está en GitHub (base del chip)
  var timerCaptura = 0;

  /* El origen del sitio es el mismo donde está abierto el panel: así, si el
     negocio compra un dominio propio, la vista previa sigue funcionando sin
     tocar código (y en local sigue apuntando a localhost). */
  function mismoOrigenDelSitio() {
    return location.origin;
  }
  var ORIGEN_SITIO = mismoOrigenDelSitio();

  /* ------------------------------ Red ---------------------------------- */
  /* Fetch con timeout y reintentos cortos para las lecturas del panel.
     Las escrituras (publicar, subir imágenes) no se reintentan solas:
     podrían duplicar commits. Los fallos se muestran en castellano. */
  function esFallaDeRed(err) {
    if (!err) { return false; }
    if (err.name === "AbortError" || err.name === "TypeError") { return true; }
    var msg = String(err.message || "");
    return /Failed to fetch|NetworkError|Load failed|Network request failed|fetch failed|aborted|timeout/i.test(msg);
  }

  function mensajeDeFallaDeRed(err, cfg) {
    var ini = cfg || {};
    var sinConexion = typeof navigator !== "undefined" && navigator.onLine === false;
    var porTiempo = err && (err.name === "AbortError" ||
      /abort|timeout|tiempo/i.test(String(err.message || "")));
    if (sinConexion) {
      return ini.mensajeSinConexion ||
        "Sin conexión a internet. Revisá tu conexión e intentá de nuevo.";
    }
    if (porTiempo) {
      return ini.mensajeTiempo ||
        "GitHub tardó demasiado en responder. Revisá tu conexión e intentá de nuevo.";
    }
    return ini.mensajeConexion ||
      "No se pudo conectar con GitHub. Revisá tu conexión e intentá de nuevo.";
  }

  function esperarRed(ms) {
    return new Promise(function (ok) { window.setTimeout(ok, ms); });
  }

  /* cfg: { intentos, tiempo, reintentarRespuesta, esperas } */
  function pedirConRed(url, opciones, cfg) {
    var ini = cfg || {};
    var op = opciones || {};
    var tiempo = ini.tiempo || 15000;
    var intentos = Math.max(1, ini.intentos || 1);
    var esperas = ini.esperas || [600, 1600];
    var reintentarRespuesta = !!ini.reintentarRespuesta;

    function intento(n) {
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var opcionesIntento = {};
      Object.keys(op).forEach(function (k) { opcionesIntento[k] = op[k]; });
      var timer = 0;
      if (ctrl) {
        opcionesIntento.signal = ctrl.signal;
        timer = window.setTimeout(function () {
          try { ctrl.abort(); } catch (e) {}
        }, tiempo);
      }
      var limpiarTimer = function () {
        if (timer) { window.clearTimeout(timer); timer = 0; }
      };
      return fetch(url, opcionesIntento).then(function (res) {
        limpiarTimer();
        var transitorio = res.status === 429 || res.status >= 500;
        if (reintentarRespuesta && transitorio && n < intentos &&
            (typeof navigator === "undefined" || navigator.onLine !== false)) {
          try {
            if (res.body && typeof res.body.cancel === "function") { res.body.cancel(); }
          } catch (e2) {}
          return esperarRed(esperas[Math.min(n - 1, esperas.length - 1)]).then(function () {
            return intento(n + 1);
          });
        }
        return res;
      }, function (err) {
        limpiarTimer();
        var red = esFallaDeRed(err);
        var porTiempo = err && err.name === "AbortError";
        var sinConexion = typeof navigator !== "undefined" && navigator.onLine === false;
        if (red && n < intentos && !sinConexion && !(porTiempo && n >= 2)) {
          return esperarRed(esperas[Math.min(n - 1, esperas.length - 1)]).then(function () {
            return intento(n + 1);
          });
        }
        if (red) {
          var fallo = new Error(mensajeDeFallaDeRed(err, ini));
          fallo.esRed = true;
          fallo.offline = sinConexion;
          fallo.causa = err;
          throw fallo;
        }
        throw err;
      });
    }
    return intento(1);
  }

  window.BQRed = {
    pedir: pedirConRed,
    esRed: function (err) { return !!(err && err.esRed); }
  };

  /* Avisos propios del servidor local (no pasan por GitHub): mismos
     reintentos y tiempos acotados, sin mensajes que hablen de GitHub. */
  function opcionesRedLocal(extra) {
    var cfg = {
      mensajeSinConexion: "Sin conexión. Revisá tu red e intentá de nuevo.",
      mensajeTiempo: "El servidor local tardó demasiado en responder. Revisá que siga abierto e intentá de nuevo.",
      mensajeConexion: "No se pudo conectar con el servidor local. Revisá que siga abierto e intentá de nuevo."
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) { cfg[k] = extra[k]; });
    }
    return cfg;
  }

  function pedirEnLocal(url, opciones, cfg) {
    var opcionesRed = opciones || {};
    var config = opcionesRedLocal(cfg);
    if (window.BQRed && window.BQRed.pedir) {
      return window.BQRed.pedir(url, opciones, config);
    }
    return fetch(url, opciones);
  }

  /* ------------------------------ API GitHub ---------------------------- */
  function apiGet(ruta) {
    var opciones = {
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      }
    };
    var pedir = window.BQRed
      ? window.BQRed.pedir(ESTADO + ruta, opciones, {
          intentos: 3, tiempo: 12000, reintentarRespuesta: true
        })
      : fetch(ESTADO + ruta, opciones);
    return pedir.then(function (res) {
      if (res.status === 401) { throw new Error("TOKEN_INVALIDO"); }
      if (res.status === 403) {
        var restante = res.headers && res.headers.get ? res.headers.get("x-ratelimit-remaining") : null;
        if (restante === "0") {
          throw new Error("GitHub limitó los pedidos por un rato. Esperá unos minutos y probá de nuevo.");
        }
        throw new Error("GitHub no permitió leer el contenido (HTTP 403).");
      }
      if (res.status === 429) {
        throw new Error("GitHub pidió esperar un momento. Probá de nuevo en un minuto.");
      }
      if (res.status >= 500) {
        throw new Error("GitHub está teniendo problemas ahora (HTTP " + res.status + "). Probá de nuevo en un minuto.");
      }
      if (!res.ok) { throw new Error("No se pudo leer el contenido en GitHub (HTTP " + res.status + ")."); }
      return res.json();
    });
  }

  function obtenerPagina() {
    return apiGet("/repos/" + REPO + "/contents/" + ARCHIVO_PAGINA + "?ref=" + BRANCH)
      .then(function (info) {
        shaPagina = info.sha;
        var json = JSON.parse(textoDeB64(info.content));
        if (!json || !Array.isArray(json.secciones)) { throw new Error("FORMATO"); }
        return json;
      });
  }

  function obtenerSitio() {
    return apiGet("/repos/" + REPO + "/contents/" + ARCHIVO_SITIO + "?ref=" + BRANCH)
      .then(function (info) {
        shaSitio = info.sha;
        var json = JSON.parse(textoDeB64(info.content));
        if (!json || typeof json !== "object") { throw new Error("FORMATO"); }
        return json;
      });
  }

  /* Los clientes son un archivo propio (data/clientes.json). Puede que
     todavía no exista en el repo (si la sección es nueva): en ese caso se
     sigue con un documento vacío y se crea al publicar por primera vez. */
  function obtenerClientes() {
    return apiGet("/repos/" + REPO + "/contents/" + ARCHIVO_CLIENTES + "?ref=" + BRANCH)
      .then(function (info) {
        shaClientes = info.sha;
        var json = JSON.parse(textoDeB64(info.content));
        if (!json || typeof json !== "object") { throw new Error("FORMATO"); }
        return json;
      })
      .catch(function (err) {
        if (String(err.message).indexOf("HTTP 404") !== -1) {
          shaClientes = "";
          return { pagina: {}, historias: [] };
        }
        throw err;
      });
  }

  /* PUT del archivo que reciba; sirve para pagina.json, sitio.json y
     clientes.json. Si el archivo todavía no existe (sha vacío), el campo
     sha no se manda: así GitHub lo crea en lugar de rechazar el cambio. */
  function guardarArchivo(ruta, shaActual, jsonDoc, mensaje) {
    var cuerpo = JSON.stringify(jsonDoc, null, 2) + "\n";
    var payload = {
      message: mensaje,
      content: b64DeTexto(cuerpo),
      branch: BRANCH
    };
    if (shaActual) { payload.sha = shaActual; }
    var opciones = {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    };
    var url = ESTADO + "/repos/" + REPO + "/contents/" + ruta;
    var pedir = window.BQRed
      ? window.BQRed.pedir(url, opciones, { intentos: 1, tiempo: 45000 })
      : fetch(url, opciones);
    return pedir.then(function (res) {
      if (res.status === 409 || res.status === 422) { throw new Error("CONFLICTO"); }
      if (res.status === 401) { throw new Error("TOKEN_INVALIDO"); }
      if (res.status === 403) {
        var restante = res.headers && res.headers.get ? res.headers.get("x-ratelimit-remaining") : null;
        if (restante === "0") {
          throw new Error("GitHub limitó los pedidos por un rato. Esperá unos minutos y probá de nuevo.");
        }
        throw new Error("Tu cuenta no tiene permiso para publicar en este repositorio.");
      }
      if (res.status === 429) {
        throw new Error("GitHub pidió esperar un momento antes de publicar. Probá de nuevo en un minuto.");
      }
      if (res.status >= 500) {
        throw new Error("GitHub está teniendo problemas ahora (HTTP " + res.status + "). Probá de nuevo en un minuto.");
      }
      if (!res.ok) { throw new Error("No se pudo publicar en GitHub (HTTP " + res.status + ")."); }
      return res.json();
    }).then(function (info) {
      return info;
    });
  }

  function guardarPagina(jsonDoc, mensaje) {
    return guardarArchivo(ARCHIVO_PAGINA, shaPagina, jsonDoc, mensaje)
      .then(function (info) {
        if (info.content && info.content.sha) { shaPagina = info.content.sha; }
        return info;
      });
  }

  function guardarSitio(jsonDoc, mensaje) {
    return guardarArchivo(ARCHIVO_SITIO, shaSitio, jsonDoc, mensaje)
      .then(function (info) {
        if (info.content && info.content.sha) { shaSitio = info.content.sha; }
        return info;
      });
  }

  /* Si el archivo de clientes todavía no existe, se sube sin sha: GitHub
     lo crea. El error 409/422 se transforma en CONFLICTO (igual que el
     resto de los archivos) para que nunca se pise nada a ciegas. */
  function guardarClientes(jsonDoc, mensaje) {
    return guardarArchivo(ARCHIVO_CLIENTES, shaClientes, jsonDoc, mensaje)
      .then(function (info) {
        if (info.content && info.content.sha) { shaClientes = info.content.sha; }
        return info;
      });
  }

  /* -------------------------------- Auth -------------------------------- */
  function tokenValidoSeparado() { return sessionStorage.getItem(CLAVE_TOKEN) || ""; }

  function capturarTokenDelHash() {
    /* El Worker redirige a esta página con el token en el fragmento (#).
       Nunca viaja por la red hacia un servidor: queda solo en el navegador. */
    var m = location.hash.match(/access_token=([^&]+)/);
    if (m) {
      sessionStorage.setItem(CLAVE_TOKEN, decodeURIComponent(m[1]));
      limpiarHash();
      return true;
    }
    var err = location.hash.match(/error=([^&]+)/);
    if (err) {
      limpiarHash();
      mostrarErrorAuth("El ingreso falló: " + decodeURIComponent(err[1]).replace(/[_]/g, " ") +
        ". Probá de nuevo o usá un token personal.");
      return false;
    }
    return false;
  }

  function limpiarHash() {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e2) {}
  }

  function mostrarErrorAuth(texto) {
    var caja = $("#auth-error");
    caja.textContent = texto;
    caja.hidden = false;
  }

  function ocultarErrorAuth() {
    var caja = $("#auth-error");
    if (caja) { caja.hidden = true; caja.textContent = ""; }
  }

  function marcarBotonEntrando(boton, texto) {
    if (!boton) { return; }
    if (!boton.hasAttribute("data-bq-texto")) {
      boton.setAttribute("data-bq-texto", boton.textContent);
    }
    boton.disabled = true;
    boton.setAttribute("aria-busy", "true");
    boton.textContent = texto;
  }

  /* Devuelve los botones de ingreso a su estado normal: el script temprano
     del <head> pudo haberlos marcado antes de que cargara este archivo. */
  function reiniciarBotonesAuth() {
    var login = $("#boton-login");
    if (login) {
      login.disabled = false;
      login.removeAttribute("aria-busy");
      login.textContent = login.getAttribute("data-bq-texto") || "Entrar con usuario y contraseña";
      login.removeAttribute("data-bq-texto");
    }
    var conToken = $("#boton-token");
    if (conToken) {
      conToken.disabled = false;
      conToken.removeAttribute("aria-busy");
      conToken.textContent = conToken.getAttribute("data-bq-texto") || "Entrar";
      conToken.removeAttribute("data-bq-texto");
    }
  }

  function iniciarLogin() {
    ocultarErrorAuth();
    marcarBotonEntrando($("#boton-login"), "Entrando…");
    var dominio = location.hostname;
    var url = WORKER_BASE + "/auth?provider=password&site_id=" + encodeURIComponent(dominio) +
      "&client=editor&redirect=" + encodeURIComponent(location.href);
    /* Navegación en la misma pestaña: sin bloqueos de ventanas emergentes.
       Guardamos que venimos del login para restaurar la vista al volver. */
    try { sessionStorage.setItem("BQ_LOGIN", "1"); } catch (e2) {}
    location.href = url;
  }

  function iniciarLoginConToken() {
    ocultarErrorAuth();
    var valor = $("#campo-token").value.trim();
    if (!valor) {
      reiniciarBotonesAuth();
      mostrarErrorAuth("Pegá un token de acceso para entrar.");
      return;
    }
    /* Se valida contra GitHub antes de guardarlo en la pestaña: así un
       token equivocado o una caída de red no dejan una sesión falsa. */
    tokenEnPrueba = valor;
    marcarBotonEntrando($("#boton-token"), "Entrando…");
    cargarEditor();
  }

  /* ------------------------------- Vistas ------------------------------- */
  function mostrarVista(nombre) {
    ["vista-auth", "vista-carga", "vista-editor"].forEach(function (id) {
      document.getElementById(id).hidden = id !== nombre;
    });
    if (nombre === "vista-auth") { reiniciarBotonesAuth(); }
  }

  /* ------------------------- Carga del contenido ------------------------ */
  /* ------------ Migración de datos viejos (borradores) ----------------- */
  /* Los modelos guardados antes del catálogo por categorías tienen otra
     forma: tarjetas sin "id", productos con "mascotas" como texto y
     "etiqueta" en vez de "categorias", y sin "categoriasProducto".
     Si el panel los usa tal cual, partes del formulario no se dibujan
     (p. ej. el bloque «Categorías de producto») y publicar pisaría el
     catálogo nuevo. Esta migración idempotente los adapta al formato
     actual: los datos ya migrados quedan igual. */
  function normalizarTexto(v) {
    return String(v == null ? "" : v).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function idUnicoDe(base, usados) {
    var id = base || "categoria";
    var candidato = id;
    var n = 2;
    while (usados[candidato]) { candidato = id + "-" + n; n += 1; }
    usados[candidato] = true;
    return candidato;
  }

  function migrarDatos(modelo) {
    if (!modelo || !Array.isArray(modelo.secciones)) { return modelo; }
    /* 1) Tarjetas de categorías (mascotas) con id estable. */
    var idsTarjetas = {};
    modelo.secciones.forEach(function (s) {
      if (s && s.tipo === "categorias" && Array.isArray(s.tarjetas)) {
        s.tarjetas.forEach(function (t) {
          if (t && typeof t === "object") {
            if (!t.id) { t.id = normalizarTexto(t.titulo); }
            t.id = idUnicoDe(String(t.id), idsTarjetas);
          }
        });
      }
    });

    /* 2) Sección de productos: filtros, buscador y lista administrable. */
    /* Los ids de producto son globales: el carrito indexa todo el catálogo
       por id, así que una colisión entre secciones fusionaría productos. */
    var idsProductos = {};
    var CATEGORIAS_BASE = [
      { id: "alimentos", titulo: "Alimentos" },
      { id: "descanso", titulo: "Descanso" },
      { id: "transporte", titulo: "Transporte" },
      { id: "accesorios", titulo: "Accesorios" },
      { id: "juguetes", titulo: "Juguetes" }
    ];
    modelo.secciones.forEach(function (s) {
      if (!s || s.tipo !== "productos") { return; }
      if (typeof s.mostrarFiltros !== "boolean") { s.mostrarFiltros = true; }
      if (typeof s.buscador !== "boolean") { s.buscador = true; }
      /* Solo se crean las categorías base si la propiedad no existe. Una
         lista vacía es una decisión del administrador y debe respetarse. */
      if (!Array.isArray(s.categoriasProducto)) {
        s.categoriasProducto = CATEGORIAS_BASE.map(function (c) {
          return { id: c.id, titulo: c.titulo };
        });
      }
      var idsCats = {};
      s.categoriasProducto.forEach(function (c) {
        if (c && typeof c === "object") {
          if (!c.id) { c.id = normalizarTexto(c.titulo); }
          c.id = idUnicoDe(String(c.id), idsCats);
        }
      });
      var buscarCategoria = function (titulo) {
        var clave = normalizarTexto(titulo);
        for (var i = 0; i < s.categoriasProducto.length; i++) {
          if (s.categoriasProducto[i].id === clave) { return s.categoriasProducto[i].id; }
        }
        for (var j = 0; j < s.categoriasProducto.length; j++) {
          if (normalizarTexto(s.categoriasProducto[j].titulo) === clave) {
            return s.categoriasProducto[j].id;
          }
        }
        return null;
      };

      /* 3) Productos: mascotas como lista de ids, categorías como lista,
         destacado por defecto, y la vieja "etiqueta" se convierte en
         categoría (si era una etiqueta nueva, se crea en la lista). */
      if (!Array.isArray(s.productos)) { s.productos = []; }
      s.productos.forEach(function (p) {
        if (!p || typeof p !== "object") { return; }

        /* Identificador permanente del producto. El carrito y el pedido de
           WhatsApp lo usan para reconocer el producto aunque el nombre,
           el precio o el lugar en la lista cambien. No se toca una vez
           asignado (si el producto ya tiene id, se respeta). */
        if (!p.id) {
          p.id = idUnicoDe(normalizarTexto(p.titulo) || "producto", idsProductos);
        } else {
          /* Se respeta el id existente salvo que otro producto ya lo
             use; en ese caso se agrega un sufijo para evitar la colisión. */
          p.id = idUnicoDe(String(p.id), idsProductos);
        }

        /* Presentación (formato, peso, tamaño…): campo opcional que el
           carrito muestra en el pedido. Si no está, queda vacío. */
        if (typeof p.presentacion !== "string") { p.presentacion = ""; }

        if (typeof p.mascotas === "string") {
          var tokens = p.mascotas.split(/[\s,;]+/).filter(Boolean);
          p.mascotas = tokens.map(function (tok) {
            var clave = normalizarTexto(tok);
            var encontrado = null;
            modelo.secciones.forEach(function (cs) {
              if (encontrado || !cs || cs.tipo !== "categorias" || !Array.isArray(cs.tarjetas)) { return; }
              cs.tarjetas.forEach(function (t) {
                if (encontrado || !t) { return; }
                if (String(t.id).indexOf(clave) === 0 ||
                    normalizarTexto(t.titulo).indexOf(clave) === 0) {
                  encontrado = t.id;
                }
              });
            });
            return encontrado || clave;
          });
        } else if (!Array.isArray(p.mascotas)) {
          p.mascotas = [];
        }

        var etiquetaVieja = (typeof p.etiqueta === "string" && p.etiqueta.trim() !== "")
          ? p.etiqueta.trim() : "";
        if (etiquetaVieja) {
          var idCat = buscarCategoria(etiquetaVieja);
          if (!idCat) {
            idCat = idUnicoDe(normalizarTexto(etiquetaVieja), idsCats);
            s.categoriasProducto.push({ id: idCat, titulo: etiquetaVieja });
          }
          if (!Array.isArray(p.categorias)) { p.categorias = []; }
          if (p.categorias.indexOf(idCat) === -1) { p.categorias.push(idCat); }
        }
        if (!Array.isArray(p.categorias)) { p.categorias = []; }
        if (typeof p.destacado !== "boolean") { p.destacado = false; }
        if (Object.prototype.hasOwnProperty.call(p, "etiqueta")) { delete p.etiqueta; }
      });
    });

    return modelo;
  }

  /* Migración de data/sitio.json: el grupo «pedidos» (mensaje general de
     los pedidos por WhatsApp). Es idempotente: si ya existe, no se toca.
     Los demás datos del local quedan intactos. */
  var PEDIDO_INTRO_POR_DEFECTO = "Hola, quiero realizar el siguiente pedido:";
  var PEDIDO_CIERRE_POR_DEFECTO = "¿Me confirmás disponibilidad, precio final y forma de entrega? Gracias.";

  function migrarSitio(modelo) {
    if (!modelo || typeof modelo !== "object") { return modelo; }
    if (!modelo.pedidos || typeof modelo.pedidos !== "object") {
      modelo.pedidos = {};
    }
    if (typeof modelo.pedidos.mensajeIntro !== "string") {
      modelo.pedidos.mensajeIntro = PEDIDO_INTRO_POR_DEFECTO;
    }
    if (typeof modelo.pedidos.mensajeCierre !== "string") {
      modelo.pedidos.mensajeCierre = PEDIDO_CIERRE_POR_DEFECTO;
    }
    return modelo;
  }

  /* Migración de data/clientes.json: completa los campos que el panel y
     la web necesitan, sin tocar el contenido que el cliente ya cargó.
     Es idempotente: si los datos ya están bien, quedan igual. */
  function migrarClientes(modelo) {
    if (!modelo || typeof modelo !== "object") { modelo = {}; }
    if (!modelo.pagina || typeof modelo.pagina !== "object") { modelo.pagina = {}; }
    var p = modelo.pagina;
    if (typeof p.eyebrow !== "string") { p.eyebrow = "Historias que nos mueven"; }
    if (typeof p.titulo !== "string") { p.titulo = "Nuestros clientes"; }
    if (typeof p.intro !== "string") { p.intro = "Personas y mascotas que confiaron en nosotros."; }
    /* La página ya no tiene botón ni filtros (se muestran como trayectoria):
       se limpian esas claves viejas para no dejar configuración muerta. */
    delete p.ctaTexto;
    delete p.ctaEnlace;
    delete p.filtros;

    if (!Array.isArray(modelo.historias)) { modelo.historias = []; }
    var ids = {};
    modelo.historias.forEach(function (h) {
      if (!h || typeof h !== "object") { return; }
      if (!h.id) { h.id = "historia-" + normalizarTexto(h.nombre || "cliente"); }
      h.id = idUnicoDe(String(h.id), ids);
      if (typeof h.nombre !== "string") { h.nombre = ""; }
      if (typeof h.mascota !== "string") { h.mascota = ""; }
      if (typeof h.tipoMascota !== "string") { h.tipoMascota = "perro"; }
      if (typeof h.foto !== "string") { h.foto = ""; }
      if (typeof h.alt !== "string") { h.alt = ""; }
      if (typeof h.testimonio !== "string") { h.testimonio = ""; }
      if (typeof h.fechaConsentimiento !== "string") { h.fechaConsentimiento = ""; }
      if (typeof h.origenConsentimiento !== "string") { h.origenConsentimiento = ""; }
      if (typeof h.fecha !== "string") { h.fecha = ""; }
      if (typeof h.consentimiento !== "boolean") { h.consentimiento = false; }
      if (typeof h.visible !== "boolean") { h.visible = false; }
      if (typeof h.destacada !== "boolean") { h.destacada = false; }
      var estado = String(h.estado || "").trim().toLowerCase();
      if (["borrador", "pendiente", "aprobada"].indexOf(estado) === -1) { estado = "pendiente"; }
      h.estado = estado;
      if (!Array.isArray(h.productos)) { h.productos = []; }
      h.productos = h.productos.filter(function (x) { return x && typeof x === "object"; })
        .map(function (x) {
          return {
            id: String(x.id || ""),
            titulo: String(x.titulo || "")
          };
        });
    });
    return modelo;
  }

  /* Modo local (localhost): lee data/*.json de esta misma carpeta,
     sin Worker ni token. Sirve para ver el panel y probar ediciones
     sin credenciales; publicar queda deshabilitado. */
  function cargarEditorLocal() {
    secuenciaCarga += 1;
    mostrarVista("vista-carga");
    $("#boton-carga-reintentar").hidden = true;
    $("#carga-texto").textContent = "Cargando el contenido local…";

    var pedirLocal = function (ruta) {
      var pedir = window.BQRed && window.BQRed.pedir
        ? pedirEnLocal("../" + ruta, { cache: "no-store" }, {
            intentos: 3, tiempo: 12000, reintentarRespuesta: true
          })
        : fetch("../" + ruta, { cache: "no-store" });
      return pedir.then(function (res) {
        if (!res.ok) { throw new Error("El servidor local respondió con error (HTTP " + res.status + ") al leer " + ruta + "."); }
        return res.json();
      });
    };

    Promise.all([
      pedirLocal(ARCHIVO_PAGINA),
      pedirLocal(ARCHIVO_SITIO),
      pedirLocal(ARCHIVO_CLIENTES).catch(function () { return { pagina: {}, historias: [] }; })
    ])
      .then(function (paginaSitio) {
        datos = migrarDatos(paginaSitio[0]);
        datosSitio = migrarSitio(paginaSitio[1]);
        datosClientes = migrarClientes(paginaSitio[2]);

        historial = [];
        punteroHistorial = -1;
        instantaneaPublicada = instantaneaActual();

        /* El borrador local (si quedó alguno) se restaura igual que
           en el modo publicado. */
        var crudo = localStorage.getItem(CLAVE_BORRADOR);
        if (crudo) {
          try {
            var guardado = JSON.parse(crudo);
            if (guardado && Array.isArray(guardado.secciones)) { datos = guardado; }
          } catch (e2) { localStorage.removeItem(CLAVE_BORRADOR); }
        }
        var crudoSitio = localStorage.getItem(CLAVE_BORRADOR_SITIO);
        if (crudoSitio) {
          try {
            var guardadoSitio = JSON.parse(crudoSitio);
            if (guardadoSitio && typeof guardadoSitio === "object") { datosSitio = migrarSitio(guardadoSitio); }
          } catch (e2) { localStorage.removeItem(CLAVE_BORRADOR_SITIO); }
        }
        var crudoClientes = localStorage.getItem(CLAVE_BORRADOR_CLIENTES);
        if (crudoClientes) {
          try {
            var guardadoClientes = JSON.parse(crudoClientes);
            if (guardadoClientes && typeof guardadoClientes === "object") {
              datosClientes = migrarClientes(guardadoClientes);
            }
          } catch (e2) { localStorage.removeItem(CLAVE_BORRADOR_CLIENTES); }
        }

        /* Si el borrador era de antes de las categorías, se adapta al
           formato actual para que el bloque y las casillas aparezcan.
           Como difiere de lo publicado, queda marcado como borrador:
           el usuario lo revisa antes de publicar. */
        datos = migrarDatos(datos);
        sincronizarSimuladorCarrito();

        compararConPublicado();
        capturarHistorial(true);
        seccionAbierta = -1;
        actualizarEstadoCambios();
        armarPlantillas();
        renderLista();
        actualizarModoPanel();
        configurarPanelClientes();
        arrancarVistaPrevia();
        actualizarLogoPanel();
        /* Si la pestaña de datos está abierta, se repinta: al descartar
           los cambios el formulario mostraba los valores viejos. */
        if (pestanaActual === "sitio") { reconstruirFormSitio(); }

        var cuenta = $("#estado-cuenta");
        cuenta.textContent = "Modo local (sin publicar)";
        cuenta.hidden = false;

        /* En local el botón guarda en esta carpeta (no publica en
           GitHub): así las ediciones se ven en la web local. */
        var botonPublicar = $("#boton-publicar");
        botonPublicar.textContent = "Guardar en esta carpeta";
        botonPublicar.title = "Guarda los cambios en los archivos de esta carpeta (la web local los muestra al recargar). Para publicar en internet usá el panel del dominio publicado.";

        mostrarVista("vista-editor");
        toast("Modo local: estás viendo los datos de esta carpeta. Para publicar, usá el panel en el dominio publicado.", "ok", 6000);
      })
      .catch(function (err) {
        mostrarVista("vista-carga");
        $("#carga-texto").textContent = window.BQRed && window.BQRed.esRed(err)
          ? err.message
          : "No se pudo cargar el contenido local (" + err.message + ").";
        $("#boton-carga-reintentar").hidden = false;
      });
  }

  function cargarEditor() {
    var miSecuencia = ++secuenciaCarga;
    token = tokenEnPrueba || sessionStorage.getItem(CLAVE_TOKEN) || "";
    if (!token && MODO_LOCAL) { cargarEditorLocal(); return; }
    if (!token) { mostrarVista("vista-auth"); return; }
    mostrarVista("vista-carga");
    $("#boton-carga-reintentar").hidden = true;
    $("#carga-texto").textContent = "Cargando el contenido…";

    /* Si la red o la API quedan colgadas, que el usuario lo sepa en
       vez de mirar la pantalla en blanco: a los 15 s aparece el
       aviso y el botón de reintento. */
    var timerCarga = window.setTimeout(function () {
      if (!document.getElementById("vista-carga").hidden) {
        $("#carga-texto").textContent = "Está tardando más de lo normal… Revisá tu conexión e intentá de nuevo.";
        $("#boton-carga-reintentar").hidden = false;
      }
    }, 15000);

    /* Verificar permiso: solo la cuenta con acceso de ESCRITURA al repo
       puede entrar. Otras cuentas GitHub ven "no autorizado" y no
       pueden ni ver el contenido del sitio. */
    Promise.all([
      apiGet("/user"),
      apiGet("/repos/" + REPO)
    ]).then(function (resultados) {
      if (miSecuencia !== secuenciaCarga) { return; }
      var yo = resultados[0];
      var repo = resultados[1];

      if (!repo.permissions || !repo.permissions.push) {
        tokenEnPrueba = "";
        sessionStorage.removeItem(CLAVE_TOKEN);
        token = "";
        mostrarVista("vista-auth");
        mostrarErrorAuth("La cuenta @" + (yo.login || "?") +
          " no tiene permiso para editar este sitio. Iniciá sesión con la cuenta del negocio.");
        return;
      }

      /* El token recién pegado ya pasó las dos comprobaciones: recién
         ahora se guarda en la pestaña (si el navegador lo permite). */
      if (tokenEnPrueba) {
        try {
          sessionStorage.setItem(CLAVE_TOKEN, tokenEnPrueba);
        } catch (e3) {
          tokenEnPrueba = "";
          token = "";
          mostrarVista("vista-auth");
          mostrarErrorAuth("No se pudo guardar el token en este navegador. Habilitá el almacenamiento de la pestaña e intentá de nuevo.");
          return;
        }
        tokenEnPrueba = "";
      }

      var cuenta = $("#estado-cuenta");
      cuenta.textContent = yo.login ? "@" + yo.login : "";
      cuenta.hidden = false;

      return Promise.all([obtenerPagina(), obtenerSitio(), obtenerClientes()]).then(function (paginaSitio) {
        if (miSecuencia !== secuenciaCarga) { return; }
        datos = migrarDatos(paginaSitio[0]);
        datosSitio = migrarSitio(paginaSitio[1]);
        datosClientes = migrarClientes(paginaSitio[2]);
        sincronizarSimuladorCarrito();

        /* Base del historial y del chip: el estado tal cual está en GitHub */
        historial = [];
        punteroHistorial = -1;
        instantaneaPublicada = instantaneaActual();

        /* Borrador de una sesión anterior: NO se aplica en silencio.
           Si difiere de lo publicado, se pregunta antes: así un
           borrador viejo nunca pisa el catálogo nuevo sin aviso. */
        var borradorPendiente = null;
        var borradorSitioPendiente = null;
        var borradorClientesPendiente = null;
        var crudo = localStorage.getItem(CLAVE_BORRADOR);
        if (crudo) {
          try {
            var guardado = JSON.parse(crudo);
            if (guardado && Array.isArray(guardado.secciones)) {
              borradorPendiente = migrarDatos(guardado);
            }
          } catch (e2) { localStorage.removeItem(CLAVE_BORRADOR); }
        }
        var crudoSitio = localStorage.getItem(CLAVE_BORRADOR_SITIO);
        if (crudoSitio) {
          try {
            var guardadoSitio = JSON.parse(crudoSitio);
            if (guardadoSitio && typeof guardadoSitio === "object") {
              borradorSitioPendiente = migrarSitio(guardadoSitio);
            }
          } catch (e2) { localStorage.removeItem(CLAVE_BORRADOR_SITIO); }
        }
        var crudoClientes = localStorage.getItem(CLAVE_BORRADOR_CLIENTES);
        if (crudoClientes) {
          try {
            var guardadoClientes = JSON.parse(crudoClientes);
            if (guardadoClientes && typeof guardadoClientes === "object") {
              borradorClientesPendiente = migrarClientes(guardadoClientes);
            }
          } catch (e2) { localStorage.removeItem(CLAVE_BORRADOR_CLIENTES); }
        }

        var difierePagina = borradorPendiente !== null &&
          JSON.stringify(borradorPendiente) !== JSON.stringify(datos);
        var difiereSitio = borradorSitioPendiente !== null &&
          JSON.stringify(borradorSitioPendiente) !== JSON.stringify(datosSitio);
        var difiereClientes = borradorClientesPendiente !== null &&
          JSON.stringify(borradorClientesPendiente) !== JSON.stringify(datosClientes);
        var hayBorradorDistinto = difierePagina || difiereSitio || difiereClientes;

        var aplicarBorrador = function () {
          if (borradorPendiente) { datos = borradorPendiente; }
          if (borradorSitioPendiente) { datosSitio = borradorSitioPendiente; }
          if (borradorClientesPendiente) { datosClientes = borradorClientesPendiente; }
        };

        /* El chip refleja la diferencia real con lo publicado */
        compararConPublicado();

        if (hayBorradorDistinto) {
          /* Se entra con lo PUBLICADO y se pregunta: nunca se pisa en silencio */
          mostrarVista("vista-editor");
          /* Cancelar = descartar el borrador (se borra del navegador) */
          var bNo = $("#modal-confirmar-no");
          if (bNo) {
            bNo.addEventListener("click", function descartar() {
              bNo.removeEventListener("click", descartar);
              localStorage.removeItem(CLAVE_BORRADOR);
              localStorage.removeItem(CLAVE_BORRADOR_SITIO);
              localStorage.removeItem(CLAVE_BORRADOR_CLIENTES);
              toast("Borrador descartado: se usa lo publicado.", "ok");
            }, { once: true });
          }
          pedirConfirmacion(
            "Hay un borrador sin publicar de una sesión anterior y difiere de lo publicado. " +
            "Aceptar: cargar tu borrador. Cancelar: descartar el borrador y usar lo publicado.",
            function () {
              aplicarBorrador();
              sincronizarSimuladorCarrito();
              compararConPublicado();
              capturarHistorial(true);
              actualizarEstadoCambios();
              armarPlantillas();
              renderLista();
              actualizarModoPanel();
              configurarPanelClientes();
              actualizarLogoPanel();
              programarRerender();
              toast("Se cargó tu borrador pendiente de publicar.", "ok");
            }
          );
        } else if (borradorPendiente || borradorSitioPendiente || borradorClientesPendiente) {
          /* Borrador idéntico a lo publicado: no hace ruido */
          localStorage.removeItem(CLAVE_BORRADOR);
          localStorage.removeItem(CLAVE_BORRADOR_SITIO);
          localStorage.removeItem(CLAVE_BORRADOR_CLIENTES);
        }

        capturarHistorial(true);
        seccionAbierta = -1;
        actualizarEstadoCambios();
        armarPlantillas();
        renderLista();
        actualizarModoPanel();
        configurarPanelClientes();
        arrancarVistaPrevia();
        actualizarLogoPanel();
        if (pestanaActual === "sitio") { reconstruirFormSitio(); }
        window.clearTimeout(timerCarga);
        mostrarVista("vista-editor");
      });
    }).catch(function (err) {
      window.clearTimeout(timerCarga);
      if (miSecuencia !== secuenciaCarga) { return; }
      if (String(err.message).indexOf("TOKEN_INVALIDO") !== -1) {
        tokenEnPrueba = "";
        sessionStorage.removeItem(CLAVE_TOKEN);
        token = "";
        mostrarVista("vista-auth");
        mostrarErrorAuth("La sesión venció o el token no es válido. Volvé a iniciar sesión.");
        return;
      }
      /* Token recién pegado que no se pudo validar (red o GitHub): no se
         guarda nada y se vuelve al formulario con el aviso a la vista. */
      if (tokenEnPrueba) {
        tokenEnPrueba = "";
        token = "";
        mostrarVista("vista-auth");
        mostrarErrorAuth(window.BQRed && window.BQRed.esRed(err)
          ? err.message
          : "No se pudo validar el token: " + err.message);
        return;
      }
      mostrarVista("vista-carga");
      $("#carga-texto").textContent = window.BQRed && window.BQRed.esRed(err)
        ? err.message
        : "No se pudo cargar el contenido (" + err.message + ").";
      $("#boton-carga-reintentar").hidden = false;
    });
  }

  /* -------------------------- Lista de secciones ------------------------ */
  function etiquetaDe(seccion) {
    var tipo = ETIQUETAS[seccion.tipo] ? seccion.tipo : null;
    var nombre = tipo ? ETIQUETAS[tipo] : "Sección desconocida";
    return nombre;
  }

  function renderLista() {
    var lista = $("#lista-secciones");
    lista.innerHTML = "";
    datos.secciones.forEach(function (seccion, indice) {
      lista.appendChild(itemSeccion(seccion, indice));
    });
    /* La selección sobrevive a re-renderizaciones de la lista */
    if (seccionAbierta >= 0) {
      if (seccionAbierta < datos.secciones.length) {
        var liSel = document.querySelector('.item-seccion[data-indice="' + seccionAbierta + '"]');
        if (liSel) { liSel.classList.add("is-seleccionada"); }
        if (modoPanel === "texto") { actualizarFormularioActual(); }
      } else {
        seccionAbierta = -1;
        cerrarFormularioSeccion();
      }
    }
  }

  function itemSeccion(seccion, indice) {
    var li = document.createElement("li");
    li.className = "item-seccion";
    li.draggable = true;
    li.setAttribute("data-indice", String(indice));
    li.setAttribute("data-tipo", seccion.tipo || "");
    if (seccion.oculto) { li.classList.add("is-oculta"); }

    var oculta = !!seccion.oculto;
    var sub = "id: " + (seccion.id || "(sin ancla)") + (oculta ? " · oculta" : "");

    li.innerHTML =
      '<button class="tirador" type="button" aria-label="Arrastrar para reordenar ' + ea(etiquetaDe(seccion)) + '">' + SVG_TIRADOR + '</button>' +
      '<span class="item-ico" aria-hidden="true">' + (ICONOS[seccion.tipo] || "") + "</span>" +
      '<span class="item-texto"><strong>' + e(etiquetaDe(seccion)) + "</strong><small>" + e(sub) + "</small></span>" +
      '<span class="item-acciones">' +
      '<button type="button" class="btn-icono" data-accion="subir" aria-label="Subir" ' + (indice === 0 ? "disabled" : "") + ">" + SVG_ARRIBA + "</button>" +
      '<button type="button" class="btn-icono" data-accion="bajar" aria-label="Bajar" ' + (indice === datos.secciones.length - 1 ? "disabled" : "") + ">" + SVG_ABAJO + "</button>" +
      '<button type="button" class="btn-icono" data-accion="ocultar" aria-label="' + (oculta ? "Mostrar" : "Ocultar") + '" title="' + (oculta ? "Mostrar en la web" : "Ocultar de la web") + '">' + (oculta ? SVG_OJO_CORTADO : SVG_OJO) + "</button>" +
      '<button type="button" class="btn-icono" data-accion="duplicar" aria-label="Duplicar">' + SVG_COPIA + "</button>" +
      '<button type="button" class="btn-icono is-peligro" data-accion="eliminar" aria-label="Eliminar">' + SVG_PAPELERA + "</button>" +
      "</span>";

    /* Clic en el cuerpo (no en los botones) → selecciona la sección y la
        resalta en la vista previa. La edición se hace directo en la vista
        (clic en el texto) o con el modo «Editar». */
    li.addEventListener("click", function (evento) {
      if (evento.target.closest("button")) { return; }
      seleccionarSeccion(indice);
    });

    /* Acciones de la fila */
    li.addEventListener("click", function (evento) {
      var boton = evento.target.closest("button[data-accion]");
      if (!boton) { return; }
      var accion = boton.getAttribute("data-accion");
      if (accion === "subir") { mover(indice, -1); }
      if (accion === "bajar") { mover(indice, 1); }
      if (accion === "ocultar") { alternarOcultar(seccion); }
      if (accion === "duplicar") { duplicar(indice, seccion); }
      if (accion === "eliminar") {
        pedirConfirmacion(
          "¿Eliminar la sección «" + etiquetaDe(seccion) + "»? El cambio se aplica cuando publiques.",
          function () { eliminar(indice); }
        );
      }
    });

    /* Reordenar arrastrando (más botones ↑ ↓ como alternativa accesible) */
    li.addEventListener("dragstart", function (evento) {
      evento.dataTransfer.setData("text/plain", String(indice));
      evento.dataTransfer.effectAllowed = "move";
      li.classList.add("is-drag");
    });
    li.addEventListener("dragend", function () {
      li.classList.remove("is-drag");
      $$(".item-seccion").forEach(function (otro) { otro.classList.remove("is-insercion"); });
    });
    li.addEventListener("dragover", function (evento) {
      evento.preventDefault();
      evento.dataTransfer.dropEffect = "move";
      var rec = li.getBoundingClientRect();
      var antes = evento.clientY < rec.top + rec.height / 2;
      li.classList.toggle("is-insercion", antes);
    });
    li.addEventListener("dragleave", function () { li.classList.remove("is-insercion"); });
    li.addEventListener("drop", function (evento) {
      evento.preventDefault();
      var desde = parseInt(evento.dataTransfer.getData("text/plain"), 10);
      li.classList.remove("is-insercion");
      if (isNaN(desde) || desde === indice) { return; }
      /* La posición de reemplazo depende si va antes o después del destino */
      var rec = li.getBoundingClientRect();
      var hacia = evento.clientY < rec.top + rec.height / 2 ? indice : indice + 1;
      if (desde < hacia) { hacia -= 1; }
      reordenar(desde, hacia);
    });

    return li;
  }

  /* ------------------------- Acciones de la lista ----------------------- */
  /* Estado central de cambios: chip + botones + borradores locales.
     Un cambio en la portada o en los datos del local deja todo “sucio”. */
  var timerBorrador = 0;

  /* El borrador se escribe con retardo: antes se serializaba y guardaba
     el modelo entero en CADA tecla, y eso trababa el panel (el texto
     largo se escribía a tirones). */
  function guardarBorradores() {
    window.clearTimeout(timerBorrador);
    timerBorrador = 0;
    try {
      if (borrador) { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(datos)); }
      else { localStorage.removeItem(CLAVE_BORRADOR); }
      if (borradorSitio) { localStorage.setItem(CLAVE_BORRADOR_SITIO, JSON.stringify(datosSitio)); }
      else { localStorage.removeItem(CLAVE_BORRADOR_SITIO); }
      if (borradorClientes) { localStorage.setItem(CLAVE_BORRADOR_CLIENTES, JSON.stringify(datosClientes)); }
      else { localStorage.removeItem(CLAVE_BORRADOR_CLIENTES); }
    } catch (e2) { /* modo privado: sin borrador persistente */ }
  }

  function actualizarEstadoCambios() {
    var sucio = borrador || borradorSitio || borradorClientes;
    $("#chip-cambios").hidden = !sucio;
    $("#boton-publicar").disabled = !sucio;
    $("#boton-descartar").disabled = !sucio;
    window.clearTimeout(timerBorrador);
    timerBorrador = window.setTimeout(guardarBorradores, 400);
  }

  function marcarCambios(sucio) {
    borrador = sucio;
    if (sucio) { capturarHistorial(); }
    actualizarEstadoCambios();
  }

  function marcarCambiosSitio(sucio) {
    borradorSitio = sucio;
    if (sucio) { capturarHistorial(); }
    actualizarEstadoCambios();
  }

  function marcarCambiosClientes(sucio) {
    borradorClientes = sucio;
    if (sucio) { capturarHistorial(); }
    actualizarEstadoCambios();
  }

  /* ---------------------- Historial: deshacer / rehacer ------------------ */
  /* Instantánea del modelo completo: pagina.json + sitio.json + clientes.json
     en un string. El separador \u0000 no puede aparecer en JSON, así es
     seguro. */
  function instantaneaActual() {
    return JSON.stringify(datos) + "\u0000" + JSON.stringify(datosSitio) + "\u0000" +
      JSON.stringify(datosClientes || { pagina: {}, historias: [] });
  }

  /* Recalcula los flags de borrador comparando con lo publicado (sirve
     después de deshacer: si volvés exactamente al estado publicado, el
     chip se apaga solo). */
  function compararConPublicado() {
    var base = instantaneaPublicada.split("\u0000");
    var actual = instantaneaActual().split("\u0000");
    borrador = actual[0] !== base[0];
    borradorSitio = actual[1] !== base[1];
    borradorClientes = (actual[2] || "") !== (base[2] || "");
  }

  /* Agrega una instantánea al historial. Con pausa corta para que una
     ráfaga de teclas no llene el historial de micro-estados. */
  function capturarHistorial(inmediato) {
    if (!datos || !datosSitio) { return; }
    var correr = function () {
      var snap = instantaneaActual();
      if (punteroHistorial >= 0 && historial[punteroHistorial] === snap) { return; }
      historial.splice(punteroHistorial + 1); /* corta la rama de rehacer */
      historial.push(snap);
      if (historial.length > HISTORIAL_MAX) { historial.shift(); }
      punteroHistorial = historial.length - 1;
      actualizarBotonesHistorial();
    };
    window.clearTimeout(timerCaptura);
    if (inmediato) { correr(); }
    else { timerCaptura = window.setTimeout(correr, 600); }
  }

  function actualizarBotonesHistorial() {
    var bDeshacer = $("#boton-deshacer");
    var bRehacer = $("#boton-rehacer");
    if (bDeshacer) { bDeshacer.disabled = punteroHistorial <= 0; }
    if (bRehacer) { bRehacer.disabled = punteroHistorial >= historial.length - 1; }
  }

  /* dirección: -1 deshacer · +1 rehacer */
  function restaurarHistorial(direccion) {
    var destino = punteroHistorial + direccion;
    if (!datos || !datosSitio || destino < 0 || destino >= historial.length) { return; }
    /* Si había una edición abierta en la vista, se cierra sin escribir:
       el re-render va a reemplazar ese DOM de todos modos. */
    if (window.BQInline) { BQInline.cancelar(); }
    /* La ficha de producto abierta apunta al modelo anterior: se cierra
       para que no siga mostrando fotos que la instantánea ya no tiene. */
    var fichaAbierta = $("#modal-item");
    if (fichaAbierta && !fichaAbierta.hidden && window.BQModales && window.BQModales.cerrar) {
      window.BQModales.cerrar(fichaAbierta);
    }
    punteroHistorial = destino;
    var partes = historial[punteroHistorial].split("\u0000");
    datos = JSON.parse(partes[0]);
    datosSitio = migrarSitio(JSON.parse(partes[1]));
    datosClientes = migrarClientes(partes[2] ? JSON.parse(partes[2]) : { pagina: {}, historias: [] });
    sincronizarSimuladorCarrito();

    /* La selección puede haber quedado fuera de rango */
    if (seccionAbierta >= datos.secciones.length) { seccionAbierta = -1; }

    compararConPublicado();
    renderLista();
    if (pestanaActual === "secciones" && modoPanel === "texto") { actualizarFormularioActual(); }
    if (pestanaActual === "sitio") { reconstruirFormSitio(); }
    if (pestanaActual === "clientes") { configurarPanelClientes(); }
    actualizarEstadoCambios();
    actualizarBotonesHistorial();
    programarRerender();
    toast(direccion < 0 ? "Cambio deshecho." : "Cambio rehecho.", "ok", 1500);
  }

  function mover(indice, delta) {
    var destino = indice + delta;
    if (destino < 0 || destino >= datos.secciones.length) { return; }
    reordenar(indice, destino);
  }

  function reordenar(desde, hacia) {
    var secciones = datos.secciones;
    var sacada = secciones.splice(desde, 1)[0];
    secciones.splice(hacia, 0, sacada);
    renderLista();
    marcarCambios(true);
    sincronizarSimuladorCarrito();
    programarRerender();
  }

  function alternarOcultar(seccion) {
    if (seccion.oculto) { delete seccion.oculto; }
    else { seccion.oculto = true; }
    renderLista();
    marcarCambios(true);
    sincronizarSimuladorCarrito();
    programarRerender();
  }

  function duplicar(indice, seccion) {
    var copia = clon(seccion);
    if (copia.id) { copia.id = unicaId(copia.id, datos.secciones); }
    if (copia.tipo === "productos" && Array.isArray(copia.productos)) {
      var usados = idsProductosUsados(datos.secciones);
      copia.productos.forEach(function (producto) {
        if (!producto) { return; }
        var base = (producto.id || "producto") + "-copia";
        producto.id = idProductoUnico(base, usados);
        usados[producto.id] = true;
      });
    }
    datos.secciones.splice(indice + 1, 0, copia);
    renderLista();
    marcarCambios(true);
    sincronizarSimuladorCarrito();
    programarRerender();
    toast("Sección duplicada. Modificá su contenido antes de publicar.", "ok");
  }

  function eliminar(indice) {
    datos.secciones.splice(indice, 1);
    renderLista();
    marcarCambios(true);
    sincronizarSimuladorCarrito();
    programarRerender();
  }

  /* ------------------------- Agregar sección ---------------------------- */
  function armarPlantillas() {
    var zona = $("#plantillas");
    zona.innerHTML = "";
    TIPOS.forEach(function (tipo) {
      var boton = document.createElement("button");
      boton.className = "plantilla";
      boton.type = "button";
      boton.innerHTML =
        '<span class="plantilla-ico" aria-hidden="true">' + ICONOS[tipo] + "</span>" +
        "<strong>" + e(ETIQUETAS[tipo]) + "</strong>" +
        "<small>" + e(DESCRIPCIONES[tipo]) + "</small>";
      boton.addEventListener("click", function () { agregarSeccion(tipo); });
      zona.appendChild(boton);
    });
  }

  function agregarSeccion(tipo) {
    var plantilla = clon(PLANTILLAS[tipo] || {});
    plantilla.id = unicaId(plantilla.id, datos.secciones);
    datos.secciones.push(plantilla);
    if (window.BQModales && window.BQModales.cerrar) { window.BQModales.cerrar($("#modal-agregar")); }
    else { $("#modal-agregar").hidden = true; }
    renderLista();
    marcarCambios(true);
    sincronizarSimuladorCarrito();
    programarRerender();
    toast("Se agrega al final: movela arrastrándola hasta su lugar.", "ok");
  }

  /* --------------------------- Vista previa ----------------------------- */
  function arrancarVistaPrevia() {
    var marco = $("#marco-vista");
    marco.src = ORIGEN_SITIO + "/?t=" + Date.now();
  }

  function irASeccion(seccion) {
    var marco = $("#marco-vista");
    var ventana = marco.contentWindow;
    if (!ventana || !ventana.document) { return; }
    var destino = null;
    if (seccion.id) { destino = ventana.document.getElementById(seccion.id); }
    if (!destino) {
      /* La vista previa saltea las secciones ocultas: alinear el índice
         contra la lista de visibles, no contra todas. */
      var visibles = (datos && datos.secciones ? datos.secciones : []).filter(function (s) {
        return !(s && s.oculto);
      });
      var iv = visibles.indexOf(seccion);
      var todas = ventana.document.querySelectorAll("main > section");
      destino = todas[iv] || null;
    }
    if (destino && destino.scrollIntoView) { destino.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }

  /* ------------------- Edición directa en la vista previa ---------------- */
  /* Escribe un valor en el modelo siguiendo una ruta: p. ej.
     ["botonPrincipal","texto"] dentro de una sección. */
  function escribirEn(obj, ruta, valor) {
    var actual = obj;
    for (var i = 0; i < ruta.length - 1; i++) { actual = actual[ruta[i]]; }
    actual[ruta[ruta.length - 1]] = valor;
  }

  function obtenerEn(obj, ruta) {
    var actual = obj;
    for (var i = 0; i < ruta.length; i++) { actual = actual[ruta[i]]; }
    return actual;
  }

  /* ------------------ Elección y aplicación de imágenes ----------------- */
  /* Abre el selector de imágenes y aplica el resultado en el campo del
     modelo indicado por ruta, completando srcset/sizes y medidas según
     el contexto (carrusel, tarjetas, producto, logo…). */
  function pedirImagen(destino, indice, ruta, opciones) {
    if (!window.BQMedia) { return; }
    var op = opciones || {};

    /* Escribe UNA imagen en el campo indicado (completando srcset y
       medidas según el contexto). */
    function aplicarUna(media, raiz) {
      escribirEn(raiz, ruta, media.imagen);
      var campo = ruta[ruta.length - 1];
      var contenedor = obtenerEn(raiz, ruta.slice(0, -1));
      if (op.conSrcset && media.srcset) {
        contenedor.srcset = media.srcset;
        contenedor.sizes = op.sizes || "(max-width: 860px) 100vw, 50vw";
      } else if (campo === "imagen") {
        /* Sin variante -900: limpiar restos para no mezclar tamaños */
        delete contenedor.srcset;
        delete contenedor.sizes;
      }
      if (op.dims && media.ancho) {
        contenedor[op.dims[0]] = media.ancho;
        contenedor[op.dims[1]] = media.alto;
      }
    }

    function terminar() {
      if (destino === 0) {
        marcarCambios(true);
        sincronizarSimuladorCarrito();
        if (modoPanel === "texto" && seccionAbierta === indice) { actualizarFormularioActual(); }
      } else {
        marcarCambiosSitio(true);
        sincronizarSimuladorCarrito();
        if (pestanaActual === "sitio") { reconstruirFormSitio(); }
      }
      programarRerender();
    }

    BQMedia.abrir({
      titulo: op.titulo || "Elegir imagen",
      tipo: op.tipo || "foto",
      conSrcset: !!op.conSrcset,
      alElegir: function (media) {
        var raiz = destino === 0 ? (datos && datos.secciones[indice]) : datosSitio;
        if (!raiz) { return; }
        aplicarUna(media, raiz);
        terminar();
      },
      /* Varias imágenes a la vez: la primera va al campo y el resto se
         agrega como ítems nuevos en la misma lista (p. ej. las fotos
         de un producto o los slides del carrusel). En un campo simple
         (logo, imagen suelta) solo se aplica la primera. */
      alElegirMultiple: function (medias) {
        var raiz = destino === 0 ? (datos && datos.secciones[indice]) : datosSitio;
        if (!raiz || !medias || !medias.length) { return; }
        aplicarUna(medias[0], raiz);
        if (medias.length > 1 && ruta.length >= 3) {
          var lista = obtenerEn(raiz, ruta.slice(0, -2));
          var itemActual = obtenerEn(raiz, ruta.slice(0, -1));
          if (Array.isArray(lista) && itemActual && typeof itemActual === "object") {
            for (var i = 1; i < medias.length; i++) {
              var copia = JSON.parse(JSON.stringify(itemActual));
              copia[ruta[ruta.length - 1]] = medias[i].imagen;
              if (op.conSrcset) {
                if (medias[i].srcset) {
                  copia.srcset = medias[i].srcset;
                  copia.sizes = op.sizes || "(max-width: 860px) 100vw, 50vw";
                } else {
                  delete copia.srcset;
                  delete copia.sizes;
                }
              }
              if (op.dims && medias[i].ancho) {
                copia[op.dims[0]] = medias[i].ancho;
                copia[op.dims[1]] = medias[i].alto;
              }
              lista.push(copia);
            }
          }
        }
        terminar();
      }
    });
  }

  /* Callbacks del formulario de la sección abierta */
  function alCambiarSeccionForm(esEstructural) {
    /* marcarCambios (y no "borrador = true") para que el cambio entre al
       historial de deshacer: si no, Ctrl+Z no lo revertía y el cliente
       perdía el texto sin aviso. */
    marcarCambios(true);
    sincronizarSimuladorCarrito();
    if (esEstructural) {
      actualizarFormularioActual();
    }
    /* También el texto se refleja en la vista previa: antes, al volver a
       "Vista previa" se veía el texto viejo y parecía que no se guardó. */
    programarRerender();
  }

  function alCambiarImagenSeccion(ruta, config) {
    pedirImagen(0, seccionAbierta, ruta, config);
  }

  /* Callbacks del formulario de datos del local */
  /* El logo de la barra del panel es el de la marca: si se cambia en
     «Datos del local → Marca», se ve al instante. */
  function actualizarLogoPanel() {
    var imagen = $("#logo-panel");
    if (!imagen) { return; }
    var marca = (datosSitio && datosSitio.marca) || null;
    var ruta = marca && marca.logo ? marca.logo : "";
    if (!ruta) { return; }
    try {
      imagen.src = new URL(ruta, location.origin).href;
    } catch (e) { /* ruta inválida: queda el logo del archivo */ }
  }

  function reconstruirFormSitio() {
    if (!datosSitio) { return; }
    actualizarLogoPanel();
    BQForm.construirSitio(datosSitio, $("#form-datos"), alCambiarSitioForm, alCambiarImagenSitio);
  }

  function alCambiarSitioForm(esEstructural) {
    /* Igual que en la portada: el cambio entra al historial de deshacer. */
    marcarCambiosSitio(true);
    sincronizarSimuladorCarrito();
    if (esEstructural) {
      reconstruirFormSitio();
    }
    /* La vista previa (encabezado, contacto y pie) se actualiza al instante:
       antes los datos del local se editaban a ciegas. */
    programarRerender();
  }

  function alCambiarImagenSitio(ruta, config) {
    pedirImagen(1, -1, ruta, config);
  }

  /* ---------------------- Pestaña de clientes (clientes.json) ----------- */
  /* Las historias de clientes se administran con un módulo aparte
     (admin/editor-clientes.js). Acá se le pasa el modelo, el catálogo
     (para elegir los productos relacionados) y los dos ganchos que
     necesita:
       · alCambiar: el cambio entra al borrador y al historial de deshacer
       · alElegirImagen: abre el selector de fotos (BQMedia) */
  function configurarPanelClientes() {
    if (!window.BQClientes) { return; }
    if (!datosClientes) { datosClientes = { pagina: {}, historias: [] }; }
    window.BQClientes.configurar(datosClientes, datos, {
      datosSitio: function () { return datosSitio; },
      alCambiar: function () {
        marcarCambiosClientes(true);
        /* La franja de la portada se actualiza al instante: si el cliente
           aprueba una historia, la ve aparecer en la vista previa. */
        programarRerender();
      },
      alElegirImagen: function (id) {
        if (!window.BQMedia) { return; }
        window.BQMedia.abrir({
          titulo: "Elegir foto del cliente",
          tipo: "foto",
          alElegir: function (media) {
            window.BQClientes.aplicarImagen(id, media);
          }
        });
      }
    });
    window.BQClientes.render();
    /* Si hay una historia abierta en el modal, se repinta: así, después de
       deshacer, la ventana no muestra datos viejos. */
    if (typeof window.BQClientes.refrescar === "function") {
      window.BQClientes.refrescar();
    }
  }

  function indicePorId(id) {
    if (!datos || !id) { return -1; }
    for (var i = 0; i < datos.secciones.length; i++) {
      if (datos.secciones[i] && datos.secciones[i].id === id) { return i; }
    }
    return -1;
  }

  var GANCHOS_INLINE = null;
  function ganchosInline() {
    if (GANCHOS_INLINE) { return GANCHOS_INLINE; }
    GANCHOS_INLINE = {
      getSeccion: function (id) {
        var i = indicePorId(id);
        return i >= 0 ? { indice: i, seccion: datos.secciones[i] } : null;
      },
      datosSitio: function () { return datosSitio; },
      alCambiarSeccion: function (indice, ruta, valor) {
        var sec = datos && datos.secciones[indice];
        if (!sec) { return; }
        escribirEn(sec, ruta, valor);
        marcarCambios(true);
        sincronizarSimuladorCarrito();
        if (pestanaActual === "secciones" && modoPanel === "texto" && seccionAbierta === indice) {
          actualizarFormularioActual();
        }
      },
      alCambiarSitio: function (ruta, valor) {
        if (!datosSitio) { return; }
        escribirEn(datosSitio, ruta, valor);
        marcarCambiosSitio(true);
        sincronizarSimuladorCarrito();
        if (pestanaActual === "sitio") { reconstruirFormSitio(); }
      },
      alPedirImagen: function (info) {
        pedirImagen(info.d, info.s, info.r, {
          titulo: info.i,
          tipo: info.t,
          conSrcset: !!info.x,
          dims: info.k
        });
      },
      alQuitarProducto: function (indice, i) {
        var sec = datos && datos.secciones[indice];
        if (!sec || !Array.isArray(sec.productos) || !sec.productos[i]) { return; }
        var producto = sec.productos[i];
        pedirConfirmacion(
          "¿Quitar el producto «" + (producto.titulo || "sin título") + "»? Deja de mostrarse cuando publiques.",
          function () {
            sec.productos.splice(i, 1);
            marcarCambios(true);
            sincronizarSimuladorCarrito();
            if (modoPanel === "texto" && seccionAbierta === indice) { actualizarFormularioActual(); }
            programarRerender();
            toast("Producto quitado del borrador.", "ok");
          }
        );
      },
      alAtajo: function (direccion) {
        restaurarHistorial(direccion);
      },
      alSeleccionar: function (indice) {
        /* Clic dentro de la vista: resaltar sin mover la pantalla */
        seleccionarSeccion(indice, false);
        var li = document.querySelector('.item-seccion[data-indice="' + indice + '"]');
        if (li && li.scrollIntoView) { li.scrollIntoView({ block: "nearest" }); }
      },
      alTerminar: function () { programarRerender(); }
    };
    return GANCHOS_INLINE;
  }

  /* Las imágenes subidas viven en GitHub pero todavía no en este disco:
     BQMedia deja una copia en memoria y acá la inyectamos en la vista
     previa para ver el resultado al instante (en la web pública aparece
     sola cuando Pages reconstruye, ~1 minuto). */
  function aplicarSubidasEnVista(marco) {
    var doc = marco.contentDocument;
    var subidas = window.BQ_SUBIDAS;
    if (!doc || !subidas) { return; }
    Object.keys(subidas).forEach(function (ruta) {
      var imgs = doc.querySelectorAll('img[src="' + ruta + '"]');
      for (var i = 0; i < imgs.length; i++) {
        imgs[i].src = subidas[ruta];
      }
    });
  }

  /* Re-renderiza la vista previa con los datos del editor (con pausa
     corta para no pisar ediciones consecutivas). La posición de scroll
     se conserva: cambiar una foto no te puede mandar al inicio. */
  var timerRerender = 0;

  /* Dibuja el estado actual del editor en la vista previa. */
  function aplicarRerender() {
    var marco = $("#marco-vista");
    var win = marco && marco.contentWindow;
    if (!win) { return; }
    /* Si el cliente está escribiendo en la vista previa, NO se toca el DOM:
       se difiere hasta que termine (al terminar vuelve a pedir el
       re-render). Reemplazar el DOM a mitad de una edición hacía que
       el panel "se comiera" lo que el cliente acababa de escribir. */
    if (window.BQInline && window.BQInline.hayEdicion()) { return; }
    if (window.BQInline) { BQInline.cancelar(); }
    var y = win.scrollY || 0;
    if (win.BQPreview && datosSitio && datos) {
      try { win.BQPreview.renderizar(datosSitio, datos, datosClientes); } catch (e2) {}
    }
    aplicarSubidasEnVista(marco);
    /* La subpágina /clientes/ también puede cambiar por datos del local
       (logo, WhatsApp): se le pasa el mismo borrador actualizado. */
    if (window.BQClientes && typeof window.BQClientes.actualizarPrevio === "function") {
      window.BQClientes.actualizarPrevio();
    }
    BQInline.aplicar(marco, ganchosInline());
    if (seccionAbierta >= 0 && datos && datos.secciones[seccionAbierta]) {
      BQInline.seleccionar(datos.secciones[seccionAbierta].id, false);
    }
    if (y > 0) {
      try { win.scrollTo(0, y); } catch (e3) { /* best-effort */ }
    }
  }

  function programarRerender() {
    window.clearTimeout(timerRerender);
    timerRerender = window.setTimeout(aplicarRerender, 220);
  }

  /* Cuando la vista previa carga, se le aplican los datos del editor y
     se activa la edición directa sobre ella. */
  function prepararVistaPrevia() {
    var marco = $("#marco-vista");
    marco.addEventListener("load", function () {
      var win = marco.contentWindow;
      var intentos = 0;
      var esperar = function () {
        intentos += 1;
        var listo = win && win.BQPreview && win.SITE_CONFIG &&
          win.document.querySelector("main section");
        if (listo || intentos > 30) {
          if (win && win.BQPreview && datosSitio && datos) {
            try { win.BQPreview.renderizar(datosSitio, datos, datosClientes); } catch (e2) {}
          }
          aplicarSubidasEnVista(marco);
          BQInline.aplicar(marco, ganchosInline());
          if (seccionAbierta >= 0 && datos && datos.secciones[seccionAbierta]) {
            BQInline.seleccionar(datos.secciones[seccionAbierta].id, false);
          }
          return;
        }
        window.setTimeout(esperar, 120);
      };
      window.setTimeout(esperar, 150);
    });
  }

  /* --------------------- Selección y edición directa -------------------- */
  /* Selecciona una sección: resalta en la lista y en la vista previa.
     hacerScroll: true al elegir desde la LISTA (navega la vista hasta la
     sección); false cuando el clic vino de la propia vista — si estás
     mirando el 5º producto y tocás su foto, la pantalla no puede
     saltar hacia arriba. */
  function seleccionarSeccion(indice, hacerScroll) {
    if (!datos || !datos.secciones[indice]) { return; }
    seccionAbierta = indice;
    $$(".item-seccion").forEach(function (li) {
      li.classList.toggle("is-seleccionada", parseInt(li.getAttribute("data-indice"), 10) === indice);
    });
    BQInline.seleccionar(datos.secciones[indice].id, hacerScroll !== false);
    if (pestanaActual === "secciones" && modoPanel === "texto") {
      actualizarFormularioActual();
    }
  }

  /* El simulador del carrito siempre usa el borrador actual. Se llama
     también al cargar y después de deshacer, descartar o restaurar una
     versión, porque esas acciones reemplazan los objetos del modelo. */
  function sincronizarSimuladorCarrito() {
    if (window.BQCarritoPrueba && typeof window.BQCarritoPrueba.configurar === "function") {
      window.BQCarritoPrueba.configurar(datos, datosSitio);
    }
  }

  /* Formulario de la sección seleccionada (modo «Editar» del panel) */
  function actualizarFormularioActual() {
    sincronizarSimuladorCarrito();
    if (!datos || seccionAbierta < 0 || !datos.secciones[seccionAbierta]) {
      cerrarFormularioSeccion();
      return;
    }
    /* Al reconstruir el formulario se pierde el lugar: si el cliente está
       en el medio de la lista de productos y agrega uno, la pantalla saltaba
       al principio y perdía todo el contexto. Se guarda y se devuelve. */
    var caja = $("#form-seccion");
    var scroll = caja ? caja.scrollTop : 0;
    /* El motor de formularios necesita el modelo entero: de ahí saca las
       opciones de «Para qué mascotas» y de «Categorías de producto».
       Los datos del local sirven para editar las redes sociales desde
       la sección «contacto» sin cambiar de pestaña. */
    BQForm.setDatos(datos);
    BQForm.setSitio(datosSitio);
    BQForm.construirSeccion(datos.secciones[seccionAbierta], caja,
      alCambiarSeccionForm, alCambiarImagenSeccion, alCambiarSitioForm,
      function () { activarPestana("clientes"); });
    if (caja) { caja.scrollTop = scroll; }
  }

  function cerrarFormularioSeccion() {
    var caja = $("#form-seccion");
    if (caja) {
      caja.innerHTML = '<p class="form-vacio">Elegí una sección de la lista para editarla.</p>';
    }
  }

  /* Alterna el panel derecho entre la vista previa y el formulario */
  function actualizarModoPanel() {
    if (pestanaActual !== "secciones") { return; }
    var esTexto = modoPanel === "texto";
    $("#modo-vista").classList.toggle("is-activo", !esTexto);
    $("#modo-texto").classList.toggle("is-activo", esTexto);
    $("#modo-vista").setAttribute("aria-selected", esTexto ? "false" : "true");
    $("#modo-texto").setAttribute("aria-selected", esTexto ? "true" : "false");
    $("#modo-vista").setAttribute("tabindex", esTexto ? "-1" : "0");
    $("#modo-texto").setAttribute("tabindex", esTexto ? "0" : "-1");
    document.querySelector(".vista-barra").hidden = false;
    document.querySelector(".vista-marco").hidden = esTexto;
    $("#form-seccion").hidden = !esTexto;
    if (esTexto) { actualizarFormularioActual(); }
    /* Al volver a la vista previa se repinta con lo último editado (si no,
       el cliente veía el texto viejo y creía que no se había guardado) y
       el iframe salta a la sección abierta. */
    if (!esTexto) {
      aplicarRerender();
      if (seccionAbierta >= 0 && datos && datos.secciones[seccionAbierta]) {
        irASeccion(datos.secciones[seccionAbierta]);
      }
    }
  }

  /* Cambia entre “Secciones de la portada”, “Clientes” y “Datos del local” */
  function activarPestana(nombre) {
    pestanaActual = nombre;
    $$(".pestana").forEach(function (p) {
      p.classList.toggle("is-activa", p.getAttribute("data-pestana") === nombre);
    });
    var esSitio = nombre === "sitio";
    var esClientes = nombre === "clientes";
    /* La zona sabe en qué modo está: con eso el CSS decide si la vista previa
       va al costado (Datos del local, Clientes) o no (Secciones). */
    var zona = document.querySelector(".zona");
    if (zona) {
      zona.classList.toggle("modo-sitio", esSitio);
      zona.classList.toggle("modo-clientes", esClientes);
    }
    /* En "Datos del local" la lista de secciones no aplica, pero la vista
       previa SÍ: así la clienta ve cambiar el encabezado, el contacto y el
       pie mientras los edita, en vez de trabajar a ciegas.
       En "Clientes" el panel es propio (historias, fotos y consentimiento):
       se muestra a pantalla completa y la vista previa de la portada queda
       escondida, porque acá lo que se edita es otra página. */
    document.querySelector(".panel-lista").hidden = esSitio || esClientes;
    document.querySelector(".cuerpo").hidden = esClientes;
    $("#panel-datos").hidden = !esSitio;
    $("#panel-clientes").hidden = !esClientes;
    if (esClientes) {
      document.querySelector(".vista-barra").hidden = true;
      document.querySelector(".vista-marco").hidden = true;
      $("#form-seccion").hidden = true;
      configurarPanelClientes();
    } else if (esSitio) {
      document.querySelector(".vista-barra").hidden = true;
      document.querySelector(".vista-marco").hidden = false;
      $("#form-seccion").hidden = true;
      if (datosSitio) {
        reconstruirFormSitio();
      }
      aplicarRerender();
      irAlPieDeLaVista();
    } else {
      actualizarModoPanel();
    }
  }

  /* Lleva la vista previa al bloque de contacto (donde están WhatsApp,
     horarios, ubicación y redes) o, si no existe, al pie de la web. Así
     la clienta ve justo lo que está editando. */
  function irAlPieDeLaVista() {
    var marco = $("#marco-vista");
    var win = marco && marco.contentWindow;
    if (!win || !win.document) { return; }
    try {
      var doc = win.document;
      var destino = doc.getElementById("contacto") || doc.querySelector("footer");
      if (destino) {
        var y = destino.offsetTop;
        if (!y && doc.body) { y = doc.body.scrollHeight; }
        win.scrollTo(0, y || 0);
      } else if (doc.body) {
        win.scrollTo(0, doc.body.scrollHeight);
      }
    } catch (e2) { /* best-effort */ }
  }

  /* ------------------------------ Publicar ------------------------------ */
  /* SHA actual del archivo en GitHub, sin tocar el estado del editor
     (si el archivo cambió afuera, hay conflicto y no se pisa a ciegas). */
  function vigilarSha(rutaArchivo) {
    return apiGet("/repos/" + REPO + "/contents/" + rutaArchivo + "?ref=" + BRANCH)
      .then(function (info) { return info.sha; });
  }

  /* ------------------- Historial de versiones (publicadas) --------------- */
  /* Lista los últimos commits que tocaron cada JSON y permite restaurar
     una versión: se carga COMO BORRADOR (nada se publica solo) y la propia
     restauración queda en el historial de deshacer. */
  function fechaLegible(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" }) +
        " " + d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
    } catch (e) { return ""; }
  }

  function listarVersiones() {
    /* En modo local no hay token ni GitHub: antes se llamaba igual y el 401
       se interpretaba como "sesión vencida", que sacaba al usuario del panel
       y lo dejaba en la pantalla de login. Ahora se avisa y no se llama. */
    abrirModal($("#modal-versiones"));
    var zona = $("#versiones-lista");
    if (MODO_LOCAL || !token) {
      zona.innerHTML = "";
      var aviso = document.createElement("p");
      aviso.className = "form-vacio";
      aviso.textContent = "El historial de versiones muestra los cambios ya publicados en internet. " +
        "Para verlo, abrí el panel desde el dominio publicado (con sesión iniciada).";
      zona.appendChild(aviso);
      return;
    }
    zona.innerHTML = '<p class="form-vacio">Cargando el historial…</p>';

    var pedir = function (rutaArchivo, titulo) {
      return apiGet("/repos/" + REPO + "/commits?path=" + rutaArchivo + "&sha=" + BRANCH + "&per_page=10")
        .then(function (commits) {
          return {
            titulo: titulo,
            ruta: rutaArchivo,
            commits: (Array.isArray(commits) ? commits : []).map(function (c) {
              return {
                sha: c.sha,
                mensaje: String((c.commit && c.commit.message) || "(sin mensaje)").split("\n")[0],
                fecha: (c.commit && c.commit.author && c.commit.author.date) || ""
              };
            })
          };
        });
    };

    Promise.all([
      pedir(ARCHIVO_PAGINA, "Portada (pagina.json)"),
      pedir(ARCHIVO_SITIO, "Datos del local (sitio.json)"),
      pedir(ARCHIVO_CLIENTES, "Clientes (clientes.json)")
    ]).then(function (listas) {
      zona.innerHTML = "";
      listas.forEach(function (grupo) {
        var bloque = document.createElement("div");
        bloque.className = "version-grupo";
        var titulo = document.createElement("h3");
        titulo.textContent = grupo.titulo;
        bloque.appendChild(titulo);
        if (!grupo.commits.length) {
          var vacio = document.createElement("p");
          vacio.className = "nota";
          vacio.textContent = "(sin versiones publicadas todavía)";
          bloque.appendChild(vacio);
        }
        grupo.commits.forEach(function (c) {
          var fila = document.createElement("div");
          fila.className = "version-fila";
          var info = document.createElement("div");
          info.className = "version-info";
          var mensaje = document.createElement("strong");
          mensaje.textContent = c.mensaje;
          mensaje.title = c.mensaje;
          info.appendChild(mensaje);
          var fecha = document.createElement("small");
          fecha.textContent = fechaLegible(c.fecha);
          info.appendChild(fecha);
          fila.appendChild(info);
          var boton = document.createElement("button");
          boton.type = "button";
          boton.className = "btn-borde btn-chico version-restaurar";
          boton.textContent = "Restaurar";
          (function (ruta, sha, fecha) {
            boton.addEventListener("click", function () { restaurarVersion(ruta, sha, fecha); });
          })(grupo.ruta, c.sha, c.fecha);
          fila.appendChild(boton);
          bloque.appendChild(fila);
        });
        zona.appendChild(bloque);
      });
    }).catch(function (err) {
      if (String(err.message).indexOf("TOKEN_INVALIDO") !== -1) {
        sessionStorage.removeItem(CLAVE_TOKEN);
        token = "";
        cerrarModal($("#modal-versiones"));
        mostrarVista("vista-auth");
        mostrarErrorAuth("La sesión venció. Iniciá sesión de nuevo.");
        return;
      }
      zona.innerHTML = "";
      var aviso = document.createElement("p");
      aviso.className = "form-vacio";
      aviso.textContent = "No se pudo cargar el historial (" + err.message + ").";
      zona.appendChild(aviso);
    });
  }

  function restaurarVersion(rutaArchivo, sha, fecha) {
    apiGet("/repos/" + REPO + "/contents/" + rutaArchivo + "?ref=" + sha)
      .then(function (info) {
        var json = JSON.parse(textoDeB64(info.content));
        cerrarModal($("#modal-versiones"));

        if (rutaArchivo === ARCHIVO_PAGINA) {
          if (!json || !Array.isArray(json.secciones)) { throw new Error("FORMATO"); }
          datos = migrarDatos(json);
          sincronizarSimuladorCarrito();
          seccionAbierta = -1;
          renderLista();
          if (pestanaActual === "secciones" && modoPanel === "texto") { actualizarFormularioActual(); }
          marcarCambios(true);
        } else if (rutaArchivo === ARCHIVO_CLIENTES) {
          if (!json || typeof json !== "object") { throw new Error("FORMATO"); }
          datosClientes = migrarClientes(json);
          if (pestanaActual === "clientes") { configurarPanelClientes(); }
          marcarCambiosClientes(true);
        } else {
          if (!json || typeof json !== "object") { throw new Error("FORMATO"); }
          datosSitio = migrarSitio(json);
          sincronizarSimuladorCarrito();
          if (pestanaActual === "sitio") { reconstruirFormSitio(); }
          marcarCambiosSitio(true);
        }

        /* La restauración entra al historial de deshacer: si era un error,
           Ctrl+Z la revierte igual que cualquier otro cambio. */
        capturarHistorial(true);
        programarRerender();
        toast("Versión del " + fechaLegible(fecha) + " restaurada como borrador. Revisala en la vista previa y publicá cuando estés conforme.", "ok", 6000);
      })
      .catch(function (err) {
        if (String(err.message).indexOf("TOKEN_INVALIDO") !== -1) {
          sessionStorage.removeItem(CLAVE_TOKEN);
          token = "";
          cerrarModal($("#modal-versiones"));
          mostrarVista("vista-auth");
          mostrarErrorAuth("La sesión venció. Iniciá sesión de nuevo.");
          return;
        }
        toast("No se pudo restaurar la versión: " + err.message, "error", 6000);
      });
  }

  /* ---------------------- Copias de seguridad locales --------------------- */
  /* Copias del contenido guardadas en este navegador (portada + datos del
     local). Se guarda una automática antes de cada publicación y el cliente
     puede guardar más cuando quiera, descargarlas a un archivo o subir una
     guardada. Restaurar carga como borrador (desdeable), igual que las
     versiones de GitHub. */
  function leerCopias() {
    try {
      var lista = JSON.parse(localStorage.getItem(CLAVE_COPIAS) || "[]");
      return Array.isArray(lista) ? lista : [];
    } catch (e2) { return []; }
  }

  function escribirCopias(lista) {
    try { localStorage.setItem(CLAVE_COPIAS, JSON.stringify(lista)); }
    catch (e2) { toast("No se pudo guardar la copia (espacio del navegador lleno).", "error"); }
  }

  function guardarCopia(etiqueta, silencioso) {
    if (!datos && !datosSitio && !datosClientes) { return null; }
    var lista = leerCopias();
    var copia = {
      id: String(Date.now()),
      fecha: new Date().toISOString(),
      etiqueta: etiqueta || "Copia manual",
      pagina: datos ? JSON.stringify(datos) : null,
      sitio: datosSitio ? JSON.stringify(datosSitio) : null,
      clientes: datosClientes ? JSON.stringify(datosClientes) : null
    };
    lista.unshift(copia);
    while (lista.length > MAX_COPIAS) { lista.pop(); }
    escribirCopias(lista);
    if (!silencioso) {
      toast("Copia guardada (" + MAX_COPIAS + " máximas, la más vieja se va borrando).", "ok");
    }
    return copia;
  }

  function pintarCopias() {
    var zona = $("#copias-lista");
    var lista = leerCopias();
    zona.innerHTML = "";
    if (!lista.length) {
      zona.innerHTML = '<p class="form-vacio">Todavía no hay copias guardadas.</p>';
      return;
    }
    lista.forEach(function (copia) {
      var fila = document.createElement("div");
      fila.className = "version-fila";
      var info = document.createElement("div");
      info.className = "version-info";
      var etiqueta = document.createElement("strong");
      etiqueta.textContent = copia.etiqueta;
      info.appendChild(etiqueta);
      var fecha = document.createElement("small");
      var partes = [];
      if (copia.pagina) { partes.push("portada"); }
      if (copia.sitio) { partes.push("datos del local"); }
      if (copia.clientes) { partes.push("clientes"); }
      fecha.textContent = fechaLegible(copia.fecha) +
        (partes.length ? " · " + partes.join(" + ") : "");
      info.appendChild(fecha);
      fila.appendChild(info);

      var restaurar = document.createElement("button");
      restaurar.type = "button";
      restaurar.className = "btn-borde btn-chico version-restaurar";
      restaurar.textContent = "Restaurar";
      restaurar.addEventListener("click", function () { restaurarCopia(copia.id); });
      fila.appendChild(restaurar);

      var descargar = document.createElement("button");
      descargar.type = "button";
      descargar.className = "btn-borde btn-chico version-restaurar";
      descargar.textContent = "Descargar";
      descargar.addEventListener("click", function () { descargarCopia(copia.id); });
      fila.appendChild(descargar);

      var borrar = document.createElement("button");
      borrar.type = "button";
      borrar.className = "mini-btn is-peligro";
      borrar.textContent = "✕";
      borrar.title = "Borrar esta copia";
      borrar.setAttribute("aria-label", "Borrar copia");
      borrar.addEventListener("click", function () { borrarCopia(copia.id); });
      fila.appendChild(borrar);

      zona.appendChild(fila);
    });
  }

  /* Carga una copia (o un archivo subido) como BORRADOR: nunca publica,
     y queda en el historial de deshacer. */
  function aplicarCopiaBorrador(objPagina, objSitio, objClientes, aviso) {
    if (objPagina) {
      if (!objPagina.secciones || !Array.isArray(objPagina.secciones)) { throw new Error("FORMATO"); }
      datos = migrarDatos(objPagina);
      sincronizarSimuladorCarrito();
      seccionAbierta = -1;
      renderLista();
      if (pestanaActual === "secciones" && modoPanel === "texto") { actualizarFormularioActual(); }
      marcarCambios(true);
    }
    if (objSitio) {
      if (typeof objSitio !== "object") { throw new Error("FORMATO"); }
      datosSitio = migrarSitio(objSitio);
      sincronizarSimuladorCarrito();
      if (pestanaActual === "sitio") { reconstruirFormSitio(); }
      marcarCambiosSitio(true);
    }
    if (objClientes) {
      if (typeof objClientes !== "object") { throw new Error("FORMATO"); }
      datosClientes = migrarClientes(objClientes);
      if (pestanaActual === "clientes") { configurarPanelClientes(); }
      marcarCambiosClientes(true);
    }
    capturarHistorial(true);
    programarRerender();
    toast(aviso || "Copia cargada como borrador. Revisala antes de publicar.", "ok", 5200);
  }

  function restaurarCopia(id) {
    var copia = leerCopias().filter(function (c) { return c.id === id; })[0];
    if (!copia) { return; }
    try {
      cerrarModal($("#modal-copias"));
      aplicarCopiaBorrador(
        copia.pagina ? JSON.parse(copia.pagina) : null,
        copia.sitio ? JSON.parse(copia.sitio) : null,
        copia.clientes ? JSON.parse(copia.clientes) : null,
        "Copia del " + fechaLegible(copia.fecha) + " cargada como borrador."
      );
    } catch (e2) {
      toast("La copia está dañada y no se pudo cargar.", "error");
    }
  }

  function descargarCopia(id) {
    var copia = leerCopias().filter(function (c) { return c.id === id; })[0];
    if (!copia) { return; }
    var contenido = JSON.stringify({
      fecha: copia.fecha,
      etiqueta: copia.etiqueta,
      pagina: copia.pagina ? JSON.parse(copia.pagina) : null,
      sitio: copia.sitio ? JSON.parse(copia.sitio) : null,
      clientes: copia.clientes ? JSON.parse(copia.clientes) : null
    }, null, 2);
    var blob = new Blob([contenido], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "copia-laboutique-" + String(copia.fecha).slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function borrarCopia(id) {
    escribirCopias(leerCopias().filter(function (c) { return c.id !== id; }));
    pintarCopias();
  }

  function importarCopia(archivo) {
    var lector = new FileReader();
    lector.onload = function () {
      try {
        var doc = JSON.parse(String(lector.result));
        var objPagina = doc.pagina || null;
        var objSitio = doc.sitio || null;
        var objClientes = doc.clientes || null;
        if (!objPagina && !objSitio && !objClientes) { throw new Error("El archivo no tiene contenido reconocible."); }
        if (objPagina && !Array.isArray(objPagina.secciones)) {
          /* tolerancia: archivo con la portada sola */
          if (Array.isArray(doc)) { objPagina = { secciones: doc }; }
          else if (doc.secciones) { objPagina = doc; objSitio = objSitio || null; }
        }
        cerrarModal($("#modal-copias"));
        aplicarCopiaBorrador(objPagina, objSitio, objClientes, "Copia del archivo cargada como borrador.");
        guardarCopia("Subida desde archivo", true);
      } catch (e2) {
        toast("No se pudo leer el archivo: " + e2.message, "error");
      }
    };
    lector.readAsText(archivo);
  }

  /* Aviso de la vista previa: aparece tras guardar/publicar y se va
     solo a los 3 segundos con un desvanecimiento suave (no queda
     atorado sobre la vista). */
  var timerAvisoVista = 0;
  function mostrarAvisoVista() {
    var aviso = $("#vista-aviso");
    if (!aviso) { return; }
    window.clearTimeout(timerAvisoVista);
    aviso.classList.remove("se-va");
    aviso.hidden = false;
    timerAvisoVista = window.setTimeout(function () {
      aviso.classList.add("se-va");
      window.setTimeout(function () {
        aviso.hidden = true;
        aviso.classList.remove("se-va");
      }, 500);
    }, 3000);
  }

  function ocultarAvisoVista() {
    var aviso = $("#vista-aviso");
    window.clearTimeout(timerAvisoVista);
    if (aviso) { aviso.hidden = true; aviso.classList.remove("se-va"); }
  }

  /* Guardado local (modo localhost): escribe data/*.json en esta
     carpeta a través del servidor local, para ver los cambios en la
     web local. No toca GitHub. */
  function guardarLocal() {
    $("#carga-texto").textContent = "Guardando en esta carpeta…";
    mostrarVista("vista-carga");

    /* Escrituras locales: un intento y aviso claro si el servidor local
       está cerrado, tarda demasiado o responde con error. */
    var enviarLocal = function (archivo, doc) {
      var opciones = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          archivo: archivo,
          contenido: JSON.stringify(doc, null, 2) + "\n"
        })
      };
      var pedir = window.BQRed && window.BQRed.pedir
        ? pedirEnLocal("/__local/guardar", opciones, { intentos: 1, tiempo: 30000 })
        : fetch("/__local/guardar", opciones);
      return pedir.then(function (res) {
        if (!res.ok) { throw new Error("El servidor local respondió con error (HTTP " + res.status + ")."); }
      });
    };

    var pasos = [];
    if (borrador) {
      pasos.push(enviarLocal(ARCHIVO_PAGINA, datos).then(function () { borrador = false; }));
    }
    if (borradorSitio) {
      pasos.push(enviarLocal(ARCHIVO_SITIO, datosSitio).then(function () { borradorSitio = false; }));
    }
    if (borradorClientes) {
      pasos.push(enviarLocal(ARCHIVO_CLIENTES, datosClientes).then(function () { borradorClientes = false; }));
    }

    Promise.all(pasos).then(function () {
      instantaneaPublicada = instantaneaActual();
      capturarHistorial(true);
      actualizarEstadoCambios();
      arrancarVistaPrevia();
      mostrarVista("vista-editor");
      mostrarAvisoVista();
      toast("Guardado en esta carpeta. Recargá la web local (Ctrl+F5) para ver los cambios.", "ok", 6000);
    }).catch(function (err) {
      mostrarVista("vista-editor");
      var texto = window.BQRed && window.BQRed.esRed(err)
        ? err.message
        : "No se pudo guardar en local: " + err.message;
      toast(texto, "error", 6000);
    });
  }

  function publicar() {
    if (MODO_LOCAL) { guardarLocal(); return; }
    pedirConfirmacion(
      "¿Publicar los cambios? Sí: crea un commit en GitHub y la web se actualiza en ~1 minuto.",
      function () {
        $("#carga-texto").textContent = "Publicando…";
        mostrarVista("vista-carga");

        /* Chequeo previo: ¿el archivo cambió en GitHub mientras editábamos?
           (otra pestaña del panel, el modo avanzado, un commit directo…) */
        var conflictoPagina = false;
        var conflictoSitio = false;
        var conflictoClientes = false;
        var chequeo = Promise.resolve();
        if (borrador) {
          chequeo = chequeo.then(function () {
            return vigilarSha(ARCHIVO_PAGINA).then(function (remoto) {
              conflictoPagina = remoto !== shaPagina;
            });
          });
        }
        if (borradorSitio) {
          chequeo = chequeo.then(function () {
            return vigilarSha(ARCHIVO_SITIO).then(function (remoto) {
              conflictoSitio = remoto !== shaSitio;
            });
          });
        }
        if (borradorClientes) {
          chequeo = chequeo.then(function () {
            /* Si el archivo de clientes todavía no existe en el repo, no
               hay conflicto posible: se crea. */
            if (!shaClientes) { return null; }
            return vigilarSha(ARCHIVO_CLIENTES).then(function (remoto) {
              conflictoClientes = remoto !== shaClientes;
            });
          });
        }

        chequeo.then(function () {
          if (conflictoPagina || conflictoSitio || conflictoClientes) {
            mostrarVista("vista-editor");
            pedirConfirmacion(
              "El contenido cambió en GitHub mientras lo editabas (por ejemplo desde el modo avanzado o desde otra pestaña). " +
              "«Aceptar» descarta tus cambios y recarga la última versión. «Cancelar» te deja en el editor con tu borrador intacto para reintentar más tarde.",
              function () { volverACargar(); }
            );
            return;
          }
          continuarPublicacion();
        }).catch(function (err) {
          /* si el chequeo falla (sin red), que lo resuelva el flujo normal */
          continuarPublicacion();
        });
      }
    );
  }

  function continuarPublicacion() {
    $("#carga-texto").textContent = "Publicando…";
    mostrarVista("vista-carga");

    /* Copia de seguridad automática antes de escribir en GitHub */
    guardarCopia("Antes de publicar", true);

    /* Publica primero la portada, después los datos del local y por último
       las historias de clientes: commits chicos y claros en el historial. */
    var pasoPagina = borrador
      ? guardarPagina(datos, "Editor visual: actualizar secciones de la portada")
          .then(function () { borrador = false; })
      : Promise.resolve();

    pasoPagina
      .then(function () {
        if (borradorSitio) {
          return guardarSitio(datosSitio, "Editor visual: actualizar datos del local")
            .then(function () { borradorSitio = false; });
        }
      })
      .then(function () {
        if (borradorClientes) {
          return guardarClientes(datosClientes, "Editor visual: actualizar historias de clientes")
            .then(function () { borradorClientes = false; });
        }
      })
      .then(function () {
        /* El estado publicado pasa a ser la nueva base del historial */
        instantaneaPublicada = instantaneaActual();
        capturarHistorial(true);
        actualizarEstadoCambios();
        arrancarVistaPrevia();
        mostrarVista("vista-editor");
        mostrarAvisoVista();
        toast("Cambios publicados. GitHub Pages los aplica en ~1 minuto.", "ok", 5200);
      }).catch(function (err) {
          mostrarVista("vista-editor");
          if (String(err.message) === "CONFLICTO") {
            pedirConfirmacion(
              "El archivo cambió en GitHub (¿quizás desde Sveltia?). Descartá tus cambios, revisá la nueva versión y aplicá las ediciones de nuevo.",
              function () { volverACargar(); }
            );
            return;
          }
          if (String(err.message) === "TOKEN_INVALIDO") {
            sessionStorage.removeItem(CLAVE_TOKEN);
            token = "";
            mostrarVista("vista-auth");
            mostrarErrorAuth("La sesión venció. Iniciá sesión de nuevo.");
            return;
          }
          toast("No se pudo publicar: " + err.message, "error", 6000);
        });
  }

  function volverACargar() {
    window.clearTimeout(timerBorrador);
    localStorage.removeItem(CLAVE_BORRADOR);
    localStorage.removeItem(CLAVE_BORRADOR_SITIO);
    localStorage.removeItem(CLAVE_BORRADOR_CLIENTES);
    cargarEditor();
  }

  /* Iniciales + conexiones de la interfaz */
  function conectarEventos() {
    /* Si la clienta cierra la pestaña con cambios sin publicar, el
       borrador se guarda igual (el retardo no debe comerse el trabajo). */
    window.addEventListener("beforeunload", function () {
      if (borrador || borradorSitio || borradorClientes) { guardarBorradores(); }
    });

    $("#boton-login").addEventListener("click", iniciarLogin);
    $("#boton-token").addEventListener("click", iniciarLoginConToken);
    /* Al volver con el botón «atrás» (caché del navegador) el botón pudo
       quedar deshabilitado con «Entrando…»: se restaura. */
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted || !token) { reiniciarBotonesAuth(); }
    });
    $("#boton-salir").addEventListener("click", function () {
      sessionStorage.removeItem(CLAVE_TOKEN);
      sessionStorage.removeItem("BQ_LOGIN");
      /* Los borradores quedan: si volvé a entrar, los recuperás. */
      if (MODO_LOCAL) {
        /* En modo local no hay pantalla de login a la que volver:
           «Salir» lleva a la web. */
        location.href = "/";
        return;
      }
      location.reload();
    });
    $("#boton-carga-reintentar").addEventListener("click", cargarEditor);

    $("#boton-agregar").addEventListener("click", function () {
      abrirModal($("#modal-agregar"));
    });

    $("#boton-publicar").addEventListener("click", publicar);
    $("#boton-descartar").addEventListener("click", function () {
      /* En local no se vuelve a GitHub: se recarga esta carpeta. El texto
         decía siempre «GitHub» y daba miedo cuando no era cierto. */
      pedirConfirmacion(
        MODO_LOCAL
          ? "¿Descartar todos los cambios sin publicar? Se vuelve a la última versión guardada en esta carpeta."
          : "¿Descartar todos los cambios sin publicar? Se vuelve a la última versión en GitHub.",
        function () { volverACargar(); }
      );
    });
    $("#boton-recargar-vista").addEventListener("click", function () {
      arrancarVistaPrevia();
      ocultarAvisoVista();
    });

    /* Deshacer / rehacer: botones + atajos de teclado */
    $("#boton-deshacer").addEventListener("click", function () { restaurarHistorial(-1); });
    $("#boton-rehacer").addEventListener("click", function () { restaurarHistorial(1); });
    $("#boton-versiones").addEventListener("click", listarVersiones);

    /* Copias de seguridad locales */
    $("#boton-copias").addEventListener("click", function () {
      pintarCopias();
      abrirModal($("#modal-copias"));
    });
    $("#copias-guardar").addEventListener("click", function () {
      guardarCopia("Copia manual");
      pintarCopias();
    });
    $("#copias-archivo").addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0];
      if (f) { importarCopia(f); }
      ev.target.value = "";
    });

    /* Ayuda del panel */
    $("#boton-ayuda").addEventListener("click", function () {
      abrirModal($("#modal-ayuda"));
    });
    document.addEventListener("keydown", function (ev) {
      if (!(ev.ctrlKey || ev.metaKey)) { return; }
      var tecla = String(ev.key || "").toLowerCase();
      if (tecla !== "z" && tecla !== "y") { return; }
      /* Mientras se escribe en un campo, el deshacer nativo del navegador
         restaura el texto y nuestros listeners lo vuelven a sincronizar;
         no hay que interceptarlo. */
      var activo = document.activeElement;
      var escribiendo = activo && (activo.isContentEditable ||
        /^(input|textarea|select)$/i.test(activo.tagName));
      if (escribiendo) { return; }
      ev.preventDefault();
      if (tecla === "z" && !ev.shiftKey) { restaurarHistorial(-1); }
      else { restaurarHistorial(1); }
    });

    /* Vista previa: edición directa dentro del iframe */
    prepararVistaPrevia();

    /* Modos del panel derecho: Vista previa ⟷ Editar */
    $("#modo-vista").addEventListener("click", function () {
      modoPanel = "vista";
      actualizarModoPanel();
    });
    $("#modo-texto").addEventListener("click", function () {
      modoPanel = "texto";
      actualizarModoPanel();
    });
    /* Navegación de pestañas con teclado: ←/→,Inicio y Fin. */
    $(".vista-modos").addEventListener("keydown", function (ev) {
      var tecla = ev.key;
      if (tecla !== "ArrowLeft" && tecla !== "ArrowRight" && tecla !== "Home" && tecla !== "End") { return; }
      ev.preventDefault();
      var irAEditar = tecla === "ArrowRight" || tecla === "End";
      if (tecla === "ArrowLeft" || tecla === "Home") { irAEditar = false; }
      modoPanel = irAEditar ? "texto" : "vista";
      actualizarModoPanel();
      (irAEditar ? $("#modo-texto") : $("#modo-vista")).focus();
    });

    /* Pestañas: Secciones de la portada / Datos del local */
    $$("[data-pestana]").forEach(function (pestana) {
      pestana.addEventListener("click", function () {
        activarPestana(pestana.getAttribute("data-pestana"));
      });
    });

    /* Modales: clic fuera y tecla Escape cierran; el de confirmación
       además cancela la acción pendiente. */
    $$(".modal").forEach(function (caja) {
      caja.addEventListener("click", function (evento) {
        if (evento.target === caja) {
          if (caja.id === "modal-confirmar") { cerrarConfirmar(false); }
          else { cerrarModal(caja); }
        }
      });
    });
    $$(".boton-x").forEach(function (boton) {
      boton.addEventListener("click", function () { cerrarModal(boton.closest(".modal")); });
    });
    $("#modal-confirmar-si").addEventListener("click", function () { cerrarConfirmar(true); });
    $("#modal-confirmar-no").addEventListener("click", function () { cerrarConfirmar(false); });

    /* Escape cierra el modal abierto (no importa dónde esté el foco: antes
       solo cerraba si el foco ya estaba dentro del modal). */
    document.addEventListener("keydown", function (evento) {
      if (evento.key !== "Escape") { return; }
      var abierto = modalAbierto();
      if (!abierto) { return; }
      evento.preventDefault();
      if (abierto.id === "modal-confirmar") { cerrarConfirmar(false); }
      else { cerrarModal(abierto); }
    });

    /* El foco no puede salir del modal con Tab: así el teclado no se
       pierde detrás de la ventana flotante. */
    document.addEventListener("keydown", function (evento) {
      if (evento.key !== "Tab") { return; }
      var abierto = modalAbierto();
      if (!abierto) { return; }
      var focoables = Array.prototype.slice.call(abierto.querySelectorAll(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), " +
        "textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
      )).filter(function (el) {
        return el.offsetParent !== null || el === document.activeElement;
      });
      if (!focoables.length) { return; }
      var primero = focoables[0];
      var ultimo = focoables[focoables.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    });
  }

  /* -------------------------------- Init -------------------------------- */
  /* Envolver los paneles una sola vez, para que «Datos del local» y
     «Clientes» puedan mostrar el formulario ancho con la vista previa al
     costado, en lugar de partir la pantalla al medio. Se hace al arrancar
     porque mover nodos en cada cambio de pestaña sería frágil. */
  function envolverPaneles() {
    var editor = $("#vista-editor");
    if (!editor || editor.querySelector(".zona")) { return; }
    var cuerpo = editor.querySelector(".cuerpo");
    var datos = $("#panel-datos");
    var clientes = $("#panel-clientes");
    if (!cuerpo || !datos || !clientes) { return; }
    var zona = document.createElement("div");
    zona.className = "zona";
    editor.insertBefore(zona, cuerpo);
    zona.appendChild(cuerpo);
    zona.appendChild(datos);
    zona.appendChild(clientes);
  }

  function init() {
    try {
      envolverPaneles();
      conectarEventos();
      /* Desde acá los botones de ingreso los maneja este archivo; el
         listener temprano del <head> se retira solo. */
      window.BQAuthListo = true;
      reiniciarBotonesAuth();
      var pendienteAuth = typeof window.__bqTomarAuthPendiente === "function"
        ? window.__bqTomarAuthPendiente() : "";
      var vinoPorLogin = sessionStorage.getItem("BQ_LOGIN") === "1";
      var trajoToken = capturarTokenDelHash();
      if (vinoPorLogin) { sessionStorage.removeItem("BQ_LOGIN"); }
      token = tokenValidoSeparado();
      if (pendienteAuth === "token") {
        iniciarLoginConToken();
        return;
      }
      if (!token && MODO_LOCAL) { cargarEditorLocal(); return; }
      if (!token) { mostrarVista("vista-auth"); return; }
      if (trajoToken) { toast("Iniciando sesión con éxito.", "ok"); }
      cargarEditor();
    } catch (e2) {
      mostrarVista("vista-auth");
      mostrarErrorAuth("No se pudo iniciar el panel: " + e2.message);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
