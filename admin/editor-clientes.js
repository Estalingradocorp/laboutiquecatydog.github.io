/* ==========================================================================
   La Boutique Cat & Dog — Panel de “Clientes”
   --------------------------------------------------------------------------
   Administra data/clientes.json (la subpágina /clientes/ y la franja de la
   portada). Es un módulo aparte, aparte del constructor de secciones, porque
   los clientes no son secciones de la portada: son historias con foto,
   consentimiento y productos relacionados.

   Reglas de publicación (mismas que en la web pública):
     · estado === "aprobada"
     · visible === true
     · consentimiento === true
     · foto y texto alternativo presentes
   Si falta algo, la historia NO se publica: el panel lo avisa con una
   insignia roja y la web directamente no la muestra.

   Cómo está organizado (reorganización del 27/11/2026):
     · El panel es una lista vertical que imita la trayectoria de la web:
       cada historia es una fila con su foto, su nombre, su fecha y su estado.
     · El editor de una historia se abre en una ventana con cabecera fija,
       cuerpo en dos columnas y pie fijo: el pie dice siempre, en vivo, si la
       historia se publica o qué falta para publicarla.
     · La información no se pide dos veces: cada dato vive en un solo lugar
       y el estado de publicación se muestra una sola vez por pantalla.
   ========================================================================== */
(function () {
  "use strict";

  var ESTADOS = [
    { id: "borrador", titulo: "Borrador" },
    { id: "pendiente", titulo: "Pendiente de revisar" },
    { id: "aprobada", titulo: "Aprobada" }
  ];

  var TIPOS_MASCOTA = [
    { id: "perro", titulo: "Perro" },
    { id: "gato", titulo: "Gato" },
    { id: "otro", titulo: "Otro" }
  ];

  var datos = null;        // data/clientes.json
  var catalogo = null;     // data/pagina.json (para los productos relacionados)
  var ganchos = {};        // { alCambiar, alElegirImagen }
  var historiaAbierta = null; // id de la historia en edición

  /* ------------------------------ Utilidades ----------------------------- */
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function crear(tag, clase, texto) {
    var el = document.createElement(tag);
    if (clase) { el.className = clase; }
    if (texto != null) { el.textContent = texto; }
    return el;
  }
  function texto(v) { return String(v == null ? "" : v); }
  function limpiar(v) { return texto(v).trim(); }
  function normalizar(v) {
    return String(v == null ? "" : v).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function slug(v) { return normalizar(v) || "historia"; }

  /* Las fotos se guardan con la ruta del sitio ("assets/img/…"). El panel
     vive en /admin/, así que hay que resolverlas contra la raíz: si no,
     el navegador buscaría /admin/assets/img/… y la foto no aparecería.
     Las fotos recién subidas todavía no están en la web: si el selector
     las tiene en memoria, se muestran desde ahí. */
  function urlImagen(ruta) {
    var limpia = limpiar(ruta);
    if (!limpia) { return ""; }
    var subidas = window.BQ_SUBIDAS || {};
    if (subidas[limpia]) { return subidas[limpia]; }
    try { return new URL(limpia, location.origin).href; } catch (e) { return ""; }
  }

  /* ------------------------------ Modelo --------------------------------- */
  function pagina() {
    if (!datos.pagina || typeof datos.pagina !== "object") { datos.pagina = {}; }
    return datos.pagina;
  }

  function historias() {
    if (!Array.isArray(datos.historias)) { datos.historias = []; }
    return datos.historias;
  }

  function historiaPorId(id) {
    var lista = historias();
    for (var i = 0; i < lista.length; i++) {
      if (lista[i] && lista[i].id === id) { return lista[i]; }
    }
    return null;
  }

  function idUnico(base) {
    var usados = {};
    historias().forEach(function (h) { if (h && h.id) { usados[h.id] = true; } });
    var id = base;
    var n = 2;
    while (usados[id]) { id = base + "-" + n; n += 1; }
    return id;
  }

  function nuevaHistoria() {
    /* Una historia nueva nace aprobada y visible: la carga el negocio, no un
       visitante, así que no tiene sentido que arranque oculta y pendiente
       (eso obligaba a buscar y cambiar tres cosas más antes de publicar).
       El consentimiento sigue arrancando apagado a propósito: es el único
       requisito que debe ser una decisión explícita. */
    return {
      id: idUnico("historia-" + Date.now().toString(36)),
      nombre: "",
      mascota: "",
      tipoMascota: "perro",
      foto: "",
      alt: "",
      ancho: 0,
      alto: 0,
      testimonio: "",
      productos: [],
      consentimiento: false,
      fechaConsentimiento: "",
      origenConsentimiento: "",
      estado: "aprobada",
      visible: true,
      destacada: false,
      fecha: new Date().toISOString().slice(0, 10)
    };
  }

  /* ---------------------- Reglas de publicación ------------------------- */
  function problemas(h) {
    var lista = [];
    if (!h || typeof h !== "object") { return ["La historia está vacía."]; }
    if (!limpiar(h.nombre)) { lista.push("Falta el nombre del cliente."); }
    if (!limpiar(h.foto)) { lista.push("Falta la foto."); }
    if (!limpiar(h.alt)) { lista.push("Falta el texto alternativo de la foto."); }
    if (h.consentimiento !== true) { lista.push("Falta el consentimiento para publicar."); }
    if (limpiar(h.estado).toLowerCase() !== "aprobada") { lista.push("La historia todavía no está aprobada."); }
    if (h.visible !== true) { lista.push("La historia está oculta."); }
    return lista;
  }

  function esPublicable(h) { return problemas(h).length === 0; }

  function estadoTexto(h) {
    var e = limpiar(h && h.estado).toLowerCase();
    for (var i = 0; i < ESTADOS.length; i++) {
      if (ESTADOS[i].id === e) { return ESTADOS[i].titulo; }
    }
    return "Sin estado";
  }

  function nombreTipo(t) {
    var id = limpiar(t).toLowerCase();
    for (var i = 0; i < TIPOS_MASCOTA.length; i++) {
      if (TIPOS_MASCOTA[i].id === id) { return TIPOS_MASCOTA[i].titulo; }
    }
    return "Mascota";
  }

  /* --------------------- Fechas (orden de la trayectoria) ---------------- */
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function partesFecha(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpiar(v));
    if (!m) { return null; }
    var mes = parseInt(m[2], 10);
    var dia = parseInt(m[3], 10);
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) { return null; }
    return { anio: m[1], mes: mes, dia: dia };
  }

  function fechaCorta(v) {
    var p = partesFecha(v);
    if (!p) { return ""; }
    return p.dia + " " + MESES[p.mes - 1].slice(0, 3) + " " + p.anio;
  }

  /* ¿La fecha guardada es un día real? Sirve para los selectores de fecha:
     el navegador los rechazaría (por ejemplo 31 de febrero) y dejaría el
     campo vacío, borrando un dato sin avisar. */
  function fechaISOValida(v) {
    var p = partesFecha(v);
    if (!p) { return false; }
    var d = new Date(Number(p.anio), p.mes - 1, p.dia);
    return d.getFullYear() === Number(p.anio) &&
      d.getMonth() === p.mes - 1 && d.getDate() === p.dia;
  }

  /* La trayectoria se ordena por fecha: la más antigua arriba. */
  function ordenarPorFecha(lista) {
    return lista.slice().sort(function (a, b) {
      var fa = partesFecha(a.fecha);
      var fb = partesFecha(b.fecha);
      if (fa && fb) {
        if (fa.anio !== fb.anio) { return fa.anio < fb.anio ? -1 : 1; }
        if (fa.mes !== fb.mes) { return fa.mes < fb.mes ? -1 : 1; }
        if (fa.dia !== fb.dia) { return fa.dia < fb.dia ? -1 : 1; }
        return 0;
      }
      if (fa) { return -1; }
      if (fb) { return 1; }
      return 0;
    });
  }

  /* ------------------------- Productos del catálogo ---------------------- */
  function productosCatalogo() {
    var salida = [];
    var secciones = (catalogo && Array.isArray(catalogo.secciones)) ? catalogo.secciones : [];
    secciones.forEach(function (s) {
      if (!s || s.tipo !== "productos" || s.oculto || !Array.isArray(s.productos)) { return; }
      s.productos.forEach(function (p) {
        if (!p) { return; }
        salida.push({ id: limpiar(p.id), titulo: limpiar(p.titulo) || "Producto" });
      });
    });
    return salida;
  }

  /* ------------------------------ Avisos --------------------------------- */
  /* BQToast es una función (no un objeto): los avisos del panel aparecen
     en pantalla en lugar de quedarse en la consola. */
  function avisar(mensaje, tipo) {
    if (typeof window.BQToast === "function") {
      window.BQToast(mensaje, tipo);
      return;
    }
    if (window.BQToast && typeof window.BQToast.mostrar === "function") {
      window.BQToast.mostrar(mensaje, tipo);
      return;
    }
    if (window.console) {
      if (tipo === "error") { console.warn(mensaje); } else { console.log(mensaje); }
    }
  }

  function cambio() {
    if (typeof ganchos.alCambiar === "function") { ganchos.alCambiar(); }
    /* El pie del editor dice si la historia se publica o no: se actualiza
       al vuelo, sin cerrar y volver a abrir la ventana. */
    actualizarAvisoPie();
    /* Y la vista previa muestra la trayectoria con este cambio. */
    actualizarPrevio();
  }

  /* Refleja en el pie del modal (y en la etiqueta de la cabecera) si la
     historia está lista para publicarse. */
  function actualizarAvisoPie() {
    var aviso = $("#modal-cliente .cl-form-aviso");
    var h = historiaAbierta ? historiaPorId(historiaAbierta) : null;
    var lista = problemas(h);
    var hay = lista.length > 0;

    if (aviso) {
      var titulo = aviso.querySelector(".cl-form-aviso-titulo");
      var detalle = aviso.querySelector(".cl-form-aviso-detalle");
      if (titulo) {
        titulo.textContent = hay
          ? "No se va a publicar todavía."
          : "Esta historia se va a publicar en la web.";
      }
      if (detalle) {
        detalle.textContent = hay ? lista.join(" ") : "Sin pendientes.";
      }
      aviso.classList.toggle("es-alerta", hay);
      aviso.classList.toggle("es-ok", !hay);
    }

    /* La cabecera lleva un resumen corto: el detalle está en el pie. */
    var chip = $("#cliente-estado-chip");
    if (chip) {
      chip.textContent = hay ? "No se publica" : "Se publica";
      chip.classList.toggle("es-alerta", hay);
      chip.classList.toggle("es-ok", !hay);
    }
  }

  /* --------------------------- Campos de formulario ---------------------- */
  /* Un solo constructor para todos los campos del panel: texto, área de
     texto, lista desplegable y fecha. Así todos se ven igual. */
  function campo(meta, valor, alCambiar) {
    var wrap = crear("div", "campo");
    var etiqueta = crear("label", "campo-etiqueta", meta.etiqueta);
    var id = "cl-" + meta.clave + "-" + Math.random().toString(36).slice(2, 7);
    etiqueta.setAttribute("for", id);
    wrap.appendChild(etiqueta);

    var el;
    if (meta.tipo === "textarea") {
      el = crear("textarea", "campo-input");
      el.rows = meta.filas || 3;
      el.value = valor == null ? "" : valor;
      el.addEventListener("input", function () { alCambiar(el.value); });
    } else if (meta.tipo === "select") {
      el = crear("select", "campo-input");
      (meta.opciones || []).forEach(function (o) {
        var op = crear("option", null, o.titulo);
        op.value = o.id;
        if (o.id === valor) { op.selected = true; }
        el.appendChild(op);
      });
      el.addEventListener("change", function () { alCambiar(el.value); });
    } else if (meta.tipo === "date") {
      el = crear("input", "campo-input");
      el.type = "date";
      /* Sólo se muestra una fecha real: el navegador rechaza las demás y
         el campo quedaría vacío sin que se note. */
      el.value = fechaISOValida(valor) ? valor : "";
      el.addEventListener("input", function () { alCambiar(el.value); });
    } else {
      el = crear("input", "campo-input");
      el.type = "text";
      el.value = valor == null ? "" : valor;
      el.addEventListener("input", function () { alCambiar(el.value); });
    }
    el.id = id;
    wrap.appendChild(el);

    if (meta.pista) {
      wrap.appendChild(crear("p", "campo-pista", meta.pista));
    }
    if (meta.nota) {
      wrap.appendChild(crear("p", "campo-nota", meta.nota));
    }
    return wrap;
  }

  /* Igual que campo(), pero la pista va DENTRO del campo como marcador de
     posición: una línea menos de texto chico por campo y la misma ayuda. */
  function campoSimple(meta, valor, alCambiar) {
    var wrap = crear("div", "campo");
    var etiqueta = crear("label", "campo-etiqueta", meta.etiqueta);
    var id = "cl-" + meta.clave + "-" + Math.random().toString(36).slice(2, 7);
    etiqueta.setAttribute("for", id);
    wrap.appendChild(etiqueta);
    var input = crear(meta.tipo === "textarea" ? "textarea" : "input", "campo-input");
    if (meta.tipo === "textarea") { input.rows = meta.filas || 3; } else { input.type = "text"; }
    input.id = id;
    input.value = valor == null ? "" : valor;
    if (meta.pista) { input.placeholder = meta.pista; }
    input.addEventListener("input", function () { alCambiar(input.value); });
    wrap.appendChild(input);
    return wrap;
  }

  /* ------------------------- Cabecera de la página ----------------------- */
  function construirCabecera() {
    var caja = crear("section", "cl-seccion-texto");
    var cabecera = crear("div", "cl-seccion-cabecera");
    cabecera.appendChild(crear("h3", "cl-seccion-titulo", "Texto de la página"));
    cabecera.appendChild(crear("p", "cl-panel-ayuda",
      "Se ve al entrar a /clientes/ y en la franja de la portada."));
    caja.appendChild(cabecera);

    var p = pagina();
    var campos = [
      { clave: "eyebrow", etiqueta: "Antetítulo", tipo: "text", pista: "Palabra o frase corta, en mayúsculas." },
      { clave: "titulo", etiqueta: "Título", tipo: "text", pista: "Por ejemplo: Nuestros clientes" },
      { clave: "intro", etiqueta: "Introducción", tipo: "textarea", filas: 3, pista: "Una o dos líneas." }
    ];
    var grid = crear("div", "cl-texto-grid");
    campos.forEach(function (meta) {
      grid.appendChild(campoSimple(meta, p[meta.clave] || "", function (v) {
        p[meta.clave] = v;
        cambio();
      }));
    });
    caja.appendChild(grid);
    return caja;
  }

  /* ------------------------- Tarjeta de una historia --------------------- */
  function construirTarjeta(h) {
    var tarjeta = crear("article", "cl-tarjeta");
    tarjeta.setAttribute("data-historia", h.id);

    var miniatura = crear("div", "cl-tarjeta-miniatura");
    if (limpiar(h.foto)) {
      var img = crear("img");
      img.src = urlImagen(h.foto);
      img.alt = limpiar(h.alt) || "Foto de " + (limpiar(h.nombre) || "un cliente");
      img.loading = "lazy";
      miniatura.appendChild(img);
    } else {
      miniatura.appendChild(crear("span", "cl-tarjeta-sinfoto", "Sin foto"));
    }
    tarjeta.appendChild(miniatura);

    var cuerpo = crear("div", "cl-tarjeta-cuerpo");

    var nombre = crear("h4", "cl-tarjeta-nombre", limpiar(h.nombre) || "Historia sin nombre");
    cuerpo.appendChild(nombre);

    /* Mascota, tipo y fecha en UNA línea: antes eran tres renglones
       apilados y cada ficha se estiraba mucho hacia abajo. */
    var meta = crear("p", "cl-tarjeta-meta");
    var partes = [];
    if (limpiar(h.mascota)) { partes.push(limpiar(h.mascota)); }
    partes.push(nombreTipo(h.tipoMascota));
    meta.appendChild(crear("span", "cl-tarjeta-sub", partes.join(" · ")));
    var fecha = crear("span", "cl-tarjeta-fecha");
    fecha.textContent = limpiar(h.fecha)
      ? fechaCorta(h.fecha)
      : "Sin fecha";
    meta.appendChild(fecha);
    cuerpo.appendChild(meta);

    var problemasH = problemas(h);
    if (problemasH.length) {
      var aviso = crear("ul", "cl-tarjeta-problemas");
      problemasH.slice(0, 3).forEach(function (p) {
        aviso.appendChild(crear("li", null, p));
      });
      cuerpo.appendChild(aviso);
    }
    tarjeta.appendChild(cuerpo);

    var insignias = crear("div", "cl-tarjeta-insignias");
    insignias.appendChild(crear("span", "cl-insignia es-estado", estadoTexto(h)));
    if (h.consentimiento === true) {
      insignias.appendChild(crear("span", "cl-insignia es-consentimiento", "Con consentimiento"));
    } else {
      insignias.appendChild(crear("span", "cl-insignia es-alerta", "Sin consentimiento"));
    }
    if (h.destacada === true) {
      insignias.appendChild(crear("span", "cl-insignia es-destacada", "Destacada"));
    }
    /* Un solo aviso de publicación: antes se veían «Visible» y «No se
       publica» juntos y parecían contradecirse. */
    if (esPublicable(h)) {
      insignias.appendChild(crear("span", "cl-insignia es-publicada", "Se publica"));
    } else {
      insignias.appendChild(crear("span", "cl-insignia es-alerta", "No se publica"));
    }

    var acciones = crear("div", "cl-tarjeta-acciones");
    acciones.appendChild(boton("Editar", "btn-borde btn-chico", function () { abrirHistoria(h.id); }));
    acciones.appendChild(boton("Duplicar", "btn-ty btn-chico", function () { duplicar(h.id); }));
    acciones.appendChild(boton(h.visible === true ? "Ocultar" : "Mostrar", "btn-ty btn-chico", function () {
      alternarVisible(h.id);
    }));
    var btnBorrar = boton("Eliminar", "btn-ty btn-chico es-peligro", function () { eliminar(h.id); });
    btnBorrar.title = "Eliminar la historia";
    acciones.appendChild(btnBorrar);

    var lateral = crear("div", "cl-tarjeta-lateral");
    lateral.appendChild(insignias);
    lateral.appendChild(acciones);
    tarjeta.appendChild(lateral);

    return tarjeta;
  }

  function boton(textoBoton, clase, alHacerClic) {
    var b = crear("button", clase, textoBoton);
    b.type = "button";
    b.addEventListener("click", alHacerClic);
    return b;
  }

  /* ------------------------------ Acciones ------------------------------- */
  function duplicar(id) {
    var original = historiaPorId(id);
    if (!original) { return; }
    var copia = JSON.parse(JSON.stringify(original));
    copia.id = idUnico(slug(copia.nombre || "historia") + "-copia");
    /* La copia nunca queda visible ni aprobada: se edita y se aprueba. */
    copia.estado = "pendiente";
    copia.visible = false;
    copia.destacada = false;
    copia.consentimiento = false;
    copia.fechaConsentimiento = "";
    /* El origen del permiso es de la historia original: si se quedara, la
       copia parecería tener permiso registrado cuando no lo tiene. */
    copia.origenConsentimiento = "";
    var lista = historias();
    var indice = lista.indexOf(original);
    lista.splice(indice + 1, 0, copia);
    cambio();
    render();
    avisar("Historia duplicada. Revisala y volvé a registrar el consentimiento antes de publicarla.");
  }

  function alternarVisible(id) {
    var h = historiaPorId(id);
    if (!h) { return; }
    h.visible = h.visible === true ? false : true;
    cambio();
    render();
  }

  function eliminar(id) {
    var h = historiaPorId(id);
    if (!h) { return; }
    var nombre = limpiar(h.nombre) || "esta historia";
    var pregunta = "¿Eliminar la historia de " + nombre + "? Esto borra también su foto y su consentimiento del contenido.";
    var borrar = function () {
      var lista = historias();
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].id === id) { lista.splice(i, 1); break; }
      }
      cambio();
      render();
      avisar("Historia eliminada. Si la publicaste, se va de la web al publicar.");
    };
    /* El mismo diálogo de confirmación que usa el resto del panel: el
       cuadro gris del navegador desentonaba y no sigue el foco. */
    if (window.BQConfirmar) {
      window.BQConfirmar(pregunta, borrar);
      return;
    }
    if (window.confirm(pregunta)) { borrar(); }
  }

  /* ------------------------- Editor de una historia ---------------------- */
  /* Bloque con título y ayuda: todos los bloques del editor se arman
     igual para que se lean como una sola ficha. */
  function bloqueModal(titulo, ayuda) {
    var bloque = crear("section", "cl-form-bloque");
    var cabecera = crear("div", "cl-form-bloque-cab");
    cabecera.appendChild(crear("h4", "cl-form-titulo", titulo));
    if (ayuda) { cabecera.appendChild(crear("p", "cl-panel-ayuda", ayuda)); }
    bloque.appendChild(cabecera);
    return bloque;
  }

  /* Casilla con su título y su detalle: se usa para el consentimiento y
     para las opciones de aparición. */
  function casilla(titulo, detalle, marcado, alCambiar) {
    var label = crear("label", "cl-check");
    var input = crear("input");
    input.type = "checkbox";
    input.checked = marcado === true;
    input.addEventListener("change", function () { alCambiar(input.checked); });
    label.appendChild(input);
    var textoSpan = crear("span", "cl-check-texto");
    textoSpan.appendChild(crear("strong", null, titulo));
    if (detalle) { textoSpan.appendChild(crear("span", "cl-check-detalle", detalle)); }
    label.appendChild(textoSpan);
    return label;
  }

  function abrirHistoria(id) {
    var h = historiaPorId(id);
    if (!h) { return; }
    historiaAbierta = id;
    var cuerpo = $("#cliente-form-cuerpo");
    if (!cuerpo) { return; }
    cuerpo.innerHTML = "";
    /* Dos columnas: a la izquierda lo que se cuenta (foto, datos, productos)
       y a la derecha lo que decide si sale (publicación). */
    var colIzq = crear("div", "cl-form-columna");
    var colDer = crear("div", "cl-form-columna");
    cuerpo.appendChild(colIzq);
    cuerpo.appendChild(colDer);

    /* --- 1. Foto y texto alternativo (van juntos: uno describe al otro) --- */
    var bloqueFoto = bloqueModal("Foto",
      "La foto es lo más importante: usá una imagen clara de la persona con su mascota.");

    var panelFoto = crear("div", "cl-foto-panel");
    var columnaFoto = crear("div", "cl-foto-columna");
    var previa = crear("div", "cl-form-previa");
    if (limpiar(h.foto)) {
      var img = crear("img");
      img.src = urlImagen(h.foto);
      img.alt = limpiar(h.alt) || "Foto de " + (limpiar(h.nombre) || "un cliente");
      previa.appendChild(img);
    } else {
      previa.appendChild(crear("span", "cl-form-sinfoto", "Todavía no hay foto"));
    }
    var accionesFoto = crear("div", "cl-form-foto-acciones");
    accionesFoto.appendChild(boton(limpiar(h.foto) ? "Cambiar foto" : "Elegir foto", "btn-borde btn-chico", function () {
      pedirImagen(h.id);
    }));
    if (limpiar(h.foto)) {
      accionesFoto.appendChild(boton("Quitar", "btn-ty btn-chico es-peligro", function () {
        h.foto = ""; h.alt = ""; h.ancho = 0; h.alto = 0;
        cambio(); abrirHistoria(h.id); render();
      }));
    }
    previa.appendChild(accionesFoto);
    columnaFoto.appendChild(previa);
    panelFoto.appendChild(columnaFoto);

    var columnaAlt = crear("div", "cl-foto-columna");
    columnaAlt.appendChild(campo({
      clave: "alt", etiqueta: "Texto alternativo de la foto", tipo: "textarea", filas: 3,
      pista: "Describe la imagen para quien no la ve: «Marina junto a su perro Toto en el local»."
    }, h.alt || "", function (v) { h.alt = v; cambio(); }));
    panelFoto.appendChild(columnaAlt);
    bloqueFoto.appendChild(panelFoto);
    colIzq.appendChild(bloqueFoto);

    /* --- 2. Quién es --- */
    var bloqueDatos = bloqueModal("La historia", "Los datos que se ven en la trayectoria.");
    var gridDatos = crear("div", "cl-campos-grid");
    gridDatos.appendChild(campo({
      clave: "nombre", etiqueta: "Nombre del cliente", tipo: "text",
      pista: "Nombre de pila o alias. No hace falta el apellido."
    }, h.nombre || "", function (v) { h.nombre = v; cambio(); }));
    gridDatos.appendChild(campo({
      clave: "mascota", etiqueta: "Nombre de la mascota", tipo: "text",
      pista: "Por ejemplo: Toto"
    }, h.mascota || "", function (v) { h.mascota = v; cambio(); }));
    gridDatos.appendChild(campo({
      clave: "tipoMascota", etiqueta: "Tipo de mascota", tipo: "select",
      opciones: TIPOS_MASCOTA
    }, limpiar(h.tipoMascota).toLowerCase() || "perro", function (v) { h.tipoMascota = v; cambio(); }));
    gridDatos.appendChild(campo({
      clave: "fecha", etiqueta: "Fecha de la historia", tipo: "date",
      pista: "Ordena la trayectoria: la más antigua arriba."
    }, h.fecha || "", function (v) { h.fecha = v; cambio(); }));
    bloqueDatos.appendChild(gridDatos);
    colIzq.appendChild(bloqueDatos);

    /* --- 3. Publicación: el permiso, que es lo único realmente obligatorio --- */
    var bloqueEstado = bloqueModal("Publicación",
      "Con el permiso marcado y los datos de arriba, la historia sale sola en la web.");

    var grupoPermiso = crear("div", "cl-sub-bloque");
    grupoPermiso.appendChild(crear("p", "cl-sub-titulo", "Permiso para publicar"));

    /* Con marcar la casilla alcanza: la fecha se guarda sola en el momento de
       marcarla. Los dos campos de detalle (fecha y dónde se pidió) quedan en
       «Más opciones», para el que quiera dejar el registro. */
    grupoPermiso.appendChild(casilla(
      "La persona autorizó publicar su foto y la de su mascota.",
      "Al marcarla se guarda la fecha. Nada más.",
      h.consentimiento === true,
      function (v) {
        h.consentimiento = v;
        if (v && !limpiar(h.fechaConsentimiento)) {
          h.fechaConsentimiento = new Date().toISOString().slice(0, 10);
          var inputFechaP = campoFechaConsent.querySelector("input");
          if (inputFechaP) { inputFechaP.value = h.fechaConsentimiento; }
        }
        cambio();
        render();
      }
    ));
    bloqueEstado.appendChild(grupoPermiso);
    colDer.appendChild(bloqueEstado);

    /* --- 4. Lo secundario, plegado para que no asuste al abrir la ventana --- */
    var masOpciones = crear("details", "cl-mas-opciones");
    var resumenMas = crear("summary", null, "Más opciones (testimonio, productos, estado)");
    masOpciones.appendChild(resumenMas);
    var interiorMas = crear("div", "cl-mas-interior");

    /* Detalle del permiso: se llena solo al marcar la casilla, así que no
       hace falta verlo en el camino principal. */
    var gridPermiso = crear("div", "cl-campos-grid");
    var campoFechaConsent = campo({
      clave: "fechaConsentimiento", etiqueta: "Fecha del consentimiento", tipo: "date"
    }, h.fechaConsentimiento || "", function (v) { h.fechaConsentimiento = v; cambio(); });
    gridPermiso.appendChild(campoFechaConsent);
    gridPermiso.appendChild(campo({
      clave: "origenConsentimiento", etiqueta: "Dónde se pidió el consentimiento", tipo: "text",
      pista: "Por ejemplo: WhatsApp, en el local, por Instagram."
    }, h.origenConsentimiento || "", function (v) { h.origenConsentimiento = v; cambio(); }));
    interiorMas.appendChild(gridPermiso);
    masOpciones.appendChild(interiorMas);

    var bloqueTestimonio = bloqueModal("Testimonio");
    bloqueTestimonio.appendChild(campo({
      clave: "testimonio", etiqueta: "Palabras del cliente", tipo: "textarea", filas: 3,
      pista: "Opcional. Un texto corto y aprobado por el cliente."
    }, h.testimonio || "", function (v) { h.testimonio = v; cambio(); }));
    interiorMas.appendChild(bloqueTestimonio);

    var bloqueProductos = bloqueModal("Productos que compró",
      "Se eligen del catálogo: la página muestra un enlace a cada producto.");
    var listaProductos = productosCatalogo();
    if (!listaProductos.length) {
      bloqueProductos.appendChild(crear("p", "form-vacio", "No hay productos en el catálogo todavía."));
    } else {
      var caja = crear("div", "cl-productos-caja");
      listaProductos.forEach(function (p) {
        var elegido = Array.isArray(h.productos) && h.productos.some(function (x) { return x && x.id === p.id; });
        var chip = crear("button", "cl-producto-chip" + (elegido ? " is-activo" : ""), p.titulo);
        chip.type = "button";
        chip.setAttribute("aria-pressed", elegido ? "true" : "false");
        chip.addEventListener("click", function () {
          if (!Array.isArray(h.productos)) { h.productos = []; }
          var pos = -1;
          h.productos.forEach(function (x, i) { if (x && x.id === p.id) { pos = i; } });
          if (pos >= 0) {
            h.productos.splice(pos, 1);
          } else {
            h.productos.push({ id: p.id, titulo: p.titulo });
          }
          chip.classList.toggle("is-activo", pos < 0);
          chip.setAttribute("aria-pressed", pos < 0 ? "true" : "false");
          cambio();
        });
        caja.appendChild(chip);
      });
      bloqueProductos.appendChild(caja);
    }
    interiorMas.appendChild(bloqueProductos);

    var grupoAparece = crear("div", "cl-sub-bloque");
    grupoAparece.appendChild(crear("p", "cl-sub-titulo", "Dónde aparece"));
    grupoAparece.appendChild(casilla(
      "Visible en la web",
      "Se muestra en la trayectoria de /clientes/.",
      h.visible === true,
      function (v) { h.visible = v; cambio(); render(); }
    ));
    grupoAparece.appendChild(casilla(
      "Destacada",
      "Se marca con una etiqueta y tiene lugar en la franja de la portada.",
      h.destacada === true,
      function (v) { h.destacada = v; cambio(); render(); }
    ));
    interiorMas.appendChild(grupoAparece);

    /* El estado también queda acá: con el botón «Publicar historia» ya no
       hace falta andar buscando este desplegable. */
    var bloqueEstadoAvanzado = bloqueModal("Estado de la historia");
    bloqueEstadoAvanzado.appendChild(campo({
      clave: "estado", etiqueta: "Estado", tipo: "select", opciones: ESTADOS
    }, limpiar(h.estado).toLowerCase() || "pendiente", function (v) { h.estado = v; cambio(); render(); }));
    interiorMas.appendChild(bloqueEstadoAvanzado);

    /* El plegable va al final del cuerpo, después de las dos columnas: así el
       permiso sigue siendo la primera casilla de la ventana (el pie y las
       pruebas cuentan con eso). */
    cuerpo.appendChild(masOpciones);

    /* --- Apertura de la ventana --- */
    var modal = $("#modal-cliente");
    if (modal) {
      if (window.BQModales && window.BQModales.abrir) {
        window.BQModales.abrir(modal);
      } else {
        modal.hidden = false;
      }
    }
    var tituloModal = $("#cliente-form-titulo");
    if (tituloModal) {
      tituloModal.textContent = limpiar(h.nombre) ? "Editar: " + limpiar(h.nombre) : "Editar historia";
    }
    var subModal = $("#cliente-form-sub");
    if (subModal) {
      subModal.textContent = limpiar(h.mascota)
        ? limpiar(h.nombre || "El cliente") + " y " + limpiar(h.mascota)
        : "Historia de cliente";
    }
    actualizarAvisoPie();
  }

  function cerrarHistoria() {
    historiaAbierta = null;
    var modal = $("#modal-cliente");
    if (!modal) { return; }
    if (window.BQModales && window.BQModales.cerrar) {
      window.BQModales.cerrar(modal);
    } else {
      modal.hidden = true;
    }
  }

  /* Vuelve a pintar la historia que está abierta en el modal (por ejemplo
     después de deshacer un cambio: si no, la ventana mostraría datos
     viejos y la clienta creería que el deshacer no funcionó). */
  function refrescarHistoriaAbierta() {
    var modal = $("#modal-cliente");
    if (!modal || modal.hidden || !historiaAbierta) { return; }
    if (!historiaPorId(historiaAbierta)) {
      /* La historia ya no existe (se borró o se deshizo el borrado). */
      cerrarHistoria();
      return;
    }
    abrirHistoria(historiaAbierta);
  }

  function pedirImagen(id) {
    if (typeof ganchos.alElegirImagen === "function") {
      ganchos.alElegirImagen(id);
      return;
    }
    if (window.BQMedia) {
      window.BQMedia.abrir({
        titulo: "Elegir foto del cliente",
        tipo: "foto",
        alElegir: function (media) { aplicarImagen(id, media); }
      });
    }
  }

  function aplicarImagen(id, media) {
    var h = historiaPorId(id);
    if (!h || !media) { return; }
    h.foto = media.imagen;
    if (media.ancho) { h.ancho = media.ancho; h.alto = media.alto; }
    if (!limpiar(h.alt)) {
      h.alt = (limpiar(h.nombre) ? limpiar(h.nombre) : "Cliente") +
        (limpiar(h.mascota) ? " con " + limpiar(h.mascota) : "");
    }
    cambio();
    if (historiaAbierta === id) { abrirHistoria(id); }
    render();
  }

  /* --------------------- Vista previa de /clientes/ ---------------------- */
  /* Muestra la trayectoria REAL con el borrador (lo que todavía no está
     publicado), al lado del editor. Es un iframe propio: no interfiere con la
     vista previa de la portada ni con el rerender general del panel. */
  var previoMarco = null;   // el iframe se crea UNA vez y se re-engancha

  function crearPrevio() {
    if (previoMarco) { return previoMarco; }
    var marco = crear("iframe");
    marco.className = "cl-previo-marco";
    marco.title = "Vista previa de la página de clientes";
    marco.setAttribute("loading", "lazy");
    marco.addEventListener("load", function () {
      /* Primero se bloquea la interacción y después se pinta: así ni un clic
         durante la carga puede abrir algo dentro del previo. */
      hacerPrevioDeSoloLectura();
      actualizarPrevio();
    });
    /* Se carga una sola vez por sesión de pestaña: recargarla a cada tecla
       sería volver a bajar la página entera sin parar. */
    marco.src = location.origin + "/clientes/?t=" + Date.now();
    previoMarco = marco;
    return marco;
  }

  /* La vista previa es para MIRAR. Si se puede tocar, un clic en una historia
     abre el visor dentro del iframe: aparece un fondo negro a pantalla
     completa que se va con otro clic y parece un error. Con `inert` nada se
     abre ni navega, y el desplazamiento con la rueda sigue funcionando. */
  function hacerPrevioDeSoloLectura() {
    var marco = previoMarco;
    if (!marco || !marco.contentWindow) { return; }
    try {
      var doc = marco.contentWindow.document;
      if (doc && doc.body) { doc.body.inert = true; }
    } catch (e) {
      /* El iframe todavía no está listo: se vuelve a intentar en el próximo
         repintado, que es enseguida. */
    }
  }

  /* Le pasa el borrador al iframe para que repinte la trayectoria. */
  function actualizarPrevio() {
    var marco = previoMarco;
    if (!marco || !marco.contentWindow) { return; }
    try {
      if (typeof marco.contentWindow.BQClientesWeb === "undefined") { return; }
      if (!marco.contentWindow.BQClientesWeb.listo()) { return; }
      /* La marca y el WhatsApp salen de data/sitio.json: se pasa el borrador
         actual para que el logo y el número también se actualicen en vivo. */
      var sitioActual = typeof ganchos.datosSitio === "function" ? ganchos.datosSitio() : null;
      marco.contentWindow.BQClientesWeb.renderizar(datos, sitioActual);
      /* Se repinta todo el contenido: hay que volver a bloquearlo. */
      hacerPrevioDeSoloLectura();
    } catch (e) {
      /* La vista previa es una ayuda, no una función crítica: si el iframe
         todavía está cargando, se vuelve a intentar en el próximo cambio. */
    }
  }

  /* ------------------------------ Render --------------------------------- */
  /* El armado (barra + dos columnas + vista previa) se hace UNA sola vez.
     Antes se reconstruía todo en cada repintado, y eso destruía el iframe de
     la vista previa: se perdía la actualización en vivo y la página se
     recargaba enterra a cada tecla. Ahora sólo se repinta la columna del
     editor. */
  var colEditorRef = null;

  function armarEstructura(zona) {
    var barra = crear("div", "cl-panel-barra");
    var marca = crear("div", "cl-panel-marca");
    marca.appendChild(crear("h2", null, "Clientes"));
    marca.appendChild(crear("p", "lista-ayuda",
      "Historias de clientes y sus mascotas. Se publican en /clientes/ y, si están destacadas, en la franja de la portada."));
    barra.appendChild(marca);
    barra.appendChild(boton("Agregar historia", "btn-rojo btn-chico", function () { agregarHistoria(); }));
    zona.appendChild(barra);

    /* Cuerpo en dos columnas: a la izquierda lo que se edita, a la derecha
       cómo queda. En pantallas chicas la vista previa se va debajo. */
    var columnas = crear("div", "cl-panel-columnas");
    var colEditor = crear("div", "cl-panel-columna");
    columnas.appendChild(colEditor);
    var colPrevio = crear("div", "cl-panel-columna cl-panel-columna-previa");
    var previoCaja = crear("aside", "cl-previo");
    previoCaja.id = "cliente-previo";
    previoCaja.setAttribute("aria-label", "Vista previa de la página de clientes");
    previoCaja.appendChild(crear("p", "cl-previo-titulo", "Cómo queda en la web"));
    previoCaja.appendChild(crear("p", "cl-previo-nota",
      "Se actualiza con lo que estás editando. Es para mirar: para interactuar, abrí /clientes/."));
    previoCaja.appendChild(crearPrevio());
    colPrevio.appendChild(previoCaja);
    columnas.appendChild(colPrevio);
    zona.appendChild(columnas);
    colEditorRef = colEditor;
  }

  function render() {
    var zona = $("#form-clientes");
    if (!zona || !datos) { return; }
    if (!colEditorRef || !document.contains(colEditorRef)) {
      zona.innerHTML = "";
      armarEstructura(zona);
    }
    /* Solo se repinta la columna del editor: la vista previa queda intacta. */
    colEditorRef.innerHTML = "";

    colEditorRef.appendChild(construirCabecera());

    var bloque = crear("div", "cl-panel-bloque");
    var cabeceraHistorias = crear("div", "cl-panel-bloque-cab");
    cabeceraHistorias.appendChild(crear("h3", "cl-seccion-titulo", "Historias"));

    var lista = ordenarPorFecha(historias());
    var publicables = lista.filter(esPublicable).length;
    var resumen = crear("p", "cl-panel-resumen cl-panel-ayuda");
    resumen.textContent = lista.length
      ? lista.length + (lista.length === 1 ? " historia cargada · " : " historias cargadas · ") + publicables + " se publican"
      : "Todavía no hay historias cargadas.";
    cabeceraHistorias.appendChild(resumen);
    bloque.appendChild(cabeceraHistorias);

    var ayudaOrden = crear("p", "cl-panel-ayuda",
      "En la web se ven como una trayectoria. El orden lo define la fecha de cada historia.");
    bloque.appendChild(ayudaOrden);

    if (!lista.length) {
      bloque.appendChild(crear("p", "form-vacio",
        "No hay historias todavía. Tocá «Agregar historia» para cargar la primera."));
    } else {
      var grilla = crear("div", "cl-tarjetas");
      lista.forEach(function (h) { grilla.appendChild(construirTarjeta(h)); });
      bloque.appendChild(grilla);
    }
    colEditorRef.appendChild(bloque);

    /* Con todo ya pintado, se le pasa el borrador a la vista previa. */
    actualizarPrevio();
  }

  function destacarTarjeta(id) {
    /* Trae a la vista la ficha recién creada y la marca un instante: la
       historia nueva se suma al final de la trayectoria, así que sin esto
       había que scrollear para encontrarla y parecía que no se había
       agregado. */
    var tarjeta = document.querySelector('#panel-clientes .cl-tarjeta[data-historia="' + id + '"]');
    if (!tarjeta) { return; }
    var suave = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    try { tarjeta.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "nearest" }); } catch (e) {}
    tarjeta.classList.add("es-nueva");
    window.setTimeout(function () { tarjeta.classList.remove("es-nueva"); }, 2400);
  }

  function agregarHistoria() {
    var h = nuevaHistoria();
    /* Las historias nuevas se suman al final: la trayectoria crece hacia
       abajo, como una línea de tiempo que se completa. */
    historias().push(h);
    cambio();
    render();
    destacarTarjeta(h.id);
    abrirHistoria(h.id);
    avisar("Historia creada. Cargá la foto, completá los datos y marcá el permiso.");
  }

  /* ------------------------------ API ------------------------------------ */
  var eventosConectados = false;

  function conectarEventos() {
    if (eventosConectados) { return; }
    eventosConectados = true;
    /* El botón de cerrar del modal libera el estado de la historia abierta
       (el cierre con Escape lo maneja el panel). */
    var cerrar = document.querySelector("[data-cliente-cerrar]");
    if (cerrar) {
      cerrar.addEventListener("click", function () { cerrarHistoria(); });
    }
    /* «Listo»: cierra la ventana dejando la historia como está. Los cambios
       ya se guardaron en el borrador mientras se escribía. */
    var listo = document.querySelector("[data-cliente-listo]");
    if (listo) {
      /* "Publicar historia": la accion principal de la ventana. Completa sola
         lo que el negocio no tendria por que saber (aprobada y visible) y
         cierra. Si todavia falta algo (la foto, el nombre o el permiso) no
         cierra: el pie de la ventana ya dice que es. */
      listo.addEventListener("click", function () {
        var h = historiaAbierta ? historiaPorId(historiaAbierta) : null;
        if (!h) { cerrarHistoria(); return; }
        h.estado = "aprobada";
        h.visible = true;
        cambio();
        render();
        var faltan = problemas(h);
        if (faltan.length) {
          actualizarAvisoPie();
          avisar("Falta " + (faltan.length === 1 ? "una cosa" : faltan.length + " cosas") +
            " para publicar: " + faltan.join(" "), "error");
          return;
        }
        avisar("Historia publicada. Ya se ve en /clientes/ y en la vista previa de al lado.", "ok");
        cerrarHistoria();
      });
    }
  }

  window.BQClientes = {
    configurar: function (datosClientes, datosPagina, ganchosPanel) {
      datos = datosClientes && typeof datosClientes === "object"
        ? datosClientes : { pagina: {}, historias: [] };
      if (!datos.pagina || typeof datos.pagina !== "object") { datos.pagina = {}; }
      if (!Array.isArray(datos.historias)) { datos.historias = []; }
      catalogo = datosPagina || null;
      ganchos = ganchosPanel || {};
      conectarEventos();
    },
    render: render,
    refrescar: refrescarHistoriaAbierta,
    abrirHistoria: abrirHistoria,
    cerrarHistoria: cerrarHistoria,
    actualizarPrevio: actualizarPrevio,
    aplicarImagen: aplicarImagen,
    esPublicable: esPublicable
  };
})();
