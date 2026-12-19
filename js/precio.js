/* ==========================================================================
   La Boutique Cat & Dog — Interpretación de precios
   --------------------------------------------------------------------------
   El precio de un producto es texto libre (así lo edita el administrador):
   "20000", "20.000", "20.000,50", "Desde $8.000" o vacío. Este módulo es la
   ÚNICA fuente de verdad para entenderlo y lo usan por igual el catálogo
   (js/render.js), el carrito (js/carrito.js) y el panel (admin/editor-form.js),
   para que nunca se muestren o sumen importes distintos.

   Regla de oro: si un valor es ambiguo, NO se inventa un importe. Se trata
   como "precio a consultar" y se conserva el texto original.
   ========================================================================== */
(function () {
  "use strict";

  /* "20.000" | "20.000.000" → miles con puntos (formato argentino) */
  var SOLO_MILES = /^\d{1,3}(?:\.\d{3})+$/;
  /* "20.000,50" → miles con puntos y decimales con coma */
  var MILES_CON_DECIMAL = /^\d{1,3}(?:\.\d{3})+,\d{1,2}$/;
  /* "20000" → entero plano */
  var SOLO_ENTERO = /^\d{1,9}$/;
  /* "20,50" → decimal con coma (sin miles) */
  var DECIMAL_CON_COMA = /^\d+,\d{1,2}$/;

  /* Quita los puntos de miles y convierte la coma decimal en punto. */
  function aNumero(txt) {
    var limpio = String(txt).replace(/\./g, "").replace(",", ".");
    var n = parseFloat(limpio);
    return isFinite(n) ? n : null;
  }

  /* Devuelve { numero, esNumero, texto } para cualquier valor de precio.
     numero === null significa "precio a consultar". */
  function parsear(valor) {
    var texto = String(valor == null ? "" : valor).trim();
    if (!texto) {
      return { numero: null, esNumero: false, texto: "" };
    }
    if (SOLO_ENTERO.test(texto)) {
      return { numero: parseInt(texto, 10), esNumero: true, texto: texto };
    }
    if (SOLO_MILES.test(texto)) {
      return { numero: aNumero(texto), esNumero: true, texto: texto };
    }
    if (MILES_CON_DECIMAL.test(texto)) {
      return { numero: aNumero(texto), esNumero: true, texto: texto };
    }
    if (DECIMAL_CON_COMA.test(texto)) {
      return { numero: aNumero(texto), esNumero: true, texto: texto };
    }
    /* Cualquier otra cosa ("Desde $8.000", "Consultar", "20.5" ambiguo…):
       no se inventa un importe. */
    return { numero: null, esNumero: false, texto: texto };
  }

  /* Formato argentino: 20000 → "20.000" · 20000,5 → "20.000,50" */
  function numeroATexto(n) {
    if (typeof n !== "number" || !isFinite(n)) { return ""; }
    var entero = Math.floor(n);
    var frac = Math.round((n - entero) * 100);
    var base = entero.toLocaleString("es-AR");
    if (!frac) { return base; }
    return base + "," + (frac < 10 ? "0" + frac : String(frac));
  }

  /* Texto para mostrar: "$20.000" si hay número; si no, el texto original
     tal cual (p. ej. "Desde $8.000"). Si no hay nada, cadena vacía. */
  function formatear(valor) {
    var p = parsear(valor);
    if (!p.texto) { return ""; }
    if (p.esNumero) { return "$" + numeroATexto(p.numero); }
    return p.texto;
  }

  /* Texto con el signo peso aparte (así el símbolo se puede tipografiar
     más chico que los números, como en las tarjetas del catálogo). */
  function formatearPartes(valor) {
    var texto = formatear(valor);
    if (texto && texto.charAt(0) === "$") {
      return { simbolo: "$", numero: texto.slice(1), texto: texto };
    }
    return { simbolo: "", numero: "", texto: texto };
  }

  var API = {
    parsear: parsear,
    formatear: formatear,
    formatearPartes: formatearPartes,
    numeroATexto: numeroATexto,
    ETIQUETA_CONSULTAR: "Precio a consultar"
  };

  if (typeof window !== "undefined") { window.BQPrecio = API; }
  if (typeof module !== "undefined" && module.exports) { module.exports = API; }
})();
