/* ==========================================================================
   La Boutique Cat & Dog — Página de “Nuestros clientes”
   --------------------------------------------------------------------------
   Subpágina independiente (clientes/index.html) que muestra las historias
   publicadas como un RECORRIDO VERTICAL: una línea continua que conecta las
   tarjetas, alternadas a izquierda y derecha, y se dibuja al hacer scroll.

   Piezas:
     · js/cliente-tarjeta.js → la tarjeta (render compartido con el panel y la
       portada).
     · js/cliente-senda.js   → el camino: medición de las tarjetas, curva,
       dibujo progresivo y recálculo con dimensiones/imágenes/fuentes.
     · js/clientes.js        → datos, reglas de publicación, visor y la API
       que usa el panel para la vista previa.

   Reglas de publicación (defensivas, en el código y no solo en el panel):
   una historia SOLO se publica si cumple:
     1) estado === "aprobada"
     2) visible === true
     3) consentimiento === true
     4) foto y texto alternativo presentes
   Si falta alguna, la historia no aparece en la web (queda solo en el panel).

   Sin dependencias, sin build: los datos salen de data/clientes.json.
   ========================================================================== */
(function () {
  "use strict";

  var POR_PAGINA = 12;

  var datos = null;        // data/clientes.json
  var sitio = null;        // data/sitio.json (para WhatsApp, marca y pie)
  var cantidadMostrada = POR_PAGINA;
  var historias = [];      // historias publicables, en orden de trayectoria
  var indiceVisor = -1;    // historia abierta en el visor (-1 = cerrado)
  var focoAntesVisor = null; // elemento que tenía el foco al abrir el visor
  var senda = null;        // el camino (js/cliente-senda.js)

  /* ------------------------------ Utilidades ----------------------------- */
  function $(sel) { return document.querySelector(sel); }
  function crear(tag, clase, texto) {
    var el = document.createElement(tag);
    if (clase) { el.className = clase; }
    if (texto != null) { el.textContent = texto; }
    return el;
  }
  function texto(v) { return String(v == null ? "" : v); }
  function limpiar(v) { return texto(v).trim(); }

  function tarjeta() { return window.BQTarjetaCliente; }
  function urlFoto(v) {
    return tarjeta() ? tarjeta().urlFoto(v, "../") : "";
  }
  function idHistoria(h) { return limpiar(h && h.id) || "historia"; }
  function partesFecha(v) {
    return tarjeta() ? tarjeta().partesFecha(v) : null;
  }
  function fechaCorta(h) {
    return tarjeta() ? tarjeta().fechaCorta(h) : "";
  }
  function nombreTipo(h) {
    return tarjeta() ? tarjeta().nombreTipo(tarjeta().tipoMascota(h)) : "Mascota";
  }

  /* --------------------- Reglas de publicación -------------------------- */
  function esPublicable(h) {
    if (!h || typeof h !== "object") { return false; }
    if (h.consentimiento !== true) { return false; }
    if (h.visible !== true) { return false; }
    if (limpiar(h.estado).toLowerCase() !== "aprobada") { return false; }
    /* Sin foto o sin texto alternativo no se publica: el texto alternativo
       es la accesibilidad de la imagen, no un detalle opcional. */
    if (!limpiar(h.foto)) { return false; }
    if (!limpiar(h.alt)) { return false; }
    return true;
  }

  function publicables() {
    var lista = (datos && Array.isArray(datos.historias)) ? datos.historias : [];
    return lista.filter(esPublicable).map(function (h) { return h; });
  }

  /* Orden del recorrido: de la historia más antigua a la más reciente.
     Las historias sin fecha quedan al final (son las más nuevas). */
  function ordenar(lista) {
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

  /* ------------------------------ Render --------------------------------- */
  function montarSenda() {
    var contenedor = $("#clientes-recorrido");
    if (!contenedor || !window.BQSendaCliente) { return; }
    if (senda) { senda.destruir(); senda = null; }
    senda = window.BQSendaCliente.montar(contenedor, {
      lista: $("#clientes-trayectoria"),
      lineaLectura: 0.62
    });
  }

  function pintarTrayectoria() {
    var lista = $("#clientes-trayectoria");
    if (!lista) { return; }
    lista.innerHTML = "";

    var visibles = historias.slice(0, cantidadMostrada);

    if (!historias.length) {
      lista.hidden = true;
      var vacio = $("#clientes-vacio");
      if (vacio) {
        vacio.hidden = false;
        var textoVacio = $("#clientes-vacio-texto");
        if (textoVacio) {
          textoVacio.textContent = "Todavía no hay historias publicadas. Volvé pronto.";
        }
      }
      var cont0 = $("#clientes-contador");
      if (cont0) { cont0.textContent = "0 historias"; }
      var mas0 = $("#clientes-mas");
      if (mas0) { mas0.hidden = true; }
      montarSenda();
      return;
    }

    lista.hidden = false;
    var vacio2 = $("#clientes-vacio");
    if (vacio2) { vacio2.hidden = true; }

    visibles.forEach(function (h, i) {
      lista.appendChild(tarjeta().render(h, i, { prefijoFoto: "../" }));
    });

    var cont = $("#clientes-contador");
    if (cont) {
      cont.textContent = historias.length === 1
        ? "1 historia"
        : historias.length + " historias";
    }

    var mas = $("#clientes-mas");
    if (mas) {
      var quedan = historias.length - visibles.length;
      mas.hidden = quedan <= 0;
      if (quedan > 0) {
        var textoMas = $("#clientes-mas-texto");
        if (textoMas) {
          textoMas.textContent = quedan === 1
            ? "Ver 1 historia más"
            : "Ver " + quedan + " historias más";
        }
      }
    }

    montarSenda();
  }

  function pintarCabecera() {
    var pag = (datos && datos.pagina) || {};
    var eyebrow = $("#clientes-eyebrow");
    if (eyebrow) { eyebrow.textContent = limpiar(pag.eyebrow); eyebrow.hidden = !limpiar(pag.eyebrow); }
    var titulo = $("#clientes-titulo");
    if (titulo) { titulo.textContent = limpiar(pag.titulo) || "Nuestros clientes"; }
    var intro = $("#clientes-intro");
    if (intro) { intro.textContent = limpiar(pag.intro); intro.hidden = !limpiar(pag.intro); }

    /* El sello es el año de la historia más antigua: sale de los datos, no
       es un número inventado, y no repite el contador de la sección. */
    var sello = $("#clientes-sello");
    if (sello) {
      var anios = historias.map(function (h) {
        var p = partesFecha(h && h.fecha);
        return p ? parseInt(p.anio, 10) : null;
      }).filter(function (a) { return a && a > 1900; });
      if (anios.length) {
        sello.textContent = "Desde " + Math.min.apply(null, anios);
        sello.hidden = false;
      } else {
        sello.hidden = true;
      }
    }
  }

  /* El logo viene de data/sitio.json (Datos del local → Marca): si se
     cambia en el panel, esta página lo muestra sin tocar el código. Si
     no está disponible, queda el logo del archivo. */
  function pintarMarca() {
    var imagen = $("#clientes-logo");
    if (!imagen) { return; }
    var marca = (sitio && sitio.marca) || null;
    var ruta = urlFoto(marca && marca.logo);
    if (!ruta) { return; }
    imagen.src = ruta;
  }

  function pintarWhatsapp() {
    var neg = (sitio && sitio.negocio) || {};
    var numero = limpiar(neg.whatsapp);
    var zona = $("#clientes-wa");
    if (!zona) { return; }
    if (!numero) { zona.hidden = true; return; }
    zona.hidden = false;
    zona.href = "https://wa.me/" + numero +
      "?text=" + encodeURIComponent(limpiar(neg.whatsappMensaje) || "Hola, quisiera consultar por sus productos para mascotas");
    var textoWa = $("#clientes-wa-texto");
    if (textoWa) { textoWa.textContent = "WhatsApp"; }
    var mostrado = limpiar(neg.whatsappDisplay);
    zona.setAttribute("aria-label", mostrado
      ? "Escribir por WhatsApp al " + mostrado
      : "Escribir por WhatsApp");
  }

  /* ------------------------------ Visor ---------------------------------- */
  function abrirVisor(indice) {
    var modal = $("#visor-clientes");
    if (!modal) { return; }
    var lista = historias;
    if (indice < 0 || indice >= lista.length) { return; }
    var h = lista[indice];
    indiceVisor = indice;

    var img = $("#visor-imagen");
    if (img) {
      img.src = urlFoto(h.foto);
      img.alt = limpiar(h.alt);
    }
    var tipo = $("#visor-tipo");
    if (tipo) { tipo.textContent = nombreTipo(h); }
    var nombre = $("#visor-nombre");
    if (nombre) { nombre.textContent = limpiar(h.nombre) || "Cliente"; }
    var mascota = $("#visor-mascota");
    if (mascota) {
      var m = limpiar(h.mascota);
      mascota.textContent = m ? "con " + m : "";
      mascota.hidden = !m;
    }
    var cita = $("#visor-testimonio");
    if (cita) {
      var t = limpiar(h.testimonio);
      cita.textContent = t ? "“" + t + "”" : "";
      cita.hidden = !t;
    }
    var productos = $("#visor-productos");
    if (productos) {
      productos.innerHTML = "";
      var listaProductos = Array.isArray(h.productos) ? h.productos : [];
      if (listaProductos.length) {
        productos.hidden = false;
        var rotulo = crear("span", "cl-visor-productos-rotulo", "Productos que eligieron");
        productos.appendChild(rotulo);
        var chips = crear("span", "cl-visor-productos-chips");
        listaProductos.forEach(function (p) {
          chips.appendChild(crear("span", "cliente-chip", limpiar(p && p.titulo) || "Producto"));
        });
        productos.appendChild(chips);
        var link = crear("a", "cl-visor-productos-link", "Ver productos en la tienda");
        link.href = "../#productos";
        productos.appendChild(link);
      } else {
        productos.hidden = true;
      }
    }
    var pos = $("#visor-posicion");
    if (pos) { pos.textContent = (indice + 1) + " / " + lista.length; }

    modal.hidden = false;
    document.body.classList.add("modal-abierto");
    /* El foco entra al visor (al botón de cerrar) y vuelve a la tarjeta
       cuando se cierra: así el teclado nunca se pierde. */
    if (!focoAntesVisor) { focoAntesVisor = document.activeElement; }
    var cerrar = modal.querySelector("button[data-visor-cerrar]");
    if (cerrar) { try { cerrar.focus(); } catch (e2) {} }
  }

  function cerrarVisor() {
    var modal = $("#visor-clientes");
    if (!modal || modal.hidden) { return; }
    modal.hidden = true;
    document.body.classList.remove("modal-abierto");
    indiceVisor = -1;
    if (focoAntesVisor && focoAntesVisor.focus && document.contains(focoAntesVisor)) {
      try { focoAntesVisor.focus(); } catch (e2) {}
    } else {
      var primero = document.querySelector("#clientes-trayectoria [data-cliente-abrir]");
      if (primero) { try { primero.focus(); } catch (e2) {} }
    }
    focoAntesVisor = null;
  }

  function visorMover(delta) {
    if (indiceVisor < 0) { return; }
    var lista = historias;
    if (!lista.length) { return; }
    var destino = (indiceVisor + delta + lista.length) % lista.length;
    abrirVisor(destino);
  }

  /* ------------------------------ Eventos -------------------------------- */
  function conectarEventos() {
    document.addEventListener("click", function (event) {
      var botonHistoria = event.target.closest ? event.target.closest("[data-cliente-abrir]") : null;
      if (botonHistoria) {
        var id = botonHistoria.getAttribute("data-cliente-abrir");
        for (var i = 0; i < historias.length; i++) {
          if (idHistoria(historias[i]) === id) {
            abrirVisor(i);
            return;
          }
        }
        return;
      }

      /* Toda la tarjeta abre la historia, no sólo la foto: el texto grande
         invita al clic. La tarjeta sabe qué historia es por su propio id. */
      if (event.target.closest && event.target.closest(".cl-estacion-cuerpo")) {
        var estacion = event.target.closest(".cl-estacion");
        var idCuerpo = estacion ? estacion.getAttribute("data-historia") : "";
        for (var k = 0; k < historias.length; k++) {
          if (idHistoria(historias[k]) === idCuerpo) {
            abrirVisor(k);
            return;
          }
        }
      }

      if (event.target.closest && event.target.closest("[data-visor-cerrar]")) {
        cerrarVisor();
        return;
      }
      if (event.target.closest && event.target.closest("[data-visor-prev]")) {
        visorMover(-1);
        return;
      }
      if (event.target.closest && event.target.closest("[data-visor-next]")) {
        visorMover(1);
        return;
      }
      if (event.target.closest && event.target.closest("[data-clientes-mas]")) {
        cantidadMostrada += POR_PAGINA;
        pintarTrayectoria();
        return;
      }
    });

    document.addEventListener("keydown", function (event) {
      var modal = $("#visor-clientes");
      if (!modal || modal.hidden) { return; }
      if (event.key === "Escape") {
        event.preventDefault();
        cerrarVisor();
        return;
      }
      if (event.key === "ArrowLeft") { event.preventDefault(); visorMover(-1); }
      if (event.key === "ArrowRight") { event.preventDefault(); visorMover(1); }
    });
  }

  /* ------------------------------- Arranque ------------------------------ */
  function cargarJSON(ruta) {
    function intento(n) {
      return fetch(ruta, { cache: "no-store" }).then(function (res) {
        if (!res.ok) {
          var error = new Error("HTTP " + res.status);
          error.status = res.status;
          throw error;
        }
        return res.json();
      }).catch(function (error) {
        /* Reintento corto ante un corte de red o un 5xx pasajero. */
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

  function mostrarError(mensaje) {
    var caja = $("#clientes-error");
    if (caja) {
      caja.hidden = false;
      caja.textContent = mensaje;
    }
    var cuerpo = $("#clientes-cuerpo");
    if (cuerpo) { cuerpo.hidden = true; }
  }

  function arrancar() {
    if (!tarjeta() || !window.BQSendaCliente) {
      mostrarError("No se pudo iniciar el recorrido: falta un recurso de la página.");
      return;
    }
    var tareaDatos = cargarJSON("../data/clientes.json").catch(function () {
      return { pagina: {}, historias: [] };
    });
    /* Los datos del local son opcionales: si faltan, la página sigue
       mostrando las historias (solo se pierde el botón de WhatsApp). */
    var tareaSitio = cargarJSON("../data/sitio.json").catch(function () { return null; });

    Promise.all([tareaDatos, tareaSitio]).then(function (res) {
      datos = res[0] || { pagina: {}, historias: [] };
      sitio = res[1];
      historias = ordenar(publicables());
      cantidadMostrada = POR_PAGINA;

      pintarCabecera();
      pintarMarca();
      pintarTrayectoria();
      pintarWhatsapp();

      var anio = $("#cl-anio");
      if (anio) { anio.textContent = String(new Date().getFullYear()); }

      var error = $("#clientes-error");
      if (error) { error.hidden = true; }

      conectarEventos();
    }).catch(function (err) {
      if (window.console) console.error("No se pudieron cargar las historias:", err);
      mostrarError("No se pudieron cargar las historias. Revisá tu conexión y recargá la página.");
    });
  }

  /* --------------------- API para la vista previa del panel --------------- */
  /* El panel de administración muestra esta página al lado del editor y le
     pasa el modelo del BORRADOR (todavía no publicado) para que se vea cómo
     va quedando el recorrido. Es aditiva: si el panel no está, la página
     funciona exactamente igual que antes. */
  window.BQClientesWeb = {
    renderizar: function (modelo, modeloSitio) {
      if (!modelo || typeof modelo !== "object" || !tarjeta()) { return; }
      datos = modelo;
      if (!datos.pagina || typeof datos.pagina !== "object") { datos.pagina = {}; }
      if (!Array.isArray(datos.historias)) { datos.historias = []; }
      /* La marca y el WhatsApp también salen de sitio.json: si el panel
         pasa el borrador actualizado, la vista previa refleja el logo y el
         número nuevos sin recargar la página. */
      if (modeloSitio && typeof modeloSitio === "object") {
        sitio = modeloSitio;
        pintarMarca();
        pintarWhatsapp();
      }
      historias = ordenar(publicables());
      cantidadMostrada = POR_PAGINA;
      pintarCabecera();
      pintarTrayectoria();
      if (sitio && !(modeloSitio && typeof modeloSitio === "object")) { pintarWhatsapp(); }
      /* En una vista previa no hay recorrido que narrar: se muestra todo ya
         visible y el camino dibujado completo. */
      if (senda) { senda.mostrarTodo(); }
      var mas = $("#clientes-mas");
      if (mas) { mas.hidden = historias.length <= cantidadMostrada; }
    },
    recalcular: function () {
      if (senda) { senda.recalcular(); }
    },
    listo: function () { return !!datos; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
