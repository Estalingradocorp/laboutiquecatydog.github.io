/* ==========================================================================
   La Boutique Cat & Dog — Tarjeta de historia de cliente (RENDER COMPARTIDO)
   --------------------------------------------------------------------------
   Una sola definición de la tarjeta, usada por:
     · /clientes/            (recorrido vertical)
     · la franja de portada  (mini recorrido, markup en string)
     · el panel              (listado y vista previa en vivo)
   Así el administrador y la web pública no pueden divergir.

   Sin dependencias. No inventa contenido: si la historia no tiene testimonio,
   no se dibuja la cita; si no tiene productos, no se dibujan los chips.
   ========================================================================== */
(function () {
  "use strict";

  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function crear(tag, clase, texto) {
    var el = document.createElement(tag);
    if (clase) { el.className = clase; }
    if (texto != null) { el.textContent = texto; }
    return el;
  }
  function texto(v) { return String(v == null ? "" : v); }
  function limpiar(v) { return texto(v).trim(); }

  /* Fecha AAAA-MM-DD → partes, o null si no es válida. */
  function partesFecha(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpiar(v));
    if (!m) { return null; }
    var mes = parseInt(m[2], 10);
    var dia = parseInt(m[3], 10);
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) { return null; }
    return { anio: m[1], mes: mes, dia: dia };
  }

  function fechaCorta(h) {
    var p = partesFecha(h && h.fecha);
    if (!p) { return ""; }
    return p.dia + " " + MESES[p.mes - 1].slice(0, 3) + " " + p.anio;
  }

  function tipoMascota(h) {
    var t = limpiar(h && h.tipoMascota).toLowerCase();
    return (t === "perro" || t === "gato" || t === "otro") ? t : "otro";
  }
  function nombreTipo(t) {
    if (t === "perro") { return "Perro"; }
    if (t === "gato") { return "Gato"; }
    return "Mascota";
  }

  /* Las fotos se guardan con la ruta del sitio ("assets/img/…"). Cada página
     resuelve ese prefijo distinto: /clientes/ necesita "../", la portada y el
     panel no. Cualquier esquema raro ("javascript:…") se descarta. */
  function urlFoto(v, prefijo) {
    var s = limpiar(v);
    if (!s) { return ""; }
    if (s.charAt(0) === "/") { return s; }
    if (/^(https?:|data:image\/)/i.test(s)) { return s; }
    if (s.indexOf("..") === 0) { return s; }
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) { return ""; }
    return (prefijo || "") + s;
  }

  function idHistoria(h) { return limpiar(h && h.id) || "historia"; }

  /* ------------------------------ La tarjeta ----------------------------- */
  /* opciones:
       prefijoFoto  → "../" en /clientes/, "" en la portada y el panel
       mini         → versión compacta (franja de portada / panel)
       lazy         → true para diferir la carga (sólo fuera del recorrido)
       verHref      → si viene, "Ver la historia" es un enlace de verdad
                      (en la portada lleva a /clientes/); si no, es decorativo
                      porque la tarjeta entera abre el visor.                   */
  function render(h, indice, opciones) {
    var op = opciones || {};
    var item = crear("li", "cl-estacion" + (op.mini ? " es-mini" : ""));
    item.setAttribute("data-indice", String(indice));
    item.setAttribute("data-historia", idHistoria(h));
    item.style.setProperty("--reveal-delay", ((indice % 3) * 70) + "ms");

    var cuerpo = crear("div", "cl-estacion-cuerpo");

    /* El bloque de la foto: la foto manda y nada la tapa. El disco de
       estación es el único elemento que se le superpone (y sólo una esquina:
       es el número del camino). */
    var media = crear("div", "cl-estacion-media");

    /* Disco de estación: decorativo, por eso aria-hidden. */
    var numero = indice + 1;
    var numeral = crear("span", "cl-estacion-numeral", numero < 10 ? "0" + numero : String(numero));
    numeral.setAttribute("aria-hidden", "true");
    media.appendChild(numeral);

    /* --- La foto, protagonista --- */
    var boton = crear("button", "cl-estacion-foto");
    boton.type = "button";
    boton.setAttribute("data-cliente-abrir", idHistoria(h));
    var etiqueta = "Ver la historia de " + (limpiar(h.nombre) || "un cliente") +
      (limpiar(h.mascota) ? " y " + limpiar(h.mascota) : "");
    boton.setAttribute("aria-label", etiqueta);

    var marco = crear("span", "cl-estacion-marco");
    var img = crear("img");
    img.src = urlFoto(h.foto, op.prefijoFoto);
    img.alt = limpiar(h.alt);
    img.decoding = "async";
    if (op.lazy) { img.loading = "lazy"; }
    if (h.ancho) { img.width = h.ancho; }
    if (h.alto) { img.height = h.alto; }
    marco.appendChild(img);
    if (h.destacada === true) {
      marco.appendChild(crear("span", "cl-estacion-insignia", "Destacada"));
    }
    boton.appendChild(marco);
    media.appendChild(boton);
    cuerpo.appendChild(media);

    /* --- La información, en voz baja --- */
    var textoCaja = crear("div", "cl-estacion-texto");

    var dia = partesFecha(h.fecha);
    var meta = crear("p", "cl-estacion-meta");
    if (dia) {
      var tiempo = crear("time", "cl-estacion-fecha", fechaCorta(h));
      tiempo.setAttribute("datetime", limpiar(h.fecha));
      meta.appendChild(tiempo);
      meta.appendChild(crear("span", "cl-estacion-sep", "·"));
    }
    meta.appendChild(crear("span", "cl-estacion-tipo", nombreTipo(tipoMascota(h))));
    textoCaja.appendChild(meta);

    var titulo = crear("h3", "cl-estacion-nombre", limpiar(h.nombre) || "Cliente");
    textoCaja.appendChild(titulo);

    if (limpiar(h.mascota)) {
      textoCaja.appendChild(crear("p", "cl-estacion-mascota", "con " + limpiar(h.mascota)));
    }
    if (limpiar(h.testimonio)) {
      textoCaja.appendChild(crear("p", "cl-estacion-frase", "“" + limpiar(h.testimonio) + "”"));
    }

    var productos = Array.isArray(h.productos) ? h.productos : [];
    if (productos.length) {
      var lista = crear("ul", "cl-estacion-productos");
      productos.slice(0, 3).forEach(function (p) {
        lista.appendChild(crear("li", "cliente-chip", limpiar(p && p.titulo) || "Producto"));
      });
      if (productos.length > 3) {
        lista.appendChild(crear("li", "cliente-chip es-mas", "+" + (productos.length - 3)));
      }
      textoCaja.appendChild(lista);
    }

    var ver = op.verHref
      ? crear("a", "cl-estacion-ver", "Ver la historia")
      : crear("span", "cl-estacion-ver", "Ver la historia");
    ver.appendChild(crear("span", "cl-estacion-ver-flecha"));
    if (op.verHref) {
      ver.href = op.verHref;
    } else {
      ver.setAttribute("aria-hidden", "true");
    }
    textoCaja.appendChild(ver);

    cuerpo.appendChild(textoCaja);
    item.appendChild(cuerpo);
    return item;
  }

  /* La portada se arma con strings (js/render.js): se reutiliza exactamente
     el mismo render y se serializa, para no duplicar el markup. */
  function html(h, indice, opciones) {
    return render(h, indice, opciones).outerHTML;
  }

  window.BQTarjetaCliente = {
    MESES: MESES,
    partesFecha: partesFecha,
    fechaCorta: fechaCorta,
    urlFoto: urlFoto,
    nombreTipo: nombreTipo,
    tipoMascota: tipoMascota,
    render: render,
    html: html
  };
})();
