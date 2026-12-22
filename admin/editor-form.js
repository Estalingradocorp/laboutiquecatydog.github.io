/* ==========================================================================
   La Boutique Cat & Dog — Motor de formularios del editor visual (W2/W3)
   --------------------------------------------------------------------------
   Construye formularios a partir del propio JSON: recorre los campos,
   aplica reglas por nombre de campo (etiquetas legibles, textarea para
   textos largos, selects, checks, listas) y escribe los cambios directo
   en el objeto de datos que le pasan. Solo actualiza claves existentes:
   nunca agrega ni borra campos de texto, así el JSON conserva su forma.
   Los campos de imagen (imagen, foto, logo) abren el selector BQMedia;
   los internos de tamaño (srcset, sizes, ancho, alto) los gestiona el
   editor automáticamente y quedan ocultos aquí.
   Las listas (fotos del carrusel, tarjetas, productos, fotos de producto)
   permiten agregar (eligiendo imagen), quitar y reordenar.
   ========================================================================== */
(function () {
  "use strict";

  /* Nombres legibles de grupos (objetos anidados) */
  var GRUPOS = {
    hero: "Portada de la sección hero",
    botonPrincipal: "Botón principal (WhatsApp)",
    botonSecundario: "Botón secundario",
    boton: "Botón de consulta",
    botonWhatsapp: "Botón de WhatsApp",
    marca: "Marca",
    negocio: "Datos del negocio",
    instagram: "Instagram",
    tiktok: "TikTok",
    facebook: "Facebook",
    footer: "Pie de página",
    nav: "Menú de navegación",
    seo: "SEO — cómo te encuentra Google"
  };

  /* Títulos legibles para las listas dentro de una sección */
  var DICT_LISTAS = {
    slides: "Fotos del carrusel",
    tarjetas: "Tarjetas de categoría",
    productos: "Productos",
    categoriasProducto: "Etiquetas del catálogo",
    fotos: "Fotos del producto",
    nav: "Ítems del menú"
  };

  /* Campos técnicos de las imágenes: se administran solos al elegir una
     foto (el editor completa srcset, tamaños, etc.). Se muestran igual,
     pero aparte, en «Campos avanzados» — el editor ya cubre todo lo que
     hacía el panel antiguo. */
  var AVANZADOS = {
    srcset: 1, sizes: 1, ancho: 1, alto: 1,
    prioridad: 1, imagenAncho: 1, imagenAlto: 1
  };

  /* Listas que se pueden editar estructuralmente (agregar/quitar/mover) */
  var EDITABLES = { slides: 1, tarjetas: 1, productos: 1, fotos: 1 };
  var AGREGAR_TEXTO = {
    slides: "Agregar foto al carrusel",
    tarjetas: "Agregar tarjeta de categoría",
    productos: "Agregar producto (con su primera foto)",
    fotos: "Agregar foto al producto"
  };
  var AGREGAR_TITULO = {
    slides: "Foto del carrusel",
    tarjetas: "Foto de la tarjeta",
    productos: "Primera foto del producto",
    fotos: "Foto del producto"
  };

  /* Plantilla de cada item nuevo según la lista (la imagen la elige el
     usuario primero, así ninguna sección queda sin foto) */
  function plantillaDe(clave, media) {
    if (clave === "slides") {
      return {
        imagen: media.imagen,
        srcset: media.srcset || "",
        sizes: "(max-width: 860px) 100vw, 50vw",
        alt: "",
        ancho: media.ancho || 0,
        alto: media.alto || 0
      };
    }
    if (clave === "tarjetas") {
      return {
        id: "",
        imagen: media.imagen,
        alt: "",
        ancho: media.ancho || 0,
        alto: media.alto || 0,
        titulo: "Nueva categoría",
        texto: "",
        enlace: "#productos"
      };
    }
    if (clave === "fotos") {
      return { foto: media.imagen, alt: "", ancho: media.ancho || 0, alto: media.alto || 0 };
    }
    if (clave === "productos") {
      return {
        titulo: "Producto nuevo",
        descripcion: "",
        mascotas: [],
        categorias: [],
        destacado: false,
        precio: "",
        presentacion: "",
        mensajeWhatsApp: "",
        fotos: [{ foto: media.imagen, alt: "", ancho: media.ancho || 0, alto: media.alto || 0 }]
      };
    }
    return {};
  }

  /* Item nuevo de una lista: para las tarjetas de categoría se genera el
     identificador que usan los filtros de la web; para los productos, el
     identificador permanente que usa el carrito (no cambia nunca). */
  function nuevoItem(clave, media, lista) {
    var item = plantillaDe(clave, media);
    if (clave === "tarjetas") {
      item.id = idUnico(slug(item.titulo), lista);
    }
    if (clave === "productos") {
      /* El id del producto es global para todas las secciones de
         productos, no solo para la lista donde se está agregando. */
      var usados = {};
      seccionesDe("productos").forEach(function (sec) {
        (sec.productos || []).forEach(function (producto) {
          if (producto && producto.id) { usados[String(producto.id)] = true; }
        });
      });
      var base = "producto-" + Date.now().toString(36);
      var n = 2;
      while (usados[base]) { base = "producto-" + Date.now().toString(36) + "-" + n; n += 1; }
      item.id = idUnico(base, lista);
      usados[item.id] = true;
    }
    return item;
  }

  /* Reglas por campo. Clave = nombre del campo en el JSON. Lo que no está
     acá recibe una etiqueta genérica derivada del nombre. */
  var REGLAS = {
    id: {
      etiqueta: "Identificador",
      pista: "Código interno. En las secciones es el ancla que usan los enlaces del menú (ej.: #productos); en las tarjetas de categorías es el que agrupa a los productos en los filtros. No lo cambies si ya está en uso."
    },
    mostrarFiltros: { tipo: "check", etiqueta: "Mostrar los filtros de categoría" },
    srcset: { tipo: "textarea", filas: 2, etiqueta: "srcset (variantes de tamaño)", pista: "Lo completa solo el editor al subir la foto. Solo tocar si sabés lo que hacés." },
    sizes: { tipo: "textarea", filas: 2, etiqueta: "sizes (regla de elección)", pista: "Lo completa solo el editor al subir la foto. Solo tocar si sabés lo que hacés." },
    ancho: { tipo: "numero", etiqueta: "Ancho de la foto (px)" },
    alto: { tipo: "numero", etiqueta: "Alto de la foto (px)" },
    imagenAncho: { tipo: "numero", etiqueta: "Ancho de la imagen (px)" },
    imagenAlto: { tipo: "numero", etiqueta: "Alto de la imagen (px)" },
    prioridad: { tipo: "check", etiqueta: "Prioridad de carga (primera foto)" },
    eyebrow: { etiqueta: "Antetítulo (línea chica sobre el título)" },
    titulo: { etiqueta: "Título" },
    texto: { tipo: "textarea", filas: 3, etiqueta: "Texto" },
    intro: { tipo: "textarea", filas: 2, etiqueta: "Introducción" },
    descripcion: { tipo: "textarea", filas: 3, etiqueta: "Descripción" },
    aria: { tipo: "textarea", filas: 2, etiqueta: "Etiqueta técnica (para lectores de pantalla)" },
    ariaLabel: { tipo: "textarea", filas: 2, etiqueta: "Nombre técnico (para lectores de pantalla)" },
    carruselAria: { etiqueta: "Etiqueta técnica del carrusel" },
    mensaje: { tipo: "textarea", filas: 2, etiqueta: "Mensaje de WhatsApp pre-cargado" },
    whatsappMensaje: { tipo: "textarea", filas: 2, etiqueta: "Mensaje de WhatsApp pre-cargado" },
    presentacion: { etiqueta: "Presentación (opcional)", pista: "Formato, peso o tamaño: «Bolsa de 15 kg», «Sizes M y L». Aparece en la tarjeta y en el pedido de WhatsApp." },
    ctaTexto: { etiqueta: "Texto del botón" },
    botonMapsTexto: { etiqueta: "Texto del botón de Maps" },
    enlace: { etiqueta: "Enlace", pista: "Ej.: #productos o https://…" },
    ancla: { etiqueta: "Ancla del menú", pista: "Ej.: #inicio" },
    alt: { etiqueta: "Texto alternativo de la foto" },
    imagenAlt: { etiqueta: "Texto alternativo de la foto" },
    logoAlt: { etiqueta: "Texto alternativo del logo" },
    etiqueta: { etiqueta: "Etiqueta", pista: "Texto corto que acompaña al enlace." },
    mascotas: {
      tipo: "opciones-multiple",
      etiqueta: "Destinatarios",
      pista: "Elegí para quién es el producto: perro, gato o ambos. Si no elegís ninguno, sirve para todos.",
      fuente: "mascotas"
    },
    categorias: {
      tipo: "opciones-multiple",
      etiqueta: "Etiquetas del producto",
      pista: "Asigná una o varias etiquetas: son las que usan los filtros de la web.",
      fuente: "categorias-producto"
    },
    destacado: { tipo: "check", etiqueta: "Destacado (se muestra arriba de todo)" },
    buscador: { tipo: "check", etiqueta: "Mostrar el buscador en el catálogo" },
    precio: { etiqueta: "Precio (opcional)", pista: "si escribís un número se muestra con «$» (ej.: 12000 → $12.000). Dejalo vacío si no aplica." },
    whatsapp: { etiqueta: "WhatsApp (solo números)", pista: "con código de país, ej.: 543874578676" },
    whatsappDisplay: { etiqueta: "WhatsApp (cómo se muestra)", pista: "ej.: +54 9 387 457-8676" },
    phone: { etiqueta: "Teléfono (opcional, para datos estructurados)" },
    email: { etiqueta: "Correo electrónico" },
    address: { tipo: "textarea", filas: 2, etiqueta: "Dirección del local" },
    hours: { tipo: "textarea", filas: 2, etiqueta: "Horarios" },
    mapsQuery: { etiqueta: "Ubicación en Maps", pista: "“latitud,longitud” — ej.: -24.8445,-65.4390" },
    carouselDelay: { tipo: "numero", etiqueta: "Velocidad del carrusel (ms)", minimo: 1000, paso: 500 },
    vinetas: { tipo: "lista-texto", etiqueta: "Viñetas (una por línea)", pista: "Cada línea es una viñeta de la lista" },
    ordenSocial: { tipo: "orden-redes", etiqueta: "Redes mostradas y su orden", pista: "valores válidos: instagram, tiktok, facebook", opciones: ["instagram", "tiktok", "facebook"] },
    navCtaTexto: { etiqueta: "Texto del botón del menú" },
    mostrar: { tipo: "check", etiqueta: "Mostrar esta sección en la portada" },
    ctaEnlace: { etiqueta: "Enlace del botón", pista: "Ej.: #contacto o /contacto/" },
    seccionesTitulo: { etiqueta: "Título de la columna «Secciones»" },
    contactoTitulo: { etiqueta: "Título de la columna «Contacto»" },
    seguinosTitulo: { etiqueta: "Título de la columna «Seguinos»" },
    whatsappTexto: { etiqueta: "Texto del botón de WhatsApp del pie" },
    copyright: { tipo: "textarea", filas: 2, etiqueta: "Aviso de copyright" },
    empresaUrl: { etiqueta: "Enlace de la empresa (pie)", pista: "URL de la empresa del aviso de copyright. Al completarlo, la huella legal se abre en una pestaña nueva. Dejalo vacío para que sea solo texto." },
    nombre: { etiqueta: "Nombre" },
    nombreSecundario: { etiqueta: "Nombre secundario" },
    url: { etiqueta: "Dirección (URL)" }
  };

  /* Claves técnicas que no se muestran en ningún formulario. `huella` quedó
     en desuso (se retiró el camino decorativo de huellas): si algún
     borrador viejo la trae, no se muestra. `etiqueta` era el rótulo chico
     de las tarjetas de producto: se retiró del modelo y de la web. */
  var TECNICOS = { tipo: 1, oculto: 1, huella: 1 };

  /* Campos que ya no se editan pero cuyo dato SE CONSERVA en el JSON.
     `mensajeWhatsApp` era el mensaje de WhatsApp de cada producto: ahora
     hay un único mensaje general de pedidos (en «Datos del local»), así que
     el campo viejo deja de editarse. No se borra del dato: queda guardado
     por si alguna vez hay que consultarlo. */
  var OCULTOS = { mensajeWhatsApp: 1 };

  /* Configuración del selector de imágenes según el campo y su contexto */
  function configImagen(clave, contexto) {
    var lista = (contexto && contexto.lista) || "";
    if (clave === "logo") {
      return { titulo: "Logo", tipo: "logo", dims: null };
    }
    if (clave === "foto") {
      return { titulo: "Foto del producto", tipo: "foto", dims: null };
    }
    if (lista === "slides") {
      return { titulo: "Foto del carrusel", tipo: "foto", conSrcset: true, dims: ["ancho", "alto"] };
    }
    if (lista === "tarjetas") {
      return { titulo: "Foto de la tarjeta", tipo: "foto", dims: ["ancho", "alto"] };
    }
    /* imagen a nivel de sección (imagenTexto) */
    return { titulo: "Imagen de la sección", tipo: "foto", dims: ["imagenAncho", "imagenAlto"] };
  }

  function esCampoImagen(clave) {
    return clave === "imagen" || clave === "foto" || clave === "logo";
  }

  /* ------------------------- Utilidades DOM ------------------------------ */
  /* `clase` y `texto` son opcionales para no repetir tres líneas al crear
     tarjetas, insignias e indicadores del panel de productos. */
  function crear(tag, clase, texto) {
    var el = document.createElement(tag);
    if (clase) { el.className = clase; }
    if (texto != null) { el.textContent = texto; }
    return el;
  }
  function $$(sel, raiz) {
    return Array.prototype.slice.call((raiz || document).querySelectorAll(sel));
  }

  function slug(txt) {
    return String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  /* ---------------------- Opciones que salen del modelo ------------------- */
  /* El motor necesita ver el modelo entero para armar las opciones de
     «Para qué mascotas» (las tarjetas de la sección Categorías) y de
     «Categorías de producto» (la lista administrable de la sección
     Productos). El panel le pasa el modelo con BQForm.setDatos. */
  var DATOS = null;

  /* Datos del local (data/sitio.json): la sección «contacto» del modo
     Editar también edita las redes sociales, que viven ahí. El panel
     los pasa con BQForm.setSitio. */
  var SITIO = null;

  function seccionesDe(tipo) {
    if (!DATOS || !Array.isArray(DATOS.secciones)) { return []; }
    return DATOS.secciones.filter(function (s) { return s && s.tipo === tipo; });
  }

  function opcionesDe(fuente, raiz) {
    var out = [];
    var agregar = function (item, titulo) {
      if (!item || !titulo) { return; }
      out.push({ id: item.id || slug(titulo), titulo: titulo });
    };
    if (fuente === "mascotas") {
      seccionesDe("categorias").forEach(function (sec) {
        (sec.tarjetas || []).forEach(function (t) { agregar(t, t.titulo); });
      });
      return out;
    }
    if (fuente === "categorias-producto") {
      /* Las etiquetas pertenecen a la sección de productos que se está
         editando. Así duplicar una sección no mezcla sus filtros. */
      if (raiz && Array.isArray(raiz.categoriasProducto)) {
        raiz.categoriasProducto.forEach(function (c) { agregar(c, c.titulo); });
        return out;
      }
      seccionesDe("productos").forEach(function (sec) {
        (sec.categoriasProducto || []).forEach(function (c) { agregar(c, c.titulo); });
      });
      return out;
    }
    return out;
  }

  /* Normaliza la selección: acepta el formato nuevo (array de ids) y el
     viejo (texto "perro gato"). */
  function normalizarSeleccion(valor, opciones) {
    var ids = [];
    if (Array.isArray(valor)) {
      ids = valor.slice();
    } else if (typeof valor === "string" && valor.trim()) {
      valor.toLowerCase().split(/[\s,]+/).forEach(function (t) {
        var op = opciones.filter(function (o) {
          return o.id === t || o.id.indexOf(t) === 0 || slug(o.titulo).indexOf(t) === 0;
        })[0];
        if (op) { ids.push(op.id); }
      });
    }
    return ids.filter(function (id) {
      return opciones.some(function (o) { return o.id === id; });
    });
  }

  function leerSeleccion(grupo) {
    return Array.prototype.slice.call(grupo.querySelectorAll("input[type=checkbox]"))
      .filter(function (c) { return c.checked; })
      .map(function (c) { return c.value; });
  }

  function actualizarEstadoTodos(caja, seleccion) {
    var todos = caja.querySelector(".opcion-todos");
    if (!todos) { return; }
    var marcado = !seleccion || !seleccion.length;
    todos.classList.toggle("is-activo", marcado);
    todos.setAttribute("aria-pressed", marcado ? "true" : "false");
  }

  function etiquetaDe(clave) {
    var r = REGLAS[clave];
    if (r && r.etiqueta) { return r.etiqueta; }
    var legible = String(clave).replace(/([a-z0-9])([A-Z])/g, "$1 $2");
    return legible.charAt(0).toUpperCase() + legible.slice(1);
  }

  function pistaDe(clave, contexto) {
    var r = REGLAS[clave];
    if (r && r.pista) { return r.pista; }
    if (contexto && contexto.esHero && clave === "titulo" && contexto.nivel === "raiz") {
      return "Podés marcar negritas entre doble asterisco, ej.: Todo para **perros** y **gatos**";
    }
    if (contexto && contexto.grupo === "seo") {
      if (clave === "titulo") { return "El título que muestra Google. Ideal: hasta 60 caracteres, con la ciudad."; }
      if (clave === "descripcion") { return "El resumen que muestra Google. Ideal: hasta 155 caracteres, con qué vendés y la ciudad."; }
    }
    return "";
  }

  /* Acceso por ruta: ["botonPrincipal","texto"] dentro del objeto raíz */
  function asignarValor(raiz, ruta, valor) {
    var actual = raiz;
    for (var i = 0; i < ruta.length - 1; i++) { actual = actual[ruta[i]]; }
    actual[ruta[ruta.length - 1]] = valor;
  }

  /* Título anterior de una tarjeta de categoría (o null si no aplica) */
  function tituloPrevio(raiz, ruta) {
    if (!ruta || ruta.length !== 3 || ruta[0] !== "tarjetas" || ruta[2] !== "titulo") { return null; }
    var lista = (raiz && raiz.tarjetas) || [];
    var tarjeta = lista[ruta[1]];
    return tarjeta ? tarjeta.titulo : null;
  }

  /* Identificador único dentro de la lista de tarjetas */
  function idUnico(base, lista) {
    var raiz = base || "categoria";
    var usado = (lista || []).map(function (t) { return t && t.id; });
    var id = raiz;
    var n = 2;
    while (usado.indexOf(id) !== -1) { id = raiz + "-" + n; n += 1; }
    return id;
  }

  /* Si el id de la tarjeta era el generado a partir del título viejo y
     ningún producto lo usa, se rehace con el título nuevo. Si el cliente
     lo editó a mano o ya hay productos apuntando a él, se respeta. */
  function sincronizarIdTarjeta(raiz, ruta, tituloViejo) {
    var lista = (raiz && raiz.tarjetas) || [];
    var tarjeta = lista[ruta[1]];
    if (!tarjeta) { return; }
    var idViejo = tarjeta.id || "";
    /* Tarjeta vieja sin identificador: se le da uno ahora */
    if (!idViejo) {
      tarjeta.id = idUnico(slug(tarjeta.titulo), lista);
      return;
    }
    if (idViejo !== (slug(tituloViejo) || "")) { return; }
    var nuevo = slug(tarjeta.titulo);
    if (!nuevo || nuevo === idViejo) { return; }
    if (idEnUso(idViejo)) { return; }
    tarjeta.id = idUnico(nuevo, lista);
  }

  /* ¿Algún producto apunta a este identificador de mascota? */
  function idEnUso(id) {
    var secciones = (DATOS && DATOS.secciones) || [];
    var usado = false;
    secciones.forEach(function (sec) {
      if (!sec || sec.tipo !== "productos") { return; }
      (sec.productos || []).forEach(function (p) {
        if ((p.mascotas || []).indexOf(id) !== -1) { usado = true; }
      });
    });
    return usado;
  }

  /* ------------------------ Campo simple ---------------------------------- */
  var CONTADOR_CAMPOS = 0;

  /* Identificador único para cada control, para asociar la etiqueta con
     su campo (sin "for" el lector de pantalla no anuncia la etiqueta). */
  function idCampo() {
    CONTADOR_CAMPOS += 1;
    return "bq-campo-" + CONTADOR_CAMPOS;
  }

  function crearCampo(clave, valor, raiz, ruta, alCambiar, contexto) {
    var regla = REGLAS[clave] || {};
    var tipo = regla.tipo || "input";
    var caja = crear("div");
    caja.className = "campo";

    /* Solo lectura (p. ej. el id/ancla) */
    if (tipo === "solo-lectura") {
      var rot = crear("span");
      rot.className = "campo-etiqueta";
      rot.textContent = etiquetaDe(clave);
      caja.appendChild(rot);
      var valorLectura = crear("p");
      valorLectura.className = "campo-lectura";
      valorLectura.textContent = valor == null || valor === "" ? "(vacío)" : String(valor);
      caja.appendChild(valorLectura);
      return caja;
    }

    /* Checkbox (booleanos) */
    if (tipo === "check") {
      var envoltura = crear("label");
      envoltura.className = "campo-check";
      var chk = crear("input");
      chk.type = "checkbox";
      chk.checked = !!valor;
      chk.addEventListener("change", function () {
        asignarValor(raiz, ruta, chk.checked);
        alCambiar();
      });
      envoltura.appendChild(chk);
      envoltura.appendChild(document.createTextNode(" " + etiquetaDe(clave)));
      caja.appendChild(envoltura);
      return caja;
    }

    /* Selección múltiple con píldoras. Las opciones salen del modelo:
       «Para qué mascotas» usa las tarjetas de la sección Categorías y
       «Categorías de producto» usa la lista administrable de Productos. */
    if (tipo === "opciones-multiple") {
      var opciones = opcionesDe(regla.fuente, raiz);
      var eleccion = normalizarSeleccion(valor, opciones);
      var rotuloOpciones = crear("span");
      rotuloOpciones.className = "campo-etiqueta";
      rotuloOpciones.textContent = etiquetaDe(clave);
      caja.appendChild(rotuloOpciones);

      if (!opciones.length) {
        var aviso = crear("p");
        aviso.className = "campo-pista aviso-campo";
        aviso.textContent = regla.fuente === "mascotas"
          ? "No hay opciones todavía: agregá tarjetas en la sección «Categorías»."
          : "No hay opciones todavía: agregá categorías de producto en esta sección.";
        caja.appendChild(aviso);
        return caja;
      }

      var grupo = crear("div");
      grupo.className = "opciones-pildoras";
      grupo.setAttribute("role", "group");
      grupo.setAttribute("aria-label", etiquetaDe(clave));
      opciones.forEach(function (op) {
        var etiqueta = crear("label");
        etiqueta.className = "opcion-pildora";
        var chk = crear("input");
        chk.type = "checkbox";
        chk.value = op.id;
        chk.checked = eleccion.indexOf(op.id) !== -1;
        var texto = crear("span");
        texto.textContent = op.titulo;
        etiqueta.appendChild(chk);
        etiqueta.appendChild(texto);
        chk.addEventListener("change", function () {
          var actual = leerSeleccion(grupo);
          asignarValor(raiz, ruta, actual);
          alCambiar();
          actualizarEstadoTodos(caja, actual);
        });
        grupo.appendChild(etiqueta);
      });
      caja.appendChild(grupo);

      var todos = crear("button");
      todos.type = "button";
      todos.className = "opcion-todos";
      todos.textContent = regla.fuente === "mascotas" ? "Todos" : "Ninguna";
      todos.addEventListener("click", function () {
        Array.prototype.forEach.call(grupo.querySelectorAll("input[type=checkbox]"), function (c) {
          c.checked = false;
        });
        asignarValor(raiz, ruta, []);
        alCambiar();
        actualizarEstadoTodos(caja, []);
      });
      caja.appendChild(todos);
      actualizarEstadoTodos(caja, eleccion);
      return caja;
    }

    /* Etiqueta común */
    var rotulo = crear("label");
    rotulo.className = "campo-etiqueta";
    rotulo.textContent = etiquetaDe(clave);
    caja.appendChild(rotulo);

    var control;
    var extraer = function (elm) { return elm.value; };

    if (tipo === "select") {
      control = crear("select");
      (regla.opciones || []).forEach(function (op) {
        var o = crear("option");
        o.value = op;
        o.textContent = op;
        if (op === valor) { o.selected = true; }
        control.appendChild(o);
      });
    } else if (tipo === "textarea") {
      control = crear("textarea");
      control.rows = regla.filas || 3;
      control.value = valor == null ? "" : String(valor);
    } else if (tipo === "numero") {
      control = crear("input");
      control.type = "number";
      if (regla.minimo != null) { control.min = String(regla.minimo); }
      if (regla.paso != null) { control.step = String(regla.paso); }
      control.value = valor == null ? "" : String(valor);
      extraer = function (elm) {
        var n = parseFloat(elm.value);
        return isNaN(n) ? valor : n;
      };
    } else if (tipo === "lista-texto") {
      control = crear("textarea");
      control.rows = Math.max(3, ((valor || []).length || 0) + 1);
      control.value = (valor || []).join("\n");
      extraer = function (elm) {
        return elm.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      };
    } else if (tipo === "orden-redes") {
      control = crear("input");
      control.type = "text";
      control.value = (valor || []).join(", ");
      var permitidas = regla.opciones || [];
      extraer = function (elm) {
        return elm.value.split(/[\s,]+/).filter(Boolean).map(function (t) {
          return t.toLowerCase();
        }).filter(function (t) {
          return permitidas.indexOf(t) !== -1;
        });
      };
    } else {
      control = crear("input");
      control.type = "text";
      control.value = valor == null ? "" : String(valor);
    }

    var alTocar = function () {
      var tituloViejo = tituloPrevio(raiz, ruta);
      asignarValor(raiz, ruta, extraer(control));
      /* Si el título de una tarjeta de categoría cambió y su identificador
         era el que se generó solo, se actualiza para que los filtros de la
         web sigan usando un id coherente. */
      if (tituloViejo != null) { sincronizarIdTarjeta(raiz, ruta, tituloViejo); }
      alCambiar();
    };
    control.addEventListener("input", alTocar);
    control.addEventListener("change", alTocar);

    /* La etiqueta apunta a su control */
    control.id = idCampo();
    rotulo.htmlFor = control.id;

    caja.appendChild(control);

    var pista = pistaDe(clave, contexto);
    if (pista) {
      var ayuda = crear("p");
      ayuda.className = "campo-pista";
      ayuda.textContent = pista;
      caja.appendChild(ayuda);
    }

    return caja;
  }

  /* ------------------------ Campo de imagen (W3) -------------------------- */
  function crearCampoImagen(clave, valor, ruta, alCambiarImagen, contexto) {
    var config = configImagen(clave, contexto);
    var caja = crear("div");
    caja.className = "campo campo-imagen";

    /* No es un <label>: acá no hay un control de formulario al que
       apuntar, es el título del botón de elegir imagen. */
    var rotulo = crear("span");
    rotulo.className = "campo-etiqueta";
    rotulo.textContent = config.titulo;
    caja.appendChild(rotulo);

    var fila = crear("div");
    fila.className = "img-fila";

    if (valor) {
      var im = crear("img");
      im.className = "img-thumb";
      im.alt = "";
      try { im.src = new URL(valor, location.origin).href; } catch (e2) { im.hidden = true; }
      /* Imágenes recién subidas: mostrar la copia local en la miniatura
         (todavía no están en este disco) */
      if (window.BQ_SUBIDAS && window.BQ_SUBIDAS[valor]) {
        im.src = window.BQ_SUBIDAS[valor];
      }
      im.onerror = function () { im.hidden = true; };
      fila.appendChild(im);
    }

    var nombre = crear("span");
    nombre.className = "img-nombre";
    nombre.textContent = valor || "(sin imagen)";
    fila.appendChild(nombre);

    var boton = crear("button");
    boton.type = "button";
    boton.className = "btn-borde btn-chico";
    boton.textContent = valor ? "Cambiar…" : "Elegir imagen…";
    boton.addEventListener("click", function () {
      if (alCambiarImagen) { alCambiarImagen(ruta, config); }
    });
    fila.appendChild(boton);

    caja.appendChild(fila);
    return caja;
  }

  /* ======================================================================
     LISTAS COMPACTAS: íconos + ventana de edición
     ----------------------------------------------------------------------
     Las tarjetas largas ocupaban todo el ancho, había que scrollear para
     llegar al item buscado y al reconstruir el formulario se desplegaban
     todas juntas. Ahora cada lista editable se ve como íconos chicos, en
     filas o en carrusel cuando son muchos, y cada uno se edita en una
     ventana chica y minimalista.
     ====================================================================== */
  var TEXTO_BUSQUEDA = "";
  var MODAL_ITEM = null;

  /* Cómo se muestra cada tipo de lista en la tira de íconos */
  var TIPOS_LISTA = {
    productos: {
      singular: "Producto",
      plural: "productos",
      visual: true,
      conMascotas: true,
      conBuscador: true,
      thumb: function (item) { return (item.fotos && item.fotos[0]) ? item.fotos[0].foto : null; },
      nombre: function (item, i) { return (item && item.titulo) || ("Producto " + (i + 1)); },
      meta: function (item) {
        var partes = [];
        var cats = item && Array.isArray(item.categorias) ? item.categorias : [];
        if (cats.length) {
          var titulos = opcionesDe("categorias-producto");
          var nombres = cats.map(function (id) {
            var op = titulos.filter(function (o) { return o.id === id; })[0];
            return op ? op.titulo : id;
          });
          partes.push(nombres.join(", "));
        }
        if (item && item.precio && String(item.precio).trim()) {
          partes.push(window.BQPrecio ? window.BQPrecio.formatear(item.precio) : String(item.precio));
        }
        var n = (item && item.fotos) ? item.fotos.length : 0;
        partes.push(n === 1 ? "1 foto" : n + " fotos");
        return partes.join(" · ");
      },
      buscable: function (item) {
        if (!item || typeof item !== "object") { return ""; }
        var nombresCategorias = (Array.isArray(item.categorias) ? item.categorias : []).map(function (id) {
          var op = opcionesDe("categorias-producto").filter(function (o) { return o.id === id; })[0];
          return op ? op.titulo : id;
        });
        return [item.titulo, item.descripcion, item.presentacion, item.precio]
          .concat(nombresCategorias)
          .filter(function (v) { return !!v; }).join(" ").toLowerCase();
      },
      quitarTexto: function (item) {
        var nombre = (item && item.titulo) || "este producto";
        return "¿Quitar el producto «" + nombre + "»? Deja de mostrarse cuando publiques.";
      }
    },
    slides: {
      singular: "Foto",
      plural: "fotos",
      thumb: function (item) { return item ? item.imagen : null; },
      nombre: function (item, i) { return "Foto " + (i + 1); },
      meta: function (item) {
        if (!item) { return ""; }
        return item.alt || (item.ancho ? item.ancho + "×" + item.alto : "");
      },
      quitarTexto: function () { return "¿Quitar esta foto del carrusel?"; }
    },
    tarjetas: {
      singular: "Tarjeta",
      plural: "tarjetas",
      thumb: function (item) { return item ? item.imagen : null; },
      nombre: function (item, i) { return (item && item.titulo) || ("Tarjeta " + (i + 1)); },
      meta: function (item) { return (item && item.texto) || ""; },
      quitarTexto: function (item) {
        var nombre = (item && item.titulo) || "esta tarjeta";
        return "¿Quitar la tarjeta «" + nombre + "»?";
      }
    }
  };

  function tipoDe(clave) { return TIPOS_LISTA[clave] || TIPOS_LISTA.productos; }

  function precioEsNumero(valor) {
    if (window.BQPrecio) { return window.BQPrecio.parsear(valor).esNumero; }
    return /^\d{1,9}$/.test(String(valor == null ? "" : valor).trim());
  }

  function precioVisible(valor) {
    if (window.BQPrecio) {
      var p = window.BQPrecio.parsear(valor);
      if (p.esNumero) { return window.BQPrecio.formatear(valor); }
      return p.texto || "A consultar";
    }
    var texto = String(valor == null ? "" : valor).trim();
    return texto || "A consultar";
  }

  function resumenCatalogo(productos) {
    var resumen = {
      total: 0, precio: 0, consultar: 0, destacado: 0, foto: 0
    };
    (productos || []).forEach(function (producto) {
      if (!producto) { return; }
      resumen.total += 1;
      if (precioEsNumero(producto.precio)) { resumen.precio += 1; } else { resumen.consultar += 1; }
      if (producto.destacado) { resumen.destacado += 1; }
      if (!producto.fotos || !producto.fotos.length || !producto.fotos[0].foto) { resumen.foto += 1; }
    });
    return resumen;
  }

  function actualizarIndicadoresCatalogo(panel, productos) {
    if (!panel) { return; }
    var resumen = resumenCatalogo(productos);
    var valores = {
      "es-total": resumen.total,
      "es-precio": resumen.precio,
      "es-consultar": resumen.consultar,
      "es-destacado": resumen.destacado,
      "es-foto": resumen.foto
    };
    $$(".producto-indicador", panel).forEach(function (indicador) {
      var valor = valores[indicador.classList.contains("es-total") ? "es-total" :
        indicador.classList.contains("es-precio") ? "es-precio" :
        indicador.classList.contains("es-consultar") ? "es-consultar" :
        indicador.classList.contains("es-destacado") ? "es-destacado" : "es-foto"];
      var numero = indicador.querySelector("strong");
      if (numero && valor != null) { numero.textContent = String(valor); }
    });
  }

  function urlImagen(ruta) {
    try { return new URL(ruta, location.origin).href; } catch (e) { return ""; }
  }

  function etiquetaAccesibleTile(clave, item, i, raiz) {
    var tipo = tipoDe(clave);
    var nombre = tipo.nombre(item || {}, i);
    if (!tipo.visual) { return "Editar " + nombre; }
    var partes = [nombre, precioVisible(item.precio)];
    if (item.destacado) { partes.push("destacado"); }
    var categorias = Array.isArray(item.categorias) ? item.categorias : [];
    categorias.forEach(function (id) {
      var op = opcionesDe("categorias-producto", raiz).filter(function (o) { return o.id === id; })[0];
      if (op) { partes.push(op.titulo); }
    });
    var fotos = Array.isArray(item.fotos) ? item.fotos.length : 0;
    partes.push(fotos === 1 ? "1 foto" : fotos + " fotos");
    return "Editar producto: " + partes.join(", ");
  }

  function actualizarInsigniasProducto(tile, item, raiz) {
    var insignias = tile.querySelector(".prod-tile-insignias");
    if (!insignias) { return; }
    insignias.innerHTML = "";
    if (item && item.destacado) {
      insignias.appendChild(crear("span", "prod-insignia es-destacado", "Destacado"));
    }
    var categorias = item && Array.isArray(item.categorias) ? item.categorias : [];
    categorias.slice(0, 2).forEach(function (id) {
      var op = opcionesDe("categorias-producto", raiz).filter(function (o) { return o.id === id; })[0];
      insignias.appendChild(crear("span", "prod-insignia es-categoria", op ? op.titulo : id));
    });
    if (categorias.length > 2) {
      insignias.appendChild(crear("span", "prod-insignia es-mas", "+" + (categorias.length - 2)));
    }
    insignias.hidden = !insignias.childNodes.length;
  }

  function actualizarFichasProductos(raiz) {
    var productos = raiz && Array.isArray(raiz.productos) ? raiz.productos : [];
    var tiles = $$(".bloque-productos.es-visual .prod-tile");
    productos.forEach(function (producto, indice) {
      var tile = tiles[indice];
      if (!tile) { return; }
      var etiqueta = etiquetaAccesibleTile("productos", producto, indice, raiz);
      tile.setAttribute("aria-label", etiqueta);
      tile.setAttribute("title", etiqueta);
      var visible = tile.querySelector(".prod-tile-nombre");
      if (visible) { visible.textContent = producto.titulo || ("Producto " + (indice + 1)); }
      var precio = tile.querySelector(".prod-tile-precio");
      if (precio) {
        precio.textContent = precioVisible(producto.precio);
        precio.classList.toggle("es-parcial", !precioEsNumero(producto.precio));
      }
      actualizarInsigniasProducto(tile, producto, raiz);
    });
  }

  /* Un item se ve como un ícono: foto + nombre + un dato. */
  function crearTileItem(clave, item, i, alAbrir, raiz) {
    var tipo = tipoDe(clave);
    item = item || {};
    var tile = crear("button");
    tile.type = "button";
    tile.className = "prod-tile" +
      (tipo.conMascotas ? " " + (claseMascota(item) || "pet-ambos") : "");
    tile.setAttribute("data-indice", String(i));
    var etiquetaAccesible = etiquetaAccesibleTile(clave, item, i, raiz);
    tile.setAttribute("aria-label", etiquetaAccesible);
    tile.setAttribute("title", etiquetaAccesible);

    var thumb = crear("span");
    thumb.className = "prod-tile-thumb";
    var ruta = tipo.thumb(item);
    if (ruta) {
      var im = crear("img");
      im.alt = "";
      im.loading = "lazy";
      im.src = urlImagen(ruta);
      if (window.BQ_SUBIDAS && window.BQ_SUBIDAS[ruta]) { im.src = window.BQ_SUBIDAS[ruta]; }
      im.onerror = function () { im.hidden = true; };
      thumb.appendChild(im);
    } else {
      thumb.classList.add("is-vacia");
    }
    tile.appendChild(thumb);

    var nombre = crear("span");
    nombre.className = "prod-tile-nombre";
    nombre.textContent = tipo.nombre(item, i);
    tile.appendChild(nombre);

    var meta = crear("span");
    meta.className = "prod-tile-meta";
    meta.textContent = tipo.meta(item);

    if (tipo.visual) {
      var precio = crear("span", "prod-tile-precio");
      precio.textContent = precioVisible(item.precio);
      if (!precioEsNumero(item.precio)) { precio.classList.add("es-parcial"); }
      tile.appendChild(precio);

      var insignias = crear("span", "prod-tile-insignias");
      if (item && item.destacado) {
        insignias.appendChild(crear("span", "prod-insignia es-destacado", "Destacado"));
      }
      var categorias = item && Array.isArray(item.categorias) ? item.categorias : [];
      categorias.slice(0, 2).forEach(function (id) {
        var op = opcionesDe("categorias-producto", raiz).filter(function (o) { return o.id === id; })[0];
        insignias.appendChild(crear("span", "prod-insignia es-categoria", op ? op.titulo : id));
      });
      if (categorias.length > 2) {
        insignias.appendChild(crear("span", "prod-insignia es-mas", "+" + (categorias.length - 2)));
      }
      if (insignias.childNodes.length) { tile.appendChild(insignias); }

      /* El resumen conserva también la información para lectores de
         pantalla, aunque en pantalla se muestre con la ficha nueva. */
      meta.classList.add("es-oculta");
      tile.appendChild(meta);
    } else {
      tile.appendChild(meta);
    }

    tile.addEventListener("click", function () { alAbrir(i); });
    return tile;
  }

  /* Filtra las fichas por búsqueda y por filtro rápido. Los dos criterios
     se combinan: «Con precio» + una palabra muestran solo lo que cumple
     ambos. */
  function aplicarBusqueda(caja, clave, valor) {
    var tipo = tipoDe(clave);
    var texto = tipo.conBuscador ? (TEXTO_BUSQUEDA || "").toLowerCase().trim() : "";
    var filtroActivo = caja.querySelector(".productos-filtro.is-activo");
    var filtro = filtroActivo ? filtroActivo.getAttribute("data-productos-filtro") : "todos";
    var tiles = Array.prototype.slice.call(caja.querySelectorAll(".prod-tile"));
    var visibles = 0;

    tiles.forEach(function (tile) {
      var i = parseInt(tile.getAttribute("data-indice"), 10);
      var producto = valor[i];
      var coincideTexto = !texto ||
        (tipo.buscable ? tipo.buscable(producto) : "").indexOf(texto) !== -1;
      var coincideFiltro = !producto || filtro === "todos" ||
        (filtro === "precio" && precioEsNumero(producto.precio)) ||
        (filtro === "consultar" && !precioEsNumero(producto.precio)) ||
        (filtro === "destacados" && !!producto.destacado) ||
        (filtro === "sin-foto" && (!producto.fotos || !producto.fotos.length || !producto.fotos[0].foto));
      var visible = coincideTexto && coincideFiltro;
      tile.hidden = !visible;
      if (visible) { visibles++; }
    });

    var contador = caja.querySelector(".bloque-contador");
    if (contador) {
      if (!valor.length) {
        contador.textContent = "";
      } else if (visibles !== valor.length || texto) {
        contador.textContent = visibles + " de " + valor.length;
      } else {
        contador.textContent = valor.length + " " + tipo.plural;
      }
    }

    var vacio = caja.querySelector(".nota-vacia");
    if (vacio) {
      if (!valor.length) {
        vacio.textContent = "Todavía no hay " + tipo.plural + ". Agregá el primero con el botón de abajo.";
        vacio.hidden = false;
      } else if (!visibles) {
        vacio.textContent = texto
          ? "Ningún producto coincide con «" + TEXTO_BUSQUEDA + "»."
          : "No hay productos para este filtro.";
        vacio.hidden = false;
      } else {
        vacio.hidden = true;
      }
    }
  }

  function crearBotonAgregarItem(clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto) {
    if (!window.BQMedia) { return null; }
    var tipo = tipoDe(clave);
    var agregar = crear("button");
    agregar.type = "button";
    agregar.className = tipo.visual
      ? "productos-agregar"
      : "btn-borde btn-bloque lista-agregar";
    agregar.textContent = tipo.visual
      ? "Agregar producto"
      : "+ " + (AGREGAR_TEXTO[clave] || "Agregar");
    agregar.addEventListener("click", function () {
      window.BQMedia.abrir({
        titulo: AGREGAR_TITULO[clave] || "Elegir imagen",
        tipo: "foto",
        conSrcset: clave === "slides",
        alElegir: function (media) {
          /* Sin filtro activo: el item nuevo ("Producto nuevo") no
             coincidiría con la búsqueda y quedaría invisible,
             como si se hubiera borrado. */
          TEXTO_BUSQUEDA = "";
          valor.push(nuevoItem(clave, media, valor));
          alCambiar(true);
          /* El item nuevo se abre directo para completar los datos */
          abrirModalItem(valor.length - 1, clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto);
        },
        /* Varias imágenes de una vez: para un producto, todas pasan a
           ser fotos SUyas (antes se aplicaba solo la primera y las
           demás se perdían). Para slides y tarjetas, cada imagen es
           un ítem nuevo de la lista. */
        alElegirMultiple: function (medias) {
          if (!medias || !medias.length) { return; }
          TEXTO_BUSQUEDA = "";
          if (clave === "productos") {
            var item = nuevoItem(clave, medias[0], valor);
            if (!Array.isArray(item.fotos)) { item.fotos = []; }
            for (var i = 1; i < medias.length; i++) {
              item.fotos.push({
                foto: medias[i].imagen, alt: "",
                ancho: medias[i].ancho || 0, alto: medias[i].alto || 0
              });
            }
            valor.push(item);
          } else {
            for (var j = 0; j < medias.length; j++) {
              valor.push(nuevoItem(clave, medias[j], valor));
            }
          }
          alCambiar(true);
          abrirModalItem(valor.length - 1, clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto);
        }
      });
    });
    return agregar;
  }

  function construirListaCompacta(clave, valor, raiz, ruta, contenedor, alCambiar, alCambiarImagen, contexto) {
    var tipo = tipoDe(clave);
    var caja = crear("div");
    caja.className = "lista-campo bloque-productos" + (tipo.visual ? " es-visual" : "");
    caja.setAttribute("data-lista-clave", clave);

    /* --- Encabezado del bloque (nombre + contador) --- */
    var cabecera = crear("div");
    cabecera.className = "bloque-cabecera";
    var titulo = crear("h3");
    titulo.className = "lista-titulo";
    titulo.textContent = tipo.visual ? "Productos" : (DICT_LISTAS[clave] || tipo.plural);
    cabecera.appendChild(titulo);
    var contador = crear("span");
    contador.className = "bloque-contador";
    contador.setAttribute("aria-live", "polite");
    cabecera.appendChild(contador);
    caja.appendChild(cabecera);

    if (tipo.visual) {
      var descripcion = crear("p");
      descripcion.className = "bloque-productos-descripcion";
      descripcion.textContent = "Tocá una ficha para editar el producto. Sus fotos, precio y etiquetas se ven sin abrir el formulario.";
      caja.appendChild(descripcion);

      var filtros = crear("div");
      filtros.className = "productos-filtros-rapidos";
      filtros.setAttribute("aria-label", "Filtros rápidos del catálogo");
      var grupoFiltros = crear("div");
      grupoFiltros.className = "productos-filtros-grupo";
      [
        { texto: "Todos", accion: "todos" },
        { texto: "Con precio", accion: "precio" },
        { texto: "A consultar", accion: "consultar" },
        { texto: "Destacados", accion: "destacados" },
        { texto: "Sin foto", accion: "sin-foto" }
      ].forEach(function (filtro, indice) {
        var boton = crear("button", "productos-filtro" + (indice === 0 ? " is-activo" : ""), filtro.texto);
        boton.type = "button";
        boton.setAttribute("data-productos-filtro", filtro.accion);
        boton.setAttribute("aria-pressed", indice === 0 ? "true" : "false");
        boton.addEventListener("click", function () {
          $$(".productos-filtro", filtros).forEach(function (otro) {
            var activo = otro === boton;
            otro.classList.toggle("is-activo", activo);
            otro.setAttribute("aria-pressed", activo ? "true" : "false");
          });
          aplicarBusqueda(caja, clave, valor);
        });
        grupoFiltros.appendChild(boton);
      });
      filtros.appendChild(grupoFiltros);

      /* «Agregar producto» vive al extremo opuesto de «Sin foto», dentro
         de la misma barra de herramientas. Así la acción principal queda
         siempre visible sin recorrer todo el bloque hasta el final. */
      var agregarProducto = crearBotonAgregarItem(
        clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto
      );
      if (agregarProducto) { filtros.appendChild(agregarProducto); }
      caja.appendChild(filtros);
    }

    /* --- Buscador: bloque propio, separado del nombre --- */
    if (tipo.conBuscador) {
      var bloqueBuscar = crear("div");
      bloqueBuscar.className = "bloque-buscar";
      var lupa = crear("span");
      lupa.className = "buscar-lupa";
      lupa.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
      var buscar = crear("input");
      buscar.type = "text";
      buscar.className = "lista-buscar";
      buscar.placeholder = "Buscar " + tipo.singular.toLowerCase() + " por nombre…";
      buscar.value = TEXTO_BUSQUEDA;
      buscar.setAttribute("aria-label", "Buscar " + tipo.singular.toLowerCase() + " por nombre");
      bloqueBuscar.appendChild(lupa);
      bloqueBuscar.appendChild(buscar);
      caja.appendChild(bloqueBuscar);
      buscar.addEventListener("input", function () {
        TEXTO_BUSQUEDA = buscar.value;
        aplicarBusqueda(caja, clave, valor);
      });
    }

    /* --- Íconos: rejilla con filas, o carrusel si son muchos --- */
    var esCarrusel = !tipo.visual && valor.length > 10;
    var wrap = crear("div");
    wrap.className = "prod-tira-wrap";
    var tira = crear("div");
    tira.className = "prod-tira" + (esCarrusel ? " es-carrusel" : "");
    valor.forEach(function (item, i) {
      tira.appendChild(crearTileItem(clave, item, i, function (indice) {
        abrirModalItem(indice, clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto);
      }, raiz));
    });
    wrap.appendChild(tira);

    if (esCarrusel) {
      var izq = crear("button");
      izq.type = "button";
      izq.className = "prod-flecha prod-flecha-izq";
      izq.setAttribute("aria-label", tipo.plural + " anteriores");
      izq.innerHTML = "&lsaquo;";
      var der = crear("button");
      der.type = "button";
      der.className = "prod-flecha prod-flecha-der";
      der.setAttribute("aria-label", tipo.plural + " siguientes");
      der.innerHTML = "&rsaquo;";
      var paso = function (dir) {
        tira.scrollBy({ left: dir * Math.max(220, Math.round(tira.clientWidth * 0.8)), behavior: "smooth" });
      };
      izq.addEventListener("click", function () { paso(-1); });
      der.addEventListener("click", function () { paso(1); });
      wrap.appendChild(izq);
      wrap.appendChild(der);
    }
    caja.appendChild(wrap);

    var vacio = crear("p");
    vacio.className = "nota nota-vacia";
    caja.appendChild(vacio);

    /* --- Agregar item --- */
    /* Productos ya usa la acción compacta de la barra de filtros. */
    if (!tipo.visual) {
      var agregar = crearBotonAgregarItem(
        clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto
      );
      if (agregar) { caja.appendChild(agregar); }
    }

    contenedor.appendChild(caja);
    aplicarBusqueda(caja, clave, valor);
  }

  /* -------------------- Ventana de edición del item --------------------- */
  function abrirModalItem(indice, clave, valor, raiz, ruta, alCambiar, alCambiarImagen, contexto) {
    var modal = document.getElementById("modal-item");
    if (!modal || !valor[indice]) { return; }
    MODAL_ITEM = {
      indice: indice, clave: clave, valor: valor, raiz: raiz, ruta: ruta,
      alCambiar: alCambiar, alCambiarImagen: alCambiarImagen, contexto: contexto
    };
    pintarModalItem();
    if (window.BQModales && window.BQModales.abrir) {
      window.BQModales.abrir(modal);
    } else {
      modal.hidden = false;
    }
  }

  function cerrarModalItem() {
    var modal = document.getElementById("modal-item");
    MODAL_ITEM = null;
    if (modal) {
      if (window.BQModales && window.BQModales.cerrar) { window.BQModales.cerrar(modal); }
      else { modal.hidden = true; }
    }
  }

  function pintarModalItem() {
    var m = MODAL_ITEM;
    if (!m) { return; }
    var tipo = tipoDe(m.clave);
    var cuerpo = document.getElementById("modal-item-cuerpo");
    var titulo = document.getElementById("modal-item-titulo");
    var item = m.valor[m.indice];
    if (!item) { cerrarModalItem(); return; }

    if (titulo) {
      titulo.textContent = tipo.nombre(item, m.indice);
    }
    var posicion = document.getElementById("modal-item-posicion");
    if (posicion) {
      posicion.textContent = tipo.singular + " " + (m.indice + 1) + " de " + m.valor.length;
    }

    if (cuerpo) {
      cuerpo.innerHTML = "";
      cuerpo.classList.toggle("es-producto", m.clave === "productos");
      construirObjeto(item, m.raiz, m.ruta.concat([m.indice]), cuerpo,
        m.alCambiar, m.alCambiarImagen, { lista: m.clave, fotosCompactas: true });
    }

    var acciones = document.getElementById("modal-item-acciones");
    if (acciones) {
      acciones.innerHTML = "";
      acciones.appendChild(botonMini("↑", "Subir en la lista", function () { moverItem(-1); }));
      acciones.appendChild(botonMini("↓", "Bajar en la lista", function () { moverItem(1); }));
      var quitar = crear("button");
      quitar.type = "button";
      quitar.className = "lista-quitar";
      quitar.textContent = "Quitar " + tipo.singular.toLowerCase();
      quitar.addEventListener("click", function () { quitarItem(); });
      acciones.appendChild(quitar);
    }
    /* Si la ventana está abierta y el control que tenía el foco se
       reconstruyó (fotos, mover, quitar), el foco no se pierde detrás. */
    var modalItem = document.getElementById("modal-item");
    if (modalItem && !modalItem.hidden && !modalItem.contains(document.activeElement)) {
      if (window.BQModales && window.BQModales.enfocar) { window.BQModales.enfocar(modalItem); }
    }
  }

  /* La lista de fotos vive dentro de la ficha del producto. Al quitar,
     agregar o editar una foto, la ventana abierta tiene que repintarse en
     el acto: antes el dato cambiaba pero la fila seguía a la vista y
     parecía que el botón no hacía nada. */
  function refrescarFotosDelModal(valor) {
    if (!MODAL_ITEM) { return; }
    var item = MODAL_ITEM.valor[MODAL_ITEM.indice];
    if (item && item.fotos === valor) { pintarModalItem(); }
  }

  /* Refleja en el ícono y en el título de la ventana los cambios hechos
     dentro de la ventana (sin esperar a que se reconstruya el formulario). */
  function sincronizarItem(indice) {
    var m = MODAL_ITEM;
    if (!m) { return; }
    var tipo = tipoDe(m.clave);
    var item = m.valor[indice];
    if (!item) { return; }

    var bloque = document.querySelector(
      ".lista-campo[data-lista-clave=\"" + m.clave + "\"]"
    );
    var tile = bloque
      ? bloque.querySelector(".prod-tile[data-indice=\"" + indice + "\"]")
      : null;
    if (tile) {
      var etiqueta = tile.querySelector(".prod-tile-nombre");
      if (etiqueta) { etiqueta.textContent = tipo.nombre(item, indice); }
      var nuevaEtiquetaAccesible = etiquetaAccesibleTile(m.clave, item, indice, m.raiz);
      tile.setAttribute("aria-label", nuevaEtiquetaAccesible);
      tile.setAttribute("title", nuevaEtiquetaAccesible);
      var meta = tile.querySelector(".prod-tile-meta");
      if (meta) { meta.textContent = tipo.meta(item); }

      var precio = tile.querySelector(".prod-tile-precio");
      if (precio) {
        precio.textContent = precioVisible(item.precio);
        precio.classList.toggle("es-parcial", !precioEsNumero(item.precio));
      }

      var insignias = tile.querySelector(".prod-tile-insignias");
      if (insignias) {
        insignias.innerHTML = "";
        if (item.destacado) {
          insignias.appendChild(crear("span", "prod-insignia es-destacado", "Destacado"));
        }
        var categorias = Array.isArray(item.categorias) ? item.categorias : [];
        categorias.slice(0, 2).forEach(function (id) {
          var op = opcionesDe("categorias-producto", m.raiz).filter(function (o) { return o.id === id; })[0];
          insignias.appendChild(crear("span", "prod-insignia es-categoria", op ? op.titulo : id));
        });
        if (categorias.length > 2) {
          insignias.appendChild(crear("span", "prod-insignia es-mas", "+" + (categorias.length - 2)));
        }
        insignias.hidden = !insignias.childNodes.length;
      }
    }

    /* El resumen y el uso de etiquetas también se actualizan al instante:
       no hace falta cerrar la ficha para ver el nuevo estado del catálogo. */
    if (m.clave === "productos") {
      actualizarIndicadoresCatalogo(document.querySelector(".panel-productos"), m.valor);
      actualizarUsosCategorias(m.raiz);
      /* Los filtros rápidos se recalculan con el precio, destacado, foto o
         nombre que acaban de cambiar. */
      var cajaProductos = document.querySelector(".bloque-productos.es-visual");
      if (cajaProductos) { aplicarBusqueda(cajaProductos, m.clave, m.valor); }
    }

    var titulo = document.getElementById("modal-item-titulo");
    if (titulo) { titulo.textContent = tipo.nombre(item, indice); }
  }

  function moverItem(delta) {
    var m = MODAL_ITEM;
    if (!m) { return; }
    var i = m.indice;
    if (delta < 0 && i <= 0) { return; }
    if (delta > 0 && i >= m.valor.length - 1) { return; }
    var sacado = m.valor.splice(i, 1)[0];
    m.valor.splice(i + delta, 0, sacado);
    m.indice = i + delta;
    m.alCambiar(true);
    /* La ficha abierta reconstruye su cuerpo con el nuevo índice: si no,
       la posición, los textos y las rutas quedarían apuntando al anterior. */
    if (MODAL_ITEM === m) { pintarModalItem(); }
  }

  function quitarItem() {
    var m = MODAL_ITEM;
    if (!m) { return; }
    var item = m.valor[m.indice] || {};
    var quitar = function () {
      m.valor.splice(m.indice, 1);
      cerrarModalItem();
      m.alCambiar(true);
    };
    if (window.BQConfirmar) {
      window.BQConfirmar(tipoDe(m.clave).quitarTexto(item), quitar);
    } else {
      quitar();
    }
  }

  /* -------------------- Fotos del producto (compactas) -------------------- */
  function construirListaFotos(clave, valor, raiz, ruta, contenedor, alCambiar, alCambiarImagen, contexto) {
    var caja = crear("div");
    caja.className = "lista-campo lista-fotos";

    var cabecera = crear("div");
    cabecera.className = "bloque-cabecera";
    var titulo = crear("h3");
    titulo.className = "lista-titulo";
    titulo.textContent = DICT_LISTAS[clave] || "Fotos";
    cabecera.appendChild(titulo);
    var contador = crear("span");
    contador.className = "bloque-contador";
    contador.textContent = valor.length ? valor.length + " fotos" : "";
    cabecera.appendChild(contador);
    caja.appendChild(cabecera);

    valor.forEach(function (foto, i) {
      var fila = crear("div");
      fila.className = "foto-fila";

      var thumb = crear("img");
      thumb.className = "foto-thumb";
      thumb.alt = "";
      if (foto && foto.foto) {
        thumb.src = urlImagen(foto.foto);
        if (window.BQ_SUBIDAS && window.BQ_SUBIDAS[foto.foto]) { thumb.src = window.BQ_SUBIDAS[foto.foto]; }
        thumb.onerror = function () { thumb.hidden = true; };
      }
      fila.appendChild(thumb);

      var info = crear("div");
      info.className = "foto-info";
      var nombre = crear("strong");
      nombre.textContent = "Foto " + (i + 1);
      info.appendChild(nombre);
      var detalle = crear("small");
      var medidas = (foto && foto.ancho) ? (foto.ancho + "×" + foto.alto) : "sin medidas";
      detalle.textContent = medidas + (foto && foto.alt ? " · " + foto.alt : "");
      info.appendChild(detalle);
      fila.appendChild(info);

      /* El lápiz edita la imagen que ya está (recorte + zoom), igual
         que antes de subirla; «Datos» despliega texto alt y medidas. */
      fila.appendChild(botonMini("✎", "Editar foto (recortar y zoom)", function () {
        if (!window.BQMedia || !foto.foto) { return; }
        window.BQMedia.abrir({
          titulo: "Editar foto " + (i + 1),
          tipo: "foto",
          edicionDe: foto.foto,
          alElegir: function (media) {
            foto.foto = media.imagen;
            if (media.ancho) { foto.ancho = media.ancho; }
            if (media.alto) { foto.alto = media.alto; }
            alCambiar(true);
            refrescarFotosDelModal(valor);
          }
        });
      }));
      var botonDatos = botonMini("···", "Datos de esta foto (texto alt y medidas)", function () {
        var campos = fila.nextElementSibling;
        if (campos) {
          campos.hidden = !campos.hidden;
          botonDatos.setAttribute("aria-expanded", campos.hidden ? "false" : "true");
        }
      });
      botonDatos.setAttribute("aria-expanded", "false");
      fila.appendChild(botonDatos);
      fila.appendChild(botonMini("✕", "Quitar esta foto", function () {
        if (fila.classList.contains("is-quitando")) { return; }
        fila.classList.add("is-quitando");
        window.setTimeout(function () {
          var pos = valor.indexOf(foto);
          if (pos !== -1) { valor.splice(pos, 1); }
          alCambiar(true);
          refrescarFotosDelModal(valor);
        }, 180);
      }, true));

      caja.appendChild(fila);

      /* Los datos de la foto se despliegan debajo al pedirlos */
      var campos = crear("div");
      campos.className = "foto-campos";
      campos.hidden = true;
      construirObjeto(foto, raiz, ruta.concat([i]), campos, alCambiar, alCambiarImagen, { lista: "fotos" });
      caja.appendChild(campos);
    });

    if (window.BQMedia) {
      var agregar = crear("button");
      agregar.type = "button";
      agregar.className = "btn-borde btn-bloque lista-agregar";
      agregar.textContent = "+ Agregar foto";
      agregar.addEventListener("click", function () {
        window.BQMedia.abrir({
          titulo: "Foto del producto",
          tipo: "foto",
          alElegir: function (media) {
            valor.push({ foto: media.imagen, alt: "", ancho: media.ancho || 0, alto: media.alto || 0 });
            alCambiar(true);
            refrescarFotosDelModal(valor);
          },
          /* Varias fotos de una vez: se agregan TODAS al producto.
             Antes, al elegir varias en la galería, solo entraba la
             primera (las demás se perdían sin avisar). */
          alElegirMultiple: function (medias) {
            if (!medias || !medias.length) { return; }
            for (var i = 0; i < medias.length; i++) {
              valor.push({
                foto: medias[i].imagen, alt: "",
                ancho: medias[i].ancho || 0, alto: medias[i].alto || 0
              });
            }
            alCambiar(true);
            refrescarFotosDelModal(valor);
          }
        });
      });
      caja.appendChild(agregar);
    }

    contenedor.appendChild(caja);
  }

  /* ------------------------ Listas de items -------------------------------- */
  function nombreDeItem(clave, item, i) {
    if (clave === "slides") { return "Foto " + (i + 1); }
    if (clave === "fotos") { return "Foto " + (i + 1); }
    if (item && typeof item === "object") {
      if (item.titulo) { return (i + 1) + ". " + item.titulo; }
      if (item.etiqueta) { return (i + 1) + ". " + item.etiqueta; }
      if (item.texto) { return (i + 1) + ". " + item.texto; }
    }
    return "Ítem " + (i + 1);
  }

  /* Resumen visual del item: miniatura + título + badges — hace que el
     header del collapsed ya cuente la historia sin abrirlo. */
  function crearResumenItem(clave, item, i) {
    var wrap = crear("div");
    wrap.className = "item-resumen";

    /* Miniatura según el tipo de item */
    var rutaImagen = null;
    if (clave === "productos" && item.fotos && item.fotos[0]) { rutaImagen = item.fotos[0].foto; }
    else if (clave === "tarjetas" && item.imagen) { rutaImagen = item.imagen; }
    else if (clave === "slides" && item.imagen) { rutaImagen = item.imagen; }
    else if (clave === "fotos" && item.foto) { rutaImagen = item.foto; }
    else if (item.imagen) { rutaImagen = item.imagen; }
    else if (item.foto) { rutaImagen = item.foto; }

    if (rutaImagen) {
      var im = crear("img");
      im.className = "item-resumen-thumb";
      im.alt = "";
      try { im.src = new URL(rutaImagen, location.origin).href; } catch (e2) { im.hidden = true; }
      if (window.BQ_SUBIDAS && window.BQ_SUBIDAS[rutaImagen]) { im.src = window.BQ_SUBIDAS[rutaImagen]; }
      im.onerror = function () { im.hidden = true; };
      wrap.appendChild(im);
    }

    var info = crear("div");
    info.className = "item-resumen-info";

    var titulo = crear("strong");
    titulo.textContent = nombreDeItem(clave, item, i);
    info.appendChild(titulo);

    var meta = crear("div");
    meta.className = "item-resumen-meta";

    /* Badges de mascota con color (solo productos) */
    if (clave === "productos" && item.mascotas) {
      var m = String(item.mascotas).split(/\s+/);
      if (m.indexOf("perro") !== -1) {
        var bPerro = crear("span");
        bPerro.className = "pet-badge pet-perro";
        bPerro.textContent = "Perro";
        meta.appendChild(bPerro);
      }
      if (m.indexOf("gato") !== -1) {
        var bGato = crear("span");
        bGato.className = "pet-badge pet-gato";
        bGato.textContent = "Gato";
        meta.appendChild(bGato);
      }
    }

    /* Precio visible en el header */
    if (item.precio && String(item.precio).trim()) {
      var precio = crear("span");
      precio.className = "item-resumen-precio";
      precio.textContent = window.BQPrecio ? window.BQPrecio.formatear(item.precio) : String(item.precio);
      meta.appendChild(precio);
    }

    /* Contador de fotos */
    var numFotos = 0;
    if (clave === "productos" && item.fotos) { numFotos = item.fotos.length; }
    if (numFotos > 0) {
      var fotos = crear("span");
      fotos.className = "item-resumen-fotos";
      fotos.textContent = numFotos + (numFotos === 1 ? " foto" : " fotos");
      meta.appendChild(fotos);
    }

    if (meta.childNodes.length) { info.appendChild(meta); }
    wrap.appendChild(info);
    return wrap;
  }

  /* Clase de mascota para el borde de color del card */
  function claseMascota(item) {
    if (!item || !item.mascotas) { return ""; }
    var m = Array.isArray(item.mascotas)
      ? item.mascotas.map(function (x) { return String(x).toLowerCase(); })
      : String(item.mascotas).split(/\s+/);
    var tienePerro = m.some(function (x) { return x.indexOf("perro") === 0; });
    var tieneGato = m.some(function (x) { return x.indexOf("gato") === 0; });
    if (tienePerro && tieneGato) { return "pet-ambos"; }
    if (tienePerro) { return "pet-perro"; }
    if (tieneGato) { return "pet-gato"; }
    return "";
  }

  function botonMini(texto, titulo, alClic, peligro) {
    var b = crear("button");
    b.type = "button";
    b.className = "mini-btn" + (peligro ? " is-peligro" : "");
    b.textContent = texto;
    b.title = titulo;
    b.setAttribute("aria-label", titulo);
    b.addEventListener("click", alClic);
    return b;
  }

  /* Íconos SVG para las acciones de las etiquetas, con el mismo trazo que el
     resto del panel en lugar de caracteres de texto. Sólo cambia el dibujo:
     el título accesible y el comportamiento son los de siempre. */
  var ICONOS_MINI = {
    subir: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10 8 5.5 12.5 10"/></svg>',
    bajar: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6"/></svg>',
    quitar: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
  };

  /* Íconos del botón «Ordenar» y de la marca del criterio elegido. */
  var SVG_CARET_ORDEN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5 8 10.5 12 6.5"/></svg>';
  var SVG_CHECK_ORDEN = '<svg class="tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';

  function botonMiniIcono(icono, titulo, alClic, peligro) {
    var b = botonMini("", titulo, alClic, peligro);
    b.innerHTML = ICONOS_MINI[icono] || "";
    return b;
  }

  /* ------------ Orden de las etiquetas del catálogo ----------------------- */
  /* Criterios del botón «Ordenar». Las etiquetas no tienen fecha propia: la
     antigüedad es el orden en que se añadieron al catálogo, que queda
     registrado la primera vez que se ve cada una para que el criterio
     «más antigua primero» siga funcionando aunque la lista se ordene por
     otro motivo. */
  var CRITERIOS_ORDEN = [
    { id: "antigua", texto: "Más antigua primero" },
    { id: "nueva", texto: "Más nueva primero" },
    { id: "nombre", texto: "Por nombre (A–Z)" },
    { id: "uso-desc", texto: "Por uso (más productos primero)" },
    { id: "uso-asc", texto: "Por uso (menos productos primero)" }
  ];
  var ORDEN_ETIQUETAS = {};
  var CRITERIO_ORDEN = {};

  function registrarAntiguedadEtiquetas(valor) {
    valor.forEach(function (item, i) {
      var clave = item.id || ("sin-id-" + i);
      if (ORDEN_ETIQUETAS[clave] === undefined) { ORDEN_ETIQUETAS[clave] = i; }
    });
  }

  function ordenarEtiquetas(criterio, valor, raiz) {
    var porNombre = function (a, b) {
      return String(a.titulo || "").trim().toLowerCase()
        .localeCompare(String(b.titulo || "").trim().toLowerCase(), "es");
    };
    var antiguedad = function (item) {
      var clave = item.id || "";
      return ORDEN_ETIQUETAS[clave] === undefined ? 9999 : ORDEN_ETIQUETAS[clave];
    };
    var usos = function (item) { return usosDeCategoria(item.id, raiz); };
    var orden = valor.slice();
    if (criterio === "nombre") {
      orden.sort(porNombre);
    } else if (criterio === "uso-desc") {
      orden.sort(function (a, b) { return usos(b) - usos(a) || porNombre(a, b); });
    } else if (criterio === "uso-asc") {
      orden.sort(function (a, b) { return usos(a) - usos(b) || porNombre(a, b); });
    } else if (criterio === "nueva") {
      orden.sort(function (a, b) { return antiguedad(b) - antiguedad(a) || porNombre(a, b); });
    } else {
      orden.sort(function (a, b) { return antiguedad(a) - antiguedad(b) || porNombre(a, b); });
    }
    valor.length = 0;
    Array.prototype.push.apply(valor, orden);
  }

  /* Botón «Ordenar» con un menú corto de criterios. El menú se despliega bajo
     el botón, se cierra al tocar fuera o con Escape y, al elegir un criterio,
     las etiquetas se reordenan al instante (queda pendiente de guardar, igual
     que antes cuando se reordenaban a mano). */
  function construirMenuOrden(clave, valor, raiz, alCambiar) {
    var wrap = crear("div");
    wrap.className = "ordenar-menu";

    var boton = crear("button");
    boton.type = "button";
    boton.className = "ordenar-boton";
    boton.setAttribute("aria-haspopup", "true");
    boton.setAttribute("aria-expanded", "false");
    boton.innerHTML = '<span class="ordenar-boton-texto">Ordenar</span>' + SVG_CARET_ORDEN;
    wrap.appendChild(boton);

    var lista = crear("ul");
    lista.className = "ordenar-lista";
    lista.setAttribute("role", "menu");

    var criterioActual = CRITERIO_ORDEN[clave] || "antigua";
    CRITERIOS_ORDEN.forEach(function (c) {
      var item = crear("li");
      item.setAttribute("role", "none");
      var opcion = crear("button");
      opcion.type = "button";
      opcion.className = "ordenar-opcion";
      opcion.setAttribute("role", "menuitem");
      opcion.setAttribute("aria-current", c.id === criterioActual ? "true" : "false");
      var texto = crear("span");
      texto.textContent = c.texto;
      opcion.appendChild(texto);
      opcion.insertAdjacentHTML("beforeend", SVG_CHECK_ORDEN);
      opcion.addEventListener("click", function () {
        CRITERIO_ORDEN[clave] = c.id;
        cerrar(false);
        ordenarEtiquetas(c.id, valor, raiz);
        alCambiar(true);
      });
      item.appendChild(opcion);
      lista.appendChild(item);
    });
    wrap.appendChild(lista);

    var abierto = false;
    function fueraClick(evento) {
      if (!wrap.contains(evento.target)) { cerrar(false); }
    }
    function fueraTecla(evento) {
      if (evento.key === "Escape" || evento.key === "Esc") { cerrar(true); }
    }
    function abrir() {
      abierto = true;
      wrap.classList.add("es-abierto");
      boton.setAttribute("aria-expanded", "true");
      /* Si el panel no tiene espacio debajo, el menú se abre hacia arriba para
         no quedar cortado por el borde del formulario. */
      var alto = lista.offsetHeight || 190;
      var caja = boton.getBoundingClientRect();
      var contenedor = wrap.closest(".editor-form");
      var limite = (contenedor || document.documentElement).getBoundingClientRect();
      var espacioAbajo = limite.bottom - caja.bottom;
      var espacioArriba = caja.top - limite.top;
      wrap.classList.toggle("es-arriba", espacioAbajo < alto + 12 && espacioArriba > espacioAbajo);
      document.addEventListener("click", fueraClick, true);
      document.addEventListener("keydown", fueraTecla, true);
    }
    function cerrar(devolverFoco) {
      if (!abierto) { return; }
      abierto = false;
      wrap.classList.remove("es-abierto");
      boton.setAttribute("aria-expanded", "false");
      document.removeEventListener("click", fueraClick, true);
      document.removeEventListener("keydown", fueraTecla, true);
      if (devolverFoco) { boton.focus(); }
    }

    boton.addEventListener("click", function (evento) {
      evento.stopPropagation();
      if (abierto) { cerrar(false); } else { abrir(); }
    });

    return wrap;
  }

  /* ------------ Lista de texto administrable (categorías de producto) ------ */
  /* Las categorías no llevan foto: se editan como etiquetas redondeadas.
     El identificador no cambia al renombrarlas, para no romper los
     productos que ya las usan. Cada etiqueta muestra cuántos productos la
     están usando. */
  function usosDeCategoria(id, raiz) {
    var usos = 0;
    var secciones = raiz && Array.isArray(raiz.productos)
      ? [raiz]
      : seccionesDe("productos");
    secciones.forEach(function (sec) {
      (sec.productos || []).forEach(function (producto) {
        if (producto && Array.isArray(producto.categorias) &&
            producto.categorias.indexOf(id) !== -1) { usos += 1; }
      });
    });
    return usos;
  }

  /* El uso se ve como un número chico y gris: el texto completo («2 productos
     con esta etiqueta») queda en el title y en el aria-label. Así el chip no
     se estira y la información sigue disponible. */
  function marcarUsoCategoria(nodo, usos) {
    var completo = (usos === 1 ? "1 producto" : usos + " productos") + " con esta etiqueta";
    nodo.textContent = String(usos);
    nodo.title = completo;
    nodo.setAttribute("aria-label", completo);
  }

  function actualizarUsosCategorias(raiz) {
    $$(".fila-pildora[data-categoria-id]").forEach(function (fila) {
      var id = fila.getAttribute("data-categoria-id");
      var usos = usosDeCategoria(id, raiz);
      var texto = fila.querySelector(".categoria-uso");
      if (texto) { marcarUsoCategoria(texto, usos); }
    });
  }

  function construirListaTexto(clave, valor, raiz, ruta, contenedor, alCambiar) {
    var caja = crear("div");
    caja.className = "lista-campo lista-texto lista-categorias";

    /* La antigüedad de cada etiqueta queda registrada la primera vez que se ve
       (la lista puede reordenarse después sin perder ese dato). */
    registrarAntiguedadEtiquetas(valor);

    var cabecera = crear("div");
    cabecera.className = "bloque-cabecera";
    var titulo = crear("h3");
    titulo.className = "lista-titulo";
    titulo.textContent = DICT_LISTAS[clave] || etiquetaDe(clave);
    cabecera.appendChild(titulo);
    var accionesCabecera = crear("div");
    accionesCabecera.className = "bloque-cabecera-acciones";
    var contador = crear("span");
    contador.className = "bloque-contador";
    contador.textContent = valor.length
      ? valor.length + (valor.length === 1 ? " etiqueta" : " etiquetas")
      : "";
    accionesCabecera.appendChild(contador);
    /* El orden se elige desde acá: el botón despliega los criterios y, al
       elegir uno, las etiquetas se reordenan al instante. */
    accionesCabecera.appendChild(construirMenuOrden(clave, valor, raiz, alCambiar));
    cabecera.appendChild(accionesCabecera);
    caja.appendChild(cabecera);

    var nota = crear("p");
    nota.className = "bloque-categorias-descripcion";
    nota.textContent = "Son los filtros del catálogo. Tocá una etiqueta para renombrarla: los productos que la usan siguen vinculados.";
    caja.appendChild(nota);

    if (!valor.length) {
      var vacio = crear("p");
      vacio.className = "nota nota-vacia";
      vacio.textContent = "Todavía no hay etiquetas. Creá la primera para empezar a agrupar productos.";
      caja.appendChild(vacio);
    }

    var filas = crear("div");
    filas.className = "lista-texto-filas lista-texto-pildoras";
    valor.forEach(function (item, i) {
      var fila = crear("div");
      fila.className = "fila-texto fila-pildora";
      fila.setAttribute("data-categoria-id", item.id || "");

      var campo = crear("input");
      campo.type = "text";
      campo.className = "fila-texto-input";
      campo.value = item.titulo || "";
      campo.setAttribute("aria-label", "Nombre de la etiqueta " + (item.titulo || i + 1));
      /* El ancho se mide del texto real con canvas, no con el atributo size:
         size deja bastante espacio vacío a la derecha y estiraba cada chip.
         Si canvas no está disponible se vuelve al método anterior. */
      var ajustar = function () {
        var lienzo = ajustar.lienzo;
        if (!lienzo) {
          try { lienzo = document.createElement("canvas"); } catch (e) { lienzo = null; }
          ajustar.lienzo = lienzo;
        }
        var ctx = lienzo && lienzo.getContext ? lienzo.getContext("2d") : null;
        if (!ctx) {
          campo.size = Math.max(3, campo.value.length + 1);
          return;
        }
        var cs = getComputedStyle(campo);
        ctx.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        var ancho = ctx.measureText(campo.value || "").width;
        campo.style.width = Math.max(28, Math.ceil(ancho) + 6) + "px";
      };
      campo._ajustarAncho = ajustar;
      ajustar();
      campo.addEventListener("input", function () {
        item.titulo = campo.value;
        ajustar();
        campo.setAttribute("aria-label", "Nombre de la etiqueta " + (campo.value || "sin nombre"));
        actualizarFichasProductos(raiz);
        alCambiar();
      });
      fila.appendChild(campo);

      var usos = usosDeCategoria(item.id, raiz);
      var uso = crear("span", "categoria-uso");
      marcarUsoCategoria(uso, usos);
      fila.appendChild(uso);

      /* Sólo queda el botón de quitar: el orden se resuelve desde el botón
         «Ordenar» de la cabecera, así el nombre se edita sin que nada le
         tape el texto. */
      var acciones = crear("div");
      acciones.className = "fila-pildora-acciones";
      acciones.appendChild(botonMiniIcono("quitar", "Quitar etiqueta " + (item.titulo || i + 1), function () {
        var quitar = function () {
          var id = item.id;
          valor.splice(i, 1);
          /* Los productos que la tenían pierden la categoría: si no, el
             filtro mostraría una categoría que ya no existe. */
          ((raiz && raiz.productos) || []).forEach(function (p) {
            if (Array.isArray(p.categorias)) {
              p.categorias = p.categorias.filter(function (c) { return c !== id; });
            }
          });
          alCambiar(true);
        };
        var nombre = item.titulo || "esta etiqueta";
        if (window.BQConfirmar) {
          window.BQConfirmar("¿Quitar la etiqueta «" + nombre + "»? También se quitará de sus productos.", quitar);
        } else {
          quitar();
        }
      }, true));
      fila.appendChild(acciones);

      filas.appendChild(fila);
    });
    caja.appendChild(filas);

    /* Si la fuente del panel termina de cargar después, se vuelve a medir:
       el ancho del texto cambia unos píxeles entre la fuente de reserva e Inter. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        filas.querySelectorAll(".fila-texto-input").forEach(function (c) {
          if (c._ajustarAncho) { c._ajustarAncho(); }
        });
      });
    }

    var agregar = crear("button");
    agregar.type = "button";
    agregar.className = "lista-agregar-pildora";
    agregar.textContent = "+ Nueva etiqueta";
    agregar.addEventListener("click", function () {
      var n = valor.length + 1;
      var id = "categoria-" + n;
      while (valor.some(function (c) { return c.id === id; })) {
        n += 1;
        id = "categoria-" + n;
      }
      valor.push({ id: id, titulo: "Nueva etiqueta" });
      alCambiar(true);
    });
    filas.appendChild(agregar);

    contenedor.appendChild(caja);
  }

  function construirLista(clave, valor, raiz, ruta, contenedor, alCambiar, alCambiarImagen, contexto) {
    var regla = REGLAS[clave];

    /* Productos, fotos del carrusel y tarjetas: íconos + ventana de
       edición (ya no tarjetas largas que se desplegaban todas juntas) */
    if (TIPOS_LISTA[clave]) {
      construirListaCompacta(clave, valor, raiz, ruta, contenedor, alCambiar, alCambiarImagen, contexto);
      return;
    }

    /* Listas de texto plano (viñetas, redes) usan un solo campo */
    if (regla && (regla.tipo === "lista-texto" || regla.tipo === "orden-redes")) {
      contenedor.appendChild(crearCampo(clave, valor, raiz, ruta, alCambiar, contexto));
      return;
    }

    var caja = crear("div");
    caja.className = "lista-campo";

    var titulo = crear("h3");
    titulo.className = "lista-titulo";
    titulo.textContent = (DICT_LISTAS[clave] || etiquetaDe(clave)) +
      (Array.isArray(valor) && valor.length ? " (" + valor.length + ")" : "");
    caja.appendChild(titulo);

    if (!valor || valor.length === 0) {
      var vacio = crear("p");
      vacio.className = "nota";
      vacio.textContent = "(sin elementos todavía)";
      caja.appendChild(vacio);
    }

    var esEditable = EDITABLES[clave] && Array.isArray(valor);

    (valor || []).forEach(function (item, i) {
      var cajaItem = crear("details");
      cajaItem.className = "item-lista";
      /* El primero abre solo: entrar y ver 5 cerrados da pereza.
         En listas de un solo item, también abre. */
      cajaItem.open = i === 0 || (valor || []).length === 1;

      /* Borde de color según mascota (productos) */
      var petClase = claseMascota(item);
      if (petClase) { cajaItem.classList.add(petClase); }

      /* Resumen visual: miniatura + título + badges + precio */
      var resumen = crear("summary");
      if (item && typeof item === "object") {
        resumen.appendChild(crearResumenItem(clave, item, i));
      } else {
        resumen.textContent = nombreDeItem(clave, item, i);
      }
      cajaItem.appendChild(resumen);

      if (item && typeof item === "object") {
        var cuerpo = crear("div");
        cuerpo.className = "item-lista-cuerpo";
        construirObjeto(item, raiz, ruta.concat([i]), cuerpo, alCambiar, alCambiarImagen, { lista: clave });
        cajaItem.appendChild(cuerpo);
      }

      /* Acciones del item: mover y quitar (solo listas editables) */
      if (esEditable) {
        var acciones = crear("div");
        acciones.className = "item-lista-acciones";
        acciones.appendChild(botonMini("↑", "Subir", function () {
          if (i === 0) { return; }
          var sacado = valor.splice(i, 1)[0];
          valor.splice(i - 1, 0, sacado);
          alCambiar(true);
        }));
        acciones.appendChild(botonMini("↓", "Bajar", function () {
          if (i >= valor.length - 1) { return; }
          var sacado2 = valor.splice(i, 1)[0];
          valor.splice(i + 1, 0, sacado2);
          alCambiar(true);
        }));
        acciones.appendChild(botonMini("✕", "Quitar", function () {
          valor.splice(i, 1);
          alCambiar(true);
        }, true));

        cajaItem.appendChild(acciones);
      }

      caja.appendChild(cajaItem);
    });

    /* Aviso para fotos internas sin edición de imagen directa */
    if (clave === "slides" || clave === "fotos") {
      /* (las fotos ya se administran acá: el aviso anterior quedó para
         campos internos como srcset/sizes, ocultos más arriba) */
    }

    /* Agregar: primero se elige la imagen, después se crea el item */
    if (esEditable && window.BQMedia) {
      var agregar = crear("button");
      agregar.type = "button";
      agregar.className = "btn-borde btn-bloque lista-agregar";
      agregar.textContent = "+ " + AGREGAR_TEXTO[clave];
      agregar.addEventListener("click", function () {
        window.BQMedia.abrir({
          titulo: AGREGAR_TITULO[clave],
          tipo: "foto",
          conSrcset: clave === "slides",
          alElegir: function (media) {
            valor.push(nuevoItem(clave, media, valor));
            alCambiar(true);
          },
          /* Varias imágenes de una vez: cada una es un ítem nuevo. */
          alElegirMultiple: function (medias) {
            if (!medias || !medias.length) { return; }
            for (var i = 0; i < medias.length; i++) {
              valor.push(nuevoItem(clave, medias[i], valor));
            }
            alCambiar(true);
          }
        });
      });
      caja.appendChild(agregar);
    }

    contenedor.appendChild(caja);
  }

  /* ------------------------ Recorrido del objeto --------------------------- */
  function construirGrupo(clave, objeto, raiz, ruta, contenedor, alCambiar, alCambiarImagen, contexto) {
    var fieldset = crear("fieldset");
    fieldset.className = "grupo";
    var leyenda = crear("legend");
    leyenda.textContent = GRUPOS[clave] || etiquetaDe(clave);
    fieldset.appendChild(leyenda);
    construirObjeto(objeto, raiz, ruta, fieldset, alCambiar, alCambiarImagen,
      { lista: contexto && contexto.lista, grupo: clave });
    contenedor.appendChild(fieldset);
  }

  /* Orden de presentación en la ventana de producto: el JSON puede
     traer las claves en otro orden (según cómo se creó cada producto)
     y el formulario las seguía tal cual — en algunos, «Categorías» y
     «Destacado» quedaban debajo de «+ Agregar foto». */
  /* Cómo se agrupan los campos de un producto en su ventana de edición:
     primero lo esencial, después la organización en el catálogo. */
  var GRUPO_PRODUCTO = {
    id: "identidad",
    titulo: "esencial",
    descripcion: "esencial",
    precio: "esencial",
    presentacion: "esencial",
    mascotas: "organizacion",
    categorias: "organizacion",
    destacado: "organizacion",
    fotos: "fotos"
  };

  var TITULOS_GRUPO_PRODUCTO = {
    identidad: "Identificador del producto",
    esencial: "Lo esencial",
    organizacion: "Dónde y cómo se muestra",
    fotos: "Fotos del producto"
  };

  /* El identificador del producto se muestra pero no se edita: es lo que
     usa el carrito para reconocer el producto (cambiarlo dejaría fuera
     los pedidos ya guardados). Antes ocupaba una tarjeta completa; ahora
     queda como una línea técnica compacta, arriba del formulario. */
  function crearIdentificadorProducto(valor) {
    var caja = crear("div");
    caja.className = "campo-identificador";

    var rot = crear("span");
    rot.className = "campo-identificador-rotulo";
    rot.textContent = "ID";
    caja.appendChild(rot);

    var valorLectura = crear("code");
    valorLectura.className = "campo-identificador-valor";
    valorLectura.textContent = valor ? String(valor) : "(se genera al guardar)";
    caja.appendChild(valorLectura);

    var nota = crear("span");
    nota.className = "campo-identificador-nota";
    nota.textContent = "Código interno · no se cambia";
    nota.title = "El carrito y los pedidos usan este código para reconocer el producto.";
    caja.appendChild(nota);

    return caja;
  }

  var ORDEN_PRODUCTO = {
    titulo: 0, descripcion: 1, precio: 2, presentacion: 3,
    mascotas: 4, categorias: 5, destacado: 6, fotos: 7, id: 8
  };

  function construirObjeto(objeto, raiz, ruta, contenedor, alCambiar, alCambiarImagen, contexto, excluidas) {
    /* Los campos técnicos van aparte, al final, en «Campos avanzados»:
      el día a día se edita sin ruido, pero nada queda fuera del panel. */
    var avanzados = [];

    var claves = Object.keys(objeto);
    var esProducto = !!(contexto && contexto.lista === "productos");

    /* En la ventana de un producto los campos se agrupan por importancia:
       primero lo esencial, después la organización en el catálogo y por
       último las fotos. Cada grupo tiene su propio cuerpo para ordenar los
       campos en dos columnas sin encimar tarjetas ni contenidos. */
    var grupos = null;
    var ordenGrupos = [];
    if (esProducto) {
      grupos = {};
      ordenGrupos = ["esencial", "organizacion", "fotos"];
      ordenGrupos.forEach(function (nombre) {
        var caja = crear("div");
        caja.className = "form-grupo form-grupo-" + nombre;
        var titulo = crear("h3");
        titulo.className = "form-grupo-titulo";
        titulo.textContent = TITULOS_GRUPO_PRODUCTO[nombre];
        caja.appendChild(titulo);
        var campos = crear("div");
        campos.className = "form-grupo-campos";
        caja.appendChild(campos);
        grupos[nombre] = campos;
      });
    }

    if (esProducto) {
      claves.sort(function (a, b) {
        var pa = (a in ORDEN_PRODUCTO) ? ORDEN_PRODUCTO[a] : 99;
        var pb = (b in ORDEN_PRODUCTO) ? ORDEN_PRODUCTO[b] : 99;
        return pa - pb;
      });
    }
    claves.forEach(function (clave) {
      if (TECNICOS[clave]) { return; }
      /* Campos que ya no se editan (el dato queda guardado). */
      if (OCULTOS[clave]) { return; }
      if (excluidas && excluidas[clave]) { return; }
      /* El rótulo chico de los productos se retiró: si un borrador viejo lo
         trae, se borra en vez de mostrarlo. */
      if (clave === "etiqueta" && ruta[0] === "productos") {
        delete objeto[clave];
        return;
      }
      if (AVANZADOS[clave] && typeof objeto[clave] !== "object") {
        avanzados.push(clave);
        return;
      }
      var valor = objeto[clave];
      var subRuta = ruta.concat([clave]);

      /* El identificador del producto es interno: se muestra, pero no se
         edita (cambiarlo rompería los pedidos ya guardados). Va como una
         línea compacta, sin gastar una tarjeta completa. */
      if (esProducto && clave === "id") {
        contenedor.appendChild(crearIdentificadorProducto(valor));
        return;
      }

      /* A qué grupo pertenece este campo (producto). */
      var destino = contenedor;
      if (esProducto) {
        var grupoCampo = GRUPO_PRODUCTO[clave];
        if (grupoCampo && grupos[grupoCampo]) { destino = grupos[grupoCampo]; }
      }

      /* Los campos de selección múltiple guardan un array de ids, pero no
         son listas: se editan con píldoras, no como bloques de ítems. */
      if (REGLAS[clave] && REGLAS[clave].tipo === "opciones-multiple") {
        var campoOpciones = crearCampo(clave, valor, raiz, subRuta, alCambiar, contexto);
        if (esProducto) { campoOpciones.classList.add("campo-producto-" + clave); }
        destino.appendChild(campoOpciones);
        return;
      }

      if (Array.isArray(valor)) {
        /* La lista de categorías de producto se edita como filas de texto */
        if (clave === "categoriasProducto") {
          construirListaTexto(clave, valor, raiz, subRuta, destino, alCambiar);
          return;
        }
        /* Separador visual antes de listas (el bloque de íconos ya trae su
           propio título, así que ahí no hace falta) */
        if (EDITABLES[clave] && !TIPOS_LISTA[clave] &&
            !(clave === "fotos" && contexto && contexto.fotosCompactas)) {
          var separador = crear("div");
          separador.className = "form-separador";
          var sepLabel = crear("span");
          sepLabel.textContent = DICT_LISTAS[clave] || etiquetaDe(clave);
          separador.appendChild(sepLabel);
          destino.appendChild(separador);
        }
        /* Las fotos del producto se listan compactas, no como tarjetas */
        if (clave === "fotos" && contexto && contexto.fotosCompactas) {
          construirListaFotos(clave, valor, raiz, subRuta, destino, alCambiar, alCambiarImagen, contexto);
          return;
        }
        construirLista(clave, valor, raiz, subRuta, destino, alCambiar, alCambiarImagen, contexto);
        return;
      }
      if (valor && typeof valor === "object") {
        construirGrupo(clave, valor, raiz, subRuta, destino, alCambiar, alCambiarImagen, contexto);
        return;
      }
      if (esCampoImagen(clave)) {
        destino.appendChild(crearCampoImagen(clave, valor, subRuta, alCambiarImagen, contexto));
        return;
      }

      var campo = crearCampo(clave, valor, raiz, subRuta, alCambiar, contexto);
      if (esProducto) { campo.classList.add("campo-producto-" + clave); }
      /* Campos cortos van lado a lado (menos scroll, más densidad).
         Las listas de opciones (píldoras) ocupan la fila entera. */
      if (clave === "precio" || clave === "etiqueta" ||
          clave === "mostrarFiltros" || clave === "buscador" ||
          (esProducto && clave === "presentacion")) {
        campo.classList.add("campo-medio");
      }
      destino.appendChild(campo);
    });

    if (grupos) {
      ordenGrupos.forEach(function (nombre) {
        var campos = grupos[nombre];
        var caja = campos.parentNode;
        /* Solo se dibuja el grupo que tiene algo adentro. */
        if (campos.childNodes.length) { contenedor.appendChild(caja); }
      });
    }

    if (avanzados.length) {
      var cajaAv = crear("details");
      cajaAv.className = "grupo-avanzado";
      var resumen = crear("summary");
      resumen.textContent = "Campos avanzados (" + avanzados.length + ")";
      resumen.title = "Campos técnicos de la imagen: el editor los completa solo al elegir una foto.";
      cajaAv.appendChild(resumen);
      var cuerpoAv = crear("div");
      cuerpoAv.className = "item-lista-cuerpo";
      avanzados.forEach(function (clave) {
        var valor = objeto[clave];
        var subRuta = ruta.concat([clave]);
        cuerpoAv.appendChild(crearCampo(clave, valor, raiz, subRuta, alCambiar, contexto));
      });
      cajaAv.appendChild(cuerpoAv);
      contenedor.appendChild(cajaAv);
    }
  }

  /* ------------------------ Bloque de pedidos ---------------------------- */
  /* El mensaje general de los pedidos por WhatsApp se edita en un solo
     lugar («Datos del local»), con vista previa del pedido final. Se
     guarda en data/sitio.json → "pedidos". El formulario genérico no lo
     muestra: este bloque lo reemplaza para que no quede duplicado. */
  var PEDIDO_INTRO_POR_DEFECTO = "Hola, quiero realizar el siguiente pedido:";
  var PEDIDO_CIERRE_POR_DEFECTO = "¿Me confirmás disponibilidad, precio final y forma de entrega? Gracias.";

  var PEDIDO_EJEMPLO = [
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
  ];

  function pedidoDeEjemplo(intro, cierre) {
    if (window.BQCarrito && window.BQCarrito.construirMensaje) {
      return window.BQCarrito.construirMensaje(PEDIDO_EJEMPLO, {
        mensajeIntro: intro,
        mensajeCierre: cierre
      });
    }
    /* Respaldo si el módulo del carrito no está cargado. */
    var lineas = [intro || PEDIDO_INTRO_POR_DEFECTO, ""];
    lineas.push("1. Camas y descanso");
    lineas.push("   Cantidad: 2");
    lineas.push("   Precio unitario: $20.000");
    lineas.push("   Subtotal: 40.000");
    lineas.push("");
    lineas.push("2. Juguetes para ellos");
    lineas.push("   Cantidad: 1");
    lineas.push("   Precio: a consultar");
    lineas.push("");
    lineas.push("Total estimado: $40.000 (el precio de 1 producto queda pendiente de confirmación)");
    if (cierre) { lineas.push(""); lineas.push(cierre); }
    return lineas.join("\n");
  }

  function construirBloquePedidos(datosSitio, alCambiar) {
    if (!datosSitio.pedidos || typeof datosSitio.pedidos !== "object") {
      datosSitio.pedidos = {};
    }
    if (typeof datosSitio.pedidos.mensajeIntro !== "string") {
      datosSitio.pedidos.mensajeIntro = PEDIDO_INTRO_POR_DEFECTO;
    }
    if (typeof datosSitio.pedidos.mensajeCierre !== "string") {
      datosSitio.pedidos.mensajeCierre = PEDIDO_CIERRE_POR_DEFECTO;
    }

    var caja = crear("section");
    caja.className = "bloque-pedidos";

    var encabezado = crear("header");
    encabezado.className = "bloque-pedidos-cabecera";
    var titulo = crear("h2");
    titulo.className = "bloque-titulo";
    titulo.textContent = "Mensaje general de pedidos por WhatsApp";
    encabezado.appendChild(titulo);
    var intro = crear("p");
    intro.className = "bloque-sub";
    intro.textContent = "Es el texto con el que se abre el pedido del carrito. Lo escribís una sola vez y el sistema agrega solo los productos, las cantidades y los precios que eligió el cliente.";
    encabezado.appendChild(intro);
    caja.appendChild(encabezado);

    var previa = crear("div");
    previa.className = "bloque-pedidos-previa";

    var etiquetaIntro = crear("label");
    etiquetaIntro.className = "campo-etiqueta";
    etiquetaIntro.textContent = "Mensaje inicial";
    caja.appendChild(etiquetaIntro);

    var areaIntro = document.createElement("textarea");
    areaIntro.className = "fila-texto-input bloque-pedidos-area";
    areaIntro.rows = 2;
    areaIntro.value = datosSitio.pedidos.mensajeIntro;
    areaIntro.setAttribute("aria-label", "Mensaje inicial del pedido");
    caja.appendChild(areaIntro);

    var etiquetaCierre = crear("label");
    etiquetaCierre.className = "campo-etiqueta";
    etiquetaCierre.textContent = "Mensaje de cierre (opcional)";
    caja.appendChild(etiquetaCierre);

    var areaCierre = document.createElement("textarea");
    areaCierre.className = "fila-texto-input bloque-pedidos-area";
    areaCierre.rows = 2;
    areaCierre.value = datosSitio.pedidos.mensajeCierre;
    areaCierre.setAttribute("aria-label", "Mensaje de cierre del pedido");
    caja.appendChild(areaCierre);

    var ayuda = crear("p");
    ayuda.className = "campo-pista";
    ayuda.textContent = "Si lo dejás vacío, el pedido se abre solo con el mensaje inicial y el detalle de los productos.";
    caja.appendChild(ayuda);

    var rotuloPrevia = crear("h3");
    rotuloPrevia.className = "bloque-pedidos-previa-titulo";
    rotuloPrevia.textContent = "Vista previa del pedido";
    caja.appendChild(rotuloPrevia);

    var textoPrevia = crear("pre");
    textoPrevia.className = "bloque-pedidos-previa-texto";
    textoPrevia.setAttribute("aria-live", "polite");
    caja.appendChild(textoPrevia);

    var notaPrevia = crear("p");
    notaPrevia.className = "campo-pista";
    notaPrevia.textContent = "Ejemplo con dos productos: uno con precio y otro a consultar.";
    caja.appendChild(notaPrevia);

    var actualizarPrevia = function () {
      textoPrevia.textContent = pedidoDeEjemplo(
        datosSitio.pedidos.mensajeIntro,
        datosSitio.pedidos.mensajeCierre
      );
    };

    areaIntro.addEventListener("input", function () {
      datosSitio.pedidos.mensajeIntro = areaIntro.value;
      actualizarPrevia();
      alCambiar();
    });
    areaCierre.addEventListener("input", function () {
      datosSitio.pedidos.mensajeCierre = areaCierre.value;
      actualizarPrevia();
      alCambiar();
    });

    actualizarPrevia();
    return caja;
  }

  /* ===================== Datos del local: recorrido por tareas ============
     «Datos del local» se armaba con el mismo generador que el resto del
     panel: grupo, campo, grupo, campo. Eso lo volvía un formulario largo
     y repetitivo, con la misma forma para todo. Ahora cada bloque se
     arma a mano y se ordena por lo que el local hace seguido:
     marca → contacto → pedidos → redes → menú → pie.
     No cambia ninguna clave ni ningún valor: sólo la presentación. */

  function cabeceraBloque(titulo, sub) {
    var cabecera = crear("header");
    cabecera.className = "bloque-datos-cabecera";
    cabecera.appendChild(crear("h2", "bloque-titulo", titulo));
    if (sub) { cabecera.appendChild(crear("p", "bloque-sub", sub)); }
    return cabecera;
  }

  /* Bloque plegable: para lo que se toca de vez en cuando (opciones
     avanzadas, pie de página). */
  function bloquePlegable(titulo, sub, contenido) {
    var details = crear("details");
    details.className = "bloque-plegable";
    var resumen = crear("summary");
    resumen.appendChild(crear("span", "bloque-plegable-titulo", titulo));
    if (sub) { resumen.appendChild(crear("span", "bloque-plegable-sub", sub)); }
    details.appendChild(resumen);
    var cuerpo = crear("div");
    cuerpo.className = "bloque-plegable-cuerpo";
    contenido(cuerpo);
    details.appendChild(cuerpo);
    return details;
  }

  /* Bloque de sección: tarjeta con cabecera (título + línea de ayuda) o
     plegable. Lo comparten las secciones de la portada y la de productos:
     una sola forma de presentar cada tarea, sin dos versiones del mismo
     bloque. Devuelve la caja creada (o null si el bloque quedó vacío). */
  function bloqueDeSeccion(contenedor, titulo, sub, plegado, contenido, clavePlegado) {
    var cuerpo = crear("div", "bloque-datos-cuerpo");
    contenido(cuerpo);
    if (!cuerpo.childNodes.length) { return null; }
    if (!plegado) {
      var caja = crear("section", "bloque-datos bloque-seccion");
      caja.appendChild(cabeceraBloque(titulo, sub));
      caja.appendChild(cuerpo);
      contenedor.appendChild(caja);
      return caja;
    }
    var plegable = bloquePlegable(titulo, sub, function (destino) {
      destino.appendChild(cuerpo);
    });
    if (clavePlegado) { recordarPlegadoSeccion(plegable, clavePlegado); }
    contenedor.appendChild(plegable);
    return plegable;
  }

  /* --------------------------- Bloque «Marca» ---------------------------- */
  /* El logo deja de ser una miniatura rectangular: se ve como el círculo
     real del sitio, con una vista previa al tamaño del encabezado y del
     pie. Así se decide el encuadre antes de subirlo, no después. */
  function construirBloqueMarca(datosSitio, alCambiar, alCambiarImagen, contexto) {
    var marca = datosSitio.marca;
    if (!marca || typeof marca !== "object") { marca = datosSitio.marca = {}; }

    var caja = crear("section");
    caja.className = "bloque-datos bloque-marca";
    caja.appendChild(cabeceraBloque("Marca",
      "El logo y el nombre que aparecen en el encabezado y en el pie de la web."));

    var cuerpo = crear("div");
    cuerpo.className = "bloque-datos-cuerpo marca-cuerpo";

    var panel = crear("div");
    panel.className = "marca-logo-panel";

    /* La imagen actual (con la copia recién subida si todavía no está en
       este disco). */
    var fuente = "";
    if (marca.logo) {
      try { fuente = new URL(marca.logo, location.origin).href; } catch (e) { fuente = ""; }
      if (window.BQ_SUBIDAS && window.BQ_SUBIDAS[marca.logo]) {
        fuente = window.BQ_SUBIDAS[marca.logo];
      }
    }

    var circulo = crear("div");
    circulo.className = "marca-logo-circulo";
    var imagen = crear("img");
    imagen.className = "marca-logo-imagen";
    imagen.alt = "";
    if (fuente) { imagen.src = fuente; } else { imagen.hidden = true; }
    imagen.onerror = function () { imagen.hidden = true; };
    circulo.appendChild(imagen);
    panel.appendChild(circulo);

    var datos = crear("div");
    datos.className = "marca-logo-datos";

    var acciones = crear("div");
    acciones.className = "marca-logo-acciones";
    var boton = crear("button", "btn-borde btn-chico", marca.logo ? "Cambiar logo…" : "Elegir logo…");
    boton.type = "button";
    boton.addEventListener("click", function () {
      if (alCambiarImagen) { alCambiarImagen(["marca", "logo"], configImagen("logo", null)); }
    });
    acciones.appendChild(boton);
    acciones.appendChild(crear("span", "marca-logo-archivo", marca.logo || "Sin logo"));
    datos.appendChild(acciones);

    /* Vista previa a los tamaños reales del sitio. */
    var previas = crear("div");
    previas.className = "marca-logo-previas";
    [
      { tam: 46, rot: "Encabezado" },
      { tam: 58, rot: "Pie de página" }
    ].forEach(function (dato) {
      var celda = crear("div");
      celda.className = "marca-logo-previa";
      var mini = crear("div");
      mini.className = "marca-logo-mini";
      mini.style.width = dato.tam + "px";
      mini.style.height = dato.tam + "px";
      var im = crear("img");
      im.className = "marca-logo-imagen";
      im.alt = "";
      if (fuente) { im.src = fuente; } else { im.hidden = true; }
      im.onerror = function () { im.hidden = true; };
      mini.appendChild(im);
      celda.appendChild(mini);
      celda.appendChild(crear("span", "marca-logo-previa-rot", dato.rot));
      previas.appendChild(celda);
    });
    datos.appendChild(previas);
    panel.appendChild(datos);
    cuerpo.appendChild(panel);

    /* Aviso honesto: si la imagen no es cuadrada, se dice. El logo se
       muestra dentro de un círculo, así que lo ideal es 1:1. */
    var nota = crear("p", "campo-pista marca-logo-nota");
    panel.appendChild(nota);
    if (fuente) {
      var medir = new Image();
      medir.onload = function () {
        var w = medir.naturalWidth || 0;
        var h = medir.naturalHeight || 0;
        if (!w || !h) { return; }
        if (w === h) {
          nota.textContent = "La imagen actual es cuadrada (" + w + "×" + h + " px).";
        } else {
          nota.textContent = "La imagen actual mide " + w + "×" + h +
            " px: no es cuadrada. Al elegir un logo nuevo podés guardarlo " +
            "cuadrado (1:1) o entero, sin cortar nada.";
          nota.classList.add("es-aviso");
        }
      };
      medir.onerror = function () { nota.textContent = ""; };
      medir.src = fuente;
    }

    /* Nombres: los dos cortos en una línea, el texto alternativo debajo. */
    var campos = crear("div");
    campos.className = "bloque-datos-campos marca-campos";
    ["nombre", "nombreSecundario"].forEach(function (clave) {
      if (marca[clave] === undefined) { return; }
      var campo = crearCampo(clave, marca[clave], datosSitio, ["marca", clave], alCambiar, contexto);
      campo.classList.add("dato-campo-medio");
      campos.appendChild(campo);
    });
    if (marca.logoAlt !== undefined) {
      var campoAlt = crearCampo("logoAlt", marca.logoAlt, datosSitio,
        ["marca", "logoAlt"], alCambiar, contexto);
      campoAlt.classList.add("dato-campo-ancho");
      campos.appendChild(campoAlt);
    }
    cuerpo.appendChild(campos);

    caja.appendChild(cuerpo);

    /* El nombre técnico del enlace sólo hace falta si cambia la marca. */
    if (marca.ariaLabel !== undefined) {
      var avanzado = bloquePlegable("Nombre técnico del enlace",
        "Lo leen los lectores de pantalla", function (cuerpoAv) {
          var c = crear("div");
          c.className = "bloque-datos-campos";
          c.appendChild(crearCampo("ariaLabel", marca.ariaLabel, datosSitio,
            ["marca", "ariaLabel"], alCambiar, contexto));
          cuerpoAv.appendChild(c);
        });
      caja.appendChild(avanzado);
    }

    return caja;
  }

  /* ---------------------- Bloque «Contacto y ubicación» ------------------- */
  function construirBloqueContacto(datosSitio, alCambiar, contexto) {
    var negocio = datosSitio.negocio;
    if (!negocio || typeof negocio !== "object") { negocio = datosSitio.negocio = {}; }

    var caja = crear("section");
    caja.className = "bloque-datos";
    caja.appendChild(cabeceraBloque("Contacto y ubicación",
      "Cómo te contactan y dónde estás: estos datos salen en la web, en Google y en los pedidos."));

    var campos = crear("div");
    campos.className = "bloque-datos-campos contacto-campos";
    ["whatsapp", "whatsappDisplay", "phone", "email"].forEach(function (clave) {
      if (negocio[clave] === undefined) { return; }
      var campo = crearCampo(clave, negocio[clave], datosSitio, ["negocio", clave], alCambiar, contexto);
      campo.classList.add("dato-campo-medio");
      campos.appendChild(campo);
    });
    ["address", "hours"].forEach(function (clave) {
      if (negocio[clave] === undefined) { return; }
      var campoAncho = crearCampo(clave, negocio[clave], datosSitio,
        ["negocio", clave], alCambiar, contexto);
      campoAncho.classList.add("dato-campo-ancho");
      campos.appendChild(campoAncho);
    });
    caja.appendChild(campos);

    /* Lo que se configura una vez y no se toca todos los días, plegado. */
    var avanzadas = ["mapsQuery", "carouselDelay"].filter(function (clave) {
      return negocio[clave] !== undefined;
    });
    if (avanzadas.length) {
      caja.appendChild(bloquePlegable("Opciones avanzadas",
        "Ubicación en Maps y velocidad del carrusel", function (cuerpo) {
          var c = crear("div");
          c.className = "bloque-datos-campos";
          avanzadas.forEach(function (clave) {
            var campo = crearCampo(clave, negocio[clave], datosSitio,
              ["negocio", clave], alCambiar, contexto);
            campo.classList.add("dato-campo-medio");
            c.appendChild(campo);
          });
          cuerpo.appendChild(c);
        }));
    }
    return caja;
  }

  /* -------------------------- Bloque «Redes» ----------------------------- */
  /* Las mismas filas se usan en «Datos del local» y en la sección
     «Contacto»: una sola implementación, sin dos formularios distintos. */
  function construirFilasRedes(datosSitio, alCambiar) {
    var redes = datosSitio.redes;
    if (!redes || typeof redes !== "object") { redes = datosSitio.redes = {}; }

    var cuerpo = crear("div");
    cuerpo.className = "bloque-datos-cuerpo redes-filas";
    var claves = Object.keys(redes);
    if (!claves.length) {
      cuerpo.appendChild(crear("p", "campo-pista", "Todavía no hay redes cargadas."));
    }
    claves.forEach(function (clave) {
      if (!redes[clave] || typeof redes[clave] !== "object") { return; }
      var fila = crear("div");
      fila.className = "red-fila";
      fila.appendChild(crear("span", "red-nombre", clave.charAt(0).toUpperCase() + clave.slice(1)));
      [["etiqueta", "Nombre que se ve", "text"], ["url", "Dirección (URL)", "url"]].forEach(function (par) {
        var input = crear("input");
        input.type = par[2];
        input.className = "fila-texto-input";
        input.value = redes[clave][par[0]] || "";
        input.placeholder = par[1];
        input.setAttribute("aria-label", par[1] + " de " + clave);
        input.addEventListener("input", function () {
          if (!redes[clave]) { redes[clave] = { url: "", etiqueta: "" }; }
          redes[clave][par[0]] = input.value;
          alCambiar();
        });
        fila.appendChild(input);
      });
      cuerpo.appendChild(fila);
    });
    return cuerpo;
  }

  function construirBloqueRedes(datosSitio, alCambiar) {
    var caja = crear("section");
    caja.className = "bloque-datos";
    caja.appendChild(cabeceraBloque("Redes sociales",
      "Los enlaces que aparecen en el pie y en la sección de contacto."));
    caja.appendChild(construirFilasRedes(datosSitio, alCambiar));
    return caja;
  }

  /* Menú: filas compactas (rótulo + ancla). Antes cada ítem era un bloque
     desplegable con un textarea de tres líneas para un rótulo de dos
     palabras: el menú entero ocupaba una pantalla y media. */
  function construirListaMenu(datosSitio, alCambiar) {
    var nav = Array.isArray(datosSitio.nav) ? datosSitio.nav : [];
    var caja = crear("div");
    caja.className = "menu-filas";
    if (!nav.length) {
      caja.appendChild(crear("p", "campo-pista", "El menú todavía no tiene ítems."));
      return caja;
    }
    nav.forEach(function (item, i) {
      if (!item || typeof item !== "object") { return; }
      var fila = crear("div");
      fila.className = "menu-fila";

      var texto = crear("input");
      texto.type = "text";
      texto.className = "fila-texto-input";
      texto.value = item.texto == null ? "" : String(item.texto);
      texto.placeholder = "Texto del ítem";
      texto.setAttribute("aria-label", "Texto del ítem " + (i + 1));
      texto.addEventListener("input", function () {
        if (!datosSitio.nav || !datosSitio.nav[i]) { return; }
        datosSitio.nav[i].texto = texto.value;
        alCambiar();
      });
      fila.appendChild(texto);

      var ancla = crear("input");
      ancla.type = "text";
      ancla.className = "fila-texto-input";
      ancla.value = item.ancla == null ? "" : String(item.ancla);
      ancla.placeholder = "#ancla";
      ancla.setAttribute("aria-label", "Ancla del ítem " + (i + 1));
      ancla.addEventListener("input", function () {
        if (!datosSitio.nav || !datosSitio.nav[i]) { return; }
        datosSitio.nav[i].ancla = ancla.value;
        alCambiar();
      });
      fila.appendChild(ancla);

      /* Si el JSON trae otros datos en el ítem, no se pierden: quedan
         aparte, sin mezclarse con la fila. */
      var extras = Object.keys(item).filter(function (clave) {
        return clave !== "texto" && clave !== "ancla";
      });
      if (extras.length) {
        var extra = crear("details");
        extra.className = "menu-extra";
        var resumen = crear("summary");
        resumen.textContent = "Más datos del ítem (" + extras.length + ")";
        extra.appendChild(resumen);
        var cuerpoExtra = crear("div");
        cuerpoExtra.className = "menu-extra-cuerpo";
        extras.forEach(function (clave) {
          cuerpoExtra.appendChild(crearCampo(clave, item[clave], datosSitio,
            ["nav", i, clave], alCambiar, { nivel: "raiz" }));
        });
        extra.appendChild(cuerpoExtra);
        fila.appendChild(extra);
      }
      caja.appendChild(fila);
    });
    return caja;
  }

  /* -------------------------- Bloque «Menú» ------------------------------ */
  function construirBloqueMenu(datosSitio, alCambiar, alCambiarImagen, contexto) {
    var caja = crear("section");
    caja.className = "bloque-datos";
    caja.appendChild(cabeceraBloque("Menú de navegación",
      "Las pestañas de arriba de la web y el botón de WhatsApp."));

    var cuerpo = crear("div");
    cuerpo.className = "bloque-datos-cuerpo";
    if (typeof datosSitio.navCtaTexto === "string") {
      var campo = crearCampo("navCtaTexto", datosSitio.navCtaTexto, datosSitio,
        ["navCtaTexto"], alCambiar, contexto);
      campo.classList.add("dato-campo-medio");
      cuerpo.appendChild(campo);
    }
    cuerpo.appendChild(construirListaMenu(datosSitio, alCambiar));
    caja.appendChild(cuerpo);
    return caja;
  }

  /* ----------------------- Resumen visual del catálogo ------------------- */
  /* La sección «Productos» deja de verse como un formulario genérico. Este
     resumen muestra, de un vistazo, el estado real del catálogo: cuántos
     productos tiene, cuáles tienen precio, cuáles se piden a consultar,
     cuántos están destacados y cuáles todavía no tienen foto.
     Es un bloque como los demás: título, línea de ayuda y los datos. */
  function construirPanelProductos(seccion) {
    var panel = crear("section");
    panel.className = "bloque-datos bloque-seccion panel-productos";
    panel.setAttribute("aria-label", "Resumen del catálogo");
    panel.appendChild(cabeceraBloque("Tu catálogo",
      "Qué está listo y qué conviene revisar antes de publicar."));

    var productos = Array.isArray(seccion.productos) ? seccion.productos : [];
    var resumen = resumenCatalogo(productos);

    var cuerpo = crear("div", "bloque-datos-cuerpo");
    var indicadores = crear("div");
    indicadores.className = "productos-indicadores";
    [
      { valor: resumen.total, etiqueta: "productos", clase: "es-total" },
      { valor: resumen.precio, etiqueta: "con precio", clase: "es-precio" },
      { valor: resumen.consultar, etiqueta: "a consultar", clase: "es-consultar" },
      { valor: resumen.destacado, etiqueta: "destacados", clase: "es-destacado" },
      { valor: resumen.foto, etiqueta: "sin foto", clase: "es-foto" }
    ].forEach(function (dato) {
      var tarjeta = crear("div", "producto-indicador " + dato.clase);
      /* Con aria-label el lector de pantalla dice «6 productos con precio»
         en lugar de encadenar «6» y «con precio» por separado. */
      tarjeta.setAttribute("aria-label", dato.valor + " " + dato.etiqueta);
      tarjeta.appendChild(crear("strong", "", String(dato.valor)));
      tarjeta.appendChild(crear("span", "", dato.etiqueta));
      indicadores.appendChild(tarjeta);
    });
    cuerpo.appendChild(indicadores);
    panel.appendChild(cuerpo);
    return panel;
  }

  /* --------------------- Sección de productos completa ------------------- */
  /* La sección «Productos» recorre el catálogo por tareas, con el mismo
     criterio que las secciones de la portada: primero el estado (qué hay y
     qué conviene revisar), después los textos de la web, las herramientas
     que ve la persona, las etiquetas y, al final, las fichas.
     No cambia ninguna clave, ningún valor ni ninguna ruta de guardado. */
  function construirSeccionProductos(seccion, contenedor, alCambiar, alCambiarImagen) {
    contenedor.innerHTML = "";
    var contexto = { esHero: false, nivel: "raiz" };
    var usadas = { tipo: 1, id: 1, productos: 1, categoriasProducto: 1 };

    var encabezado = crear("header", "form-encabezado");
    encabezado.appendChild(crear("h2", "", "Editar productos"));
    encabezado.appendChild(crear("p", "form-sub", seccion.id ? "Ancla: #" + seccion.id : "Sección sin ancla"));
    contenedor.appendChild(encabezado);

    /* 1 · Estado del catálogo: el parte de salud, siempre a la vista. */
    contenedor.appendChild(construirPanelProductos(seccion));

    /* 2 · Los textos que se leen en la web, arriba del catálogo. */
    bloqueDeSeccion(contenedor, "Textos de la sección",
      "Lo que la persona lee antes de ver la lista de productos.", false, function (cuerpo) {
        var campos = crear("div", "bloque-datos-campos");
        ["eyebrow", "titulo", "texto", "intro"].forEach(function (clave) {
          if (seccion[clave] === undefined || typeof seccion[clave] !== "string") { return; }
          var campo = crearCampo(clave, seccion[clave], seccion, [clave], alCambiar, contexto);
          if (clave !== "eyebrow") { campo.classList.add("dato-campo-ancho"); }
          campos.appendChild(campo);
          usadas[clave] = 1;
        });
        cuerpo.appendChild(campos);
      });

    /* 3 · Qué herramientas ve la persona: buscador, filtros y el botón. */
    bloqueDeSeccion(contenedor, "Filtros y búsqueda",
      "Elegí qué herramientas ve la persona en el catálogo. El buscador y los filtros se activan por separado.", false, function (cuerpo) {
        var ajustesCampos = crear("div", "catalogo-ajustes-campos");
        ["mostrarFiltros", "buscador"].forEach(function (clave) {
          if (seccion[clave] === undefined) { return; }
          var campo = crearCampo(clave, seccion[clave], seccion, [clave], alCambiar, contexto);
          campo.classList.add("catalogo-toggle");
          ajustesCampos.appendChild(campo);
          usadas[clave] = 1;
        });
        if (seccion.ctaTexto !== undefined) {
          var campoCta = crearCampo("ctaTexto", seccion.ctaTexto, seccion, ["ctaTexto"], alCambiar, contexto);
          campoCta.classList.add("catalogo-cta");
          ajustesCampos.appendChild(campoCta);
          usadas.ctaTexto = 1;
        }
        cuerpo.appendChild(ajustesCampos);
      });

    /* 4 · Las etiquetas administrables: ordenan y filtran el catálogo. */
    if (Array.isArray(seccion.categoriasProducto)) {
      bloqueDeSeccion(contenedor, "Etiquetas del catálogo",
        "Son los filtros del catálogo. Tocá una etiqueta para renombrarla: los productos que la usan siguen vinculados.", false, function (cuerpo) {
          construirListaTexto("categoriasProducto", seccion.categoriasProducto, seccion,
            ["categoriasProducto"], cuerpo, alCambiar);
        });
    }

    /* 5 · Las fichas: el trabajo de verdad. */
    if (Array.isArray(seccion.productos)) {
      bloqueDeSeccion(contenedor, "Tus productos",
        "Tocá una ficha para editarla. El precio, las fotos y las etiquetas se ven sin abrir el formulario.", false, function (cuerpo) {
          construirListaCompacta("productos", seccion.productos, seccion, ["productos"],
            cuerpo, alCambiar, alCambiarImagen, contexto);
        });
    }

    /* Si el JSON trae algún campo nuevo, queda disponible al final, plegado,
       sin perderlo ni convertirlo en un bloque protagonista. */
    var extras = crear("div");
    extras.className = "form-cuerpo form-cuerpo-extra";
    construirObjeto(seccion, seccion, [], extras, alCambiar, alCambiarImagen, contexto, usadas);
    if (extras.childNodes.length) {
      bloqueDeSeccion(contenedor, "Otros ajustes",
        "Campos que todavía no tienen un bloque propio.", true, function (cuerpo) {
          cuerpo.appendChild(extras);
        }, "productos::Otros ajustes");
    }
  }

  /* ================= Secciones de la portada: recorrido por tareas ========
     El mismo criterio de «Datos del local»: lo cotidiano primero, bloques
     cortos abiertos y lo largo o técnico plegado. Sólo cambia la
     presentación; los campos escriben en las mismas rutas del JSON. */
  var PLEGADOS_SECCION = {};
  var NOMBRES_SECCION = {
    hero: "Portada",
    categorias: "Categorías: perros y gatos",
    clientes: "Nuestros clientes",
    imagenTexto: "Imagen y texto",
    contacto: "Contacto"
  };

  function recordarPlegadoSeccion(details, clave) {
    details.setAttribute("data-bloque-seccion", clave);
    if (Object.prototype.hasOwnProperty.call(PLEGADOS_SECCION, clave)) {
      details.open = PLEGADOS_SECCION[clave];
    }
    details.addEventListener("toggle", function () {
      PLEGADOS_SECCION[clave] = details.open;
    });
  }

  function construirSeccionModerna(seccion, contenedor, alCambiar, alCambiarImagen, alCambiarSitio, alAbrirClientes) {
    var contexto = { esHero: seccion.tipo === "hero", nivel: "raiz" };
    var usadas = { tipo: 1 };

    function tomar(claves) {
      claves.forEach(function (clave) { usadas[clave] = 1; });
    }

    function campos(claves, anchas, objeto, ruta) {
      var origen = objeto || seccion;
      var base = ruta || [];
      if (origen === seccion && !base.length) { tomar(claves); }
      var caja = crear("div", "bloque-datos-campos");
      claves.forEach(function (clave) {
        if (origen[clave] === undefined) { return; }
        var campo = crearCampo(clave, origen[clave], seccion, base.concat([clave]), alCambiar, contexto);
        if (anchas && anchas[clave]) { campo.classList.add("dato-campo-ancho"); }
        caja.appendChild(campo);
      });
      return caja;
    }

    function bloque(titulo, sub, plegado, contenido) {
      return bloqueDeSeccion(contenedor, titulo, sub, plegado, contenido,
        (seccion.id || seccion.tipo) + "::" + titulo);
    }

    function subgrupo(titulo, claveObjeto, claves) {
      var objeto = seccion[claveObjeto];
      if (!objeto || typeof objeto !== "object") { return null; }
      usadas[claveObjeto] = 1;
      var caja = crear("div", "seccion-subgrupo");
      caja.appendChild(crear("h3", "seccion-subgrupo-titulo", titulo));
      var rejilla = campos(claves, { mensaje: 1, enlace: 1 }, objeto, [claveObjeto]);
      rejilla.classList.add("seccion-subgrupo-campos");
      caja.appendChild(rejilla);
      return caja;
    }

    function subgrupoSimple(titulo, claves) {
      var caja = crear("div", "seccion-subgrupo");
      caja.appendChild(crear("h3", "seccion-subgrupo-titulo", titulo));
      var rejilla = campos(claves, null);
      rejilla.classList.add("seccion-subgrupo-campos");
      caja.appendChild(rejilla);
      return caja;
    }

    function listaEn(cuerpo, clave) {
      if (!Array.isArray(seccion[clave])) { return; }
      usadas[clave] = 1;
      construirListaCompacta(clave, seccion[clave], seccion, [clave],
        cuerpo, alCambiar, alCambiarImagen, contexto);
    }

    var encabezado = crear("header", "form-encabezado");
    encabezado.appendChild(crear("h2", "", "Editar " + (NOMBRES_SECCION[seccion.tipo] || "la sección")));
    encabezado.appendChild(crear("p", "form-sub",
      seccion.id ? "Ancla: #" + seccion.id : "Sección sin ancla"));
    contenedor.appendChild(encabezado);

    if (seccion.tipo === "hero") {
      bloque("Texto de bienvenida", "Lo primero que se lee al entrar a la web.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["eyebrow", "titulo", "texto"],
          { titulo: 1, texto: 1 }));
      });
      bloque("Botones de la portada", "La consulta por WhatsApp y el acceso al catálogo.", false, function (cuerpo) {
        var columnas = crear("div", "seccion-dos-columnas");
        var principal = subgrupo("Botón principal · WhatsApp", "botonPrincipal", ["texto", "mensaje"]);
        var secundario = subgrupo("Botón secundario", "botonSecundario", ["texto", "enlace"]);
        if (principal) { columnas.appendChild(principal); }
        if (secundario) { columnas.appendChild(secundario); }
        cuerpo.appendChild(columnas);
      });
      bloque("Fotos del carrusel", "Tocá una foto para cambiarla, encuadrarla o editar su texto alternativo.", true, function (cuerpo) {
        listaEn(cuerpo, "slides");
      });
    } else if (seccion.tipo === "categorias") {
      bloque("Texto de la sección", "La pregunta que guía a la persona hacia perros o gatos.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["eyebrow", "titulo", "intro", "ctaTexto"],
          { titulo: 1, intro: 1 }));
      });
      bloque("Perros y gatos", "Tocá una tarjeta para editar su foto, texto y enlace.", false, function (cuerpo) {
        listaEn(cuerpo, "tarjetas");
      });
    } else if (seccion.tipo === "clientes") {
      bloque("Texto de la franja", "El resumen de historias que aparece en la portada.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["eyebrow", "titulo", "intro", "ctaTexto", "mostrar"],
          { titulo: 1, intro: 1, mostrar: 1 }));
      });
      bloque("Historias, fotos y consentimiento", "Se administran por separado para no mezclarlas con el texto de la portada.", false, function (cuerpo) {
        var nota = crear("div", "seccion-nota");
        nota.appendChild(crear("p", "seccion-nota-texto",
          "Las fotos, los testimonios, los productos relacionados y el consentimiento se editan en la pestaña «Clientes». Si no hay ninguna historia aprobada, esta franja no se muestra."));
        if (alAbrirClientes) {
          var ir = crear("button", "btn-borde btn-chico", "Abrir historias de clientes");
          ir.type = "button";
          ir.addEventListener("click", alAbrirClientes);
          nota.appendChild(ir);
        }
        cuerpo.appendChild(nota);
      });
    } else if (seccion.tipo === "imagenTexto") {
      bloque("Texto de la sección", "La presentación del local y de la atención que ofrecen.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["eyebrow", "titulo", "texto"],
          { titulo: 1, texto: 1 }));
      });
      bloque("Foto del local", "La imagen que acompaña al texto.", false, function (cuerpo) {
        if (seccion.imagen !== undefined) {
          usadas.imagen = 1;
          cuerpo.appendChild(crearCampoImagen("imagen", seccion.imagen, ["imagen"], alCambiarImagen, contexto));
        }
        cuerpo.appendChild(campos(["imagenAlt"], { imagenAlt: 1 }));
      });
      bloque("Puntos destacados", "Una línea por cada beneficio o razón para elegir el local.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["vinetas"], { vinetas: 1 }));
      });
      bloque("Botón de consulta", "El texto del botón y el mensaje que abre WhatsApp.", false, function (cuerpo) {
        var boton = subgrupo("Consulta por WhatsApp", "boton", ["texto", "mensaje"]);
        if (boton) { cuerpo.appendChild(boton); }
      });
    } else if (seccion.tipo === "contacto") {
      bloque("Texto de contacto", "La invitación a escribir o visitar el local.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["eyebrow", "titulo", "intro"],
          { titulo: 1, intro: 1 }));
      });
      bloque("Botones de contacto", "WhatsApp y cómo llegar al local.", false, function (cuerpo) {
        var columnas = crear("div", "seccion-dos-columnas");
        var whatsapp = subgrupo("WhatsApp", "botonWhatsapp", ["texto", "mensaje"]);
        var maps = subgrupoSimple("Google Maps", ["botonMapsTexto"]);
        if (whatsapp) { columnas.appendChild(whatsapp); }
        if (maps) { columnas.appendChild(maps); }
        cuerpo.appendChild(columnas);
      });
      tomar(["ordenSocial"]);
      if (SITIO && SITIO.redes && alCambiarSitio) {
        bloque("Redes sociales", "Los enlaces y el orden en que aparecen en esta sección.", true, function (cuerpo) {
          cuerpo.appendChild(construirFilasRedes(SITIO, alCambiarSitio));
          cuerpo.appendChild(campos(["ordenSocial"], { ordenSocial: 1 }));
        });
      }
    } else {
      /* Respaldo para una sección nueva: conserva el generador completo. */
      bloque("Título y descripción", "El texto principal de esta sección.", false, function (cuerpo) {
        cuerpo.appendChild(campos(["eyebrow", "titulo", "texto", "intro"],
          { titulo: 1, texto: 1, intro: 1 }));
      });
      var resto = crear("div", "form-cuerpo");
      construirObjeto(seccion, seccion, [], resto, alCambiar, alCambiarImagen, contexto, usadas);
      if (resto.childNodes.length) {
        bloque("Contenido de la sección", "Campos y listas de esta sección.", false, function (cuerpo) {
          cuerpo.appendChild(resto);
        });
      }
    }

    /* Lo técnico queda disponible, pero no compite con el contenido. */
    var tecnicas = {
      hero: ["id", "aria", "carruselAria"],
      categorias: ["id"],
      clientes: ["id"],
      imagenTexto: ["id", "imagenAncho", "imagenAlto"],
      contacto: ["id"]
    }[seccion.tipo] || ["id"];
    tomar(tecnicas);
    bloque("Detalles técnicos", "Ancla, accesibilidad y medidas que el editor completa solo.", true, function (cuerpo) {
      cuerpo.appendChild(campos(tecnicas, {
        id: 1, aria: 1, carruselAria: 1
      }));
    });

    /* Nada se pierde si el JSON incorpora una clave nueva. */
    var extras = crear("div", "form-cuerpo form-cuerpo-extra");
    construirObjeto(seccion, seccion, [], extras, alCambiar, alCambiarImagen, contexto, usadas);
    if (extras.childNodes.length) {
      bloque("Otros ajustes", "Campos que todavía no tienen un bloque propio.", true, function (cuerpo) {
        cuerpo.appendChild(extras);
      });
    }
  }

  /* --------------------------- API pública -------------------------------- */
  /* La ventana de edición se cierra desde el botón «Listo» y desde los
     atajos globales del panel (X, clic afuera, Escape). El editor avisa
     cuando la cierra para soltar el estado. */
  window.BQItemCerrar = function () { MODAL_ITEM = null; };

  function conectarModalItem() {
    var listo = document.getElementById("modal-item-listo");
    if (listo && !listo.getAttribute("data-conectado")) {
      listo.setAttribute("data-conectado", "1");
      listo.addEventListener("click", function () { cerrarModalItem(); });
    }
    /* Un solo listener por tipo en el contenedor (antes se sumaba uno
       nuevo en cada repintado: 2, 4, 6… y el panel se ponía lento). */
    var cuerpo = document.getElementById("modal-item-cuerpo");
    if (cuerpo && !cuerpo.getAttribute("data-conectado")) {
      cuerpo.setAttribute("data-conectado", "1");
      var sincronizar = function () {
        if (MODAL_ITEM) { sincronizarItem(MODAL_ITEM.indice); }
      };
      cuerpo.addEventListener("input", sincronizar);
      cuerpo.addEventListener("change", sincronizar);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectarModalItem);
  } else {
    conectarModalItem();
  }

  window.BQForm = {
    /* El panel pasa el modelo completo: lo usan las opciones que salen de
       otras secciones (las tarjetas de «Categorías», la lista de
       «Categorías de producto»). */
    setDatos: function (datos) { DATOS = datos || null; },
    setSitio: function (sitio) { SITIO = sitio || null; },

    /* Formulario de una sección de la portada (data/pagina.json)
       alCambiar(esEstructural) · alCambiarImagen(ruta, config) ·
       alCambiarSitio() (para los campos que viven en datos del local) */
    construirSeccion: function (seccion, contenedor, alCambiar, alCambiarImagen, alCambiarSitio, alAbrirClientes) {
      contenedor.innerHTML = "";
      /* Los estilos nuevos quedan acotados a cada tipo de sección. */
      contenedor.classList.toggle("es-seccion-moderna", !!NOMBRES_SECCION[seccion.tipo]);
      contenedor.classList.toggle("es-seccion-productos", seccion.tipo === "productos");

      /* El catálogo tiene su propio recorrido por tareas. */
      if (seccion.tipo === "productos") {
        construirSeccionProductos(seccion, contenedor, alCambiar, alCambiarImagen);
        return;
      }

      /* Portada, categorías, clientes, imagen+texto y contacto usan bloques
         por tarea. Un tipo desconocido conserva el generador anterior. */
      if (NOMBRES_SECCION[seccion.tipo]) {
        construirSeccionModerna(seccion, contenedor, alCambiar, alCambiarImagen,
          alCambiarSitio, alAbrirClientes);
        if (MODAL_ITEM) { pintarModalItem(); }
        return;
      }

      var contexto = { esHero: seccion.tipo === "hero", nivel: "raiz" };

      /* Header pegajoso con el nombre de la sección */
      var encabezado = crear("header");
      encabezado.className = "form-encabezado";
      var h2 = crear("h2");
      h2.textContent = "Editar la sección";
      encabezado.appendChild(h2);
      var sub = crear("p");
      sub.className = "form-sub";
      sub.textContent = seccion.id
        ? "Ancla: #" + seccion.id
        : "Sección sin ancla";
      encabezado.appendChild(sub);
      contenedor.appendChild(encabezado);

      /* La franja de clientes se apoya en data/clientes.json: las historias
         (fotos, testimonios y consentimiento) se administran en la
         pestaña «Clientes»; acá solo se edita el texto del bloque. */
      if (seccion.tipo === "clientes") {
        var avisoClientes = crear("p", "campo-pista aviso-campo");
        avisoClientes.textContent =
          "Las historias se administran en la pestaña «Clientes» (foto, mascota, productos y consentimiento). " +
          "Acá se edita solo el texto de la franja de la portada. Si no hay ninguna historia aprobada, la franja no se dibuja.";
        contenedor.appendChild(avisoClientes);
      }

      /* --- Zona 1: Identidad (título, antetítulo, descripción) --- */
      var identidadKeys = { eyebrow: 1, titulo: 1, texto: 1, intro: 1 };
      var tieneIdentidad = Object.keys(seccion).some(function (k) {
        return identidadKeys[k] && typeof seccion[k] === "string";
      });

      if (tieneIdentidad) {
        var identidad = crear("div");
        identidad.className = "form-identidad";
        var identLabel = crear("h3");
        identLabel.textContent = "Título y descripción";
        identidad.appendChild(identLabel);

        ["eyebrow", "titulo", "texto", "intro"].forEach(function (clave) {
          if (seccion[clave] === undefined || typeof seccion[clave] !== "string") return;
          identidad.appendChild(crearCampo(clave, seccion[clave], seccion, [clave], alCambiar, contexto));
        });

        contenedor.appendChild(identidad);
      }

      /* --- Zona 2: Resto del contenido (botones, listas, ajustes) --- */
      var cuerpo = crear("div");
      cuerpo.className = "form-cuerpo";
      construirObjeto(seccion, seccion, [], cuerpo, alCambiar, alCambiarImagen, contexto, identidadKeys);
      contenedor.appendChild(cuerpo);

      /* La sección «contacto» también edita las redes sociales, que
         viven en los datos del local (data/sitio.json): así el cliente
         no tiene que cambiar de pestaña para eso. */
      if (seccion.tipo === "contacto" && SITIO && SITIO.redes && alCambiarSitio) {
        var grupoRedes = crear("div");
        grupoRedes.className = "form-separador";
        var labelRedes = crear("span");
        labelRedes.textContent = "Redes sociales (Datos del local)";
        grupoRedes.appendChild(labelRedes);
        contenedor.appendChild(grupoRedes);

        var cajaRedes = crear("div");
        cajaRedes.className = "form-cuerpo";
        ["instagram", "tiktok", "facebook"].forEach(function (clave) {
          var red = SITIO.redes[clave] || { url: "", etiqueta: "" };
          var rot = crear("span");
          rot.className = "campo-etiqueta";
          rot.textContent = clave.charAt(0).toUpperCase() + clave.slice(1);
          cajaRedes.appendChild(rot);
          [["etiqueta", "Etiqueta"], ["url", "Dirección (URL)"]].forEach(function (par) {
            var campo = crear("input");
            campo.type = par[0] === "url" ? "url" : "text";
            campo.className = "fila-texto-input";
            campo.style.width = "100%";
            campo.style.boxSizing = "border-box";
            campo.value = red[par[0]] || "";
            campo.setAttribute("aria-label", par[1] + " de " + clave);
            campo.placeholder = par[1];
            campo.addEventListener("input", function () {
              if (!SITIO.redes[clave]) { SITIO.redes[clave] = { url: "", etiqueta: "" }; }
              SITIO.redes[clave][par[0]] = campo.value;
              alCambiarSitio();
            });
            cajaRedes.appendChild(campo);
          });
        });
        contenedor.appendChild(cajaRedes);
      }

      /* Si el formulario se reconstruye con la ventana de producto abierta,
         su contenido se repinta para que no quede desactualizado. */
      if (MODAL_ITEM) { pintarModalItem(); }
    },

    /* Formulario de datos del local (data/sitio.json) */
    construirSitio: function (datosSitio, contenedor, alCambiar, alCambiarImagen) {
      contenedor.innerHTML = "";
      var contexto = { nivel: "raiz" };
      /* Las claves que tienen bloque propio: se arman a mano. «seo» queda
         acá aunque no tenga bloque: así sus datos no se pierden y no
         reaparecen en «Otros ajustes». */
      var propias = {
        marca: 1, negocio: 1, redes: 1, nav: 1, navCtaTexto: 1,
        footer: 1, seo: 1, pedidos: 1
      };

      /* 1. Marca: logo y nombre. */
      contenedor.appendChild(construirBloqueMarca(datosSitio, alCambiar, alCambiarImagen, contexto));
      /* 2. Contacto y ubicación. */
      contenedor.appendChild(construirBloqueContacto(datosSitio, alCambiar, contexto));
      /* 3. El mensaje general de pedidos (con vista previa). */
      contenedor.appendChild(construirBloquePedidos(datosSitio, alCambiar));
      /* 4. Redes sociales. */
      contenedor.appendChild(construirBloqueRedes(datosSitio, alCambiar));
      /* 5. Menú de navegación. */
      contenedor.appendChild(construirBloqueMenu(datosSitio, alCambiar, alCambiarImagen, contexto));

      /* 6. Pie de página: se toca de vez en cuando, va plegado. El bloque
         de SEO se sacó: el cliente no necesita editar el título y la
         descripción que muestra Google (los datos siguen guardados en
         data/sitio.json, sólo dejan de editarse desde el panel). */
      if (datosSitio.footer && typeof datosSitio.footer === "object") {
        contenedor.appendChild(bloquePlegable("Pie de página",
          "Textos del pie, columnas y copyright", function (cuerpo) {
            construirGrupo("footer", datosSitio.footer, datosSitio, ["footer"], cuerpo,
              alCambiar, alCambiarImagen, contexto);
          }));
      }

      /* 7. Si el JSON trae claves nuevas, quedan disponibles (no se
         pierden y no se mezclan con los bloques de arriba). */
      var extras = Object.keys(datosSitio).filter(function (clave) { return !propias[clave]; });
      if (extras.length) {
        contenedor.appendChild(bloquePlegable("Otros ajustes",
          "Datos que todavía no tienen un bloque propio", function (cuerpo) {
            var c = crear("div");
            cuerpo.appendChild(c);
            construirObjeto(datosSitio, datosSitio, [], c, alCambiar, alCambiarImagen,
              contexto, propias);
          }));
      }
    }
  };
})();
