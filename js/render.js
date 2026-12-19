/* ==========================================================================
   La Boutique Cat & Dog — Motor de render
   --------------------------------------------------------------------------
   Construye el HTML de la página (header, bloques de <main>, footer) a
   partir de data/sitio.json y data/pagina.json.
   - Sin dependencias, sin plantillas: solo concatenación de strings.
   - Los campos de texto se escapan; solo **destacado** y *cursiva* producen
     marcado inline (nunca HTML crudo del cliente).
   - Reproduce exactamente el markup de la web original: mismas clases,
     mismos atributos, mismas animaciones. Degradable: si falla el render,
     js/main.js muestra un mensaje en su lugar.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------- Íconos ------------------------------ */
  var SVG_WA_BTN =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.04 2c-5.46 0-9.9 4.44-9.9 9.9 0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2zm0 18.02c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.14.82.84-3.06-.2-.32a8.2 8.2 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.25-8.21 8.25zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43-.14 0-.31-.02-.47-.02s-.43.06-.66.31c-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z"/></svg>';

  var SVG_WA_INFO =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2c-5.46 0-9.9 4.44-9.9 9.9 0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2zm0 18.02c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.14.82.84-3.06-.2-.32a8.2 8.2 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.25-8.21 8.25z"/></svg>';

  /* Mismo trazo completo que el botón, pero sin class="icon": el FAB
     dimensiona el svg con su propia regla (.whatsapp-fab svg). */
  var SVG_WA_FAB =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2c-5.46 0-9.9 4.44-9.9 9.9 0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2zm0 18.02c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.14.82.84-3.06-.2-.32a8.2 8.2 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.25-8.21 8.25zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43-.14 0-.31-.02-.47-.02s-.43.06-.66.31c-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z"/></svg>';

  /* Ícono de usuario minimalista: acceso visible al panel de
     administración (esquina superior derecha, fuera del menú). */
  var SVG_USER =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5.2 20c1.3-3.4 3.9-5 6.8-5s5.5 1.6 6.8 5"/></svg>';

  var SVG_PREV =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6"/></svg>';

  var SVG_NEXT =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/></svg>';

  var SVG_MAPS_INFO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';

  var SVG_MAPS_BTN =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';

  var SVG_CLOCK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  var SVG_PHONE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';

  var SVG_EMAIL =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>';

  var SOCIAL_SVG = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 1.8c-3.1 0-3.5 0-4.7.1-.9 0-1.4.2-1.7.3-.4.2-.7.4-1 .7-.3.3-.5.6-.7 1-.1.3-.3.8-.3 1.7-.1 1.2-.1 1.6-.1 4.7s0 3.5.1 4.7c0 .9.2 1.4.3 1.7.2.4.4.7.7 1 .3.3.6.5 1 .7.3.1.8.3 1.7.3 1.2.1 1.6.1 4.7.1s3.5 0 4.7-.1c.9 0 1.4-.2 1.7-.3.4-.2.7-.4 1-.7.3-.3.5-.6.7-1 .1-.3.3-.8.3-1.7.1-1.2.1-1.6.1-4.7s0-3.5-.1-4.7c0-.9-.2-1.4-.3-1.7-.2-.4-.4-.7-.7-1-.3-.3-.6-.5-1-.7-.3-.1-.8-.3-1.7-.3-1.2-.1-1.6-.1-4.7-.1zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8zm0 8.1a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zm6.2-8.3a1.1 1.1 0 1 1-2.3 0 1.1 1.1 0 0 1 2.3 0z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.5 3c.3 2.1 1.5 3.6 3.5 3.9v2.4c-1.2.1-2.3-.2-3.4-.8v5.7c0 3.4-2.3 5.8-5.4 5.8A5.4 5.4 0 0 1 5.7 13c0-3 2.4-5.5 5.7-5.1v2.6c-.3-.1-.6-.2-.9-.2-1.4 0-2.5 1.2-2.5 2.6s1.1 2.6 2.5 2.6c1.5 0 2.5-1.1 2.5-2.6V3h3.5z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z"/></svg>'
  };

  /* Carrito de compras (ícono de canasto, trazo fino como los demás). */
  var SVG_CARRITO =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 4.5h2l2.2 10.2a1.6 1.6 0 0 0 1.6 1.3h7.6a1.6 1.6 0 0 0 1.6-1.3l1.4-6.2H6.4"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/></svg>';

  /* Carrito para el botón del header (sin class="icon": lo dimensiona
     su propia regla .carrito-boton svg). */
  var SVG_CARRITO_BTN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 4.5h2l2.2 10.2a1.6 1.6 0 0 0 1.6 1.3h7.6a1.6 1.6 0 0 0 1.6-1.3l1.4-6.2H6.4"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/></svg>';

  /* ------------------------------ Helpers ------------------------------ */
  /* Texto: escapa & < >  (el cliente nunca inyecta HTML crudo). */
  function e(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
  /* Atributos: además escapa comillas dobles. */
  function a(v) {
    return e(v).replace(/"/g, "&quot;");
  }
  function set(v) {
    return typeof v === "string" && v.trim() !== "";
  }

  /* La vista previa del panel es un iframe: allí el carrito no debe
     modificarse porque comparte origen con el sitio publicado. */
  function esVistaPrevia() {
    try { return window.top !== window.self; } catch (e) { return false; }
  }

  /* Slug de un texto (solo para marcas temporales: el id real de un
     producto vive en data/pagina.json). */
  function slugTexto(v) {
    return String(v == null ? "" : v).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  /* Enlaces: solo esquemas seguros. Si el dato viniera contaminado con
     algo como "javascript:…", el enlace queda neutralizado en "#".
     (Defensa en profundidad: el panel solo deberían usarlo personas de
     confianza, pero un pegado accidental no debe poder ejecutar código.) */
  function hrefSeguro(v) {
    var s = String(v == null ? "" : v).trim();
    if (s === "") { return "#"; }
    /* Un "//dominio.com" es una URL absoluta camuflada (protocolo-relative):
       el navegador la resuelve como https://dominio.com. Se rechaza para
       que ningún dato pegado pueda sacar al cliente del sitio. */
    if (s.indexOf("//") === 0) { return "#"; }
    if (s.charAt(0) === "#" || s.charAt(0) === "/") { return a(s); }
    if (/^(https?:|mailto:|tel:)/i.test(s)) { return a(s); }
    return "#";
  }

  /* Texto con marcado mínimo: **destacado** y *cursiva*. Escapa antes. */
  function rich(v) {
    var s = e(v);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<span class="accent">$1</span>');
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return s;
  }

  function wa(msg, sitio) {
    return a(set(msg) ? msg : (sitio.negocio && sitio.negocio.whatsappMensaje) || "");
  }

  /* --------------------- Historias de clientes -------------------------- */
  /* Los datos de “Nuestros clientes” viven en data/clientes.json (un
     archivo aparte). El render los guarda acá para que la franja de la
     portada pueda usarlos; si el archivo no está o no se pasó, la franja
     simplemente no se dibuja (la portada nunca se rompe). */
  var DATOS_CLIENTES = null;

  /* Una historia solo es pública si está aprobada, visible y con
     consentimiento registrado. La misma regla se aplica en el panel y en
     la subpágina: es la que evita publicar una foto sin permiso. */
  function historiaPublicable(h) {
    if (!h || typeof h !== "object") { return false; }
    if (h.consentimiento !== true) { return false; }
    if (h.visible !== true) { return false; }
    if (String(h.estado || "").trim().toLowerCase() !== "aprobada") { return false; }
    if (!set(h.foto) || !set(h.alt)) { return false; }
    return true;
  }

  function historiasPublicables() {
    var lista = (DATOS_CLIENTES && Array.isArray(DATOS_CLIENTES.historias))
      ? DATOS_CLIENTES.historias : [];
    return lista.filter(historiaPublicable);
  }

  /* El enlace «Clientes» solo tiene sentido cuando hay al menos una historia
     publicable. Sin historias la sección no se dibuja y el ancla quedaría
     apuntando a la nada; el panel lo vuelve a mostrar al publicar la primera. */
  function enlacesDeNav(sitio) {
    var n = (sitio && Array.isArray(sitio.nav)) ? sitio.nav : [];
    var hayHistorias = historiasPublicables().length > 0;
    return n.filter(function (item) {
      return !(item && item.ancla === "#clientes" && !hayHistorias);
    });
  }

  /* ------------------------------- Header ------------------------------ */
  function buildHeader(sitio) {
    var m = sitio.marca || {};
    var n = enlacesDeNav(sitio);
    var neg = sitio.negocio || {};

    var links = n.map(function (item) {
      return '<li><a class="nav-link" href="' + hrefSeguro(item.ancla) + '">' + e(item.texto) + "</a></li>";
    }).join("");

    var cta = "";
    if (set(neg.whatsapp)) {
      cta =
        '<div class="nav-actions">' +
        '<a class="btn btn-whatsapp nav-cta" data-wa-link data-wa-msg="' + wa("", sitio) + '">' +
        SVG_WA_BTN + " " + e(sitio.navCtaTexto || "WhatsApp") +
        "</a></div>";
    }

    /* El ícono de acceso al panel NO se dibuja dentro de la vista
       previa del editor (iframe): si se dibujara, al tocarlo el
       iframe cargaría el panel dentro del propio panel. Como el
       header se reconstruye en cada re-render de la vista previa,
       la decisión se toma acá, en cada dibujo, no solo al inicio. */
    var enVistaPrevia = esVistaPrevia();
    var accesoPanel = enVistaPrevia
      ? ""
      : '<a class="admin-link" href="/admin/editor.html" aria-label="Acceso al panel de administración" title="Panel de administración">' +
        SVG_USER +
        "</a>";

    /* Botón del carrito: siempre visible (el pedido es la función nueva
       del sitio). Dentro de la vista previa del editor no se dibuja, por
       la misma razón que el ícono de acceso al panel. */
    var botonCarrito = enVistaPrevia
      ? ""
      : '<button class="carrito-boton" type="button" data-carrito-abrir' +
        ' aria-label="Abrir el carrito de pedidos" aria-haspopup="dialog" aria-controls="carrito-panel">' +
        SVG_CARRITO_BTN +
        '<span class="carrito-contador" data-carrito-contador hidden>0</span>' +
        "</button>";

    return (
      '<a class="brand" href="#inicio" aria-label="' + a(m.ariaLabel) + '">' +
      '<span class="brand-mark">' +
      '<img class="brand-logo" src="' + a(m.logo) + '" alt="' + a(m.logoAlt) + '" width="300" height="300" />' +
      "</span>" +
      '<span class="brand-name">' + e(m.nombre) + "<em>" + e(m.nombreSecundario) + "</em></span>" +
      "</a>" +
      '<nav class="main-nav" id="main-nav" aria-label="Navegación principal">' +
      '<ul class="nav-list">' + links + "</ul>" +
      cta +
      "</nav>" +
      botonCarrito +
      accesoPanel +
      '<button class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Abrir menú de navegación">' +
      "<span></span><span></span><span></span>" +
      "</button>"
    );
  }

  /* ------------------------------- Footer ------------------------------ */
  function buildFooter(sitio) {
    var f = sitio.footer || {};
    var m = sitio.marca || {};
    var neg = sitio.negocio || {};
    var redes = sitio.redes || {};
    var n = enlacesDeNav(sitio);

    /* La huella legal es un enlace a la empresa cuando tiene URL */
    var copyright = e(f.copyright);
    if (set(f.empresaUrl)) {
      /* hrefSeguro (no solo escape): sin esto, un valor
         "javascript:…" en el dato ejecutaba script al hacer clic. */
      copyright = '<a class="enlace-copyright" href="' + hrefSeguro(f.empresaUrl) + '" target="_blank" rel="noopener">' + copyright + "</a>";
    }
    var secciones = n.map(function (item) {
      return "<li><a href=\"" + hrefSeguro(item.ancla) + '">' + e(item.texto) + "</a></li>";
    }).join("");

    var contacto = "";
    /* Cada dato lleva su clave: el editor inline usa esa clave para saber
       qué campo del JSON modificar. Antes se asignaba por posición y, si
       faltaba un dato (por ejemplo el teléfono), el cliente terminaba
       editando el campo equivocado. */
    if (set(neg.address)) contacto += '<li><span data-sitio="negocio.address">' + e(neg.address) + "</span></li>";
    if (set(neg.hours)) contacto += '<li><span data-sitio="negocio.hours">' + e(neg.hours) + "</span></li>";
    if (set(neg.phone)) contacto += '<li><span data-sitio="negocio.phone">' + e(neg.phone) + "</span></li>";
    if (set(neg.email)) contacto += '<li><a href="mailto:' + a(neg.email) + '" data-sitio="negocio.email">' + e(neg.email) + "</a></li>";
    if (set(neg.whatsapp)) {
      contacto += '<li><a data-wa-link data-sitio="footer.whatsappTexto" data-wa-msg="' + wa("", sitio) + '">' + e(f.whatsappTexto || "WhatsApp") + "</a></li>";
    }

    var social = (f.ordenSocial || ["instagram", "facebook", "tiktok"]).map(function (key) {
      var r = redes[key];
      if (!r || !set(r.url)) return "";
      /* El ícono no lleva texto editable: la etiqueta de cada red se
         cambia desde «Datos del local». */
      return (
        '<li><a href="' + hrefSeguro(r.url) + '" target="_blank" rel="noopener" aria-label="' + a(r.etiqueta) + '">' +
        (SOCIAL_SVG[key] || "") +
        "</a></li>"
      );
    }).join("");

    return (
      '<div class="container footer-grid">' +
      '<div class="footer-brand">' +
      '<span class="footer-mark">' +
      '<img class="footer-logo" src="' + a(m.logo) + '" alt="' + a(m.logoAlt) + '" width="300" height="300" />' +
      "</span>" +
      "<p>" + e(f.descripcion) + "</p>" +
      "</div>" +
      '<nav class="footer-col" aria-label="' + a(f.seccionesTitulo) + '">' +
      "<h3>" + e(f.seccionesTitulo) + "</h3>" +
      "<ul>" + secciones + "</ul>" +
      "</nav>" +
      '<div class="footer-col">' +
      "<h3>" + e(f.contactoTitulo) + "</h3>" +
      "<ul>" + contacto + "</ul>" +
      "</div>" +
      '<div class="footer-col">' +
      "<h3>" + e(f.seguinosTitulo) + "</h3>" +
      '<ul class="social-list">' + social + "</ul>" +
      "</div>" +
      "</div>" +
      '<div class="container footer-bottom">' +
      "<p>&copy; <span data-year>2026</span> " + copyright + "</p>" +
      '<p class="footer-legal"><a href="privacidad.html">Aviso de privacidad</a> &middot; <a href="terminos.html">Términos y condiciones</a> &middot; ' +
      '<a class="footer-soporte" href="' + hrefSeguro("https://estalingradocorp.com.ar/soporte/soporte.html") + '" target="_blank" rel="noopener">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="2.5" y="13" width="4" height="7" rx="2"/><rect x="17.5" y="13" width="4" height="7" rx="2"/><path d="M19.5 20c-.8 1.6-2.3 2-4.5 2h-2"/></svg>' +
      "Soporte</a></p>" +
      '<p class="footer-legal">Desarrollo y operación: Estalingrado Corp</p>' +
      "</div>"
    );
  }

  /* ------------------------------- Bloques ----------------------------- */
  function sectionHead(b) {
    return (
      '<header class="section-head" data-reveal>' +
      '<p class="eyebrow">' + e(b.eyebrow) + "</p>" +
      "<h2>" + e(b.titulo) + "</h2>" +
      '<p class="section-intro">' + e(b.intro) + "</p>" +
      "</header>"
    );
  }

  function buildHero(b, sitio) {
    var slides = (b.slides || []).map(function (s, i) {
      var cls = "carousel-slide" + (i === 0 ? " is-active" : "");
      var aria = i === 0 ? "" : ' aria-hidden="true"';
      var load = i === 0
        ? (s.prioridad ? ' fetchpriority="high"' : "")
        : ' loading="lazy"';
      return (
        '<figure class="' + cls + '" data-slide role="group" aria-roledescription="imagen"' +
        ' aria-label="Imagen ' + (i + 1) + " de " + (b.slides || []).length + '"' + aria + ">" +
        '<img src="' + a(s.imagen) + '"' +
        (s.srcset ? ' srcset="' + a(s.srcset) + '"' : "") +
        (s.sizes ? ' sizes="' + a(s.sizes) + '"' : "") +
        ' alt="' + a(s.alt) + '"' +
        (s.ancho ? ' width="' + s.ancho + '"' : "") +
        (s.alto ? ' height="' + s.alto + '"' : "") +
        load + ' decoding="async" />' +
        "</figure>"
      );
    }).join("");

    return (
      '<section class="hero intro" id="' + a(b.id || "inicio") + '" aria-label="' + a(b.aria) + '">' +
      '<div class="container hero-grid">' +
      '<div class="hero-copy">' +
      '<p class="eyebrow" style="--i:0">' + e(b.eyebrow) + "</p>" +
      '<h1 class="hero-title" style="--i:1">' + rich(b.titulo) + "</h1>" +
      '<p class="hero-lead" style="--i:2">' + e(b.texto) + "</p>" +
      '<div class="hero-actions" style="--i:3">' +
      '<a class="btn btn-whatsapp btn-lg" data-wa-link data-wa-msg="' + wa(b.botonPrincipal && b.botonPrincipal.mensaje, sitio) + '">' +
      SVG_WA_BTN + " " + e(b.botonPrincipal && b.botonPrincipal.texto) +
      "</a>" +
      '<a class="btn btn-outline btn-lg" href="' + hrefSeguro(b.botonSecundario && b.botonSecundario.enlace) + '">' +
      e(b.botonSecundario && b.botonSecundario.texto) +
      "</a>" +
      "</div>" +
      "</div>" +
      '<div class="hero-media">' +
      '<div class="carousel" data-carousel data-autoplay aria-roledescription="carrusel" aria-label="' + a(b.carruselAria) + '">' +
      '<div class="carousel-viewport">' + slides + "</div>" +
      '<button class="carousel-btn carousel-prev" type="button" data-carousel-prev aria-label="Imagen anterior">' + SVG_PREV + "</button>" +
      '<button class="carousel-btn carousel-next" type="button" data-carousel-next aria-label="Imagen siguiente">' + SVG_NEXT + "</button>" +
      '<div class="carousel-dots" data-carousel-dots role="group" aria-label="Seleccionar imagen"></div>' +
      "</div></div></div></section>"
    );
  }

  function buildCategorias(b) {
    var cards = (b.tarjetas || []).map(function (c, i) {
      return (
        '<a class="category-card" href="' + hrefSeguro(c.enlace) + '" data-reveal style="--reveal-delay:' + (i * 90) + 'ms">' +
        /* El marco recorta el zoom: la foto nunca se derrama sobre el
           texto de abajo al pasar el mouse. */
        '<span class="category-frame">' +
        '<img class="category-media" src="' + a(c.imagen) + '" alt="' + a(c.alt) + '"' +
        (c.ancho ? ' width="' + c.ancho + '"' : "") +
        (c.alto ? ' height="' + c.alto + '"' : "") +
        ' loading="lazy" decoding="async" />' +
        "</span>" +
        '<span class="category-body">' +
        "<h3>" + e(c.titulo) + "</h3>" +
        "<p>" + e(c.texto) + "</p>" +
        '<span class="link-arrow">' + e(b.ctaTexto) + ' <span aria-hidden="true">&rarr;</span></span>' +
        "</span></a>"
      );
    }).join("");

    return (
      '<section class="section" id="' + a(b.id || "categorias") + '">' +
      '<div class="container">' + sectionHead(b) +
      '<div class="category-grid">' + cards + "</div>" +
      "</div></section>"
    );
  }

  /* --------------------- Catálogo: helpers ---------------------------- */
  /* Normaliza la lista de mascotas de un producto: acepta el formato
     nuevo (array de ids: ["perros","gatos"]) y el viejo ("perro gato"). */
  function idsDeMascotas(valor) {
    if (Array.isArray(valor)) {
      return valor.map(function (v) { return String(v).toLowerCase(); })
        .filter(function (v) { return !!v; });
    }
    if (typeof valor === "string" && valor.trim()) {
      return valor.toLowerCase().split(/[\s,]+/).filter(Boolean);
    }
    return [];
  }

  function idsDeCategorias(valor) {
    if (Array.isArray(valor)) {
      return valor.map(function (v) { return String(v).toLowerCase(); })
        .filter(function (v) { return !!v; });
    }
    if (typeof valor === "string" && valor.trim()) {
      return valor.toLowerCase().split(/[\s,]+/).filter(Boolean);
    }
    return [];
  }

  /* Precio: si el cliente escribe un número, se muestra con el signo peso
     y separador de miles (12000 → $12.000). Si escribe texto libre
     ("Desde $8.000", "Consultar"), se muestra tal cual. La interpretación
     numérica la hace js/precio.js (la misma que usa el carrito y el
     panel), para que nunca se muestren importes distintos. */
  function formatearPrecio(valor) {
    if (window.BQPrecio) { return window.BQPrecio.formatear(valor); }
    var txt = String(valor == null ? "" : valor).trim();
    if (!txt) { return ""; }
    if (/^\d{1,9}$/.test(txt)) {
      return "$" + parseInt(txt, 10).toLocaleString("es-AR");
    }
    return txt;
  }

  function buildProductoCard(p, sitio, ctaTexto, index, contexto) {
    contexto = contexto || {};
    var fotos = p.fotos || [];
    var single = fotos.length < 2;
    var label = single ? "Foto de " : "Fotos de ";
    var hidden = single ? " hidden" : "";
    var delay = ((index || 0) % 4) * 80;

    var imgs = fotos.map(function (f, i) {
      var cls = "pc-slide" + (i === 0 ? " is-active" : "");
      var aria = i === 0 ? "" : ' aria-hidden="true"';
      return (
        '<img class="' + cls + '" data-slide src="' + a(f.foto) + '" alt="' + a(f.alt) + '"' +
        (f.ancho ? ' width="' + f.ancho + '"' : "") +
        (f.alto ? ' height="' + f.alto + '"' : "") +
        ' loading="lazy" decoding="async"' + aria + " />"
      );
    }).join("");

    var precio = formatearPrecio(p.precio);
    /* El signo peso va en un span propio para tipografiarlo más chico
       que los números (solo cuando el precio empieza con "$"). */
    var precioHtml = "";
    if (precio) {
      if (precio.charAt(0) === "$") {
        precioHtml = '<span class="product-price"><span class="product-price-simbolo" aria-hidden="true">$</span>' +
          e(precio.slice(1)) + "</span>";
      } else {
        precioHtml = '<span class="product-price">' + e(precio) + "</span>";
      }
    } else {
      /* Producto sin precio: se reserva el mismo espacio que ocupa el
         precio en las otras tarjetas, para que el botón «Agregar al
         carrito» quede SIEMPRE a la misma altura. */
      precioHtml = '<span class="product-price is-vacio" aria-hidden="true"></span>';
    }

    var mascotas = idsDeMascotas(p.mascotas);
    var categorias = idsDeCategorias(p.categorias);

    /* Texto que usa el buscador: TODO lo del producto (título,
       descripción, precio, mensajes, textos alternativos de fotos y
       nombres de SUS categorías y SUS mascotas — no todas las
       categorías, o cualquier palabra coincidiría con todo). */
    var nombresPorId = contexto.nombresCategoriasPorId || {};
    var mascotasPorId = contexto.nombresMascotasPorId || {};
    var catsPropias = (p.categorias || []).map(function (id) { return nombresPorId[id]; });
    var petsPropios = (p.mascotas || []).map(function (id) { return mascotasPorId[id]; });
    var paraBuscar = [p.titulo, p.descripcion, p.precio, p.presentacion]
      .concat(catsPropias)
      .concat(petsPropios)
      .concat((p.fotos || []).map(function (f) { return f.alt; }))
      .filter(function (v) { return !!v; }).join(" ").toLowerCase();

    /* El buscador ordena por relevancia: por eso el texto se separa en
       campos (nombre / categoría / descripción). El nombre pesa más. */
    var buscarTitulo = [p.titulo, p.presentacion].filter(function (v) { return !!v; }).join(" ");
    var buscarCategoria = catsPropias.concat(petsPropios).filter(function (v) { return !!v; }).join(" ");
    var buscarExtra = [p.descripcion, p.precio]
      .concat((p.fotos || []).map(function (f) { return f.alt; }))
      .filter(function (v) { return !!v; }).join(" ");

    /* Identificador permanente del producto (data/pagina.json). El carrito
       lo usa para reconocer el producto aunque cambie de lugar o de
       nombre. Si un producto viejo no lo tuviera, se usa el título
       como marca temporal (nunca la posición). */
    var idProducto = String(p.id || "").trim();
    var huellaProducto = idProducto || slugTexto(p.titulo);
    var fotoPrincipal = fotos.length && fotos[0] ? fotos[0].foto : "";

    var destacado = !!p.destacado;
    var chipDestacado = destacado
      ? '<span class="product-destacado">Destacado</span>'
      : "";

    var presentacionHtml = p.presentacion
      ? '<p class="product-presentacion">' + e(p.presentacion) + "</p>"
      : "";

    var botonAgregar = '<button class="btn-agregar" type="button" data-agregar-carrito' +
      ' data-producto-id="' + a(idProducto) + '"' +
      ' data-producto-huella="' + a(huellaProducto) + '"' +
      ' data-producto-titulo="' + a(p.titulo) + '"' +
      ' data-producto-presentacion="' + a(p.presentacion || "") + '"' +
      ' data-producto-precio="' + a(p.precio || "") + '"' +
      ' data-producto-foto="' + a(fotoPrincipal) + '"' +
      ' aria-label="Agregar ' + a(p.titulo) + ' al carrito"' +
      (esVistaPrevia() ? ' disabled aria-disabled="true" title="La vista previa no modifica el pedido"' : "") + ">" +
      SVG_CARRITO + "<span>Agregar al carrito</span>" +
      "</button>";

    return (
      '<article class="product-card' + (destacado ? " is-destacado" : "") + '" data-reveal' +
      ' data-producto="' + (index || 0) + '"' +
      ' data-producto-id="' + a(idProducto) + '"' +
      ' data-producto-huella="' + a(huellaProducto) + '"' +
      ' data-pets="' + a(mascotas.join(" ")) + '"' +
      ' data-cats="' + a(categorias.join(" ")) + '"' +
      ' data-buscar="' + a(paraBuscar) + '"' +
      ' data-buscar-titulo="' + a(buscarTitulo) + '"' +
      ' data-buscar-categoria="' + a(buscarCategoria) + '"' +
      ' data-buscar-extra="' + a(buscarExtra) + '"' +
      ' style="--reveal-delay:' + delay + 'ms">' +
      '<div class="product-carousel" data-carousel aria-roledescription="carrusel" aria-label="' + a(label + p.titulo) + '">' +
      '<div class="pc-viewport">' + imgs + "</div>" +
      '<button class="pc-btn pc-prev" type="button" data-carousel-prev aria-label="Foto anterior"' + hidden + ">" + SVG_PREV + "</button>" +
      '<button class="pc-btn pc-next" type="button" data-carousel-next aria-label="Foto siguiente"' + hidden + ">" + SVG_NEXT + "</button>" +
      '<div class="pc-dots" data-carousel-dots role="group" aria-label="Seleccionar foto"></div>' +
      chipDestacado +
      "</div>" +
      '<div class="product-body">' +
      "<h3>" + e(p.titulo) + "</h3>" +
      presentacionHtml +
      "<p>" + e(p.descripcion) + "</p>" +
      precioHtml +
      botonAgregar +
      "</div></article>"
    );
  }

  /* Los filtros salen de los datos: las mascotas, de las tarjetas de la
     sección Categorías; las categorías de producto, de la lista
     administrable de la propia sección de productos. */
  function categoriasMascota(pagina) {
    var salida = [];
    var secciones = (pagina && pagina.secciones) || [];
    secciones.forEach(function (s) {
      if (!s || s.tipo !== "categorias" || !Array.isArray(s.tarjetas)) { return; }
      s.tarjetas.forEach(function (t) {
        if (!t || !t.titulo) { return; }
        salida.push({ id: t.id || String(t.titulo).toLowerCase(), titulo: t.titulo });
      });
    });
    return salida;
  }

  function categoriasProducto(b) {
    var salida = [];
    (b.categoriasProducto || []).forEach(function (c) {
      if (!c || !c.titulo) { return; }
      salida.push({ id: c.id || String(c.titulo).toLowerCase(), titulo: c.titulo });
    });
    return salida;
  }

  function buildProductos(b, sitio, pagina) {
    var productos = b.productos || [];
    var catsMascota = categoriasMascota(pagina);
    var catsProducto = categoriasProducto(b);
    var nombresCategorias = catsProducto.map(function (c) { return c.titulo; });
    var nombresMascotas = catsMascota.map(function (c) { return c.titulo; });
    var nombresPorId = {};
    catsProducto.forEach(function (c) { nombresPorId[c.id] = c.titulo; });
    var mascotasPorId = {};
    catsMascota.forEach(function (c) { mascotasPorId[c.id] = c.titulo; });

    /* Los destacados van primero: son los que el local quiere mostrar.
       Se guarda el índice original del producto (data-producto) para que
       la edición en línea del panel siga apuntando al producto correcto. */
    var ordenados = productos.map(function (p, i) { return { p: p, i: i }; });
    ordenados.sort(function (x, y) {
      return (y.p.destacado ? 1 : 0) - (x.p.destacado ? 1 : 0);
    });

    var cards = ordenados.map(function (item) {
      return buildProductoCard(item.p, sitio, b.ctaTexto, item.i, { nombresCategorias: nombresCategorias, nombresMascotas: nombresMascotas, nombresCategoriasPorId: nombresPorId, nombresMascotasPorId: mascotasPorId });
    }).join("");

    /* --- Filtros: mascota + categoría de producto --- */
    var filtros = "";
    if (b.mostrarFiltros) {
      var chipsMascota = '<div class="filter-group" data-filter-group="mascota" role="group" aria-label="Filtrar por mascota">' +
        '<button class="filter-chip is-active" type="button" data-filter="all" aria-pressed="true">Todos</button>' +
        catsMascota.map(function (c) {
          return '<button class="filter-chip" type="button" data-filter="' + a(c.id) + '" aria-pressed="false">' + e(c.titulo) + "</button>";
        }).join("") +
        "</div>";

      var chipsCategoria = "";
      if (catsProducto.length) {
        chipsCategoria = '<div class="filter-group" data-filter-group="categoria" role="group" aria-label="Filtrar por categoría de producto">' +
          '<button class="filter-chip is-active" type="button" data-filter="all" aria-pressed="true">Todas</button>' +
          catsProducto.map(function (c) {
            return '<button class="filter-chip" type="button" data-filter="' + a(c.id) + '" aria-pressed="false">' + e(c.titulo) + "</button>";
          }).join("") +
          "</div>";
      }

      filtros = '<div class="product-filters" id="product-filters" data-product-filters>' + chipsMascota + chipsCategoria + "</div>";
    }

    /* --- Buscador + contador ---
       El botón «Filtros» pliega/despliega los grupos sin perder la
       selección: con muchas categorías, no ocupan pantalla. */
    var buscador = b.buscador === false ? "" :
      '<form class="catalog-search" data-catalog-search role="search">' +
      '<span class="buscar-lupa" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      "</span>" +
      '<input type="search" class="catalog-search-input" placeholder="Buscar producto…" aria-label="Buscar productos" autocomplete="off" />' +
      '<button type="button" class="catalog-search-clear" data-search-clear aria-label="Limpiar la búsqueda" hidden>&times;</button>' +
      "</form>";

    var botonFiltros = b.mostrarFiltros
      ? '<button type="button" class="filtros-toggle" data-filtros-toggle aria-expanded="true" aria-controls="product-filters">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>' +
        "Filtros" +
        '<span class="filtros-toggle-flecha" aria-hidden="true">▾</span></button>'
      : "";

    var toolbar = '<div class="catalog-toolbar">' + buscador + botonFiltros + "</div>";

    /* Paginación del catálogo: JS la activa cuando hay más de 6 productos
       (bloques de 6 por página, respetando el filtro activo). */
    return (
      '<section class="section" id="' + a(b.id || "productos") + '">' +
      '<div class="container">' + sectionHead(b) +
      toolbar +
      filtros +
      '<p class="catalog-count" data-catalog-count>' + productos.length + " productos</p>" +
      '<div class="product-grid">' + cards + "</div>" +
      '<p class="catalog-empty" data-catalog-empty hidden>No hay productos con esos filtros. Probá con otra búsqueda.</p>' +
      '<nav class="product-pagination" data-product-pagination hidden aria-label="Páginas del catálogo"></nav>' +
      "</div></section>"
    );
  }

  function buildImagenTexto(b, sitio) {
    var viñetas = (b.vinetas || []).map(function (v) {
      return "<li>" + e(v) + "</li>";
    }).join("");

    return (
      '<section class="section section-alt" id="' + a(b.id || "nosotros") + '">' +
      '<div class="container about-grid">' +
      '<div class="about-media" data-reveal>' +
      '<img src="' + a(b.imagen) + '" alt="' + a(b.imagenAlt) + '" loading="lazy"' +
      (b.imagenAncho ? ' width="' + b.imagenAncho + '"' : "") +
      (b.imagenAlto ? ' height="' + b.imagenAlto + '"' : "") +
      ' decoding="async" />' +
      "</div>" +
      '<div class="about-content" data-reveal>' +
      '<p class="eyebrow">' + e(b.eyebrow) + "</p>" +
      "<h2>" + e(b.titulo) + "</h2>" +
      "<p>" + e(b.texto) + "</p>" +
      '<ul class="about-list">' + viñetas + "</ul>" +
      '<a class="btn btn-dark" data-wa-link data-wa-msg="' + wa(b.boton && b.boton.mensaje, sitio) + '">' + e(b.boton && b.boton.texto) + "</a>" +
      "</div></div></section>"
    );
  }

  function infoCard(icon, titulo, body) {
    return (
      '<div class="info-card" data-reveal>' +
      '<span class="info-icon" aria-hidden="true">' + icon + "</span>" +
      "<h3>" + e(titulo) + "</h3>" +
      body +
      "</div>"
    );
  }

  function buildContacto(b, sitio) {
    var neg = sitio.negocio || {};
    var redes = sitio.redes || {};
    var cards = "";

    if (set(neg.whatsapp)) {
      cards += infoCard(
        SVG_WA_INFO,
        "WhatsApp",
        "<p>" + e(neg.whatsappDisplay) + "</p>" +
        '<a class="btn btn-whatsapp btn-sm" data-wa-link data-wa-msg="' + wa("", sitio) + '">Abrir chat</a>'
      );
    }

    var items = (b.ordenSocial || ["instagram", "tiktok", "facebook"]).map(function (key) {
      var r = redes[key];
      if (!r || !set(r.url)) return "";
      return (
        "<li><a href=\"" + hrefSeguro(r.url) + '" target="_blank" rel="noopener">' +
        (SOCIAL_SVG[key] || "") +
        "<span>" + e(r.etiqueta) + "</span></a></li>"
      );
    }).join("");

    if (items) {
      cards += infoCard(SOCIAL_SVG.instagram, "Seguinos", '<ul class="social-buttons">' + items + "</ul>");
    }

    if (set(neg.address) || set(neg.mapsQuery)) {
      var ubic = "";
      if (set(neg.address)) ubic += "<p>" + e(neg.address) + "</p>";
      if (set(neg.mapsQuery)) {
        ubic +=
          '<a class="btn btn-outline btn-sm" data-maps-link href="#" target="_blank" rel="noopener">' +
          SVG_MAPS_BTN + " " + e(b.botonMapsTexto) + "</a>";
      }
      cards += infoCard(SVG_MAPS_INFO, "Ubicación", ubic);
    }

    if (set(neg.hours)) {
      cards += infoCard(SVG_CLOCK, "Horarios", "<p>" + e(neg.hours) + "</p>");
    }
    if (set(neg.phone)) {
      cards += infoCard(SVG_PHONE, "Teléfono", "<p><span>" + e(neg.phone) + "</span></p>");
    }
    if (set(neg.email)) {
      cards += infoCard(SVG_EMAIL, "Email", '<p><a href="mailto:' + a(neg.email) + '">' + e(neg.email) + "</a></p>");
    }

    var cta = '<div class="contact-cta" data-reveal>';
    if (set(neg.whatsapp)) {
      cta +=
        '<a class="btn btn-whatsapp btn-lg" data-wa-link data-wa-msg="' + wa(b.botonWhatsapp && b.botonWhatsapp.mensaje, sitio) + '">' +
        SVG_WA_BTN + " " + e(b.botonWhatsapp && b.botonWhatsapp.texto) + "</a>";
    }
    if (set(neg.mapsQuery)) {
      cta +=
        '<a class="btn btn-outline btn-lg" data-maps-link href="#" target="_blank" rel="noopener">' +
        SVG_MAPS_BTN + " " + e(b.botonMapsTexto) + "</a>";
    }
    cta += "</div>";

    return (
      '<section class="section" id="' + a(b.id || "contacto") + '">' +
      '<div class="container">' + sectionHead(b) +
      '<div class="info-grid">' + cards + "</div>" +
      cta +
      "</div></section>"
    );
  }

  /* ----------------------- Franja “Nuestros clientes” ------------------- */
  /* Bloque compacto de la portada: tres fotos de historias aprobadas y un
     enlace a la subpágina /clientes/. Si no hay historias publicables, el
     bloque no se dibuja (no queda un hueco vacío en la portada). */
  function buildClientes(b) {
    if (b && b.mostrar === false) { return ""; }
    var historias = historiasPublicables();
    if (!historias.length) { return ""; }

    /* Destacadas primero; el resto por orden de llegada. */
    var ordenadas = historias.slice().sort(function (x, y) {
      return (y.destacada === true ? 1 : 0) - (x.destacada === true ? 1 : 0);
    });
    var visibles = ordenadas.slice(0, 3);

    /* La franja es un mini recorrido vertical con la MISMA tarjeta que
       /clientes/ (js/cliente-tarjeta.js): así la portada y la galería hablan
       el mismo idioma. El camino lo dibuja js/clientes-portada.js. */
    var fotos = visibles.map(function (h, i) {
      if (window.BQTarjetaCliente) {
        return window.BQTarjetaCliente.html(h, i, {
          prefijoFoto: "", mini: true, lazy: true, verHref: "/clientes/"
        });
      }
      /* Respaldo si el módulo compartido no cargó: la foto con su pie, para
         que la franja nunca quede vacía por un recurso que faltó. */
      return (
        '<li class="cl-estacion es-mini"><div class="cl-estacion-cuerpo">' +
        '<span class="cl-estacion-marco"><img src="' + a(h.foto) + '" alt="' + a(h.alt) + '"' +
        (h.ancho ? ' width="' + h.ancho + '"' : "") +
        (h.alto ? ' height="' + h.alto + '"' : "") +
        ' loading="lazy" decoding="async" /></span>' +
        '<div class="cl-estacion-texto"><h3 class="cl-estacion-nombre">' + e(h.nombre || "Cliente") + "</h3>" +
        (set(h.mascota) ? '<p class="cl-estacion-mascota">con ' + e(h.mascota) + "</p>" : "") +
        "</div></div></li>"
      );
    }).join("");

    var cta = '<a class="btn btn-dark clientes-mini-cta" href="/clientes/">' +
      e(b.ctaTexto || "Ver todas las historias") +
      ' <span aria-hidden="true">&rarr;</span></a>';

    return (
      '<section class="section clientes-mini-seccion" id="' + a(b.id || "clientes") + '">' +
      '<div class="container clientes-mini-grid">' +
      '<div class="clientes-mini-texto" data-reveal>' +
      '<p class="eyebrow">' + e(b.eyebrow || "Historias que nos mueven") + "</p>" +
      "<h2>" + e(b.titulo || "Nuestros clientes") + "</h2>" +
      (set(b.intro) ? '<p class="section-intro">' + e(b.intro) + "</p>" : "") +
      cta +
      "</div>" +
      /* La franja es un mini recorrido: el mismo camino de /clientes/ en
         versión corta. Lo monta js/clientes-portada.js. */
      '<div class="clientes-mini-recorrido cl-recorrido cl-recorrido-mini" data-clientes-mini>' +
      '<ol class="cl-estaciones">' + fotos + "</ol></div>" +
      "</div></section>"
    );
  }

  var BLOCKS = {
    hero: buildHero,
    categorias: buildCategorias,
    productos: buildProductos,
    clientes: buildClientes,
    imagenTexto: buildImagenTexto,
    contacto: buildContacto
  };

  function buildBlock(b, sitio, pagina) {
    if (!b || !b.tipo) return "";
    var fn = BLOCKS[b.tipo];
    if (!fn) {
      if (window.console) console.warn("Bloque sin renderizador:", b.tipo);
      return "";
    }
    /* Se pasa el modelo entero: el catálogo necesita las categorías de
       mascota (de la sección «Categorías») para armar sus filtros. */
    return fn(b, sitio, pagina);
  }

  /* ------------------------------- Render ------------------------------ */
  function buildFab(sitio) {
    var neg = sitio.negocio || {};
    if (!set(neg.whatsapp)) return "";
    return (
      '<a class="whatsapp-fab" data-wa-link data-wa-msg="' + wa("", sitio) + '" aria-label="Consultar por WhatsApp">' +
      SVG_WA_FAB +
      "</a>"
    );
  }

  /* --------------------- Panel lateral del carrito ---------------------- */
  /* El armazón (cabecera, lista, pie) lo dibuja este archivo; el contenido
     de la lista lo pinta js/main.js según lo que haya en el carrito.
     En escritorio es un panel lateral; en móvil, una hoja que sube desde
     abajo. */
  function buildCarrito() {
    return (
      '<div class="carrito-fondo" data-carrito-cerrar hidden></div>' +
      '<aside class="carrito-panel" id="carrito-panel" role="dialog" aria-modal="true"' +
      ' aria-labelledby="carrito-titulo" hidden>' +
      '<header class="carrito-cabecera">' +
      '<div class="carrito-titulos">' +
      '<h2 id="carrito-titulo">Tu pedido</h2>' +
      '<p class="carrito-sub" data-carrito-resumen aria-live="polite">0 productos</p>' +
      "</div>" +
      '<button class="carrito-cerrar" type="button" data-carrito-cerrar aria-label="Cerrar el carrito">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      "</button>" +
      "</header>" +
      '<div class="carrito-lista" data-carrito-lista></div>' +
      '<footer class="carrito-pie">' +
      '<div class="carrito-aviso" data-carrito-aviso role="status" hidden></div>' +
      '<div class="carrito-total">' +
      '<span class="carrito-total-label">Total estimado</span>' +
      '<strong data-carrito-total>$0</strong>' +
      "</div>" +
      '<p class="carrito-total-nota" data-carrito-total-nota hidden></p>' +
      '<button class="btn btn-whatsapp btn-lg carrito-enviar" type="button" data-carrito-enviar>' +
      SVG_WA_BTN + "<span>Enviar pedido por WhatsApp</span>" +
      "</button>" +
      '<div class="carrito-acciones-secundarias">' +
      '<button class="carrito-copiar" type="button" data-carrito-copiar>Copiar el pedido</button>' +
      '<button class="carrito-vaciar" type="button" data-carrito-vaciar>Vaciar pedido</button>' +
      "</div>" +
      "</footer>" +
      "</aside>" +
      '<div class="carrito-toast" data-carrito-toast role="status" aria-live="polite" hidden></div>'
    );
  }

  function renderSite(sitio, pagina, clientes) {
    /* Las historias de clientes son opcionales: si no llegan, la franja de
       la portada simplemente no se dibuja. */
    DATOS_CLIENTES = clientes || null;
    var header = document.querySelector("#site-header .header-inner");
    if (header) header.innerHTML = buildHeader(sitio);

    var main = document.querySelector("main");
    if (main) {
      var secciones = (pagina && pagina.secciones) || [];
      /* Secciones marcadas como ocultas desde el panel no se muestran */
      var visibles = secciones.filter(function (b) { return !(b && b.oculto); });
      main.innerHTML = visibles.map(function (b) { return buildBlock(b, sitio, pagina); }).join("");
    }

    var footer = document.querySelector(".site-footer");
    if (footer) footer.innerHTML = buildFooter(sitio);

    var fab = document.getElementById("site-fab");
    if (fab) fab.innerHTML = buildFab(sitio);

    var cajaCarrito = document.getElementById("site-carrito");
    if (cajaCarrito && !cajaCarrito.dataset.armado) {
      cajaCarrito.innerHTML = buildCarrito();
      cajaCarrito.dataset.armado = "1";
    }

    return true;
  }

  window.renderSite = renderSite;
})();
