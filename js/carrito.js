/* ==========================================================================
   La Boutique Cat & Dog — Carrito de pedidos
   --------------------------------------------------------------------------
   Módulo independiente (sin frameworks): guarda lo que el visitante eligió,
   lo conserva entre recargas y arma el pedido para enviarlo por WhatsApp.

   - Persistencia: localStorage con la clave BQ_CARRITO y estructura versionada.
   - Identidad: cada producto tiene un id permanente (data/pagina.json).
     La "huella" (slug del título) es solo un respaldo para carritos hechos
     antes de que existieran los ids.
   - El precio NUNCA se toma del almacenamiento como bueno: se compara con el
     catálogo actual y, si cambió, se avisa y se pide confirmación.
   - Nada se recorta: si el pedido es largo, se ofrece copiarlo completo.
   ========================================================================== */
(function () {
  "use strict";

  var CLAVE = "BQ_CARRITO";
  var VERSION = 1;
  var MAX_CANTIDAD = 99;

  var INTRO_POR_DEFECTO = "Hola, quiero realizar el siguiente pedido:";
  var CIERRE_POR_DEFECTO = "¿Me confirmás disponibilidad, precio final y forma de entrega? Gracias.";

  var items = [];            /* lo que el visitante eligió (guardado) */
  var catalogo = {};         /* id -> producto actual del catálogo */
  var pedido = {             /* mensaje general configurado en el panel */
    mensajeIntro: INTRO_POR_DEFECTO,
    mensajeCierre: CIERRE_POR_DEFECTO
  };
  var oyentes = [];
  var persistencia = true;   /* false si el navegador no deja guardar */
  var avisadoSinGuardar = false;

  /* ------------------------------ Utilidades ----------------------------- */

  function texto(v) { return String(v == null ? "" : v); }

  function slug(v) {
    return texto(v).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function precioDe(valor) {
    if (typeof window !== "undefined" && window.BQPrecio) {
      return window.BQPrecio.parsear(valor);
    }
    /* Respaldo mínimo si el módulo de precios no estuviera cargado. */
    var t = texto(valor).trim();
    if (/^\d{1,9}$/.test(t)) { return { numero: parseInt(t, 10), esNumero: true, texto: t }; }
    return { numero: null, esNumero: false, texto: t };
  }

  function formatoPrecio(valor) {
    if (typeof window !== "undefined" && window.BQPrecio) {
      return window.BQPrecio.formatear(valor);
    }
    var p = precioDe(valor);
    return p.esNumero ? "$" + p.numero : p.texto;
  }

  /* Número con separador de miles (20000 → "20.000") */
  function numeroATexto(n) {
    if (typeof window !== "undefined" && window.BQPrecio) {
      return window.BQPrecio.numeroATexto(n);
    }
    return String(n);
  }

  /* --------------------------- Almacenamiento ---------------------------- */

  function almacen() {
    try {
      if (typeof window === "undefined" || !window.localStorage) { return null; }
      return window.localStorage;
    } catch (e) { return null; }
  }

  function leerBruto() {
    var a = almacen();
    if (!a) { persistencia = false; return null; }
    try {
      var crudo = a.getItem(CLAVE);
      return crudo ? JSON.parse(crudo) : null;
    } catch (e) {
      /* Dato corrupto: se descarta el carrito (mejor vacío que roto). */
      try { a.removeItem(CLAVE); } catch (e2) {}
      return { corrupto: true };
    }
  }

  function guardar() {
    var a = almacen();
    if (!a) { persistencia = false; avisadoSinGuardar = true; return false; }
    try {
      a.setItem(CLAVE, JSON.stringify({
        version: VERSION,
        guardadoEn: Date.now(),
        items: items
      }));
      persistencia = true;
      return true;
    } catch (e) {
      persistencia = false;
      avisadoSinGuardar = true;
      return false;
    }
  }

  /* ------------------------------ Validación ---------------------------- */

  function itemValido(bruto) {
    if (!bruto || typeof bruto !== "object") { return false; }
    var id = texto(bruto.id).trim();
    var huella = texto(bruto.huella).trim();
    if (!id && !huella) { return false; }
    var cantidad = Number(bruto.cantidad);
    if (!isFinite(cantidad)) { return false; }
    cantidad = Math.floor(cantidad);
    if (cantidad < 1) { return false; }
    if (cantidad > MAX_CANTIDAD) { cantidad = MAX_CANTIDAD; }
    var precio = bruto.precioVisto;
    if (typeof precio !== "number" || !isFinite(precio)) { precio = null; }
    return {
      id: id,
      huella: huella,
      titulo: texto(bruto.titulo).trim(),
      presentacion: texto(bruto.presentacion).trim(),
      foto: texto(bruto.foto).trim(),
      cantidad: cantidad,
      precioVisto: precio,
      precioVistoTexto: texto(bruto.precioVistoTexto).trim(),
      precioConfirmado: bruto.precioConfirmado === true
    };
  }

  function cargar() {
    var bruto = leerBruto();
    if (!bruto || bruto.corrupto) { items = []; return bruto && bruto.corrupto ? "corrupto" : null; }
    if (!bruto || bruto.version !== VERSION || !Array.isArray(bruto.items)) { items = []; return null; }
    var nuevos = [];
    var vistos = {};
    bruto.items.forEach(function (b) {
      var it = itemValido(b);
      if (!it) { return; }
      var clave = it.id || ("huella:" + it.huella);
      if (vistos[clave]) {
        /* Mismo producto dos veces: se unifica sumando cantidades. */
        var previo = nuevos[vistos[clave] - 1];
        previo.cantidad = Math.min(MAX_CANTIDAD, previo.cantidad + it.cantidad);
        return;
      }
      vistos[clave] = nuevos.length + 1;
      nuevos.push(it);
    });
    items = nuevos;
    return null;
  }

  /* ------------------------------ Catálogo ------------------------------- */

  function indexarCatalogo(lista) {
    catalogo = {};
    (lista || []).forEach(function (p) {
      if (!p || !p.id) { return; }
      catalogo[p.id] = {
        id: p.id,
        titulo: texto(p.titulo),
        presentacion: texto(p.presentacion),
        foto: texto(p.foto),
        precio: p.precio
      };
    });
  }

  /* ------------------------------- API ----------------------------------- */

  function obtener() { return items.slice(); }

  function unidades() {
    return items.reduce(function (s, it) { return s + it.cantidad; }, 0);
  }

  function productosDistintos() { return items.length; }

  function avisar() {
    oyentes.forEach(function (fn) {
      try { fn(items); } catch (e) { if (window.console) console.warn(e); }
    });
  }

  function suscribir(fn) {
    if (typeof fn === "function") { oyentes.push(fn); }
  }

  function agregar(producto) {
    if (!producto || !producto.id) { return false; }
    var p = precioDe(producto.precio);
    var existente = null;
    items.forEach(function (it) { if (it.id === producto.id) { existente = it; } });

    if (existente) {
      existente.cantidad = Math.min(MAX_CANTIDAD, existente.cantidad + 1);
      /* Al volver a agregar, el visitante está viendo el producto con su
         precio actual: se actualizan la foto y la presentación, pero el
         precio guardado solo cambia cuando el visitante lo confirme. */
      if (producto.foto) { existente.foto = texto(producto.foto); }
      if (producto.presentacion) { existente.presentacion = texto(producto.presentacion); }
    } else {
      items.push({
        id: texto(producto.id),
        huella: slug(producto.titulo),
        titulo: texto(producto.titulo),
        presentacion: texto(producto.presentacion),
        foto: texto(producto.foto),
        cantidad: 1,
        precioVisto: p.esNumero ? p.numero : null,
        precioVistoTexto: p.esNumero ? formatoPrecio(producto.precio) : (p.texto || ""),
        precioConfirmado: true
      });
    }
    guardar();
    avisar();
    return true;
  }

  function cambiarCantidad(id, cantidad) {
    var n = Math.floor(Number(cantidad));
    if (!isFinite(n)) { return; }
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (!it) { return; }
    if (n <= 0) { quitar(id); return; }
    it.cantidad = Math.min(MAX_CANTIDAD, n);
    guardar();
    avisar();
  }

  function quitar(id) {
    items = items.filter(function (x) { return x.id !== id; });
    guardar();
    avisar();
  }

  function vaciar() {
    items = [];
    guardar();
    avisar();
  }

  /* ------------------------- Vista contra el catálogo -------------------- */
  /* Devuelve los items con la información ACTUAL del catálogo:
     - disponible: el producto sigue existiendo
     - precioCambiado: el precio del catálogo es distinto al que se guardó
     - precioActual: el precio vigente (nunca el del almacenamiento) */
  function vista() {
    var salida = [];
    items.forEach(function (it) {
      var actual = catalogo[it.id] || null;
      /* Respaldo: si el producto todavía no tiene id publicado pero el
         título coincide, se reconoce como el mismo producto. */
      if (!actual && it.huella) {
        Object.keys(catalogo).forEach(function (k) {
          if (actual) { return; }
          if (slug(catalogo[k].titulo) === it.huella) { actual = catalogo[k]; }
        });
      }
      var p = actual ? precioDe(actual.precio) : null;
      var precioActual = p && p.esNumero ? p.numero : null;
      var textoActual = actual ? (p.esNumero ? formatoPrecio(actual.precio) : (p.texto || "")) : "";
      var cambio = false;
      if (actual) {
        /* El precio guardado representa el último valor que el visitante
           vio y aceptó. Cualquier diferencia posterior —incluido pasar de
           un precio a «a consultar», cambiar el texto o modificar el
           importe— requiere una nueva confirmación explícita. */
        cambio = precioActual !== it.precioVisto || textoActual !== it.precioVistoTexto;
      }
      salida.push({
        id: it.id,
        titulo: actual ? actual.titulo : it.titulo,
        presentacion: actual ? actual.presentacion : it.presentacion,
        foto: actual ? (actual.foto || it.foto) : it.foto,
        cantidad: it.cantidad,
        disponible: !!actual,
        precioActual: precioActual,
        precioActualTexto: textoActual,
        precioVisto: it.precioVisto,
        precioVistoTexto: it.precioVistoTexto,
        precioCambiado: cambio,
        precioSinConfirmar: cambio
      });
    });
    return salida;
  }

  /* Confirma los cambios de precio: el visitante acepta el valor actual. */
  function confirmarPrecios() {
    var v = vista();
    items.forEach(function (it) {
      var actual = v.filter(function (x) { return x.id === it.id; })[0];
      if (!actual || !actual.precioCambiado) { return; }
      it.precioVisto = actual.precioActual;
      it.precioVistoTexto = actual.precioActualTexto;
      it.precioConfirmado = true;
    });
    guardar();
    avisar();
  }

  function hayCambiosDePrecio() {
    return vista().some(function (x) { return x.precioCambiado; });
  }

  /* ------------------------------ Mensaje -------------------------------- */

  function construirMensaje(lista, opciones) {
    var cfg = opciones || {};
    var intro = texto(cfg.mensajeIntro).trim() || INTRO_POR_DEFECTO;
    var cierre = texto(cfg.mensajeCierre).trim();
    var lineas = [];
    lineas.push(intro);
    lineas.push("");

    var total = 0;
    var todosConPrecio = true;
    var preciosConocidos = 0;
    var pendientes = 0;
    var n = 0;

    (lista || []).forEach(function (it) {
      if (!it.disponible) { return; }
      n += 1;
      lineas.push(n + ". " + (it.titulo || "Producto"));
      if (it.presentacion) { lineas.push("   Presentación: " + it.presentacion); }
      lineas.push("   Cantidad: " + it.cantidad);
      if (it.precioActual !== null && it.precioActual !== undefined) {
        preciosConocidos += 1;
        lineas.push("   Precio unitario: " + it.precioActualTexto);
        var sub = it.precioActual * it.cantidad;
        total += sub;
        lineas.push("   Subtotal: " + numeroATexto(sub));
      } else {
        todosConPrecio = false;
        pendientes += 1;
        lineas.push("   Precio: " + (it.precioActualTexto || "Precio a consultar"));
      }
      lineas.push("");
    });

    if (!n) { return ""; }

    if (todosConPrecio) {
      lineas.push("Total estimado: $" + numeroATexto(total));
    } else {
      var suma = preciosConocidos ? "$" + numeroATexto(total) : "A confirmar";
      var detalle = pendientes === 1
        ? "el precio de 1 producto queda pendiente"
        : "los precios de " + pendientes + " productos quedan pendientes";
      lineas.push("Total estimado: " + suma + " (" + detalle + " de confirmación)");
    }

    if (cierre) {
      lineas.push("");
      lineas.push(cierre);
    }
    return lineas.join("\n");
  }

  function mensajeActual() {
    var validos = vista().filter(function (x) { return x.disponible; });
    return construirMensaje(validos, pedido);
  }

  function mensajeDeEjemplo() {
    /* Vista previa del panel: un pedido de ejemplo, con un producto con
       precio y otro a consultar. */
    return construirMensaje([
      {
        titulo: "Camas y descanso",
        presentacion: "",
        cantidad: 2,
        disponible: true,
        precioActual: 20000,
        precioActualTexto: "$20.000"
      },
      {
        titulo: "Juguetes para ellos",
        presentacion: "",
        cantidad: 1,
        disponible: true,
        precioActual: null,
        precioActualTexto: ""
      }
    ], pedido);
  }

  /* ------------------------------ Arranque ------------------------------- */

  function iniciar(opciones) {
    var o = opciones || {};
    if (o.catalogo) { indexarCatalogo(o.catalogo); }
    if (o.pedido) {
      pedido = {
        mensajeIntro: texto(o.pedido.mensajeIntro).trim() || INTRO_POR_DEFECTO,
        mensajeCierre: texto(o.pedido.mensajeCierre)
      };
    }
    var problema = cargar();
    if (o.alCambiar) { suscribir(o.alCambiar); }
    avisar();
    return problema;
  }

  function setCatalogo(lista) {
    indexarCatalogo(lista);
    avisar();
  }

  function setPedido(nuevo) {
    pedido = {
      mensajeIntro: texto(nuevo && nuevo.mensajeIntro).trim() || INTRO_POR_DEFECTO,
      mensajeCierre: texto(nuevo && nuevo.mensajeCierre)
    };
    avisar();
  }

  /* Sincronización entre dos pestañas abiertas del sitio. */
  function escucharStorage() {
    if (typeof window === "undefined" || !window.addEventListener) { return; }
    window.addEventListener("storage", function (evento) {
      if (!evento || evento.key !== CLAVE) { return; }
      cargar();
      avisar();
    });
  }

  var API = {
    CLAVE: CLAVE,
    VERSION: VERSION,
    iniciar: iniciar,
    setCatalogo: setCatalogo,
    setPedido: setPedido,
    agregar: agregar,
    cambiarCantidad: cambiarCantidad,
    quitar: quitar,
    vaciar: vaciar,
    obtener: obtener,
    unidades: unidades,
    productosDistintos: productosDistintos,
    vista: vista,
    confirmarPrecios: confirmarPrecios,
    hayCambiosDePrecio: hayCambiosDePrecio,
    construirMensaje: construirMensaje,
    mensajeActual: mensajeActual,
    mensajeDeEjemplo: mensajeDeEjemplo,
    suscribir: suscribir,
    avisar: avisar,
    escucharStorage: escucharStorage,
    persistenciaDisponible: function () { return persistencia; },
    avisadoSinGuardar: function () { return avisadoSinGuardar; }
  };

  if (typeof window !== "undefined") { window.BQCarrito = API; }
  if (typeof module !== "undefined" && module.exports) { module.exports = API; }
})();
