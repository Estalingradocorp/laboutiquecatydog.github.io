# Estado actual del proyecto — informe para revisión

> **Documento interno** (no se publica en la web: `guias/` está excluido de la publicación y bloqueado en `robots.txt`).
> Última actualización: **2026-12-22**. Estado del código: rama `main` del repo `Estalingradocorp/laboutiquecatydog.github.io`. **Ajuste publicado el 2026-12-22 (commit `896a900`):** solo cambia el texto de confirmación al publicar en el panel (sin mencionar GitHub) y los assets pasan a **`?v=5c38759b`** en `index.html`, `clientes/index.html` y `admin/editor.html`; deploy de Pages OK y verificado en producción (ver §9.18). **Actualización publicada el 2026-12-21 (commit `b129b35`):** correcciones de login, ventana de edición de producto y mensajes/reintentos de red en el panel y en las lecturas públicas, con assets **`?v=70ba09ae`** en `index.html`, `clientes/index.html` y `admin/editor.html`; deploy de Pages OK y verificado en producción (ver §9.17). **La actualización del 2026-12-19 publicó todo el árbol local con assets `?v=242e31de`** (tanda 2026-11-18/22 —carrito, buscador y panel moderno—, «Nuestros clientes», panel por tareas, reconciliación de `data/pagina.json` y ajustes previos a publicar; ver §9.15 y §9.16). La publicación anterior —`main` en `f3f3f8a` (2026-12-07)— servía solo el sitio base con `?v=1cbf82d2`: **sin carrito, sin `/clientes/`, sin `data/clientes.json` y con el logo anterior**. La referencia previa a `?v=3a9f2dd7` como versión publicada era errónea: nunca estuvo en `main`.
> Corrección de estado (2026-12-19): la verificación contra GitHub y producción mostró que la tanda del 2026-11-18/22 nunca se había subido; las menciones históricas que la daban por publicada quedan corregidas por §9.16 y las notas de estado de este informe.
> Cambios de este informe: se documentan los ajustes locales del 2026-11-25/26 (modo «Editar», tablero de productos, simulador aislado, rediseño minimalista del modal de producto y corrección de la copia pública “Todos los productos”), la **implementación local de “Nuestros clientes”** (subpágina `/clientes/` como trayectoria, franja en la portada y pestaña «Clientes» del panel, documentada en `guias/PLAN-NUESTROS-CLIENTES.md`), la **reorganización de la pestaña «Clientes» del panel** (2026-11-29: lista como trayectoria y ventana de edición con cabecera, dos columnas y pie fijo), las **correcciones de la pestaña «Datos del local»** (2026-12-01: barra sin partir la pantalla, tarjetas) y la **auditoría de QA + seguridad de cierre** del 2026-12-04 (sección 4.6 y 4.7), el **incidente del login del panel** del 2026-12-07 (sección 9.4), la **implementación local del recorrido vertical de Clientes** del 2026-12-09 (sección 9.5 y `guias/RECORRIDO-CLIENTES.md`) y la **tanda 1 del inicio** del 2026-12-10 (sección 9.6: sin typewriter, dots con área táctil real y textos ajustados; los datos del local se probaron en el hero y se retiraron) y el **rediseño minimalista de «Editar → Productos»** del 2026-12-12 (sección 9.7: resumen en una línea, ajustes sin tarjetas y etiquetas compactas) y el **botón «Ordenar» de las etiquetas** del 2026-12-14 (sección 9.7.1), el **logo cuadrado y con redondeo consistente** del 2026-12-15 (sección 9.8), la **reorganización de «Datos del local» por tareas** del 2026-12-15 (sección 9.9) y la **reorganización de las secciones de la portada por tareas** del 2026-12-16 (sección 9.10: portada, categorías, clientes, imagen y texto y contacto; Productos queda intacto), con la **reconciliación local de `data/pagina.json`** respecto de `origin/main` (sección 9.11) y la **pulida de «Editar → Productos»** del 2026-12-17 (sección 9.12: mismo lenguaje de bloques por tareas que el resto, sin cambiar funciones ni claves) y la **revisión previa a publicar** del 2026-12-17 (sección 9.13: caché de Cloudflare, Worker y archivos nuevos) la **revisión de comunicación panel ↔ página** del 2026-12-17 (sección 9.14: vista previa en vivo de WhatsApp, Maps, SEO, logo y WhatsApp en `/clientes/`) y los **ajustes previos a publicar** del 2026-12-19 (sección 9.15: texto del hero «Todo para ellos.», logo definitivo `logo-b00865.png`, «Clientes» oculto sin historias publicables, `data/clientes.json` limpio, fotos del modal corregidas, bordes blancos recortados y Worker local con límite de intentos y cabeceras de auth) y la **publicación y corrección de estado del 2026-12-19** (sección 9.16, que reemplaza las referencias previas a `?v=3a9f2dd7` y a la tanda 11-18/22 como ya publicada).
> Para el detalle de cada cambio, día por día: `BITACORA.md`. Para el uso diario: `README.md`.

---

## 1. Qué es el proyecto en una página

Sitio web de una sola página para **La Boutique Cat & Dog** (tienda de productos para perros y gatos, Salta), más un **panel de administración visual** para que el negocio edite el contenido con su navegador, sin tocar código.

| Dato | Valor |
|---|---|
| Sitio en producción | <https://laboutiquecatydog.com.ar/> |
| Panel de administración | `https://laboutiquecatydog.com.ar/admin/editor.html` (login con usuario y contraseña; en `localhost` entra en **modo local** sin login) |
| Páginas legales | `/privacidad.html` · `/terminos.html` |
| Tecnología | HTML + CSS + JavaScript **vanilla**, sin frameworks, sin dependencias y **sin paso de build** |
| Hosting | GitHub Pages (rama `main`, raíz) con dominio propio detrás de Cloudflare |
| Publicación | El panel publica con un **commit** a `data/*.json`; Pages reconstruye solo (~1 min) |
| Titularidad del software | **Estalingrado Corp** (ver `LICENSE`); la marca, las fotos y los contenidos son del negocio |
| Documentación interna | `README.md` (técnico), `BITACORA.md` (historial), `guias/` (este informe, entrega, seguridad, contratos) |

---

## 2. Cómo está hecho

```
data/sitio.json  ─┐
                  ├─►  js/render.js  ─►  HTML de header, <main> y footer
data/pagina.json ─┘        │
                           ▼
                   js/main.js  ─►  interacciones (menú, carruseles, filtros, WhatsApp…)
                           │
           js/precio.js ────┤   precios (formato argentino) — web y panel
           js/carrito.js ───┘   carrito de pedidos + mensaje para WhatsApp

data/clientes.json ─► js/clientes.js ─► subpágina /clientes/ (trayectoria y visor)
                           ▲
           js/render.js ─────┘   franja compacta de clientes en la portada

admin/editor.html + editor.js + editor-form.js + editor-inline.js + editor-media.js
                  │
                  ├─ login ─► Cloudflare Worker (usuario/contraseña) ─► token de publicación
                  └─ publicar ─► commit a data/*.json en GitHub ─► GitHub Pages ─► web
```

**Las tres piezas y qué controla cada una:**

1. **Los datos** (`data/sitio.json`, `data/pagina.json`): todo el texto, las imágenes, los enlaces, las secciones, los productos y sus categorías. **El HTML no tiene contenido escrito a mano**: `index.html` es un esqueleto con el `<head>` (SEO, fuentes, JSON-LD) y contenedores vacíos. Los borradores viejos del navegador se **migran solos** al abrir el panel (ver §5).
2. **El render** (`js/render.js`): arma el HTML de la página a partir de esos JSON. Todos los textos se escapan antes de insertarse (nunca se inyecta HTML crudo).
3. **El panel** (`admin/`): editor tipo constructor — lista de secciones a la izquierda, **vista previa en vivo** del sitio real (iframe) con **edición directa sobre el texto**, formularios por campo, subida de imágenes, historial de versiones, copias de seguridad, deshacer/rehacer y publicación por commits.
4. **Dos módulos compartidos** (`js/precio.js`, `js/carrito.js`): el primero es la **única** fuente de cómo se interpreta un precio (lo usan el catálogo, el carrito y el panel, así que nunca se muestran importes distintos); el segundo guarda el pedido, lo reconcilia con el catálogo y arma el mensaje de WhatsApp. El panel los carga también (para la vista previa del mensaje de pedidos).

**Consecuencia práctica:** el contenido **no está en el código**. Cambiar un precio o una foto es cambiar un JSON, y el sitio se entera solo.

---

## 3. Cómo funciona (lo que hay que saber para usarlo)

### 3.1 El ciclo de edición y publicación

```
Editar en el panel  ─►  queda como borrador en el navegador  ─►  «Publicar cambios»
                                                                      │
                                              commit a data/pagina.json y/o data/sitio.json
                                                                      │
                                              GitHub Pages reconstruye  ─►  la web ya está actualizada
```

- El **borrador** vive en el `localStorage` del navegador (se recupera si se cierra la pestaña). Nada se publica solo.
- **Publicar** pide confirmación y crea **un commit por archivo modificado** (portada y/o datos del local).
- Si el archivo cambió en GitHub mientras se editaba, el panel **detecta el conflicto** y ofrece recargar o conservar el borrador.
- Antes de cada publicación se guarda una **copia de seguridad automática** (hasta 15, descargables).
- La **subida de imágenes** sí se commitea al momento (una imagen en borrador no tiene sentido).
- La sesión de login vive solo en la pestaña (`sessionStorage`); al cerrar sesión se borra, **los borradores quedan**.

### 3.2 La web

| Sección | Qué hace |
|---|---|
| Portada (`hero`) | Carrusel de fotos con autoplay, eyebrow «Todo para ellos.», título sin efecto de escritura, botones de WhatsApp y «Ver productos» |
| Categorías (`categorias`) | Tarjetas **Perros** y **Gatos** que llevan a la sección de productos |
| Productos (`productos`) | **Catálogo**: dos grupos de filtros (mascota y categoría de producto), buscador (sin acentos, con `ñ` intacta, palabras combinadas con Y y orden por relevancia), contador de resultados, estado vacío, **precio formateado** (`12000` → `$12.000`), **productos destacados** (salen primero, con aro y etiqueta), botón **«Agregar al carrito»** y paginación automática |
| Carrito | **Panel de pedidos** (lateral en escritorio, hoja inferior en móvil): cantidades, subtotales, total, avisos de precio y **envío por WhatsApp** con un único botón global. Persiste entre recargas y entre pestañas |
| Nosotros (`imagenTexto`) | Foto + texto + viñetas + botón |
| **Clientes (subpágina `/clientes/`)** | Historias de clientes y mascotas como una **trayectoria** (línea de tiempo con el día en el eje): foto, nombre, mascota, testimonio y productos comprados; la **más antigua arriba** y la más reciente abajo; **visor** ampliable con teclado (**← → Esc**). La portada suma una **franja compacta** (3 fotos + CTA) que **solo aparece** si hay historias publicables |
| Contacto (`contacto`) | WhatsApp, redes, mapa, horarios, teléfono y correo |
| Pie | Marca, secciones, datos de contacto, redes, **aviso de privacidad** y **términos**, año dinámico y la huella legal como enlace |

Además: menú móvil con overlay y scroll-spy, animaciones al hacer scroll, barra de progreso, SEO dinámico desde los datos (título, descripción, Open Graph y JSON-LD `PetStore`), `manifest.json`, página `404` propia y diseño responsive que respeta `prefers-reduced-motion`.

El enlace **«Clientes» de la cabecera y del pie** se dibuja solo si hay **al menos una historia publicable** (`js/render.js`, `enlacesDeNav()`): con `data/clientes.json` en `historias: []` no aparece en el menú, la franja de portada no se dibuja, la sección `#clientes` no queda en el HTML y `/clientes/` muestra su estado vacío («Todavía no hay historias publicadas. Volvé pronto.», contador «0 historias»). El enlace y la franja vuelven solos al publicar la primera historia.

### 3.2.b El carrito de pedidos (se publica en la actualización del 2026-12-19)

- **Cómo se usa**: botón «Agregar al carrito» en cada tarjeta → botón de canasto en el header (con contador) → panel de pedidos → **«Enviar pedido por WhatsApp»**.
- **Lo que guarda**: cada producto con su **identificador permanente** (`productos[].id`), la cantidad, la foto y la presentación. Se guarda en `localStorage` (clave `BQ_CARRITO`, con versión) → sobrevive a recargar y a cerrar el navegador; dos pestañas abiertas se sincronizan solas.
- **El catálogo siempre manda**: el precio se toma del catálogo actual, nunca del almacenamiento. Si **cambió** —incluido un cambio de texto o un precio que pasa a «a consultar»—, se muestra el valor anterior → el actual y hay que **confirmar** antes de enviar. Un producto **borrado** se marca «No disponible» y no entra al pedido. Un producto **sin precio** se puede agregar: conserva el texto original (por ejemplo, «Desde $8.000») o indica «Precio a consultar»; el total suma los importes conocidos y, si ninguno existe, muestra **«A confirmar»** en lugar de `$0`.
- **El pedido nunca se recorta**: si es largo, se avisa y se ofrece **«Copiar el pedido»** para pegarlo en el chat.
- **Abrir WhatsApp no vacía el carrito** (decide el comprador). Los botones de WhatsApp del header, hero, pie y botón flotante siguen siendo consulta general.
- **El mensaje** se arma con el texto inicial configurable (`sitio.json → pedidos.mensajeIntro`), el detalle de cada producto (nombre, presentación, cantidad, precio unitario, subtotal), el total estimado (o la aclaración de pendientes) y el cierre configurable (`mensajeCierre`).
- **El precio es opcional por diseño** (decisión del negocio): el sistema no exige cargar todos los precios. En el catálogo actual hay **3 productos con precio y 4 a consultar** (de 7) y el carrito lo maneja sin problema: **nunca se inventa un importe**.
- **El botón «Agregar al carrito» queda alineado** en todas las tarjetas, tengan precio o no (altura de precio reservada + descripción elástica): medido en el navegador, **diferencia 0 px** entre tarjetas con y sin precio.
- **Total profesional (2026-11-21)**: la etiqueta «Total estimado» va en versalitas y el importe en **Inter 700** con cifras tabulares, separado del resto por una regla negra. Ya no usa una caja tipo ticket: la jerarquía es más sobria, clara y confiable.
- **El pedido abierto es una ventana modal real**: el panel queda por encima del encabezado y el botón flotante de WhatsApp se **oculta de inmediato**, de modo que no puede tapar «Vaciar pedido» ni el botón «Cerrar».
- **Pensado para el dedo en celular**: «Cerrar», «Copiar el pedido» y «Vaciar pedido» tienen **44 px** de alto; los controles de cantidad, **42 px**; el campo numérico y el buscador usan **16 px** para evitar el zoom automático de iOS. El panel usa `90dvh` y no genera scroll horizontal.

### 3.3 El panel

Todo lo anterior se edita desde el navegador: textos (en la vista previa o en formularios), imágenes, productos, categorías, orden de secciones, datos del local, redes sociales (también desde el modo **Editar** de Contacto), SEO y campos técnicos. Acceso: **ícono de usuario en la esquina superior derecha** de la web, o el enlace directo (conviene guardarlo como marcador en el celular). En `localhost`, el panel abre en **modo local** (sin login): «Guardar en esta carpeta» escribe los JSON en disco y la galería/subida de imágenes también es local; publicar en internet se hace desde el dominio publicado.

**Lo nuevo de esta tanda (2026-11-18; se publica en la actualización del 2026-12-19):**

- **«Mensaje general de pedidos por WhatsApp»** en *Datos del local*: mensaje inicial + cierre opcional, con **vista previa en vivo** del pedido (se actualiza mientras se escribe). Es el único lugar donde se configura ese texto.
- **La ventanita del producto**, agrupada por importancia: *Identificador* (solo lectura) · *Lo esencial* (título, descripción, precio, presentación) · *Dónde y cómo se muestra* (mascotas, categorías, destacado) · *Fotos*. El campo **«Presentación (opcional)»** es nuevo (formato/peso/tamaño).
- El **identificador permanente** del producto se muestra como código de solo lectura: no se puede editar (cambiarlo dejaría fuera los pedidos ya guardados).
- El viejo campo **«Mensaje de WhatsApp pre-cargado»** por producto ya no se edita (quedó un único mensaje general), **pero el dato histórico se conserva** en el JSON.
- Pulido general: botones con forma de píldora, foco visible en todos los controles, transiciones suaves y respeto de `prefers-reduced-motion`. **No se cambió el motor de publicación.**

**Tanda local del 2026-11-25/26 - «Editar», tablero de productos, simulador y modal (publicada el 2026-12-19):**

- La pestaña del modo principal se llama exactamente **«Editar»** (antes «Textos»); la otra sigue siendo «Vista previa». Las dos exponen semántica de pestañas, se recorren con ←/→ y mantienen el foco visible.
- **Editar → Productos** es un tablero: resumen con cinco indicadores, ajustes de búsqueda, etiquetas administrables, buscador, filtros rápidos combinables y fichas visuales. El botón **«Agregar producto»** está en la misma barra de filtros, después de «Sin foto», con un verde sobrio (`#326f50`); en móvil baja a una fila completa.
- Editar precio, título, destacado o fotos actualiza al instante la ficha, sus insignias, el nombre accesible y los filtros. Las categorías renombradas se reflejan en las fichas sin romper el vínculo interno.
- **Modal de producto rediseñado (2026-11-26):** apariencia minimalista/plana tipo panel de ajustes, sin tarjetas rectangulares apiladas. Identificador compacto en una línea (`ID` + código + nota), grupos con separadores finos, grilla 2 columnas en campos apropiados y una columna en móvil.
- **«Probar carrito»** abre un simulador independiente con el borrador actual: catálogo, cantidades, quitar, vaciar, total y mensaje de WhatsApp. Vive **solo en memoria**, no usa `localStorage`/`sessionStorage` ni `BQ_CARRITO`, y se reinicia al cerrar.
- El simulador se sincroniza al cargar, editar, reordenar, duplicar, ocultar, deshacer, rehacer, restaurar versiones o copias y cambiar los datos del local. Una sección oculta ni sus productos aparecen en la prueba.
- **Copia pública local (2026-11-26):** la sección del catálogo pasó de “Productos destacados / Un vistazo a nuestra selección” a “Todos los productos / Productos para tu mascota”. No se modificaron productos de prueba.
- Responsive y accesibilidad: ficha de producto y simulador verificados a **320 px** sin desbordes; foco restaurado al cambiar cantidades, quitar o vaciar; cierre opcional del mensaje respetado.
- Todo quedó **local, sin commit, sin push y sin cambios remotos**. `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` y el Worker no se tocaron.

**Tanda local del 2026-11-26/27 - «Nuestros clientes» (publicada el 2026-12-19):**

- **Subpágina `/clientes/`** (`clientes/index.html` + `css/clientes.css` + `js/clientes.js`): las historias se muestran como una **trayectoria** (no como una grilla de productos): línea de tiempo vertical con el **día en el eje** y un nodo por historia, foto 4:5, tipo de mascota, nombre, mascota, testimonio y productos comprados. **La más antigua arriba y la más reciente abajo**; el orden lo define la **fecha** de cada historia (editable en el panel, por defecto la de carga).
- **Sin botón «Quiero compartir mi historia» y sin filtros** (Todos/Perros/Gatos): se eliminaron de la página, del panel y del `data/clientes.json`.
- **Paginación de 12 por página** («Ver más historias») y **visor** ampliable con teclado (**← → Esc**), con el foco que entra al visor y vuelve al hito al cerrar.
- **Franja compacta en la portada**: hasta 3 fotos + CTA «Ver todas las historias →». **Si no hay historias publicables, no se dibuja** (no queda un bloque vacío).
- **Regla de publicación, en el código y no solo en el panel:** se publica solo si `estado === "aprobada"` **y** `visible === true` **y** `consentimiento === true` **y** hay foto **y** hay texto alternativo. La regla está replicada en `js/clientes.js`, `js/render.js` y `admin/editor-clientes.js`.
- **Panel → pestaña «Clientes»** (`admin/editor-clientes.js`), reorganizado el 2026-11-29 para que no se sienta tosco: alta, edición, borrado, duplicado, ocultar, destacar, **consentimiento** (con fecha y origen), **fecha de la historia**, selección de productos del catálogo y un **aviso en vivo** que dice si la historia se va a publicar y por qué no.
  - La **lista** es una fila por historia (foto 4:5, nombre, mascota · tipo, fecha) igual que la trayectoria pública, con el estado y las acciones en una columna lateral. Una sola insignia de publicación (**«Se publica»** / **«No se publica»**) en lugar del par Visible/Oculta que se contradecía con «No se publica».
  - La **ventana de edición** tiene la misma anatomía que la de producto: **cabecera fija** (título, quién es, etiqueta de estado), **cuerpo en dos columnas** que se desplaza solo (la historia a la izquierda: foto + texto alternativo, datos, testimonio, productos; la publicación a la derecha) y **pie fijo** con el estado en vivo y el botón **«Listo»**.
  - El texto de la página va en **tres campos en fila** (no tres campos apilados de ancho completo) y las fechas usan **selector nativo** (`input type="date"`), sin formato que escribir a mano.
  - Correcciones de fondo: `BQToast` se invoca como función (los avisos antes no salían de la consola), las fotos recién subidas se muestran leyendo `window.BQ_SUBIDAS`, y al duplicar una historia también se limpia el origen del consentimiento.
- **`data/clientes.json` es un documento de primera clase**: borrador propio, historial (deshacer/rehacer), copias de seguridad, versiones publicadas, detección de conflictos y commit de publicación (un commit por archivo, como los otros dos).
- **Verificado en el navegador**: 0 errores de consola; sin desbordes desde **320 px**; visor con teclado y foco; trayectoria en orden cronológico; franja de portada; estado vacío en la web y en el panel. Los datos de prueba se retiraron: `data/clientes.json` quedó con **0 historias**.
- Todo quedó **local, sin commit, sin push y sin cambios remotos**. `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` y el Worker no se tocaron.

**Ajustes locales del 2026-12-19 (publicados el 2026-12-19):**

- **Fotos en la ventana del producto:** al quitar una foto la fila sale con animación (`admin/editor-form.js` + `.foto-fila.is-quitando` en `admin/editor.css`) y la ficha se repinta al instante (pasa a «0 fotos» y la tarjeta también); al añadir o editar una foto se refresca la miniatura y las medidas; **«Deshacer»** cierra la ventana de edición antes de restaurar (`admin/editor.js`) para no mostrar fotos de un estado anterior.
- **Logo:** el panel (`#logo-panel`), la subpágina `/clientes/`, `manifest.json` y `js/main.js` usan `assets/img/logo-b00865.png` (300×300); `apple-touch-icon.png` se regeneró a 180×180 desde ese logo.
- **Clientes:** con `data/clientes.json` vacío la pestaña muestra «Todavía no hay historias cargadas» y la web oculta el enlace del menú.

**El catálogo y sus categorías — la idea que hay que explicar:**

- Una **categoría no es una carpeta con productos dentro**: es una **etiqueta** que se le pone a cada producto.
- Se administran en la sección **Productos** → bloque **«Categorías de producto»** (se agregan, se renombran y se borran ahí mismo).
- En la ventanita de cada producto se marca **«Para qué mascotas»** y **«Categorías de producto»** (un producto puede llevar varias).
- Los filtros de la web se arman solos: entre grupos va **Y** (mascota **y** categoría) y dentro de un grupo va **O** (perros **o** gatos).

### 3.4 El login

El panel publicado entra con **usuario y contraseña**, validados **dentro del Worker de Cloudflare** (`sveltia-cms-auth.nicotips27.workers.dev`): el usuario escribe los datos en el formulario del navegador y se envían por HTTPS al Worker; la aplicación no los guarda, no los expone en el sitio público y no hay valores reales en el repositorio. El token de GitHub vive como secreto `GITHUB_TOKEN` y el Worker lo entrega únicamente en el fragmento `#`, que no vuelve a enviarse al servidor; el editor lo conserva en `sessionStorage`. El dominio de origen se valida contra `ALLOWED_DOMAINS`. Hay además un **respaldo con token personal** para el desarrollador.

En `localhost` / `127.0.0.1` el panel entra en **modo local**, sin login: lee `data/*.json` de la carpeta, el botón dice «Guardar en esta carpeta» y **no puede publicar**. El servidor local escucha solo en `127.0.0.1`, así que no es alcanzable desde la red.

> **Estado del login incorrecto (2026-11-22):**
> 1. El Worker publicado devuelve `401` HTML si las credenciales no coinciden, con el mensaje **«Usuario o contraseña incorrectos. Probá de nuevo.»**.
> 2. El parche preserva `provider`, `client`, `redirect` y `site_id`; el GET normal y el login correcto conservan el comportamiento anterior.
> 3. El bundle desplegado es el que quedó capturado en `tools/worker-editor.js`; las variables y secretos siguen exclusivamente en Cloudflare.

> **Rate limiting y cabeceras de auth (local, 2026-12-19; sin desplegar):**
> 1. `tools/worker-editor.js` cuenta los intentos fallidos por IP (`CF-Connecting-IP`/`X-Forwarded-For`) en memoria: **3 fallos por minuto**; el 4.º intento responde `429` con `Retry-After: 60` y un mensaje claro. Un login correcto limpia el contador. Al vivir en memoria por isolate es una mitigación: la regla definitiva va en el borde de Cloudflare.
> 2. Las respuestas de auth (formulario, error y redirección) llevan `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` y `Content-Security-Policy: frame-ancestors 'none'`.
> 3. El bundle desplegado en Cloudflare sigue siendo el del 2026-11-22 (no hace falta redesplegar para publicar el sitio).

---

## 4. Qué se verificó (resultados, no promesas)

La web publicada y el panel se comprobaron con pruebas automáticas. Hasta el 2026-12-07 la producción solo tenía el sitio base (`f3f3f8a`, `?v=1cbf82d2`): las pruebas de la tanda del carrito y de todo el trabajo local posterior (2026-11-25 a 2026-12-19) se ejecutaron sobre el servidor local; la verificación posterior al push del 2026-12-19 se registra en §9.16 y en la bitácora.

**En producción — `https://laboutiquecatydog.com.ar` (2026-11-06/07):**

| Suite | Resultado | Qué cubrió |
|---|---|---|
| `prod-check.js` | **9/9** | La web renderiza, el carrusel avanza solo, todas las imágenes con medidas, `manifest` + aviso de privacidad + enlaces de WhatsApp, login del panel lleva a GitHub con el scope correcto, 404 con salida, aviso de privacidad completo. **0 errores de JavaScript** |
| `web-test.js` | **28/28** | Catálogo: filtros por mascota y por categoría, buscador, contador, estado vacío, destacados, precio formateado, paginación |
| `web-layout-check.js` | **15/15** | Escritorio y móvil: sin desbordes ni superposiciones |
| `panel-categorias-test.js` | **27/27** | Panel de producción: bloque de categorías de producto, píldoras de mascotas y categorías, interruptor de destacado, identificadores estables |
| `huella-test.js` | **10/10** | Huella legal: es un enlace, apunta a `https://estalingradocorp.com.ar/`, abre en pestaña nueva con `rel="noopener"`, conserva el texto, el panel expone el campo para cambiarla |

**En local (navegador Edge headless sobre el servidor local, con la API de GitHub simulada):** **151 comprobaciones** — panel de productos 36/36 · otras secciones 15/15 · pulido visual 10/10 · categorías 27/27 · web 28/28 · maquetación 15/15 · edición en la vista previa 10/10 · huella 10/10.

**Tanda 2026-11-08 (todo local, headless):** modo local sin login (editor + secciones + Guardar a disco) · borrador viejo migrado (bloque aparece, etiquetas conservadas, marcado como borrador) · píldoras de categorías + Guardar · galería local (24) + subida a disco + ruta `..` rechazada · multiselección (3 imágenes → contador + fotos agregadas) · Destacado alineado + orden fijo de campos · redes en Textos del contacto (edición → borrador de sitio) · buscador web y del panel (tipeo real) · carrusel: fotos agregadas visibles (slides/puntos) + buscador en vista previa · paginación con clic real (paginación anclada, 0 px de corrimiento) · aviso de vista previa auto-oculto · ícono visible en web y ausente en vista previa, Salir → web · **0 errores de JavaScript** en todos los casos.

**Segunda tanda 2026-11-08 (local):** escaneo de estrés sobre copia (34 productos, carrusel de 10 fotos, textos extremos, 5 payloads XSS sin ejecutar) + **auditoría de seguridad** (2 hallazgos corregidos y verificados con exploit simulado; detalle en `guias/INFORME-SEGURIDAD.md`); editor de recorte con zoom 25–400 % (también desde la galería, una por una) y lápiz para editar la foto existente; zoom de tarjetas contenido en el marco; buscador sin doble «✕»; tipear ya no mueve el scroll; botones «Consultar disponibilidad» minimalistas (aprobado); **botón «Filtros»** que pliega/despliega los grupos del catálogo conservando la selección, y **enlaces de soporte** a `estalingradocorp.com.ar/soporte/soporte.html` (pie de la web, barra del panel y login).

**Tanda 2026-11-09 (local, luego publicada):** corrección del bug «al agregar un producto con 4 imágenes solo se cargaba la primera». Causa raíz confirmada con prueba A/B (stash temporal): (a) las listas del panel no implementaban el callback `alElegirMultiple` del selector, así que al confirmar varias imágenes se aplicaba solo la primera; (b) el input de archivos de la PC era de una sola imagen (`files[0]`, sin atributo `multiple`). Corrección: las tres listas que reciben imágenes (productos, fotos de un producto, carrusel/tarjetas) aplican el lote completo — en un producto, **todas las fotos quedan como fotos suyas** — y el input de la PC acepta varios archivos con cola de recorte («Imagen N de M») que los aplica juntos al terminar. Verificado con 4 pruebas headless: galería con 4 (→ 4 fotos), PC con 4 archivos (→ 4 fotos), editar un producto existente (3 → 7 fotos), más regresión de imagen única y del lápiz ✎; **0 errores de JavaScript**. Publicado en `c37ed09` (merge `6d92813` con las publicaciones del panel del cliente, sin conflictos); assets del panel `?v=1cbf82d2`.

**Estabilidad e infraestructura verificadas:** GitHub Pages reconstruye y despliega sin intervención · Cloudflare con SSL válido, `www` → ápex sin loops · HTTPS forzado · documentación interna responde **404** en producción (no es pública) · el repo tiene `main` protegido (no se puede forzar push ni borrar) · existe un **repo privado de respaldo** con el mismo contenido.

**Tanda 2026-11-18 — carrito de pedidos, buscador y panel (probada localmente; se publica el 2026-12-19):** tres suites headless nuevas sobre el servidor local `:8099`, todas en verde:

| Suite | Resultado | Qué cubrió |
|---|---|---|
| `check-carrito.js` | **todas OK** (~45 checks) | Estructura del catálogo y CTA, contador, panel lateral, cantidades, persistencia, mensaje de WhatsApp, producto sin precio, **cambio de precio con confirmación**, producto inexistente, datos corruptos, cantidades inválidas, vaciar, Escape + devolución del foco, buscador (sin acentos, mayúsculas, parcial, descripción), combinación texto+filtro, relevancia y 0 errores JS |
| `check-responsive.js` | **todas OK** | 360 / 768 / 1280 sin scroll horizontal, panel lateral vs. hoja móvil, **sincronización entre 2 pestañas**, pedido largo **sin recorte** + aviso + «Copiar el pedido» |
| `check-admin-pedidos.js` | **todas OK** | Modo local, bloque de pedidos con vista previa en vivo, agrupación de campos, id no editable, campo `mensajeWhatsApp` oculto **pero conservado**, buscador del panel, guardar en carpeta y lectura desde la web, 0 errores JS |

Regresiones existentes (`check-reg.js`, `check-gal4.js`, `check-pc4.js`): OK. `node --check` y JSON válidos en todos los archivos. En esa tanda los assets locales se versionaron con `?v=3a9f2dd7`; **nunca se subieron a `main`** (la producción seguía en `?v=1cbf82d2`). Todo se publica con `?v=242e31de` el 2026-12-19.

**Cierre de la tanda — 2026-11-19 (se publica el 2026-12-19):** suite completa en verde sobre el servidor local `:8099`, con el sitio y el panel revisados además dentro del navegador de OpenCode (0 errores de consola en ambos):

| Suite | Resultado | Qué confirmó |
|---|---|---|
| `check-carrito.js` | **TODAS LAS PRUEBAS OK** | Carrito completo, suma mixta de precios, alineación del botón «Agregar al carrito» |
| `check-responsive.js` | **TODAS LAS PRUEBAS OK** | 360 / 768 / 1280, sincronización entre pestañas, pedido largo sin recorte |
| `check-admin-pedidos.js` | **TODAS LAS PRUEBAS DEL PANEL OK** | Modo local, bloque de pedidos con vista previa, `id` no editable, `mensajeWhatsApp` conservado (datos restaurados al final) |
| `check-reg.js` | **REGRESION OK** (`tiles: 12`) | Regresión del editor de recorte y del lápiz |
| `check-gal4.js` | **PRUEBA GALERIA OK** | Galería y subida de imágenes |
| `check-pc4.js` | **PRUEBA PC OK** | Subida desde la PC |

Comprobaciones de contenido, medidas en el navegador: **total $40.000** con un producto con precio y otro sin precio, **nota «+ 1 producto sin precio: se confirma por WhatsApp»**, **aviso «1 producto está sin precio: el total se confirma por WhatsApp»**, mensaje de WhatsApp con «Total estimado: $40.000 (el precio de 1 producto queda pendiente de confirmación)» y **botones alineados con diferencia 0 px**.

**Causa raíz del fallo intermitente de `check-reg.js` (no era un error del código):** quedaban ~220 procesos `msedge.exe --headless=new` huérfanos ocupando el puerto CDP fijo (9994); la prueba se conectaba a un navegador viejo cuyo perfil conservaba borradores acumulados y fotos de prueba ya borradas. Con el puerto libre y el perfil limpio: `REGRESION OK`. Se limpiaron los procesos headless de prueba (sin tocar el Edge normal), los perfiles temporales y los artefactos de imagen no referenciados.

**Cierre de UI — 2026-11-21 (se publica el 2026-12-19):** total con sans serif profesional y cifras tabulares, filas de producto separadas por líneas, controles agrupados y acciones secundarias con superficies claras; capas del diálogo corregidas (fondo 1050, panel 1060, aviso 1070); botón flotante de WhatsApp oculto de inmediato al abrir el pedido; «Vaciar pedido» y «Cerrar» libres de superposiciones; controles táctiles de 44/42 px, campos de 16 px y panel móvil sin desbordes. La suite completa volvió a quedar en verde, con regresiones nuevas para el hit-testing de los botones y la experiencia a 360 px. En esa tanda los assets locales eran `?v=3a9f2dd7` (no llegaron a `main`); se publica con `?v=242e31de`.

**Revisión final — 2026-11-22 (tanda local; se publica el 2026-12-19):** se corrigieron la confirmación de cambios de precio (antes no se activaba en carritos normales), la generación global de ids al duplicar secciones, la conservación de precios de texto libre, el total «A confirmar» cuando no hay importes conocidos, el aviso de persistencia, la vista previa de solo lectura para el carrito, la restauración de foco al cambiar cantidades y la carrera al reabrir el panel. La publicación no modifica el Worker de Cloudflare.

**Regresión local — 2026-11-25/26:**

| Suite | Resultado | Qué confirmó |
|---|---|---|
| `check-simulador-carrito.js` | **TODAS OK** (2026-11-25) | Apertura directa, catálogo de 11 productos, cantidades, quitar, vaciar, foco, reinicio al cerrar, cierre opcional, secciones ocultas y `BQ_CARRITO` intacto |
| `check-simulador-sincronizacion.js` | **TODAS OK** | El simulador sigue el borrador; editar precio recalcula el filtro; deshacer/rehacer actualizan el pedido de prueba |
| `check-panel-productos-toolbar.js` | **TODAS OK** | «Agregar producto» después de «Sin foto», verde sobrio, orden DOM, escritorio/móvil, anchos 961/1050/1280 sin superposición |
| `check-panel-320.js` | **TODAS OK** | Ficha de producto y simulador sin desborde a 320 px; pestañas ARIA y navegación con teclado |
| `check-worker-local.mjs` | **TODAS OK** (2026-11-25) | Bundle del Worker: formulario 200, credenciales incorrectas 401 legible, credenciales correctas 302 y sin secretos embebidos |
| `check-web-regresion.js` | **TODAS OK** | Catálogo con 11 productos, alta y persistencia del carrito público, vaciado y ausencia de scroll horizontal a 360/768/1280 px |

Verificación manual/navegador 2026-11-26: modal de producto rediseñado abre correctamente, identificador compacto visible, sin overflow reportado en la inspección y consola sin errores; portada pública muestra “Todos los productos / Productos para tu mascota”. Capturas previas en `%TEMP%\\opencode\\panel-productos-toolbar\\` y `%TEMP%\\opencode\\panel-320\\`. Assets locales versionados en `?v=c4be8442` en esa fecha; la tanda quedó sin publicar entonces y se publicó el 2026-12-19 con `?v=242e31de` (§9.16).

**Login publicado y dominio — verificado en solo lectura (2026-11-19):**

| Comprobación | Resultado |
|---|---|
| `GET /auth?provider=password&site_id=laboutiquecatydog.com.ar&client=editor` | **200** con el formulario real («Acceso al panel / Ingresá con tu usuario y contraseña») |
| `POST /auth` publicado con credenciales **falsas** | **401 HTML** con el mensaje «Usuario o contraseña incorrectos. Probá de nuevo.» |
| Parche local de `tools/worker-editor.js` | **401 HTML** con el mensaje «Usuario o contraseña incorrectos. Probá de nuevo.» y los campos de reintento preservados; GET `200` y login correcto `302` verificados |
| Worker al que apunta el panel publicado | `https://sveltia-cms-auth.nicotips27.workers.dev` (correcto) |
| Secretos en el repositorio | **Ninguno**: `ADMIN_USER`, `ADMIN_PASS` y `GITHUB_TOKEN` viven solo en Cloudflare |
| `http://` → `https://` | **301** (HTTPS forzado, activo) |
| `www` → ápex | **301** (sin loops) |
| Ápex y panel | **200** |
| Versión de assets publicada | Hasta el 2026-12-07: `?v=1cbf82d2` (sitio base, sin carrito ni `/clientes/`). **Desde la actualización del 2026-12-19: `?v=242e31de`** (todo el árbol local). La referencia previa a `?v=3a9f2dd7` como versión publicada era errónea: nunca estuvo en `main` |

---

## 5. Problemas conocidos (estado honesto)

| # | Problema | Qué pasa | Impacto | Estado / qué hacer |
|---|---|---|---|---|
| 1 | **Borrador viejo en el navegador** | El panel recuperaba el borrador local **tal cual**, sin adaptarlo al formato nuevo: con un borrador anterior a las categorías, el panel **no mostraba el bloque «Categorías de producto»** | **Alto** (era): si se publicaba desde ahí, se pisaba el catálogo nuevo sin aviso | **Resuelto el 2026-11-08**: `migrarDatos()` adapta borradores, versiones y copias al abrir el panel (categorías, `mascotas[]`, `categorias[]`, `destacado`, sin `etiqueta`) y queda marcado como borrador para revisar |
| 7 | **Login del Worker en blanco** | Si las credenciales no coinciden, el Worker publicado devolvía `401` con cuerpo vacío → **página en blanco** sin mensaje | Medio | **Resuelto y desplegado el 2026-11-22**: `tools/worker-editor.js` devuelve el formulario HTML con un mensaje claro; el GET normal y el login correcto conservan el comportamiento anterior |
| 8 | **Auditoría de seguridad 2026-11-08** | Dos hallazgos corregidos: **CSRF local** (endpoints `/__local/*` sin chequeo de origen: cualquier web podía escribir archivos mientras corre el servidor local; también aceptaba `svg`) y **XSS vía `empresaUrl`** (esquema `javascript:` sin validar). Verificado con exploit simulado | Medio | **Resuelto**; detalle en `guias/INFORME-SEGURIDAD.md` |
| 2 | **Caché de Cloudflare** | Cloudflare y los navegadores cachean `.js` y `.css` **4 horas**; con código viejo y datos nuevos la web «no cambia» | Medio | **Mitigado**: los assets se piden con `?v=<hash>` (`node tools/actualizar-version.js` regenera el hash; hay que commitear el `index.html`/`admin/editor.html` con el código). Los **datos** no tienen el problema (`cache: "no-store"`) |
| 3 | **El navegador del usuario también cachea** | El HTML se cachea 10 minutos: tras publicar, puede seguir viendo la versión anterior | Bajo | Normal: un **Ctrl+F5** alcanza. En el panel, si no aparece algo nuevo, refrescar forzando |
| 4 | **Sin analítica de visitas** | Cloudflare Web Analytics está **apagado a propósito**: su beacon no carga (la CSP del sitio lo bloquea) y el aviso de privacidad declara que no hay cookies ni analítica | Bajo (informativo) | Decisión coherente con el aviso de privacidad. Si se quiere medir tráfico, hay que decidir entre un medidor **sin cookies** o actualizar el aviso de privacidad y la CSP |
| 5 | **Resolución de una foto** | `assets/img/local.jpg` (449×660) puede verse baja de resolución como fondo | Bajo | Revisar en el próximo pase de fotos |
| 6 | **Encuadre de las fotos de producto** | No se hizo un repaso fino de los recortes | Bajo | **Parcialmente resuelto el 2026-12-19**: recortados los bordes blancos de 4 fotos (`alimento-2-30da39-d1bdce.jpg`, `camas-1-42b6ca.jpg`, `camas-2-a282b3-88cce4.jpg`, `d-nq-np-2x-946176-mlu118221925922-102026-620f19.jpg`) con medidas actualizadas en `data/pagina.json`. Queda revisión visual fina y la resolución de `local.jpg` |
| 9 | **Precios opcionales** | El precio de un producto es **opcional**: el catálogo muestra «Precio a consultar» y el carrito **suma los que sí tienen precio**, aclarando abajo cuántos quedan por confirmar. Hoy hay **3 con precio y 4 a consultar** (de 7) | — | **Informativo**: es el comportamiento pedido, no un defecto. El sistema interpreta bien los valores (`20000` → `$20.000`); los textos ambiguos (`Desde $8.000`) se tratan como precio a consultar **sin inventar importes**. El cliente carga los precios cuando quiere |
| 10 | **Tanda 2026-11-18/22** | El carrito, el buscador nuevo, el panel moderno y la revisión final de precios/accesibilidad | — | **Se publica en la actualización del 2026-12-19** (antes estaba solo en local: verificado el 2026-12-19 que `main` seguía en `f3f3f8a` / `?v=1cbf82d2` sin carrito). Un push **no** toca el Worker, DNS ni los secretos de Cloudflare |
| 11 | **Código real del Worker capturado** | `tools/worker-editor.js` ya es el bundle del Worker con modo `provider=password`; el original sin parche quedó en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js` | — | **Resuelto en el repo y desplegado**: no hay valores de secretos, solo nombres de variables. El archivo actual incluye el parche del `401` |
| 12 | **Datos de contacto incompletos** | `negocio.phone` está vacío (el pie muestra solo WhatsApp y correo). El pin del mapa y los enlaces de redes están cargados pero **no verificados contra la realidad** | Bajo | Revisar antes de publicar: si el local tiene teléfono fijo, cargarlo; confirmar el pin (`negocio.mapsQuery`) y que los enlaces de `redes` existan |

> Los problemas de publicación históricos están resueltos; los pendientes restantes son mejoras, datos por confirmar o tareas externas con el cliente.

---

## 6. Lo que falta para la entrega

### 6.1 Código y calidad

- [x] ~~Migrar los borradores antiguos al abrir el panel~~ → **hecho el 2026-11-08** (`migrarDatos()`, ver §5).
- [x] **Publicar la tanda del 2026-11-18/22** (carrito de pedidos, buscador nuevo, panel moderno y revisión final): **publicada en la actualización del 2026-12-19** con assets `?v=242e31de`. La tanda nunca había estado en `main` (que seguía en `f3f3f8a` / `?v=1cbf82d2`); la referencia previa a `?v=3a9f2dd7` como versión publicada era errónea. La publicación en GitHub Pages **no toca el Worker de Cloudflare** (`CNAME` y `_config.yml` intactos; DNS/SSL/Worker fuera del repo).
- [x] **Worker: desplegar el mensaje del login incorrecto**. El bundle real de `tools/worker-editor.js` fue desplegado; las variables y secretos se conservaron y el POST incorrecto devuelve `401` HTML con el mensaje. El original está respaldado en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js`.
- [x] **Tanda local 2026-11-25/26 publicada el 2026-12-19:** modo «Editar», tablero de productos, simulador aislado, rediseño minimalista del modal de producto, copia pública “Todos los productos” y **sección “Nuestros clientes”** (subpágina `/clientes/`, franja en la portada y pestaña «Clientes» del panel), junto con el recorrido vertical y los ajustes posteriores (§9.5–§9.15 y §9.16).
- [x] **“Nuestros clientes” implementado y publicado el 2026-12-19:** subpágina `/clientes/` (`clientes/index.html`, `css/clientes.css`, `js/clientes.js`) **como trayectoria** (recorrido vertical en zigzag, la más antigua arriba), franja compacta en la portada (`js/render.js` + `js/main.js`) y pestaña **«Clientes»** del panel (`admin/editor-clientes.js`), con `data/clientes.json` como tercer documento de primera clase (borrador, historial, copias, versiones, conflictos y publicación). Regla de publicación: **aprobada + visible + con consentimiento + foto + texto alternativo**. Con `historias: []`, el enlace «Clientes» se oculta y `/clientes/` muestra el estado vacío con contador «0 historias»; `/clientes/` ya está en `sitemap.xml`.
- [x] **Ajustes previos a publicar del 2026-12-19 publicados en la actualización del 2026-12-19** (ver §9.15 y §9.16): hero «Todo para ellos.», logo `logo-b00865.png`, «Clientes» oculto sin historias publicables, `data/clientes.json` en `historias: []`, fotos del modal corregidas, bordes blancos recortados en 4 fotos y Worker local con límite de intentos y cabeceras de auth (este último **sin desplegar**). Se integró `origin/main`, se agregaron los 15 archivos nuevos y quedaron fuera las 10 imágenes sin referencia.
- [ ] **Pendiente en Cloudflare (lo administra el CEO; no toca el repo):** regla definitiva de rate limiting de **3 intentos/min por IP** en `/auth` (la del Worker es en memoria por isolate) y cabeceras defensivas **P2** del sitio (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`), aceptadas para aplicar luego. El Worker desplegado sigue siendo el del 2026-11-22.
- [ ] **Datos de contacto para revisar antes de publicar:** `negocio.phone` vacío (cargar el fijo si hay) · pin del mapa (`negocio.mapsQuery`) · enlaces de `redes`.
- [ ] Pase de calidad visual: revisión fina de encuadre (los bordes blancos de 4 fotos ya se recortaron el 2026-12-19) y resolución de `local.jpg`.
- [ ] Purga opcional de la caché de Cloudflare (dejaría de quedar código viejo servido con URLs sin `?v=`).

> **El precio no es un pendiente:** es **opcional por diseño**. El carrito lo entiende (suma los que tienen precio y aclara los que no). El negocio carga los precios cuando quiere; nunca se inventa un importe.

### 6.2 Marketing y presencia (lo siguiente; fuera del código, requiere al cliente)

- [ ] **Google Search Console** con el dominio nuevo: propiedad de tipo **Dominio** (verificación con un registro **TXT** que da Google → se agrega en el DNS de Cloudflare), enviar `sitemap.xml` y pedir la indexación. La propiedad anterior ya no sirve (esa URL redirige).
- [ ] **Google Business Profile**: alta y reclamo de la ficha del local (nombre, dirección, teléfono, horarios, fotos, categoría «Tienda de mascotas»). Es el factor #1 para búsquedas locales del tipo *pet shop cerca mío*; la verificación puede tardar días o semanas.
- [ ] **Guía corta al cliente**: video o PDF con la rutina del panel (entrar → editar → publicar).

### 6.3 Legal, contratos y cuentas (fase posterior — no en esta tanda)

- [ ] Firmar el **contrato de licencia de uso** (modelo en `guias/CONTRATO-LICENCIA-USO.md`; se completa **fuera del repositorio**, que es público).
- [ ] Firmar la **autorización de dominio** (`guias/AUTORIZACION-DOMINIO.md`).
- [ ] **Transferir el dominio** a nombre del cliente (NIC.ar: requiere el CUIT del cliente; $8.500; el destinatario tiene 4 días para aceptar la transferencia).
- [ ] Datos de inscripción del cliente (CUIT, Clave Fiscal nivel 2, razón social, domicilio legal, teléfono, email, DNI del representante).
- [ ] Validar con el contador el texto del **libro de reclamos virtual** (Ley 27.266: no se pudo verificar en fuente oficial).
- [ ] Cuando **Estalingrado Corp** tenga inscripción en ARCA: completar CUIT y domicilio en el contrato, la carta y los documentos legales.

### 6.4 Cuentas

- [ ] Que el cliente entre con su propia cuenta al panel y **practique un cambio real** (texto + foto + producto clasificado).
- [ ] Activar **2FA** en la cuenta técnica de GitHub de Estalingrado Corp (la cuenta que publica).
- [ ] Guardar el marcador del panel en el celular del cliente.
- [ ] Opcional: traspaso de la cuenta técnica y del Worker al cliente — está documentado y no es necesario para operar.

---

## 7. Cómo revisarlo en 10 minutos

1. **La web**: <https://laboutiquecatydog.com.ar/>
   - Abajo del buscador, los filtros de categoría (**Todas · Alimentos · Descanso · Transporte · Accesorios · Juguetes**) y los de mascota (**Todos · Perros · Gatos**): combinarlos, escribir en el buscador y ver el contador.
   - Verificar que el precio se formatea (`$12.000`) y que los **destacados** salen arriba con la etiqueta «Destacado».
   - En el pie, la línea **«© 2026 Estalingrado Corp…»** es un enlace que abre `https://estalingradocorp.com.ar/` en otra pestaña.
   - Revisar `/privacidad.html`, `/terminos.html` y una URL inexistente (debe dar la página 404 con salida a WhatsApp).
   - Revisar `/clientes/`: la **trayectoria** (día en el eje, foto y texto de cada historia), la apertura de una historia (visor) y las flechas **← →** y **Esc**. Si todavía no hay historias cargadas, debe decir «Todavía no hay historias publicadas».
2. **El panel**: `https://laboutiquecatydog.com.ar/admin/editor.html` → «Entrar con usuario y contraseña» (o **ícono de usuario** arriba a la derecha de la web).
   - Sección **Productos** → modo **«Editar»** → debe verse el bloque **«Categorías de producto»** como píldoras (las mismas que ve la gente debajo del buscador).
   - Tocar el ícono de un producto → la ventanita con **«Para qué mascotas»**, **«Categorías de producto»**, **«Destacado»** y **«Precio»**, en ese orden.
   - En **local** (`localhost`): entra directo en **modo local** («Guardar en esta carpeta» escribe en disco; galería y subida de imágenes también locales).
   - Pestaña **«Clientes»**: agregar una historia de prueba, desmarcar el **consentimiento** (el aviso debe decir que no se va a publicar) y **deshacer** (el aviso vuelve al estado anterior).
   - Botón **«?»**: ayuda integrada del panel.
3. **Móvil**: repetir la revisión en pantalla chica (menú, carrusel, filtros, grilla de productos).

**Y la tanda del 2026-11-18, en local** (`node tools/serve.js . 8099`):

4. **El carrito**: agregar dos productos → el contador del header sube → abrir el panel → cambiar cantidades → recargar la página (**el pedido sigue ahí**) → «Enviar pedido por WhatsApp» (se abre con el pedido completo; **el carrito no se vacía**) → «Vaciar pedido».
5. **El panel de pedidos**: «Datos del local» → bloque **«Mensaje general de pedidos por WhatsApp»**: escribir el mensaje inicial y ver la **vista previa** cambiar al instante; guardar y recargar la web para ver el nuevo texto en el pedido.
6. **El buscador**: escribir «nutricion» (sin tilde), «CAMAS» (mayúsculas), dos palabras juntas («cama acolchada») y un término inexistente (estado vacío).

---

## 8. Decisiones de fondo (para no revisarlas de nuevo)

- **El contenido vive en JSON, no en el HTML**: permite editarlo todo desde un panel sin tocar código y sin build.
- **Un solo panel** (el visual). El CMS anterior (Sveltia) se retiró y quedó integrado en el visual; `/admin/` redirige allí.
- **El login publicado es usuario y contraseña** contra el Worker de Cloudflare: las credenciales del negocio no se guardan en el sitio ni en el repo.
- **La llave del login y de publicación (Worker + cuenta técnica) queda en la cuenta del desarrollador**: para que el cliente no tenga que administrar Cloudflare. El traspaso está documentado por si lo pide; el flujo OAuth heredado solo se conserva como compatibilidad.
- **El dominio propio está a nombre del desarrollador por ahora**: por eso la carta de autorización es el documento clave antes de la entrega.
- **La reserva de derechos del software es de Estalingrado Corp**; la marca y el contenido del negocio siguen siendo del cliente.
- **El repo es público** (lo exige GitHub Pages en el plan gratuito): por eso la documentación interna no se publica y los documentos con datos del cliente se firman fuera del repositorio.
- **Sin analítica ni cookies**: es lo que declara el aviso de privacidad y lo que hace el sitio.

---

## 9. Estado de git

| Dato | Valor |
|---|---|
| Rama de publicación | `main` (protegida: no se permite force-push ni borrado) |
| Último commit | Hasta el 2026-12-07: `origin/main` en `f3f3f8a` (sólo `data/pagina.json`). `HEAD` local estaba en `2a1d4c4` (1 commit detrás, árbol reconciliado, §9.11). **Actualización 2026-12-19:** se avanzó `main` a `f3f3f8a` conservando el árbol local y se publicó esta actualización (ver §9.16; hash del commit en la bitácora) |
| Commits recientes | `12-19` actualización (todo el árbol local, `?v=242e31de`) · `f3f3f8a` edición del cliente (2026-12-07) · `2a1d4c4` documentación de fotos múltiples (2026-11-10) · `6d92813` merge del panel del cliente · `c37ed09` carga de varias fotos por producto (2026-11-09) |
| Remotos | `origin` (GitHub Pages) y `respaldo` (repo privado de respaldo) — **contenido idéntico** |
| Publicación | `git push origin main` → GitHub Pages reconstruye solo (~1 min) |
| **Regla al tocar CSS o JS** | correr `node tools/actualizar-version.js` y **commitear el `index.html`/`admin/editor.html` junto con el código** (los assets se piden con `?v=<hash>` para vencer la caché de 4 h de Cloudflare) |
| Documentación | `README.md` (técnico) · `BITACORA.md` (historial por día) · `guias/` (este informe, entrega, seguridad, contratos) — **toda excluida de la publicación web** |
| Regla de esta tanda | Publicar el código y la documentación en GitHub Pages **sin tocar el Worker de Cloudflare, DNS ni secretos**. El backup local de datos permanece en `_backup/carrito-2026-11-18/` |
| Estado publicado (2026-12-19) | **Publicado en la actualización del 2026-12-19** (assets `?v=242e31de`): «Nuestros clientes» (subpágina `/clientes/` en estado vacío, `data/clientes.json` con `historias: []`, franja y pestaña «Clientes»), el rediseño del recorrido de `/clientes/` (§9.5), el logo definitivo (`logo-b00865.png`, §9.8 y §9.15), «Datos del local» por tareas (§9.9), las secciones de la portada por tareas (§9.10), la reconciliación local de `data/pagina.json` (§9.11), «Editar → Productos» con el mismo lenguaje de bloques (§9.12), los ajustes previos a publicar del 2026-12-19 (§9.15) y la tanda del 2026-11-18/22 (carrito, buscador y panel moderno), que antes **no estaba en `main`**. La publicación anterior (hasta el 2026-12-07) era `f3f3f8a` / `?v=1cbf82d2`, sin carrito ni `/clientes/` (404). `CNAME` y `_config.yml` intactos; Worker de Cloudflare sin desplegar |
| Publicación 2026-12-19 | `git fetch origin` y avance de `main` a `origin/main` (`f3f3f8a`) conservando el árbol local ya reconciliado · `git add` de los 15 archivos nuevos requeridos + archivos trackeados modificados · fuera las 10 imágenes sin referencia (`logo-marca.png`, 5 originales y 4 fotos de prueba de Clientes) · commit y push normal (nunca `--force`; `main` está protegida) · **no** se redespliega el Worker de Cloudflare · verificación post-push en §9.16 |
| Revisión visual | Sitio y panel abiertos en el navegador de OpenCode (`http://localhost:8080/` y `/admin/editor.html`), **0 errores de consola** en la verificación realizada |

---

## 9.1 QA completo previo a la publicación — 2026-12-04

Ejecutado con la skill `web-qa-testing`, sobre el servidor local con el árbol actual. Alcance: **QA completo** (previo a publicar), no smoke.

### 9.1.1 Automatizaciones existentes ejecutadas

| Suite | Resultado | Qué cubre |
|---|---|---|
| `run-clientes-suite.js` → `check-clientes.js` | **CLIENTES OK** (~55 checks) | Reglas de publicación, trayectoria, visor con teclado y foco, franja de portada, pestaña Clientes del panel, pie del editor, deshacer, 320 px |
| `run-clientes-suite.js` → `check-clientes-vacio.js` | **CLIENTES VACIO OK** | Estado vacío de la web y del panel (se omite cuando el archivo tiene historias reales) |
| `check-panel-320.js` | **PANEL 320 PX OK** | Pestañas con ARIA y teclado, ficha de producto y simulador dentro de 320 px |
| `check-panel-productos-toolbar.js` | **PANEL PRODUCTOS OK** | «Agregar producto» junto a los filtros, verde sobrio, orden DOM, anchos 961/1050/1280 sin superposición |
| `check-simulador-carrito.js` | **SIMULADOR CARRITO OK** | Catálogo, cantidades, quitar, vaciar, foco, reinicio, `BQ_CARRITO` intacto |
| `check-simulador-sincronizacion.js` | **SINCRONIZACION DEL SIMULADOR OK** | El simulador sigue el borrador; deshacer/rehacer |
| `check-web-regresion.js` | **WEB REGRESION OK** | Catálogo con 7 productos, carrito público, sin scroll horizontal a 360/768/1280 |

### 9.1.2 Flujos principales (recorridos en el navegador)

| Flujo | Resultado |
|---|---|
| Navegación de la portada (enlaces internos, anclas, externos) | OK: 41 enlaces, 0 sin `href`, 0 `javascript:`, 0 `target=_blank` sin `noopener` |
| Menú «Clientes» → baja a la franja de la portada | OK: desplaza 3339 px, la franja queda visible y el menú la marca activa |
| Botón «Ver todas las historias →» → subpágina | OK: lleva a `/clientes/` |
| Buscador del catálogo | OK: «alimento» deja 2 tarjetas visibles |
| Filtro por mascota | OK: filtra y restaura con «Todos» |
| Carrito: agregar → abrir → total → vaciar | OK: 1 ítem, total con política «A consultar», persistencia en `localStorage`, estado vacío con texto y acción |
| Deep link `/clientes/` directo | OK: 4 hitos |
| Modales del panel (ayuda) | OK: `role="dialog"`, `aria-modal`, `aria-labelledby`, foco dentro al abrir, **Escape cierra** |

### 9.1.3 Estados de carga, error y vacío

| Estado | Resultado |
|---|---|
| Carrito vacío | OK: mensaje diseñado («Tu pedido está vacío») con acción siguiente |
| Galería/buscador sin resultados | OK: estado vacío del catálogo |
| Error de red al cargar JSON | Presente en código (`mostrarError`), no forzado en esta pasada |
| 404 | El servidor local responde texto plano; en producción GitHub Pages sirve su 404 |

### 9.1.4 Responsive (Edge headless, `Emulation.setDeviceMetricsOverride`)

| Ancho | `document.scrollWidth` | Desbordes |
|---|---|---|
| 1440 | 1440 | 0 |
| 1280 | 1280 | 0 |
| 768 | 768 | 0 (18 elementos `fuera` corresponden al menú off-canvas desplazado; ver 9.1.6) |
| 390 | 390 | 0 (ídem) |
| 360 | 360 | 0 (ídem) |

**Sin scroll horizontal en ningún viewport**, en portada y en `/clientes/`.

### 9.1.5 Accesibilidad básica

| Comprobación | Resultado |
|---|---|
| Un solo `h1` por página | OK (portada, /clientes/, panel) |
| Jerarquía de encabezados | OK (H1 → H2 → H3, sin saltos) |
| Imágenes sin `alt` | 0 en portada y `/clientes/`; en /clientes/ la única sin `width`/`height` es la del visor oculto |
| Botones sin nombre accesible | 0 (58 en portada, 104 en panel) |
| Inputs sin nombre accesible | 0 (el buscador tiene `aria-label="Buscar productos"`) |
| Foco visible, sin trampas | OK en modales del panel (entra y sale) |
| Escape cierra overlays | OK (modal de ayuda) |
| `prefers-reduced-motion` | OK: `/clientes/` desactiva transiciones y deja el camino dibujado |

### 9.1.6 Consola y red

- **0 errores de consola** en portada, `/clientes/` y panel.
- **0 requests fallidos** (sin 404/500/CORS) en las tres superficies.
- `robots.txt` (200) excluye `/admin` y `guias/`; `sitemap.xml` (200) público.

### 9.1.7 Hallazgos del QA (priorizados)

| # | Prioridad | Hallazgo | Detalle | Acción sugerida |
|---|---|---|---|---|
| Q1 | **P2 (mejora)** | Menú off-canvas «visible» fuera de pantalla | A ≤768 px, `.main-nav` está `position: fixed` con `translateX(357px)` y **`visibility: visible` / `opacity: 1`**: sus enlaces son enfocables con teclado sin verse (foco invisible) y un lector de pantalla puede anunciarlos | Añadir `visibility: hidden` (y `inert` o `aria-hidden`) al cerrar, y `visibility: visible` al abrir. No hay scroll horizontal, así que **no es un defecto visual**: es de accesibilidad |
| Q2 | **P3 (pulido)** | `sitemap.xml` no incluye `/clientes/` | La subpágina existe y es indexable pero no está en el mapa del sitio | Añadir la entrada al publicar (el `lastmod` del índice está en 2026-11-05) |

**Verificado sin problemas:** todo lo demás del checklist (flujos, estados, responsive, accesibilidad, consola/red).
**No verificado:** login real con credenciales en producción (no se probaron exploits contra entornos desplegados); comportamiento con JavaScript desactivado más allá de lo que ya degrada el render; rendimiento con Lighthouse (no se usa en el proyecto).

---

## 9.2 Revisión de seguridad de la superficie web — 2026-12-04

Ejecutada con la skill `web-security-audit` en modo de revisión focalizada, sobre el árbol local. Alcance aplicado: frontend (HTML/JS/CSS), endpoints locales de previsualización, login del Worker, subida de imágenes y configuración/cabeceras. **No** se probaron exploits contra entornos desplegados.

### 9.2.1 Revisado sin hallazgos

| Categoría | Resultado |
|---|---|
| **Secretos** | No hay claves ni tokens en el código ni en los bundles públicos. `ADMIN_USER`, `ADMIN_PASS` y `GITHUB_TOKEN` viven solo como variables del Worker en Cloudflare; no aparecen en el repo. El token de sesión vive en `sessionStorage` (no en `localStorage`), en el fragmento de la URL |
| **XSS** | Todo el contenido de los JSON se escapa antes de insertarse (`&`, `<`, `>` y `"`); los enlaces pasan por `hrefSeguro()` (solo `/`, `#`, `http(s):`, `mailto:`, `tel:`) y la subida local rechaza `svg`. Sin `eval`, `new Function` ni `document.write` |
| **CSP** | Presente y estricta en `index.html`, `clientes/index.html` y `admin/editor.html`: `default-src 'self'`, `script-src 'self'` + un `sha256` para el único script inline, **sin `unsafe-inline` ni `unsafe-eval` en scripts**, `object-src 'none'`, `base-uri 'self'`. El panel añade `connect-src https://api.github.com` |
| **Path traversal** | `tools/serve.js` valida que la ruta resuelta caiga dentro de la raíz (archivos estáticos y endpoints `__local/*`) |
| **CSRF local** | `POST /__local/guardar` y `POST /__local/subir-imagen` exigen **origen local** y **`Content-Type: application/json`** (un pedido cruzado con ese tipo dispara preflight CORS, que el servidor no aprueba) |
| **Subida de archivos** | Bloqueo de `..` y de extensiones fuera de `jpg/jpeg/png/webp`, límite de 12 MB, nombre de archivo no controlado por el usuario en contenido, `X-Content-Type-Options: nosniff` |
| **Estado por GET** | No hay mutaciones por GET: los cambios son `POST` |
| **Debug en producción** | Sin stack traces ni mensajes de error técnicos expuestos al usuario final |

### 9.2.2 Hallazgos (priorizados)

| # | Prioridad | Hallazgo | Escenario de abuso concreto | Corrección mínima sugerida |
|---|---|---|---|---|
| S1 | **P2 (medio)** | **Sin límite de intentos en el login** del Worker | Un script puede probar credenciales contra `/auth` sin límite; la contraseña es el único control | **Mitigado en local desde 2026-12-19** en `tools/worker-editor.js` (3 intentos fallidos/min por IP en memoria → `429` con `Retry-After`; sin desplegar). La regla **definitiva** sigue siendo de **rate limiting en el borde de Cloudflare** (3 intentos/min por IP en `/auth`): configuración del panel de Cloudflare, **no toca el código ni el repo**; la administra el CEO. Junto con las cabeceras defensivas P2 del sitio (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`), aceptadas para aplicar luego |
| S2 | **P3 (bajo)** | La cookie `csrf-token` del Worker lleva `Secure` | Al probar en `http://localhost` el navegador no la envía: no afecta producción (HTTPS), solo las pruebas locales | Documentado. No cambia el comportamiento publicado |
| S3 | **P3 (bajo)** | El servidor local acepta peticiones **sin** cabecera `Origin` | Un proceso no-navegador en la máquina podría escribir `data/*.json` mientras corre el servidor de previsualización | Aceptable para un servidor de desarrollo local. Si se quiere endurecer, exigir `Origin` siempre presente |
| S4 | **P3 (informativo)** | El visor de `/clientes/` crea un `<img src="">` oculto | No es alcanzable por el usuario (está en el modal cerrado) | Sin acción |

**Resumen:** la superficie web está endurecida de forma razonable para un sitio estático con panel. El hallazgo que **conviene cerrar antes de publicar** es **S1**: desde el 2026-12-19 está **mitigado en el Worker local** (límite de 3 intentos fallidos/min por IP en memoria y cabeceras de auth), pero la regla **definitiva** sigue siendo **configuración de Cloudflare** en el borde (la del Worker es por isolate); no requiere tocar el repo.

---

## 9.3 `/clientes/` rediseñado como camino horizontal — 2026-12-04

Pedido del cliente: la página se veía "muy blanca y con mucho espacio arriba", las tarjetas le parecían genéricas y cuadradas, y quería que el recorrido fuera **hacia la derecha** en vez de hacia abajo. Se mantienen clases, orden del HTML, visor y reglas de publicación.

### 9.3.1 Qué cambió

| Problema que se veía | Solución |
|---|---|
| Tres bloques de aire antes de la primera historia (hero de hasta 104 px + franja + cabecera de sección) | Una sola banda compacta con degradado suave, y de paso de aire un **sello real**: "Desde " + el año de la historia más antigua, calculado de los datos |
| "Muy blanca": las tarjetas flotaban sobre el fondo liso | El carril va sobre una **banda-pista** teñida y redondeada que hace de suelo |
| Recorrido hacia abajo, se leía como una lista | **Carril horizontal** con `scroll-snap`: dedo en el celu, arrastre o rueda en la compu. Cada giro de rueda o flecha avanza una estación |
| Tarjetas genéricas y cuadradas | Foto en **arco** y apaisada (como son las fotos reales), **radios desiguales** (26/8 px en diagonal), **numeral de estación** enorme y apenas insinuado atrás del texto, y **escalón** arriba/abajo alternado |
| La línea casi no se veía: pasaba por el medio y las tarjetas la tapaban (sólo se veía en los huecos de 30 px) | **Franja del camino por debajo de todas las tarjetas**, con dos líneas: la base gris (recorrido entero) y la roja (parte ya recorrida). Los nodos caen sobre ella, en el hueco entre tarjetas |
| — | La estación por la que va el recorrido se **enciende**, y toda la tarjeta abre la historia (antes sólo la foto) |

### 9.3.2 Pruebas

- `check-clientes.js` en verde. **Se ajustó una aserción**, la de desbordes: antes exigía que ningún elemento de `.cl-trayectoria *` estuviera fuera de la pantalla, y un carril horizontal por definición tiene tarjetas a la derecha. Ahora comprueba que **la página no tenga scroll horizontal** y que el contenedor del carril entre en pantalla. Es el único cambio en las pruebas.
- Las 5 regresiones (`check-panel-320`, `check-panel-productos-toolbar`, `check-simulador-carrito`, `check-simulador-sincronizacion`, `check-web-regresion`) en verde.
- Responsive 1440 / 1280 / 1024 / 768 / 390 / 360 / 320: **sin scroll horizontal de la página** en ninguno.
- Interacción verificada en Edge headless: flechas ← → (cada una avanza una estación), arrastre con mouse (y si se arrastra de verdad el clic que suelta no abre la historia), rueda con salida en los bordes (al final del carril le devuelve el scroll a la página), clic en el texto de la tarjeta abre la historia, Escape cierra el visor.
- `prefers-reduced-motion`: el camino queda dibujado completo, la barra de progreso se oculta, y el carril sigue funcionando (la estación activa se sigue actualizando).
- 0 errores de consola y 0 pedidos fallidos en portada, `/clientes/` y panel.
- La vista previa del panel (`BQClientesWeb.renderizar`) funciona con el carril nuevo: muestra todo ya visible y el camino dibujado completo.

### 9.3.3 Correcciones aplicadas a los hallazgos de la auditoría

| # | Antes | Ahora |
|---|---|---|
| **Q1** | A ≤768 px el panel lateral del menú quedaba `visibility: visible` fuera de pantalla: sus enlaces eran enfocables con el teclado sin verse | `visibility: hidden` cerrado / `visible` abierto, con `visibility` dentro de la misma transición (la animación de salida no se corta). Además `inert` desde `js/main.js`, sólo en el corte móvil: arriba de 860 px el mismo `<nav>` es la barra normal del escritorio |
| **Q2** | `sitemap.xml` no incluía `/clientes/` | Entrada agregada con `lastmod` 2026-12-04 |
| **S1** | Sin límite de intentos en el login | Lo cierra el cliente con una regla de rate limiting en el borde de Cloudflare (configuración, no toca el repo) |

## 9.4 Incidente del login del panel publicado (2026-12-07) y estado de Git

### 9.4.1 Qué pasó, en dos partes

| Parte | Síntoma | Causa verificada | Resolución |
|---|---|---|---|
| 1 | «La sesión venció o el token no es válido. Volvé a iniciar sesión.» al entrar al panel publicado | El secreto `GITHUB_TOKEN` del Worker estaba vencido/revocado: GitHub devolvía **401** en `/user`, `/repos/…` y `/contents/…` | El CEO renovó el PAT y actualizó el secreto en Cloudflare |
| 2 | El panel entraba pero «No se pudo publicar: HTTP 403 al publicar» | El PAT fine-grained tenía lectura y no escritura: GitHub devolvía **403 `Resource not accessible by personal access token`** | El CEO ajustó los permisos del PAT a *Contents: Read and write* |

**Puntos que no hubo que tocar:**
- **La contraseña del cliente no cambió.** El usuario real es `Admin` (A mayúscula) y el login siguió respondiendo `302` durante todo el incidente. `ADMIN_USER` / `ADMIN_PASS` no se modificaron.
- **El sitio publicado no se movió:** `editor.js`, `styles.css` y `main.js` siguen en `?v=1cbf82d2`, y `/clientes/` sigue en **404** (el rediseño local no salió).
- **El Worker no se redesplegó:** los secretos se actualizan al instante y conservan los demás bindings.
- El token que había en esta máquina (`gh`, cuenta `valentinassilva277-oss`) tiene **sólo lectura** sobre el repo de la empresa: no sirve para publicar.

**Mejora lograda:** la llave de publicación ahora pertenece a la cuenta **`Estalingradocorp`** (tipo `User`, la cuenta de la empresa) y no a una personal.

**Verificación final (2026-12-07/08):** login → `302`; sonda de escritura con sha inválido (que no puede escribir nada) → **`409`**, es decir "tiene permiso y sólo falla el sha de prueba". Y el panel publicó de nuevo: commit `f3f3f8a`.

**Pendientes que deja:**
- **Rotación del PAT**: pedir al CEO la fecha de vencimiento y agendarla (los fine-grained expiran).
- **S1 (rate limiting)**: sigue sin configurar; va en el borde de Cloudflare, es configuración y no toca el repo.
- **Mensaje del panel**: «La sesión venció» confunde dos causas distintas (caducó la sesión del navegador vs. el token de publicación del servidor no sirve). Se puede separar en una tanda autorizada, junto con el rediseño.

### 9.4.2 `git fetch` y propuesta de reconciliación de `data/pagina.json`

El remoto avanzó `2a1d4c4` → **`f3f3f8a`** ("Editor visual: actualizar secciones de la portada", sólo `data/pagina.json`, 94 líneas menos). Como el working tree local también modifica ese archivo, hay que reconciliar antes de commitear.

**Lo que hizo la edición publicada (remoto):**
- Quitó la foto `assets/img/accesorios-1.jpg` del producto «Accesorios y más» (queda sólo `accesorios-2.jpg`).
- Quitó 4 productos de prueba: «Paisaje Salta», «estatua», «preubaaa» y «Producto nuevo».

**Lo que tenemos en local sobre el mismo archivo:**
- Los **mismos 4 productos de prueba eliminados** (coinciden, no hay conflicto).
- `id` y `presentacion` agregados a los 7 productos (el panel de Clientes los necesita para vincular productos).
- El bloque nuevo `{ "tipo": "clientes", "id": "clientes", … }` después de `productos`.
- Título del hero sin asteriscos: «Todo para perros y gatos, en un solo lugar».
- Textos de la sección productos: eyebrow «Todos los productos», título «Productos para tu mascota», intro «Explorá todos los productos disponibles…».

**Única divergencia real:** la foto `assets/img/accesorios-1.jpg` de «Accesorios y más» (el cliente la quitó en el remoto y localmente seguía presente).

**Propuesta (NO aplicada todavía):** tomar como base la versión remota (`origin/main:data/pagina.json`) y re-aplicar encima sólo nuestros 5 grupos de cambios locales (ids + presentacion, bloque clientes, título del hero, textos de productos, y los 4 productos de prueba que ya están fuera en ambas versiones). Resultado: se conserva la edición publicada del cliente y no se pierde ningún cambio local. Detalle y verificación en `guias/RECORRIDO-CLIENTES.md`, sección "Etapa 0".

## 9.5 Rediseño de Clientes: camino vertical en zigzag (implementado en local, 2026-12-09)

**Aprobado el 2026-12-08 e implementado en local el 2026-12-09.** Reemplaza el carril horizontal de §9.3.
**Guía técnica completa** (API de los módulos, DOM, geometría, recálculo, CSS, fallos y QA con valores
medidos): **`guias/RECORRIDO-CLIENTES.md`**.

- **Módulos nuevos:** `js/cliente-tarjeta.js` (tarjeta compartida web/portada/panel),
  `js/cliente-senda.js` (medición, curva Bézier, trazo progresivo, recálculo) y
  `js/clientes-portada.js` (mini en la home, re-montaje tras re-render, clic a `/clientes/`).
  `js/clientes.js` conserva datos, reglas de publicación, visor y `BQClientesWeb`.
- **El SVG no tiene `viewBox` fijo:** se escribe con las dimensiones medidas del contenedor en cada
  recálculo; las anclas se miden del bloque de la foto (`.cl-estacion-media`) y soportan cualquier
  cantidad de historias sin posiciones programadas.
- **Estética:** impares con foto en arco (máx. 320 px) y pares en disco (máx. 240 px), fecha en la línea
  de datos (ya no tapa la foto), un solo acento, sin animaciones permanentes y con
  `prefers-reduced-motion`.
- **Portada:** la franja es un mini recorrido con la misma tarjeta y motor; el CTA y «Ver la historia»
  llevan a `/clientes/`.
- **Cinco fallos corregidos durante la verificación:** nodos corridos por el `transform` de entrada,
  estación invisible con saltos de scroll, trazo que no llegaba al final, especificidad del mini y
  foto sobredimensionada con la fecha encima.
- **Verificado en local:** nodos con desviación 0, trazo al 100 % al final, 0 errores de consola y sin
  desborde horizontal a 320 y 768 px, en `/clientes/` y en la portada.

**Pendiente:** resto del QA (reduced-motion en runtime, más anchos, teclado del visor, 2/10/20 historias
en memoria), el rediseño del panel y de la ficha individual, y la reconciliación de `data/pagina.json`
(§9.4.2, sigue sin aplicar). **Nada publicado: sin commit, sin push, sin deploy.**

## 9.6 Inicio de la página: análisis y tanda 1 (2026-12-10)

Revisión del hero (`data/pagina.json`, `js/render.js`, `js/main.js`, `css/styles.css`) con criterio de
página profesional, discutida y aprobada por el usuario. **Decisiones: quitar el efecto de escritura del
título y llevar el botón secundario a productos.** Quedan para tandas posteriores la tipografía fina
(pesos de Playfair, interlineado del H1), el autoplay del carrusel y el encuadre de las fotos, que se
revisa con el usuario y no a ciegas.

**Corrección posterior del usuario (misma fecha):** el eyebrow no debía decir «Tienda de mascotas en
Salta» sino **«Tienda para mascotas»**, y la línea con dirección y horario bajo el título **no se ve
profesional**: esos datos ya están en Contacto y repetirlos en el hero sobra. Se retiró el bloque
`.hero-datos` completo y el subtítulo volvió a la descripción publicada, sin barrio ni WhatsApp.

**Lo que se verificó que ya estaba bien y no se tocó:** estructura texto/foto 45/55, Playfair + Inter,
`preload` con `imagesrcset`/`imagesizes`, carrusel con teclado, swipe, pausa con pestaña oculta y
`prefers-reduced-motion`, y el CTA principal de WhatsApp.

**Cambios aplicados (tanda 1):**

| Cambio | Archivo | Detalle |
|---|---|---|
| Typewriter eliminado | `js/main.js` | `setupIntro()` queda en la cascada de entrada (`is-entered`); se borran caret, reescritura carácter a carácter y watchdog. También la referencia a `is-typed` en `BQPreview` |
| Sin salto de layout | `css/styles.css` | Se quita `min-height: 1.1em` del `.hero-title` y las reglas `.type-caret`, `.type-target`, `@keyframes caret-blink` |
| `data-type` fuera del H1 | `js/render.js` | El título se muestra completo desde el primer momento |
| Datos del local en el hero (probado y retirado) | `js/render.js`, `css/styles.css` | Se agregó `.hero-datos` con `negocio.address` y `negocio.hours` de `data/sitio.json`; el usuario pidió retirarlo porque la dirección y el horario repetidos bajo el título no se ven profesionales. Se eliminaron el bloque, `buildHeroDatos()` y sus estilos |
| Área táctil de los dots | `css/styles.css` | `.carousel-dot::after { inset: -10px }` unificado para todos los dispositivos → **27 × 27 px reales** (antes sólo existía con `hover: none`) + `:focus-visible` |
| Textos del hero | `data/pagina.json` | Eyebrow `Tienda para mascotas`; subtítulo restaurado al texto publicado, sin barrio ni WhatsApp; secundario `Ver productos` → `#productos` |

**Corrección honesta del análisis:** el área táctil ampliada de los dots **ya existía** en pantallas
táctiles (`::after` con `inset: -12px` dentro de `@media (hover: none)`). El cambio la unifica para mouse
y dedo, y ajusta el valor porque el `::after` se mide desde el padding box del botón (hay que descontar
el borde de 1 px por lado).

**Sin tocar el panel:** `admin/editor-inline.js` conserva una guarda que ignoraba el caret del efecto de
escritura; queda sin efecto y no se modificó. Los formularios del hero no cambian (sólo cambiaron valores
de texto), y `address`/`hours` se siguen editando en «Datos del local».

**Verificado en el navegador local:** el título se muestra completo desde el primer momento y su alto
queda estable entre mediciones separadas (medido: **198 px, 3 líneas**); ya no crece mientras se
escribe. El único movimiento que queda es la cascada de entrada, que es intencional. Eyebrow `Tienda para mascotas`, subtítulo publicado y
`#productos` correctos; **sin bloque de dirección/horario bajo el título**; dots de 27 × 27 px;
**0 errores de consola** en la portada **y en el panel**. Sin scroll horizontal y con el mini de
clientes funcionando.

**Pendiente de esta línea de trabajo:** tanda 2 (tipografía y autoplay) y tanda 3 (encuadre del
carrusel). La reconciliación de `data/pagina.json` quedó actualizada con estos textos en
`guias/RECORRIDO-CLIENTES.md` §16 y **sigue sin aplicarse**.

## 9.7 Panel «Editar → Productos»: resumen, ajustes y etiquetas más minimalistas (2026-12-12)

Pedido del usuario: en **admin → Productos → Editar**, el bloque «Etiquetas del catálogo» no se veía
minimalista y las tarjetas individuales eran demasiado largas; el mismo problema en los demás bloques
del apartado. Alcance acordado: **resumen «Tu catálogo», «Filtros y búsqueda» y «Etiquetas del
catálogo»**. **No se tocó la estructura de las fichas de productos** (el usuario quiere ver primero
cómo queda el resto) ni el modal de producto individual.

Criterio aplicado: una sola superficie por bloque, sin tarjetas anidadas, sin sombras internas ni
fondos de color; la jerarquía la dan el peso y el espacio. Mismo padding (14–16 px) y mismo tamaño de
título (0,95 rem) en los tres bloques.

| Bloque | Antes | Ahora |
|---|---|---|
| `.panel-productos` | Degradado rojo de fondo + sombra; 5 mini-tarjetas con borde, sombra y fondos teñidos | Fondo blanco y borde fino; los 5 datos en **una línea** (`7 productos · 3 con precio · …`) con `font-variant-numeric: tabular-nums`. **DOM y clases `.es-*` intactos** |
| `.catalogo-ajustes` | Dos checkboxes como tarjetas de 48 px con borde y fondo; campo de texto a todo el ancho | Controles en línea sin caja propia; «Texto del botón» con `max-width: 460px` |
| `.lista-categorias` | Píldoras de 38 px con badge gris «2 productos» adentro y 3 botones reservando 68 px aunque estuvieran ocultos | Chips de **32 px**, sin badge; el uso es un número gris con `title`/`aria-label` completos; acciones **superpuestas** al hover/foco (no reservan lugar) y en flujo en pantallas táctiles |

**Las dos causas reales del largo excesivo** (medidas en el navegador): los botones de acción ocupaban
**68 px fijos** por etiqueta aunque fueran invisibles, y el ancho del input se calculaba con el atributo
`size`, que deja bastante espacio vacío a la derecha del texto.

**Cambios en `admin/editor-form.js` (sólo presentación, misma lógica y mismos handlers):**
- `botonMiniIcono()` + `ICONOS_MINI`: íconos SVG (subir/bajar/quitar) en lugar de caracteres `↑ ↓ ✕`.
  `botonMini()` se conserva igual para el resto del panel.
- `marcarUsoCategoria()`: el uso visible pasa a ser el número (`2`), con `2 productos con esta etiqueta`
  en `title` y `aria-label`. Se usa al crear el chip y en `actualizarUsosCategorias()`.
- El ancho del input se mide del **texto real con canvas** (con fallback al método anterior si canvas no
  está disponible) y se vuelve a medir cuando `document.fonts.ready` resuelve.
- Textos de ayuda más cortos en «Tu catálogo» y «Etiquetas del catálogo».

**Medido antes → después** (misma ventana, contenedor de etiquetas de 585 px):
- Ancho de cada etiqueta: **268–357 px → 96–171 px**.
- Filas que ocupan las 9 etiquetas: **5 → 2** (en el contenedor angosto).
- Alto del bloque «Etiquetas del catálogo»: **317 px → 239 px**.
- Alto del resumen «Tu catálogo»: 105 px.

**Verificación en el panel (sin guardar nada):** renombrar «Alimentos» actualiza al instante las
insignias de las fichas y el chip crece con el texto (123 px con «Alimentos XL») y se restauró;
subir/bajar reordena y se restauró; «+ Nueva etiqueta» agrega; quitar con **Aceptar** la elimina y
quitar con **Cancelar** la conserva; contadores de uso (`2 1 2 1 0 0 0 0 0`) e indicadores
(`7 productos, 3 con precio, 4 a consultar, 0 destacados, 0 sin foto`) intactos; hover con acciones
visibles y contenidas dentro del chip; **0 errores de consola** y sin desborde horizontal. Las 9
etiquetas quedaron con sus nombres y orden originales. **No se pulsó «Guardar».**

**Sin tocar:** `bloque-productos` y sus fichas, el modal de producto individual, `botonMini()` para el
resto del panel, los datos (`data/pagina.json`), la web pública y la navegación.

### 9.7.1 Etiquetas: edición sin obstructedor y botón «Ordenar» (2026-12-14)

Segundo pedido del usuario sobre el mismo bloque: al **editar el nombre** de una etiqueta, los botones
↑ ↓ tapaban el texto (quedaba sitio para escribir «un carácter»). Decisión: **se retiran ↑ ↓ de las
tarjetas** y el orden pasa a un **botón «Ordenar»** en la cabecera del bloque, con un menú desplegable.

**Por qué las etiquetas quedaban tan ajustadas:** los botones se superponían al chip (68 px fijos) y
el texto quedaba debajo. Ahora el botón de quitar **vive en el flujo** (posición estática), así que no
cubre ni un carácter del nombre.

| Elemento | Detalle |
|---|---|
| Botón «Ordenar» | En la cabecera, junto al contador («9 etiquetas»). Despliega 5 criterios: más antigua primero, más nueva primero, por nombre (A–Z), por uso (más productos primero) y por uso (menos productos primero) |
| Menú | Lista de 224 px, se marca el criterio elegido con check y color de acento; se cierra al tocar fuera, con **Escape** (devuelve el foco al botón) o al elegir; **se abre hacia arriba** si el panel no tiene espacio debajo |
| Reordenar | El criterio elegido **reescribe el orden del arreglo** y queda pendiente de guardar: es el mismo orden que usan los filtros de la web pública. Se llama `alCambiar(true)`, igual que antes |
| Antigüedad | Las etiquetas **no tienen fecha** en los datos: no se inventó ninguna. La antigüedad es el **orden en que se añadieron** al catálogo, que queda registrado la primera vez que se ve cada etiqueta (`ORDEN_ETIQUETAS`), así «más antigua primero» sigue funcionando aunque la lista se ordene por otro criterio |

**Medido:** campo de texto de «Alimentos» 114 px → **72 px** (justo el texto, sin espacio muerto) y al
escribir «Alimentos y nutrition» crece a 142 px con el chip en 200 px **sin que el botón toque el
texto**. Chip con una sola acción. Bloque de etiquetas: 239 px → **187 px**.

**Verificado:** los 5 criterios ordenan bien (alfabético, uso desc/asc, nueva y antigua); «más antigua
primero» restauró el orden original exacto; al elegir un criterio el menú se cierra y queda marcado el
elegido; escribir y restaurar el nombre; **0 errores de consola**. Al final se descartó el borrador
del panel (las pruebas de orden lo habían marcado como modificado) y se comprobó que los archivos en
disco no cambian: **no se pulsó «Guardar»**.

**Notas para la próxima pasada** (si se extiende al resto del panel en modo Editar): el detector de
diseño marca 5 advertencias **preexistentes** de franja lateral (`border-left` de acento en
`admin/editor.css` líneas 305, 444 y 823–825), y en la barra lateral de secciones el nombre largo de
una sección se solapa con sus íconos de acción. Ambos son anteriores a este cambio y quedaron fuera de
alcance. Respaldo de los dos archivos en `Temp\opencode\respaldo-panel-productos`.
**Nada publicado: sin commit, sin push, sin deploy.**

## 9.8 Logo: carga cuadrada y redondeo consistente (2026-12-15)

El usuario cambió el logo por el de la campaña navideña desde **Datos del local → Marca** y reportó que
«se ve cuadrado, no redondeo». La revisión encontró **dos problemas distintos**:

**1. El recorte 1:1 no salía cuadrado.** `admin/editor-media.js` fijaba la proporción con
`aspect-ratio`, pero el CSS limitaba el alto (`max-height: 46vh`) sin ajustar el ancho: el lienzo
quedaba rectangular y **el logo se guardaba en 600×470 px** aunque se pidiera 1:1. Ahora el editor
calcula el viewport (ancho y alto salen de la proporción y del espacio disponible, con un tope de 46 vh)
y el lienzo guardado es exactamente el que se ve en pantalla.

**2. El logo no se veía igual en todos lados.** La portada ya lo muestra en círculo
(`css/styles.css`, `.brand-mark`), pero:

| Dónde | Antes | Ahora |
|---|---|---|
| Panel → Datos del local → Marca | miniatura rectangular de 54×40 px | **círculo de 88 px** + vistas previas al tamaño real (46 px del encabezado y 58 px del pie) |
| Panel → barra superior | `assets/img/logo.png` fijo (el viejo) | **el logo de la marca**, en círculo |
| Panel → pantalla de login | cuadrado | círculo |
| `/clientes/` | `assets/img/logo.png` fijo (el viejo) | **el logo de `data/sitio.json`**, en círculo (`js/clientes.js` → `pintarMarca()`) |

**Carga del logo (editor de imágenes):** para el logo ahora se ofrece sólo el encuadre **1:1** (las
proporciones 4:3, 3:4 y libre se ocultan: no sirven para un círculo) y un botón nuevo **«Usar el logo
completo»**, que apoya la imagen entera sobre un lienzo cuadrado de 600×600 con fondo transparente, sin
cortar nada. El editor **avisa con honestidad** si la imagen actual no es cuadrada
(«La imagen actual mide 600×470 px: no es cuadrada…»).

**Nota honesta sobre la ilustración:** el archivo de la campaña navideña es una ilustración horizontal
con texto, no un isotipo. En un círculo de 46 px se ve el dibujo completo pero chico; conviene verlo en
la vista previa antes de decidir. No hay recorte que recupere detalle que el archivo no tiene.

**Verificado:** viewport y lienzo **408×408 px** (cuadrados de verdad), botón «Usar el logo completo»
visible sólo para el logo, ratios 4:3 / 3:4 / libre ocultos; el guardado produjo un PNG **600×600**
cuadrado; el logo nuevo se vio al instante en el círculo del formulario, en la barra del panel, en la
vista previa y en `/clientes/`; **0 errores de consola**. El archivo de prueba se borró y el borrador
se descartó: `data/sitio.json` quedó **intacto** (sólo conserva los cambios previos del usuario).

## 9.9 «Datos del local»: de formulario repetitivo a recorrido por tareas (2026-12-15)

El bloque se armaba con el mismo generador que el resto del panel (grupo → campo → grupo → campo), con
todo al mismo ritmo: se leía como un formulario largo y sin jerarquía. Ahora cada bloque se arma a mano
y se ordena por lo que el local hace seguido. **No cambia ninguna clave, ningún valor ni ningún
manejador de guardado**: sólo la presentación.

| Orden | Bloque | Qué cambió |
|---|---|---|
| 1 | **Marca** | Logo en círculo (88 px) + vistas previas a 46 px y 58 px + botón «Cambiar logo…»; nombre y nombre secundario en dos columnas; texto alternativo a lo ancho; el «nombre técnico del enlace» queda plegado |
| 2 | **Contacto y ubicación** | WhatsApp (número / cómo se muestra), teléfono y correo en dos columnas; dirección y horarios a lo ancho; **Maps y velocidad del carrusel** plegados en «Opciones avanzadas» |
| 3 | **Mensaje general de pedidos** | Igual que antes (ya tenía vista previa del pedido), con la cabecera del mismo estilo que los demás bloques |
| 4 | **Redes sociales** | Una fila por red: nombre fijo + nombre que se ve + URL, con bordes de campo propios (antes el enlace parecía texto suelto) |
| 5 | **Menú de navegación** | Filas compactas (rótulo + ancla). Antes cada ítem era un bloque desplegable con un **textarea de tres líneas** para un rótulo de dos palabras: el menú ocupaba una pantalla y media |
| 6 | **Pie de página** | Plegado, con su título y una línea de ayuda |
| 7 | **SEO** | Plegado, con su título y una línea de ayuda |

**Lo que se conservó a propósito:** el grupo «pedidos» con su vista previa, el texto técnico del logo
(`ariaLabel`), los campos que no tienen bloque propio (si el JSON trae claves nuevas, aparecen en
«Otros ajustes», plegados, para que no se pierdan), la ordenación de las redes, los mensajes de
WhatsApp, la publicación y el historial.

**Dos arreglos de paso en la misma pantalla:** el texto de «Descartar» decía siempre «se vuelve a la
última versión en GitHub», pero en modo local se recarga **esta carpeta**; y al descartar, el formulario
de «Datos del local» quedaba mostrando los valores viejos (ahora se repinta).

**Verificado:** los 7 bloques en el orden correcto; editar un campo (dirección) marca «Cambios sin
publicar» y el **Deshacer** lo restaura y oculta el indicador; el bloque «Pie de página» se abre con sus
8 campos; el logo del panel y el de `/clientes/` toman el archivo de `data/sitio.json`; **0 errores de
consola**. No se pulsó «Guardar»: `data/sitio.json` no cambió.
**Nada publicado: sin commit, sin push, sin deploy.**

## 9.10 Las secciones de la portada, ordenadas por tareas (2026-12-16)

En el modo «Editar», las secciones de la portada usaban el mismo generador genérico de siempre: todos los
campos al mismo ritmo, sin jerarquía, y los campos técnicos (ancla, `aria`, medidas) al mismo nivel que la
copia. Ahora **cada sección se arma por tarea**, con el mismo criterio que ya se aplicó a «Datos del local»
(§9.9): lo cotidiano primero, bloques cortos abiertos y lo largo o técnico plegado.

| Sección | Bloques (en orden) |
|---|---|
| **Portada** | Texto de bienvenida → Botones de la portada (WhatsApp + acceso al catálogo, en dos columnas) → **Fotos del carrusel** (plegable) → **Detalles técnicos** (plegable) |
| **Categorías** | Texto de la sección → Perros y gatos (tarjetas) → **Detalles técnicos** (plegable) |
| **Nuestros clientes** | Texto de la franja → Historias, fotos y consentimiento (con acceso directo a la pestaña «Clientes») → **Detalles técnicos** (plegable) |
| **Imagen y texto** | Texto de la sección → Foto del local → Puntos destacados → Botón de consulta → **Detalles técnicos** (plegable) |
| **Contacto** | Texto de contacto → Botones de contacto (WhatsApp + Maps) → **Redes sociales** (plegable) → **Detalles técnicos** (plegable) |

**Lo que no cambia:** ninguna clave, ningún valor, ninguna ruta de guardado, ni la publicación, ni el
historial de deshacer. Los campos escriben exactamente en las mismas rutas del JSON.

**Productos** quedó fuera de esa tanda (siguió con su tablero propio, sin la clase nueva); se integró al
mismo lenguaje de bloques en la sección 9.12.

**Detalles de implementación que evitan sorpresas:**
- El estado de plegado de cada bloque se recuerda (`PLEGADOS_SECCION`): al reconstruir el formulario —por
  ejemplo, después de editar un campo— el bloque no se cierra solo.
- `construirFilasRedes()` se extrajo para que «Datos del local» y «Contacto» usen **la misma** implementación
  de redes (fila por red: nombre, nombre visible y URL).
- La sección «Nuestros clientes» incluye un botón **«Abrir historias de clientes»** que salta a la pestaña
  «Clientes» del panel (`activarPestana("clientes")`); al volver, los cambios en curso no se pierden.
- Si el JSON trae claves nuevas que no tienen bloque propio, aparecen en **«Otros ajustes»** (plegado), para
  que no se pierdan.

**Verificado:** las 5 secciones abren con sus bloques y campos correctos; «Detalles técnicos» (y «Redes
sociales» en Contacto) aparecen plegables; **0 errores de consola**; el acceso directo salta a la pestaña
«Clientes» y vuelve; editar un campo marca «Cambios sin publicar» y **Deshacer** restaura el valor y oculta el
indicador; **Productos** sigue sin la clase nueva y con su tablero (7 fichas, 4 campos). Los hash SHA-256 de
`data/pagina.json`, `data/sitio.json` y `data/clientes.json` quedaron **idénticos antes y después** de las
pruebas: no se escribió nada en disco.
**Nada publicado: sin commit, sin push, sin deploy.**

## 9.11 Reconciliación local de `data/pagina.json` y versión de assets (2026-12-16)

**El problema:** el `HEAD` local (`2a1d4c4`) estaba **1 commit atrás** de `origin/main` (`f3f3f8a`, «Editor
visual: actualizar secciones de la portada», la edición publicada por el cliente). Ese commit remoto había
borrado la foto `assets/img/accesorios-1.jpg` del producto «Accesorios y más» y cuatro productos de prueba,
pero el working tree local arrastraba esa foto otra vez: **publicar sin reconciliar habría pisado la edición
del cliente**.

**Lo aplicado** (la propuesta de `guias/RECORRIDO-CLIENTES.md` §16, que estaba escrita pero sin aplicar):
- **Se elimina** el bloque de la foto `accesorios-1.jpg` (6 líneas), como en el remoto.
- **Se conservan** los cambios locales: textos del hero (eyebrow «Tienda para mascotas», título sin
  asteriscos, botón secundario «Ver productos» → `#productos`), textos de la sección «Productos», `id` +
  `presentacion` en los 7 productos y el bloque `clientes` después de `productos`.
- No se tocó ninguna otra clave. Respaldo previo: `Temp\opencode\respaldo-pagina-pre-reconciliacion.json`.

**Verificado:** el JSON parsea; 7 productos, todos con `id` y `presentacion`; «Accesorios y más» queda sólo
con `accesorios-2.jpg`; no queda ningún producto de prueba; el bloque `clientes` está en su lugar; el hero no
tiene bloque de datos/horarios; el diff contra `origin/main` es de **37 altas y 14 bajas**, que son
exactamente los cambios previstos.

**Versión de assets:** los tres HTML seguían con `?v=4dbae527`, pero los CSS/JS habían cambiado (secciones
por tareas). Se ejecutó `node tools/actualizar-version.js` → **cc493a6d** (`index.html`,
`clientes/index.html`, `admin/editor.html`). Sin esto, Cloudflare y los navegadores podrían seguir
servyendo la versión anterior de los estilos.

**Pendiente de autorización (no se hizo):** commit y push. Antes de publicar conviene una última revisión
del contenido con el cliente —por ejemplo, los rótulos de prueba que siguen vivos en los filtros de
categorías («paisaje prueba», «Prueba 2», «Prueba 3»), que ya están publicados y que esta tanda **no** tocó.
**Nada publicado: sin commit, sin push, sin deploy.**

## 9.12 «Editar → Productos»: el mismo lenguaje de bloques que el resto (2026-12-17)

Productos era la única sección que quedaba fuera del recorrido por tareas: usaba tarjetas propias
(`.form-identidad`, `.panel-productos-cabecera`, `.catalogo-ajustes`, `.lista-categorias`, y una tarjeta
anidada dentro de las fichas) y los estilos nuevos de §9.10 estaban acotados a `.es-seccion-moderna`, clase
que esa sección no tenía. Ahora usa **las mismas piezas** que la portada y «Datos del local», sin cambiar
ninguna clave, ningún valor ni ninguna ruta de guardado.

**Bloques, en orden de tarea:**

| # | Bloque | Qué contiene |
|---|---|---|
| 1 | **Tu catálogo** | Estado del catálogo siempre visible: indicadores 7 productos · 3 con precio · 4 a consultar · 0 destacados · 0 sin foto |
| 2 | **Textos de la sección** | `eyebrow`, `titulo`, `texto` (si existe) e `intro` |
| 3 | **Filtros y búsqueda** | `mostrarFiltros`, `buscador` y `ctaTexto` |
| 4 | **Etiquetas del catálogo** | Las 9 etiquetas de `categoriasProducto`, con contador y «Ordenar» a la derecha |
| 5 | **Tus productos** | Las 7 fichas; cada una abre el modal de producto (10 campos en 3 grupos: «Lo esencial», «Dónde y cómo se muestra», «Fotos del producto») |
| 6 | **Otros ajustes** | Plegable, **sólo** si el JSON trae claves nuevas sin bloque propio; con el JSON actual no se muestra |

**Lo que no cambia:** fichas, filtros rápidos («Todos», «Con precio», «A consultar», «Destacados», «Sin
foto»), buscador, «Ordenar» (5 opciones), «Agregar producto», el modal de producto con sus 3 grupos,
el contador de cada lista y el campo `id` sigue **oculto** (no se agregó «Detalles técnicos»).

**Detalles de implementación:**
- `bloqueDeSeccion(contenedor, titulo, sub, plegado, contenido, clavePlegado)` en `admin/editor-form.js`:
  una sola implementación del bloque (cabecera título + ayuda, o plegable con respeto de
  `recordarPlegadoSeccion`). La usan tanto `construirSeccionModerna()` (su `bloque()` local ahora delega)
  como la nueva `construirSeccionProductos()`.
- Se eliminó `.form-identidad` de Productos y las tarjetas anidadas (`.panel-productos-cabecera`,
  `.catalogo-ajustes`, `.lista-categorias`, `.bloque-productos` dentro del bloque): todo va con
  `.bloque-datos` + `.bloque-datos-cabecera`.
- `BQForm.construirSeccion()` activa `.es-seccion-productos` (junto a `.es-seccion-moderna`) cuando el tipo
  es `productos`. El CSS nuevo de Productos está acotado a `.es-seccion-productos`: oculta los títulos
  internos y la ayuda duplicada de las listas, y alinea contador/acciones a la derecha. Se quitaron reglas
  muertas y en `@media (max-width:960px)` sólo se ajusta el `gap` de `.productos-indicadores`.
- Los estilos generales de `.bloque-datos` y el comportamiento de `.lista-compacta` no se tocaron.

**Verificado en navegador:**
- Productos abre con los 5 bloques en orden, indicadores 7/3/4/0/0, 9 etiquetas, 7 fichas (4 campos) y
  sin «Otros ajustes» (el JSON actual no tiene claves nuevas); **0 errores de consola**.
- Abrir una ficha abre el modal «Camas y descanso» con 10 campos y 3 grupos y cierra bien; el filtro
  «Con precio» muestra 3/7; el buscador «cama» muestra 2/7; «Ordenar» abre con 5 opciones.
- Las 5 secciones modernas (Portada, Categorías, Nuestros clientes, Imagen y texto, Contacto) se
  re-verificaron tras compartir el helper: mismos bloques, mismos plegables, **0 errores**.
- Móvil (~390 px, en iframe): `scrollWidth` 370 = `clientWidth` 370, **sin desbordes**; indicadores en
  2 columnas, fichas en 1 columna, «Agregar producto» y buscador a todo el ancho.
- Editar «Título» + **Deshacer**: restaura el valor y oculta el chip «Cambios sin publicar». Los SHA-256
  de `data/pagina.json` (`0F5CB23BFD6FD4EC…`), `data/sitio.json` (`37EB7D53…`) y `data/clientes.json`
  (`568827E2…`) quedaron **idénticos antes y después**: no se escribió nada en disco.

**Versión de assets:** se ejecutó `node tools/actualizar-version.js` → **76db544e** en `index.html`,
`clientes/index.html` y `admin/editor.html` (venían de `cc493a6d`). Después de corregir la vista previa
(§9.14) se regeneró a **f00d3d72**.

**Nada publicado: sin commit, sin push, sin deploy.**

## 9.13 Revisión previa a publicar y documentación al día (2026-12-17)

**Objetivo:** antes de actualizar el repositorio, revisar que subir el árbol local no rompa el sitio ni el
panel, con atención especial a la **caché de Cloudflare** y al **Worker de login**. No se ejecutó ningún
`git add`, commit, push ni deploy.

**Estado de git (sólo lectura):**
- `HEAD` local `2a1d4c4`; `origin/main` `f3f3f8a` (1 commit publicado por el cliente). El árbol local ya
  está reconciliado con ese commit (§9.11): antes de publicar, `git fetch origin` e integrar `origin/main`
  con rebase o merge; push normal, **nunca `--force`** (`main` está protegida).
- **16 archivos necesarios siguen sin trackear.** Un `git commit -am` dejaría el sitio roto (faltarían
  `/clientes/`, el carrito, estilos y fotos): `clientes/index.html`, `css/clientes.css`,
  `data/clientes.json`, `js/precio.js`, `js/carrito.js`, `js/clientes.js`, `js/cliente-tarjeta.js`,
  `js/cliente-senda.js`, `js/clientes-portada.js`, `admin/editor-carrito.js`,
  `admin/editor-clientes.js`, `assets/img/logo-marca.png` y las 4 fotos de `data/clientes.json`
  (`5152511045283810902-29dc07-2afd09-41cfc7.jpg`, `5152511045283810903-d80f7e-7a2915-d55cc0.jpg`,
  `accesorios-2-192b50.jpg`, `6a761d211aa3f-990x990-1-991f99-eb32fd-9251af.jpg`). También están sin
  trackear las guías `guias/PLAN-NUESTROS-CLIENTES.md` y `guias/RECORRIDO-CLIENTES.md`, que van al repo
  pero no se publican.
- **5 imágenes sin referencia (~1,5 MB) no deben subirse:** `5152511045283810902-29dc07-2afd09.jpg`,
  `6a761d211aa3f-990x990-1-991f99-eb32fd.jpg`, `6a761d211aa3f-990x990-1-991f99.jpg`,
  `b3bf47cb-54f4-45a9-8347-92e04c9dfade-d66-65417b.png` y
  `b3bf47cb-54f4-45a9-8347-92e04c9dfade-d667c0.png`. Ninguna página, CSS o JSON las usa; conviene
  borrarlas o dejarlas fuera del commit.
- `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` y `robots.txt` **sin cambios**.
  `sitemap.xml` actualizado: `lastmod` 2026-12-17 en `/` y `/clientes/` (que ya figura en el mapa).
  `manifest.json` apunta a `logo-marca.png` (600×600) y conserva `apple-touch-icon.png`.

**Cloudflare y caché (cabeceras reales consultadas en producción el 2026-12-17):**
- `https://laboutiquecatydog.com.ar/` → `200`, `cf-cache-status: DYNAMIC`, `cache-control: max-age=600`.
- `/css/styles.css` y `/js/render.js` → `cache-control: max-age=14400` (**4 h de caché de edge**, como ya
  estaba documentado); `/data/pagina.json` → `DYNAMIC` (además los datos se piden con `cache: "no-store"`).
- `/clientes/` → **404** hoy en producción; se publica con este push.
- Los 3 HTML (`index.html`, `clientes/index.html`, `admin/editor.html`) referencian **todos** sus CSS/JS
  con `?v=f00d3d72` (9 + 5 + 9 etiquetas, ninguna sin versión) y el hash coincide con el contenido de los
  assets (`tools/actualizar-version.js` es idempotente). Al cambiar la URL, Cloudflare no puede servir el
  CSS/JS viejo aunque lo tenga cacheado 4 h. (Al hacer esta revisión el hash era `76db544e`; se regeneró a
  `f00d3d72` al corregir la vista previa, §9.14.)
- `tools/worker-editor.js` (bundle con `provider=password` y mensaje claro ante login incorrecto) pasa
  `node --check`, no contiene secretos y coincide con el bundle desplegado el 2026-11-22. Un push a `main`
  **no despliega el Worker ni toca DNS, SSL o secretos**: no hace falta redesplegar nada.
- `_config.yml` mantiene excluidos `README.md`, `BITACORA.md`, `guias/`, `tools/`, `LICENSE`, `*.cmd`,
  `_config.yml` y `.gitignore`; las carpetas nuevas (`clientes/`, `js/`, `css/`, `data/`, `admin/`) y
  `assets/img/` se publican con normalidad.

**Integridad del árbol:**
- `node --check` OK en los 18 JS (incluidos `tools/serve.js`, `tools/actualizar-version.js` y
  `tools/worker-editor.js`); los 3 JSON de `data/` parsean; ninguna imagen referenciada en `data/*.json`
  falta; ninguna referencia local de HTML/CSS está rota.
- `CNAME`, `_config.yml` y `tools/worker-editor.js` verificados; `robots.txt` sigue bloqueando `/admin/`,
  `/guias/`, `/tools/`, `/README`, `/BITACORA` y `/_backup/`.

**Documentación actualizada:** `README.md` (versión `f00d3d72`, estado local pendiente, recuento 3 con
precio / 4 a consultar, estructura de `guias/`, lista de archivos nuevos requeridos, imágenes a no subir y
checklist de publicación), `guias/ESTADO-ACTUAL.md` (§9, §9.13 y cabecera), `BITACORA.md` (entrada del
2026-12-17) y `guias/ENTREGA-CLIENTE.md` (nota de estado local pendiente).
**Nada publicado: sin commit, sin push, sin deploy.**

**Actualización 2026-12-19:** el manifest pasó a `assets/img/logo-b00865.png` (300×300), `logo-marca.png`
quedó sin referencia y `data/clientes.json` quedó vacío (`historias: []`; las 4 historias de prueba se
respaldaron en `_backup/clientes-prueba-2026-12-19.json`). Por eso la lista de archivos nuevos requeridos
es de **15**: `clientes/index.html`, `css/clientes.css`, `data/clientes.json`, `js/precio.js`, `js/carrito.js`,
`js/clientes.js`, `js/cliente-tarjeta.js`, `js/cliente-senda.js`, `js/clientes-portada.js`,
`admin/editor-carrito.js`, `admin/editor-clientes.js`, `assets/img/logo-b00865.png`,
`assets/img/alimento-2-30da39-d1bdce.jpg`, `guias/PLAN-NUESTROS-CLIENTES.md` y `guias/RECORRIDO-CLIENTES.md`;
quedan **fuera del commit 10 imágenes sin referencia** (`logo-marca.png`, las 5 originales y las 4 fotos de
las historias de prueba de Clientes). Ver §9.15.

## 9.14 Comunicación panel ↔ página: revisión y correcciones (2026-12-17)

**Objetivo:** revisar el contrato de datos entre el panel y las páginas públicas (portada, `/clientes/` y
vista previa) antes de actualizar el repo. **No se tocó git index ni se escribieron datos durante las
pruebas.** Los archivos `data/*.json` conservaron su SHA-256 (`0F5CB23B…`, `37EB7D53…`, `568827E2…`).

**Verificado sin defectos:**
- Carga con `cache: "no-store"` en `js/main.js` (`data/sitio.json`, `data/pagina.json`, `data/clientes.json`
  opcional) y en `js/clientes.js` (`../data/clientes.json`, `../data/sitio.json` opcional).
- Reglas de publicación de historias coinciden entre panel y web (`estado === "aprobada"`, `visible === true`,
  `consentimiento === true`, `foto` y `alt` presentes); el panel crea/edita con los mismos criterios.
- Fotos de `/clientes/` resueltas con prefijo `../` (`cliente-tarjeta.js`); logo de marca en `manifest.json`
  y `js/clientes.js` (`../assets/img/logo-marca.png`).
- En local, portada y `/clientes/` cargan con `?v=f00d3d72`: portada con carrito y franja de clientes;
  `/clientes/` con logo, WhatsApp y **4 historias** dibujadas; **0 errores de consola** en ambas y en el panel.

**Hallazgo 1 (corregido): la vista previa de la portada no aplicaba cambios de «Datos del local».**
`BQPreview.renderizar(sitio, pagina, clientes)` pintaba el HTML con el borrador, pero no actualizaba
`config` ni el SEO: al cambiar WhatsApp, `mapsQuery`, `carouselDelay` o metadatos, los `href` de
`[data-wa-link]`/`[data-maps-link]` y el `<title>`/metas del iframe quedaban con el valor cargado al abrir.
**Corrección mínima en `js/main.js`:** `BQPreview.renderizar` llama a `setConfig(sitio)` y `updateSEO(sitio)`
antes de `renderSite` (el sitio público ya lo hacía en `boot()`; no cambia comportamiento publicado).

**Hallazgo 2 (corregido): la vista previa de `/clientes/` no reflejaba logo/WhatsApp del borrador.**
`BQClientesWeb.renderizar` usaba el `sitio` cargado al abrir el iframe. **Corrección:**
- `js/clientes.js`: `BQClientesWeb.renderizar(modelo, modeloSitio)` acepta el borrador opcional de
  `sitio.json` y repinta logo y WhatsApp; sigue siendo compatible si no se le pasa (la web pública no lo usa).
- `admin/editor-clientes.js`: `actualizarPrevio` pasa `ganchos.datosSitio()` y se expone `BQClientes.actualizarPrevio`.
- `admin/editor.js`: `configurarPanelClientes` entrega `datosSitio` y `aplicarRerender` actualiza también
  la vista previa de Clientes tras cada repintado.

**Prueba en navegador (sin guardar ni publicar):** en «Datos del local» se cambió WhatsApp a
`5491112223334` y el mapa a `-24.999,-65.111`; en la vista previa de la portada cambiaron en vivo
`SITE_CONFIG`, `[data-wa-link]`, `[data-maps-link]`; en la pestaña «Clientes» el `#clientes-wa` del iframe
pasó al número nuevo (incluso antes de volver a la pestaña). «Deshacer» restauró ambos valores y ocultó el
chip de cambios sin tocar `data/*.json`.

**Versión de assets:** `node tools/actualizar-version.js` → **f00d3d72** en `index.html`,
`clientes/index.html` y `admin/editor.html` (venía de `76db544e`); `node --check` OK en los 4 JS tocados.
**Nada publicado: sin commit, sin push, sin deploy.**

**Actualización 2026-12-19:** el logo de marca pasó a `assets/img/logo-b00865.png` y `data/clientes.json`
quedó con `historias: []` (las 4 historias de prueba se respaldaron en `_backup/clientes-prueba-2026-12-19.json`
y ya no se publican); ver §9.15.

## 9.15 Ajustes previos a publicar (2026-12-19)

**Objetivo:** dejar el sitio y el panel listos para actualizar el repo (cuenta personal `nicolabarranco`,
organización `Estalingradocorp`), con los ajustes pedidos, **sin commit, sin push y sin deploy** hasta
autorización expresa. La cuenta de Cloudflare no se tocó (la administra el CEO).

**Cambios aplicados y verificados:**
- **Hero:** eyebrow de `data/pagina.json` → **«Todo para ellos.»**; verificado en la portada local.
- **Logo vigente:** `assets/img/logo-b00865.png` (300×300, blanco/negro con corazón rojo) en
  `manifest.json`, `admin/editor.html` (auth y `#logo-panel`), `clientes/index.html` (`#clientes-logo`),
  `js/main.js` (fallback) y `data/sitio.json` (ya apuntaba). `logo-marca.png` (escena navideña 600×600)
  queda **sin uso y sin commitear**. `assets/img/apple-touch-icon.png` regenerado 180×180 (original en
  `_backup/logos-y-recortes-2026-12-19/apple-touch-icon-viejo.png`).
- **Encuadre de fotos:** recortados los bordes blancos de `alimento-2-30da39-d1bdce.jpg` (390×506),
  `camas-1-42b6ca.jpg` (900×562), `camas-2-a282b3-88cce4.jpg` (637×477) y
  `d-nq-np-2x-946176-mlu118221925922-102026-620f19.jpg` (410×594); `ancho`/`alto` actualizados en
  `data/pagina.json`. Originales en `_backup/logos-y-recortes-2026-12-19/`.
- **Panel — fotos del producto (el error reportado, corregido):** `admin/editor-form.js` agrega
  `refrescarFotosDelModal()` (repinta la ficha si `MODAL_ITEM` corresponde) y lo llama tras quitar, añadir
  o editar una foto; quitar anima la fila (`.is-quitando`, 180 ms) y actualiza la tarjeta; `admin/editor.js`
  cierra `#modal-item` en `restaurarHistorial()` para no dejar fotos de un estado anterior.
  **Verificado en navegador:** borrar → «0 fotos» en ficha y tarjeta; «Deshacer» restaura; subir una imagen
  desde la PC → recorte → «Recortar y subir» → 2 filas y vista previa inmediata (el archivo de prueba se
  borró y `data/pagina.json` local quedó como estaba).
- **«Clientes» oculto sin historias publicables:** `js/render.js` (`enlacesDeNav(sitio)`) filtra el enlace
  `#clientes` de cabecera y pie mientras `historiasPublicables().length === 0`. `data/clientes.json` quedó con
  `historias: []` (respaldo de las 4 de prueba en `_backup/clientes-prueba-2026-12-19.json`, ignorado por
  git). Verificado en local: portada sin «Clientes» en nav ni en pie, sin `#clientes`, 0 errores; `/clientes/`
  con estado vacío «Todavía no hay historias publicadas. Volvé pronto.», contador «0 historias» y 0 errores.
- **Worker de login (`tools/worker-editor.js`, local sin desplegar):** límite en memoria de 3 fallos por IP
  en ventana de 60 s (`CF-Connecting-IP`/`X-Forwarded-For`): 4.º intento → `429`, `Retry-After: 60` y mensaje
  claro; login correcto limpia el contador; cabeceras `Cache-Control: no-store`, `Referrer-Policy: no-referrer`,
  `X-Frame-Options: DENY` y `Content-Security-Policy: frame-ancestors 'none'` en respuestas de auth y
  redirección. Probado con Node (fallos 1–3 → 401; 4.º → 429; login bueno → 302 con `#access_token`; GET → 200).
  Al ser memoria por isolate es mitigación: la regla definitiva (3 intentos/min por IP) y las cabeceras P2 van
  en Cloudflare y las administra el CEO; el bundle desplegado sigue siendo el del 2026-11-22.

**Versión de assets:** `node tools/actualizar-version.js` → **`242e31de`** en `index.html`,
`clientes/index.html` y `admin/editor.html`. `node --check` OK en los JS tocados y los 4 JSON parsean.

**Estado de git y staging previsto (pre-publicación; ejecutado en §9.16):** `HEAD` `2a1d4c4` detrás de `origin/main` `f3f3f8a`;
antes del push hay que `git fetch` e integrar `origin/main` con rebase o merge (nunca `--force`). Archivos
nuevos a agregar (**15**): los listados en la actualización de §9.13. Quedan **fuera**: `logo-marca.png`,
las 5 imágenes sin referencia y las 4 fotos de las historias de prueba de Clientes (10 en total). `_backup/`
está ignorado por git.

**Pendientes recordados (al momento de §9.15):** (1) autorización expresa para commit/push (otorgada y
ejecutada en §9.16); (2) Cloudflare - rate limiting definitivo de 3 intentos/min por IP y cabeceras
defensivas P2 del sitio, sin tocar la cuenta ahora; (3) historias reales de clientes con consentimiento
(hasta entonces «Clientes» sigue oculto y `/clientes/` vacío); (4) integrar `origin/main` antes de publicar
(hecho en §9.16); (5) `privacidad.html` cuando se publique la primera foto real (pendiente ya anotado).

**Documentación actualizada:** `README.md`, `guias/ESTADO-ACTUAL.md` (§3.2, §3.3, §3.4, §4, §5, §6.1, §9,
§9.2.2, §9.13, §9.14 y esta §9.15), `BITACORA.md` (entrada del 2026-12-19), `guias/ENTREGA-CLIENTE.md`
(versión y estado), `guias/RECORRIDO-CLIENTES.md` (nota del eyebrow actual), `guias/PLAN-NUESTROS-CLIENTES.md`
(estado actual) y `guias/INFORME-SEGURIDAD.md` (mitigación y pendiente Cloudflare).
**Al cierre de §9.15 nada estaba publicado aún: el commit, push y verificación se ejecutaron en §9.16.**

## 9.16 Publicación del 2026-12-19 y corrección de estado

**Corrección de estado (verificada el 2026-12-19 contra GitHub y producción):** antes de esta actualización,
`main` estaba en `f3f3f8a` (2026-12-07) y servía los assets en `?v=1cbf82d2`. En `main` no existían
`js/carrito.js`, `js/precio.js`, `js/clientes.js`, `css/clientes.css`, `clientes/`, `data/clientes.json` ni
`assets/img/logo-b00865.png`; producción no cargaba `carrito.js` ni `precio.js`, usaba `assets/img/logo.png`,
el eyebrow era «Boutique para mascotas» y `/clientes/` respondía **404**. Por lo tanto, las referencias
previas de la documentación a `?v=3a9f2dd7` como versión publicada y a la tanda del 2026-11-18/22 como ya
publicada eran erróneas: esa tanda y todo el trabajo local posterior seguían sin commit ni push.

**Qué se publicó (2026-12-19):** todo el árbol local con assets **`?v=242e31de`**:
- la tanda 2026-11-18/22 (carrito, buscador, panel moderno, precios/accesibilidad; archivos nuevos
  `js/precio.js`, `js/carrito.js`, `admin/editor-carrito.js`);
- «Nuestros clientes» (subpágina `/clientes/`, `css/clientes.css`, `js/clientes.js`, `js/cliente-tarjeta.js`,
  `js/cliente-senda.js`, `js/clientes-portada.js`, `data/clientes.json` con `historias: []`, pestaña
  «Clientes» en `admin/editor-clientes.js`), con «Clientes» oculto en el menú y `/clientes/` en estado vacío;
- logo definitivo `assets/img/logo-b00865.png` (300×300), `apple-touch-icon.png` 180×180, hero «Todo para
  ellos.»;
- «Datos del local» y secciones de la portada por tareas, «Editar → Productos» con el mismo lenguaje de
  bloques, reconciliación de `data/pagina.json` con `f3f3f8a`;
- fotos recortadas (`assets/img/alimento-2-30da39-d1bdce.jpg`, `camas-1-42b6ca.jpg`,
  `camas-2-a282b3-88cce4.jpg`, `d-nq-np-2x-946176-mlu118221925922-102026-620f19.jpg`) y corrección de fotos
  del modal;
- guías nuevas `guias/PLAN-NUESTROS-CLIENTES.md` y `guias/RECORRIDO-CLIENTES.md` (internas, no se publican).

**Git:** `git fetch origin`; `origin/main` = `f3f3f8a`; el árbol local ya contenía la edición del cliente y
se reconcilió (§9.11). Se avanzó `main` a `f3f3f8a` conservando el working tree y se hizo un commit con los
archivos trackeados modificados + los **15 archivos nuevos** listados en §9.13/README, dejando fuera las
**10 imágenes** sin referencia (`logo-marca.png`, 5 originales y 4 fotos de prueba de Clientes). Push normal
a `origin/main`, sin `--force`. No se tocó el Worker desplegado ni Cloudflare.

**Bump de versión por caché de 404 (mismo 2026-12-19):** la primera subida fue el commit `3e88b8d` con
`?v=6195ef77`. Al verificar producción durante la propagación de Pages, algunas URLs nuevas respondieron 404
desde GitHub y Cloudflare las cacheó 4 h (`cf-cache-status: HIT`, `Cache-Control: max-age=14400`):
`/css/clientes.css?v=6195ef77`, `/js/precio.js?v=6195ef77`, `/js/clientes.js?v=6195ef77`,
`/admin/editor-clientes.js?v=6195ef77` y `/assets/img/logo-b00865.png`; el origen ya devolvía 200. Sin tocar
Cloudflare, se agregó una nota en `css/clientes.css`, se re-ejecutó `tools/actualizar-version.js` →
**`?v=242e31de`** y las URLs del logo pasaron a `?v=2` (`clientes/index.html`, `admin/editor.html`,
`manifest.json`, `data/sitio.json` y fallback de `js/main.js`), con commit de seguimiento y push normal.

**Verificación:** antes del push, `node tools/actualizar-version.js` idempotente en el hash final,
`node --check` OK en todos los JS y los 4 JSON válidos; en navegador local, portada, `/clientes/` y panel con
0 errores de consola. En producción (posterior al bump): `/`, `/clientes/` (estado vacío), `/admin/editor.html`,
`/data/clientes.json` (`historias: []`), los CSS/JS versionados `?v=242e31de`, `/assets/img/logo-b00865.png?v=2`,
`/robots.txt`, `/sitemap.xml`, `/privacidad.html`, `/terminos.html` y `/404.html` responden 200; `/README.md`,
`/BITACORA.md`, `/guias/...`, `/tools/...` y `/_config.yml` responden 404. Detalle en la bitácora
(entrada 2026-12-19) y en `README.md`.

**Pendientes:** (1) Cloudflare (rate limiting definitivo 3/min por IP en `/auth` y cabeceras P2) lo administra
el CEO, sin tocar la cuenta; (2) el Worker desplegado sigue siendo el del 2026-11-22 (los cambios locales de
`tools/worker-editor.js` no se despliegan con un push); (3) historias reales con consentimiento (hasta
entonces «Clientes» oculto y `/clientes/` vacío); (4) revisar `privacidad.html` al publicar la primera foto
real de una persona.

## 9.17 Correcciones del 2026-12-21: login, ventana de edición y errores de red (publicadas)

> **Publicado el 2026-12-21 (commit `b129b35`, push normal a `main`):** `node tools/actualizar-version.js` → `?v=70ba09ae` en los 3 HTML; deploy de Pages OK y verificado en producción. La publicación anterior era la del 2026-12-19 (`62f3fd5`, `?v=242e31de`).

**Estado:** publicado en `main` el 2026-12-21 con commit **`b129b35`** («Corregir login, ventana de producto y errores de red (assets ?v=70ba09ae)») y push normal (`f2b2662..b129b35`, nunca `--force`), tras integrar con `git merge --ff-only origin/main` los 4 commits que el panel había publicado durante la jornada hasta `f2b2662` (`data/sitio.json` con «Bº El Tribuni», `data/pagina.json` con dos precios vaciados y `assets/img/transporte-2-421a6c.jpg`). Deploy de GitHub Pages run `50941644373`: `success` (build 21 s + deploy 9 s), esperado antes de pedir las URLs nuevas con `?v=70ba09ae` para no cachear 404 en Cloudflare. Documentación actualizada en un commit de seguimiento. No se tocaron Cloudflare, el Worker, `CNAME` ni `_config.yml`; esta tanda no modificó `data/*.json`. Assets: **`?v=70ba09ae`** (`node tools/actualizar-version.js`, idempotente).

**Fallas reportadas y causas/correcciones:**

1. **«Entrar con usuario y contraseña» exigía 2–3 clics.** El clic podía ocurrir antes de que `editor.js` terminara de cargar y no había respuesta; el botón de token además validaba y guardaba el token antes de comprobar `user`/`repos`. Solución: inline temprano ampliado en `admin/editor.html` (hash CSP `sha256-1YZ+dSu5Rq4HHFxe+va5Ty3Xsy3hWdROtQq5jXlGxdE=`) que captura el clic en `#boton-login`/`#boton-token`, marca «Entrando…»/`disabled`/`aria-busy` y guarda el texto original en `data-bq-texto`; el login con GitHub navega directo al Worker en producción (marca `BQ_LOGIN=1`; en local no navega) y el token queda pendiente (`window.__bqTomarAuthPendiente`). `editor.js` marca `window.BQAuthListo=true` tras `conectarEventos()`, consume el pendiente en `init()`, restaura botones en `pageshow`/`mostrarVista("vista-auth")`, valida el token pegado contra GitHub (`tokenEnPrueba`) antes de guardarlo en `sessionStorage`, lo limpia en `TOKEN_INVALIDO` o permiso denegado y lo conserva para reintentar tras un fallo de red; `secuenciaCarga` descarta respuestas viejas.
2. **La ventana de edición de producto no abría o tardaba y luego se minimizaba/cerraba sola.** Causas: listeners `input`/`change` duplicados en cada repintado de la ficha, modales apilados sin orden de foco/cierre (Escape o Tab actuaban sobre el modal de abajo), `BQ_SUBIDAS` con data URLs base64 gigantes dentro del DOM/borradores y subidas pendientes que aplicaban sobre un selector ya cerrado. Solución: `conectarModalItem` con un solo listener por tipo; `modalAbierto()` por z-index y `data-bq-orden`; foco previo por modal y devolución al modal inferior o la página; `enfocarPrimeroDelModal` filtra visibles; cierres directos pasan por `cerrarModal`; `#modal-imagenes` avisa a `BQMedia.cerrar()`; `moverItem`/`refrescarFotosDelModal` repintan la ficha; `BQ_SUBIDAS` usa blob URLs cortas con mapa `subidasUrls` y revocación (`publicarSubida`, `urlPrevista`, limpieza en `cerrar()`); `aperturaId` descarta subidas viejas y `finalizarLote`/`subirPendiente` avisan con `BQToast` si el selector se cerró. `img-src` de `index.html` y `clientes/index.html` suma `blob:` para que la vista previa muestre las fotos recién subidas (verificado: imagen `blob:` 1280×959 en el iframe, sin violaciones CSP; los hashes de scripts inline públicos no cambiaron).
3. **«No se pudo cargar el contenido (Failed to fetch)» al intentar cambios o cargar cosas nuevas.** El texto provenía de `cargarEditor()` en `admin/editor.js`; ahora las lecturas y escrituras del panel usan `window.BQRed` (`pedir`/`esRed`) con `AbortController`, timeout y reintentos acotados `[600, 1600]` ms solo en lecturas (`apiGet` 3 intentos, 12 s, reintento 429/5xx; `guardarArchivo` 1 intento, 45 s, sin reintentos automáticos por posibles commits duplicados), mensajes en castellano y botón «Reintentar». `admin/editor-media.js` usa el mismo helper (`apiFetch`, `pedirLocalMedia`, `guardarLocalMedia`, etc.). Además, `js/main.js` (`loadJSON`) y `js/clientes.js` (`cargarJSON`) reintentan una vez (600 ms) ante corte de red o 429/5xx; la portada muestra «No se pudo cargar el contenido» con «Revisá tu conexión a internet y volvé a intentar.» y botón «Reintentar», y Clientes ya no concatena `err.message` al aviso.

**Verificado en navegador local antes de publicar:** login temprano (local marca y restaura botones, sin navegar), token vacío («Pegá un token de acceso para entrar.»), token falso con GitHub inaccesible (3 intentos por endpoint, aviso «No se pudo conectar con GitHub. Revisá tu conexión e intentá de nuevo.», botón restaurado, token no persistido, consola limpia), token en sesión con GitHub inaccesible (pantalla de carga con aviso y «Reintentar», token conservado), `pageshow` restaura botones. Producto nuevo con foto: selector encima, recorte y subida, ficha abierta en ~93 ms, sigue abierta con 1 foto y «Producto 9 de 9»; Escape cierra solo el selector y devuelve foco; pruebas de agregar/editar/quitar/mover fotos y producto, foco conservado al escribir, cierre del selector durante subida con aviso sin aplicar a la ficha, `body` ~68 KB. Portada/Clientes con fallo simulado: reintento recupera la carga (portada con 4 secciones; Clientes inicializa) y fallo persistente muestra aviso/botón o estado vacío, sin `Failed to fetch` visible. `node --check` OK en los 5 JS tocados. Archivos QA temporales e imagen de prueba local eliminados.

**Verificado en producción tras el deploy (2026-12-21):** `/`, `/clientes/` y `/admin/editor.html` responden 200 y referencian `?v=70ba09ae` (sin `?v=242e31de`); las páginas públicas sirven `img-src 'self' data: blob:` y el panel el CSP con el hash nuevo y el inline temprano (`window.__bqTomarAuthPendiente`). Los 17 CSS/JS versionados `?v=70ba09ae` responden 200 (`cf-cache-status` `HIT`/`MISS` según la consulta, ninguno 404 cacheado). Los datos conservan los cambios del panel (`El Tribuni` y precios vaciados) y `/data/clientes.json`, `/robots.txt`, `/sitemap.xml`, `/privacidad.html`, `/terminos.html` y `/404.html` dan 200; `/README.md`, `/BITACORA.md`, `/guias/ESTADO-ACTUAL.md`, `/tools/actualizar-version.js` y `/_config.yml` dan 404. En navegador: portada con 4 secciones, sin error de carga y menú sin «Clientes»; panel en login con botón habilitado «Entrar con usuario y contraseña» y `BQAuthListo=true` (el único error de consola es el beacon de Cloudflare Insights bloqueado por CSP, ajeno a esta tanda).

## 9.18 Ajuste del texto al publicar (2026-12-22, publicado)

- **Pedido:** el cliente confirmó que la publicación del 2026-12-21 funciona bien y pidió cambiar solo el texto que se muestra al aplicar un cambio: «¿Publicar los cambios? Sí: crea un commit en GitHub y la web se actualiza en ~1 minuto.» no debía mencionar GitHub ni dar esa información técnica.
- **Cambio (solo texto):** en `admin/editor.js` (`publicar()`), el texto de `pedirConfirmacion` pasó a **«¿Publicar los cambios? La web se actualizará en menos de un minuto.»**. Ningún otro cambio de código ni de datos; Cloudflare, Worker, `CNAME` y `_config.yml` intactos.
- **Versión y publicación:** `node --check admin/editor.js` OK; `node tools/actualizar-version.js` → **`?v=5c38759b`** en los 3 HTML (idempotente). Antes del push, `origin/main` había avanzado 4 commits del panel hasta `09d0bfb` (imágenes `og-image-af5471.jpg` y `5152511045283810902-29dc07-abc4f2.jpg`, más actualizaciones de portada); se integró con `git rebase origin/main` sin conflictos. Commit **`896a900`** («Cambiar texto de confirmacion al publicar sin mencionar GitHub (assets ?v=5c38759b)») y push normal (`09d0bfb..896a900`, nunca `--force`); las 11 imágenes acordadas siguen sin trackear.
- **Deploy y verificación en producción:** workflow `pages-build-deployment` run `51106429315` (`success`). Verificado: `/`, `/clientes/` y `/admin/editor.html` responden 200 con `?v=5c38759b` (sin `?v=70ba09ae`), los 17 CSS/JS versionados responden 200 y `/admin/editor.js?v=5c38759b` contiene el texto nuevo y ya no contiene «crea un commit en GitHub». Documentación actualizada en un commit de seguimiento.

**Archivos modificados:** `admin/editor.js`, `admin/editor-media.js`, `admin/editor-form.js`, `admin/editor.html`, `index.html`, `clientes/index.html`, `js/main.js`, `js/clientes.js` (commit `b129b35`) y documentación (`README.md`, `BITACORA.md`, `guias/ESTADO-ACTUAL.md`, `guias/ENTREGA-CLIENTE.md`, `guias/RECORRIDO-CLIENTES.md`, `guias/PLAN-NUESTROS-CLIENTES.md`, commit de seguimiento). Sin trackear: solo las 11 imágenes ya acordadas, que quedaron fuera de los commits.
