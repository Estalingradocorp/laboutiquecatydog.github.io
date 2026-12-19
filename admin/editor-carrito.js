/* ==========================================================================
   La Boutique Cat & Dog — Simulador de carrito del panel
   --------------------------------------------------------------------------
   Permite probar el flujo de pedido dentro del panel SIN tocar el carrito
   real del sitio. El simulador mantiene sus datos únicamente en memoria:

   - No lee ni escribe localStorage.
   - No usa la clave BQ_CARRITO.
   - No comparte estado con el iframe de la vista previa.
   - Se reinicia por completo al cerrar la prueba.

   El catálogo y los mensajes salen del borrador que se está editando, por
   lo que el administrador puede comprobar el comportamiento actual —incluso
   antes de publicar— sin enviar información al sitio público.
   ========================================================================== */
(function () {
  "use strict";

  var MAX_CANTIDAD = 99;
  var INTRO_POR_DEFECTO = "Hola, quiero realizar el siguiente pedido:";
  var CIERRE_POR_DEFECTO = "¿Me confirmás disponibilidad, precio final y forma de entrega? Gracias.";

  var items = [];
  var datos = null;
  var datosSitio = null;
  var alCambiar = null;
  var numeroWhatsapp = "";

  function $(sel) { return document.querySelector(sel); }
  function crear(tag, clase, texto) {
    var el = document.createElement(tag);
    if (clase) { el.className = clase; }
    if (texto != null) { el.textContent = texto; }
    return el;
  }

  function texto(valor) { return String(valor == null ? "" : valor); }

  function precioDe(valor) {
    if (window.BQPrecio) { return window.BQPrecio.parsear(valor); }
    var t = texto(valor).trim();
    if (/^\d{1,9}$/.test(t)) {
      return { numero: parseInt(t, 10), esNumero: true, texto: t };
    }
    return { numero: null, esNumero: false, texto: t };
  }

  function formatoPrecio(valor) {
    if (window.BQPrecio) { return window.BQPrecio.formatear(valor); }
    var p = precioDe(valor);
    return p.esNumero ? "$" + p.numero : p.texto;
  }

  function numeroATexto(n) {
    if (window.BQPrecio) { return window.BQPrecio.numeroATexto(n); }
    return String(n);
  }

  function slug(valor) {
    return texto(valor).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function catalogoActual() {
    var salida = [];
    var secciones = (datos && datos.secciones) || [];
    secciones.forEach(function (seccion) {
      if (!seccion || seccion.tipo !== "productos" || seccion.oculto ||
          !Array.isArray(seccion.productos)) { return; }
      seccion.productos.forEach(function (producto, indice) {
        if (!producto) { return; }
        var id = texto(producto.id).trim() || slug(producto.titulo) || "producto-" + (indice + 1);
        salida.push({
          id: id,
          titulo: texto(producto.titulo),
          presentacion: texto(producto.presentacion),
          descripcion: texto(producto.descripcion),
          precio: producto.precio,
          foto: (producto.fotos && producto.fotos[0]) ? producto.fotos[0].foto : "",
          destacado: !!producto.destacado
        });
      });
    });
    return salida;
  }

  function configuracionPedido() {
    var pedido = (datosSitio && datosSitio.pedidos) || {};
    var tieneCierre = Object.prototype.hasOwnProperty.call(pedido, "mensajeCierre");
    return {
      mensajeIntro: texto(pedido.mensajeIntro).trim() || INTRO_POR_DEFECTO,
      /* El cierre es opcional: si existe pero está vacío, el simulador
         respeta ese vacío igual que el carrito público. */
      mensajeCierre: tieneCierre ? texto(pedido.mensajeCierre) : CIERRE_POR_DEFECTO
    };
  }

  function mensajeActual() {
    var cfg = configuracionPedido();
    var lineas = [cfg.mensajeIntro, ""];
    var total = 0;
    var preciosConocidos = 0;
    var pendientes = 0;

    items.forEach(function (item, indice) {
      var p = precioDe(precioActual(item));
      lineas.push((indice + 1) + ". " + (item.titulo || "Producto"));
      if (item.presentacion) { lineas.push("   Presentación: " + item.presentacion); }
      lineas.push("   Cantidad: " + item.cantidad);
      if (p.esNumero) {
        preciosConocidos += 1;
        lineas.push("   Precio unitario: " + formatoPrecio(precioActual(item)));
        var subtotal = p.numero * item.cantidad;
        total += subtotal;
        lineas.push("   Subtotal: " + numeroATexto(subtotal));
      } else {
        pendientes += 1;
        lineas.push("   Precio: " + (p.texto || "Precio a consultar"));
      }
      lineas.push("");
    });

    if (!items.length) { return ""; }

    if (!pendientes) {
      lineas.push("Total estimado: $" + numeroATexto(total));
    } else {
      var suma = preciosConocidos ? "$" + numeroATexto(total) : "A confirmar";
      var detalle = pendientes === 1
        ? "el precio de 1 producto queda pendiente"
        : "los precios de " + pendientes + " productos quedan pendientes";
      lineas.push("Total estimado: " + suma + " (" + detalle + " de confirmación)");
    }

    if (cfg.mensajeCierre) {
      lineas.push("");
      lineas.push(cfg.mensajeCierre);
    }
    return lineas.join("\n");
  }

  function unidades() {
    return items.reduce(function (suma, item) { return suma + item.cantidad; }, 0);
  }

  function agregar(producto) {
    if (!producto || !producto.id) { return; }
    var existente = null;
    items.forEach(function (item) {
      if (item.id === producto.id) { existente = item; }
    });
    if (existente) {
      existente.cantidad = Math.min(MAX_CANTIDAD, existente.cantidad + 1);
      if (producto.foto) { existente.foto = producto.foto; }
      existente.presentacion = producto.presentacion;
      existente.precio = producto.precio;
    } else {
      items.push({
        id: producto.id,
        titulo: producto.titulo,
        presentacion: producto.presentacion,
        precio: producto.precio,
        foto: producto.foto,
        cantidad: 1
      });
    }
    pintar();
  }

  function cambiarCantidad(id, cantidad) {
    var n = Math.floor(Number(cantidad));
    if (!isFinite(n)) { return; }
    items.forEach(function (item) {
      if (item.id !== id) { return; }
      if (n <= 0) {
        items = items.filter(function (otro) { return otro.id !== id; });
      } else {
        item.cantidad = Math.min(MAX_CANTIDAD, n);
      }
    });
    pintar();
  }

  function quitarProducto(id) {
    items = items.filter(function (item) { return item.id !== id; });
    pintar();
  }

  function vaciarPedido() {
    items = [];
    pintar();
  }

  function productoActualPorId(id) {
    var encontrado = null;
    catalogoActual().forEach(function (producto) {
      if (producto.id === id) { encontrado = producto; }
    });
    return encontrado;
  }

  /* Si el borrador cambia mientras la prueba está abierta, el pedido de
     prueba sigue el borrador actual: se actualizan los datos visibles y
     se retiran los productos que ya no existen. */
  function sincronizarItemsConCatalogo() {
    if (!datos) { return; }
    var porId = {};
    catalogoActual().forEach(function (producto) { porId[producto.id] = producto; });
    items = items.filter(function (item) { return !!porId[item.id]; });
    items.forEach(function (item) {
      var producto = porId[item.id];
      item.titulo = producto.titulo;
      item.presentacion = producto.presentacion;
      item.precio = producto.precio;
      item.foto = producto.foto;
    });
  }

  function precioActual(item) {
    var producto = productoActualPorId(item.id);
    return producto ? producto.precio : item.precio;
  }

  function crearFilaProducto(producto) {
    var tarjeta = crear("article", "carrito-prueba-producto");
    if (producto.destacado) {
      tarjeta.appendChild(crear("span", "carrito-prueba-chip es-destacado", "Destacado"));
    }

    var foto = crear("div", "carrito-prueba-producto-foto");
    if (producto.foto) {
      var imagen = crear("img");
      imagen.alt = "";
      imagen.loading = "lazy";
      try { imagen.src = new URL(producto.foto, location.origin).href; } catch (e) {}
      imagen.onerror = function () { imagen.hidden = true; };
      foto.appendChild(imagen);
    } else {
      foto.classList.add("sin-foto");
      foto.appendChild(crear("span", "carrito-prueba-sin-foto", "Sin foto"));
    }
    tarjeta.appendChild(foto);

    var info = crear("div", "carrito-prueba-producto-info");
    var titulo = crear("h4");
    titulo.textContent = producto.titulo || "Producto sin título";
    info.appendChild(titulo);
    if (producto.presentacion) {
      info.appendChild(crear("p", "carrito-prueba-presentacion", producto.presentacion));
    }
    var pie = crear("div", "carrito-prueba-producto-pie");
    var precio = precioDe(producto.precio);
    var precioEl = crear("strong", precio.esNumero ? "con-precio" : "sin-precio");
    precioEl.textContent = precio.esNumero
      ? formatoPrecio(producto.precio)
      : (precio.texto || "A consultar");
    pie.appendChild(precioEl);
    var boton = crear("button", "carrito-prueba-agregar", "+ Agregar al carrito");
    boton.type = "button";
    boton.setAttribute("aria-label", "Agregar " + (producto.titulo || "producto") + " al carrito de prueba");
    boton.setAttribute("data-accion", "agregar");
    boton.setAttribute("data-item-id", producto.id);
    boton.addEventListener("click", function () { agregar(producto); });
    pie.appendChild(boton);
    info.appendChild(pie);
    tarjeta.appendChild(info);
    return tarjeta;
  }

  function pintarCatalogo() {
    var caja = $("#carrito-prueba-productos");
    if (!caja) { return; }
    caja.innerHTML = "";
    var catalogo = catalogoActual();
    var contador = $("#carrito-prueba-contador-catalogo");
    if (contador) {
      contador.textContent = catalogo.length === 1
        ? "1 producto"
        : catalogo.length + " productos";
    }
    if (!catalogo.length) {
      var vacio = crear("div", "carrito-prueba-vacio");
      vacio.appendChild(crear("strong", "", "Todavía no hay productos"));
      vacio.appendChild(crear("p", "", "Agregá un producto en la sección Editar para probar el carrito."));
      caja.appendChild(vacio);
      return;
    }
    catalogo.forEach(function (producto) {
      caja.appendChild(crearFilaProducto(producto));
    });
  }

  function crearFilaItem(item) {
    var fila = crear("article", "carrito-prueba-item");
    var foto = crear("div", "carrito-prueba-item-foto");
    if (item.foto) {
      var imagen = crear("img");
      imagen.alt = "";
      imagen.loading = "lazy";
      try { imagen.src = new URL(item.foto, location.origin).href; } catch (e) {}
      imagen.onerror = function () { imagen.hidden = true; };
      foto.appendChild(imagen);
    } else {
      foto.classList.add("sin-foto");
    }
    fila.appendChild(foto);

    var info = crear("div", "carrito-prueba-item-info");
    var tituloItem = crear("strong", "carrito-prueba-item-titulo", item.titulo || "Producto");
    tituloItem.setAttribute("title", item.titulo || "Producto");
    info.appendChild(tituloItem);
    if (item.presentacion) {
      info.appendChild(crear("p", "carrito-prueba-presentacion", item.presentacion));
    }
    var p = precioDe(precioActual(item));
    var precio = crear("p", "carrito-prueba-item-precio" + (p.esNumero ? "" : " sin-precio"));
    precio.textContent = p.esNumero
      ? formatoPrecio(precioActual(item)) + " c/u"
      : (p.texto || "A consultar");
    info.appendChild(precio);

    var controles = crear("div", "carrito-prueba-item-controles");
    var menos = crear("button", "carrito-prueba-cantidad", "−");
    menos.type = "button";
    menos.setAttribute("aria-label", "Quitar una unidad de " + (item.titulo || "producto"));
    menos.setAttribute("data-accion", "menos");
    menos.setAttribute("data-item-id", item.id);
    menos.addEventListener("click", function () { cambiarCantidad(item.id, item.cantidad - 1); });
    controles.appendChild(menos);

    var input = crear("input", "carrito-prueba-cantidad-input");
    input.type = "number";
    input.min = "1";
    input.max = String(MAX_CANTIDAD);
    input.value = String(item.cantidad);
    input.setAttribute("aria-label", "Cantidad de " + (item.titulo || "producto"));
    input.setAttribute("data-accion", "cantidad");
    input.setAttribute("data-item-id", item.id);
    input.addEventListener("change", function () { cambiarCantidad(item.id, input.value); });
    controles.appendChild(input);

    var mas = crear("button", "carrito-prueba-cantidad", "+");
    mas.type = "button";
    mas.setAttribute("aria-label", "Agregar una unidad de " + (item.titulo || "producto"));
    mas.setAttribute("data-accion", "mas");
    mas.setAttribute("data-item-id", item.id);
    mas.addEventListener("click", function () { cambiarCantidad(item.id, item.cantidad + 1); });
    controles.appendChild(mas);

    var quitar = crear("button", "carrito-prueba-item-quitar", "Quitar");
    quitar.type = "button";
    quitar.setAttribute("aria-label", "Quitar " + (item.titulo || "producto") + " del pedido de prueba");
    quitar.setAttribute("data-accion", "quitar");
    quitar.setAttribute("data-item-id", item.id);
    quitar.addEventListener("click", function () { quitarProducto(item.id); });
    controles.appendChild(quitar);
    info.appendChild(controles);
    fila.appendChild(info);

    var subtotal = crear("p", "carrito-prueba-item-subtotal");
    if (p.esNumero) {
      subtotal.textContent = "$" + numeroATexto(p.numero * item.cantidad);
      subtotal.setAttribute("aria-label", "Subtotal: " + subtotal.textContent);
    } else {
      subtotal.textContent = "—";
      subtotal.setAttribute("aria-label", "Subtotal: precio a consultar");
    }
    fila.appendChild(subtotal);
    return fila;
  }

  function focoDePrueba() {
    var modal = $("#modal-carrito-prueba");
    var activo = document.activeElement;
    if (!modal || !activo || !modal.contains(activo)) { return null; }
    return {
      accion: activo.getAttribute("data-accion") || "",
      id: activo.getAttribute("data-item-id") || "",
      idElemento: activo.id || ""
    };
  }

  function restaurarFocoPrueba(estado) {
    if (!estado) { return; }
    var modal = $("#modal-carrito-prueba");
    if (!modal) { return; }
    var candidatos = Array.prototype.slice.call(modal.querySelectorAll(
      "button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])"
    ));
    var destino = null;
    if (estado.accion) {
      destino = candidatos.filter(function (el) {
        if (el.getAttribute("data-accion") !== estado.accion) { return false; }
        if (!estado.id) { return true; }
        return el.getAttribute("data-item-id") === estado.id;
      })[0] || null;
    }
    if (!destino && estado.idElemento) {
      destino = document.getElementById(estado.idElemento);
    }
    if (!destino || destino.disabled) {
      /* Si se quitó el último producto, el foco vuelve al primer producto
         del catálogo para que el usuario pueda seguir agregando. */
      destino = document.querySelector("#carrito-prueba-productos .carrito-prueba-agregar") ||
        modal.querySelector(".boton-x");
    }
    if (destino && !destino.disabled) {
      try { destino.focus({ preventScroll: true }); } catch (e) { destino.focus(); }
    }
  }

  function pintar() {
    var foco = focoDePrueba();
    var lista = $("#carrito-prueba-lista");
    if (!lista) { return; }
    lista.innerHTML = "";

    if (!items.length) {
      var vacio = crear("div", "carrito-prueba-vacio");
      vacio.appendChild(crear("strong", "", "Tu pedido está vacío"));
      vacio.appendChild(crear("p", "", "Agregá productos del catálogo para ver el resultado."));
      lista.appendChild(vacio);
    } else {
      items.forEach(function (item) { lista.appendChild(crearFilaItem(item)); });
    }

    var resumen = $("#carrito-prueba-resumen");
    if (resumen) {
      resumen.textContent = items.length
        ? items.length + (items.length === 1 ? " producto" : " productos") +
          " · " + unidades() + (unidades() === 1 ? " unidad" : " unidades")
        : "Todavía no agregaste productos";
    }

    var total = 0;
    var conPrecio = 0;
    var sinPrecio = 0;
    items.forEach(function (item) {
      var p = precioDe(precioActual(item));
      if (p.esNumero) {
        conPrecio += 1;
        total += p.numero * item.cantidad;
      } else {
        sinPrecio += 1;
      }
    });

    var totalEl = $("#carrito-prueba-total");
    if (totalEl) {
      totalEl.classList.remove("es-parcial");
      if (!items.length) {
        totalEl.textContent = "$0";
      } else if (!conPrecio) {
        totalEl.textContent = "A confirmar";
        totalEl.classList.add("es-parcial");
      } else {
        totalEl.textContent = "$" + numeroATexto(total);
        if (sinPrecio) { totalEl.classList.add("es-parcial"); }
      }
    }

    var nota = $("#carrito-prueba-total-nota");
    if (nota) {
      if (sinPrecio) {
        nota.textContent = sinPrecio === 1
          ? "+ 1 producto sin precio: se confirma por WhatsApp"
          : "+ " + sinPrecio + " productos sin precio: se confirman por WhatsApp";
        nota.hidden = false;
      } else {
        nota.textContent = "";
        nota.hidden = true;
      }
    }

    var mensaje = $("#carrito-prueba-texto-mensaje");
    if (mensaje) { mensaje.textContent = mensajeActual() || "Agregá un producto para ver el mensaje."; }

    var vaciar = $("#carrito-prueba-vaciar");
    if (vaciar) { vaciar.disabled = !items.length; }
    var copiar = $("#carrito-prueba-copiar");
    if (copiar) { copiar.disabled = !items.length; }
    var enviar = $("#carrito-prueba-enviar");
    if (enviar) {
      enviar.disabled = !items.length;
      enviar.title = items.length ? "Abrir WhatsApp con el pedido de prueba" : "Agregá al menos un producto";
    }

    restaurarFocoPrueba(foco);
  }

  function copiarMensaje() {
    var mensaje = mensajeActual();
    if (!mensaje) { return; }
    var listo = function () {
      if (window.BQToast) { window.BQToast("Pedido de prueba copiado.", "ok", 1800); }
    };
    var fallo = function () {
      if (window.BQToast) { window.BQToast("No se pudo copiar el pedido.", "error", 2600); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(mensaje).then(listo).catch(fallo);
      return;
    }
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

  function abrirWhatsApp() {
    var mensaje = mensajeActual();
    if (!mensaje) { return; }
    if (!numeroWhatsapp) {
      if (window.BQToast) {
        window.BQToast("No hay un número de WhatsApp configurado en el borrador.", "error", 3200);
      }
      return;
    }
    var url = "https://wa.me/" + numeroWhatsapp + "?text=" + encodeURIComponent(mensaje);
    window.open(url, "_blank", "noopener");
    if (window.BQToast) {
      window.BQToast("Abrimos WhatsApp con el pedido de prueba. No se envió ningún mensaje.", "ok", 3200);
    }
  }

  function abrir() {
    var modal = $("#modal-carrito-prueba");
    if (!modal) { return; }
    var negocio = (datosSitio && datosSitio.negocio) || {};
    numeroWhatsapp = texto(negocio.whatsapp).replace(/[^0-9]/g, "");
    pintarCatalogo();
    pintar();
    if (window.BQModales && window.BQModales.abrir) {
      window.BQModales.abrir(modal);
    } else {
      modal.hidden = false;
    }
  }

  function limpiar() {
    /* El contenido del simulador solo vive en esta variable de módulo. */
    items = [];
  }

  function cerrar() {
    /* Al cerrar se borra toda la información de la prueba. No queda en
       memoria, localStorage ni sessionStorage. */
    limpiar();
    var modal = $("#modal-carrito-prueba");
    if (modal && window.BQModales && window.BQModales.cerrar) {
      window.BQModales.cerrar(modal);
    } else if (modal) {
      modal.hidden = true;
    }
  }

  function conectar() {
    var boton = $("#boton-probar-carrito");
    if (boton && !boton.getAttribute("data-conectado")) {
      boton.setAttribute("data-conectado", "1");
      boton.addEventListener("click", abrir);
    }

    /* El cierre (X, clic afuera y Escape) lo maneja el gestor general de
       modales del panel. Ese gestor también limpia este simulador al
       cerrar, para no duplicar escuchas ni perder el foco. */

    var botonVaciar = $("#carrito-prueba-vaciar");
    if (botonVaciar && !botonVaciar.getAttribute("data-conectado")) {
      botonVaciar.setAttribute("data-conectado", "1");
      botonVaciar.addEventListener("click", vaciarPedido);
    }

    var copiar = $("#carrito-prueba-copiar");
    if (copiar && !copiar.getAttribute("data-conectado")) {
      copiar.setAttribute("data-conectado", "1");
      copiar.addEventListener("click", copiarMensaje);
    }

    var enviar = $("#carrito-prueba-enviar");
    if (enviar && !enviar.getAttribute("data-conectado")) {
      enviar.setAttribute("data-conectado", "1");
      enviar.addEventListener("click", abrirWhatsApp);
    }
  }

  window.BQCarritoPrueba = {
    configurar: function (pagina, sitio, alActualizar) {
      datos = pagina || null;
      datosSitio = sitio || null;
      alCambiar = typeof alActualizar === "function" ? alActualizar : null;
      var negocio = (datosSitio && datosSitio.negocio) || {};
      numeroWhatsapp = texto(negocio.whatsapp).replace(/[^0-9]/g, "");
      sincronizarItemsConCatalogo();
      if (!$("#modal-carrito-prueba").hidden) {
        pintarCatalogo();
        pintar();
      }
    },
    abrir: abrir,
    cerrar: cerrar,
    limpiar: limpiar,
    vaciar: vaciarPedido,
    unidades: unidades,
    obtenerItems: function () { return items.slice(); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectar);
  } else {
    conectar();
  }
})();
