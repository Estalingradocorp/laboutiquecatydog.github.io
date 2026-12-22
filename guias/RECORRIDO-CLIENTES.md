# Recorrido de Clientes — guía técnica completa

> Documento interno (`guias/` no se publica). Aprobado 2026-12-08; implementado en local el 2026-12-09;
> documentación detallada al **2026-12-10**.
> **Estado (2026-12-19):** publicado en `main` con assets `?v=242e31de` en la actualización del
> 2026-12-19 (antes estuvo solo en local, sin commit ni push). Sustituye al carril horizontal de `ESTADO-ACTUAL.md` §9.3.
> Se conservan: datos, reglas de publicación, visor, API `BQClientesWeb`, panel y el resto del sitio.

---

## 1. Qué es

`/clientes/` es un **recorrido vertical en zigzag**: una línea continua conecta las historias, alternadas
a izquierda y derecha, y se dibuja progresivamente con el scroll. La franja de la portada es una
**versión mini** del mismo recorrido, con la misma tarjeta y el mismo motor.

Requisitos de diseño (todos implementados):

- SVG **sin `viewBox` fijo**: se escribe con las dimensiones medidas del contenedor en cada recálculo.
- Geometría **medida de las tarjetas renderizadas**; recálculo con dimensiones, imágenes y fuentes.
- Sirve para 2, 4, 10 o 20 historias: **sólo hay una regla de paridad**, no posiciones programadas.
- Editorial y sobrio: fotos protagonistas, un solo acento (`#b5372f`), sin brillos, sin efectos de
  videojuego y sin animaciones permanentes. `prefers-reduced-motion` respetado. Responsive desde 320 px.

---

## 2. Archivos y orden de carga

| Archivo | Rol |
|---|---|
| `js/cliente-tarjeta.js` **(nuevo)** | Render compartido de la tarjeta: web, portada y panel |
| `js/cliente-senda.js` **(nuevo)** | Motor del camino: medición, curva, trazo progresivo, recálculo |
| `js/clientes.js` | Datos, reglas de publicación, orden, visor, API del panel |
| `js/clientes-portada.js` **(nuevo)** | Monta el mini en la home, lo re-monta tras re-render, lleva el clic a `/clientes/` |
| `clientes/index.html` | `.cl-recorrido#clientes-recorrido > ol.cl-estaciones#clientes-trayectoria` |
| `index.html` | Carga `css/clientes.css` y los dos módulos compartidos |
| `css/clientes.css` | Recorrido, tarjetas, mini, responsive, reduced-motion |
| `css/styles.css` | Franja de portada: `.clientes-mini-recorrido` |
| `js/render.js` | `buildClientes()` arma el mini con `BQTarjetaCliente.html()` + fallback |
| `tools/actualizar-version.js` | Incluye los tres assets nuevos en el hash y en las referencias `?v=` |

**Orden de carga en `/clientes/`:** `cliente-tarjeta.js` → `cliente-senda.js` → `clientes.js`.

**Orden en la portada (`index.html`):** `precio.js` → `carrito.js` → `cliente-tarjeta.js` →
`cliente-senda.js` → `render.js` → `main.js` → `clientes-portada.js`.
`cliente-tarjeta.js` tiene que estar **antes** de `render.js`, porque `buildClientes()` lo usa al pintar.
`clientes-portada.js` va **después** de `main.js`, que es quien dispara el primer render.

---

## 3. `BQTarjetaCliente` — render compartido

Una sola definición de tarjeta para que la web pública, la portada y el panel no puedan divergir.

```js
window.BQTarjetaCliente = {
  MESES,                       // ["enero", …, "diciembre"]
  partesFecha(valor),          // "2026-12-04" → {anio:"2026", mes:12, dia:4} | null si no es válida
  fechaCorta(historia),        // → "4 dic 2026" (o "" si no hay fecha válida)
  tipoMascota(historia),       // → "perro" | "gato" | "otro"
  nombreTipo(tipo),            // → "Perro" | "Gato" | "Mascota"
  urlFoto(valor, prefijo),     // resuelve la ruta y descarta esquemas raros ("javascript:…" → "")
  render(historia, indice, opciones) → HTMLElement,   // un <li.cl-estacion>
  html(historia, indice, opciones) → string           // el mismo render serializado (para render.js)
}
```

**Opciones de `render`/`html`:**

| Opción | Valores | Uso |
|---|---|---|
| `prefijoFoto` | `"../"` en `/clientes/`; `""` en portada y panel | Las fotos se guardan como `assets/img/…` |
| `mini` | `true/false` | Versión compacta (agrega la clase `es-mini`) |
| `lazy` | `true/false` | `loading="lazy"` en la foto (se usa en la portada) |
| `verHref` | ruta o `undefined` | Si viene, «Ver la historia» es un `<a>` real; si no, un `<span aria-hidden>` porque la tarjeta abre el visor |

**Reglas de contenido:** no inventa nada. Sin testimonio → no hay cita. Sin productos → no hay chips.
Sin fecha válida → no hay `<time>`. Con `destacada: true` → insignia «Destacada» sobre la foto.
Cada tarjeta recibe `--reveal-delay` = `(indice % 3) * 70 ms` y `data-historia` con el id de la historia.

---

## 4. DOM de una estación

```html
<li class="cl-estacion" data-indice="0" data-historia="historia-…" style="--reveal-delay: 0ms;">
  <div class="cl-estacion-cuerpo">
    <div class="cl-estacion-media">
      <span class="cl-estacion-numeral" aria-hidden="true">01</span>
      <button class="cl-estacion-foto" type="button" data-cliente-abrir="historia-…"
              aria-label="Ver la historia de Nicolas y Yino">
        <span class="cl-estacion-marco">
          <img src="../assets/img/….jpg" alt="…" width="1280" height="951" decoding="async">
        </span>
      </button>
    </div>
    <div class="cl-estacion-texto">
      <p class="cl-estacion-meta">
        <time class="cl-estacion-fecha" datetime="2026-12-04">4 dic 2026</time>
        <span class="cl-estacion-sep">·</span>
        <span class="cl-estacion-tipo">Perro</span>
      </p>
      <h3 class="cl-estacion-nombre">Nicolas</h3>
      <p class="cl-estacion-mascota">con Yino</p>
      <p class="cl-estacion-frase">“…”</p>              <!-- sólo si hay testimonio -->
      <ul class="cl-estacion-productos">
        <li class="cliente-chip">Alimento y nutrición</li>
        <li class="cliente-chip es-mas">+2</li>          <!-- a partir del 4.º producto -->
      </ul>
      <span class="cl-estacion-ver">Ver la historia<span class="cl-estacion-ver-flecha"></span></span>
    </div>
  </div>
</li>
```

| Clase | Qué es |
|---|---|
| `.cl-estacion` | La estación (ítem de grid). Alterna columna por paridad |
| `.cl-estacion-cuerpo` | Contenedor de foto + texto |
| `.cl-estacion-media` | **Bloque de la foto y punto de anclaje del camino** |
| `.cl-estacion-numeral` | Disco con el número de estación (decorativo) |
| `.cl-estacion-foto` | Botón que abre el visor (`data-cliente-abrir`) |
| `.cl-estacion-marco` | Marco recortado: arco en impares, disco en pares |
| `.cl-estacion-texto` | Meta, nombre, mascota, cita, chips y CTA |

**Siluetas:** impar → arco `999px 999px 18px 18px`, `aspect-ratio: 4/5`, máx. 320 px, texto debajo.
Par → disco `50%`, `aspect-ratio: 1`, máx. 240 px, texto al costado.
**No hay disco de fecha** (se quitó: tapaba la foto). La fecha vive en la línea de datos.

---

## 5. `BQSendaCliente` — motor del camino

```js
var senda = window.BQSendaCliente.montar(contenedor, {
  lista: elementoOl,        // opcional; por defecto contenedor.querySelector("ol, ul")
  mini: false,              // true → fuerza el modo canal
  lineaLectura: 0.62        // fracción de innerHeight donde está el ojo (0.72 en el mini)
});
// → { recalcular(), mostrarTodo(), destruir(), estado }
```

**Retorno:**
- `recalcular()`: vuelve a enganchar imágenes y a medir (trazo, nodos, tabla, `viewBox`).
- `mostrarTodo()`: para la vista previa del panel — todas las estaciones visibles y el trazo completo.
- `destruir()`: quita listeners de scroll/resize, desconecta observers y cancela timers y rAF.
- `estado`: `{ anclas, longitud, tabla, nodos, estaciones, dibujado, activa, modo, listo }`.

El SVG se crea como **primer hijo** del contenedor (por eso el CSS puede usar `:has(> .cl-senda)`):

```html
<svg class="cl-senda" aria-hidden="true" viewBox="0 0 W H">
  <path class="cl-senda-base"/>   <!-- trazo completo, gris -->
  <path class="cl-senda-roja"/>   <!-- mismo d, el que se dibuja -->
  <g class="cl-senda-nodos">…</g> <!-- un círculo por historia -->
  <circle class="cl-senda-cabeza" r="3.5"/>  <!-- plumín -->
</svg>
```

---

## 6. Geometría, paso a paso

1. **Estaciones:** `lista.querySelectorAll(":scope > .cl-estacion")`.
2. **Dimensiones reales:** `W = contenedor.offsetWidth`, `H = contenedor.offsetHeight` →
   `viewBox = "0 0 W H"` en **cada** recálculo. Sin esto el trazo se estiraría; así se re-mide.
3. **Modo:** `canal` si `W < 600` o `mini: true`; si no, `zigzag`.
4. **Anclas** (por estación `i`, midiendo **`.cl-estacion-media`**, no la columna):
   - zigzag, impar → `x = media.right + 24`; par → `x = media.left − 24`.
   - canal → `x = anchoCanal / 2 + sin(i · 1.3) · min(6, anchoCanal · 0.12)`, con
     `anchoCanal = max(24, cuerpo.left − contenedor.left)`. El vaivén es determinista, no una posición fija.
   - `y = marco.top + 0.42 · marco.height` (la altura de la foto, no de la tarjeta entera).
5. **Medición sin transforms:** `cajaDeLayout(el, heredada)` toma `getBoundingClientRect()` y le resta
   la traslación del estilo computado (`matrix(...)`), propia y heredada de la estación.
   **Sin esto, la animación de entrada deja los nodos 18 px corridos.**
6. **Entrada y salida:** se agrega un punto antes de la primera estación (`y = −10`) y otro después de
   la última (`y = H + 10`) para que la línea no quede suelta.
7. **Curva:** Catmull-Rom → Bézier cúbica. Para `Pi → Pi+1`:
   `C1 = Pi + (Pi+1 − Pi−1)/6 · tensión`, `C2 = Pi+1 − (Pi+2 − Pi)/6 · tensión`.
   `tensión = 0.75` si el salto vertical supera 260 px, si no `0.95`.
8. **Longitud y tabla:** `L = roja.getTotalLength()` y 240 muestras `{len, y}` con `getPointAtLength`.
9. **Nodos:** un `<circle r="5">` por ancla.

---

## 7. Dibujo progresivo y estados

En cada scroll (listener **pasivo** + un único `requestAnimationFrame`):

- `lectura = innerHeight · factorLectura`; `yLocal = lectura − contenedor.top`.
- **Si el final de la sección ya está a la vista** (`contenedor.bottom <= innerHeight + 2`),
  `yLocal = altura + 20` → el trazo se dibuja entero. Sin esta regla, los últimos centímetros del
  camino nunca se verían.
- `dibujado = longitudHasta(yLocal)` (interpolando en la tabla) →
  `stroke-dashoffset = L − dibujado`, con `stroke-dasharray = L L`.
- El plumín se posiciona en `getPointAtLength(dibujado)` y sólo es visible en tramo intermedio.
- Nodos `es-dibujado` cuando el ancla queda por encima de la lectura.
- Estación `es-activa` = la más cercana a la línea de lectura (enciende su disco y su nodo).
- **Revelado anti-salto:** toda estación cuyo ancla ya quedó por encima de la lectura recibe `in-view`
  **siempre**. Un salto brusco (tecla Fin, un ancla, un scroll muy rápido) puede saltear el
  `IntersectionObserver` y dejar una tarjeta invisible.
- `IntersectionObserver` (`rootMargin: "-12% 0px -22% 0px"`, `threshold: 0.05`) para la entrada suave.
- Con `prefers-reduced-motion` o `mostrarTodo()`: todo visible y el trazo completo, sin plumín.

---

## 8. Recálculo

| Evento | Mecanismo |
|---|---|
| Cambio de tamaño del contenedor | `ResizeObserver` |
| Resize de ventana / orientación | `window.resize` |
| Carga o error de una foto | listener `load`/`error` por imagen (`{ once: true }`) |
| Fuentes listas | `document.fonts.ready` |
| Cambio de `prefers-reduced-motion` | `matchMedia(...).addEventListener("change")` |
| Contenido nuevo | `BQClientesWeb.renderizar()`, «ver más historias», re-montaje del mini |

Todo pasa por `programarRecalculo()` con **debounce de 120 ms**.

---

## 9. Mini recorrido de la portada

`js/render.js` → `buildClientes()` emite:

```html
<div class="clientes-mini-recorrido cl-recorrido cl-recorrido-mini" data-clientes-mini>
  <ol class="cl-estaciones">
    <!-- hasta 3 historias: destacadas primero, con verHref: "/clientes/" -->
  </ol>
</div>
```

`js/clientes-portada.js`:
- Monta `BQSendaCliente` con `{ mini: true, lineaLectura: 0.72 }` sobre cada `[data-clientes-mini]`.
- Observa **los hijos directos de `<main>`** (`MutationObserver`, `childList` sin `subtree`):
  cuando `render.js` repinta la portada, destruye las instancias huérfanas y monta la nueva.
  No se observa el subárbol para no reaccionar a los propios nodos del camino (bucle).
- **Clic en cualquier parte de la tarjeta → `/clientes/`** (la ruta se toma del propio CTA de la franja).
  Los `<a>` reales (`Ver la historia`) navegan solos, sin interferencia.

CSS del mini: canal a la izquierda; cada estación es una grilla `118 px | texto` (92 px ≤ 560 px);
sin cita ni chips; `Ver la historia` es enlace; el disco de estación queda a la izquierda de la foto.

---

## 10. Datos, reglas y orden

- Fuente única: **`data/clientes.json`** (sin cambios; no se agregan testimonios ni datos de prueba).
- **Reglas de publicación**, idénticas en `js/clientes.js`, `js/render.js` y `admin/editor-clientes.js`:
  `estado === "aprobada"` + `visible === true` + `consentimiento === true` + foto + `alt`.
  Si falta alguna, la historia no aparece en la web (queda sólo en el panel).
- **Orden:** de la historia más antigua a la más reciente; las que no tienen fecha van al final.
- Paginación de a 12 (`POR_PAGINA`), con «Ver N historias más».
- El sello del hero («Desde 2026») sale del año de la historia más antigua: es un dato, no un texto fijo.

---

## 11. Visor y API del panel

- El visor existente se conserva: `#visor-clientes`, `#visor-imagen`, `#visor-nombre`, `#visor-mascota`,
  `#visor-testimonio`, `#visor-productos`, `#visor-posicion`, navegación y cierre.
- Abre con clic en la foto **o en el cuerpo de la tarjeta**. `←`/`→` recorren historias, `Esc` cierra y
  **el foco vuelve a la tarjeta de origen**.
- `window.BQClientesWeb = { renderizar(modelo), recalcular(), listo() }`.
  `renderizar(modelo)` repinta con el borrador del panel y llama a `senda.mostrarTodo()`:
  en una vista previa no hay recorrido que narrar.

---

## 12. CSS: tokens, especificidad y responsive

Tokens en `:root` de `css/clientes.css`: `--cl-tinta`, `--cl-tinta-suave`, `--cl-linea`,
`--cl-linea-fuerte`, `--cl-fondo`, `--cl-fondo-2`, `--cl-blanco`, `--cl-acento: #b5372f`.
En la portada conviven con los tokens de `styles.css` (nombres distintos, sin colisiones).

**Especificidad (bug real ya corregido):** las reglas base usan
`.cl-estacion:nth-child(odd|even) …` (tres clases). Los selectores del mini deben ser **igual de
específicos** (`.cl-recorrido-mini .cl-estacion:nth-child(odd) .cl-estacion-cuerpo`).
Con `.cl-recorrido-mini .cl-estacion-cuerpo` la base ganaba y la tarjeta quedaba aplastada en el canal
de 44 px: la foto medía 30 px y el texto 0 px.

**Revelado sin motor:** `.cl-recorrido:has(> .cl-senda) .cl-estacion { opacity: 0; transform: … }`.
Si `cliente-senda.js` no carga, el SVG no existe y las historias se ven igual:
la información nunca queda atrás de una animación.

| Ancho | Comportamiento |
|---|---|
| ≥ 900 px | Zigzag, gutter `clamp(48px, 9vw, 150px)` |
| 600–899 px | Gutter reducido; en pares el texto baja debajo de la foto |
| < 600 px | Una columna con canal de 44 px a la izquierda; todas las fotos en arco; numeral dentro de la tarjeta |
| ≤ 560 px (mini) | Foto de 92 px y texto más chico |

**Reduced-motion:** sin transiciones ni animaciones, estaciones visibles, trazo completo, sin plumín,
nodos ya encendidos.

---

## 13. Fallos encontrados y corregidos

| # | Síntoma | Causa | Corrección |
|---|---|---|---|
| 1 | Nodos corridos hasta 18 px | `getBoundingClientRect` incluye el `transform` de la entrada | `cajaDeLayout()` descuenta la traslación del estilo computado |
| 2 | Una estación podía quedar invisible | Salto brusco de scroll que saltea el `IntersectionObserver` | Lo que ya pasó la línea de lectura se revela siempre |
| 3 | El final del trazo nunca se dibujaba | La línea de lectura no puede llegar al final de la sección | Con el final a la vista, el trazo queda completo |
| 4 | Tarjeta del mini aplastada (foto 30 px, texto 0 px) | Especificidad: la regla base `:nth-child` ganaba | Selectores del mini igualados a los de la base |
| 5 | Foto demasiado grande y disco de fecha tapándola | El ancla se medía de la columna y la fecha flotaba sobre la imagen | Nuevo bloque `.cl-estacion-media` como ancla; fecha en la línea de datos |

---

## 14. Verificación realizada (navegador local `localhost:8080`)

| Prueba | Resultado medido |
|---|---|
| `/clientes/` carga | 4 estaciones, 4 nodos, `viewBox: "0 0 941 2148"` (medido) |
| Alineación de nodos | **Desviación 0 px** en x e y con las estaciones reveladas |
| Trazo al final de la sección | `stroke-dashoffset: 0` → **100 % dibujado** (2173,4 / 2173,4) |
| Consola | **0 errores** en `/clientes/`, portada y panel |
| 320 px, ambas páginas | `scrollWidth 305 < 320` → **sin desborde horizontal**; canal correcto |
| 768 px | Zigzag activo, sin desborde |
| Portada | Mini con 3 historias; CTA y «Ver la historia» → `/clientes/` |

**Pendiente de QA:** `prefers-reduced-motion` en runtime; 1440 / 1280 / 1024 / 390 / 360; visor con
teclado y devolución del foco; 2 / 10 / 20 historias **inyectadas en memoria** con
`BQClientesWeb.renderizar` (nunca en `data/clientes.json`); re-montaje del mini tras re-render.
Detalle cosmético: la línea de datos del mini puede partirse en dos líneas a 320 px.

---

## 15. Contrato de pruebas vigente

- Un `.cl-senda` por recorrido, `aria-hidden`, y la lista de estaciones en **orden cronológico en el DOM**.
- Cada estación conserva foto con `alt`, nombre, mascota, `<time datetime>`, tipo y CTA.
- Un nodo por historia, alineado con su ancla (±2 px); el camino no pisa contenido.
- `viewBox` = dimensiones medidas del contenedor (±1 px) tras resize, imágenes y fuentes.
- `stroke-dashoffset` monótono al bajar y subir; trazo completo al final.
- Con reduced-motion: trazo completo y quieto desde el inicio, sin plumín.
- Sin scroll horizontal de 320 a 1440; el camino **no** captura el scroll.
- `BQClientesWeb.{renderizar, recalcular, listo}` disponible para el panel.
- Sin errores de consola ni 404; `data/clientes.json` intacto.

---

## 16. Reconciliación de `data/pagina.json` (aplicada en local el 2026-12-16, **publicada el 2026-12-19**)

Base: `origin/main:data/pagina.json` (`f3f3f8a`, la edición publicada del cliente).

Se re-aplican encima **sólo** los cambios locales:
1. `id` + `presentacion` en los 7 productos.
2. El bloque `{ "tipo": "clientes", "id": "clientes", … }` después de `productos`.
3. Título del hero sin asteriscos.
4. Textos de la sección productos (eyebrow, título, intro).
5. **Textos del hero (tanda 1, corregidos el 2026-12-10):** eyebrow `Tienda para mascotas`
   (sin «en Salta»), subtítulo restaurado al texto publicado (sin barrio ni WhatsApp) y botón
   secundario `Ver productos` → `#productos`. **No hay bloque de dirección/horario en el hero.**

Se conserva del remoto: la eliminación de `accesorios-1.jpg` en «Accesorios y más» y de los 4
productos de prueba. Respecto del archivo local previo a la tanda 1, la reconciliación **equivale a
borrar 6 líneas** (esa foto).

Verificación antes de darla por buena: el JSON parsea; 7 productos con `id` y `presentacion`;
«Accesorios y más» sólo con `accesorios-2.jpg`; no aparecen los productos de prueba; existe el bloque
`clientes`; el hero tiene el eyebrow y el subtítulo acordados, `#productos` y ningún bloque
`.hero-datos`; la portada renderiza sin errores.

### 16.1 Aplicación (2026-12-16)

**Aplicada en local**, con autorización del usuario y **sin publicar**. Como el working tree local arrastraba
la foto `accesorios-1.jpg` que el commit remoto había borrado, la reconciliación se hizo de forma **mínima**:
no se reconstruyó el archivo desde el remoto, sino que se eliminaron **6 líneas** (esa foto) del archivo local.

Verificado tras aplicar: el JSON parsea; 7 productos, todos con `id` y `presentacion`; «Accesorios y más»
queda sólo con `accesorios-2.jpg`; no queda ningún producto de prueba; el bloque `clientes` está en su lugar
(orden: hero, categorias, productos, clientes, imagenTexto, contacto); el hero conserva el eyebrow «Tienda
para mascotas», el título sin asteriscos y el botón secundario «Ver productos» → `#productos`, sin bloque de
datos/horarios; el diff contra `origin/main` es de **37 altas y 14 bajas**, exactamente lo previsto.

Respaldo previo: `Temp\opencode\respaldo-pagina-pre-reconciliacion.json`.
Detalle completo: `guias/ESTADO-ACTUAL.md` §9.11.

**Al cierre de §16 quedó pendiente de autorización expresa; se publicó el 2026-12-19 (ver §17).**

---

## 17. Nota de estado (2026-12-19)

- **Publicación:** el recorrido, la subpágina `/clientes/`, la franja de portada y la pestaña «Clientes» del panel **se publicaron en `main` el 2026-12-19** con assets `?v=242e31de`. Antes de esa fecha `main` seguía en `f3f3f8a` (`?v=1cbf82d2`), sin `/clientes/` ni `data/clientes.json` (ambos respondían 404); la referencia previa a `?v=3a9f2dd7` como publicación vigente era errónea.
- **Eyebrow del hero:** cambió luego de `Tienda para mascotas` a **`Todo para ellos.`** (`data/pagina.json`); lo demás de §16 sigue vigente.
- **Logo de marca:** pasó de `logo-marca.png` (600×600) a `assets/img/logo-b00865.png` (300×300) en `manifest.json`, `clientes/index.html`, `admin/editor.html`, `js/main.js` y `data/sitio.json`; `logo-marca.png` queda sin uso y sin commitear.
- **Historias:** `data/clientes.json` quedó con `historias: []` (las 4 de prueba se respaldaron en `_backup/clientes-prueba-2026-12-19.json`). Mientras no haya historias publicables, el enlace «Clientes» se oculta en cabecera y pie, la franja de la portada no se dibuja y `/clientes/` muestra el estado vacío («Todavía no hay historias publicadas. Volvé pronto.», contador «0 historias»).
- **Assets:** `?v=242e31de` en `index.html`, `clientes/index.html` y `admin/editor.html` (la publicación anterior estaba en `?v=1cbf82d2`). El Worker de Cloudflare no se redesplegó.
- **Cambios publicados del 2026-12-21 (commit `b129b35`, `?v=70ba09ae`):** `js/clientes.js` reintenta una vez las lecturas JSON ante corte breve o 429/5xx y ya no expone el mensaje técnico en el aviso de error; `index.html` y `clientes/index.html` habilitan `blob:` en `img-src` para que la vista previa del panel muestre fotos recién subidas. Deploy de Pages OK y verificado en producción (las 3 páginas y los 17 CSS/JS con `?v=70ba09ae` en 200); detalle en `guias/ESTADO-ACTUAL.md` §9.17.
