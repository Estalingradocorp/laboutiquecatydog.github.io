# La Boutique Cat & Dog — Landing page + panel visual de contenido

Sitio web de una sola página (landing) para **La Boutique Cat & Dog**, tienda de productos para perros y gatos. HTML + CSS + JavaScript vanilla, **sin frameworks, sin dependencias y sin paso de build**.

El contenido (textos, imágenes, enlaces y secciones) **no está en el HTML**: vive en archivos JSON dentro de `data/` y se renderiza en el navegador con JavaScript. Sobre esa base hay un **panel de administración visual tipo constructor** en `/admin/editor.html` para que el cliente edite todo con su navegador: textos sobre la propia vista previa, imágenes, productos, orden de secciones y datos del local.

**Web:** <https://laboutiquecatydog.com.ar/>
**Panel visual:** `https://laboutiquecatydog.com.ar/admin/editor.html` *(requiere login con usuario y contraseña; ver [Panel visual de administración](#panel-visual-de-administración))*
**Acceso corto:** <https://laboutiquecatydog.com.ar/admin/> redirige al panel visual.

---

## Cómo funciona el sitio (arquitectura)

```
data/sitio.json   ─┐
                   ├─►  js/render.js  ─►  HTML de header, <main> y footer
data/pagina.json  ─┘        │
                            ▼
                    js/main.js  ─►  interacciones (menú, carruseles, WhatsApp…)
                            │
        js/precio.js ───────┤   interpretación única de precios (formato argentino)
        js/carrito.js ──────┘   carrito de pedidos + mensaje para WhatsApp

data/clientes.json ─► js/clientes.js ─► subpágina /clientes/ (recorrido vertical y visor)
                            ▲
            js/render.js ────┘   franja compacta de clientes en la portada
```

1. `index.html` es solo un **esqueleto**: contiene el `<head>` (SEO, fuentes, JSON-LD) y contenedores vacíos para el header, `<main>`, el footer, el botón flotante de WhatsApp y el panel del carrito (`#site-carrito`).
2. `js/main.js` carga los JSON con `fetch()` (los dos de la portada y, de forma opcional, `data/clientes.json` para la franja de clientes).
3. `js/render.js` construye el HTML de la página a partir de esos datos.
4. `js/precio.js` y `js/carrito.js` son **módulos independientes** que también usan el panel: el primero interpreta los precios (`20000` → `$20.000`, `Desde $8.000` → *precio a consultar*) y el segundo guarda el pedido, lo reconcilia con el catálogo y arma el mensaje de WhatsApp.
5. Luego se inicializan las interacciones.

**Consecuencia importante:** al cargar datos por `fetch()`, el sitio **no funciona abriendo `index.html` con doble clic** (`file://`): hay que servirlo por HTTP (ver [Abrir el sitio en local](#abrir-el-sitio-en-local)).

---

## Contenido del sitio

Una sola página con navegación por anclas. Los bloques y su orden se definen en `data/pagina.json`:

| Sección (bloque) | Elemento | Contenido |
|---|---|---|
| Portada (`hero`) | `#inicio` | Carrusel de fotos, título, y botones de WhatsApp y "Ver productos" |
| Categorías (`categorias`) | `#categorias` | Tarjetas **Perros** y **Gatos** (con imagen) que enlazan a Productos |
| Productos (`productos`) | `#productos` | Catálogo con **dos grupos de filtros** (mascota y categoría de producto), buscador, contador de resultados, **precio formateado**, productos **destacados**, botón **«Agregar al carrito»** y **paginación automática** (bloques de 6, páginas y flechas que se generan solas) |
| Nosotros (`imagenTexto`) | `#nosotros` | Foto a un lado y texto + viñetas + botón al otro |
| Clientes (`clientes`) | `/clientes/` | **Subpágina** con las historias de clientes como una **trayectoria** (línea de tiempo): día en el eje, foto, nombre, mascota, testimonio y productos comprados, con visor ampliable. La portada muestra una **franja compacta** (3 fotos + CTA) que solo aparece si hay historias publicables |
| Contacto (`contacto`) | `#contacto` | WhatsApp, redes, ubicación/mapa, horarios, teléfono y correo |
| Header | `.site-header` | Logo, menú, botón de WhatsApp y **botón del carrito** con contador de unidades |
| Footer | `.site-footer` | Marca, secciones, datos de contacto, redes y año dinámico |
| Carrito | `#site-carrito` | Panel lateral (escritorio) / hoja inferior (móvil) con el pedido: cantidades, subtotales, total, avisos y envío por WhatsApp |

**Funcionalidades:** menú móvil con overlay y scroll-spy, carruseles con teclado/touch/autoplay (pausa al enfocar o pasar el mouse), animaciones de aparición al hacer scroll, barra de progreso de scroll, revelado escalonado del contenido con cascada de entrada, enlaces de WhatsApp/Google Maps generados desde los datos, **catálogo con filtros por mascota y por categoría de producto (plegables con el botón «Filtros»), buscador casi en tiempo real que busca por contenido (título, descripción, precio, presentación, categorías, mascota, textos de fotos), ignora mayúsculas y acentos (la `ñ` se mantiene intacta), combina varias palabras con Y, ordena por relevancia (primero el nombre) y se combina con los filtros por Y**, contador, estado vacío, precio formateado y productos destacados con repaginación anclada (sin salto de scroll al cambiar de página), **carrito de pedidos** (agregar desde la tarjeta, cantidades, vaciar, persistencia entre recargas y entre pestañas, aviso de cambios de precio, productos no disponibles, mensaje general configurable y envío por WhatsApp con alternativa «Copiar el pedido» si el mensaje es largo), secciones ocultables desde el panel (`oculto`), SEO dinámico desde `sitio.json` (título, descripción, Open Graph y JSON-LD `PetStore`), **acceso visible al panel: ícono de usuario en la esquina superior derecha** (el login sigue siendo obligatorio; el ícono no se dibuja dentro de la vista previa del editor), **enlace «Clientes» oculto en cabecera y pie mientras no haya historias publicables** (vuelve solo al publicar la primera) y **enlace de soporte** en el pie de la web (`estalingradocorp.com.ar/soporte/soporte.html`) y en el panel (barra superior y login → **WhatsApp directo** al número de soporte).

---

## Estructura

```
la-boutique-cat-y-dog/
├── index.html                  # Esqueleto: <head> (SEO, fuentes, JSON-LD) y contenedores
├── clientes/
│   └── index.html              # Subpágina pública «Nuestros clientes» (trayectoria y visor)
├── 404.html                    # Página de error 404 (GitHub Pages la sirve automáticamente)
├── privacidad.html             # Aviso de privacidad (Ley 25.326) — sin cookies ni analítica
├── terminos.html               # Términos y condiciones (responsable, precios, propiedad intelectual, reclamos)
├── LICENSE                     # Titularidad del software: © Estalingrado Corp + licencia de uso — NO se publica
├── manifest.json               # Datos de la app web (icono, colores, pantalla de inicio)
├── _config.yml                 # Config de Jekyll: EXCLUYE la documentación interna de la publicación
├── robots.txt                  # Qué puede indexar Google (excluye /admin/ y la doc interna)
├── sitemap.xml                 # Mapa del sitio (se envía en Search Console)
├── preview.cmd                 # Doble clic: servidor local + abre el SITIO en el navegador
├── "Abrir panel (local).cmd"   # Doble clic: servidor local + abre el PANEL VISUAL
├── README.md                   # Este archivo
├── BITACORA.md                 # Registro cronológico del proyecto
├── guias/
│   ├── INFORME-SEGURIDAD.md    # Auditoría de seguridad (presentable al cliente)
│   ├── ENTREGA-CLIENTE.md      # Guía de entrega + traspaso de cuentas + dominio propio + sección legal
│   ├── CONTRATO-LICENCIA-USO.md # Modelo en blanco del contrato de licencia de uso (NO se publica)
│   ├── AUTORIZACION-DOMINIO.md  # Carta de autorización para registrar/administrar el dominio (NO se publica)
│   ├── PRESENTACION-CLIENTE.md  # Guion de presentación para el cliente (NO se publica)
│   ├── PLAN-NUESTROS-CLIENTES.md # Plan de la subpágina «Nuestros clientes» (implementado en local; NO se publica)
│   ├── RECORRIDO-CLIENTES.md    # Contrato del recorrido de Clientes y reconciliación de datos (§16; NO se publica)
│   └── ESTADO-ACTUAL.md         # Informe de estado para revisión: cómo está hecho, qué funciona, qué falta (NO se publica)
├── css/
│   ├── styles.css              # Todos los estilos (variables, layout, componentes)
│   └── clientes.css            # Estilos de la subpágina «Nuestros clientes»
├── js/
│   ├── render.js               # Motor de render: data/*.json  →  HTML
│   ├── main.js                 # Datos, interacciones, paginación, SEO dinámico y BQPreview
│   ├── precio.js               # Interpretación única de precios (formato argentino) — web y panel
│   ├── carrito.js              # Carrito de pedidos: persistencia, catálogo y mensaje de WhatsApp
│   ├── clientes.js             # Subpágina /clientes/: datos, reglas, orden, paginación y visor
│   ├── cliente-tarjeta.js      # Tarjeta de historia COMPARTIDA: web, portada y panel
│   ├── cliente-senda.js        # Motor del camino: medición, curva, trazo progresivo, recálculo
│   ├── clientes-portada.js     # Mini recorrido de la portada (montaje, re-montaje y clic)
│   └── config.js               # ⚠️ SIN USO (se conserva como referencia histórica)
├── data/
│   ├── sitio.json              # Datos globales + bloque "seo" editable
│   ├── pagina.json             # Bloques/secciones de la portada, en orden
│   └── clientes.json           # Historias de clientes (subpágina /clientes/)
├── admin/
│   ├── index.html              # Redirect al editor visual (antes cargaba Sveltia)
│   ├── editor.html             # Panel visual (shell: vistas, topbar, modales)
│   ├── editor.css              # Estilos del panel
│   ├── editor.js               # Estado, GitHub API, lista, publicación, historial, copias
│   ├── editor-form.js          # Formularios por campo (textos + avanzados) + tablero de productos
│   ├── editor-carrito.js       # Simulador aislado del carrito (solo memoria, nunca BQ_CARRITO)
│   ├── editor-clientes.js      # Pestaña «Clientes»: CRUD de historias, consentimiento y productos
│   ├── editor-inline.js        # Edición directa sobre la vista previa (iframe)
│   └── editor-media.js         # Galería + subida optimizada de imágenes (BQMedia)
├── assets/
│   └── img/                    # Imágenes del sitio (subidas van acá) + og-image.jpg
└── tools/
    ├── serve.js                # Servidor estático local sin dependencias (Node)
    ├── actualizar-version.js   # Regenera el ?v= de CSS/JS (cache de Cloudflare) — correr tras tocar CSS/JS
    └── worker-editor.js        # Worker de Cloudflare extendido para el login del editor
```

> **Excluido del repo** (ver `.gitignore`): `_backup/` (copias de seguridad históricas de etapas previas). Las imágenes originales de alta resolución no forman parte del repositorio; las versiones publicadas están optimizadas en `assets/img/`.

> **Excluido de la publicación web** (ver `_config.yml`): `README.md`, `BITACORA.md`, `guias/`, `tools/`, `LICENSE` y los `*.cmd`. En producción esas rutas devuelven **404** y además están bloqueadas en `robots.txt`.

---

## Abrir el sitio y el panel en local

No hay dependencias ni paso de compilación, pero **sí hace falta un servidor** porque el contenido se carga con `fetch()`.

**Windows (lo más fácil):**

- Sitio web: doble clic en **`preview.cmd`** → abre <http://localhost:8080/>.
- Panel visual: doble clic en **`Abrir panel (local).cmd`** → levanta el servidor (si no estaba) y abre <http://localhost:8080/admin/editor.html>.

**Manual (cualquier sistema):**

```bash
# Node (incluido en este repo, sin dependencias)
node tools/serve.js . 8080
# o con cualquier otro servidor estático
python -m http.server 8080
npx serve .
```

Luego visitá `http://localhost:8080` (web) o `http://localhost:8080/admin/editor.html` (panel visual). `http://localhost:8080/admin/` redirige al mismo editor.

> **No uses `file://`** (abrir `index.html` con doble clic): el navegador bloquea `fetch()` de archivos locales y verás el mensaje *"No se pudo cargar el contenido"*.

---

## Cómo editar el contenido

Hay **dos formas**, según quién edite:

### 1. Para el cliente — Panel visual (la única herramienta)

Se edita **todo** con el navegador, sin tocar código: textos, fotos, productos, precios, orden de secciones, datos del local, SEO, y hasta los campos técnicos (en «Campos avanzados»). Entrada: `/admin/editor.html` (ver [Panel visual de administración](#panel-visual-de-administración)). El panel antiguo (Sveltia) fue retirado: todo está integrado en el editor visual.

### 2. Para el desarrollador — Archivos JSON directamente

Todo el contenido está en tres archivos JSON (`data/sitio.json`, `data/pagina.json` y `data/clientes.json`). Se editan con cualquier editor de texto y el sitio se republica solo al hacer commit.

#### `data/sitio.json` — datos globales

| Clave | Para qué sirve |
|---|---|
| `marca` | Logo (`logo`, `logoAlt`), nombre (`nombre`, `nombreSecundario`) y etiqueta accesible (`ariaLabel`) |
| `negocio.whatsapp` | Número internacional **sin `+`, espacios ni guiones** (ej.: `543874578676`) |
| `negocio.whatsappDisplay` | El mismo número como se muestra (ej.: `+54 9 387 457-8676`) |
| `negocio.whatsappMensaje` | Mensaje inicial de la conversación de WhatsApp |
| `negocio.phone` | Teléfono fijo/alternativo. **Vacío = se oculta** |
| `negocio.email` | Correo de contacto. **Vacío = se oculta** |
| `negocio.address` | Dirección del local. **Vacía = se oculta** |
| `negocio.hours` | Horarios. **Vacío = se oculta** |
| `negocio.mapsQuery` | Coordenadas `lat,lng` o dirección para el botón "Cómo llegar" |
| `negocio.carouselDelay` | Milisegundos entre fotos del carrusel (3000 = 3 s) |
| `redes` | `instagram`, `tiktok`, `facebook`, cada una con `url` y `etiqueta` |
| `nav` | Lista del menú: `texto` + `ancla` (ej.: `#productos`) |
| `navCtaTexto` | Texto del botón de WhatsApp del menú |
| `footer` | Descripción, títulos de columnas, `ordenSocial`, `whatsappTexto`, `copyright` y **`empresaUrl`** (enlace de la empresa en el pie; si está vacío, el copyright queda como texto plano) |
| `pedidos` | **Configuración del pedido por WhatsApp**: `mensajeIntro` (con qué se abre el pedido del carrito) y `mensajeCierre` (opcional). La edita el panel en «Datos del local → Mensaje general de pedidos por WhatsApp», con vista previa en vivo |

#### `data/pagina.json` — secciones de la portada

Es una lista `secciones`. **El orden de la lista es el orden en la web.** Cada sección tiene un `tipo` y campos propios:

| `tipo` | Qué renderiza | Campos principales |
|---|---|---|
| `hero` | Portada con carrusel | `id`, `aria`, `eyebrow`, `titulo`, `texto`, `botonPrincipal`, `botonSecundario`, `carruselAria`, `slides[]` |
| `categorias` | Dos tarjetas (Perros/Gatos) | `id`, `eyebrow`, `titulo`, `intro`, `ctaTexto`, `tarjetas[]` |
| `productos` | Galería con filtros | `id`, `eyebrow`, `titulo`, `intro`, `mostrarFiltros`, `buscador`, `categoriasProducto[]` (id + título), `ctaTexto`, `productos[]` |
| `imagenTexto` | Foto + texto | `id`, `eyebrow`, `titulo`, `texto`, `vinetas[]`, `imagen`, `imagenAlt`, `boton` |
| `contacto` | Datos de contacto | `id`, `eyebrow`, `titulo`, `intro`, `botonWhatsapp`, `botonMapsTexto`, `ordenSocial` |

**Detalle de campos con reglas especiales:**

- **`titulo` del `hero`** admite marcado mínimo: `**palabra**` la pone en color de acento y `*palabra*` en cursiva. En el resto de los campos el texto es plano.
- **`categorias.tarjetas[].id`**: identificador estable de cada tarjeta (mascota). Lo usan los filtros y las casillas «Para qué mascotas». El texto visible es el `titulo`.
- **`productos[].mascotas`**: es una **lista de ids** (`["perros","gatos"]`), no un texto. Define en qué filtro de mascota aparece la tarjeta; vacía = aplica a todas.
- **`productos[].categorias`**: lista de ids de `categoriasProducto` (p. ej. `["alimentos"]`). Un producto puede llevar varias; vacía = sin filtro de categoría.
- **`productos[].destacado`**: `true` = sale primero en la grilla, con aro de color y etiqueta «Destacado».
- **`productos[].precio`** (opcional): **texto libre**. Si queda vacío, el precio **no se muestra**. Si es un número, se formatea con miles (`12000` → `$12.000`); si es texto («Consultar») se muestra tal cual. Formatos argentinos aceptados: `20000` → `$20.000` · `20.000` → `$20.000` · `20.000,50` → `$20.000,50`. Si el valor es **ambiguo** (`Desde $8.000`), no se inventa un importe: se muestra el texto original y el pedido lo marca como **precio a consultar**. La interpretación vive en `js/precio.js` y la usan por igual el catálogo, el carrito y el panel.
- **`productos[].id`** (opcional, se genera solo): **identificador permanente** del producto. Lo usa el carrito para reconocerlo aunque el administrador cambie el nombre, el precio o la posición. Se asigna automáticamente (slug del título, con desempate) y **no se puede editar** desde el panel: se muestra como código de solo lectura.
- **`productos[].presentacion`** (opcional): formato, peso o tamaño («Bolsa de 15 kg», «Sizes M y L»). Aparece en la tarjeta del catálogo y en el pedido de WhatsApp.
- **`productos[].mensajeWhatsApp`**: campo **histórico**. Ya no se edita (el pedido usa un único mensaje general en `sitio.json → pedidos`) pero **el dato se conserva** en el JSON.
- **`categoriasProducto[]`** (en la sección de productos): la lista administrable de categorías del catálogo. Sus `id` alimentan los filtros de la web y las casillas «Categorías de producto» de cada producto.
- **`slides[].ancho` / `alto`**, **`tarjetas[].ancho` / `alto`**, **`imagenAncho` / `imagenAlto`**: opcionales. Ayudan a reservar el espacio de la imagen y evitar saltos de layout. El CSS fija la geometría con `aspect-ratio` + `object-fit`, así que **ocultarlos o dejarlos vacíos no deforma las imágenes**.
- **`slides[].srcset` / `sizes`**: opcionales, para servir la variante `-900` en pantallas chicas. En el panel figuran como campos ocultos.
- **`slides[].prioridad`**: reservado para marcar la primera foto como carga prioritaria.

**Regla general:** cualquier campo de texto vacío (`""`) **no se muestra**; los botones y tarjetas asociados se ocultan automáticamente para no enlazar a destinos vacíos. Las imágenes se guardan en `assets/img/`.

---

## Panel visual de administración

`/admin/editor.html` es un **editor tipo constructor de páginas** hecho a medida, sin frameworks: lista de secciones + vista previa en vivo del sitio (un `iframe` del sitio real) + edición **directa sobre la vista previa**.

### Qué se puede hacer

| Acción | Cómo |
|---|---|
| Editar cualquier texto | Clic sobre el texto en la vista previa (títulos, párrafos, botones, menú, pie, viñetas, productos) y escribir encima. También en el modo «Editar» con formularios |
| Cambiar una imagen | Clic sobre la foto en la vista previa → galería del repo o subir una nueva |
| Subir imágenes | Pestaña «Subir desde la PC»: se pueden elegir **varias fotos de una vez**; cada una pasa por el editor de recorte (con el contador «Imagen N de M») y al terminar se aplican **todas juntas**. El canvas optimiza (JPEG 82 %, máx. 1600 px + variante `-900` cuando el campo la usa; el logo mantiene PNG). Va al repo en **un solo commit por imagen** (Git Data API). En modo local se escribe en `assets/img/` de la carpeta |
| Elegir varias imágenes de una vez | En la galería se tocan las fotos (✓) y se confirma con el contador + botón junto a «Subir desde la PC»: cada una pasa por el **editor de recorte** (proporción, zoom 25–400 %, arrastre) una por una y al terminar **se agregan todas**: en un producto, **todas quedan como fotos suyas**; en el carrusel o las tarjetas de categoría, cada una es un ítem nuevo de la lista |
| Editar una foto ya subida | En la ventana de producto, el **lápiz ✎** abre el editor de recorte con la foto existente (antes solo desplegaba datos; esos están ahora en **«···»**) |
| Agregar / quitar / reordenar secciones | Lista de la izquierda: drag & drop, ↑ ↓, ocultar (ojo), duplicar, eliminar, «+ Agregar sección» |
| Agregar / quitar / reordenar productos | En **Editar → Productos**, el botón **«Agregar producto»** está en la barra de filtros, después de «Sin foto». Para quitar o reordenar, se abre la ficha del producto y se usa **«Quitar producto»** o ↑ ↓; también funciona la insignia ✕ de la vista previa |
| Ver y filtrar el catálogo | En **Editar → Productos**: resumen del catálogo, búsqueda, filtros rápidos combinables y fichas visuales con foto, precio, destacado y etiquetas. Al editar precio, título, destacado o fotos, el tablero y sus filtros se actualizan al instante |
| Probar el carrito sin tocar el público | Botón **«Probar carrito»** de la barra superior: abre un simulador con el borrador actual, permite cantidades, quitar, vaciar y ver el mensaje de WhatsApp. Vive solo en memoria, se reinicia al cerrar y **no lee ni escribe `BQ_CARRITO`** |
| Clasificar productos | En la ventanita de cada producto: **«Para qué mascotas»** (Perros / Gatos, con botón «Todos») y **«Categorías de producto»** (Alimentos, Descanso, Transporte, Accesorios, Juguetes… con botón «Ninguna»). Ambas se eligen con casillas y un producto puede llevar varias |
| Administrar las categorías del catálogo | En la sección **Productos** (modo «Editar») está el bloque **«Categorías de producto»** como píldoras —las mismas que ve la gente debajo del buscador—: «+ Nueva categoría», renombrar escribiendo en la píldora, reordenar con ↑ ↓ que aparecen al pasar el mouse, borrar con ✕. Al borrar una categoría, los productos que la usaban la pierden; al renombrarla no se rompe nada |
| Destacar productos | Interruptor **«Destacado (se muestra arriba de todo)»** por producto (fila completa, alineado): los destacados salen primero en la grilla, con aro de color y etiqueta «Destacado» |
| Fotos de productos y carrusel | Agregar, quitar, reordenar y reemplazar fotos por producto y por slide del carrusel. En la ventana de producto, los campos siempre van en el mismo orden (categorías y destacado antes que las fotos) |
| Datos del local | Pestaña «Datos del local»: WhatsApp, dirección, horarios, redes, menú, pie (edita `data/sitio.json`). Las **redes sociales también se editan en el modo «Editar»** de la sección Contacto, sin cambiar de pestaña |
| Mensaje general de los pedidos | Pestaña «Datos del local» → bloque **«Mensaje general de pedidos por WhatsApp»**: mensaje inicial y mensaje de cierre (opcional), con **vista previa en vivo** del pedido (se actualiza mientras se escribe). Es el texto con el que se abre el pedido del carrito. Edita `data/sitio.json → pedidos` |
| Presentación e identificador del producto | En la ventanita del producto: **«Presentación (opcional)»** (formato, peso, tamaño) y el **identificador permanente**, que se muestra como código de solo lectura (no se puede editar: el carrito lo usa para reconocer el producto) |
| Volver atrás | **Deshacer/rehacer** tipo Word: flechas ↶ ↷ en la barra superior, `Ctrl+Z` / `Ctrl+Y` (también con el foco en la vista previa). Historial de hasta 60 pasos |
| Recuperar algo ya publicado | **Historial de versiones** (ícono de reloj): lista las últimas versiones publicadas de cada archivo con fecha y mensaje; «Restaurar» carga la versión **como borrador** para revisarla en la vista previa — nada se publica solo y la restauración es deshacible |
| Copias de seguridad | Ícono de copias: copias locales del contenido en el navegador (hasta 15). Se guarda una **automática antes de cada publicación**; también manuales, **descargables a un archivo** y se pueden **subir desde archivo**. Restaurar carga como borrador |
| Campos avanzados | Todo lo que antes hacía el panel antiguo, integrado: `id`/anclas (con advertencia), `srcset`/`sizes`/medidas/prioridad en cajas plegables |
| SEO | En «Datos del local», bloque **SEO** con título y descripción (con pistas de longitud). JSON-LD con URLs absolutas, horarios leídos de los datos, `url`, `logo`, `priceRange` |
| Administrar las historias de clientes | Pestaña **«Clientes»**: la lista muestra cada historia como una fila (foto, nombre, mascota, fecha y una sola insignia que dice **«Se publica»** o **«No se publica»**). En **«Agregar historia»** o **«Editar»** se abre la ventana de edición: **foto y su texto alternativo** juntos, **datos** (nombre, mascota, tipo y **fecha**, con selector nativo), **testimonio**, **productos comprados** del catálogo y **publicación** (estado, consentimiento con fecha y origen, visible, destacada). El **pie de la ventana** avisa en vivo qué falta para publicar |
| Publicar | Botón «Publicar cambios» → 1 commit por archivo que haya cambiado (portada, datos del local y/o clientes). En ~1 min está en la web |
| Ayuda integrada | Botón **«?»** en la barra superior: guía corta y clara de todo el panel (textos, fotos, productos, publicar, deshacer, sesión) |

**Modelo de datos del editor:** los cambios viven como **borrador** en el navegador (borrador automático en `localStorage`, se recupera al volver a entrar) hasta «Publicar cambios» o «Descartar». La **única excepción** es la subida de imágenes nuevas, que se commitea en el momento (una imagen en borrador no tiene sentido). Si el archivo cambió en GitHub mientras editabas (p. ej. desde Sveltia), al publicar se detecta el conflicto y se ofrece recargar o quedarse con el borrador. **Los borradores viejos se migran solos al abrir el panel** (`migrarDatos()`): un borrador anterior a las categorías recupera el bloque y las casillas en vez de ocultarlas, y queda marcado como borrador para revisarlo antes de publicar. En **modo local**, «Guardar en esta carpeta» escribe `data/*.json` en disco y la web local refleja los cambios al recargar.

### El catálogo: categorías, filtros y destacados

La sección **Productos** de la web es un catálogo con **dos grupos de filtros** (mascota y categoría de producto), **buscador**, **contador de resultados** y **estado vacío**. Todo sale del modelo, así que el panel manda y la web se arma sola:

| Dato | Dónde se edita | Qué hace |
|---|---|---|
| `categorias.tarjetas[]` (id + título) | Sección **Categorías**: cada tarjeta es una mascota (Perros, Gatos…) | Sus `id` alimentan el filtro de mascota y las casillas «Para qué mascotas» de cada producto |
| `categoriasProducto[]` (id + título) | Sección **Productos** → bloque «Categorías de producto» | Sus `id` alimentan el filtro de categoría de producto y las casillas «Categorías de producto» de cada producto |
| `producto.mascotas[]` | Ventanita del producto → «Para qué mascotas» | A qué mascotas aplica el producto (vacío = todas) |
| `producto.categorias[]` | Ventanita del producto → «Categorías de producto» | Categorías del producto (puede tener varias) |
| `producto.destacado` | Ventanita del producto → «Destacado» | Sale primero en la grilla, con aro y etiqueta |
| `producto.precio` | Ventanita del producto → «Precio (opcional)» | Número → se formatea (`12000` → `$12.000`); texto → se muestra tal cual («Consultar») |

**Cómo se agrupan los productos:** una categoría **no** contiene productos: es una **etiqueta** que se le pone a cada producto. Si el negocio sube tres marcas de alimento, son tres productos independientes y los tres llevan la etiqueta «Alimentos»; el filtro «Alimentos» de la web los muestra juntos sin tocar nada más.

**Reglas de combinación de filtros:** entre grupos va **Y** (mascota **y** categoría) y dentro de un grupo va **O** (perros **o** gatos). «Todos» / «Todas» = ese grupo no filtra.

**Detalles de implementación:**
- Las tarjetas de la sección Categorías llevan un `id` estable (`perros`, `gatos`). Si el cliente renombra una tarjeta y ningún producto la usa, el `id` se rehace solo; si ya hay productos apuntando a él, se respeta para no romper los filtros.
- La web ordena los destacados primero, pero cada tarjeta conserva su índice real (`data-producto`) para que la edición directa en la vista previa del panel siga editando el producto correcto aunque cambie el orden.
- La selección múltiple del panel es un **widget de píldoras** (`opciones-multiple`) que lee sus opciones del modelo; si no hay tarjetas de categorías, avisa en vez de fallar.

### El carrito de pedidos

La web tiene un **carrito** (botón de canasto en el header, con contador). Cada producto tiene un botón **«Agregar al carrito»**; el pedido se arma en un panel lateral (escritorio) o en una hoja inferior (móvil) y se envía con **un solo botón global** a WhatsApp.

| Dato | Dónde se edita | Qué hace |
|---|---|---|
| `productos[].id` | Se genera solo (panel: ventanita del producto, solo lectura) | Identidad permanente del producto: el carrito lo reconoce aunque le cambien el nombre, el precio o la posición |
| `productos[].presentacion` | Ventanita del producto | Formato/peso/tamaño: sale en la tarjeta y en el pedido |
| `sitio.json → pedidos.mensajeIntro` | «Datos del local» → bloque de pedidos | Texto con el que se abre el pedido en WhatsApp |
| `sitio.json → pedidos.mensajeCierre` | Ídem (opcional) | Cierre del pedido («¿Me confirmás disponibilidad…?») |
| `negocio.whatsapp` | «Datos del local» | **Única fuente** del número de WhatsApp (no se duplica en ningún lado) |

**Reglas del pedido (implementadas, no opcionales):**

- El carrito se guarda en `localStorage` (clave `BQ_CARRITO`, estructura versionada) → **sobrevive a recargar y a cerrar el navegador**; dos pestañas abiertas se sincronizan solas.
- El precio **nunca** se toma del almacenamiento: se compara con el catálogo actual. Si cambió, se avisa (valor anterior → actual) y **hay que confirmar** antes de enviar.
- Un producto que ya no existe se marca **«No disponible»** y **no entra al pedido**.
- Un producto **sin precio** se puede agregar: conserva el texto original (por ejemplo, «Desde $8.000») o indica «Precio a consultar». El **total suma los importes conocidos** y, debajo, se aclara cuántos quedan por confirmar; si no hay ningún importe conocido, muestra **«A confirmar»** en lugar de `$0`. El mensaje de WhatsApp lleva la misma aclaración.
- El pedido **nunca se recorta**: si es largo se avisa y se ofrece **«Copiar el pedido»** para pegarlo en el chat.
- **Abrir WhatsApp no vacía el carrito**: el comprador decide cuándo vaciarlo.
- Los CTA de WhatsApp del header, hero, pie y botón flotante siguen siendo **consulta general** (no cambian).
- El total tiene una jerarquía sobria y profesional: etiqueta en versalitas, regla negra e importe en Inter 700 con cifras tabulares. Las filas usan separadores y los controles y acciones tienen superficies claras, sin cajas ni adornos innecesarios.
- El panel del pedido es una ventana modal por encima del encabezado. Al abrirlo, el **botón flotante de WhatsApp se oculta de inmediato** para que no tape «Vaciar pedido» ni «Cerrar».
- En móvil, las acciones principales tienen **44 px** de alto, los controles de cantidad **42 px** y los campos de texto/número usan **16 px** para que iOS no haga zoom.

#### Simulador del panel

El botón **«Probar carrito»** de la barra superior abre una ventana independiente con los productos y los mensajes del **borrador actual**. Permite agregar, cambiar cantidades, quitar, vaciar, copiar el mensaje y abrir WhatsApp sin que la prueba se mezcle con el carrito público.

- El simulador **no usa `localStorage` ni `sessionStorage`** y **no toca la clave `BQ_CARRITO`**.
- El pedido de prueba vive únicamente en memoria y se reinicia por completo al cerrar la ventana (X, Escape o clic afuera).
- Si cambia el borrador mientras la prueba está abierta, el simulador sigue el catálogo actual; deshacer, rehacer, restaurar una versión o una copia también lo actualizan.
- Respeta el cierre opcional del mensaje general: un valor vacío se conserva vacío, igual que en el carrito público.

### La sección «Nuestros clientes»

Es una **subpágina propia** (`/clientes/`), para no alargar el scroll de la portada. Vive en `data/clientes.json` (documento independiente del contenido de la portada) y se administra desde la pestaña **«Clientes»** del panel.

**No es una grilla de productos:** es un **recorrido vertical en zigzag**. Una línea continua conecta las historias, **alternadas a izquierda y derecha**, y se dibuja progresivamente mientras se lee la página (la más antigua arriba y la más reciente abajo). El SVG **no tiene `viewBox` fijo**: se dimensiona con el contenido real medido en cada recálculo, y las anclas salen del bloque de la foto de cada tarjeta, así que funciona con 2, 4, 10 o 20 historias sin posiciones programadas. No hay filtros ni botón de «compartir»: la sección crece sola a medida que el negocio carga historias. Detalle técnico completo en `guias/RECORRIDO-CLIENTES.md`.

**Reglas de publicación (obligatorias y defendidas en el código):** una historia se muestra en la web **solo si** está `aprobada` **y** `visible` **y** tiene `consentimiento: true` **y** tiene foto **y** tiene texto alternativo. Si falta algo, no se publica y el panel lo avisa con el motivo exacto («Falta el consentimiento para publicar», «La historia está oculta», «La historia todavía no está aprobada»).

| Dato | Dónde se edita | Qué hace |
|---|---|---|
| `nombre`, `mascota`, `tipoMascota` | Pestaña «Clientes» → historia | Identificación en la tarjeta y en el visor; `tipoMascota` (`perro`/`gato`) se muestra como etiqueta |
| `foto` + `alt` | Pestaña «Clientes» (galería `BQMedia`) | La foto de la historia y su **texto alternativo** (obligatorio: sin `alt` no se publica) |
| `testimonio` | Pestaña «Clientes» → historia | Frase opcional que se muestra en la tarjeta y en el visor |
| `productos[]` | Pestaña «Clientes» → historia (píldoras del catálogo) | Productos que compró la persona: se guardan `id` + copia del `titulo` |
| `consentimiento`, `fechaConsentimiento`, `origenConsentimiento` | Pestaña «Clientes» → historia | **Condición real de publicación**, con trazabilidad de fecha y origen |
| `estado`, `visible`, `destacada` | Pestaña «Clientes» → historia | `aprobada`/`pendiente`, publicación y posición destacada |
| `fecha` | Pestaña «Clientes» → historia → «Fecha de la historia» | **Ordena la trayectoria** (la más antigua arriba). Por defecto es la fecha de carga |
| `pagina` (eyebrow, título, intro) | `data/clientes.json` → bloque `pagina` | Textos de la subpágina |

**Cómo se ve en la web:**

- **Subpágina `/clientes/`**: recorrido con la línea que se dibuja al hacer scroll. Las historias impares llevan la foto en **arco** (4:5) y las pares en **disco** con el texto al costado; cada una muestra fecha y tipo, nombre, mascota, testimonio (si lo hay) y productos. La foto o la tarjeta abren el **visor** con la historia completa, navegable con teclado (**← → Esc**) y con el foco devuelto al cerrar. Paginación de 12 por página («Ver más historias»). En pantallas chicas el recorrido pasa a una sola columna con el canal de la curva a la izquierda.
- **Menú:** el enlace «Clientes» se oculta en la cabecera y en el pie mientras no haya al menos una historia publicable; no se borra de `data/sitio.json` y vuelve solo cuando el panel publica la primera.
- **Portada**: franja compacta que es un **mini recorrido** con la misma tarjeta y el mismo motor, con hasta **3 historias** y el CTA «Ver todas las historias →». Toda la tarjeta lleva a `/clientes/`. **Si no hay historias publicables, la franja no se dibuja** (no queda un bloque vacío).
- **Estado vacío**: la subpágina avisa «Todavía no hay historias publicadas. Volvé pronto.» y el panel muestra «Todavía no hay historias cargadas». En el repo, `data/clientes.json` se publica con `historias: []` (las 4 historias de prueba del desarrollo no se publican; respaldo local en `_backup/clientes-prueba-2026-12-19.json`).
- Todo respeta `prefers-reduced-motion`, no genera scroll horizontal desde **320 px** y los textos se insertan con `textContent` (nunca HTML crudo).

### Piezas

| Pieza | Rol |
|---|---|
| `js/cliente-tarjeta.js` | **Render compartido** de la tarjeta de historia (`BQTarjetaCliente`): lo usan `/clientes/`, la franja de la portada y el panel, así no pueden divergir |
| `js/cliente-senda.js` | **Motor del camino** (`BQSendaCliente`): mide las tarjetas, arma la curva Bézier, escribe el `viewBox` con las dimensiones reales y dibuja el trazo con el scroll; recalcula con dimensiones, imágenes y fuentes |
| `js/clientes-portada.js` | Monta el mini recorrido de la home, lo re-monta si la portada se repinta y lleva el clic a `/clientes/` |
| `admin/editor.html` + `editor.css` | Shell del panel: login, carga, topbar, pestañas, lista, vista previa, modales |
| `admin/editor.js` | Estado, API de GitHub, lista de secciones, borradores, publicación |
| `admin/editor-form.js` | Constructor de formularios a partir del JSON (reglas por campo, listas, items) + tablero visual de productos |
| `admin/editor-carrito.js` | Simulador de carrito del panel: usa solo el borrador y memoria temporal, sin tocar `BQ_CARRITO` |
| `admin/editor-clientes.js` | Pestaña «Clientes»: alta/edición/borrado de historias, estado, visibilidad, destacada, consentimiento y productos del catálogo (`window.BQClientes`). La lista imita la trayectoria de la web (una fila por historia, con foto, fecha y estado); la ventana de edición tiene cabecera fija, cuerpo en dos columnas (la historia a la izquierda, la publicación a la derecha) y **pie fijo** que dice en vivo si la historia se publica o qué falta |
| `admin/editor-inline.js` | Edición in situ en la vista previa: marca los textos editables, contenteditable, reconstruye `**negritas**` del hero, controla clic/foco/Escape |
| `admin/editor-media.js` | Selector de imágenes: galería (API) + subida optimizada con canvas |
| `tools/worker-editor.js` | Bundle real del Worker de Cloudflare con OAuth heredado, modo `provider=password`, el parche del `401` para mostrar un mensaje y, en local desde 2026-12-19, defensa de login (3 intentos fallidos por minuto por IP → `429` con `Retry-After`) y cabeceras `no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` y `frame-ancestors 'none'` en las respuestas de auth. Usa solo nombres de variables de `env`; **no contiene secretos**. El original está respaldado en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js` |
| Cloudflare Worker `sveltia-cms-auth` | Gestiona el login con usuario/contraseña del editor y conserva el flujo OAuth de Sveltia. El modo `client=editor` redirige al panel con el token en el fragmento (`#`), que nunca viaja al servidor |
| Secreto `GITHUB_TOKEN` | Vive solo en Cloudflare; el cliente no necesita cuenta de GitHub para usar el panel |

### Flujo de login (panel visual)

1. En `/admin/editor.html`, clic en **«Entrar con usuario y contraseña»**.
2. Se navega (misma pestaña) al Worker con `provider=password`, `site_id=<dominio>`, `client=editor` y `redirect=<URL del panel>`.
3. El Worker valida el dominio contra `ALLOWED_DOMAINS` y compara usuario/contraseña con los secretos `ADMIN_USER`/`ADMIN_PASS` (acumulador de diferencias; puede salir temprano si las longitudes no coinciden).
4. Si coinciden, el Worker entrega el token de GitHub que guarda como secreto `GITHUB_TOKEN` y **redirige al editor** con `#access_token=…`.
5. El editor guarda el token en `sessionStorage` (vive en esa pestaña; «Salir» lo borra) y opera contra la API de GitHub.

También hay un **respaldo con token personal** (avanzado) para el caso en que el login fallé.

> **Estado 2026-11-22:** el Worker publicado ya incluye el parche del login incorrecto: devuelve el formulario con **«Usuario o contraseña incorrectos. Probá de nuevo.»** preservando el contexto del reintento. El GET normal y el login correcto conservan el comportamiento anterior. (El modo local, abajo, no necesita este login.)
>
> **Estado 2026-12-19:** el bundle desplegado sigue siendo el del 2026-11-22. Los cambios locales de `tools/worker-editor.js` (límite de 3 intentos fallidos/min por IP en memoria y cabeceras de auth) **no están desplegados**; para aplicarlos hay que pegar el archivo y hacer Deploy en Cloudflare, con autorización. La regla definitiva de rate limiting (3 intentos/min por IP en el borde) y las cabeceras defensivas P2 del sitio se aplican en Cloudflare, no en el repo; quedan pendientes y las administra el CEO. Un push a `main` no despliega el Worker.
>
> **Cómo publicarlo sin romper nada:** pegar `tools/worker-editor.js` en *Cloudflare → Workers & Pages → `sveltia-cms-auth` → Edit code → Deploy*. Las variables y secretos (`ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN`, `ALLOWED_DOMAINS`) viven en *Settings → Variables*, **no en el código**, así que el Deploy las conserva sin tocar nada. Si se hiciera por API, hay que enviar `keep_bindings: ["plain_text","secret_text"]`. El historial de deployments permite volver atrás con un clic. **Nunca hay que compartir `ADMIN_USER`, `ADMIN_PASS` ni `GITHUB_TOKEN`**: no hacen falta para tocar el código.

### Modo local (sin login, sin GitHub)

En `localhost` / `127.0.0.1` el panel entra directo en **modo local**: lee `data/*.json` de la carpeta, muestra «Modo local (sin publicar)» y no usa el Worker ni GitHub. El botón pasa a **«Guardar en esta carpeta»** (escribe los JSON vía `POST /__local/guardar` del servidor local: `sitio.json`, `pagina.json` y `clientes.json`) y **la galería/subida de imágenes también es local** (`GET /__local/imagenes`, `POST /__local/subir-imagen` → `assets/img/`). La web local refleja todo al recargar. Publicar en internet sigue haciéndose desde el dominio publicado.

### Variables de entorno del Worker (Cloudflare → Production)

| Variable | Uso | ¿Secret? |
|---|---|---|
| `ADMIN_USER` | Usuario del login del panel | **Sí** |
| `ADMIN_PASS` | Contraseña del login del panel | **Sí** |
| `GITHUB_TOKEN` | Token de GitHub que el panel usa para publicar | **Sí** |
| `GITHUB_CLIENT_ID` | Client ID de la OAuth App de Sveltia | No |
| `GITHUB_CLIENT_SECRET` | Client Secret de la OAuth App de Sveltia | **Sí** |
| `ALLOWED_DOMAINS` | Dominios desde los que el Worker acepta volver al panel, separados por coma (por ejemplo, `laboutiquecatydog.com.ar, www.laboutiquecatydog.com.ar`). El patrón se aplica al *hostname*, sin puerto | No |

> Los nombres deben escribirse **exactos, en inglés y en mayúsculas**. Cloudflare suele traducir los nombres a español (p. ej. `ID_CLIENTE_GITHUB`) y entonces el Worker no los encuentra.
> El código a pegar en Cloudflare es `tools/worker-editor.js`: contiene la base desplegada más el parche del login incorrecto, el límite local de 3 intentos fallidos/min por IP y cabeceras defensivas de auth (desde 2026-12-19; **pendiente de desplegar**), y conserva el flujo OAuth de Sveltia. Antes de un Deploy se puede volver al original desde `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js`.

### Sobre Sveltia CMS (retirado)

El proyecto arrancó con **Sveltia CMS** en `/admin/` como primer panel. Todo lo que hacía quedó integrado en el editor visual (formularios completos + «Campos avanzados»), así que se retiró: `admin/index.html` ahora redirige al editor y `admin/config.yml` se eliminó. El Worker conserva el nombre histórico `sveltia-cms-auth` y su endpoint OAuth heredado, pero no hay un panel Sveltia activo: el acceso operativo es el editor visual con usuario y contraseña.

---

## Despliegue (GitHub Pages)

El sitio es 100 % estático y se publica como **sitio de usuario**: el repositorio `Estalingradocorp/laboutiquecatydog.github.io` se sirve desde la rama `main` (raíz), sin build.

- **URL publicada:** <https://laboutiquecatydog.com.ar/>
- URL anterior (redirige 301 al dominio propio): <https://laboutiquecatydog.github.io/>
- Repositorio: `https://github.com/Estalingradocorp/laboutiquecatydog.github.io`
- Configuración: **Settings → Pages → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`; **HTTPS activado**.
- **Dominio propio:** `laboutiquecatydog.com.ar` (registrado en NIC.ar **a nombre del desarrollador por ahora**, DNS en Cloudflare). GitHub Pages genera el archivo `CNAME` con el dominio personalizado; no hay que borrarlo ni editarlo. En Cloudflare, el ápex y `www` apuntan al origen de GitHub Pages y están proxied; Always Use HTTPS está activado.

Para actualizar, subí los cambios a `main` y Pages reconstruye automáticamente. Esto aplica también a los cambios que hace el panel: cada guardado es un commit y el sitio se republica.

> **Un push no toca la configuración del dominio ni de Cloudflare.** `CNAME` (el dominio propio) y `_config.yml` (las exclusiones de la publicación) son archivos del repo: mientras no se toquen, GitHub Pages sigue sirviendo el mismo dominio y la documentación interna sigue sin publicarse. Los **registros DNS, el SSL, el Worker y sus secretos viven en Cloudflare, fuera del repo**: no se modifican con un commit. Lo único que cambia es el **contenido** en las mismas URLs, con un build de ~1–3 min. Si algo sale mal, el rollback es *GitHub Pages → Deployments → Re-deploy* del commit anterior.

### ⚠️ Versionado de assets (importante al tocar CSS o JS)

Cloudflare y los navegadores **cachean los `.js` y `.css` hasta 4 horas** (`cache-control: max-age=14400`). Si se sube código nuevo sin cambiar la URL, los visitantes siguen viendo la versión anterior: el sitio queda con **datos nuevos y código viejo** (por ejemplo, los filtros del catálogo no aparecen aunque los datos estén bien).

Por eso los CSS/JS se referencian con un `?v=`:

```html
<link rel="stylesheet" href="css/styles.css?v=242e31de" />
<script src="js/render.js?v=242e31de"></script>
```

**Regla:** después de cambiar `css/styles.css`, `css/clientes.css`, cualquier archivo de `js/` o cualquier archivo de `admin/`, corré:

```bash
node tools/actualizar-version.js
```

Calcula un hash corto del contenido de esos archivos y reescribe el `?v=` en `index.html`, `clientes/index.html` y `admin/editor.html` (es idempotente: si nada cambió, no toca nada). **Commiteá esos HTML junto con el código nuevo.**

> Publicación del 2026-12-19: esta actualización publicó el árbol local con `?v=242e31de` en `index.html`, `clientes/index.html` y `admin/editor.html` (hash compartido). La publicación anterior —`main` en `f3f3f8a` (2026-12-07)— estaba en `?v=1cbf82d2`; la referencia previa a `?v=3a9f2dd7` era errónea (esa versión nunca estuvo en `main`). Al cambiar la URL, Cloudflare no puede servir el CSS/JS viejo cacheado. (La primera subida del 2026-12-19, commit `3e88b8d`, usó `?v=6195ef77`; como unas URLs nuevas quedaron cacheadas como 404 en Cloudflare durante la propagación de Pages, un commit de seguimiento pasó los assets a `?v=242e31de` y las URLs del logo a `?v=2`, sin tocar Cloudflare.)

> **Ajuste del 2026-12-22 (commit `896a900`):** solo cambia el texto de confirmación al publicar en `admin/editor.js`: «¿Publicar los cambios? La web se actualizará en menos de un minuto.» (antes mencionaba un commit en GitHub). `node tools/actualizar-version.js` → **`?v=5c38759b`** en `index.html`, `clientes/index.html` y `admin/editor.html`; sin otros cambios de código ni de datos. Deploy de Pages OK y verificado en producción (las 3 páginas con `?v=5c38759b`, 17 CSS/JS en 200 y el texto nuevo servido en `admin/editor.js`). Detalle en `guias/ESTADO-ACTUAL.md` §9.18 y `BITACORA.md`.

> **Publicación del 2026-12-21 (commit `b129b35`):** correcciones de login (clic temprano en el panel), ventana de edición de producto (foco/modales apilados, blob URLs y subidas) y errores de red (reintentos y mensajes claros) en el panel y en las lecturas de la portada y Clientes; `img-src` público con `blob:` para la vista previa. `node tools/actualizar-version.js` → **`?v=70ba09ae`** en `index.html`, `clientes/index.html` y `admin/editor.html`. Antes de publicar se integró `origin/main` (`f2b2662`, ediciones del panel: dirección «Bº El Tribuni», dos precios vaciados y `assets/img/transporte-2-421a6c.jpg`), se hizo push normal a `main` (nunca `--force`), se esperó el deploy de Pages y se verificó en producción: las 3 páginas y los 17 CSS/JS con `?v=70ba09ae` responden 200 (Cloudflare `HIT`/`MISS` según la consulta, sin 404 cacheados). No se tocaron Cloudflare, el Worker, `CNAME`, `_config.yml` ni `data/*.json` en esta tanda. Detalle en `guias/ESTADO-ACTUAL.md` §9.17 y `BITACORA.md`.

Los **datos** (`data/pagina.json`, `data/sitio.json`, `data/clientes.json`) no tienen este problema: `js/main.js` y `js/clientes.js` los piden con `cache: "no-store"`, así que el panel publica y el contenido se ve al instante.

---

## Imágenes

- Todo lo que se muestra está en `assets/img/`, ya **optimizado** (JPG + variantes `-900` para pantallas chicas).
- Las imágenes subidas desde el panel van directo a **`assets/img/`** (un commit por imagen, con `srcset`/medidas autogenerados).
- `assets/img/og-image.jpg` (1200×630): imagen dedicada para previews de WhatsApp/redes (Open Graph / Twitter Cards).
- Las **versiones originales de alta resolución** no forman parte del repositorio ni se publican; el repositorio conserva las imágenes optimizadas que usa el sitio.
- Las imágenes de las tarjetas de categorías —`assets/img/seccion-perros.jpg` y `assets/img/seccion-gatos.jpg`— son **copias optimizadas** de los materiales originales.
- Logo vigente: `assets/img/logo-b00865.png` (300×300, blanco/negro con corazón rojo; reemplaza a `logo-marca.png`, la escena navideña 600×600 que ya no se referencia). Favicon en SVG (`assets/img/favicon.svg`); icono para iOS `assets/img/apple-touch-icon.png` (180×180, regenerado desde el logo vigente el 2026-12-19); `manifest.json` declara ambos (300×300 y 180×180).

---

## SEO y accesibilidad

**Metadatos y posicionamiento:**
- `robots.txt` (excluye `/admin/` y archivos internos) y **`sitemap.xml`** en la raíz — este es el que se envía en Search Console para pedir la indexación.
- Título y descripción **editables desde el panel** (bloque `seo` en `data/sitio.json`, con pistas de longitud: título ≤ 60, descripción ≤ 155 caracteres) y aplicados en vivo por `updateSEO()`.
- **Datos estructurados** JSON-LD de tipo `PetStore` regenerados con los datos reales: URLs absolutas, `url`, `logo`, `image`, `priceRange`, `@id`, **horarios leídos de `negocio.hours`** (no hardcodeados), dirección, geolocalización (`geo` + `hasMap`) y `sameAs` con las redes.
- Open Graph y Twitter Cards con `og-image.jpg` dedicada.
- Textos del contenido con intención local (Salta) en título, descripción, portada, contacto y pie.

**Accesibilidad:**
- `<html lang="es">`, encabezados jerárquicos, `alt` descriptivos, navegación con `aria-label`, botones con `aria-expanded`/`aria-controls`, y foco visible.
- Colores con contraste sobre fondos claros; el sitio es responsive (móvil/tablet/desktop) y respeta `prefers-reduced-motion`.

**Pendiente de SEO (fuera del código):** verificar en **Google Search Console** (enviar el sitemap y pedir indexación) y crear/reclamar la ficha de **Google Business Profile** — el factor #1 para búsquedas locales como "pet shop cerca mío". Guías paso a paso cuando el cliente esté listo.

---

## Seguridad

Auditoría completa (24/10/2026, 3/11/2026 y **8/11/2026** con pruebas de exploit simulado) — ver el informe detallado en **`guias/INFORME-SEGURIDAD.md`**. Síntesis:

- **XSS por contenido**: todos los textos del JSON se escapan al renderizar; los enlaces editables se sanitizan (`hrefSeguro`: solo `#`, rutas internas, `https:`, `mailto:`, `tel:` — `javascript:` queda en `#`). Probado con batería de 25+ payloads en todos los campos: 0 ejecuciones.
- **CSP activa** en sitio y panel (meta tag): bloquea scripts inline/externos no autorizados manteniendo todo funcional (verificado: 0 violaciones en consola).
- **Token de sesión**: el Worker lo entrega después de validar usuario y contraseña; el editor lo conserva solo en `sessionStorage`, lo limpia de la URL y lo envía exclusivamente a `api.github.com`.
- **Servidor local**: blindado contra path traversal (10 variantes probadas, todas 403) + `nosniff`; solo escucha en 127.0.0.1.
- **Login**: el panel publicado entra con **usuario y contraseña validados en el Worker** (`ADMIN_USER`/`ADMIN_PASS` como secretos cifrados de Cloudflare). El usuario escribe esos datos en el formulario del navegador y se envían por HTTPS al Worker para validarlos; la aplicación no los guarda, no los expone en el sitio público y no hay valores reales en el repositorio. La comparación usa un acumulador de diferencias y sale temprano si las longitudes no coinciden. El token de GitHub vive como secreto `GITHUB_TOKEN` y se entrega únicamente en el fragmento `#`, que no vuelve a enviarse al servidor. El dominio de origen se valida contra `ALLOWED_DOMAINS`. La copia real del Worker ya está en el repo y no contiene valores de secretos.
- **Flujo OAuth conservado sin cambios**: el bundle real capturado mantiene el comportamiento OAuth histórico (`repo,user` como alcance predeterminado y soporte para un `scope` solicitado y validado). El panel principal no usa ese flujo: entra con usuario y contraseña. Sveltia está retirado, por lo que no hay una configuración activa que solicite el alcance OAuth.
- **Repositorio público**: el código, los textos y el historial **son públicos** (GitHub Pages en plan gratuito lo exige). Lo protegido es **quién puede publicar**: el panel exige un login autorizado y el token de publicación solo se usa contra `api.github.com`.
- **Documentación interna oculta**: bitácora, README, guías, código del Worker y scripts `.cmd` están excluidos de la publicación (`_config.yml`) y bloqueados en `robots.txt` → responden **404** en producción.
- Recomendación para el cliente: **2FA en la cuenta de GitHub** (la única llave del negocio).

---

## Problemas conocidos

Estado honesto de lo que está funcionando y lo que no. El detalle completo, con el plan de arreglo, está en **`guias/ESTADO-ACTUAL.md`** (informe para revisión del CEO).

| Problema | Qué pasa | Impacto | Estado / qué hacer |
|---|---|---|---|
| **Borrador viejo en el navegador** | El panel recuperaba el borrador local (`localStorage`) **tal cual**, sin adaptarlo al formato actual: con un borrador anterior a las categorías, **no aparecía el bloque «Categorías de producto»** (y publicar desde ahí pisaba el catálogo nuevo sin aviso) | Alto | **Resuelto el 2026-11-08**: `migrarDatos()` adapta borradores, versiones y copias al abrir el panel; queda marcado como borrador para revisar antes de publicar |
| **Login del Worker en blanco** | Si las credenciales no coinciden, el Worker publicado devolvía `401` con cuerpo vacío → **página en blanco** sin mensaje | Medio | **Resuelto y desplegado el 2026-11-22**: `tools/worker-editor.js` devuelve el formulario con un mensaje claro; el GET normal y el login correcto conservan el comportamiento anterior |
| **Código real del Worker capturado** | `tools/worker-editor.js` ya contiene el bundle desplegado con `provider=password`; el original está preservado en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js` | — | **Resuelto en el repo**: no hay valores de secretos, solo nombres de variables |
| **Caché de Cloudflare** | Los `.js`/`.css` se cachean 4 h: con código viejo y datos nuevos la web «no cambia» | Medio | **Mitigado** con `?v=<hash>` (ver la sección «Versionado de assets») |
| **CSRF local (resuelto)** | Los endpoints `/__local/*` del servidor local aceptaban `POST` sin validar origen ni tipo: cualquier web visitada podía escribir archivos mientras corre `preview.cmd` (y subir SVG con script) | Medio | **Resuelto el 2026-11-08**: se exige origen local + `Content-Type: application/json`, y `svg` ya no se sube. Detalle en `guias/INFORME-SEGURIDAD.md` |
| **XSS vía `empresaUrl` (resuelto)** | La huella legal del pie usaba solo escape de comillas, sin validar el esquema: un `javascript:…` en ese dato ejecutaba script al hacer clic | Medio | **Resuelto el 2026-11-08**: ahora usa `hrefSeguro()` como el resto de las URL |
| **Tanda del 2026-11-18/22** | El carrito de pedidos, el buscador nuevo, el panel moderno y las correcciones de precio/accesibilidad/preview quedaron en local y **nunca estaban en `main`** (hasta el 2026-12-07 el remoto estaba en `f3f3f8a` / `?v=1cbf82d2`) | Medio | **Publicado en la actualización del 2026-12-19** junto con el trabajo local posterior (`?v=242e31de`); la publicación en GitHub Pages no modifica el Worker ni los secretos de Cloudflare |
| **Precios opcionales** | El precio de un producto es **opcional**: el carrito conserva el texto original o muestra «Precio a consultar» y **suma solo importes conocidos**, aclarando abajo cuántos quedan por confirmar; si no hay ninguno, dice «A confirmar». Hoy hay 3 productos con precio y 4 a consultar (de 7) | — | **Informativo**: es el comportamiento pedido, no un defecto. El cliente carga los precios cuando quiere; nunca se inventa un importe |
| **Caché del navegador** | El HTML se cachea 10 min | Bajo | Normal: un **Ctrl+F5** alcanza |
| **Sin analítica de visitas** | Cloudflare Web Analytics está apagado a propósito (su beacon no carga por la CSP y el aviso de privacidad declara que no hay cookies ni analítica) | Bajo | Decisión coherente con el aviso. Si se quiere medir tráfico, hay que elegir entre un medidor sin cookies o actualizar aviso + CSP |
| **Resolución de `assets/img/local.jpg`** (449×660) | Puede verse baja como fondo | Bajo | Pendiente del próximo pase de fotos |
| **Encuadre de las fotos de producto** | Recortados los bordes blancos de 4 fotos el 2026-12-19 (`alimento-2-30da39-d1bdce.jpg`, `camas-1-42b6ca.jpg`, `camas-2-a282b3-88cce4.jpg` y `d-nq-np-2x-946176-mlu118221925922-102026-620f19.jpg`; medidas actualizadas en `data/pagina.json`). Queda una revisión visual fina y la resolución de `local.jpg` | Bajo | Parcialmente resuelto; sin bordes blancos en las fotos de producto |

---

## Detalles técnicos

- **Sin frameworks ni dependencias** (solo Google Fonts por CDN): sin `node_modules`, sin build, sin sorpresas al desplegar.
- **JavaScript ES5 estricto** (`var`, funciones, sin flechas ni *template literals*) dentro de IIFEs con `"use strict"`.
- **Escapado de seguridad** en `js/render.js`: los textos se escapan (`&`, `<`, `>`; comillas en atributos). El cliente **nunca** inyecta HTML crudo; solo `**negrita**` y `*cursiva*` generan marcado, y únicamente en el título del hero.
- **Render por strings**: `js/render.js` concatena HTML en lugar de usar plantillas, para no añadir dependencias.
- **`js/config.js` ya no se usa**: los datos se migraron a `data/*.json`. El archivo se conserva como referencia.

---

## Estado del proyecto

Sitio publicado en GitHub Pages con el contenido en JSON. **Todo el rediseño de la landing y el panel visual (W1–W5) están en producción**, y el 3/11/2026 se publicó una auditoría de seguridad/UX con sus correcciones (commit `1006ac6`). Hasta el 2026-12-07, `main` (`f3f3f8a`) servía los assets en `?v=1cbf82d2`, con el logo anterior (`assets/img/logo.png`) y **sin carrito, sin `data/clientes.json` y sin `/clientes/`** (esta última respondía 404).

> **Actualización 2026-12-19 (esta publicación):** se sube todo el trabajo que estaba en local con assets en `?v=242e31de`: la tanda del **2026-11-18/22** (carrito de pedidos, buscador nuevo, panel moderno y correcciones de precio/accesibilidad, que nunca había llegado a `main`), la subpágina `/clientes/` con su recorrido (en estado vacío: `historias: []`), el logo definitivo `logo-b00865.png` (300×300), «Datos del local» y las secciones de la portada por tareas, «Editar → Productos» con el mismo lenguaje de bloques, la reconciliación de `data/pagina.json` con `origin/main`, los ajustes previos a publicar (hero «Todo para ellos.», «Clientes» oculto sin historias publicables, fotos del modal corregidas, bordes blancos recortados) y el Worker local con rate limit de 3/min y cabeceras de auth. **El push no despliega el Worker**: el bundle activo sigue siendo el del 2026-11-22. Detalle en `guias/ESTADO-ACTUAL.md` §§9.13–9.16.

> **Informe de estado para revisión:** `guias/ESTADO-ACTUAL.md` — qué es el proyecto, cómo está hecho, cómo funciona, **qué se verificó** (con los números de las pruebas), **problemas conocidos** y pendientes por área. Es el documento para leer antes de la entrega.

| Etapa | Cambio | Estado |
|---|---|---|
| Portada / responsive / CSS | Hero en dos columnas, ajustes móviles, tokens de diseño | Publicado |
| **G1 — contenido a JSON** | Todo el contenido pasó a `data/*.json` con `js/render.js` (verificado A/B) | Publicado |
| **G2 — panel Sveltia** | `/admin/` con login GitHub vía Cloudflare Worker; campos de texto opcionales (`required: false`) | Publicado |
| **G3 — rediseño estético** | Typewriter del título (con watchdog), reveal escalonado, barra de progreso, SEO dinámico desde JSON, sección de productos rediseñada | Publicado |
| **W1 — editor visual** | Login, lista de secciones (reordenar/ocultar/duplicar/eliminar/agregar), vista previa, publicación por commits; Worker extendido (`client=editor`) | Publicado + Worker desplegado |
| **W2 — textos y datos** | Formularios por campo + pestaña «Datos del local» (`sitio.json`), publicación de ambos archivos | Publicado |
| **W2.5 — edición en la vista** | Edición in situ sobre la vista previa (`contenteditable`), re-render con los datos del editor, flag `oculto` respetado por el render | Publicado |
| **W3 — imágenes** | Galería del repo + subida optimizada (1600/900, JPEG 82 %), alta/baja/reorden de productos y fotos, cambio de logo | Publicado |
| **W4a — catálogo y control** | Paginación automática del catálogo (6 por página, filtros coordinados), quitar producto desde la vista previa | Publicado |
| **W4b — deshacer y conflictos** | Deshacer/rehacer (historial de instantáneas, `Ctrl+Z`/`Ctrl+Y` + botones), chip que refleja la diferencia real con lo publicado, chequeo de conflictos pre-publicación (SHA en GitHub vs. local) con opciones claras | Publicado |
| **W4c — seguridad total** | Flechas tipo Word (íconos ↶ ↷), atajos activos también dentro de la vista previa, e **Historial de versiones**: restaurar versiones publicadas desde el historial de commits (carga como borrador, deshacible) | Publicado |
| **W5a — SEO/GEO técnico** | `robots.txt` + `sitemap.xml`, bloque **`seo`** editable desde el panel (título/descripción con pistas), JSON-LD con URLs absolutas + `url`/`logo`/`priceRange`/`@id` + **horarios leídos de los datos**, `og-image.jpg` 1200×630, textos con intención local (Salta) | Publicado |
| **W5b — editor único** | **Sveltia retirado**: todo integrado en el editor visual (campos avanzados plegables, `id` editable con advertencia); `/admin/` redirige al editor; `config.yml` eliminado | Publicado |
| **W5c — copias + robustez** | **Copias de seguridad** en el navegador (auto antes de publicar, manuales, descargar/subir archivo, restaurar como borrador); la vista previa refleja reordenar/ocultar/agregar en vivo; `.gitignore` con `graphify-out/` | Publicado |
| **W5d — cierre** | Push general a producción, smoke test, guías de Search Console + Google Business Profile, guía del cliente | Publicado |
| **Auditoría 2026-11-03** | Seguridad (documentación interna ocultada), estabilidad (5 bugs del panel), UX (autoplay del hero, `noscript`, foco de modales, errores en español), imágenes optimizadas (−760 KB), `404.html` / `privacidad.html` / `manifest.json` | Publicado (`1006ac6`) |
| **Huella legal 2026-11-05** | `terminos.html` publicada, `LICENSE` (titularidad de Estalingrado Corp, no se publica), pie con links legales y "Desarrollo y operación: Estalingrado Corp", modelo de contrato de licencia de uso y autorización de dominio (internos) | Publicado |
| **Panel y catálogo 2026-11-06** | Rediseño del panel en modo «Textos» (productos como íconos + ventana de edición), corrección del aviso de privacidad y **catálogo con categorías**: categorías de producto administrables, filtros por mascota y por categoría, buscador, contador, estado vacío, precio formateado y productos destacados | Publicado (`02b75ce`) |
| **Cache de Cloudflare 2026-11-06** | Versionado de assets (`?v=<hash>`) + `tools/actualizar-version.js`: evita que la web sirva JS/CSS viejos con datos nuevos | Publicado (`2391b8f`) |
| **Huella legal como enlace 2026-11-07** | El copyright del pie es un enlace a `https://estalingradocorp.com.ar/` (pestaña nueva, `rel="noopener"`), con campo editable «Enlace de la empresa (pie)» en el panel | Publicado (`60b6302`) |
| **Documentación 2026-11-07** | `guias/ESTADO-ACTUAL.md` (informe de estado para revisión del CEO: cómo está hecho, cómo funciona, verificaciones, problemas y pendientes) + actualización de README, bitácora y guía de entrega | Publicado |
| **Migración a Estalingradocorp 2026-11-07** | Repo espejo en `Estalingradocorp/laboutiquecatydog.github.io`, dominio en Cloudflare `nicotips27`, panel con login de usuario/contraseña (token oculto en el Worker) | Publicado |
| **Acceso visible + modo local 2026-11-08** | Ícono de usuario (fuera el truco de 3 clics), modo local sin login (Guardar en esta carpeta, galería y subida locales), migración automática de borradores viejos, píldoras de categorías, selección múltiple de imágenes, redes en Textos, paginación anclada, tipografía de precios, aviso auto-ocultable | Publicado |
| **Editor de recorte + pulido 2026-11-08** | Recorte con zoom 25–400 % y proporciones antes de subir (también desde la galería, una por una), lápiz para editar la foto existente, orden fijo de campos en la ventana de producto, «Destacado» alineado, zoom de tarjetas contenido en el marco, buscador sin doble «✕», botones «Consultar disponibilidad» minimalistas | Publicado |
| **Botón «Filtros» + soporte 2026-11-08** | Botón minimalista que pliega/despliega los filtros del catálogo (conservando la selección; por defecto plegados); ícono/enlace de **soporte** (`estalingradocorp.com.ar/soporte/soporte.html`) en el pie de la web, en la barra del panel y en el login | Publicado |
| **Ajustes del panel 2026-11-08** | Al agregar un producto se limpia el buscador del panel (el nuevo no queda oculto); «Recortar y subir» sube en un paso (antes pedía un segundo clic); zoom de recorte desde 25 %; el panel publicado pregunta antes de aplicar un borrador que difiere de lo publicado | Publicado en la actualización 2026-12-19 |
| **Auditoría de seguridad 2026-11-08** | CSRF local cerrado (origen + Content-Type + sin `svg`), XSS vía `empresaUrl` cerrado; informe completo en `guias/INFORME-SEGURIDAD.md` | Publicado en la actualización 2026-12-19 |
| **Varias fotos por producto 2026-11-09** | Al elegir o subir varias imágenes, **se aplican todas** (antes solo quedaba la primera): el input de la PC acepta varios archivos (cola con «Imagen N de M») y las listas del panel (producto, fotos del producto, carrusel, tarjetas) reciben el lote completo | Publicado (`c37ed09`) |
| **Carrito + buscador + panel moderno 2026-11-18/22** | Carrito de pedidos por WhatsApp (ids permanentes, persistencia, total con precios mixtos), confirmación de cambios de precio, buscador con AND y relevancia, panel con campos agrupados, mensaje general de pedidos con vista previa, `js/precio.js` y `js/carrito.js` nuevos | **Publicado en la actualización del 2026-12-19** (assets `?v=242e31de`; antes estaba solo en local y la referencia a `?v=3a9f2dd7` era errónea) |
| **Nuestros clientes + pestaña Clientes 2026-11-25 a 12-10** | Subpágina `/clientes/` (recorrido vertical en zigzag con línea que se dibuja al hacer scroll, visor de historias, «Ver más»), franja en la portada, pestaña «Clientes» del panel con consentimiento, productos comprados y estados; `js/clientes.js`, `js/cliente-tarjeta.js`, `js/cliente-senda.js`, `js/clientes-portada.js`, `css/clientes.css`, `data/clientes.json`, `admin/editor-clientes.js` | **Publicado en la actualización del 2026-12-19** (con `data/clientes.json` en `historias: []`: enlace «Clientes» oculto y `/clientes/` en estado vacío) |
| **Panel por tareas + logo 2026-12-15 a 12-17** | Logo cuadrado 600×600 (`assets/img/logo-marca.png`, reemplazado el 2026-12-19 por `logo-b00865.png`), «Datos del local» por bloques, secciones de la portada por tareas, «Editar → Productos» con el mismo lenguaje de bloques, simulador de carrito aislado (`admin/editor-carrito.js`) | **Publicado en la actualización del 2026-12-19** (en esa fecha los assets locales eran `?v=f00d3d72`; los finales son `?v=242e31de`) |
| **Reconciliación `data/pagina.json` 2026-12-16** | Se aplicó en local la propuesta de `guias/RECORRIDO-CLIENTES.md` §16: sin `accesorios-1.jpg`, conservando los cambios locales (hero, textos de Productos, `id`+`presentacion`, bloque `clientes`) respecto de `origin/main` (`f3f3f8a`) | **Publicado en la actualización del 2026-12-19** |
| **Ajustes previos a publicar 2026-12-19** | Logo definitivo 300×300 (`assets/img/logo-b00865.png`) y `apple-touch-icon.png` regenerado; eyebrow del hero «Todo para ellos.»; «Clientes» oculto en cabecera y pie sin historias publicables; `data/clientes.json` limpio (0 historias; respaldo de prueba en `_backup/`); modal de fotos: quitar con animación, refresco inmediato al añadir/editar y cierre al deshacer; bordes blancos recortados en 4 fotos; Worker local con límite de 3 intentos fallidos/min por IP y cabeceras de auth | **Publicado en la actualización del 2026-12-19** (assets `?v=242e31de`; el Worker local no se despliega con el push) |
| **Correcciones de producción 2026-12-21** | Login sensible al primer clic (inline temprano + pendiente de token + validación contra GitHub antes de guardar); ventana de edición de producto estable (modales apilados y foco, listeners únicos, blob URLs para `BQ_SUBIDAS`, cierre durante subida con aviso); mensajes de red claros y reintentos acotados en panel, portada y Clientes; `blob:` en `img-src` público para la vista previa | **Publicado el 2026-12-21** (commit `b129b35`, assets `?v=70ba09ae`; verificado en producción tras el deploy de Pages; integra antes los commits del panel hasta `f2b2662`) |
| **Texto al publicar 2026-12-22** | El diálogo de confirmación al publicar cambios ya no menciona GitHub: «¿Publicar los cambios? La web se actualizará en menos de un minuto.» (solo ese texto; ningún otro cambio) | **Publicado el 2026-12-22** (commit `896a900`, assets `?v=5c38759b`; verificado en producción tras el deploy de Pages) |

---

## Pendientes / TODO

### Publicado en la actualización del 2026-12-21

- [x] **Correcciones del 2026-12-21** (login, ventana de edición de producto y errores de red): `node tools/actualizar-version.js` → `?v=70ba09ae`; `node --check` OK; `git fetch origin` mostró 4 commits del panel hasta `f2b2662` (integrados con `git merge --ff-only origin/main`, conservando sus cambios de datos e imagen) y se publicó con push normal a `main` (commit `b129b35`; nunca `--force`; las 11 imágenes acordadas quedaron fuera del commit). Documentación actualizada en un commit de seguimiento. Deploy de Pages run `50941644373`: `success`; esperado antes de comprobar las URLs nuevas con `?v=70ba09ae` para no cachear 404 en Cloudflare. Verificado en producción: `/`, `/clientes/` y `/admin/editor.html` 200 con `?v=70ba09ae`, CSP con `blob:` y hash/inline nuevos, 17 CSS/JS versionados 200 (`cf-cache-status: HIT`), datos del panel conservados (`El Tribuni`, precios vaciados), documentación interna y `_config.yml` en 404; panel en login con botón habilitado y `BQAuthListo=true`, portada con 4 secciones y sin error de carga. No se tocaron Cloudflare, el Worker, `CNAME` ni `_config.yml`; esta tanda no modificó `data/*.json`. Detalle en `guias/ESTADO-ACTUAL.md` §9.17 y `BITACORA.md`.

### Publicado en la actualización del 2026-12-19

- [x] **Integración de `origin/main` y push normal:** se partió de `main` en `2a1d4c4` (1 commit detrás de `origin/main` `f3f3f8a`, que sólo cambió `data/pagina.json`). El árbol local ya estaba reconciliado con `f3f3f8a`; se avanzó `main` a `f3f3f8a` conservando el working tree y se publicó con push normal (nunca `--force`; `main` está protegida).
- [x] **Archivos nuevos agregados (15):** `clientes/index.html`, `css/clientes.css`, `data/clientes.json` (`historias: []`, sin las historias de prueba), `js/precio.js`, `js/carrito.js`, `js/clientes.js`, `js/cliente-tarjeta.js`, `js/cliente-senda.js`, `js/clientes-portada.js`, `admin/editor-carrito.js`, `admin/editor-clientes.js`, `assets/img/logo-b00865.png`, `assets/img/alimento-2-30da39-d1bdce.jpg`, `guias/PLAN-NUESTROS-CLIENTES.md` y `guias/RECORRIDO-CLIENTES.md` (las dos guías no se publican), además de los archivos ya trackeados modificados.
- [x] **Imágenes dejadas fuera del commit (10):** `assets/img/logo-marca.png`, las 5 originales sin referencia (`5152511045283810902-29dc07-2afd09.jpg`, `6a761d211aa3f-990x990-1-991f99-eb32fd.jpg`, `6a761d211aa3f-990x990-1-991f99.jpg`, `b3bf47cb-54f4-45a9-8347-92e04c9dfade-d66-65417b.png`, `b3bf47cb-54f4-45a9-8347-92e04c9dfade-d667c0.png`) y las 4 fotos de las historias de prueba de Clientes (`5152511045283810902-29dc07-2afd09-41cfc7.jpg`, `5152511045283810903-d80f7e-7a2915-d55cc0.jpg`, `6a761d211aa3f-990x990-1-991f99-eb32fd-9251af.jpg`, `accesorios-2-192b50.jpg`; respaldadas en `_backup/clientes-prueba-2026-12-19.json`, ignorado por git).
- [ ] **Cloudflare / Worker:** un push a `main` **no** despliega ni toca el Worker, DNS, SSL ni secretos. `tools/worker-editor.js` local agrega desde 2026-12-19 una defensa de login (3 intentos fallidos/min por IP en memoria → `429`) y cabeceras defensivas de auth; el bundle desplegado sigue siendo el del 2026-11-22 (no hace falta redesplegar para el push). **Pendiente en Cloudflare (lo administra el CEO, fuera de esta tanda):** regla definitiva de rate limiting de **3 intentos/min por IP** en `/auth` (en el borde; la del Worker es por isolate) y cabeceras defensivas **P2** del sitio (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`), aceptadas para aplicar luego. No tocar la cuenta ahora. `CNAME` y `_config.yml` no tienen cambios.
- [x] **Después del push (verificación):** `/` 200 · `/clientes/` 200 (estado vacío «Todavía no hay historias publicadas») · `/admin/editor.html` 200 · `/css/styles.css?v=242e31de`, `/js/clientes.js?v=242e31de`, `/admin/editor-clientes.js?v=242e31de` 200 · documentación interna en 404 (`/README.md`, `/BITACORA.md`, `/guias/`, `/tools/`) · `/robots.txt`, `/sitemap.xml`, `/privacidad.html`, `/terminos.html` y `/404.html` 200 · consola sin errores en `/`, `/clientes/` y el panel · el menú no muestra «Clientes» hasta publicar una historia · en Cloudflare la URL nueva con `?v=242e31de` debe dar `cf-cache-status: MISS` (y luego HIT), nunca el CSS/JS viejo cacheado. **Verificado el 2026-12-19:** todos esos códigos se cumplen en producción tras el bump a `?v=242e31de` y logo `?v=2` (la primera subida `3e88b8d` con `?v=6195ef77` dejó algunos 404 cacheados en Cloudflare durante la propagación; se resolvió con el bump sin tocar Cloudflare).

### Lo primero (publicado en la actualización del 2026-12-19)

- [x] **Publicar la tanda del 2026-11-18/22** (carrito de pedidos, buscador nuevo, panel moderno y correcciones de precio/accesibilidad): **no estaba en `main`**; verificado el 2026-12-19 contra GitHub y producción, que seguían en `f3f3f8a` / `?v=1cbf82d2` sin `js/carrito.js` ni `js/precio.js`. Se publicó junto con todo el trabajo local en la actualización del 2026-12-19 (`?v=242e31de`). La publicación en GitHub Pages **no toca el Worker de Cloudflare**; `CNAME`, `_config.yml` y los secretos permanecen intactos. Después del push, verificar que `/README.md`, `/BITACORA.md`, `/guias/`, `/tools/` devuelven **404** y que `/sitemap.xml`, `/privacidad.html`, `/terminos.html` devuelven **200**.
- [x] **Worker: parche del login incorrecto desplegado**: el bundle de `tools/worker-editor.js` ya fue pegado y desplegado en Cloudflare; el POST incorrecto devuelve `401` HTML con **«Usuario o contraseña incorrectos. Probá de nuevo.»** y el login correcto conserva el redirect `302` al editor con `#access_token`. El original está respaldado en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js`.

### Después (con el cliente)

- [x] ~~Migrar los borradores antiguos al abrir el panel~~ → **hecho el 2026-11-08**: `migrarDatos()` adapta borradores, versiones restauradas y copias al formato actual (categorías, `mascotas[]`, `categorias[]`, `destacado`, sin `etiqueta`); queda marcado como borrador para revisar antes de publicar.
- [ ] **Search Console (con el dominio nuevo):** crear la propiedad de tipo **Dominio** para `laboutiquecatydog.com.ar` (verificación con un registro **TXT** que da Google → se agrega en Cloudflare DNS), enviar `https://laboutiquecatydog.com.ar/sitemap.xml` y pedir la indexación de la portada. La propiedad anterior (`https://laboutiquecatydog.github.io/`) ya no sirve: esa URL redirige al dominio propio. Procedimiento en `guias/ENTREGA-CLIENTE.md` (sección 10).
- [ ] **Google Business Profile:** alta y reclamo de la ficha del local (nombre, dirección, teléfono, horarios, fotos, categoría "Tienda de mascotas") → es el factor #1 para búsquedas locales del tipo "pet shop cerca mío". La verificación puede tardar días o semanas.
- [ ] **Guía del cliente:** video o PDF corto con la rutina del panel (entrar → editar → publicar).
- [ ] **Datos de contacto para revisar antes de publicar:** `negocio.phone` está vacío (si el local tiene teléfono fijo, cargarlo: sale en el pie y en «Llamar») · confirmar que el pin del mapa (`negocio.mapsQuery`) cae en el local real (Diario La Nación y Diario El Litoral, B.º Periodista, Salta) · confirmar que los enlaces de `redes` (Instagram / TikTok / Facebook) existan.

### Cuentas y traspaso (fase posterior)

- [ ] **Transferir el dominio a nombre del cliente:** hoy `laboutiquecatydog.com.ar` está a nombre del desarrollador. Requiere el **CUIT del cliente** (transferencia en NIC.ar: $8.500, el destinatario tiene 4 días corridos para aceptarla y debe haber entrado antes a Trámites a Distancia). Mientras tanto, se firma la **autorización** (`guias/AUTORIZACION-DOMINIO.md`).
- [ ] **Firmar el contrato de licencia de uso** con el cliente (modelo en `guias/CONTRATO-LICENCIA-USO.md`; se completa e imprime **fuera de este repositorio**, que es público). La reserva de derechos del software ya está cubierta por el `LICENSE`; el contrato agrega lo económico, el soporte y el traspaso de cuentas. Orden de la entrega: autorización → traspaso de dominio y cuentas → contrato.
- [ ] **Datos de inscripción del cliente** (CUIT, Clave Fiscal nivel 2, razón social, domicilio legal, teléfono, email, DNI del representante) → también hacen falta para el dominio.
- [ ] **Validar con el contador** el texto del libro de reclamos virtual (Ley 27.266: no se pudo verificar en fuente oficial) antes de publicarlo como exacto.
- [ ] **Datos de Estalingrado Corp**: cuando la empresa tenga inscripción en ARCA, completar domicilio y CUIT en el contrato, la carta y los documentos legales.
- [x] ~~Verificar si los filtros comparten bien "Camas" y "Accesorios" (mapeo `mascotas` es supuesto)~~ → **hecho el 2026-11-06**: el mapeo dejó de ser supuesto. Cada producto declara sus `categorias` y sus `mascotas`, las listas son administrables desde el panel y el agrupamiento se verifica con pruebas automáticas (141 checks).
- [ ] Verificar resolución de `assets/img/local.jpg` (449×660, podría verse baja como fondo).
- [ ] Revisar recorte/encuadre de las fotos de producto.
- [ ] Decidir si se limpia el Worker accidental `laboutiquecatydog-github-io` (ya no se usa; la web va por GitHub Pages).

> **Dominio propio: hecho ✓** — `https://laboutiquecatydog.com.ar/` en producción (registrado en NIC.ar a nombre del desarrollador, DNS en Cloudflare con los registros CNAME del ápex y de `www`, `CNAME` de GitHub Pages, HTTPS forzado, `www` redirigiendo al ápex sin loops).

---

## Licencia y contacto

**El software de este sitio (código fuente, diseño y panel) pertenece a Estalingrado Corp** y se licencia al negocio **La Boutique Cat & Dog** para uso no exclusivo e intransferible. Ver `LICENSE` (copyright de Estalingrado Corp, autoría del desarrollador con su derecho moral de paternidad) y `guias/CONTRATO-LICENCIA-USO.md` (modelo del contrato, interno).

La **marca, el logotipo, las fotografías y los contenidos** son del negocio. La web se publica en <https://laboutiquecatydog.com.ar/>.

Para consultas: `laboutiquecatydog@gmail.com`.
