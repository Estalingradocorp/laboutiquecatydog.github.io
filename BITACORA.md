# Bitácora — La Boutique Cat & Dog

Registro cronológico del proyecto. Convenciones:
- **[prod]** = está en GitHub Pages (repo `Estalingradocorp/laboutiquecatydog.github.io`, rama `main`).
- **[local]** = terminado pero esperando el push final (W5).
- **[worker]** = desplegado en Cloudflare (`sveltia-cms-auth.nicotips27.workers.dev`).
- Cada etapa termina con backup en `_backup/pre-<etapa>-<fecha>/` y verificación automática headless (navegador Edge + protocolo CDP, con GitHub simulado) además de la prueba real del usuario.

---

## 2026-10-21 · Base publicada

- Sitio landing vanilla (HTML/CSS/JS, sin build) en GitHub Pages.
- **G1** [prod]: contenido migrado a `data/sitio.json` + `data/pagina.json`, render con `js/render.js` (verificado A/B contra el HTML original).
- **G2** [prod]: panel Sveltia en `/admin/` (config.yml, login OAuth vía Worker de Cloudflare).
- Guardado de Sveltia verificado end-to-end (commit de prueba `6f12746`); campos ocultos de imágenes preservados.

## 2026-10-22 · Robustez del panel + rediseño estético

- Fix **[prod]** (`09e7734`): Sveltia exigía los campos de texto → todos los `string/text` pasaron a `required: false, default: ''`. Validado con js-yaml y confirmado en producción.
- Definición de links: web pública = `https://laboutiquecatydog.github.io/`, panel = `/admin/`.
- **G3 — rediseño estético** [local] (backup `pre-estetica-2026-10-22_00-52-01`):
  - `setupIntro()` typewriter del título del hero con watchdog de 6 s y flag `halted` (nunca deja botones ocultos); `**negritas**` → spans de acento.
  - Reveal escalonado (`--reveal-delay`), barra de progreso de scroll, `prefers-reduced-motion`.
  - `updateSEO()` dinámico desde `sitio.json` (title, description, OG, JSON-LD `PetStore`) con fallback estático.
  - Sección productos rediseñada: grid `auto-fill minmax(280px,1fr)`, `.product-price`, badge de marca, CTA rojo, fotos `object-fit: cover`.
  - Verificación headless: 0 errores desktop + mobile, typewriter OK, reveal 19/19, 18/18 imágenes, geometría OK (3 por fila, 476 px, sin overlap).

## 2026-10-23 · W1 — Editor visual: fundación

Decisiones con el usuario: cobertura total (secciones + textos + imágenes + `sitio.json`), Sveltia queda como "modo avanzado", el Worker puede extenderse (solo login).

- **Worker extendido** [worker] (`tools/worker-editor.js`): flujo Sveltia intacto; modo `client=editor` agrega cookie `cms-back` y redirige la misma pestaña al editor con `#access_token=…`. Validación de dominio con las mismas reglas (`ALLOWED_DOMAINS`). Desplegado por el usuario en Cloudflare.
- **Fix de configuración**: `ALLOWED_DOMAINS` quedó `laboutiquecatydog.github.io, localhost` — **sin** asterisco (el patrón matchea hostname sin puerto; `localhost*` no matcheaba → pantalla en blanco al loguear en local). El worker local ahora muestra el error visible en vez de página blanca.
- **W1** [local] (backup `pre-editorW1-2026-10-23_00-56-52`):
  - `admin/editor.html` + `editor.css` + `editor.js`: login GitHub (token en `sessionStorage`), lista de secciones (drag & drop, ↑↓, ocultar, duplicar, eliminar, agregar por plantilla), vista previa iframe, publicación = commit por API (`Editor visual: actualizar secciones de la portada`), borrador automático en `localStorage`, descartar, manejo básico de conflictos (409/422).
  - Verificado: `node --check`, smoke headless y login real del usuario (el panel carga con sesión).
- Lanzadores locales: `preview.cmd` (sitio) y **`Abrir panel (local).cmd`** (levanta servidor + abre el panel).

## 2026-10-24 · W2 — Textos y datos del local

- `admin/editor-form.js` (nuevo): constructor de formularios guiado por reglas por campo (etiquetas en español, textareas, selects, checks, viñetas 1-por-línea, orden de redes). Solo actualiza claves existentes: el JSON conserva su forma exacta.
- Pestaña **«Datos del local»** habilitada: formulario completo de `data/sitio.json` (negocio, redes, menú, pie).
- Panel derecho con toggle **«Vista previa ⟷ Textos»**; publicación de 1–2 commits según qué cambió (mensajes distintos por archivo); borrador separado por archivo.
- Verificación headless (GitHub simulado): formulario con 14 campos + 2 grupos + carrusel; edición marca cambios; publicación doble con SHA y mensaje correctos; 0 errores.

## 2026-10-24 · W2.5 — Edición directa en la vista previa

Feedback del usuario: el clic en la lista no debe saltar a textos; editar lo más posible dentro de la vista previa.

- `admin/editor-inline.js` (nuevo): marca los textos editables del sitio renderizado y permite escribir sobre ellos (contenteditable `plaintext-only`); Enter confirma, Escape revierte; los enlaces no navegan dentro de la miniatura; el título del hero reconstruye `**negritas**` desde los `<span class="accent">`.
- `js/main.js`: gancho `BQPreview.renderizar/reiniciar` (re-render con los datos del editor + re-init de carruseles/reveal/filtros; sin typewriter en preview). Inocuo en producción.
- `js/render.js`: las secciones con `oculto: true` **dejan de renderizarse** (el botón del ojo ahora es real).
- El clic en la lista pasa a **seleccionar** (resalta en lista y en vista); el formulario queda como modo alternativo sincronizado.
- Bugfix del día: al quitar `contenteditable` el `focusout` re-entraba en `finalizar(true)` y pisaba la reversión de Escape → el estado se baja antes de tocar el DOM.
- Verificación headless: clic en lista no salta de modo; edición in situ actualiza modelo + chip; re-render refleja el cambio; edición del pie (sitio.json) en vivo; Escape revierte; 0 errores.

## 2026-10-24 · W3 — Imágenes

- `admin/editor-media.js` (nuevo) — **BQMedia**:
  - **Galería**: listado de `assets/img/` por API (funciona con repo privado; miniaturas por `Accept: raw`); detecta variantes `-900` para armar srcset.
  - **Subida**: archivo de la PC → canvas → JPEG 82 % máx. 1600 px (+ variante `-900` cuando el campo la usa; logo mantiene PNG máx. 600 px) → **un commit por imagen** vía Git Data API (blobs → tree → commit → ref).
- Imágenes editables por **dos caminos**: clic sobre la foto en la vista previa, o miniatura + «Cambiar…» en el formulario.
- Listas editables (fotos del carrusel, tarjetas, productos, fotos de producto): **↑ ↓ ✕** y **«+ Agregar …»** que exige elegir imagen primero (nada queda sin foto).
- Verificación headless con inyección de archivo real por CDP: 2000×1200 → 1600×960 + `-900`; secuencia git completa en un commit; 0 errores.

## 2026-10-24 · W4a — Catálogo ordenado y más control

Feedback del usuario: cómo quitar productos, y organizar el catálogo si crece.

- **Paginación del catálogo** [local, sitio público]: `js/render.js` agrega el contenedor y `js/main.js` pagina en **bloques de 6** con flechas ‹ ›, números (ventana de 7 con «…»), «Página X de Y» con `aria-live`; los **filtros repaginan** el resultado y vuelven a la página 1; con ≤6 no se muestra nada; degradable sin JS. Estilos en `css/styles.css` (`.product-pagination`).
- **Quitar productos** con tres caminos: insignia **✕** al pasar el mouse sobre el producto en la vista previa (con confirmación), botón **«Quitar este producto»** en el formulario, y ✕ de siempre.
- Verificación headless: 5 productos sin paginación → 7 = «Página 1 de 2» → página 2 muestra 1 → filtro «Gatos» repagina y oculta controles (1 página) → quitar producto vuelve a ajustar solo; 0 errores.

---

## 2026-10-24 · W4b — Deshacer/rehacer y conflictos

- **Historial de deshacer/rehacer**: instantáneas del modelo completo (`pagina.json` + `sitio.json`, separador `\u0000`), máximo 60, captura con *debounce* de 600 ms para que una ráfaga de teclas no llene el historial de micro-estados. Se accede con **`Ctrl+Z` / `Ctrl+Y`** (o `Ctrl+Shift+Z`) y con los botones **Deshacer/Rehacer** del topbar (con estado deshabilitado correcto). Mientras se escribe en un campo, el undo nativo del navegador no se intercepta (sus eventos `input` re-sincronizan el modelo).
- **Chip honesto**: `compararConPublicado()` recalcula los flags de borrador contra una instantánea base capturada al cargar y al publicar — si deshacer vuelve exactamente al estado publicado, el chip se apaga y el borrador local se limpia solo.
- **Conflictos pre-vuelo**: antes de publicar se compara el SHA remoto de cada archivo sucio con el local; si GitHub cambió mientras editabas (otra pestaña, Sveltia, commit directo) aparece un modal claro: «Aceptar» descarta y recarga, «Cancelar» conserva el borrador intacto. Nunca se pisa a ciegas (fallback por 409/422 conservado).
- **Bugfix importante (edición inline)**: `doc.body.click()` programático no mueve el foco → la edición quedaba "abierta"; al deshacer, el re-render arrancaba el `contenteditable` del DOM y un `focusout` tardío re-escribía el valor viejo sobre el modelo restaurado. Triple fix: `BQInline.cancelar()` (cierra sin escribir) llamado antes de restaurar/re-renderizar; guarda `isConnected` en `finalizar` (DOM desactualizado no escribe nada); y los re-renders programados cancelan la edición abierta primero.
- Documentación: README actualizado (panel visual, estructura, login, ALLOWED_DOMAINS sin asterisco, paginación, etapas W1–W4) y esta bitácora creada.
- Verificación headless: trayectoria del historial (editar → deshacer estable → rehacer), atajo `Ctrl+Z`, conflicto simulado cambiando el SHA remoto (modal + cancelar conserva + aceptar recarga limpia); 0 errores.

---

## 2026-10-24 · W4c — Flechas tipo Word + recuperación de lo publicado

Feedback del usuario: "si el cliente hace algo mal, tiene que poder volver atrás, como las flechas de Word". Dos capas nuevas sobre el deshacer de W4b:

- **Flechas tipo Word**: los botones Deshacer/Rehacer pasaron a ser íconos de flecha curva (↶ ↷) con tooltip del atajo. Además el atajo `Ctrl+Z`/`Ctrl+Y` ahora **también funciona mientras el foco está en la vista previa** (los eventos keydown del iframe se reenvían al editor; si el foco está en un texto editable de la vista, manda el deshacer nativo).
- **Historial de versiones** (ícono de reloj ⋾): la red de seguridad para errores **ya publicados**, que el deshacer de sesión no cubre. Lista las últimas 10 versiones publicadas de cada archivo (via `/commits?path=…`) con fecha legible y mensaje de commit; «Restaurar» trae el contenido de esa versión (`contents?ref=<sha>`) y lo carga **como borrador**: se revisa en la vista previa, no se publica nada solo, y la restauración misma entra al historial de deshacer (Ctrl+Z la revierte). Cero riesgo de perder nada: siempre hay que confirmar con «Publicar cambios».
- Sistema de seguridad resultante, en capas: 1) Deshacer/Rehacer (sesión), 2) Descartar (vuelve a lo publicado), 3) Historial de versiones (recupera incluso lo ya publicado), 4) respaldo final: el historial completo de commits de GitHub.
- Verificación headless: íconos presentes y funcionales; deshacer por botón-ícono; rehacer; editar de nuevo + `Ctrl+Z` con foco en el iframe revierte; modal de versiones con 2 grupos y 3 filas; restaurar la versión vieja del antetítulo → borador "VERSION-VIEJA" **visible en la vista previa**; deshacer la restauración vuelve al estado previo; 0 errores.

---

## 2026-10-24 · W5a/b/c — SEO técnico, editor único y copias de seguridad

Decisiones del cliente: videos de Instagram **descartados**; Search Console **para después del push**; WhatsApp como único teléfono (NAP). Objetivo de la vuelta: SEO/meta impecables para indexación, **un solo editor** con todo integrado, copias de seguridad del contenido, auditoría, docs. Todo en local.

### W5a — SEO/GEO técnico
- **`robots.txt`** (nuevo): permite la web, excluye `/admin/`, `/graphify-out/`, `/_backup/` y `*.cmd`; declara el sitemap.
- **`sitemap.xml`** (nuevo): URL única con lastmod — lo que se envía en Search Console.
- **Bloque `seo` editable** en `data/sitio.json` (título/descripción) → `updateSEO()` lo aplica en vivo con *fallback* local; el panel lo muestra con pistas de longitud (≤60 / ≤155).
- **JSON-LD mejorado**: URLs absolutas, `url`, `logo`, `image` (og-image), `priceRange: "$"`, `@id`, y **horarios parseados de `negocio.hours`** (antes fijos "10:00-13:00" aunque el cliente cambiara los horarios).
- **`assets/img/og-image.jpg`** (nuevo): 1200×630 recortada de slide-1 para previews de WhatsApp/redes; metas OG/Twitter apuntando a ella.
- Textos con intención local: portada, contacto y pie mencionan Salta.
- `.gitignore`: `graphify-out/`.

### W5b — Editor único (Sveltia retirado)
- **Campos avanzados integrados**: `srcset`/`sizes`/`ancho`/`alto`/`prioridad`/`imagenAncho`/`imagenAlto` dejan de estar ocultos y aparecen en cajas plegables «Campos avanzados» por item (el editor los completa solo al subir fotos, pero ya nada queda fuera del panel).
- `id`/ancla pasa a **editable con advertencia**; `huella` con opción **«ninguna»** y etiqueta corregida (es el lado del camino decorativo, no del texto).
- `/admin/` → `admin/index.html` es un redirect al editor; **`config.yml` eliminado**; fuera el link «Modo avanzado» del topbar.

### W5c — Copias de seguridad + robustez
- **Copias de seguridad** (ícono de copias): lista de copias locales en el navegador (máx. 15) con fecha y etiqueta; **auto-copia «Antes de publicar»** en cada publicación; copias manuales; **descargar a archivo JSON**; **subir desde archivo**; restaurar carga **como borrador** (deshacible, no publica). Red de seguridad completa en capas: deshacer → descartar → copias locales → versiones publicadas (Git) → historial del repo.
- **Auditoría y correcciones**: reordenar/ocultar/duplicar/eliminar/agregar ahora refrescan **la vista previa en vivo** (antes solo marcaban borrador); `irASeccion` alinea índices con secciones ocultas; `BQMedia.abrir()` resetea el estado de una apertura anterior.
- **Paw-trail dinámico (G4 cerrado)**: los tramos salen del orden real + campo `huella` (con «ninguna» y auto-intercalado); `main.js` pasa `pagina` a `renderPawTrails`; `BQPreview.renderizar` redibuja las huellas en la vista del editor (antes quedaban borradas tras el primer re-render); tabla clásica como *fallback*.
- **Bugfix crítico** encontrado por el E2E: `updateSEO` usaba `set()` (helper de render.js inexistente en main.js) → ReferenceError que rompía el arranque del sitio. Corregido a `isConfigured()`.

**Verificación E2E (0 errores):** sitio con SEO dinámico completo (title desde el bloque seo, JSON-LD con url/@id/priceRange/logo absolutos/horarios, og-image, huellas) · editor sin Sveltia · 3 cajas de avanzados con 5 campos c/u + id editable + huella con «ninguna» · grupo SEO con pistas · copia manual + auto-copia «Antes de publicar» al publicar · huellas redibujadas tras reordenar. `robots.txt`, `sitemap.xml`, `og-image.jpg` y el redirect de `/admin/` servidos por el servidor local.

---

## 2026-10-24 · Auditoría de seguridad completa

Objetivo: verificar que el sitio, el panel y el login sean seguros para el cliente, **probando vulnerabilidades reales**, y dejar todo listo para la presentación.

### Pruebas ejecutadas (navegador real por CDP + curl)
- **Batería XSS**: payloads `<img onerror>`, `<script>`, `<svg onload>`, `javascript:` en **todos los campos editables** de `pagina.json` y `sitio.json` (títulos, botones, precios, menú, redes, contacto…), renderizados por el propio motor del sitio vía `BQPreview`. Resultado: **0 ejecuciones**, 0 elementos maliciosos, 0 scripts inyectados, textos renderizados como texto inerte.
- **Path traversal** contra `tools/serve.js`: 10 variantes (`../`, `%2e%2e`, `..%5c` para Windows, doble codificación, rutas absolutas) con `curl --path-as-is`. Resultado: **todas 403**. (Hallazgo de metodología: los "200" iniciales eran normalización del cliente HTTP, no del servidor.)
- **CSP activa y verificada**: scripts inline dinámicos → bloqueados; scripts externos (`data:`) → bloqueados; sitio 100 % funcional (clase `js` por hash correcto, JSON-LD vivo, 0 violaciones en consola).
- **Higiene del token**: URL limpia post-login, token solo en `sessionStorage` (no en localStorage), y todas las peticiones con `Authorization` van **exclusivamente** a `api.github.com`.
- **Escaneos**: secretos hardcodeados (0), contenido mixto (0), `innerHTML` del panel revisado (solo constantes o contenido escapado), `rel="noopener"` en `_blank` ✓, subida de imágenes re-codificada por canvas ✓.

### Hallazgos corregidos
1. **Enlaces editables aceptaban `javascript:`** (botones del hero, tarjetas, menú/nav, redes) → sanitizador **`hrefSeguro()`** en `render.js`: solo `#`, rutas internas, `https:`, `mailto:`, `tel:`; el resto se neutraliza en `#`.
2. **Página de error del Worker** interpolaba el `site_id` sin escapar (inyección HTML teórica) → `escapeHtml()` en `tools/worker-editor.js`. El Worker desplegado hoy no refleja el dato (verificado con curl), así que es refuerzo pendiente de re-deploy (documentado en el informe).
3. **Servidor local sin `nosniff`** → cabecera `X-Content-Type-Options` agregada.

### Entregables
- **`guias/INFORME-SEGURIDAD.md`**: informe presentable (resumen ejecutivo para el cliente, qué se probó, hallazgos corregidos, recomendaciones — 2FA en GitHub — y checklist previo a publicación).
- README: nueva sección «Seguridad».
- Verificación final: sitio renderiza completo con CSP + sanitizador (0 errores, 0 violaciones), editor funcional.

**Estado**: APROBADO para presentar. Siguiente paso con visto bueno del cliente: push a producción → re-deploy del Worker hardenado → Search Console + Google Business Profile.

---

## 2026-10-24 · Cierre — ayuda integrada, carga ágil y publicación en producción

Últimos ajustes pedidos por el desarrollador y **push a producción** con su instrucción explícita.

- **Ayuda integrada en el panel**: botón «?» en el topbar → modal con 6 guías cortas (editar textos, fotos, secciones y productos, publicar, recuperación ante errores, sesión). Cierra con clic afuera o la ✕ como el resto de los modales.
- **Carga ágil y revelado suave** (feedback: «lo último en cargar es el título, subtítulo e imagen»): la causa era que todo el contenido esperaba a que el título terminara de escribirse (~2,5–3 s). Ahora el bloque se revela **en paralelo** a la escritura (`enter()` a los 90 ms con la cascada escalonada existente) y el typewriter va más liviano (19 ms/carácter, arranque a 120 ms, pausa de segmento ×3). Medido: contenido visible a ~0,5 s, título completo a ~1,6 s (antes ~3 s). Verificado con headless + sin violaciones de CSP.
- **Auditoría visual de la portada**: carrusel del hero a 3:2 (~505×337 px en desktop), tamaño correcto; nota documentada: las fotos fuente son 2.17:1, así que se recortan los laterales al presentarlas en 3:2 — si alguna foto se viera apretada, la solución es subir una versión más cuadrada desde el panel.
- **Push a producción** con instrucción explícita del desarrollador. Sveltia queda retirado también en producción (`/admin/` redirige al editor visual; `config.yml` se borra del repo). Auditoría del paw-trail registrada (sin cambios) con tres opciones de mejora propuestas para decisión del cliente.
- Pendiente post-push: re-deploy del Worker en Cloudflare con `tools/worker-editor.js` hardenado (paso a paso en el informe de seguridad) y Search Console + Google Business Profile con visto bueno.
- Documentación: **`guias/PRESENTACION-CLIENTE.md`** (guía de la reunión de entrega: checklist, guion de demo de 15 min, argumentos de valor, preguntas difíciles y qué no prometer) y README actualizado (ayuda «?», tiempos de la intro).

---

## 2026-10-24 · Ronda de feedback: fixes del panel, huellas orgánicas y entrega

Ronda de correcciones sobre feedback real de uso + preparación de la entrega al cliente final.

### Correcciones de bugs del panel
- **La pantalla saltaba al tocar una foto en productos** (muy molesto: "toco una imagen y tengo que bajar de nuevo"): dos causas corregidas. (1) Tocar algo dentro de la vista **selecciona la sección sin hacer scroll** — `seleccionarSeccion(indice, hacerScroll)`: scroll solo al elegir desde la lista, nunca desde clics dentro de la propia vista. (2) El re-render de la vista **conserva la posición de scroll** (`scrollY` capturado y restaurado en `programarRerender`).
- **Imágenes recién subidas no se veían en el producto en la vista previa local** (salían vacías): el archivo vive en GitHub pero todavía no en el disco local. `BQMedia` deja una copia en memoria (`window.BQ_SUBIDAS[ruta] = dataURL`) y el editor la inyecta en la vista y en las miniaturas del formulario → el resultado se ve **al instante** (en la web pública aparece sola cuando Pages reconstruye, ~1 min).

### Huellas — Opción A (orgánico), elegida por el desarrollador
- Longitud de onda **por altura de sección** (una onda cada ~340 px, acotada 1,15–4,6): las secciones largas ondean más veces en vez de estirar la misma onda → dejó de verse genérico.
- **Pisadas dobles ocasionales** (~8 %, misma mascota, desplazadas y con inclinación propia): pausas del animal que suman vida.
- Tamaño con variación más marcada (0,8–1,25). Se conserva: semilla determinista, fade de extremos, lado por campo `huella`, móvil (solo primer y último tramo).
- *Nota de la corrida:* un typo `AMPLITUD_MAX` tumbaba el arranque del sitio (detectado por el E2E); corregido y re-verificado (desktop: 91 huellas con dobles; móvil: 37).

### Acceso discreto al panel
- **Tres clics seguidos en el logo** (ventana de 1,4 s) → abre `/admin/editor.html`. Inofensivo: no expone nada, el login con GitHub sigue siendo obligatorio, `/admin/` sigue excluido de buscadores. Desactivado cuando la página está embebida (vista previa del editor).

### Pase móvil verificado (390×844)
Sin overflow horizontal, hero a una columna, menú hamburguesa accesible, paginación oculta con catálogo corto, huellas en modo móvil. Sin regresiones.

### Entrega al cliente
- **`guias/ENTREGA-CLIENTE.md`**: qué necesita el cliente (nada instalado: navegador + sus cuentas GitHub/Cloudflare con 2FA), rol del pendrive (respaldo, no requisito), por qué NO instalarle Node/Git/GitHub Desktop, el flujo 100 % web, y checklist de la reunión de entrega.
- Push pendiente del lado del desarrollador (GitHub Desktop con la cuenta del cliente; el shell local tiene logueada la cuenta equivocada `nicolabarranco27-a11y`).

**Verificación E2E (0 errores):** scroll determinista con `scroll-behavior: auto` inyectado (tocar foto: 2937→2937 exacto; re-render: 2937→2937), triple-click navega al panel, subida visible al instante en la vista (src=data:), huellas presentes desktop/móvil, móvil sin overflow.

---

## 2026-10-24 · Retiro de las huellas + guía de entrega ampliada

Decisión del desarrollador tras verlo en vivo: **las huellas decorativas se quitan de la página** ("queda mejor sin eso").

- Remoción limpia, sin dejar huérfanos: `js/paw-trail.js` eliminado del repo (queda en el historial de git por si algún día vuelve), script tag fuera de `index.html`, llamadas a `renderPawTrails` fuera de `main.js` (boot y `BQPreview.renderizar`), bloque CSS `.paw-trails` fuera de `styles.css`.
- Campo **`huella` retirado de punta a punta**: eliminado de las 5 secciones de `data/pagina.json` y de las plantillas del editor; fuera de las `REGLAS` del formulario y agregado a `TECNICOS` (si un borrador viejo lo trae, no se muestra).
- Documentación sincronizada: README (sección del componente eliminada, estructura, funcionalidades), guía de presentación (fuera la mención de "huellitas") y **guía de entrega ampliada**: aclaración explícita de que `preview.cmd` y `Abrir panel (local).cmd` son herramientas del DESARROLLADOR — el cliente nunca levanta localhost, su panel vive en internet.

---

## 2026-11-03 · Auditoría de seguridad/UX + control de acceso al panel

### Auditoría completa y correcciones (commit `1006ac6`) [prod]

Revisión de seguridad, estabilidad y UX del sitio y del panel. 25 hallazgos; los relevantes corregidos y verificados con 31 pruebas E2E (sitio + panel, 0 errores de JavaScript) y 8 contra producción.

- **Seguridad**: la documentación interna (`README.md`, `BITACORA.md`, `guias/`, `tools/`, `preview.cmd`, `_config.yml`) **dejó de publicarse**. GitHub Pages corre Jekyll 3.10.0, que publicaba los `.md` como páginas; ahora están en el `exclude` de `_config.yml` y `robots.txt` los bloquea además. Se agregaron `404.html`, `privacidad.html` y `manifest.json`, y `robots.txt` con `Disallow` para `/admin/`.
- **UX del panel**: el re-render de la vista ya no patea el scroll al tocar una foto; Escape cierra modales y el foco vuelve al botón de origen; la vista previa de "Datos del local" lleva al pie (`#contacto`); los errores de red se muestran en español según el código HTTP (401/403/404/409/422/429/5xx) en lugar de texto técnico; el pie de la web se edita por clave `data-sitio` (el teléfono del local ahora es editable); los `input file` son alcanzables por teclado; los mensajes al guardar usan el sistema de avisos global (`window.BQToast`) sin duplicar listeners.
- **Sitio**: carrusel del hero con autoplay que respeta `prefers-reduced-motion`; `<noscript>` con H1, WhatsApp, dirección y horario; `preload` con `imagesizes` correctos; `width`/`height` en las 18 imágenes; `hrefSeguro` rechaza URLs `//`; límite de 8 MB y validación de tipo en la subida de imágenes; miniaturas livianas con `IntersectionObserver` y liberación de `objectURL`; imágenes re-codificadas con `sharp` (−760 KB) y 3 huérfanas borradas.
- **Verificado en producción**: `/README.md`, `/BITACORA.md`, `/guias/*`, `/tools/*` → **404**; `/`, `/admin/editor.html`, `/privacidad.html`, `/404.html`, `/manifest.json` → **200**.

### Control de acceso: quién puede publicar [prod]

- El repositorio es **público** (lo exige GitHub Pages): lo único que se protege es **quién publica**.
- El desarrollador pasó a ser **colaborador con escritura** (`push`, sin ser admin) del repo `laboutiquecatydog/laboutiquecatydog.github.io`. Antes el push salía con el token del cliente (403 con la cuenta del desarrollador) y ese token quedó guardado en el keyring de la máquina del desarrollador → **ya se quitó** (`gh auth logout`), el helper de git ahora usa la cuenta propia.
- La rama `main` quedó protegida: sin force-push y sin borrado de rama; los pushes directos siguen permitidos (no se pide PR para publicar desde el panel).
- Verificado que una cuenta **sin** permiso de escritura es rechazada por el panel con el mensaje "La cuenta @X no tiene permiso para editar este sitio", y que el token rechazado se borra de la sesión (4/4 pruebas propias).

### Worker de login: scope reducido [worker]

- El Worker desplegado seguía pidiendo `scope=repo,user`: al autorizar, GitHub mostraba al cliente **"acceso a todos sus repositorios (públicos y privados)"**. Como el repo del sitio es público, `public_repo` alcanza.
- **Re-despliegue por API de Cloudflare** (2026-11-03) con `tools/worker-editor.js`, conservando los bindings (`keep_bindings`: `plain_text` + `secret_text`): `ALLOWED_DOMAINS`, `GITHUB_CLIENT_ID` y `GITHUB_CLIENT_SECRET` siguen intactos. Rollback guardado: el archivo del commit `213f7de` (el que estaba desplegado).
- Verificado: el redirect a GitHub ahora pide `public_repo,user`; `/callback` canjea el código y devuelve 302 al panel; un dominio fuera de `ALLOWED_DOMAINS` se rechaza con 400 y mensaje en español.

### Decisión de fondo: la llave del login se queda en la cuenta del desarrollador

La **OAuth App** y el **Worker** son la "llave de la puerta" del panel, no el contenido: el token que obtiene el cliente es **de la cuenta del cliente**, que es la dueña del repo y la única que decide qué se publica. La llave se queda en la cuenta del desarrollador (decisión 2026-11-03) para que el cliente no tenga que administrar Cloudflare; el traspaso al cliente queda documentado en 3 pasos en `guias/ENTREGA-CLIENTE.md` (sección 0) por si algún día lo pide, y el **PAT de alcance fino** sigue siendo el plan B si el desarrollador dejara de dar mantenimiento.

> Corrección de la guía de entrega: los nombres de las variables del Worker son `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `ALLOWED_DOMAINS` (la guía decía `CLIENT_ID`, `CLIENT_SECRET`, `ORIGIN` y `ALLOWED_REPOS`, que no existen).

---

## 2026-11-05 · Huella legal del proyecto + respaldo del código fuente

Trabajo pedido por el desarrollador: **que la empresa quede como titular de los derechos** en los documentos legales del sitio (no el nombre comercial del negocio) y dejar preparada la compra del dominio propio.

### Decisión de fondo

La reserva de derechos la hace **Estalingrado Corp** (la empresa que desarrolla y mantiene el software), no el nombre "La Boutique Cat & Dog" (que es marca del cliente). En el pie de la web, la línea de copyright ahora dice *"Estalingrado Corp. Todos los derechos reservados."* y se agregó *"Desarrollo y operación: Estalingrado Corp"*. El negocio sigue apareciendo con su marca en todo el sitio: lo que se protege es el **software**, no la marca ajena.

### Archivos nuevos

- **`terminos.html`** (publicado): quién es el responsable (Estalingrado Corp opera el sitio y es titular del software; el negocio es el que vende), datos de inscripción a solicitud, naturaleza informativa del sitio (sin carrito ni pago online), precios orientativos, propiedad intelectual (marca y fotos del negocio / software de Estalingrado Corp con licencia de uso y prohibición de copiar, modificar o redistribuir sin autorización), consultas y reclamos, ley aplicable (Salta), cookies y aviso de cambios.
- **`LICENSE`** (raíz del repo, **excluido de la publicación** vía `_config.yml`): copyright de Estalingrado Corp, autoría a nombre de la empresa (sin nominación personal) con el derecho moral de paternidad de la Ley 11.872 (inalienable), licencia de uso no exclusiva e intransferible al negocio, prohibición de sublicenciar o revender.
- **`guias/CONTRATO-LICENCIA-USO.md`** (interno): modelo en blanco de 17 secciones + Anexos I/II + **bloque de firmas**. Objeto, límites de la licencia, titularidad y autoría, marca y contenidos del cliente, cuentas y dominio, entregables, soporte, precios, obligaciones, derechos de imagen, confidencialidad, portfolio, terminación (la licencia de uso sobrevive al fin de la relación), responsabilidad, ley aplicable y firmas.
- **`guias/AUTORIZACION-DOMINIO.md`** (interno): autorización para registrar y administrar el dominio, con **bloque de firma**; variante A (el cliente entrega su CUIT y lo registra como apoderado) y variante B (se registra a nombre del desarrollador con compromiso de transferencia sin cargo en 30 días); tabla de los datos que hay que pedirle al cliente; notas de ejecución de NIC.ar.

### Archivos modificados

- `privacidad.html`: el bloque "Quién es el responsable" ahora nombra a Estalingrado Corp como responsable del tratamiento y titular del software, con el negocio y su domicilio; se agrega la línea de datos de inscripción a solicitud.
- `js/render.js`: el pie suma los links **Aviso de privacidad · Términos y condiciones** y la línea "Desarrollo y operación: Estalingrado Corp".
- `data/sitio.json`: `footer.copyright` → "Estalingrado Corp. Todos los derechos reservados." (sigue editable desde el panel).
- `_config.yml`: `LICENSE` agregado al `exclude` (evidencia de titularidad visible en GitHub, pero no publicada).
- `guias/ENTREGA-CLIENTE.md`: sección 0 con el procedimiento real del dominio; sección 8 reescrita con el paso a paso de NIC.ar → Cloudflare → GitHub Pages → Worker; **sección 9 nueva** (documentos legales, pendientes que requieren al cliente y decisiones de la empresa).
- `README.md`: estructura, estado, sección de licencia y pendientes actualizados.

### Regla que se respetó

**Nada sensible en el repositorio público**: el repositorio es público (lo exige GitHub Pages) → los documentos firmados se completan **fuera de GitHub**; en el repo no hay CUIT, razón social, domicilio fiscal, honorarios ni datos del cliente. Por eso el contrato y la autorización son **modelos en blanco** con campos entre corchetes.

### Investigación del dominio (verificada en fuente oficial + WHOIS)

- Los `.ar` **solo se registran en NIC Argentina** (`nic.ar`): Cloudflare y GitHub no los venden; Cloudflare se usa después como zona DNS. Precios: `.com.ar` $8.500/año, `.ar` $25.500/año, `.net.ar` $8.500/año.
- **Libres** (WHOIS de NIC.ar): `laboutiquecatydog.com.ar` (recomendado), `laboutiquecatydog.ar`, `laboutiquecatydog.net.ar`, `boutiquecatydog.com.ar`, `la-boutique-cat-y-dog.com.ar`, `laboutiquecatydog.com` (este último, en un registrador internacional). `laboutique.com.ar` está ocupado.
- Requisitos: **CUIT + Clave Fiscal nivel 2** para el titular; **nivel 3** para operar en representación de otra persona. Transferencia: $8.500 y el destinatario tiene **4 días corridos** para aceptarla (debe haber entrado antes a Trámites a Distancia).
- **Estalingrado Corp todavía no puede ser titular**: sin inscripción en ARCA no tiene CUIT → pendiente de la empresa, no del sitio.
- El **WHOIS es público** (titular, DNS, fechas) y el nombre contiene una marca ajena → NIC.ar puede pedir comprobante de autorización: hay que pedirla **antes** de pagar.
- Los datos de Cloudflare (4 registros A de GitHub Pages, CNAME de `www`, SSL Full strict, 301 de `www` → naked, TXT `_github-pages-challenge-…`) y la necesidad de **agregar el dominio a `ALLOWED_DOMAINS` del Worker** quedaron documentados en la guía de entrega.

### Leyes: lo que no se pudo verificar

- **Ley 11.872** (derecho moral de paternidad del autor, inalianable; derechos económicos cedibles): el texto legal se redacta **sin citar artículos**, por si el número o el contenido cambiara.
- **Ley 27.266** (Libro de Reclamaciones Virtual): `argentina.gob.ar` devolvió 500 y las búsquedas no dieron resultado oficial → **no se pudo confirmar** el alcance. La frase del sitio ("el libro de reclamos virtual se entrega a quien lo solicite") queda **pendiente de validación con el contador** antes de darla por exacta.

### Respaldo del código fuente

Se crearon **dos repositorios privados de respaldo** en la cuenta del desarrollador: `laboutiquecatydog-mirror` (SHA `f235012`) y `sveltia-cms-auth-mirror` (SHA `6e3a01d`), con el remote `respaldo` agregado al repo local (`git push --all respaldo`).

### El dominio propio: `laboutiquecatydog.com.ar` en producción

- **Registrado en NIC.ar por el cliente** y delegado en Cloudflare (nameservers `jakub.ns.cloudflare.com` / `priscilla.ns.cloudflare.com`, zona `83317105a3afc27218bd598b7e2a2182`, plan Free). GitHub Pages validó el DNS y creó solo el `CNAME` (`3c745f6 Create CNAME`).
- Estado verificado: `https://laboutiquecatydog.com.ar/` responde **200 con TLS válido**; `http://` también respondía 200 sin saltar a HTTPS (pendiente: activar **Always Use HTTPS** en Cloudflare); `www.laboutiquecatydog.com.ar` **no resuelve** (pendiente: crear el registro CNAME `www` → `laboutiquecatydog.github.io`).
- **El panel se había quedado sin login**: con el dominio nuevo, `/auth` en el Worker devolvía **400** ("el dominio no está en ALLOWED_DOMAINS") porque la variable seguía siendo `laboutiquecatydog.github.io, localhost` → y como la URL vieja ahora redirige a la nueva, tampoco se entraba por `laboutiquecatydog.github.io`. **Worker redesplegado** con `ALLOWED_DOMAINS = "laboutiquecatydog.com.ar, www.laboutiquecatydog.com.ar, laboutiquecatydog.github.io, localhost"` (versión `89c81374`, secret `GITHUB_CLIENT_SECRET` conservado). Verificado: origen nuevo 302 ✓, `www` 302 ✓, origen viejo 302 ✓, dominio falso 400 ✓, scope `public_repo,user` ✓.
- **URLs absolutas migradas** al dominio propio: `index.html` (canonical, `og:image`, `og:url`, `twitter:image`), `robots.txt` (Sitemap), `sitemap.xml` (`<loc>` + `lastmod`) y `js/main.js` (respaldo del link "En producción" del aviso de `file://`).
- La URL vieja `laboutiquecatydog.github.io` ahora **redirige 301** al dominio propio: los enlaces guardados y los marcadores del panel siguen funcionando.

### Publicación y verificación en el dominio propio

- Dos commits: `968d234` (huella legal) y `82a2b71` (URLs al dominio nuevo), sobre el `3c745f6 "Create CNAME"` que creó GitHub (el repo local quedó un commit atrás → `git pull --rebase` antes de pushear).
- **Hipó de GitHub Pages**: el primer build quedó clavado en `building` (~10 min) y al disparar un rebuild ambos deploys fallaron con *"Deployment cancelled"* (el job de **build** de Jekyll había salido `success`; lo que se caía era el paso de deploy). Se relanzó el build → `built` + deployment `success`. La web nunca dejó de servir (seguía la build anterior).
- **Verificado en producción sobre `https://laboutiquecatydog.com.ar/`**: `/terminos.html` 200 ✓ · `/privacidad.html` 200 ✓ · `/LICENSE` 404 ✓ · `/guias/*` 404 ✓ · canonical, `og:url`, `og:image`, `twitter:image`, `sitemap.xml` y `robots.txt` con el dominio nuevo ✓ · pie con los links legales y "Desarrollo y operación: Estalingrado Corp" ✓ · `footer.copyright` = "Estalingrado Corp. Todos los derechos reservados." ✓.
- **Suite de producción 9/9** sobre el dominio propio (0 errores de JavaScript), incluida la nueva prueba del flujo de login: el panel lleva a GitHub con el `client_id` correcto y `scope=public_repo,user`.
- **Hallazgo de privacidad**: Cloudflare inyecta su beacon de analítica (`static.cloudflareinsights.com`), que la CSP del sitio bloquea (por eso aparece como violación en la consola y **no** se carga). Como el aviso de privacidad declara que no hay cookies ni analítica, lo correcto es **desactivar Web Analytics en el panel de Cloudflare** (o, si se quiere usar, hay que permitirlo en la CSP y corregir el aviso).

---

## 2026-11-05 · El dominio propio en producción (segunda tanda): DNS, HTTPS, incidente y revisión del aviso

### Estado final del dominio (todo verificado)

| Comprobación | Resultado |
|---|---|
| `laboutiquecatydog.com.ar` (ápex) | CNAME → `laboutiquecatydog.github.io`, proxied (naranja) → resuelve a las IPs de Cloudflare ✓ |
| `www.laboutiquecatydog.com.ar` | CNAME → `laboutiquecatydog.github.io`, proxied ✓ |
| `https://laboutiquecatydog.com.ar/` | **200** con TLS válido ✓ |
| `https://www.laboutiquecatydog.com.ar/` | **301 → `https://laboutiquecatydog.com.ar/`** ✓ (sin loop) |
| `http://laboutiquecatydog.com.ar/` | **301 → https** ✓ (Always Use HTTPS) |
| `https://laboutiquecatydog.github.io/` | 301 → el dominio propio ✓ (los enlaces guardados siguen sirviendo) |
| Web Analytics de Cloudflare | sin beacon inyectado ✓ (sin seguimiento y sin violación de CSP) |

### Incidente: el ápex quedó sin registro

Al **editar** el registro CNAME del ápex y cambiarle el Nombre a `www`, Cloudflare **lo renombró en el lugar** (no crea uno nuevo) → el ápex se quedó **sin ningún registro** → el dominio no resolvía y la web quedaba caída (la URL vieja de GitHub redirigía a un destino inexistente). Se detectó consultando los **servidores autoritativos** de Cloudflare (`jakub`/`priscilla.ns.cloudflare.com`) en lugar del resolver local, que cacheaba el NXDOMAIN.

**Solución**: crear un **segundo** registro CNAME (nombre `@` / `laboutiquecatydog.com.ar` → `laboutiquecatydog.github.io`, proxied) **sin tocar** el de `www`. Lección: para tener ápex y `www` hacen falta **dos registros**; renombrar no duplica.

### Revisión del aviso de privacidad (pendiente de aplicar)

El párrafo sobre el panel de administración es **cierto en lo esencial** (el token se guarda en `sessionStorage` y los borradores en `localStorage`, y se borran al cerrar sesión — verificado en `admin/editor.js`), pero tiene tres imprecisiones:

1. "el token de acceso de GitHub" → mejor "las credenciales de acceso" (el aviso es para consumidores; el detalle técnico no aporta nada legal).
2. "y no en nuestros servidores" → **impreciso**: durante el canje OAuth el token *pasa* por el Worker de Cloudflare (no se almacena ahí, pero transita). La fórmula exacta es "**no se almacenan en servidores del sitio**".
3. Falta el dato legalmente relevante: el acceso se delega a **GitHub**, que aplica su propia política de privacidad.

Conclusión de seguridad: publicar ese párrafo **no abre una vía de ataque** (el panel exige cuenta de GitHub **con permiso de escritura**; sin eso no se puede publicar nada y no se expone ningún secreto). Es una decisión de tono y precisión, no de seguridad.

### Decisiones de negocio tomadas

- **El contrato de licencia de uso no se firma ahora**: la web funciona sin él y el cliente todavía no está listo. La reserva de derechos ya está cubierta por el `LICENSE` público del repo. Al cliente se le firma en la entrega, en este orden: (1) autorización del dominio → (2) traspaso de dominio y cuentas → (3) contrato.
- **El dominio queda a nombre del desarrollador por ahora** → por eso la carta de autorización es el documento clave antes de la entrega.
- **Pendiente de SEO/marketing**: Search Console con el dominio nuevo (propiedad de tipo Dominio + sitemap) y ficha de **Google Business Profile**, que es el factor #1 para búsquedas locales del tipo "pet shop cerca mío".

### Documentación actualizada

`README.md` (URLs y pendientes), `guias/ENTREGA-CLIENTE.md` (estado real del dominio, orden de entrega y pasos de Search Console) y esta bitácora.

---

## 2026-11-06 — Rediseño del panel de administración (modo «Textos»)

### El problema que se reportó

Al agregar un producto en el panel, **todas las tarjetas se desplegaban a la vez** y había que hacer mucho scroll horizontal. La causa real (reproducida con Edge headless + CDP sobre el servidor local) no era el scroll, sino dos cosas juntas:

1. `admin/editor-form.js` → `construirLista()` creaba un `<details class="item-lista">` por ítem con `cajaItem.open = i === 0 || (valor || []).length === 1;` ⇒ **la primera foto de cada producto quedaba abierta** y el primer producto abierto medía **1192px** (campos + fotos anidadas, la primera foto 370px).
2. Cualquier cambio estructural (`alCambiar(true)` → `actualizarFormularioActual()` → `construirSeccion`) **reconstruye el formulario entero** ⇒ se reabría el primer ítem y **se perdía la posición del scroll**.

### Lo que quedó

- **Productos como íconos**: cada producto es una miniatura con nombre y un dato (precio o destino), en una rejilla de 5 por fila. Con más de 10 productos la tira pasa sola a **carrusel horizontal** con flechas.
- **Buscador en su propio bloque**, con contador (`5 productos` / `1 de 5` al filtrar) y estado vacío («Ningún resultado coincide con «…»»).
- **Ventana de edición propia** (`#modal-item`, 520px) que abre al tocar un ícono: título, posición («Producto 3 de 5»), campos en dos columnas, fotos del producto en filas compactas con sus campos desplegables, y acciones **Subir / Bajar / Quitar** + **Listo**. Cierra con la X, con un clic afuera o con `Esc`.
- **Edición en vivo**: al cambiar un campo, el ícono y el título de la ventana se actualizan al instante; el modelo se guarda solo.
- **El mismo tratamiento para el hero y las categorías**: las fotos del carrusel se ven como íconos («Foto 1…») y las tarjetas de categorías como íconos con su título.
- **Se mantiene el scroll** al agregar o quitar: `actualizarFormularioActual()` guarda y restaura el `scrollTop` de `#form-seccion`.
- **Pulido general**: pestañas tipo píldora, radios más suaves (14/16/20px), sombras suaves, campos con foco más claro, ventana con fondo desenfocado, identidad con degradado y encabezado pegajoso a sangre (sin hueco arriba).
- El **aro de color por mascota** (perro/gato/ambos) se ve como un overlay sobre la miniatura (antes la foto lo tapaba).

### Verificación (61 comprobaciones automáticas, todas OK)

| Suite | Resultado |
|---|---|
| `panel-test.js` (productos) | **36/36** |
| `panel-test-otros.js` (hero, categorías, datos del local) | **15/15** |
| `panel-pulido-check.js` (separador, encabezado, pistas, aro) | **10/10** |

Sin errores de JavaScript en ningún caso. Los scripts viven en `%TEMP%\opencode\` (son de prueba, no se publican en el repo).

### Archivos tocados

`admin/editor-form.js` (listas compactas + ventana), `admin/editor.html` (markup de la ventana y texto de ayuda), `admin/editor.css` (estilos nuevos), `admin/editor.js` (`cerrarModal` coordina el cierre de la ventana y se preserva el scroll).

### Aviso de privacidad: corregido (3 cambios)

Se aplicaron las tres imprecisiones que había detectado y explicado:

1. «token de acceso de GitHub» → «**credenciales de acceso**» (el aviso es para consumidores; el detalle técnico no aporta legalmente).
2. «(y no en nuestros servidores)» → «**no se almacenan en servidores del sitio**»: el token *transita* el Worker de Cloudflare durante el canje OAuth (no queda almacenado ahí), así que la fórmula anterior era demasiado categórica.
3. Se agregó que **el inicio de sesión se delega a GitHub**, que aplica su propia política de privacidad y sus reglas de acceso al repositorio.

Ningún cambio altera el comportamiento: el panel sigue exigiendo cuenta de GitHub con permiso de escritura y no expone secretos.

## 2026-11-06 — Catálogo con categorías, filtros y destacados

### Lo que se pidió

1. Quitar el rótulo chico de las tarjetas de producto (decía lo mismo que el título).
2. «Para qué mascotas» deja de ser un texto libre: pasa a ser una selección de las **categorías que ya existen** en la sección «Categorías».
3. Agregar **categorías de producto** con filtros reales en la web, y que la lista sea administrable desde el panel.
4. Cada producto puede llevar **varias categorías** (casillas de verificación, no una sola).
5. Extras pedidos: contador de resultados, estado vacío, buscador en el catálogo, precio formateado y productos destacados.

### Cómo quedó el modelo (`data/pagina.json`)

- `categorias.tarjetas[]`: cada tarjeta (mascota) tiene un `id` estable (`perros`, `gatos`). Ese id es el que usan los filtros y la selección de los productos; el texto visible sigue siendo el `titulo`.
- Sección de productos: se agregaron `mostrarFiltros`, `buscador` y `categoriasProducto: [{ id, titulo }]` (Alimentos, Descanso, Transporte, Accesorios, Juguetes).
- Cada producto: `titulo`, `descripcion`, `mascotas: ["perros","gatos"]`, `categorias: ["alimentos"]`, `destacado`, `precio`, `mensajeWhatsApp`, `fotos`. **Se eliminó `etiqueta`** (el rótulo).
- Migración hecha con un script idempotente: los productos que todavía no tenían categoría quedan asignados a la que corresponde y los destacados son «Alimento y nutrición» y «Transporte».

### Panel (`admin/`)

- **Bloque «Categorías de producto»** dentro de la sección Productos: se agregan, renombran y eliminan en el mismo lugar; al eliminar una categoría, los productos que la usaban la pierden (no quedan con referencias rotas).
- **«Para qué mascotas» y «Categorías de producto»** se editan con píldoras (casillas) que salen del modelo: las primeras de las tarjetas de la sección Categorías (más un botón «Todos»), las segundas de la lista administrable (más un botón «Ninguna»).
- Interruptor **«Destacado (se muestra arriba de todo)»** por producto.
- Las **tarjetas de categoría nuevas** reciben un identificador solo; si el cliente renombra una tarjeta y ningún producto la usa, el identificador se rehace, pero si ya hay productos apuntando a él se respeta (no se rompen los filtros).
- El motor de formularios tenía que distinguir un campo de selección múltiple (que guarda un array de ids) de una lista de bloques: sin ese cambio, «mascotas» y «categorías» se dibujaban como listas de texto.

### Web (`js/`, `css/`)

- Dos grupos de filtros: **mascota** y **categoría de producto**; se combinan con Y entre grupos y O dentro del mismo grupo.
- **Buscador** con espera corta (150 ms), **contador** («5 productos» / «4 de 5 productos») y **estado vacío** («No hay productos con esos filtros. Probá con otra búsqueda»).
- **Precios**: los numéricos se formatean con miles (`$12.000`); los textos libres se respetan tal cual («Consultar»).
- **Destacados**: salen primero en la grilla, con aro de color y etiqueta «Destacado». Cada tarjeta conserva su índice real (`data-producto`) para que la edición en línea del panel siga editando el producto correcto aunque cambie el orden.
- La tarjeta ya no tiene rótulo: quedó título, descripción, precio y botón de WhatsApp.

### Verificación (141 comprobaciones automáticas, todas OK)

| Suite | Resultado |
|---|---|
| `panel-test.js` (productos) | **36/36** |
| `panel-test-otros.js` (hero, categorías, datos del local) | **15/15** |
| `panel-pulido-check.js` (separador, encabezado, pistas, aro) | **10/10** |
| `panel-categorias-test.js` (píldoras, lista de categorías, destacado, ids) | **27/27** |
| `web-test.js` (catálogo, filtros, contador, buscador, estado vacío) | **28/28** |
| `web-layout-check.js` (escritorio y móvil: sin desbordes ni superposiciones) | **15/15** |
| `preview-inline-test.js` (edición en la vista previa: editar el producto correcto) | **10/10** |

Sin errores de JavaScript en ningún caso. Los scripts de prueba viven en `%TEMP%\opencode\` (no se publican en el repo).

### Estado

Publicado: el commit de este trabajo sube el modelo, el panel, la web, el README y la guía de entrega. GitHub Pages reconstruye solo (~1 min) y el sitio queda con los filtros por mascota **y** por categoría.

### Detalle de implementación (por si hay que tocarlo)

- **Widget de píldoras** (`opciones-multiple`) en `admin/editor-form.js`: es el único campo que guarda un array de ids y NO es una lista. Por eso `construirObjeto()` lo intercepta **antes** de la rama de arrays: sin eso, «mascotas» y «categorías» se dibujaban como listas de texto.
- **Opciones desde el modelo**: `BQForm.setDatos(datos)` le pasa el modelo completo al formulario; `opcionesDe("mascotas")` lee las tarjetas de la sección Categorías y `opcionesDe("categorias-producto")` la lista administrable de la sección Productos.
- **Identificadores**: las tarjetas de la sección Categorías llevan un `id` estable (`perros`, `gatos`). Las tarjetas nuevas reciben uno solo; al renombrarlas, el `id` se rehace **solo si ningún producto lo usa** (si lo usan, se respeta para no romper los filtros).
- **Orden en la web**: los destacados salen primero, pero cada tarjeta lleva `data-producto` con su índice real, para que la edición directa de la vista previa (`admin/editor-inline.js`) siga apuntando al producto correcto.
- **Estado vacío y paginación**: ambos se rearman al filtrar (`repaginarTodo()`), así que el contador, la grilla y la paginación siempre cuentan lo mismo.

### Caché de Cloudflare: por qué el sitio «no cambiaba»

Al publicar, el sitio seguía mostrando los filtros viejos (solo «Todos / Perros / Gatos») aunque los datos ya tenían las categorías. La causa no era GitHub Pages sino la **caché del edge de Cloudflare**:

| Archivo | `cf-cache-status` | `cache-control` | Efecto |
|---|---|---|---|
| `/` y `/admin/editor.html` | `DYNAMIC` | `max-age=600` | Se ve al instante (10 min en el navegador) |
| `/js/*.js`, `/css/*.css` | **`HIT`** | **`max-age=14400`** | **4 horas de código viejo** |

O sea: el navegador recibía **datos nuevos + JavaScript viejo**. El JS viejo no conocía `categoriasProducto`, así que el grupo de filtros por categoría no se dibujaba y el buscador tampoco aparecía.

**Solución:** los CSS/JS ahora se piden con `?v=<hash>` (`css/styles.css?v=eff646fe`). Al cambiar la URL, la clave de caché cambia y el edge trae el archivo nuevo. La versión se genera sola con:

```bash
node tools/actualizar-version.js
```

El script es idempotente y hay que **commitear el `index.html` / `admin/editor.html` junto con el código nuevo**. Los datos (`data/*.json`) no tienen este problema: se piden con `cache: "no-store"`, así que lo que publica el panel se ve al instante.

---

## 2026-11-07 — Huella legal como enlace, publicación verificada y revisión de estado

Tanda de cierre: el trabajo de la entrada anterior se **publicó y se verificó contra la web real**, se agregó el enlace de la empresa en el pie y se documentó el estado del proyecto para la revisión del CEO (sin tocar el código de la aplicación).

### 1. Huella legal del pie como enlace (`60b6302`)

- `data/sitio.json`: nueva clave **`footer.empresaUrl`** = `https://estalingradocorp.com.ar/`.
- `js/render.js` (`buildFooter`): el texto del copyright se envuelve en `<a class="enlace-copyright" target="_blank" rel="noopener">` **solo si** hay `empresaUrl` cargado; si no, queda como texto plano (sin cambios de comportamiento para nadie que no lo configure).
- `css/styles.css`: `.footer-bottom a.enlace-copyright` hereda el color del pie y se subraya al pasar el mouse (sigue siendo texto, no un botón).
- `admin/editor-form.js`: nueva regla `REGLAS.empresaUrl` → campo **«Enlace de la empresa (pie)»** en la pestaña «Datos del local», junto al aviso de copyright.
- Versión de assets regenerada: `?v=c1c7c0ed`.
- **Verificado en producción (10/10)**: el pie muestra «© 2026 Estalingrado Corp. Todos los derechos reservados.» como enlace, apunta a `https://estalingradocorp.com.ar/`, abre en pestaña nueva con `rel="noopener"`, conserva el texto, hereda el color y el panel expone el campo con la URL cargada. 0 errores de JavaScript.

### 2. Publicación y estado de los remotos

- Commits en `main`: `02b75ce` (catálogo con categorías) → `2391b8f` (versionado de assets) → `60b6302` (huella legal).
- `origin` (GitHub Pages) y `respaldo` (repo privado de respaldo) quedaron **con contenido idéntico** (`git diff --stat origin/main respaldo/main` vacío).
- GitHub Pages: `built`; la web responde 200 y sirve `data/pagina.json` con `categoriasProducto`.
- **Verificación en producción**: `prod-check.js` **9/9** (0 errores JS), `web-test.js` **28/28**, `web-layout-check.js` **15/15**, `panel-categorias-test.js` **27/27** contra el panel publicado, `huella-test.js` **10/10**.

### 3. Problema abierto: los borradores viejos no se migran (NO corregido)

**Lo que se reportó**: en el panel, la sección de productos **no muestra el bloque «Categorías de producto»**, aunque la web sí tiene los filtros. No es un problema de la web: es el panel.

**Causa raíz (verificada leyendo el código):**

1. `admin/editor.js` (`cargarEditor`): al entrar, el panel recupera el borrador local (`localStorage["BQ_DRAFT_PAGINA"]`) **tal cual está**, sin adaptarlo al formato actual:
   ```js
   var guardado = JSON.parse(crudo);
   if (guardado && Array.isArray(guardado.secciones)) { datos = guardado; }
   ```
2. El bloque «Categorías de producto» se dibuja a partir de la clave `categoriasProducto` de la sección (`admin/editor-form.js` → `construirListaTexto`, con `DICT_LISTAS.categoriasProducto`). Si esa clave **no existe** en el modelo, no hay bloque.
3. El borrador viejo tiene el modelo anterior (el de `git show 94e3542:data/pagina.json`): productos con `etiqueta` y `mascotas: "perro gato"` (texto), sin `categorias`, sin `destacado`; tarjetas de categorías sin `id`; sección de productos sin `mostrarFiltros`, `buscador` ni `categoriasProducto`.
4. Mientras tanto, la **web** lee `data/pagina.json` de GitHub (ya migrado) → por eso la web está bien y el panel no.

**Por qué es peligroso**: el chequeo de conflicto previo a publicar (`publicar()` → `vigilarSha`) compara el SHA remoto con `shaPagina`, que se capturó **al descargar el archivo al abrir el panel**. Como el borrador se superpone después a esos mismos datos, **el SHA coincide y no se detecta nada**: publicar desde un borrador viejo **pisa el catálogo nuevo** (la web vuelve al modelo sin categorías) sin avisar.

**Mitigación disponible hoy (sin tocar el código)**: el botón **«Descartar»** del panel llama a `volverACargar()`, que borra `BQ_DRAFT_PAGINA` y `BQ_DRAFT_SITIO` del `localStorage` y vuelve a cargar lo publicado. Al restaurar el borrador, `compararConPublicado()` marca el panel como «con cambios» y activa ese botón, así que está disponible. Al descartar, el panel carga el modelo publicado (con `categoriasProducto`) y **el bloque aparece**.

**Regla para el cliente mientras tanto**: si el panel no muestra el bloque de categorías, **«Descartar» y recargar**; y no publicar desde un panel que muestre el modelo viejo.

**Arreglo de fondo (pendiente, no aplicado)**: migrar el borrador al abrir el panel con la misma lógica idempotente que ya se usó sobre los datos publicados (`categorias.tarjetas[].id`, `categoriasProducto`, `producto.mascotas[]`, `producto.categorias[]`, `producto.destacado`, eliminar `etiqueta`), y aplicarla también a las restauraciones del «Historial de versiones» y de las «Copias de seguridad» (que cargan como borrador). Queda anotado como pendiente en `README.md` y en `guias/ESTADO-ACTUAL.md`.

> **Nota**: este arreglo **no se aplicó** porque el CEO pidió revisar el estado actual del proyecto antes de la entrega y que no se tocara el código. Queda documentado con diagnóstico, impacto, mitigación y solución propuesta.

### 4. Documentación actualizada (este commit)

- **`guias/ESTADO-ACTUAL.md` (nuevo)**: informe de estado para la revisión del CEO — qué es el proyecto, cómo está hecho, cómo funciona, qué se verificó (con los números de las pruebas), **problemas conocidos** con su impacto y su mitigación, pendientes por área (código, marketing, legal, cuentas), cómo revisarlo en 10 minutos, decisiones de fondo y estado de git.
- **`README.md`**: se corrigieron datos que habían quedado desactualizados (los filtros del catálogo, `productos[].mascotas` que ya no es texto sino lista de ids, la clave nueva `footer.empresaUrl`, el valor vigente de `ALLOWED_DOMAINS`, el hash de versión de assets, el archivo `tools/actualizar-version.js` que faltaba en el árbol) y se agregó la sección **«Problemas conocidos»** con el enlace al informe.
- **`guias/ENTREGA-CLIENTE.md`**: aviso en la sección 5.b sobre el borrador viejo y el paso «Descartar», más dos ítems en el checklist de la reunión.
- **`BITACORA.md`**: esta entrada.
- Recordatorio de que **`guias/` está excluido de la publicación** (`_config.yml`) → el informe nuevo **no se publica** en la web (responde 404), como el resto de la documentación interna.

---

## 2026-11-08 — Acceso visible, modo local completo y pulido del panel y la web

Tanda larga, **todo en local y sin tocar GitHub hasta el cierre** (el usuario lo autorizó al final para publicar esta tanda). El repo de trabajo es el de la empresa (`Estalingradocorp/laboutiquecatydog.github.io`), clonado de cero tras borrar la carpeta; quedó una **copia intacta** en `C:\Users\nbmn8\OneDrive\Escritorio\copia repo la boutique` (commit `f12ce5c`, sin cambios locales).

### 1. Ícono de usuario (reemplaza el acceso oculto)

- El acceso de tres clics al logo se retiró. Ahora hay un **ícono de usuario minimalista** (círculo de 42 px, trazo fino) en la **esquina superior derecha** del header, visible en escritorio y móvil, que enlaza a `/admin/editor.html` (`js/render.js` + `css/styles.css`).
- **Bug del panel-anidado**: la vista previa re-dibujaba el header y recreaba el ícono visible dentro del iframe → al tocarlo, el panel se cargaba dentro del propio panel. Arreglo: `buildHeader` **no dibuja el ícono si está embebido** (cada dibujo, no solo al inicio) y `reiniciar()` también lo oculta.
- **«Salir» en modo local** lleva a la web (`/`) en vez de recargar el panel.

### 2. Modo local (sin Worker ni token)

El login con usuario/clave del Worker devolvía `401` con cuerpo vacío ante credenciales que no coinciden → página en blanco, y bloqueaba probar en local. Para trabajar sin credenciales:

- **Carga directa**: en `localhost`/`127.0.0.1`, el panel arranca en **modo local**: lee `data/*.json` de la carpeta, muestra «Modo local (sin publicar)» y entra directo al editor.
- **Guardado local**: el botón pasa a **«Guardar en esta carpeta»** y escribe `data/*.json` vía `POST /__local/guardar` del servidor local (solo esos dos archivos). La web local muestra los cambios al recargar.
- **Imágenes locales**: `GET /__local/imagenes` (galería desde `assets/img/`) y `POST /__local/subir-imagen` (escribe el binario validado). La subida sigue optimizando (JPEG 82 %, 1600 px + variante `-900`).
- **Panel que nunca queda en blanco**: la vista de acceso es visible por defecto (antes las 3 vistas nacían ocultas y sin JS era blanco total) + aviso de carga colgada a los 15 s.
- Producción no cambia: el modo local solo se activa en localhost.

> Nota: el `401` vacío del Worker **sigue existiendo para el login publicado** si las credenciales no coinciden (es código del Worker, fuera de este repo). El modo local lo evita para probar.

### 3. Migración automática de borradores viejos (el bug «no veo las categorías»)

Causa raíz de varios reportes: el panel restauraba el borrador de `localStorage` **sin adaptarlo**; con un borrador anterior a las categorías, el bloque «Categorías de producto» no se dibujaba —y publicar desde ahí pisaba el catálogo nuevo sin aviso (el chequeo SHA no lo detectaba). Ahora `migrarDatos()` (idempotente, en `admin/editor.js`) adapta cualquier modelo viejo al entrar: tarjetas con `id`, `categoriasProducto`, `mascotas` como lista de ids, `categorias` desde la vieja `etiqueta` (las etiquetas nuevas se conservan como categorías), `destacado` por defecto y se quita `etiqueta`. Se aplica al cargar (ambos modos) y al restaurar versiones/copias. Queda marcado como borrador para revisarlo antes de publicar.

### 4. Pulido del panel

- **Categorías como píldoras** (antes: formulario apilado): etiquetas redondeadas iguales a los filtros de la web, nombre editable en línea, ↑ ↓ ✕ mínimos al pasar el mouse, botón punteado «+ Nueva categoría» y ayuda que aclara que son los botones de filtro.
- **Selección múltiple de imágenes**: tocar una imagen la marca (✓), se pueden marcar varias; contador («3 imágenes») + botón «Agregar 3» junto a «Subir desde la PC». La primera va al campo y **el resto se agrega como fotos/slides nuevas** en la misma lista.
- **Ventana de imágenes encima** de la de producto (`#modal-imagenes` z 200, `#modal-confirmar` z 300): antes quedaba detrás.
- **«Destacado» alineado**: el checkbox pasó a fila completa con alineación superior (antes en media columna, desalineado).
- **Orden fijo de campos** en la ventana de producto (Título → Descripción → Mascotas → Categorías → Destacado → Precio → Mensaje → Fotos), sin importar el orden de claves del JSON.
- **Redes sociales en el modo Textos** de la sección Contacto (grupo «Redes sociales (Datos del local)», 6 campos), sin cambiar de pestaña.
- **Aviso de vista previa auto-ocultable**: tras guardar/publicar se va solo a los 3 s con desvanecimiento suave (antes quedaba atorado).
- `editor-media.js`: `REPO` actualizado al repo de la empresa (apuntaba al viejo).

### 5. Pulido de la web

- **Doble «✕» del buscador**: el input es `type="search"` (✕ nativa del navegador) + botón propio. Ahora la nativa se oculta en CSS (web y panel); queda una sola.
- **Paginación sin salto**: al cambiar de página, el catálogo se achica (6 vs 1 producto) y todo se movía. Ahora la paginación se **ancla en su lugar de pantalla** (compensación instantánea + `overflow-anchor: none` durante el repintado + foco en el contenedor, sin robarlo al buscador). Verificado con clic de mouse real: 0 px de corrimiento.
- **Tipografía de precios**: `$` en span propio (más chico, gris) + números Inter 700 con `tabular-nums`, 1.32 rem. («Consultar» y textos libres intactos.)
- `preview.cmd` abre **web + panel** en dos pestañas (antes solo la web).

### Verificación (headless, navegador Edge, servidor local)

| Prueba | Resultado |
|---|---|
| Modo local sin login (editor + secciones + Guardar a disco) | OK |
| Borrador viejo migrado (bloque aparece, etiquetas conservadas, borrador marcado) | OK |
| Píldoras de categorías + botón Guardar | OK |
| Galería local (24) + subida a disco + ruta `..` rechazada | OK |
| Multiselección (3 imágenes → contador + fotos agregadas) | OK |
| Destacado alineado, orden fijo de campos | OK |
| Redes en Textos del contacto (edición → borrador de sitio) | OK |
| Buscador web y del panel (tipeo real) | OK (`1 de 7`) |
| Carrusel: fotos agregadas aparecen (slides/puntos) + buscador en vista previa | OK |
| Paginación con clic real (ancla, 0 px) | OK |
| Aviso de vista previa auto-oculto | OK |
| Ícono visible en web, ausente en vista previa, Salir → web | OK |
| Sin errores de JavaScript en ningún caso | OK |

Los scripts de prueba viven en `%TEMP%\opencode\` (no se publican).

### Pendiente (no tocado en esta tanda)

- El `401` vacío del Worker ante credenciales incorrectas (login publicado): el modo local lo rodea, pero convendría que el Worker devuelva el formulario con mensaje de error en vez de una página en blanco.
- HTTPS del dominio nuevo (certificado pendiente según la entrada anterior).
- Contenido del negocio: 7 productos (incluye «Paisaje Salta» y «estatua», categoría «paisaje prueba») + 3 fotos nuevas en `assets/img/`, guardados en local y **incluidos en la publicación de esta tanda**.

---

## 2026-11-08 — Auditoría de seguridad y correcciones (sin salir del local)

A pedido del usuario: revisión completa en modo atacante (solo lectura + pruebas en loopback local; **sin tocar producción ni el Worker desplegado**). El repo aún no se pushea (permiso de escritura pendiente en `Estalingradocorp`); todo queda commiteado en local y se sube cuando se autorice.

### Hallazgo 1 (corregido): CSRF local — cualquier web podía escribir archivos en la PC

`tools/serve.js` aceptaba los `POST /__local/*` sin validar origen ni tipo: un sitio malicioso visitado mientras corre el servidor local podía escribir `data/pagina.json`, `data/sitio.json` o imágenes en `assets/img/` (POST simple sin preflight CORS). Agravante: aceptaba **`svg`** (script en el origen `localhost` si se navega directo).

**Corrección:** los endpoints `/__local/*` exigen origen local (o ausente) **y** `Content-Type: application/json`; el endpoint de imágenes rechaza `svg`. Verificado con origen forjado real (Node directo): cruzado → `403`, sin preflight → `403`, legítimo → `200`, `svg` → `400`.

### Hallazgo 2 (corregido): XSS almacenado vía `empresaUrl`

`buildFooter()` usaba `a()` (solo escapa comillas) en vez de `hrefSeguro()`: un valor `javascript:…` en ese dato ejecutaba script al hacer clic en el copyright. Ahora usa `hrefSeguro()` como el resto de las URL. Verificado: sin `javascript:` en el HTML servido.

### Hallazgo 3 (abierto, externo): Worker `401` vacío

Con credenciales incorrectas, el Worker responde `401` sin cuerpo → navegador en blanco sin mensaje. El código del Worker no está en este repo (vive en Cloudflare / `Estalingradocorp/sveltia-cms-auth`): no se pudo corregir acá. El modo local lo rodea para probar; queda anotado como pendiente con el arreglo recomendado (devolver el formulario con mensaje de error).

### Verificado como correcto (sin cambios)

Escape sistemático (`e()`/`a()`/`hrefSeguro()`, WhatsApp y Maps con `encodeURIComponent`), CSP en sitio y panel (hash del único inline verificado), token solo en `sessionStorage` y solo hacia `api.github.com`, servidor local en `127.0.0.1` con bloqueo de path traversal, sin secretos en el repo, documentación interna excluida de la publicación, sin dependencias.

Informe completo con prioridades y plan de corrección: `guias/INFORME-SEGURIDAD.md` (creado en esta tanda; antes esa ruta solo se mencionaba en el README sin existir como archivo propio).

---

## 2026-11-08 — Editor de recorte, pulido final y seguridad (segunda tanda)

Todo en local; la publicación con git se hace al final de la tanda. Contenido del negocio incluido: producto «Alimento Pedigree…» (8º), categoría nueva y fotos subidas por el usuario.

### Editor de recorte (antes de subir y desde la galería)

- Al elegir un archivo en «Subir desde la PC» aparece un **editor de recorte**: proporciones 4:3 / 1:1 / 3:4 / Libre, **zoom de 25 % a 400 %** (se puede alejar para encuadrar sin cortar) y paneo por arrastre **limitado para que nunca queden huecos**. Fondo **blanco** en la vista previa, igual al JPG final.
- La **galería también se edita**: al confirmar la selección, cada imagen pasa por el recorte una por una («Imagen 1 de 2»…) y al terminar se aplican todas juntas (la primera al campo, el resto como fotos nuevas).
- **Lápiz ✎** en la ventana de producto: edita la foto que ya está con el mismo editor (antes solo desplegaba datos). Los datos (texto alt/medidas) pasaron al botón **«···»**.
- La miniatura del producto en el panel pasó a `contain` (y 68×84): las bolsas en vertical ya no se cortan a la mitad.

### Pulido de la web y el panel

- **Botones «Consultar disponibilidad» minimalistas**: contorno fino, texto oscuro, hover invertido sin sombras pesadas (antes: bloque rojo sólido). Aprobado por el usuario; el rojo queda solo para WhatsApp.
- **Zoom de tarjetas Perros/Gatos contenido**: la foto vive en un marco `.category-frame` con `overflow: hidden` (antes se derramaba sobre el texto de abajo); ease más suave de 0,9 s.
- **Aviso de vista previa auto-ocultable**: tras guardar/publicar se va solo a los 3 s con desvanecimiento suave.
- **Orden fijo de campos** en la ventana de producto (Categorías y Destacado siempre antes de las fotos, sin importar el orden de claves del JSON).
- **«Destacado» alineado**: fila completa con checkbox alineado arriba.
- **Doble «✕» del buscador**: se oculta la ✕ nativa del navegador (`::-webkit-search-cancel-button`); queda solo la propia.
- **Paginación anclada (versión final)**: al filtrar/buscar solo se repinta (sin tocar scroll ni foco ni «ancla de scroll», para no saltar al tipear); al tocar un número, la paginación se ancla en su lugar de pantalla compensando el achicamiento del catálogo. Verificado con clic de mouse real.

### Seguridad (ver `guias/INFORME-SEGURIDAD.md`)

- **CSRF local cerrado**: los endpoints `/__local/*` exigen origen local + `Content-Type: application/json`; se rechaza `svg` en la subida.
- **XSS vía `empresaUrl` cerrado**: usa `hrefSeguro()` como el resto de las URL.
- Verificado con exploit simulado (origen forjado real por Node directo): cruzado → `403`, sin preflight → `403`, legítimo → `200`, `svg` → `400`.

### Publicación

- Commit de esta tanda (código + contenido del negocio + documentación) y push a `origin` cuando el dueño autorice el acceso de escritura.

---

## 2026-11-08 — Botón «Filtros» y enlaces de soporte (tercera tanda)

### Botón para ocultar/mostrar filtros (web)
- La sección Productos mostraba siempre los dos grupos de filtros (mascota + etiquetas), que con muchas categorías ocupan mucho. Nuevo botón minimalista **«Filtros»** (ícono de embudo + ▾) junto al buscador: pliega/despliega con animación suave (`max-height` + opacidad), expone `aria-expanded` y **conserva la selección** al ocultar/mostrar. La preferencia se guarda en la sesión del navegador.
- Verificado headless: arranca desplegado, se pliega, se despliega, chip activo intacto, 0 errores JS.

### Enlaces de soporte a `estalingradocorp.com.ar/soporte/soporte.html`
- **Web**: en el pie, junto a «Aviso de privacidad · Términos», un enlace con ícono de auriculares («Soporte», pestaña nueva). Ubicación decidida para no cargar el header (que ya tiene menú, WhatsApp e ícono de usuario).
- **Panel**: ícono de soporte en la **barra superior** (junto al «?» de ayuda) y enlace **«¿Problemas para entrar? Ir a soporte»** en la pantalla de login — justo donde más se necesita si el ingreso falla.
- Ambos con `target="_blank" rel="noopener"` y URL validada con `hrefSeguro()`.
- Verificado headless: enlace en el pie, ícono en topbar y enlace en login, 0 errores JS.

### Soporte por WhatsApp desde el panel
- El ícono de soporte del **panel** (barra superior y login) ya no va a la página `soporte.html`: abre **WhatsApp directo** al `+54 9 387 513-3491` con mensaje listo («Hola, les escribo desde el panel de administración:») para que el cliente escriba errores, problemas o sugerencias. El pie de la **web pública** mantiene el enlace a `soporte.html`.

### Contenido y escaneo de esa jornada
- El negocio sumó productos y categorías en local («Categoría de Prueba», «Prueba 2/3», foto de ícono nueva, datos en `data/*.json`): integrados al commit.
- Escaneo de estrés (34 productos, carrusel de 10 fotos, payloads XSS, móvil): sin caídas, sin desbordes, 0 errores (detalle en la entrada anterior).
- El commit de esta tanda se sube a `origin` (si el acceso de escritura sigue bloqueado, queda en local con instrucciones de desbloqueo en `guias/ESTADO-ACTUAL.md`).

---

## 2026-11-08 — Un borrador del panel pisó producción: restaurado y protegido

**Qué pasó:** el commit `f2f7cff` («Editor visual: actualizar secciones de la portada», publicado desde el panel) revirtió las tarjetas Perros/Gatos a las imágenes viejas **y** borró los productos del negocio (Paisaje Salta, estatua, Alimento Pedigree…) y sus categorías, reemplazándolos por productos plantilla. No fue un bug del código: fue el **borrador viejo del navegador** (de antes de los cambios) restaurado sobre los datos nuevos y publicado tal cual — exactamente el riesgo documentado el 2026-11-07.

**Restauración:** se recuperó `data/pagina.json` de la última versión buena y se fusionó con el remoto conservando los datos correctos (merge con el árbol corregido). Producción verificada: tarjetas nuevas + 9 productos + categorías del negocio. Las fotos y categorías del usuario están intactas en el repo y en su borrador local.

**Protección agregada (para que no se repita):** el panel publicado **ya no aplica borradores en silencio**. Si el borrador difiere de lo publicado, entra con lo publicado y **pregunta**: «Aceptar: cargar tu borrador · Cancelar: descartar el borrador y usar lo publicado». Un borrador idéntico se limpia sin ruido. El modo local no cambia (ahí los datos son los archivos).

**Lección operativa:** los borradores de navegador **no se suben solos ni se pierden solos** — pero si se publican con datos viejos, pisan lo nuevo sin aviso (el chequeo SHA no lo detecta, como se documentó). La pregunta previa lo elimina.

### Ajustes menores de esa jornada
- **Agregar producto con buscador activo**: el producto nuevo («Producto nuevo») no coincidía con el filtro y quedaba oculto —parecía borrado—. Al agregar, el panel limpia el filtro solo.
- **«Recortar y subir» sube en un paso**: antes quedaba esperando un segundo clic en «Subir y usar» (sensación de atasco); ahora recortar sube directo (si falla, reintenta desde el botón).
- **Buscador con texto propio por producto**: cada producto lleva en su texto de búsqueda sus categorías y mascotas (antes llevaba **todas** las categorías, así que «transporte» coincidía con todo). Ahora buscar por nombre de categoría encuentra solo sus productos, y cualquier otra palabra solo lo suyo. Con texto, la categoría activa no restringe; espera de 150 → 80 ms.
- **Buscador del catálogo independiente y amplio**: con texto en el buscador, la categoría activa ya no restringe (se busca por contenido); el texto buscable incluye título, descripción, precio, mensaje de WhatsApp, textos alt de fotos y nombres de categorías/mascotas. Espera 150 → 80 ms (casi en tiempo real).
- **Subida en paralelo**: los blobs de una imagen van en paralelo en vez de en serie (en publicado se sentía lento).

---

## 2026-11-09 — Varias fotos por producto (corregido y publicado)

**Lo que reportó el cliente:** al agregar un producto con 4 imágenes (las recortó una por una), **solo quedó cargada la primera**; las otras 3 se perdían.

### Causa raíz (confirmada con prueba A/B)
Había dos causas, ambas en el panel admin:
1. **El destino no sabía recibir varias imágenes.** El selector de imágenes (`BQMedia`) ya tenía el callback `alElegirMultiple` (usado por los campos de sección), pero los formularios del panel **no lo implementaban** en las listas: al confirmar una selección múltiple, el selector caía al `alElegir` de una sola imagen y **descartaba las demás**.
2. **El input de archivos de la PC era de una sola imagen.** `media-archivo` no tenía el atributo `multiple` y el handler leía `files[0]`: aunque se eligieran 4 archivos, solo se procesaba el primero.

Prueba A/B con el código anterior (stash temporal): 4 imágenes seleccionadas → `meta: "1 foto"`, 1 fila de foto. Con la corrección: `meta: "4 fotos"`, 4 filas.

### Correcciones
- `admin/editor-form.js` — los tres lugares que reciben imágenes del selector ahora implementan `alElegirMultiple`:
  - **Lista de productos** (`+ Agregar producto`): todas las imágenes elegidas se cargan como **fotos del mismo producto** (antes solo la primera).
  - **Fotos de un producto** (`+ Agregar foto`, dentro de la ventana del producto): todas se agregan a ese producto.
  - **Fotos del carrusel / tarjetas de categoría**: cada imagen es un ítem nuevo de la lista.
- `admin/editor-media.js`:
  - El input de archivos de la PC acepta **varias imágenes** (`multiple`).
  - Nueva **cola de lote**: los archivos se procesan uno por uno (cada uno con su propio recorte, con el contador «Imagen N de M») y al terminar **se aplican todos juntos**.
  - Un archivo inválido o demasiado pesado **no corta el lote**: se avisa y se sigue con el siguiente.
  - Si el destino no sabe recibir varias, se aplica solo la primera (comportamiento seguro por defecto).
- `admin/editor.html` — texto del selector actualizado: «Elegí uno o varios archivos de tu PC».

### Verificación (headless, Edge + servidor local, 4 pruebas)
| Prueba | Resultado |
|---|---|
| Galería: 4 imágenes seleccionadas + recorte de cada una → producto nuevo | 4 fotos ✓ |
| PC: 4 archivos en un solo paso + recorte de cada uno | 4 fotos ✓ |
| Editar producto existente: `+ Agregar foto` con 4 de la galería | 3 → 7 fotos ✓ |
| Regresión: subir 1 sola imagen | 1 foto ✓ |
| Regresión: editar foto existente con el lápiz ✎ | sigue en la lista ✓ |
| Errores JS | 0 |

### Publicación
- Commit del código y la documentación: `c37ed09`.
- El remoto había avanzado con publicaciones del panel del cliente (fotos `accesorios-1-fc362b.jpg` y `alimento-2-30da39.jpg`, y actualizaciones de datos): se hizo `git fetch` + **merge** (nunca force-push) → `6d92813`, sin conflictos y conservando todo el contenido del cliente.
- Push desde la cuenta **`nicolabarranco27-a11y`** (la del dueño del trabajo), que tiene permiso `push: true` en `Estalingradocorp/laboutiquecatydog.github.io`.
- Versión de assets del panel: `?v=1cbf82d2`.
- Las imágenes de prueba que generaron las pruebas se borraron del disco.

---

## 2026-11-07 — Migración a Estalingradocorp, Cloudflare y panel sin GitHub para el cliente

Tanda larga: el sitio pasó de `laboutiquecatydog/laboutiquecatydog.github.io` a `Estalingradocorp/laboutiquecatydog.github.io` (dueño nuevo), dominio propio en Cloudflare cuenta `nicotips27`, certificado HTTPS pendiente y panel con usuario/contraseña literal (sin cuenta de GitHub para el cliente).

### 1. Espejo y transferencia
- Descarga completa de `laboutiquecatydog/laboutiquecatydog.github.io` → `laboutiquecatydog.github.io/` local + push inicial a `Estalingradocorp/web-La-Boutique-Cat-y-Dog` (commit `52ab758`) + invitación a `nicotips27` y `nicolabarranco27-a11y` con `push`.
- Intento de **transferir** los repos originales (`laboutiquecatydog/laboutiquecatydog.github.io` y `laboutiquecatydog/sveltia-cms-auth`) a `Estalingradocorp` con PAT del dueño: GitHub devolvió `422 Repository has already been taken` en ambos (user→user con nombre `*.github.io` y validación de nombre). No es transferencia posible por API en este caso.
- Solución: **espejo en cuenta nueva** (equivalente a efectos de administración):
  - `Estalingradocorp/laboutiquecatydog.github.io` creado + push `52ab758` (luego `a1dc0f2`, `35a97a2`, `04147cf`).
  - `Estalingradocorp/sveltia-cms-auth` creado + push `6e3a01d` (luego `ef45fc4`, `281da3f`, `30b3ecc`).
  - Invitación a colaboradores ` nicotips27 / nicolabarranco27-a11y` con `push` en ambos repos nuevos. `admin` no es asignable vía API porque `Estalingradocorp` es **User**, no Org (`Cannot assign permission of admin`).

### 2. Dominio y DNS (Cloudflare `nicotips27`)
- Zona `laboutiquecatydog.com.ar` (ID oculto) en plan Free, NS `lady.ns.cloudflare.com` / `mour5` (verificado en `1.1.1.1`). Cuenta vieja (`la boutique`) eliminada; solo se toca esta zona.
- Registros finales (5→8 tras el fix): `www CNAME → estalingradocorp.github.io` (Solo DNS) + TXT SPF/DMARC/DKIM. El apex se corrigió así:
  - Al principio: apex `CNAME → estalingradocorp.github.io` (flattening). Resolvía a las 4 IPs de GitHub en público, pero GitHub Pages marcaba `DNS check unsuccessful / NotServedByPagesError`.
  - Fix aplicado por API del dashboard (sesión logueada en el navegador): convertir apex `CNAME` a **A `185.199.108.153`** y crear 3 A más `185.199.109/110/111.153` (Solo DNS, TTL Automático). Verificado en `1.1.1.1` (TTL 300).
- Regla respetada: **Solo DNS (nube gris)** en todos. El aviso de Cloudflare «Es necesario redirigir mediante proxy…» se ignora para GitHub Pages (con proxy no se puede emitir el certificado).

### 3. GitHub Pages / HTTPS
- Repo nuevo: `status: built`, `cname: laboutiquecatydog.com.ar`, `source: main /`. Archivo `CNAME` correcto.
- `http://laboutiquecatydog.com.ar/` → **200 OK** (`Server: GitHub.com`, título «La Boutique Cat & Dog | Tienda de mascotas en Salta»). `http://www...` → **301** al apex.
- `https://` todavía falla con `SEC_E_WRONG_PRINCIPAL` y `https_enforced: false` con `https_certificate.state: new` («This domain was recently added…»). No es error de DNS ya, es emisión Let's Encrypt pendiente. Al pasar a `approved`, activar **Enforce HTTPS** en `Settings → Pages`.
- `NotServedByPagesError` sigue en rojo hasta el **Check again** de GitHub después del cambio a A (propagación + cache de GitHub). Estado esperado: tarda minutos/horas.

### 4. Panel sin cuenta de GitHub para el cliente (usuario + contraseña)
- Objetivo: el cliente entra solo con **usuario + contraseña** (no se le da cuenta de GitHub). El token de GitHub queda oculto en el servidor.
- Diseño: el Worker `sveltia-cms-auth` lee secretos **solo desde env** (`ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN`, `ALLOWED_DOMAINS`). **Ningún secreto está en el repo, en el código ni es público** (verificado con `grep`).
- Worker (`src/index.js`):
  - Nuevo modo `provider=password` / `client=editor`: `GET /auth` muestra formulario, `POST /auth` valida con comparador timing-safe y devuelve el token o redirige.
  - Sveltia: devuelve `outputHTML` (postMessage). Editor: `302` a `/admin/editor.html#access_token=…` (si `pathname=/`, se normaliza a `/admin/editor.html`).
  - Fix aplicado: se había roto el wrapper `async fetch` al agregar el modo (error `Expected ")" but found "==="` en deploys de Cloudflare) → commit `281da3f` lo restaura; `node --check` pasa.
- Editor (`admin/editor.js` + `editor.html`):
  - `WORKER_BASE` actualizado a `https://sveltia-cms-auth.nicotips27.workers.dev` (la vieja `laboutiquecatydog10.workers.dev` daba `404 / 1042`).
  - `REPO` actualizado a `Estalingradocorp/laboutiquecatydog.github.io`.
  - `iniciarLogin()` ahora usa `provider=password` y envía `location.href` completa (antes solo `origin`, que mandaba el token a `/` y dejaba en blanco).
  - Textos del login: «Entrar con usuario y contraseña». Se mantiene respaldo por token manual para el desarrollador.
- Credenciales seteadas **solo en Cloudflare como secretos cifrados** (`nicotips27 → Workers & Pages → sveltia-cms-auth → Settings → Variables`): `ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN`, `ALLOWED_DOMAINS`. Verificado por POST de prueba → pasó de error `Panel no configurado / MISCONFIGURED_CLIENT` a `302` al editor.
- Borrado de seguridad: los PAT temporales compartidos en el chat deben **revocarse** en `github.com/settings/tokens` cuando se termine la tarea.

---

## 2026-11-18 — Carrito de pedidos por WhatsApp, buscador mejorado y panel más moderno (TODO LOCAL)

Tanda larga, **exclusivamente local**: sin commits, sin push, sin tocar GitHub, Cloudflare, el Worker, el DNS ni los archivos de infraestructura (`CNAME`, `_config.yml`, `tools/worker-editor.js` intactos). Backup reversible previo en `_backup/carrito-2026-11-18/` (copias de `data/*.json`, `index.html`, `js/*`, `css/styles.css`, `admin/*`).

### 1. Preparación de datos y administrador de pedidos

- **Identificador permanente por producto** (`data/pagina.json` → `productos[].id`): los 11 productos existentes recibieron un id único (slug del título, con desempate `-2`, `-3`…). El id **no cambia** aunque el administrador renombre, reprecie o mueva el producto. La asignación es automática e idempotente (`migrarDatos()` en `admin/editor.js`) y también se aplica al crear productos nuevos en el panel.
- **El id no se puede editar**: en la ventana de producto se muestra como código de solo lectura (grupo «Identificador del producto»). Editarlo dejaría fuera los pedidos ya guardados.
- **Precios argentinos** (`js/precio.js`, nuevo): un único intérprete para todo el sitio (`20000` → `$20.000` · `20.000` → `$20.000` · `20.000,50` → `$20.000,50` · `Desde $8.000` → *precio a consultar*). El precio sigue siendo **string** en el JSON; si es ambiguo no se inventa un importe y se conserva el texto original. Lo usan por igual el catálogo, el carrito y el panel.
- **Configuración `pedidos` en `data/sitio.json`**: `mensajeIntro` («Hola, quiero realizar el siguiente pedido:») y `mensajeCierre` opcional. Creada por migración automática (`migrarSitio()`), idempotente y no destructiva; se aplica al cargar, al restaurar borradores, al deshacer y al restaurar versiones/copias.
- **El número de WhatsApp sigue siendo la única fuente**: `negocio.whatsapp` no se duplica en ningún lado.
- **El viejo `mensajeWhatsApp` por producto** deja de editarse (oculto en el panel) pero **el dato se conserva** en el JSON de los 11 productos (verificado por prueba).
- **Bloque «Mensaje general de pedidos por WhatsApp»** en *Datos del local*: mensaje inicial, mensaje de cierre y **vista previa en vivo** del pedido (se actualiza mientras se escribe). El grupo `pedidos` queda excluido del formulario genérico para que no aparezca duplicado.

### 2. Carrito y pedido por WhatsApp

- **`js/carrito.js` (nuevo)**, módulo independiente sin dependencias: persistencia en `localStorage` con la clave `BQ_CARRITO` y estructura versionada (`version: 1`), cantidades 1..99, recuperación segura ante datos corruptos y fallback si el navegador no deja guardar. Sincronización entre pestañas por el evento `storage`.
- **Identidad del producto**: el `id` permanente. La «huella» (slug del título) queda solo como respaldo para carritos hechos antes de que existieran los ids. **Nunca** se usa la posición del arreglo.
- **Interfaz**: botón de carrito en el header con contador global, panel lateral en escritorio / hoja inferior en móvil, cantidades (± y campo numérico), quitar, vaciar, foto, nombre, presentación, precio y subtotales, total estimado, aviso de confirmación al agregar (toast) y estado vacío.
- **Accesibilidad del panel**: foco atrapado dentro del diálogo, `Escape` cierra, el foco vuelve al botón que lo abrió, `aria-modal`, `aria-live` en el resumen y foco visible.
- **El catálogo manda sobre el carrito**: un producto borrado se marca «No disponible» y **no entra al pedido**; si el precio cambió se muestra el valor anterior → el actual y **hay que confirmar** antes de enviar (el botón de enviar queda deshabilitado hasta entonces); el precio siempre se toma del catálogo actual, nunca del almacenamiento.
- **Sin precio**: se permite agregar; muestra «Precio a consultar». El **total suma los productos que sí tienen precio** y debajo se aclara cuántos quedan por confirmar («+ 1 producto sin precio: se confirma por WhatsApp»); se mantiene el aviso «1 producto está sin precio: el total se confirma por WhatsApp» y el mensaje de WhatsApp lleva la suma con la aclaración de lo pendiente.
- **Mensaje del pedido**: mensaje inicial configurable + productos (nombre, presentación, cantidad, precio unitario, subtotal) + total estimado o aclaración de pendientes + mensaje de cierre configurable. **Nunca se recorta**: si el pedido es largo se avisa y se ofrece **«Copiar el pedido»** (con fallback `execCommand`) para pegar el texto completo en el chat.
- **Abrir WhatsApp no vacía el carrito**: el comprador decide cuándo vaciarlo. Un solo botón global de envío; los CTA de header, hero, footer y FAB siguen siendo consulta general y no cambian.
- **Los botones por producto pasaron a «Agregar al carrito»** (antes cada producto tenía su propio enlace a WhatsApp).

### 3. Buscador público y panel más moderno

- **Buscador**: normaliza sin acentos **manteniendo la `ñ` intacta** (la `ñ` no se convierte en `n`), ignora mayúsculas, acepta coincidencias parciales y busca en título, descripción, categorías, mascota, presentación, precio y textos alternativos de las fotos. **Tokens combinados con Y**, **relevancia** (título 10 · categoría/mascota 5 · resto 2) con **orden estable** cuando empatan, reinicio de paginación al cambiar la consulta, contador y estado vacío conservados.
- **Combinación con filtros**: texto + mascota + categoría se combinan con AND (antes el texto ignoraba la categoría activa).
- **Panel**: campos del producto agrupados por importancia (Identificador · Lo esencial · Dónde y cómo se muestra · Fotos), botón del carrito con forma de píldora, foco visible en todos los controles, transiciones suaves, `prefers-reduced-motion` respetado, buscador de productos en el panel (ya existía, verificado) y separación clara entre guardar, publicar y descartar. **No se cambió el motor de publicación.**

### 4. Verificación (headless, Edge + servidor local `:8099`)

| Suite | Resultado | Qué cubrió |
|---|---|---|
| `check-carrito.js` | **todas OK** (~45 checks) | Estructura, contador, drawer, cantidades, persistencia, mensaje, sin precio, cambio de precio, producto inexistente, datos corruptos, cantidades inválidas, vaciar, Escape/foco, buscador, combinación con filtros, relevancia, 0 errores JS |
| `check-responsive.js` | **todas OK** | 360 / 768 / 1280 sin scroll horizontal, panel lateral vs. hoja móvil, sincronización entre 2 pestañas, pedido largo sin recorte + aviso + «Copiar el pedido» |
| `check-admin-pedidos.js` | **todas OK** | Modo local, bloque de pedidos, preview en vivo, grupos, id no editable, campo WA oculto, datos históricos conservados, buscador del panel, guardar en carpeta y lectura desde la web, 0 errores JS |
| Regresiones | **OK** | `check-reg.js`, `check-gal4.js`, `check-pc4.js` |

Comprobaciones de sintaxis (`node --check`) y de JSON: OK en todos los archivos. Sin BOM nuevos (el de `css/styles.css` ya existía) y sin caracteres rotos.

### 5. Estado al cierre

- **Versionado de assets** con el procedimiento del proyecto (`node tools/actualizar-version.js`): `?v=dfcbf883` en `index.html` y `admin/editor.html`. La herramienta ahora incluye `js/precio.js` y `js/carrito.js` en el cálculo del hash.
- **Working tree con cambios sin commit**: `main` local = `origin/main` = `2a1d4c4`. Nada commiteado, nada pusheado, nada publicado.
- **Servidor local levantado** con `node tools/serve.js . 8099` para que el usuario pruebe como visitante y como administrador.
- **Pendiente**: la publicación (si el usuario la autoriza) y la decisión de negocio sobre los precios «a consultar» de los productos que hoy no tienen precio cargado.

---

## 2026-11-19 — Cierre de la tanda del carrito, alineación del botón y total mixto (TODO LOCAL)

Sin commits, sin push, sin tocar GitHub, Cloudflare, el Worker, el DNS ni los archivos de infraestructura (`CNAME`, `_config.yml` y `tools/worker-editor.js` intactos). El servidor local quedó levantado en `:8099` y el sitio y el panel se revisaron **dentro del navegador de OpenCode**: 0 errores de consola en ambos.

### 1. Ajustes pedidos sobre la tanda del 2026-11-18

- **Botón «Agregar al carrito» alineado** entre productos con y sin precio: `.product-grid { align-items: stretch }`, la descripción ocupa el espacio flexible (`.product-body > p:not(.product-presentacion) { flex: 1 }`) y `.product-price { min-height: 1.58rem }`, con placeholder `.is-vacio` para los productos sin precio. **Medido en el navegador: diferencia 0 px en todas las filas**, mezclando productos con y sin precio.
- **Total del carrito con precios mixtos**: el total **suma los productos que sí tienen precio** y, debajo, sale la nota «+ N producto(s) sin precio: se confirma(n) por WhatsApp». **Se mantiene** el aviso «1 producto está sin precio: el total se confirma por WhatsApp» y el mensaje de WhatsApp mantiene «Total estimado: $X (el precio de N producto queda pendiente de confirmación)». Verificado en el navegador: total **$40.000**, nota y aviso presentes, **0 errores de consola**.
- **El precio es opcional por diseño** (decisión del negocio): el carrito lo entiende sin necesidad de cargar todos los precios. En el catálogo actual hay **6 productos con precio y 5 sin precio** (de 11).
- **El catálogo no se modificó**: ni productos, ni precios, ni fotos. Los productos de prueba (`preubaaa`, `Paisaje Salta`, `estatua`, `Producto nuevo`) quedan como están, por decisión del usuario.

### 2. Limpieza del entorno de pruebas y causa raíz de un fallo intermitente

- **Causa raíz del fallo de `check-reg.js`** (no era un error del código): quedaban **~220 procesos `msedge.exe --headless=new` huérfanos** ocupando el puerto CDP fijo (9994), así que la prueba se conectaba a un navegador viejo cuyo perfil conservaba borradores acumulados y fotos de prueba que ya no existían → el lápiz no encontraba la imagen. Con el puerto libre y el perfil limpio: **`REGRESION OK` (`tiles: 12`)**; el código original en `HEAD` también pasaba.
- Se cerraron **solo** los procesos headless con `--user-data-dir` bajo `%TEMP%\opencode` (el Edge normal del usuario no se tocó), se borraron los perfiles `reg-*`, `carrito-*`, `adm-*`, `resp-*`, `gal4-*`, `pc4-*`, `dbg*` y los **artefactos de imagen de prueba** creados ese día que no están referenciados en `data/*.json` (las imágenes reales del negocio —`accesorios-1.jpg`, `alimento-2.jpg`, etc.— se conservaron).

### 3. Verificación final (suite completa)

| Suite | Resultado |
|---|---|
| `check-carrito.js` | TODAS LAS PRUEBAS OK |
| `check-responsive.js` | TODAS LAS PRUEBAS OK |
| `check-admin-pedidos.js` | TODAS LAS PRUEBAS DEL PANEL OK (datos restaurados) |
| `check-reg.js` | REGRESION OK |
| `check-gal4.js` | PRUEBA GALERIA OK |
| `check-pc4.js` | PRUEBA PC OK |

Además: `node --check` OK en los 12 JS · JSON válidos · `node tools/actualizar-version.js` sin cambios (`?v=64027ee5`) · `git diff --name-only` confirma que `CNAME`, `_config.yml` y `tools/worker-editor.js` están **intactos** · servidor local en `:8099` respondiendo 200 en la web, el panel y los dos JSON · `git status` con 16 modificados + `js/carrito.js` y `js/precio.js` sin trackear, **sin binarios de prueba**.

### 4. Verificación del login publicado (solo lectura, sin tocar credenciales)

- El Worker desplegado (`sveltia-cms-auth.nicotips27.workers.dev`) responde **`200`** a `GET /auth?provider=password&site_id=laboutiquecatydog.com.ar&client=editor` y muestra el formulario real («Acceso al panel / Ingresá con tu usuario y contraseña»).
- Con **credenciales falsas** responde **`401` con cuerpo vacío** → página en blanco: **el Hallazgo 3 del informe de seguridad sigue abierto**. El acceso se rechaza igual (no es una falla de seguridad), pero la experiencia es mala y hay que corregirlo.
- El panel publicado apunta a ese mismo Worker (`WORKER_BASE` verificado en el `admin/editor.js` en vivo).
- **Los secretos no se tocaron ni se pidieron**: `ADMIN_USER`, `ADMIN_PASS` y `GITHUB_TOKEN` viven solo en Cloudflare. Se comprobó que el repositorio no contiene secretos.
- **Hallazgo nuevo:** el `tools/worker-editor.js` **de este repo es la versión Sveltia** (solo `github`/`gitlab`) y **no contiene el modo `provider=password`** que sí tiene el Worker desplegado (ver bitácora del 2026-11-07). **Riesgo: un redespliegue desde el repo dejaría el login roto.** Queda pendiente copiar el código realmente desplegado al repo (no tiene secretos: solo nombres de variables) y, con esa copia, hacer que el `POST /auth` devuelva el formulario con mensaje en vez de `401` vacío.
- **Cómo hacerlo sin romper nada:** *Workers & Pages → `sveltia-cms-auth` → Edit code → Deploy*. Las variables y secretos viven en *Settings → Variables*, **no en el código**, así que el Deploy las conserva y no hay que reconfigurar nada. Si se hiciera por API, habría que enviar `keep_bindings: ["plain_text","secret_text"]`. El historial de deployments permite volver atrás con un clic.
- El valor real del usuario y la contraseña **no se puede verificar** sin usarlos (son secretos): lo que sí está comprobado es que el formulario se sirve, que el dominio está permitido y que las credenciales falsas se rechazan.

### 5. El push no toca el dominio ni Cloudflare

Verificado: `CNAME` (`laboutiquecatydog.com.ar`) y `_config.yml` sin cambios; los registros DNS, el SSL, el Worker y sus secretos viven en Cloudflare, **fuera del repo**; no hay `.github/workflows` (el deploy es el propio Pages). Un push solo actualiza el **contenido** en las mismas URLs y dispara un build (~1–3 min). Rollback: GitHub Pages → *Deployments* → *Re-deploy* del commit anterior.

Estado del dominio verificado hoy: `http://` → **301** a `https://` · `www` → **301** al ápex · ápex → **200** · panel → **200**. La versión publicada sigue en `?v=1cbf82d2`; la local, en `?v=64027ee5`.

### 6. Documentación actualizada

`README.md`, `guias/ESTADO-ACTUAL.md`, `guias/ENTREGA-CLIENTE.md` y esta bitácora. Cambios de fondo: el **precio es opcional por diseño** (ya no se presenta como un defecto del catálogo), el login publicado es **usuario y contraseña contra el Worker** (no OAuth de GitHub), el **código del Worker desplegado no está en el repo** (riesgo de redespliegue) y la tanda del 2026-11-18 sigue **sin publicar**.

---

## 2026-11-21 — Total del carrito, capas del diálogo y experiencia móvil (TODO LOCAL)

Otra tanda **exclusivamente local**: sin commits, sin push, sin tocar GitHub, Cloudflare, el Worker, el DNS, `CNAME`, `_config.yml` ni `tools/worker-editor.js`. El catálogo y sus datos no se modificaron.

### 1. Tipografía y jerarquía del carrito

- La primera propuesta de total —serif dentro de un bloque tipo *ticket*— se corrigió después de la revisión visual: repetía la tipografía editorial del título y se veía más decorativa que confiable. La versión final usa **Inter 700** para la cifra, con `font-variant-numeric: tabular-nums`; la etiqueta «Total estimado» queda en versalitas y una regla negra separa el cierre del pedido.
- Medido en el navegador: importe de **35,2 px**, sans serif, negrita y cifras tabulares. Ya no hay caja gris ni aspecto de remate.
- El panel se ensanchó a **448 px**. Los productos ya no son tarjetas con sombra: se leen como filas limpias separadas por líneas, con foto de **76 px**, nombre editorial y subtotal alineado.
- Los controles de cantidad son un grupo uniforme con esquinas suaves; «Quitar» dejó de ser un enlace underlined. El botón principal de WhatsApp pasó de píldora a una superficie rectangular de esquinas suaves y **54 px** de alto.
- «Copiar el pedido» y «Vaciar pedido» ahora son dos botones secundarios reales, con borde, fondo y la misma jerarquía visual; no parecen texto suelto debajo de la acción principal.
- La cabecera suma un filete corto de marca bajo «Tu pedido» y el botón «Cerrar» usa una superficie rectangular clara. El conjunto queda minimalista, sobrio y profesional sin eliminar información ni funciones.

### 2. Capas del carrito y botón flotante de WhatsApp

- Se corrigieron las capas: fondo `1050`, panel `1060` y aviso `1070`. El panel queda por encima del encabezado del sitio (`1000`), que antes tapaba el botón «Cerrar».
- Con el carrito abierto, el botón flotante de WhatsApp queda **oculto de inmediato** (`opacity: 0`, `visibility: hidden`, `pointer-events: none`) y no puede superponerse sobre «Vaciar pedido». Se quitó la transición de ese estado para que la garantía no dependa de una pestaña visible o de que el navegador congele animaciones.
- `abrirCarrito()` mantiene un fallback con `setTimeout` además de `requestAnimationFrame`: el panel se abre aunque la animación esté pausada en segundo plano.

### 3. Optimización para celular

- Objetivos táctiles: «Cerrar» y las acciones secundarias miden **44 px** de alto; los controles de cantidad, **42 px**; el campo numérico usa **16 px** para que iOS no haga zoom al tocarlo.
- El buscador móvil usa **16 px**; el panel limita su alto a `90dvh`; la lista controla el desplazamiento interno (`overscroll-behavior: contain`) y la página de atrás queda bloqueada mientras el pedido está abierto.
- El aviso de copia se sube arriba en móvil para no tapar «Enviar pedido por WhatsApp».

### 4. Verificación final

| Suite | Resultado | Qué confirmó |
|---|---|---|
| `check-carrito.js` | **TODAS LAS PRUEBAS OK** | Total sans serif con cifras tabulares, FAB oculto, «Vaciar pedido» y «Cerrar» accesibles por hit-testing, alineación, carrito, buscador y 0 errores JS |
| `check-responsive.js` | **TODAS LAS PRUEBAS OK** | 360 / 768 / 1280 sin scroll horizontal; móvil con controles de 44 px, buscador de 16 px, FAB oculto y pedido sin desbordes |
| `check-admin-pedidos.js` | **TODAS LAS PRUEBAS DEL PANEL OK** | Modo local, pedidos, id protegido y datos restaurados al final |
| `check-reg.js` | **REGRESION OK** | Editor de recorte y lápiz |
| `check-gal4.js` | **PRUEBA GALERIA OK** | Galería y subida de imágenes |
| `check-pc4.js` | **PRUEBA PC OK** | Subida desde la PC |

- `node --check` OK en todos los JS modificados; JSON válidos; `git diff --check` sin errores.
- Se regeneró el versionado local: **`?v=2915b625`**.
- Se corrigieron las rutas de las pruebas locales, que todavía apuntaban a la carpeta anterior del proyecto, y se agregaron regresiones permanentes para el solapamiento del FAB y los controles táctiles móviles.
- Se detuvieron los procesos Edge headless de prueba, se borraron sus perfiles temporales y los artefactos de imagen generados; **no quedan imágenes de prueba sin referenciar**.
- Servidor local levantado en `http://localhost:8099/`; panel en `http://localhost:8099/admin/editor.html`.

---

## 2026-11-21 — Código real del Worker capturado y parche del login incorrecto (TODO LOCAL)

Tanda **local**: sin commits, sin push y sin desplegar, cambiar o consultar secretos en Cloudflare. GitHub, DNS, `CNAME`, `_config.yml` y los archivos reales del sitio no se tocaron.

### Código desplegado y respaldo

- El código real que el usuario tiene desplegado en `sveltia-cms-auth.nicotips27.workers.dev` quedó incorporado en `tools/worker-editor.js` como base editable.
- La versión exacta anterior al parche quedó preservada en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js`.
- También se conserva `_backup/worker-password-2026-11-21/worker-editor.sveltia-anterior.js`, que corresponde al Worker Sveltia previo al modo de usuario/contraseña.
- El código usa únicamente los nombres `env.ADMIN_USER`, `env.ADMIN_PASS`, `env.GITHUB_TOKEN` y `env.ALLOWED_DOMAINS`; **no contiene valores de secretos**. `escapeHtml()` conserva el escape de `&`, `<`, `>` y comillas.

### Parche aplicado

- El único cambio funcional está en el POST con credenciales incorrectas: en lugar de responder `401` como texto plano, vuelve a mostrar el formulario HTML con status `401` y el mensaje **«Usuario o contraseña incorrectos. Probá de nuevo.»**.
- El formulario de error conserva `provider`, `client`, `redirect` y `site_id`, por lo que el reintento mantiene el mismo contexto.
- El GET del formulario no cambia. Las credenciales correctas siguen respondiendo `302` al editor con `#access_token`; OAuth, callback, validación de dominio y entrega del token no se alteraron.

### Verificación local

- Sintaxis ESM validada con `node --input-type=module --check` para el archivo parcheado y el respaldo original.
- Pruebas con `Request`/`env` falsos, sin tokens reales: GET `200`; POST incorrecto `401` HTML con mensaje y metadatos; POST correcto `302` al editor con `#access_token`; el respaldo conserva el `401 text/plain` anterior.
- Barrido de secretos: cero valores asignados para `ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN` o `ALLOWED_DOMAINS`.

### Estado de publicación

El Worker publicado **todavía no fue redesplegado**: el login incorrecto sigue con el comportamiento anterior hasta que el usuario autorice y ejecute el Deploy en Cloudflare. No se hizo ningún cambio remoto.

---

## 2026-11-22 — Revisión final, Deploy del Worker y publicación de la tanda

Cierre de la tanda del carrito, buscador y panel moderno.

### Worker de Cloudflare

- El CEO pegó y desplegó el bundle de `tools/worker-editor.js` en `sveltia-cms-auth.nicotips27.workers.dev`, conservando los bindings y secretos.
- El POST con credenciales incorrectas ahora devuelve `401` HTML con **«Usuario o contraseña incorrectos. Probá de nuevo.»**; el formulario conserva `provider`, `client`, `redirect` y `site_id`.
- El GET normal y el login correcto (`302` al editor con `#access_token`) conservan el comportamiento anterior. El bundle mantiene el flujo OAuth heredado como compatibilidad; el acceso principal es `provider=password`.
- Los valores reales de `ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN` y `ALLOWED_DOMAINS` siguen exclusivamente en Cloudflare y no se incorporaron al repo.

### Revisión funcional final

- Se corrigió la confirmación de cambios de precio: ahora se activa para carritos normales y vuelve a pedir confirmación ante cualquier cambio posterior, incluido un precio que pasa a texto o a «a consultar».
- Al duplicar una sección de productos se generan ids globalmente únicos; la migración también evita colisiones entre secciones.
- Los precios de texto libre conservan su texto original en el carrito y en WhatsApp.
- Si ningún producto tiene un importe interpretable, el total muestra **«A confirmar»** en lugar de `$0`.
- La vista previa del panel no modifica el carrito público; la persistencia avisa si el navegador bloquea `localStorage`; se restaura el foco al cambiar cantidades y se evita la carrera al reabrir el panel.
- El panel muestra el precio con el mismo formato que la web.

### Publicación

- La publicación de GitHub Pages incluye `js/carrito.js`, `js/precio.js`, los cambios del sitio y el panel, la documentación y el bundle capturado del Worker.
- `CNAME`, `_config.yml`, `privacidad.html` y `terminos.html` no se modificaron. Un push no despliega ni cambia el Worker de Cloudflare.

---

## 2026-11-25 — «Editar», tablero de productos y simulador de carrito (TODO LOCAL)

Tanda **exclusivamente local**: sin commit, sin push, sin tocar GitHub, Cloudflare, el Worker, el DNS, `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` ni el catálogo/productos de prueba.

### 1. Modo «Editar» y tablero de productos

- La pestaña del modo principal se renombró exactamente de **«Textos»** a **«Editar»**. «Vista previa» conserva su nombre.
- Las dos modos usan semántica ARIA de pestañas (`role=tab`, `aria-selected`, `aria-controls`, `tabindex` roving) y se recorren con **←/→, Inicio y Fin**.
- **Editar → Productos** quedó como tablero: resumen de cinco indicadores, ajustes de búsqueda, etiquetas administrables, buscador, filtros rápidos combinables y fichas visuales con foto, precio, destacado y etiquetas.
- **«Agregar producto»** se movió desde el final del bloque a la barra de filtros, inmediatamente después de **«Sin foto»**. En escritorio queda al extremo derecho (`margin-left: auto`) y en móvil baja a una fila completa.
- El botón usa un verde sobrio, no fluorescente: fondo `rgb(50, 111, 80)` (`#326f50`), borde `#2d6749`, hover `#285f45` y foco verde claro.
- Editar precio, título, destacado o fotos actualiza al instante la ficha, sus insignias, el nombre accesible y los filtros rápidos. Renombrar una etiqueta se refleja en las fichas sin romper el vínculo interno.
- El resumen del catálogo se reorganiza con `flex-wrap` para que no se superponga ni desborde en 961–1050 px. La ficha de producto y el simulador se corrigieron para entrar sin desbordes a **320 px**.

### 2. Simulador de carrito del panel

- Se creó `admin/editor-carrito.js` y la ventana **«Probar carrito»** en la barra superior.
- El simulador usa **el borrador actual**, pero vive solo en memoria: no lee ni escribe `localStorage`, `sessionStorage` ni `BQ_CARRITO`, y no comparte estado con el iframe público.
- Permite agregar desde el catálogo, cambiar cantidades, quitar, vaciar, copiar el mensaje y abrir WhatsApp. Al cerrar (X, Escape o clic afuera) se reinicia por completo.
- Se conserva el foco dentro del modal al cambiar cantidades, quitar o vaciar. Un `mensajeCierre` vacío se respeta igual que en el carrito público.
- La sincronización del simulador se aplicó al cargar, editar productos, reordenar, duplicar, ocultar, quitar, deshacer/rehacer, restaurar versiones/copias y cambiar la estructura o los datos del local. Los productos de secciones ocultas no aparecen.

### 3. Verificación local (Edge headless, servidor `:8099`)

| Suite | Resultado | Qué confirmó |
|---|---|---|
| `check-simulador-carrito.js` | **TODAS OK** | Apertura directa sin entrar antes a «Editar», 11 productos, total mixto, cantidades, quitar, vaciar, foco, reinicio, cierre opcional, secciones ocultas, `BQ_CARRITO` intacto y 0 errores JS |
| `check-simulador-sincronizacion.js` | **TODAS OK** | Editar precio recalcula el filtro; el simulador adopta el precio nuevo; deshacer/rehacer lo actualizan; el carrito público sigue intacto |
| `check-panel-productos-toolbar.js` | **TODAS OK** | Orden DOM y visual del botón, verde sobrio, selector de fotos, escritorio/móvil, anchos 961/1050/1280 sin superposición |
| `check-panel-320.js` | **TODAS OK** | Ficha de producto y simulador sin desborde a 320 px, ARIA/teclado de pestañas, controles táctiles dentro del viewport |
| `check-worker-local.mjs` | **TODAS OK** | Bundle local del Worker: GET 200, POST incorrecto 401 legible, POST correcto 302 y sin secretos embebidos |
| `check-web-regresion.js` | **TODAS OK** | Catálogo con 11 productos, alta/persistencia/vaciado del carrito público y sin scroll horizontal a 360/768/1280 px |

Capturas: `%TEMP%\\opencode\\panel-productos-toolbar\\desktop.png`, `...\\movil.png`, `%TEMP%\\opencode\\panel-320\\producto-320.png` y `...\\simulador-320.png`.

### 4. Documentación

Se actualizaron `README.md`, `guias/ESTADO-ACTUAL.md`, `guias/ENTREGA-CLIENTE.md`, `guias/PRESENTACION-CLIENTE.md` y esta bitácora para reflejar el nombre **«Editar»**, el tablero, la ubicación de «Agregar producto» y el simulador aislado.

### 5. Estado al cierre

- Todo sigue **local**: no se hizo commit, push, publicación ni despliegue del Worker.
- Se regeneró el versionado local de assets: `?v=098ad9c3` en `index.html` y `admin/editor.html`.
- Los secretos y el usuario/contraseña del Worker no se tocaron; siguen exclusivamente en Cloudflare.
- La publicación en GitHub Pages, cuando se autorice, no despliega ni cambia el Worker de Cloudflare.


---

## 2026-11-26 — Rediseño del modal de producto, copia pública y plan “Nuestros clientes” (TODO LOCAL)

Tanda **exclusivamente local**: sin commit, sin push, sin publicar, sin tocar GitHub, Cloudflare, Worker, DNS, `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` ni productos/catalogo de prueba.

### 1. Modal de producto (panel admin)

- Se rediseñó la ventana de agregar/editar producto en `admin/editor-form.js` y `admin/editor.css` con estética minimalista, plana y sobria, inspirada en paneles de ajustes tipo Linux.
- **Identificador compacto**: el antiguo bloque grande pasó a una línea compacta con `ID`, el código y la nota “Código interno · no se cambia” con tooltip; ya no ocupa una tarjeta completa.
- **Sin tarjetas rectangulares apiladas**: los grupos usan separadores finos, títulos discretos y layout plano. Grupos del producto: `Lo esencial`, `Dónde y cómo se muestra`, `Fotos del producto`.
- **Distribución**: título y descripción a ancho completo; precio/presentación en dos columnas; destinatarios y etiquetas del producto en dos columnas; en móvil vuelve a una columna. `.modal-caja-item` ampliada a `min(760px, 100%)`.
- Se conservaron funcionalidades: edición, fotos, subir/bajar/quitar, destacados, destinatarios, etiquetas, sincronización con simulador, campos técnicos ocultos según reglas existentes y guardado del borrador.
- Se ajustó el identificador compacto para permitir wrap (`flex-wrap`) y evitar desbordes en anchos chicos.

### 2. Copia pública del catálogo

- En `data/pagina.json` (sección `productos` de la portada) se corrigió la redacción porque la sección muestra el catálogo completo:
  - `eyebrow`: “Productos destacados” → “Todos los productos”.
  - `titulo`: “Un vistazo a nuestra selección” → “Productos para tu mascota”.
  - `intro`: actualizada para invitar a explorar todos los productos disponibles.
- No se modificaron productos de prueba ni otros datos del catálogo.

### 3. Verificación local

- `node --check` OK en JS tocados relevantes durante la tanda.
- JSON de `data/pagina.json` validado.
- `node tools/actualizar-version.js`: versión de assets `c4be8442` (escritos `index.html` y `admin/editor.html`).
- Pruebas headless locales en verde: `check-panel-320.js`, `check-panel-productos-toolbar.js`, `check-simulador-sincronizacion.js`, `check-web-regresion.js`.
- Verificación en navegador local (`http://localhost:8099/admin/editor.html` y `/`): modal abre, layout plano visible, sin overflow reportado por la inspección, consola sin errores; portada pública muestra “Todos los productos / Productos para tu mascota” con 11 productos y sin overflow horizontal.
- `git diff --check` reporta solo advertencias LF/CRLF preexistentes en archivos Windows; no se agregaron conflictos de whitespace bloqueantes.

### 4. Plan “Nuestros clientes” (documentado, no implementado)

- Se creó `guias/PLAN-NUESTROS-CLIENTES.md` con el plan recomendado para la siguiente etapa.
- Dirección propuesta: subpágina `/clientes/` con galería bento minimalista, filtros Perros/Gatos, visor/lightbox, vínculo con productos del catálogo, y franja compacta en portada.
- Panel: nueva área Clientes con CRUD, estados borrador/pendiente/aprobada, visibilidad, destacada, consentimiento obligatorio, fecha/origen de consentimiento, y selección de productos por id.
- Datos: nuevo `data/clientes.json`; publicación/backup/historial/conflictos deberán tratarlo como documento de primera clase.
- Privacidad: no publicar sin consentimiento; texto alternativo obligatorio; revisar política de privacidad antes de publicación real.
- **No se implementó código de esta funcionalidad**; queda pendiente aprobación y ejecución por etapas.

### 5. Estado al cierre

- Todo local, sin commit, sin push, sin despliegue del Worker.
- Assets versionados localmente en `?v=c4be8442`.
- Archivos de esta tanda: `admin/editor-form.js`, `admin/editor.css`, `data/pagina.json`, `index.html`, `admin/editor.html`, `guias/PLAN-NUESTROS-CLIENTES.md`, `BITACORA.md`, `guias/ESTADO-ACTUAL.md`.


---

## 2026-11-26 — Implementación de “Nuestros clientes” (TODO LOCAL)

Tanda **exclusivamente local**: sin commit, sin push, sin publicar, sin tocar GitHub, Cloudflare, Worker, DNS, `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` ni productos/catalogo de prueba. Se ejecutó el plan aprobado en `guias/PLAN-NUESTROS-CLIENTES.md`.

### 1. Decisiones de la implementación

- **Subpágina** `/clientes/` (no una sección más de la portada) para no alargar el scroll: `clientes/index.html` con la misma CSP que la portada, `css/clientes.css` y `js/clientes.js`.
- **Datos en `data/clientes.json`**, documento separado de `pagina.json` (borrador, historial, copias, versiones, conflictos y publicación independientes; retiro de contenido trivial).
- **Regla de publicación única y replicada**: se publica solo con `estado === "aprobada"` **y** `visible === true` **y** `consentimiento === true` **y** foto **y** texto alternativo. Está escrita en `js/clientes.js`, `js/render.js` y `admin/editor-clientes.js` (defensa en profundidad: el panel no es la única puerta).
- Identificación por **nombre/alias + mascota**, testimonio opcional y **productos relacionados** por `id` + copia del `titulo` (sobrevive a renombrados).
- Estética: minimalista, moderna, sobria; líneas finas, bordes suaves, acento rojo, transiciones breves y `prefers-reduced-motion` respetado.

### 2. Subpágina pública `/clientes/`

- Grilla de tarjetas: foto 4:5 con `object-fit`, insignia de «Destacada», tipo de mascota, nombre, mascota, testimonio y productos comprados (con «+N» si son más de dos).
- **Filtros** Todos / Perros / Gatos, con contador de historias y estado vacío («Todavía no hay historias publicadas. Volvé pronto.»).
- **Paginación de 12 por página** con botón «Ver más historias».
- **Visor** (lightbox) con teclado **← → Esc**, foco que entra al visor y vuelve a la tarjeta al cerrar, contador de posición y enlace a los productos.
- Rutas de imagen resueltas contra la raíz del sitio (`assets/img/…` → `../assets/img/…` desde `/clientes/`), con filtro de esquemas peligrosos; los textos se insertan con `textContent` (nunca HTML crudo).

### 3. Portada

- Nueva sección tipo `clientes` en `data/pagina.json` (después de `productos`): franja compacta con texto, hasta 3 fotos y CTA «Ver todas las historias →» a `/clientes/`.
- `js/render.js` agrega `buildClientes()` y `historiaPublicable()`; `js/main.js` carga `data/clientes.json` **de forma tolerante** (si falta, el sitio sigue funcionando) y la vista previa del panel usa los mismos datos.
- **Si no hay historias publicables, la franja no se dibuja** (no queda un bloque vacío).
- `data/sitio.json`: el menú suma el enlace «Clientes» → `/clientes/`.

### 4. Panel de administración

- Nueva pestaña **«Clientes»** en `admin/editor.html` (`#panel-clientes`), con su propio módulo `admin/editor-clientes.js` (`window.BQClientes`): alta, edición, borrado, reordenamiento, duplicado, ocultar, destacar, **consentimiento** (fecha y origen), selección de productos del catálogo y **aviso en vivo** de publicación.
- `admin/editor.js`: `data/clientes.json` como **tercer documento de primera clase** — `ARCHIVO_CLIENTES`, `CLAVE_BORRADOR_CLIENTES`, `shaClientes`, carga local y desde GitHub, instantáneas de historial, copias, versiones, chequeo de conflicto, commit de publicación y `configurarPanelClientes()`.
- `admin/editor-form.js`: reglas de campo nuevas (`mostrar`, `ctaEnlace`) y aviso de la sección `clientes` de la portada.
- `tools/serve.js`: `data/clientes.json` permitido en `POST /__local/guardar` (modo local del panel).

### 5. Correcciones durante las pruebas

- `js/clientes.js`: `setAttribute` con un solo argumento lanzaba una excepción y dejaba `<main>` invisible → corregido; la tarjeta usa la clase `in-view` (no `data-reveal`) para el revelado al hacer scroll.
- `css/styles.css`: la foto de la franja heredaba el `height` del atributo y quedaba alta y angosta → `height: auto` + `aspect-ratio: 3/4`.
- `admin/editor-clientes.js`: rutas de imagen resueltas contra la raíz (evita 404 en `/admin/assets/…`) y **deshacer** repinta el modal abierto (antes mostraba datos viejos y dejaba el borrador inconsistente).
- `js/clientes.js`: foco del visor devuelto a la tarjeta (o a la primera) al cerrar.

### 6. Verificación local

- `node --check` OK en todo el JS tocado; JSON válidos; `git diff --check` sin errores (solo advertencias LF/CRLF de Windows).
- `node tools/actualizar-version.js` → assets locales en `?v=02dc8ee5` (`index.html`, `clientes/index.html`, `admin/editor.html`).
- Pruebas headless nuevas (`check-clientes.js` con datos de prueba y `check-clientes-vacio.js` con el archivo real) en verde: reglas de publicación, filtros, visor con teclado y foco, franja de portada, panel (insignias, resumen, aviso), 320 px sin desbordes y estado vacío sin errores de JavaScript.
- Regresiones existentes en verde: `check-web-regresion.js`, `check-panel-320.js`, `check-panel-productos-toolbar.js`, `check-simulador-carrito.js`, `check-simulador-sincronizacion.js`, `check-worker-local.mjs`.
- `check-reg-baseline.js` quedó **desactualizado** (esperaba el botón «Agregar producto» de la versión previa al tablero de productos): se verificó contra el commit `2a1d4c4` que el flujo de medios sigue funcionando; no es una regresión de esta tanda.
- Verificación en navegador local (`http://localhost:8080/`): 0 errores de consola en portada, subpágina y panel.
- **Los datos de prueba se retiraron**: `data/clientes.json` quedó con la página de textos y `historias: []`.

### 7. Estado al cierre

- Todo local, sin commit, sin push, sin publicación y sin despliegue del Worker.
- Publicación remota vigente: `?v=3a9f2dd7`; assets locales: `?v=02dc8ee5`.
- Archivos de esta tanda: `clientes/index.html`, `css/clientes.css`, `js/clientes.js`, `js/render.js`, `js/main.js`, `css/styles.css`, `admin/editor.html`, `admin/editor.js`, `admin/editor-form.js`, `admin/editor.css`, `admin/editor-clientes.js`, `data/clientes.json`, `data/pagina.json`, `data/sitio.json`, `tools/serve.js`, `tools/actualizar-version.js`, `README.md`, `BITACORA.md`, `guias/ESTADO-ACTUAL.md`, `guias/ENTREGA-CLIENTE.md`, `guias/PLAN-NUESTROS-CLIENTES.md`.
- Pendiente para publicar (cuando se autorice): commit + push a `main`, y —si el negocio lo pide— sumar `/clientes/` al `sitemap.xml` y revisar el aviso de privacidad con el criterio de fotos de personas.


---

## 2026-11-27 — “Nuestros clientes” pasa a ser una trayectoria (TODO LOCAL)

Ajuste pedido por el cliente sobre la implementación del 2026-11-26. Sigue **exclusivamente local**: sin commit, sin push, sin publicar y sin tocar GitHub, Cloudflare, Worker, DNS, `CNAME`, `_config.yml`, `privacidad.html`, `terminos.html` ni productos/catalogo de prueba.

### 1. Qué pidió el cliente

- Quitar de `/clientes/` el botón **«Quiero compartir mi historia»** y los filtros **Todos / Perros / Gatos**.
- Que la sección **no parezca un apartado de productos**: que sea una **trayectoria / camino** que se vaya generando a medida que el negocio carga fotos y textos.

### 2. Qué se implementó

- **La grilla se reemplazó por una línea de tiempo** (`js/clientes.js` + `css/clientes.css`): cada historia es un **hito** sobre un eje vertical, con el **día** en el eje y un **nodo**; al lado, la foto (4:5) y el texto (tipo de mascota, nombre, mascota, testimonio y productos). La **más antigua arriba** y la más reciente abajo: la trayectoria crece hacia abajo.
- **Orden por fecha**: la web ordena por `fecha` (la que se pone por defecto al crear la historia). En el panel, el campo **«Fecha de la historia»** es editable y cada ficha dice en qué punto de la trayectoria va a caer.
- **Se eliminaron los filtros** de la lógica (`pintarFiltros`, `coincidirFiltro`, `historiasFiltradas`, manejador de `[data-filtro]`), del HTML (`#clientes-filtros`) y del panel; también el **CTA** (`#clientes-cta`, `pagina.ctaTexto`, `pagina.ctaEnlace`) y las claves `pagina.ctaTexto` / `pagina.ctaEnlace` / `pagina.filtros` de `data/clientes.json`.
- **Panel**: la pestaña «Clientes» ya no muestra los campos «Texto del botón» / «Enlace del botón»; se agregaron la **fecha de la historia** y una nota que explica el orden; cada ficha muestra su posición («En la trayectoria: 20 nov 2026»). Se quitaron los botones **↑/↓** (el orden ahora lo define la fecha, sin ambigüedad) y las historias nuevas se agregan al **final** de la lista.
- **Cabecera de la subpágina en móvil**: el nombre de la marca ya no se parte en tres líneas (una fila con la marca y otra con las acciones).
- **Se mantiene**: el visor con teclado (**← → Esc**) y la devolución del foco al cerrar, la paginación de 12 por página («Ver más historias»), la franja de la portada (3 fotos + CTA) y la regla de publicación (**aprobada + visible + con consentimiento + foto + alt**).
- `admin/editor.js`: `migrarClientes()` ahora **limpia** las claves viejas `ctaTexto`, `ctaEnlace` y `filtros` (migración idempotente).

### 3. Verificación local

- `node --check` OK en el JS tocado; JSON válidos; `git diff --check` sin errores.
- `node tools/actualizar-version.js` → assets locales en `?v=a5d1bbdb`.
- `check-clientes.js` (con datos de prueba) y `check-clientes-vacio.js` (archivo real) en verde: orden cronológico, día en el eje, nodo por hito, **sin botón y sin filtros**, visor con teclado, franja de portada, panel y estado vacío.
- Revisión visual en navegador a **390 px y 320 px**: sin scroll horizontal, sin errores de consola; capturas en `%TEMP%\opencode\trayectoria\`.
- `data/clientes.json` quedó con **0 historias** (los datos de prueba se retiraron).

### 4. Estado al cierre

- Todo local, sin commit, sin push, sin publicación y sin despliegue del Worker.
- Publicación remota vigente: `?v=3a9f2dd7`; assets locales: `?v=a5d1bbdb`.


---

## 2026-11-29 - Reorganizacion de la pestana "Clientes" del panel (TODO LOCAL)

Pedido del cliente: el panel de Clientes se sentia "tosco". Se hizo primero el
analisis completo (mapa de pantallas, fricciones, redundancias y simetria) y
despues se reorganizo. **Sin reescribir el modulo**: se conservan el modelo de
datos, la API publica de `BQClientes`, las reglas de publicacion, el
consentimiento, el historial de deshacer y las claves de `data/clientes.json`.

### 1. Analisis previo (lo que estaba mal)

- **La ventana de historia usaba el modal generico viejo**: la caja entera se
  desplazaba (cabecera incluida) y era **una sola columna plana de 1700-2340 px**.
  La ventana de producto ya tenia el patron moderno (cabecera fija, cuerpo con
  columnas, pie fijo): Clientos era la unica que se quedaba atras.
- **Insignias que se contradecian**: una ficha podia mostrar a la vez
  "APROBADA", "VISIBLE", "CON CONSENTIMIENTO" y "NO SE PUBLICA" (porque faltaba
  el nombre). Cuatro etiquetas, tres colores, un mensaje confuso.
- **La misma regla escrita tres veces**: el subtitulo de la cabecera, la casilla
  "Visible en la web" y el pie del modal repetian la condicion de publicacion.
- **"Texto de la pagina" era un formulario plano**: tres campos de ancho
  completo apilados, con pistas, en una tarjeta enorme.
- **Fechas a mano**: "Fecha de la historia" y "Fecha del consentimiento" eran
  campos de texto con la pista "Formato AAAA-MM-DD".
- **Dos parrafos de ayuda** antes de la lista de historias y una ficha que
  mezclaba insignias, problemas y cuatro botones.
- La foto, que es lo mas importante, se mostraba en un recuadro de 128x96 con
  los botones al lado y mucho espacio vacio.

### 2. Que se reorganizo

- **Lista de historias: de grilla a trayectoria**. Cada historia es una **fila**
  (foto 4:5, nombre, mascota y tipo, fecha) igual que la trayectoria publica, con
  el estado y las acciones en una columna lateral. Escala mejor con muchas
  historias y no ocupa pantalla con tarjetas grandes.
- **Una sola insignia de publicacion**: "Se publica" o "No se publica" reemplaza
  el par Visible/Oculta + No se publica. Se conservan las palabras que la prueba
  de regresion verifica ("APROBADA", "CON CONSENTIMIENTO", "SIN CONSENTIMIENTO",
  "PENDIENTE", "NO SE PUBLICA").
- **Secciones planas en lugar de tarjetas**: el encabezado de la pagina y el
  titulo de "Historias" son lineas de texto; las unicas tarjetas son las
  historias. Asi la jerarquia se lee de un vistazo.
- **"Texto de la pagina" en tres columnas** (antetitulo, titulo, introduccion)
  en lugar de tres campos apilados.
- **Ventana de historia redisenada** con la misma anatomia que la de producto:
  cabecera fija (titulo + "quien es" + etiqueta de estado), cuerpo en dos
  columnas que se desplaza solo, y **pie fijo** con el estado de publicacion en
  vivo y el boton "Listo".
  - Columna izquierda: Foto (con su texto alternativo al lado), La historia
    (nombre, mascota, tipo, fecha en dos columnas), Testimonio, Productos.
  - Columna derecha: Publicacion (estado, permiso para publicar, donde aparece).
- **Fechas con selector nativo** (`input type="date"`): no hay formato que
  escribir mal. Si el valor guardado no es un dia real, el campo queda vacio y el
  dato no se pierde en silencio.
- **Sin pedir lo mismo dos veces**: el subtitulo de la cabecera ya no repite la
  regla (la dice el pie), la casilla "Visible" ya no la repite, y los dos
  parrafos de ayuda pasaron a ser uno.
- **Acciones de la ficha**: "Editar" queda como la accion principal; "Duplicar",
  "Ocultar/Mostrar" y "Eliminar" pasan a ser botones discretos.

### 3. Arreglos de fondo que hizo visibles el analisis

- `BQToast` es una **funcion**, no un objeto con `.mostrar`: los avisos de
  Clientes ("Historia creada", "Historia duplicada", "Historia eliminada") no
  aparecian en pantalla. Ahora se invocan como corresponde.
- Las fotos recien subidas no se veian en el panel hasta que GitHub Pages las
  publicaba: ahora se lee `window.BQ_SUBIDAS` antes de resolver la ruta.
- Al **duplicar** una historia se reiniciaba el consentimiento pero no el origen
  del consentimiento: la copia parecia tener permiso registrado.
- `--gris-400` no existe como variable y se usaba sin valor de respaldo en
  `.cl-producto-chip:hover` (la regla quedaba invalida): ahora usa `--gris-300`.
- El texto del modal de copias decia "portada y datos del local" y ya tambien
  guarda las historias de clientes.

### 4. Verificacion local

- `node --check` OK; JSON validos; `git diff --check` sin errores.
- `check-clientes.js` (con datos de prueba) y `check-clientes-vacio.js`
  (archivo real): **en verde**, incluido el resumen "N historias cargadas",
  las insignias, el pie del editor, el deshacer y 320 px.
- Regresiones en verde: `check-panel-320.js`, `check-panel-productos-toolbar.js`,
  `check-simulador-carrito.js`, `check-simulador-sincronizacion.js`,
  `check-web-regresion.js` y `check-trayectoria-movil.js`.
- Navegador local 1280 / 390 / 320 px: sin errores de consola, sin desbordes,
  cuerpo de la ventana con su propio desplazamiento.
- `node tools/actualizar-version.js`: assets locales en `?v=6117f18e`.

### 5. Estado al cierre

- Todo local: sin commit, sin push, sin publicar y sin tocar GitHub, Cloudflare,
  Worker, DNS, `CNAME`, `_config.yml`, `privacidad.html` ni `terminos.html`.
- `data/clientes.json` sigue con `historias: []`: las historias las carga el
  negocio, no quedaron datos de prueba.
- Pendiente de autorizacion para publicar: commit + push a `main`.


---

## 2026-12-01 - Correcciones del panel encontradas en la revision de cierre (TODO LOCAL)

Pedido del cliente: revisar como desarrollador el funcionamiento real de la
web, el carrito y el panel, y arreglar lo que estuviera mal. **Sin tocar
GitHub, Cloudflare, Worker ni publicar**: todo queda local hasta autorizacion
expresa.

### 1. Defecto grave: el boton «Historial de versiones» sacaba del panel

En modo local (localhost) no hay token ni GitHub, pero `listarVersiones()`
llamaba igual a la API. El 401 se interpretaba como «sesion vencida»: se
borraba la sesion y se mostraba la pantalla de login con *"La sesion vencio.
Inicia sesion de nuevo."*, mas 3 errores 401 en la consola. Como el flujo
normal de trabajo es en local, era el fallo mas visible.

**Arreglo:** si `MODO_LOCAL` o no hay token, el modal muestra *"El historial
de versiones muestra los cambios ya publicados en internet. Para verlo, abri
el panel desde el dominio publicado (con sesion iniciada)."* y **no se llama a
GitHub**.

### 2. Accesibilidad: el foco no entraba en tres modales

Los modales de **Versiones**, **Copias** y **Ayuda** se abrian con
`.hidden = false` directo, sin mover el foco: quedaba en el boton que los
abria, el teclado seguia por el DOM general y el lector de pantalla no
anuncia el dialogo. El de Clientes ya usaba `BQModales.abrir()` y estaba
bien. **Arreglo:** los tres usan `abrirModal()` (foco dentro al abrir y
devuelto al cerrar).

### 3. Comodidad y lectura

- **Indicadores del tablero de productos** con `aria-label`: el lector de
  pantalla decia *"6"* y *"con precio"* por separado; ahora dice *"6 productos
  con precio"*.
- **Problemas de la ficha de Clientes, uno por renglon**: antes iban en linea
  con un *"·"* decorativo y se leian pegados (*"Falta la foto.Falta el
  nombre."*).
- **"Agregar producto" de 44 px de alto** (minimo comodo para el dedo), antes 34.

### 4. Lo que se verifico y estaba BIEN (no se toco)

- **Carrito publico**: agregar, +/−, quitar, total con la politica "A consultar",
  mensaje de WhatsApp, persistencia y cierre con Escape.
- **Seguridad del carrito**: prueba XSS controlada con una carga util en
  `localStorage`: el carrito **re-sincroniza cada item con el catalogo al
  cargar**, asi que un dato manipulado no puede inyectar HTML. Neutralizado.
- **XSS general**: el motor escapa `& < > "` y `hrefSeguro()` neutraliza
  `javascript:`.
- **CSP** correcta en las tres paginas; el panel permite
  `connect-src https://api.github.com` (imprescindible en produccion).
- **Seccion "Nuestros clientes"**: trayectoria, visor con ‹ › Esc, foco
  devuelto al cerrar, franja solo si hay publicables, estado vacio.
- **Panel**: pestanas, modo local, borrador, deshacer/rehacer, tablero de
  productos, simulador de carrito aislado (no toca `BQ_CARRITO`), ventana de
  Clientes con cabecera fija, dos columnas y pie fijo.
- El `alt=""` de la foto del carrito y del logo **es la practica correcta**
  (imagen decorativa junto al texto que ya la describe): solo se hizo
  explicito con `aria-hidden`.
- El simulador del panel **si** tiene boton «Probar WhatsApp» (abre wa.me con
  el pedido) y «Copiar pedido».

### 5. Incidente de datos, resuelto

Al correr la suite de pruebas, el runner restauraba `data/clientes.json`
desde una copia vieja (vacia) y **piso las dos historias reales** que el
negocio habia cargado. Se recuperaron completas desde el borrador del
navegador (`BQ_DRAFT_CLIENTES`) y se corrigio el runner: ahora respalda el
archivo **actual** antes de probar y lo restaura tal cual, y omite la prueba
de estado vacio si el archivo tiene historias reales.

### 6. Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` en verde (55 comprobaciones) y las 5 regresiones
  (panel 320, toolbar de productos, simulador, sincronizacion, web).
- Navegador local: los tres modales abren con foco dentro y lo devuelven;
  «Historial de versiones» ya no expulsa ni genera errores de consola;
  indicadores con `aria-label`; problemas en renglones separados; boton de 44 px.

### 7. Estado al cierre

- Todo local: sin commit, sin push, sin publicar y sin tocar GitHub,
  Cloudflare, Worker, DNS, `CNAME`, `_config.yml`, `privacidad.html` ni
  `terminos.html`.
- `data/clientes.json` conserva las 2 historias reales del negocio.
- Assets locales en `?v=db0193c6`.
- **Pendiente de autorizacion expresa para publicar** (commit + push a `main`).


---

## 2026-12-01 · 1/4 · Barra superior del panel ordenada (TODO LOCAL)

### El problema (medido, no supuesto)

A **1000 px** (un ancho de portatil muy comun) la barra no entraba en una
fila y reaccionaba mal:

- `#estado-cuenta` («Modo local (sin publicar)») se aplastaba a **78 px de
  ancho y 59 px de alto** (cuatro renglones de texto dentro de una barra de 60).
- Eso estiraba los botones: «Probar carrito» pasaba a **56 px** y
  «Guardar en esta carpeta» a **58 px** de alto.
- A 1280 y 1400 px no ocurria: por eso el defecto solo aparecia a veces.

En **320 px** la barra ya ocupaba 239 px de alto antes de llegar al contenido.

### Como se arreglo

- **`min-height` en lugar de `height` fija**: si a un ancho intermedio no
  entra todo, la barra crece a dos filas ordenadas en vez de aplastar texto.
- **`.topbar-acciones` envuelve** (`flex-wrap`) y sus hijos ya no se
  estiran (`flex: 0 1 auto`).
- **Dos grupos con separador fino**, sin mover ni un boton:
  *Herramientas del panel* (deshacer, rehacer, versiones, copias, ayuda,
  soporte) y *Publicar y sesion* (probar carrito, publicar, descartar, salir).
  Cada uno con `role="group"` y `aria-label`.
- `.estado-cuenta` con `white-space: nowrap` para que no se parta nunca.

**Todos los IDs, clases, atributos y el orden se conservan**: el JS y las
pruebas siguen encontrando los mismos botones.

### Una regresion que introduje y se corrigio en el momento

Los envoltorios nuevos quedaron con `flex: 0 0 auto` (no se encogen): el
grupo «Publicar y sesion» media 560 px y **desbordaba la pantalla a 320 px**
(`document.scrollWidth` = 574). Se midio, se detecto y se corrigio
(`flex: 0 1 auto; min-width: 0`). Quedo en 320 px exactos.

### Verificacion

| Ancho | Antes | Ahora |
|---|---|---|
| 1000 px | estado-cuenta 78x59, botones de 56-58 px, fila unica rota | barra de 83 px en **2 filas limpias**, botones de 31-39 px, nada aplastado |
| 1280 / 1400 px | 60 px, correcto | 60 px, igual que antes |
| 320 px | 239 px de alto | 225 px, sin desborde horizontal (`scrollWidth` = 320) |

- `node --check` OK; `git diff --check` sin errores.
- Regresiones en verde: `check-clientes.js`, panel 320, toolbar de productos,
  simulador, sincronizacion y web.
- `node tools/actualizar-version.js`: assets en `?v=579c6406`.


---

## 2026-12-01 · Pulido final de la pestaña «Clientes» (TODO LOCAL)

Despues de la revision de cierre y de ordenar la barra superior, quedaban dos
detalle de la pestaña Clientes que se notaban al usarla. Los dos estan
**dentro de `admin/editor-clientes.js`**: no tocan la web publica, ni el
modelo de datos, ni la publicacion, ni el Worker.

### 1. Eliminar usaba el cuadro gris del navegador

El resto del panel confirma con su propio dialogo (`BQConfirmar`: ventana
estilada, con foco y Escape). Clientes seguia usando `window.confirm`, que
sale con el estilo del sistema y no sigue el foco. Ahora usa el mismo
dialogo, con `window.confirm` solo como respaldo si no estuviera cargado.

Verificado: se abre la ventana estilada, el foco entra, el texto es el
correcto y **«Cancelar» deja las 2 historias intactas**.

### 2. El testimonio decia lo mismo tres veces

Titulo del bloque «Testimonio», ayuda del bloque «Opcional. Un texto corto y
aprobado por el cliente» y pista del campo «Si no hay testimonio, se deja
vacio». Se dejo **una sola frase** (la pista del campo) y el bloque queda con
su titulo. Es el mismo criterio de «no pedir la informacion dos veces» que se
aplico al redisenar la ventana.

### Estado

- `node --check` OK; regresiones en verde (clientes, panel 320, toolbar de
  productos, simulador, sincronizacion, web).
- `node tools/actualizar-version.js`: assets en `?v=ff1ea7a4`.
- `data/clientes.json` con las **2 historias reales** del negocio.
- **Nada subido a GitHub**: `origin/main` sigue en `2a1d4c4`, igual que el
  HEAD local. Los 31 archivos modificados son todos locales.
- Publicar sigue pendiente de autorizacion expresa.


---

## 2026-12-02 · 2/4 · Vista previa de /clientes/ en el panel + rediseño minimalista (TODO LOCAL)

Pedido del cliente: que la sección «Nuestros clientes» quede funcionando para
probarla en la version publicada, y que el panel se vea **elegante y
minimalista**, no «generico y de formulario».

### 1. Vista previa real, con el borrador

El panel de Clientes ahora muestra, al lado del editor, **la pagina
/clientes/ tal como va quedando** (con lo que todavía no está publicado).

- Es un iframe propio dentro del panel: **no tocca** la vista previa de la
  portada (`#marco-vista`) ni el rerender general, así que las otras pestañas
  no se enteran de que existe.
- La pagina publica expone una funcion nueva y **aditiva**
  (`window.BQClientesWeb.renderizar(modelo)`, en `js/clientes.js`): si el panel
  no está, la pagina funcionta exactamente igual que antes.
- **Se actualiza en vivo**: escribir el nombre, marcar el consentimiento u
  ocultar una historia se ve al instante en la vista previa. Verificado.

**Un error que encontre y corregi**: el repintado del panel reconstruia todo
el DOM, incluida la columna del iframe, así que la vista previa se destruia a
cada tecla (y la pagina se recargaba entera). Ahora el armado (barra, dos
columnas y vista previa) se hace **una sola vez** y solo se repinta la columna
del editor. Quedo verificado: al ocultar una historia el previo pasa a
«0 historias» y al volver a mostrarla regresa a «1 historia».

### 2. Rediseño minimalista del panel de Clientes

- **Insignias: de tres píldoras de colores a un punto y texto chico.** Antes
  cada ficha mostraba tres pastillas de color (Aprobada / Con consentimiento /
  Se publica) y parecia un semáforo. Ahora son etiquetas discretas con un
  punto de color: verde para lo que está, rojo para lo que falta.
- **Las pistas salen de debajo del campo y van DENTRO, como marcador de
  posición**: una línea menos de texto chico por campo, con la misma ayuda.
- **Menos texto repetido**: la ayuda de «Texto de la página» y la de
  «Historias» se acortaron a una frase cada una.
- **Más aire y jerarquía por tipografía**: nombre más grande y con peso,
  meta en gris, fecha con números tabulares, separadores finos en lugar de
  marcos, y el «Sin foto» como caja punteada limpia (antes era un fondo
  rallado).
- La barra de «Agregar historia» sigue siendo la única acción roja del panel:
  manda ella y nada más compite.

### 3. Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` (55 comprobaciones) y las 5 regresiones en verde.
- Navegador: vista previa en vivo, 2 columnas (editor + previo), sin errores
  de consola; en pantallas angostas la vista previa baja debajo del editor.
- `node tools/actualizar-version.js`: assets en `?v=e2966eb6`.

### 4. Estado

- `data/clientes.json` con las **2 historias reales** del negocio (Juan,
  aprobada, visible, con consentimiento).
- **Nada subido**: `origin/main` sigue en `2a1d4c4`. Todo local.


---

## 2026-12-02 · «Datos del local» reorganizado y minimalista (TODO LOCAL)

Pedido del cliente: la pantalla partida al medio y el formulario largo se
sentian molestos y complicados. Se reorganizó **sin romper nada de lo que ya
andaba**: las pruebas anteriores siguen en verde.

### 1. Ya no se parte la pantalla al medio

Antes el panel y la vista previa se repartían 50/50 en vertical: no se leía
ninguno de los dos bien. Ahora:

- El **formulario ocupa el ancho** (1031 px en pantalla de 1397).
- La **vista previa va al costado**, fija al bajar (366 px).
- En pantallas chicas (<=1180 px) se apilan: formulario arriba, vista previa
  abajo, para que nada quede angosto.

Como la estructura del shell no permitía dos paneles lado a lado, se envuelve
una sola vez al arrancar (`envolverPaneles()`) y la zona sabe en qué pestaña
está (`modo-sitio` / `modo-clientes`). **Las pestañas «Secciones» y
«Clientes» no cambian de comportamiento.**

### 2. El bloque de pedidos se lee de arriba hacia abajo

- **Mensaje inicial y mensaje de cierre, lado a lado** (antes eran dos cajas
  apiladas de ancho completo).
- La vista previa del pedido queda debajo, como una conversación.
- El título pasa a llevar un punto rojo en lugar de un borde rojo de 3 px,
  que era el elemento más agresivo de la pantalla.

### 3. El formulario se ve más limpio

- Títulos de grupo: de rojo mayúscula a **punto + texto gris oscuro**.
- Campos: **44 px de alto** (cómodo para el dedo), bordes suaves, radio 11.
- Listas (ítems del menú, por ejemplo): filas blancas limpias en lugar de
  cajas grises.
- Todo acotado a `#form-datos` a propósito: **el modal de producto y el
  armador de secciones no se tocan**.

### 4. Dos desbordes que encontré y corregí (míos)

- Mi aumento de relleno sumaba 16 px y **los campos se salían a 320 px**.
  Medido, detectado y corregido con un relleno menor en pantallas chicas.
- Quedaban 4 px: la causa real es un comportamiento clásico de los
  `<fieldset>`, que no se encogen (su mínimo es el contenido más ancho).
  Con `min-width: 0` en el grupo, **a 320 px no se sale ningún campo**
  (verificado campo por campo). Este desborde ya existía antes de mis cambios.

### 5. Verificacion

| Medida | Resultado |
|---|---|
| Formulario / vista previa (1397 px) | 1031 px + 366 px, lado a lado |
| Vista previa al bajar | fija al costado |
| 390 px | apilado, sin campos fuera |
| 320 px | apilado, **0 campos fuera** |
| Consola | 0 errores |

- `check-clientes.js` y las 5 regresiones en verde.
- `node tools/actualizar-version.js`: assets en `?v=dd50ae5b`.
- **Nada subido a GitHub**: `origin/main` sigue en `2a1d4c4`.


---

## 2026-12-03 · Dos arreglos pedidos por el cliente (TODO LOCAL, sin subir)

### 1. La vista previa del panel abria el visor de historias

**Sintoma:** en la pestana «Clientes», al tocar la vista previa aparecia una
sombra negra que se desplegaba y se borraba al tocarla. Parecia un error.

**Causa:** el previo muestra la pagina real de /clientes/ dentro de un iframe.
Al hacer clic en una historia se abria el **visor** dentro del iframe, y su
fondo oscuro a pantalla completa es esa «sombra». Se comprobo: el `body` del
iframe quedaba con la clase `modal-abierto`.

**Arreglo:** la vista previa queda **de solo lectura** con `body.inert = true`
dentro del iframe. Nada se abre ni navega, y **la rueda sigue desplazando** el
contenido (verificado: `scrollY` pasa de 0 a 534).

Verificado con clic real: `visorAbierto: false`. La nota del panel ahora dice
«Es para mirar: para interactuar, abri /clientes/».

### 2. El boton de WhatsApp mostraba el numero

En /clientes/ el boton rojo decia «+54 9 387 457-8676» porque se le ponia como
texto el campo `whatsappDisplay`. Parecia un telefono, no una accion.

**Arreglo:** el texto visible es **«WhatsApp»** y el numero pasa al nombre
accesible (`aria-label`). El enlace a `wa.me` **no se toca**: sigue igual.
Se ve en la pagina publica y en el previo del panel, porque es la misma pagina.

### Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` y las 5 regresiones en verde.
- Navegador: clic real dentro del previo (no abre nada), rueda (desplaza),
  boton de WhatsApp con texto «WhatsApp», numero en `aria-label`, enlace
  intacto.
- `node tools/actualizar-version.js`: assets en `?v=ad3b9923`.

### Estado

- **Sin subir a GitHub**: `origin/main` sigue en `2a1d4c4`. Todo local,
  a la espera de la autorizacion para publicar.
- Lo que falta pedir autorizacion: commit + push a `main` (repo, pagina y
  documentacion), y despues configurar Cloudflare.


---

## 2026-12-03 · Clientes: fichas más cortas y vista previa equilibrada (TODO LOCAL)

Pedido del cliente: las fichas de las historias eran muy largas y la vista
previa quedaba arrinconada al costado. Se midió antes de cambiar.

### Lo que se midió (antes)

- Ficha: **117 px de alto**, con tres renglones de texto apilados
  (nombre 25 + mascota 20 + fecha 18) más insignias y acciones.
- Columnas: lista **958 px** por vista previa **372 px**. La previa era más
  alta que todo el contenido de la lista (625 vs 374), así que dominaba y
  parecía un adorno pegado al borde.

### Lo que se cambió

1. **Mascota, tipo y fecha en UNA sola línea** (`.cl-tarjeta-meta`):
   tres renglones pasaron a dos.
2. **Foto más compacta**: de 74x93 a **60x75**, que es lo que mandaba la
   altura de la ficha.
3. **Columnas equilibradas**: `1fr / 1fr` en lugar de una lista estirada al
   ancho con una previa angosta. Ahora son **dos paneles de verdad del mismo
   tamaño** y la vista previa deja de estar arrinconada.

### Resultado medido (después)

| Medida | Antes | Después |
|---|---|---|
| Alto de la ficha | 117 px | **99 px** |
| Líneas de texto | 3 | **2** |
| Columna lista / previa | 958 / 372 px | **670 / 670 px** |
| Desborde horizontal | — | ninguno |
| Errores de consola | — | 0 |

En pantallas chicas (390 y 320 px) se apilan y **ningún elemento se sale** de
la pantalla.

### Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` y las 5 regresiones en verde.
- `node tools/actualizar-version.js`: assets en `?v=1733dc56`.
- `data/clientes.json` con las **2 historias reales** del negocio.

### Estado

- **Sin subir a GitHub**: `origin/main` sigue en `2a1d4c4`. Todo local.


---

## 2026-12-03 · Cargar una historia, mucho mas agil (TODO LOCAL)

Pedido del cliente: al agregar una historia desde el panel habia demasiados
requisitos y demasiados campos de golpe. Se simplifico en cuatro movimientos.

### 1. Una historia nueva nace aprobada y visible

Antes arrancaba en "pendiente" y oculta, asi que habia que acordarse de cambiar
tres cosas mas antes de publicar. Ahora nace lista: **el unico requisito que
sigue siendo una decision explicita es el consentimiento**, que arranca apagado
a proposito.

### 2. La ventana muestra solo lo necesario

Antes se abrian cinco bloques con ~12 campos. Ahora se ven **tres**:

- **Foto** (con su texto alternativo al lado)
- **La historia** (nombre, mascota, tipo, fecha)
- **Publicacion** (el permiso para publicar)

Y todo lo secundario —testimonio, productos que compro, donde aparece y el
estado— quedo dentro de un plegable **"Mas opciones"**, cerrado al abrir.

### 3. Un solo boton: "Publicar historia"

El boton principal de la ventana ya no es "Listo". **"Publicar historia"**
completa sola lo que el negocio no tendria por que saber (aprobada y visible) y
cierra. Si todavia falta la foto, el nombre o el permiso, **no cierra**: el pie
de la ventana ya dice que es, y ademas sale un aviso.

### 4. Verificado de punta a punta

| Paso | Resultado |
|---|---|
| Abrir "Agregar historia" | Se ven 3 bloques, el plegable cerrado, primer casillero = permiso |
| Clic en "Publicar historia" sin nada | **No cierra**. Aviso: "Falta 4 cosas para publicar: ..." |
| Cargar nombre + marcar permiso | El pie pasa a "Falta la foto. Falta el texto alternativo." |
| Elegir la foto | El pie pasa a "Esta historia se va a publicar en la web." |
| Clic en "Publicar historia" | **Cierra**, avisa "Historia publicada" y la vista previa la muestra al instante |

Sin errores de consola en ningun paso.

### Una regresion que encontre y corregi

Mover los casilleros hizo que el primero del modal dejara de ser el permiso
(paso a ser "Visible en la web"), y la prueba de regresion lo detecto. Se
corrigio moviendo el plegable al final del cuerpo de la ventana.

### Incidente de disco, resuelto

Unos comandos mios con error de tipeo generaron salidas gigantes y llenaron el
disco. Justo en ese momento la suite de pruebas restauraba `data/clientes.json`
y el archivo quedo vacio. **Se recuperaron las dos historias reales** (Juan y el
borrador) desde el contenido verificado durante la sesion, y se liberaron 37 GB.
No se perdio informacion del negocio.

### Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` y las 5 regresiones en verde.
- `node tools/actualizar-version.js`: assets en `?v=66edad69`.

### Estado

- `data/clientes.json` con las **2 historias reales** del negocio.
- **Sin subir a GitHub**: `origin/main` sigue en `2a1d4c4`. Todo local.


---

## 2026-12-03 · El permiso, solo la casilla + la ficha nueva se ve (TODO LOCAL)

Dos cosas que pidió el cliente al probar la pestaña «Clientes».

### 1. «Dónde se pidió el consentimiento» estaba de más

Con marcar la casilla alcanza. Se sacaron del camino principal los dos campos
que acompañaban al permiso:

- La **casilla** queda sola, con el detalle *"Al marcarla se guarda la fecha.
  Nada más."*
- **Fecha del consentimiento** y **Dónde se pidió el consentimiento** pasaron a
  «Más opciones», para el que quiera dejar el registro.

Verificado: el bloque del permiso tiene **0 campos y 1 casilla**.

### 2. La historia nueva no se veía

**No es que no se agregara**: se suma **al final** de la trayectoria (la más
nueva abajo, igual que la web), así que quedaba pegada al borde inferior y
tapada por el modal de edición. Medido: la ficha nueva aparecía en el píxel
705 de 841.

**Arreglo:** al crear la historia, el panel la trae a la vista y la marca un
instante con un borde rojo suave (2,4 s). Verificado: el panel se desplaza
solo (`scrollTop` 138) y la ficha queda **completa dentro de la pantalla** con
el borde rojo puesto.

### Sobre los datos

Durante estas pruebas el negocio cargó y guardó su propia historia
(**Humberto**, con su foto y su permiso). `data/clientes.json` quedó con las
**dos historias reales** (Juan y Humberto). No se modificó su contenido.

### Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` y las 5 regresiones en verde.
- Navegador: permiso con 0 campos y 1 casilla; ficha nueva marcada y a la
  vista; sin errores de consola.
- `node tools/actualizar-version.js`: assets en `?v=c6747e13`.

### Estado

- **Sin subir a GitHub**: `origin/main` sigue en `2a1d4c4`. Todo local.


---

## 2026-12-03 · La paginación del catálogo ya no vuelve a la página 1 (TODO LOCAL)

### El bug que encontró el cliente

Editando desde la **vista previa** (donde se puede quitar un producto con la X
de la esquina): si estabas en la **página 2 o 3** del catálogo y quitabas un
producto, la vista se repintaba y **volvía a la página 1**. Muy molesto si
hay que quitar varios productos seguidos.

### La causa

Cada vez que se repinta la vista previa, `js/main.js` vuelve a armar la
paginación desde cero, y arrancaba con `var pagina = 1`. La variable vivía
dentro de `setupProductPagination()", así que se perdía en cada repintado.

### El arreglo

La página elegida se guarda **fuera** de esa función (`paginaRecordada`), de
modo que sobrevive a los repintados:

- Al montar, arranca donde había quedado, no en la 1.
- Al cambiar de página, se anota.
- Si quedaron menos productos y la página guarda ya no existe, se ajusta
  (no queda «Página 3 de 1»).

### Verificado

| Situación | Antes | Ahora |
|---|---|---|
| Página 2 → repintar la vista | volvía a la 1 | **sigue en la 2** |
| Quitar un producto con la X | volvía a la 1 | **sigue donde estaba** |

Sin errores de consola.

### También: precio del carrito más limpio

El precio se veía grande y genérico. Se ajustó la tipografía:

- **Precio de cada producto**: 0,8 rem, peso 600, cifras de ancho fijo; el
  «Precio a consultar» queda en cursiva discreta.
- **Total**: de `clamp(1,9rem, 8vw, 2,2rem)` (hasta 35 px) a
  `clamp(1,45rem, 6vw, 1,7rem)`, y en móvil a 1,9 rem en lugar de 2,25 rem.
  Manda sin gritar dentro de un panel lateral.

### Nota sobre las pruebas

Dos pruebas mías esperaban **11 productos fijos** y fallaban porque el
catálogo ahora tiene **7** (el negocio quitó sus productos de prueba). Se
corrigieron para que lean el número real del catálogo: así no fallan cada vez
que se agrega o se quita un producto.

### Verificacion

- `node --check` OK; `git diff --check` sin errores.
- `check-clientes.js` y las 5 regresiones en verde.
- Navegador: página 2 se mantiene al repintar y al quitar productos con la X.
- `data/pagina.json" sin modificar (7 productos, los que dejaste).

---

## 2026-12-04 · Navegación de «Clientes» + /clientes/ rediseñado (TODO LOCAL)

Dos cosas que pidió el cliente.

### 1. El botón «Clientes» del menú ahora baja a la franja de la portada

Antes llevaba a /clientes/ (otra página). El cliente no quería eso: el botón
de la barra tiene que **desplazarse a la sección** y recién el botón
**«Ver todas las historias →»** entra a la otra página.

- data/sitio.json: el ítem del menú pasó de ancla "/clientes/" a ancla "#clientes".
- La franja de la portada ya tiene id="clientes", así que el enlace funciona
  y además ahora entra en el **scroll-spy** (antes no, porque no era un ancla).
- El botón de la franja (clientes-mini-cta) sigue apuntando a /clientes/.

Verificado: clic en «Clientes» → la página baja 3339 px, la franja queda visible
y el menú la marca como activa; el botón sigue llevando a la subpágina.

### 2. /clientes/ dejó de verse cuadrado

El cliente lo sentía "cuadrado" y quería un camino de verdad. Se rediseñó con
animaciones, sin tocar el HTML ni los nombres de clase:

- **Tarjetas de verdad**: cada historia va en una tarjeta blanca (radio 18,
  borde fino, sombra suave). Antes la foto y el texto iban sueltos sobre el
  fondo y se leía como una lista plana.
- **El camino alterna**: en las historias pares la foto va a la derecha y el
  texto a la izquierda. Se lee como un recorrido, no como una lista.
- **La línea se dibuja al bajar**: el eje crece de arriba hacia abajo mientras
  se recorre (--cl-camino, medido con requestAnimationFrame). Sin
  JavaScript o con movimiento reducido queda dibujado completo.
- **Los nodos aparecen con rebote** y sueltan un anillo que se expande una
  sola vez (no queda pulsando).
- **Entrada escalonada**: la foto entra desde su lado y el texto desde el
  otro, con un leve desfase.

Todo respeta prefers-reduced-motion.

### Verificación

- check-clientes.js (55 comprobaciones) y las 5 regresiones en verde.
- Navegador: clic en «Clientes» baja a la franja y la marca activa; botón
  «Ver todas las historias →» lleva a la subpágina; tarjetas blancas con
  radio 18; las pares alternan foto/texto; camino de 2 px; nodo de 11 px.
- Sin errores de consola.

### Estado

- data/clientes.json con las **4 historias reales** del negocio
  (Nicolas, Facundo, Mauro Mansilla, Guemes).
- **Nada subido a GitHub**: origin/main sigue en 2a1d4c4.

---

## 2026-12-04 · QA completo + revision de seguridad antes de publicar (TODO LOCAL)

Pedido del cliente: usar las skills nuevas para auditar y decidir que conviene
hacer, y dejar la documentacion al dia. Se usaron **web-qa-testing** (QA
completo, no smoke) y **web-security-audit** (revision focalizada).

### 1. Lo que se ejecuto

Automatizaciones existentes, todas en verde:

| Suite | Resultado |
|---|---|
| check-clientes.js (~55 checks) | CLIENTES OK |
| check-clientes-vacio.js | CLIENTES VACIO OK (se omite si hay historias reales) |
| check-panel-320.js | PANEL 320 PX OK |
| check-panel-productos-toolbar.js | PANEL PRODUCTOS OK |
| check-simulador-carrito.js | SIMULADOR CARRITO OK |
| check-simulador-sincronizacion.js | SINCRONIZACION DEL SIMULADOR OK |
| check-web-regresion.js | WEB REGRESION OK |

Recorridos manuales en el navegador: navegacion de la portada, menu «Clientes»
(baja a la franja), boton «Ver todas las historias» (subpágina), buscador,
filtros, carrito completo con estado vacio, deep link /clientes/, modales del
panel con foco y Escape.

Responsive medido con Edge headless a 1440 / 1280 / 768 / 390 / 360 px:
**sin scroll horizontal en ninguno**, en portada y en /clientes/.

Consola y red: **0 errores de consola y 0 requests fallidos** en portada,
/clientes/ y panel.

### 2. Lo que esta bien (para no volver a revisarlo)

- Un solo h1 por pagina y jerarquia de encabezados sin saltos.
- Imagenes con alt; botones e inputs con nombre accesible (el buscador tiene
  aria-label).
- Modales: role=dialog, aria-modal, aria-labelledby, foco dentro al abrir y
  Escape cierra.
- prefers-reduced-motion respetado en /clientes/ (con movimiento reducido las
  transiciones se apagan y el camino queda dibujado).
- CSP estricta en las tres paginas: sin unsafe-inline ni unsafe-eval en
  scripts; object-src none; base-uri self.
- Sin secretos en el repo ni en los bundles publicos; el token de sesion vive
  en sessionStorage.
- XSS: escapado de todo el texto de los JSON, hrefSeguro() para enlaces y
  rechazo de svg en la subida local.
- Servidor local: path traversal bloqueado, CSRF mitigado por origen +
  content-type, limites de tamano, X-Content-Type-Options nosniff.

### 3. Hallazgos (priorizados)

| # | Prioridad | Hallazgo | Que hacer |
|---|---|---|---|
| Q1 | P2 mejora | A <=768 px el menu off-canvas queda visible (visibility: visible) aunque este desplazado fuera de pantalla: sus enlaces son enfocables sin verse | Poner visibility: hidden al cerrar y visible al abrir. No hay scroll horizontal, asi que no es un defecto visual: es de accesibilidad |
| Q2 | P3 pulido | sitemap.xml no incluye /clientes/ | Agregar la entrada al publicar |
| S1 | P2 medio | El login del Worker no tiene limite de intentos | Regla de rate limiting en el borde de Cloudflare (3 fallos por IP en 10 min -> 3 min). Es configuracion, no toca el repo |

### 4. Documentacion actualizada

- guias/ESTADO-ACTUAL.md: cabecera al 2026-12-04, seccion 9.1 (QA completo) y
  9.2 (seguridad) nuevas, fila del estado local actualizada.
- BITACORA.md: esta entrada.

### 5. Estado

- Todo local: origin/main sigue en 2a1d4c4, sin commit y sin push.
- data/clientes.json con las 4 historias reales del negocio.
- Assets locales en ?v=925ade14; la publicacion vigente sigue en ?v=3a9f2dd7.

---

## 2026-12-04 · /clientes/ rediseñado como camino horizontal + halazgos corregidos (TODO LOCAL)

Pedido del cliente: la pägina se veia "muy blanca y con mucho espacio
ariba", las tarjetas le parecian genericas y cuadradas, y queria que el
recorrido fuera hacia la derecha en vez de hacia abajo. Tambien pidio
corregir los hallazgos de la auditoria anterior.

### 1. Correcciones de los hallazgos

| # | Antes | Ahora |
|---|---|---|
| Q1 | A <=768 px el panel lateral del menu quedaba desplegado fuera de pantalla pero visible: sus enlaces eran enfocables con el teclado sin verse | `visibility: hidden` al cerrar / `visible` al abrir, con `visibility` dentro de la misma transicion (la animacion de salida no se corta). Ademas se pone `inert` desde js/main.js, asi tampoco lo anuncian los lectores de pantalla. Solo en el corte movil: arriba de 860 px el mismo <nav> es la barra normal del escritorio |
| Q2 | sitemap.xml no incluia /clientes/ | Se agrego la entrada con lastmod 2026-12-04. El lastmod del indice tambien se actualizo |
| S1 | Sin limite de intentos en el login | Lo resuelve el cliente con una regla de rate limiting en el borde de Cloudflare (configuracion, no toca el repo) |

Verificado Q1 a 390 px: cerrado -> visibility hidden + inert; abierto ->
visible, sin inert, enlaces enfocables y dentro de la pantalla; Escape
cierra y vuelve a bloquearlo. Sin scroll horizontal.

### 2. /clientes/ de lista vertical a camino horizontal

**La banda de arriba (el "muy blanco").** El hero tenia hasta 104 px de
padding y venia seguido de otra franja con la cabecera de seccion: tres
bloques de aire antes de la primera historia. Ahora es una sola banda
compacta con degradado suave, y el espacio se lena con un sello real
("Desde " + el año de la historia mas antigua, calculado de los datos).

**Una pista, no un fondo.** El carril va sobre una banda teñida y
redondeada que hace de suelo. Las tarjetas blancas antes flotaban sobre
el fondo liso y por eso la pagina se leia blanca.

**El recorrido va a la derecha.** Carril nativo con `scroll-snap`: se
desliza con el dedo en el celu, y en la compu con arrastre o con la rueda
(la rueda solo maneja el carril mientras le quede recorrido; al legar al
final se la devuelve a la pagina, no se pelean). Cada giro de rueda o cada
flecha avanza una estacion.

**Las tarjetas dejan de verse genéricas.** Cuatro gestos:
- la foto va en arco (arriba redondo, abajo recto) y es apaisada, que es
  como son las fotos reales: una vertical las recortaba por los costados;
- radios desiguales en la tarjeta (26px arriba / 8px abajo en diagonal);
- un numeral de estacion enorme y apenas insinuado atras del texto;
- las tarjetas alternan un escalon arriba y abajo sobre la linea, asi el
  carril tiene ritmo y no es una fila de cajas iguales.

**El camino se ve de verdad.** Va en una franja por debajo de todas las
tarjetas (por el medio las tapaba y solo se veia en los huecos de 30 px).
Son dos lineas: la base gris marca el recorrido entero y la roja dibuja la
parte ya recorrida. Los nodos caen en el hueco entre tarjetas, sobre la
linea, y la estacion por la que va el recorrido se enciende.

**Interactividad.** Teclado (flechas, Inicio/Fin), arrastre con el mouse
(y si se arrastra de verdad, el clic que suelta no abre la historia),
rueda con salida en los bordes, y ademas toda la tarjeta abre la
historia, no solo la foto.

### 3. Errores que aparecieron y se corregieron durante la implementacion

- **Con tarjetas de 330 px el anclado no funcionaba**: el carril tenia 344 px
  de recorrido para 3 saltos de 360 px, asi que solo existian dos
  posiciones posibles. Con tarjetas de 460 px cada historia tiene su propio
  alto en el camino.
- **Los nodos no coincidian con la linea**: la formula asumia que el hito
  legaba hasta el borde inferior del contenido, pero media solo la tarjeta
  (y las pares bajaban 32 px mas). Se agrego `align-self: stretch` para que
  el hito ocupe todo el alto del carril.
- **Las fotos de las tarjetas de la derecha no cargaban**: con
  `loading="lazy"` y un carril horizontal quedan fuera de pantalla y no
  cargaban hasta descubrirlas. Se quito la carga diferida: el contenido de
  la pagina son justamente esas fotos.
- **La marca de dia quedaba tapada en el celu** por la tarjeta que sube:
  se separa por el escalon mas un margen.
- **El texto de ayuda media 342 px** y no entraba a 320 px: se oculta en
  pantallas angostas.

### 4. Pruebas

- check-clientes.js: en verde. Se ajusto UNA asercion, la de desbordes:
  antes pedia que ningun elemento de `.cl-trayectoria *` estuviera fuera de
  la pantalla, y un carril horizontal por definicion tiene tarjetas a la
  derecha. Ahora comprueba que la pägina no tenga scroll horizontal y que
  el contenedor del caril entre en pantalla.
- Las 5 regresiones en verde.
- Responsive 1440 / 1280 / 1024 / 768 / 390 / 360 / 320: sin scroll
  horizontal de la pagina en ninguno.
- Movimiento reducido: el camino queda dibujado completo, la barra de
  progreso se oculta, y el caril sigue funcionando (la estacion activa
  sigueactualizandose).
- 0 errores de consola en portada, /clientes/ y panel.

### 5. Estado

- data/clientes.json con las 4 historias reales del negocio, intactas.
- Nada subido a GitHub: origin/main sigue en 2a1d4c4.
- La vista previa del panel (BQClientesWeb.renderizar) funciona con el
  carril nuevo: muestra todo ya visible y el camino dibujado completo.

---

## 2026-12-07 · Incidente del login del panel publicado: token de publicacion

### 1. Sintoma y causa (verificado en solo lectura)

- El cliente veia "La sesion vencio o el token no es valido. Volvé a iniciar
  sesion." al entrar al panel publicado y pregunto si la contrasena habia
  cambiado.
- El usuario real del panel es `Admin` (A mayuscula): con `admin` el Worker
  responde 401.
- Login contra el Worker publicado (`sveltia-cms-auth.nicotips27.workers.dev`):
  **302**, o sea las credenciales del cliente seguian siendo validas.
  **La contrasena NO cambio.**
- El token que entrega el Worker (secreto `GITHUB_TOKEN`) era rechazado por
  GitHub con **401** en `/user`, `/repos/...` y `/contents/...`: el secreto
  estaba vencido o revocado.
- El Worker publicado es la version parcheada: credenciales incorrectas →
  401 con el formulario y el mensaje "Usuario o contrasena incorrectos.
  Probá de nuevo."
- El sitio publicado nunca estuvo afectado: `main` = `2a1d4c4`,
  `/clientes/` en vivo = 404 (el rediseño de Clientes sigue sin publicar).
- El token disponible en esta maquina (`gh`, cuenta `valentinassilva277-oss`)
  tiene solo lectura sobre el repo de la empresa: no servia para publicar.

### 2. Segunda parte: entraba pero no publicaba (403)

- Tras renovar el secreto, el login funciono pero "Publicar" devolvia
  **403**. Causa: el PAT fine-grained tenia lectura y no escritura.
- Verificado con una sonda que no puede escribir (sha invalido a proposito):
  GitHub respondia `403 Resource not accessible by personal access token`.
- Como el repo es publico, cualquier token puede leer los archivos: por eso
  el panel cargaba y solo fallaba al guardar.
- Solucion: el CEO ajusto los permisos del PAT (Contents: Read and write).
- Verificacion final: login → 302, sonda de escritura → **409**
  ("does not match 0000...", o sea tiene permiso y solo falla el sha de
  prueba).

### 3. Resolucion y estado

- La llave de publicacion pertenece a la cuenta **Estalingradocorp** (tipo
  `User`, la cuenta de la empresa), no a una personal.
- El 2026-12-07 el panel publico de nuevo: commit `f3f3f8a` "Editor visual:
  actualizar secciones de la portada", que solo toca `data/pagina.json`.
- El codigo publicado no se movio (`editor.js`, `styles.css`, `main.js`
  siguen en `?v=1cbf82d2`) y `/clientes/` sigue en 404.
- Nada del trabajo local se publico: sigue todo en el working tree.

### 4. Pendientes que deja el incidente

- **Rotacion del PAT**: pedir la fecha de vencimiento y agendarla (los
  tokens fine-grained expiran).
- **S1 (rate limiting)**: sigue sin configurar; la regla va en el borde de
  Cloudflare (3 intentos fallidos por IP en 10 min → 3 min de bloqueo). Es
  configuracion, no toca el repo.
- **Mensaje del panel**: "La sesion vencio" confunde dos causas distintas
  (caduco la sesion del navegador vs. el token de publicacion del servidor
  no sirve). Se puede separar en una tanda autorizada.

## 2026-12-08 · Etapa 0 del recorrido vertical de Clientes: Git al dia y propuesta de reconciliacion

- Enfoque aprobado: camino vertical organico en zigzag con SVG y curvas
  Bezier, renderizador de tarjeta compartido, mini-recorrido en portada y
  desarrollo publico primero. Se conservan las funcionalidades existentes y
  no se toca otra seccion del sitio.
- Ajuste tecnico pedido por el usuario: el SVG usa dimensiones calculadas
  del contenido real (no un viewBox fijo), la geometria se mide desde las
  tarjetas renderizadas y se recalcula cuando cambian dimensiones, imagenes
  o fuentes, y el recorrido soporta cantidades variables de historias sin
  posiciones individuales programadas.
- `git fetch origin`: el remoto avanzo `2a1d4c4` → `f3f3f8a` (publicacion
  del panel que solo toca `data/pagina.json`).
- Reconciliacion propuesta para `data/pagina.json`, **NO aplicada todavia**:
  conservar la edicion publicada del cliente y re-aplicar encima solo los
  cambios locales. Detalle en la seccion 9.4 de `guias/ESTADO-ACTUAL.md`.
- Diseno tecnico y contrato de pruebas nuevo del recorrido:
  `guias/RECORRIDO-CLIENTES.md`.
- Nada publicado: 37 archivos locales modificados/nuevos, sin commit y sin
  push. `origin/main` = `f3f3f8a`; `/clientes/` sigue sin publicar.

## 2026-12-09 · Recorrido vertical de Clientes implementado en local (sin publicar)

- Tres modulos nuevos: `js/cliente-tarjeta.js` (tarjeta compartida con la
  portada y el panel), `js/cliente-senda.js` (medicion, curva Catmull-Rom a
  Bezier, trazo progresivo, recalculo) y `js/clientes-portada.js` (mini en la
  home, re-montaje tras re-render y clic a `/clientes/`). `js/clientes.js`
  conserva datos, reglas de publicacion, visor y `BQClientesWeb`.
- El SVG escribe su `viewBox` con las dimensiones medidas del contenedor en
  cada recalculo; las anclas se miden del bloque de la foto
  (`.cl-estacion-media`), asi que sirve para 2, 4, 10 o 20 historias sin
  posiciones programadas.
- Estetica: impares con foto en arco (max. 320 px), pares en disco con el texto
  al costado. Se quito el disco de fecha porque tapaba la foto: la fecha queda
  en la linea de datos. Un solo acento, sin animaciones permanentes.
- Portada: la franja es un mini recorrido con la misma tarjeta y motor;
  `index.html` carga `css/clientes.css` y los modulos compartidos;
  `tools/actualizar-version.js` incluye los tres assets nuevos.
- Cuatro fallos encontrados y corregidos durante la verificacion:
  1. Los nodos quedaban corridos hasta 18 px por el `transform` de la entrada:
     la medicion ahora descuenta la traslacion del estilo computado.
  2. Un salto brusco de scroll podia dejar una estacion invisible: lo que ya
     paso la linea de lectura se revela siempre.
  3. El final del trazo nunca se dibujaba: con el final de la seccion a la
     vista, el camino queda completo.
  4. En el mini, la especificidad de las reglas base ganaba y aplastaba la
     tarjeta contra el canal: selectores del mini igualados a los de
     `:nth-child`.
- Verificado en el navegador local: nodos con desviacion 0, trazo al 100 % al
  final, 0 errores de consola, sin desborde horizontal a 320 y 768 px, y la
  franja de la portada con sus enlaces a `/clientes/`.
- Documentacion compactada y actualizada: `guias/RECORRIDO-CLIENTES.md` (ahora
  describe lo implementado, con el QA hecho y el pendiente) y
  `guias/ESTADO-ACTUAL.md` seccion 9.5.
- Pendiente: resto del QA, panel y ficha individual, y la reconciliacion de
  `data/pagina.json` (sigue sin aplicar). **Nada publicado.**

## 2026-12-10 · Documentacion detallada de Clientes + tanda 1 del inicio (TODO LOCAL)

- Se reviso el inicio con criterio de pagina profesional y se discutio con el
  usuario. Decisiones aprobadas: **quitar el efecto de escritura del titulo** y
  **llevar el boton secundario a productos**. Tipografia fina, autoplay y
  encuadre del carrusel quedan para tandas siguientes.
- Lo que se confirmo que ya estaba bien y no se toco: estructura 45/55 del
  hero, Playfair + Inter, preload con srcset/sizes, carrusel con teclado,
  swipe, pausa con pestaña oculta y reduced-motion, y el CTA de WhatsApp.
- **Typewriter eliminado** (`js/main.js`): `setupIntro()` ahora solo dispara la
  cascada de entrada. Se borraron el caret, la reescritura letra por letra, el
  watchdog de 6 s y la referencia a `is-typed` en `BQPreview`. En
  `js/render.js` se quito `data-type` del H1 y en `css/styles.css` el
  `min-height: 1.1em` del titulo y las reglas del cursor.
  Motivo: el efecto retrasaba la lectura del mensaje principal y hacia crecer
  el alto del H1, moviendo subtitulo, botones y carrusel durante la escritura.
- **Datos del local en el hero: probado y retirado.** Se agrego `.hero-datos`
  bajo los botones con `negocio.address` y `negocio.hours` de
  `data/sitio.json`, pero el usuario pidio volver atras: la direccion y el
  horario repetidos bajo el titulo no se ven profesionales y esos datos ya
  estan en Contacto. Se eliminaron el bloque, `buildHeroDatos()` y sus estilos
  (`.hero-datos`, `.hero-dato`).
- **Dots del carrusel**: `.carousel-dot::after { inset: -10px }` unificado para
  todos los dispositivos → area real de **27 x 27 px**, mas `:focus-visible`.
  Correccion honesta del analisis: el area ampliada **ya existia** en pantallas
  tactiles (`inset: -12px` dentro de `@media (hover: none)`); el cambio la
  unifica y ajusta el valor porque el ::after se mide desde el padding box del
  boton (hay que descontar el borde de 1 px por lado).
- **Textos del hero** (`data/pagina.json`), corregidos tras el feedback:
  eyebrow `Tienda para mascotas` (no «de mascotas en Salta»); subtitulo
  restaurado al texto publicado (alimento, accesorios y cuidado para
  acompanarlos todos los dias, con atencion cercana en el local), sin barrio
  ni WhatsApp; secundario `Ver productos` → `#productos`.
- Verificado en el navegador local: titulo completo desde el primer momento y
  alto estable entre mediciones separadas (**198 px, 3 lineas**); ya no crece
  mientras se escribe. El unico movimiento que queda es la cascada de entrada,
  que es intencional.
  Eyebrow, subtitulo y `#productos`
  correctos, **sin bloque de datos bajo el titulo**, dots de 27 x 27 px,
  **0 errores de consola en la portada y en el panel**, sin scroll horizontal
  y con el mini de clientes OK.
- Documentacion: `guias/RECORRIDO-CLIENTES.md` reescrita como **guia tecnica
  completa** (API de `BQTarjetaCliente` y `BQSendaCliente`, DOM de la estacion,
  geometria paso a paso, eventos de recalculo, CSS y especificidad, los 5
  fallos corregidos y el QA con valores medidos); `guias/ESTADO-ACTUAL.md`
  amplia la seccion 9.5 y suma la 9.6 con esta tanda. La propuesta de
  reconciliacion de `data/pagina.json` quedo actualizada con los textos nuevos
  y **sigue sin aplicarse**.
- **Nada publicado: sin commit, sin push, sin deploy.**

## 2026-12-12 · Panel «Editar → Productos» mas minimalista (TODO LOCAL)

- Pedido: en admin → Productos → Editar, las etiquetas del catalogo se veian
  complicadas y sus tarjetas demasiado largas; mismo problema en los demas
  bloques del apartado. Alcance: resumen «Tu catalogo», «Filtros y busqueda» y
  «Etiquetas del catalogo». **No se toco la estructura de las fichas de
  productos** ni el modal de producto individual: el usuario quiere ver antes
  como queda el resto.
- Causas medidas del largo excesivo: los 3 botones de accion reservaban **68 px
  fijos** por etiqueta aunque estuvieran ocultos, y el ancho del input se
  calculaba con el atributo `size` (deja espacio vacio a la derecha del texto).
- `admin/editor.css`: resumen sin degradado ni sombra y con los 5 indicadores en
  **una linea de datos** con numeros tabulares (DOM y clases `.es-*` intactos);
  ajustes con los checkboxes en linea, sin tarjeta, y el texto del boton con
  `max-width: 460px`; etiquetas como chips de 32 px sin badge gris, con el uso
  como numero gris y las acciones **superpuestas** al hover/foco (en flujo y
  siempre visibles en pantallas tactiles). Mismo padding y mismo titulo en los
  tres bloques. En celular los chips se envuelven en vez de ocupar todo el ancho.
- `admin/editor-form.js` (solo presentacion, mismos handlers): `botonMiniIcono()`
  con iconos SVG para subir/bajar/quitar (`botonMini()` sigue igual en el resto
  del panel); `marcarUsoCategoria()` deja el uso como numero con el texto
  completo en `title` y `aria-label`; el ancho del input se mide del texto real
  con canvas (fallback al metodo anterior) y se re-mide con
  `document.fonts.ready`. Textos de ayuda mas cortos.
- Medido antes → despues (misma ventana, contenedor de 585 px): etiquetas de
  **268–357 px a 96–171 px**; filas de las 9 etiquetas **5 → 2**; alto del bloque
  **317 → 239 px**; resumen de 105 px.
- Verificado sin guardar: renombrar actualiza las insignias de las fichas en vivo
  (y se restauro), subir/bajar reordena (y se restauro), agregar etiqueta, quitar
  con Aceptar la elimina y con Cancelar la conserva; usos e indicadores intactos;
  hover con acciones dentro del chip; **0 errores de consola**, sin desborde.
  Las 9 etiquetas quedaron con sus nombres y orden originales.
- Detector de diseno: 5 advertencias **preexistentes** de franja lateral
  (`admin/editor.css` lineas 305, 444 y 823–825), fuera de alcance. Tambien queda
  anotado el solapamiento del nombre de seccion con sus iconos en la barra
  lateral, anterior a este cambio.
- Respaldo previo de los dos archivos en `Temp\opencode\respaldo-panel-productos`.
- **Nada publicado: sin commit, sin push, sin deploy.**

## 2026-12-14 · Etiquetas del panel: edicion sin obstructedor y boton «Ordenar» (TODO LOCAL)

- Pedido: en admin → Productos → Editar, al **editar el nombre** de una etiqueta los botones de
  subir/bajar tapaban el texto (quedaba sitio para escribir «un caracter») y el orden manual era
  incomodo. Se decide **retirar ↑ ↓ de las tarjetas** y llevar el orden a un **boton «Ordenar»** en
  la cabecera del bloque. No se toco ninguna otra area.
- **Causa medida:** los botones se superponian al chip (68 px fijos) y el texto quedaba debajo.
  Ahora el boton de quitar vive **en el flujo** (`position: static`), asi que no cubre ni un caracter
  del nombre.
- `admin/editor-form.js`: nuevo `construirMenuOrden()` (menu de 5 criterios, se cierra al tocar fuera
  o con Escape devolviendo el foco, se marca el criterio elegido y **se abre hacia arriba** si el
  panel no tiene espacio debajo), `ordenarEtiquetas()` y `registrarAntiguedadEtiquetas()`. El criterio
  elegido **reescribe el orden del arreglo** y queda pendiente de guardar: es el orden que usan los
  filtros de la web publica (`alCambiar(true)`, igual que antes).
- **Antiguedad sin inventar datos:** las etiquetas no tienen fecha; la antigüedad es el **orden en que
  se añadieron** al catalogo, registrado la primera vez que se ve cada una (`ORDEN_ETIQUETAS`), para
  que «mas antigua primero» siga funcionando aunque la lista se ordene por otro criterio.
- Criterios: mas antigua primero · mas nueva primero · por nombre (A-Z) · por uso (mas productos
  primero) · por uso (menos productos primero).
- `admin/editor.css`: estilos del boton y del menu (224 px, check en el criterio activo, transicion
  corta de apertura y cierre), `.bloque-cabecera-acciones`, y las acciones de la etiqueta vuelven al
  flujo. Sin tocar el resto del panel.
- Medido: campo de texto de «Alimentos» 114 px → **72 px** (justo el texto); al escribir «Alimentos y
  nutrition» crece a 142 px con el chip en 200 px **sin que el boton toque el texto**; bloque de
  etiquetas 239 px → **187 px**; cada chip con una sola accion.
- Verificado: los 5 criterios ordenan bien y «mas antigua primero» restauro el orden original exacto;
  el menu se cierra al elegir y marca el criterio; escribir y restaurar el nombre; **0 errores de
  consola**. Al final se descarto el borrador del panel (las pruebas de orden lo habian marcado como
  modificado) y se comprobó que los archivos en disco no cambian: **no se pulso «Guardar»**.
- Documentacion: `guias/ESTADO-ACTUAL.md` §9.7.1.
- **Nada publicado: sin commit, sin push, sin deploy.**

## 2026-12-15 · Logo cuadrado y «Datos del local» por tareas (TODO LOCAL)

- Pedido: al cambiar el logo desde Datos del local -> Marca, el usuario vio que «se ve cuadrado, no
  redondeado». Se midio el archivo: **600x470 px**, no cuadrado.
- **Causa del recorte:** `admin/editor-media.js` aplicaba la proporcion con `aspect-ratio`, pero
  `.recorte-viewport` tenia `max-height: 46vh` sin ajustar el ancho; el lienzo era rectangular y el
  logo se guardaba en 600x470 aunque se eligiera 1:1. Ahora `aplicarRatioVista()` calcula ancho y
  alto exactos y el lienzo guardado coincide con el viewport.
- `admin/editor-media.js`: para logo se muestran solo **1:1** (4:3, 3:4 y libre se ocultan), el
  confirmador dice **«Guardar el logo»**, y hay un boton nuevo **«Usar el logo completo»**, que
  genera un PNG cuadrado de 600x600 con fondo transparente y la imagen entera centrada, sin cortar.
  El aviso explica con numeros cuando la imagen actual no es cuadrada. El recorte se recalcula al
  redimensionar la ventana.
- Redondeo consistente: circulo en Marca (88 px, con vistas reales de 46 px del encabezado y 58 px
  del pie), barra del panel, login y `/clientes/` (`js/clientes.js` toma `sitio.marca.logo` con
  fallback al archivo). La portada ya lo tenia en `.brand-mark`.
- `admin/editor-form.js` y `admin/editor.css`: «Datos del local» deja el generador repetitivo y se
  arma por tareas: **Marca -> Contacto y ubicacion -> Pedidos -> Redes -> Menu -> Pie / SEO / Otros
  ajustes** (plegables). El menu pasa de desplegables con textarea de 3 lineas a **filas compactas**
  de rotulo + ancla; no se añadio, quito ni reordeno ningun enlace. No cambian claves, valores ni
  guardado.
- Otros dos arreglos de la misma pantalla: «Descartar» en modo local dice que vuelve a la carpeta
  (no a GitHub), y al descartar se repinta el formulario de sitio (antes mostraba valores viejos).
- Verificado en navegador: viewport y lienzo **408x408** cuadrados, boton «Usar el logo completo»
  visible solo para logo, ratios alternativos ocultos; el guardado de prueba dio **600x600**; el
  archivo de prueba se borro y el borrador se descarto. Los 7 bloques aparecen en orden; editar la
  direccion marca cambios y Deshacer lo restaura; el bloque Pie abre con sus 8 campos; `/clientes/`
  carga el logo circular desde `sitio.json`; **0 errores de consola**. No se pulso «Guardar»:
  `data/sitio.json` quedo intacto.
- Version de assets actualizada con `node tools/actualizar-version.js`: **31044767**
  (`index.html`, `clientes/index.html`, `admin/editor.html`).
- Documentacion: `guias/ESTADO-ACTUAL.md` §§9.8 y 9.9.
- **Nada publicado: sin commit, sin push, sin deploy.**

## 2026-12-16 · Secciones de la portada por tareas + reconciliacion de `data/pagina.json` (TODO LOCAL)

- Pedido: terminar la tanda de modernizacion del panel (logo cuadrado ya hecho) dejando las secciones de la
  portada ordenadas por tareas, **sin tocar Productos**, y dejar el proyecto listo para mostrar al cliente.
- Servidor local montado en background (`node tools/serve.js`, PID 20284, `NO_OPEN=1`): `/admin/editor.html`
  200, `/` 200, `/clientes/` 200.
- `admin/editor-form.js`: nuevo `construirSeccionModerna()` para Portada, Categorias, Clientes, Imagen y
  texto y Contacto. Orden por tareas: texto primero, luego acciones o fotos, y al final los tecnicos
  plegados. No cambia ninguna clave, valor ni ruta de guardado; las listas (carrusel y tarjetas) siguen
  usando el constructor compacto existente.
- `admin/editor.css`: estilos nuevos acotados a `.es-seccion-moderna` (clase que **no** se aplica a
  Productos), mas el circulo del logo con `object-fit: cover`.
- `admin/editor.js`: el boton «Abrir historias de clientes» (en la seccion «Nuestros clientes») salta a la
  pestana «Clientes» sin perder los cambios en curso.
- `construirFilasRedes()` extraido: «Datos del local» y «Contacto» usan la misma implementacion de redes.
- Estado de plegado por bloque recordado en `PLEGADOS_SECCION`: al repintar el formulario el bloque no se
  cierra solo.
- **Productos intacto**: sigue con su tablero propio (7 fichas, 4 campos) y sin la clase nueva.
- Verificado en navegador: las 5 secciones con sus bloques y campos correctos; «Detalles técnicos» (y
  «Redes sociales» en Contacto) plegables; el acceso directo a Clientes funciona; editar un campo marca
  «Cambios sin publicar» y **Deshacer** restaura el valor y oculta el indicador; web local y `/clientes/`
  cargan con **0 errores de consola**. Los hash SHA-256 de `data/pagina.json`, `data/sitio.json` y
  `data/clientes.json` quedaron identicos antes y despues de las pruebas: **no se escribio nada en disco**.
- **Reconciliacion local de `data/pagina.json`** (propuesta de `guias/RECORRIDO-CLIENTES.md` §16): el `HEAD`
  local estaba 1 commit atras de `origin/main` (`f3f3f8a`, edicion publicada del cliente, que habia borrado
  la foto `accesorios-1.jpg` y 4 productos de prueba) y el working tree arrastraba esa foto otra vez. Se
  eliminan esas 6 lineas y se conservan los cambios locales (textos del hero, textos de Productos,
  `id` + `presentacion` en los 7 productos y bloque `clientes`). Verificado: JSON parsea, 7 productos con
  `id`/`presentacion`, «Accesorios y mas» solo con `accesorios-2.jpg`, 0 productos de prueba, bloque
  `clientes` presente, diff contra `origin/main` = 37 altas / 14 bajas (solo lo previsto). Respaldo previo:
  `Temp\opencode\respaldo-pagina-pre-reconciliacion.json`.
- Version de assets actualizada con `node tools/actualizar-version.js`: **cc493a6d**
  (`index.html`, `clientes/index.html`, `admin/editor.html`; venian en `4dbae527`).
- Documentacion: `guias/ESTADO-ACTUAL.md` §§9.10 y 9.11; `guias/RECORRIDO-CLIENTES.md` §16 (marcada como
  aplicada en local).
- **Nada publicado: sin commit, sin push, sin deploy.** Queda pendiente la autorizacion del usuario para
  publicar, y una revision de contenido con el cliente (los rotulos de prueba de los filtros de categorias
  ya estan publicados y esta tanda no los toco).

## 2026-12-17 — «Editar → Productos» con el mismo lenguaje de bloques (TODO LOCAL)

- Pedido: terminar de pulir el panel para mostrarlo al cliente; Productos era la unica seccion que seguia
  con tarjetas propias y fuera del recorrido por tareas.
- `admin/editor-form.js`: se extrajo `bloqueDeSeccion(contenedor, titulo, sub, plegado, contenido, clavePlegado)`
  (cabecera titulo + ayuda, o plegable con `recordarPlegadoSeccion`). La usan `construirSeccionModerna()`
  (su `bloque()` local ahora delega) y la nueva `construirSeccionProductos()`. Una sola implementacion.
- Productos ahora recorre el catalogo por tareas: **1) Tu catalogo** (indicadores 7/3/4/0/0), **2) Textos de
  la seccion**, **3) Filtros y busqueda** (`mostrarFiltros`, `buscador`, `ctaTexto`), **4) Etiquetas del
  catalogo** (9, con contador y «Ordenar» a la derecha), **5) Tus productos** (7 fichas; modal con 10 campos
  en 3 grupos) y **6) Otros ajustes** (plegado, solo si el JSON trae claves nuevas; con el JSON actual no
  se muestra). Sin cambios de claves, valores ni guardado.
- Se elimino `.form-identidad` de Productos y las tarjetas anidadas (`.panel-productos-cabecera`,
  `.catalogo-ajustes`, `.lista-categorias`, `.bloque-productos` dentro del bloque): todo usa `.bloque-datos`
  + `.bloque-datos-cabecera`.
- `admin/editor.css`: CSS nuevo acotado a `.es-seccion-productos` (clase que `BQForm.construirSeccion()`
  activa junto a `.es-seccion-moderna` para el tipo `productos`): oculta titulos internos y ayuda duplicada
  de las listas, alinea contador/acciones a la derecha; se quitaron reglas muertas y en
  `@media (max-width:960px)` solo se ajusta el `gap` de `.productos-indicadores`.
- El campo `id` sigue **oculto** en Productos (no se agrego «Detalles tecnicos»); se conservan todas las
  funciones: fichas, filtros rapidos, buscador, «Ordenar» (5 opciones), «Agregar producto» y el modal.
- Verificado en navegador: bloques en orden, indicadores 7/3/4/0/0, 9 etiquetas, 7 fichas (4 campos),
  **0 errores**; modal «Camas y descanso» con 10 campos y 3 grupos; filtro «Con precio» 3/7; buscador
  «cama» 2/7; las 5 secciones modernas se re-verificaron tras compartir el helper (mismos bloques,
  mismos plegables, 0 errores); movil ~390 px sin desbordes (`scrollWidth` 370 = `clientWidth` 370),
  indicadores en 2 columnas y fichas en 1; editar «Titulo» + Deshacer restaura el valor y oculta el chip;
  SHA-256 de `data/pagina.json`, `data/sitio.json` y `data/clientes.json` identicos antes y despues.
- Version de assets actualizada con `node tools/actualizar-version.js`: **76db544e**
  (`index.html`, `clientes/index.html`, `admin/editor.html`; venian de `cc493a6d`).
- Documentacion: `guias/ESTADO-ACTUAL.md` §9.12 (y cabecera del informe); §9.10 anotada como que
  Productos se integro despues.
- Servidor local desacoplado del harness (WMI `Win32_Process Create`, PID 24092 en `:8080`): admin, web y
  `/clientes/` en 200; pensado para sobrevivir a los reinicios de sesion.
- **Nada publicado: sin commit, sin push, sin deploy.** Queda pendiente la autorizacion del usuario para
  publicar.

## 2026-12-17 — Revision previa a publicar y documentacion al dia (TODO LOCAL, sin push)

- Pedido: actualizar la documentacion antes de actualizar el repo y revisar que subir no rompa nada, sobre
  todo Cloudflare. **No se ejecuto `git add`, commit, push ni deploy.**
- Documentacion actualizada: `README.md` (version local `?v=76db544e` vs publicada `?v=3a9f2dd7`, estado
  pendiente de publicar, recuento **3 con precio / 4 a consultar (de 7)**, estructura de `guias/`, tabla de
  etapas locales, checklist de publicacion), `guias/ESTADO-ACTUAL.md` (§9 actualizado y nueva **§9.13**),
  `guias/ENTREGA-CLIENTE.md` (nota de estado local pendiente) y `sitemap.xml` (`lastmod` 2026-12-17 en `/`
  y `/clientes/`).
- **Cloudflare (cabeceras reales de produccion, 2026-12-17):** `/` → `200`, `DYNAMIC`, `max-age=600`;
  `/css/styles.css` y `/js/render.js` → `max-age=14400` (4 h); `/data/pagina.json` → `DYNAMIC`;
  `/clientes/` → **404** hoy. Los 3 HTML referencian todos sus CSS/JS con `?v=76db544e` (9 + 5 + 9
  etiquetas), el hash coincide con los assets y `tools/actualizar-version.js` es idempotente → al publicar,
  Cloudflare no puede servir el CSS/JS viejo cacheado.
- **Worker / push:** un push a `main` no despliega el Worker ni toca DNS/SSL/secretos. `tools/worker-editor.js`
  local (bundle con `provider=password` y mensaje de login incorrecto) pasa `node --check`, no tiene secretos
  y coincide con el desplegado el 2026-11-22; no hace falta redesplegar. `CNAME`, `_config.yml`,
  `privacidad.html`, `terminos.html` y `robots.txt` sin cambios.
- **Riesgo de subida detectado — archivos nuevos sin trackear:** 16 archivos necesarios siguen sin
  `git add` (`clientes/index.html`, `css/clientes.css`, `data/clientes.json`, `js/precio.js`,
  `js/carrito.js`, `js/clientes.js`, `js/cliente-tarjeta.js`, `js/cliente-senda.js`,
  `js/clientes-portada.js`, `admin/editor-carrito.js`, `admin/editor-clientes.js`,
  `assets/img/logo-marca.png` y las 4 fotos de `data/clientes.json`). Un `git commit -am` romperia
  `/clientes/`, el carrito y los estilos. Tambien hay **5 imagenes sin referencia (~1,5 MB)** que no deben
  subirse (`5152511045283810902-29dc07-2afd09.jpg`, `6a761d211aa3f-990x990-1-991f99-eb32fd.jpg`,
  `6a761d211aa3f-990x990-1-991f99.jpg`, `b3bf47cb-54f4-45a9-8347-92e04c9dfade-d66-65417b.png`,
  `b3bf47cb-54f4-45a9-8347-92e04c9dfade-d667c0.png`).
- **Git:** `HEAD` local `2a1d4c4`, `origin/main` `f3f3f8a` (1 commit por delante). Antes de publicar:
  `git fetch origin` + rebase/merge (el arbol ya esta reconciliado, §9.11), push normal (nunca `--force`).
- **Integridad:** `node --check` OK en los 18 JS; los 3 JSON de `data/` parsean; ninguna imagen referenciada
  falta; ninguna referencia local de HTML/CSS rota.
- **Nada publicado: sin commit, sin push, sin deploy.**

## 2026-12-17 — Comunicacion panel ↔ pagina: revision y correcciones (TODO LOCAL, sin push)

- Pedido: revisar que la comunicacion del panel con la pagina sea correcta antes de actualizar el repo.
  **No se ejecuto `git add`, commit, push ni deploy**; no se pulso «Guardar en esta carpeta».
- **Hallazgo 1 (corregido):** la vista previa de la portada no aplicaba cambios de «Datos del local»:
  `BQPreview.renderizar` no actualizaba `config` ni el SEO, asi que WhatsApp, `mapsQuery`, `carouselDelay`
  y `<title>`/metas del iframe quedaban con el valor cargado al abrir. En `js/main.js`,
  `BQPreview.renderizar` ahora llama a `setConfig(sitio)` + `updateSEO(sitio)` antes de `renderSite`.
  El sitio publico ya lo hacia en `boot()`; no cambia el comportamiento publicado.
- **Hallazgo 2 (corregido):** la vista previa de `/clientes/` no reflejaba logo ni WhatsApp del borrador.
  `js/clientes.js`: `BQClientesWeb.renderizar(modelo, modeloSitio)` acepta `sitio` opcional y repinta
  `pintarMarca()`/`pintarWhatsapp()`; `admin/editor-clientes.js`: `actualizarPrevio` pasa
  `ganchos.datosSitio()` y se expone `BQClientes.actualizarPrevio`; `admin/editor.js`:
  `configurarPanelClientes` entrega `datosSitio` y `aplicarRerender` actualiza tambien la vista previa
  de Clientes. Sin cambios si no se pasa `sitio` (la web publica no lo usa).
- **Verificado en navegador (localhost:8080):** en «Datos del local» se cambio WhatsApp a `5491112223334`
  y el mapa a `-24.999,-65.111`: la vista previa de portada actualizo en vivo `SITE_CONFIG`,
  `[data-wa-link]` y `[data-maps-link]`; la vista previa de Clientes actualizo `#clientes-wa` al numero
  nuevo (incluso antes de volver a la pestana); «Deshacer» restauro ambos valores y oculto el chip.
  SHA-256 de `data/pagina.json` (`0F5CB23BFD6FD4EC…`), `data/sitio.json` (`37EB7D53…`) y
  `data/clientes.json` (`568827E2…`) identicos antes y despues.
- **Contrato de datos revisado sin defectos:** carga con `cache: "no-store"` en portada y `/clientes/`;
  mismas reglas de publicacion (`aprobada`, `visible`, `consentimiento`, `foto`, `alt`) en panel y web;
  fotos con prefijo `../` en `/clientes/`; logo de marca en `manifest.json` y `js/clientes.js`.
- **Paginas locales:** portada con carrito + franja de clientes; `/clientes/` con logo, WhatsApp y
  **4 historias** dibujadas; **0 errores de consola** en portada, `/clientes/` y panel.
- `node --check` OK en `js/main.js`, `js/clientes.js`, `admin/editor.js`, `admin/editor-clientes.js`;
  `node tools/actualizar-version.js` genero **f00d3d72** en `index.html`, `clientes/index.html` y
  `admin/editor.html` (venian de `76db544e`). Servidor local PID 24092 sigue en 200 para `/`, `/clientes/`
  y `/admin/editor.html`.
- Documentacion actualizada: `README.md`, `guias/ESTADO-ACTUAL.md` (nueva **§9.14** y cabecera) y
  `guias/ENTREGA-CLIENTE.md` pasan a `?v=f00d3d72`.
- **Nada publicado: sin commit, sin push, sin deploy.** El servidor local sigue operativo.

## 2026-12-19 - Ajustes previos a publicar (hero, logo, Clientes oculto, fotos del modal, recortes y Worker local) + publicacion y correccion de estado

- Pedido: dejar el sitio y el panel listos para actualizar el repo, con los ajustes acordados, verificando que funcionen. En la primera parte de la jornada no se ejecuto `git add`, commit, push ni deploy; sin tocar la cuenta de Cloudflare (la administra el CEO). La publicacion y la correccion de estado se hicieron al final de esta misma jornada (ver cierre).
- **Hero:** eyebrow de `data/pagina.json` -> «Todo para ellos.» (reemplaza a «Tienda para mascotas»). Verificado en la portada local.
- **Logo vigente:** `assets/img/logo-b00865.png` (300x300, blanco/negro con corazon rojo) en `manifest.json`, `admin/editor.html` (auth y `#logo-panel`), `clientes/index.html` (`#clientes-logo`), `js/main.js` (fallback) y `data/sitio.json`. `logo-marca.png` (escena navidena 600x600) queda sin uso y **sin commitear**. `apple-touch-icon.png` regenerado 180x180 desde el logo nuevo (original en `_backup/logos-y-recortes-2026-12-19/`).
- **Fotos recortadas (bordes blancos fuera; originales en `_backup/logos-y-recortes-2026-12-19/`):** `alimento-2-30da39-d1bdce.jpg` 390x506; `camas-1-42b6ca.jpg` 900x562; `camas-2-a282b3-88cce4.jpg` 637x477; `d-nq-np-2x-946176-mlu118221925922-102026-620f19.jpg` 410x594. `ancho`/`alto` actualizados en `data/pagina.json`.
- **Panel, fotos del producto (error reportado, corregido):** `admin/editor-form.js` agrega `refrescarFotosDelModal()` y lo llama tras quitar/anadir/editar una foto; quitar anima la fila (`.is-quitando` en `admin/editor.css`, 180 ms) y actualiza ficha y tarjeta al instante; `admin/editor.js` cierra `#modal-item` en `restaurarHistorial()` para no arrastrar fotos de un estado anterior. Verificado en navegador: borrar -> «0 fotos» en ficha y tarjeta; «Deshacer» restaura; subir imagen desde la PC -> recorte -> «Recortar y subir» -> 2 filas y vista previa inmediata; archivo de prueba eliminado y JSON local restaurado.
- **Clientes:** `js/render.js` (`enlacesDeNav(sitio)`) oculta el enlace `#clientes` de cabecera y pie mientras `historiasPublicables().length === 0`; tampoco se dibujan la seccion `#clientes` ni la franja de portada. `data/clientes.json` quedo en `historias: []` (respaldo de las 4 de prueba en `_backup/clientes-prueba-2026-12-19.json`, ignorado por git). `/clientes/` muestra «Todavia no hay historias publicadas. Volve pronto.», contador «0 historias» y logo nuevo. Verificado: portada sin «Clientes» en nav/pie, 0 errores; `/clientes/` 0 errores; panel con `#logo-panel` cargando el logo nuevo, 0 errores.
- **Worker (`tools/worker-editor.js`, local sin desplegar):** limite en memoria por IP (`CF-Connecting-IP`/`X-Forwarded-For`): 3 fallos por ventana de 60 s; 4.º intento -> `429` con `Retry-After: 60` y mensaje claro; login correcto limpia el contador. Cabeceras defensivas en respuestas de auth y redireccion: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`. Probado con Node (401 x3, 429 al 4.º, login bueno 302 con `#access_token`, GET 200 con cabeceras). Es mitigacion por isolate: la regla definitiva (3 intentos/min por IP) y las cabeceras P2 del sitio van en Cloudflare (pendiente, lo administra el CEO).
- **Version de assets:** `node tools/actualizar-version.js` -> **6195ef77** en `index.html`, `clientes/index.html` y `admin/editor.html`; `node --check` OK en los JS tocados; los 4 JSON parsean.
- **Estado git y staging previsto (sin ejecutar):** `HEAD` `2a1d4c4` detras de `origin/main` `f3f3f8a`; antes del push, `git fetch` e integrar `origin/main` con rebase o merge (nunca `--force`). Archivos nuevos requeridos (15): `admin/editor-carrito.js`, `admin/editor-clientes.js`, `assets/img/alimento-2-30da39-d1bdce.jpg`, `assets/img/logo-b00865.png`, `clientes/index.html`, `css/clientes.css`, `data/clientes.json` (vacio), `guias/PLAN-NUESTROS-CLIENTES.md`, `guias/RECORRIDO-CLIENTES.md`, `js/carrito.js`, `js/cliente-senda.js`, `js/cliente-tarjeta.js`, `js/clientes-portada.js`, `js/clientes.js`, `js/precio.js`. Fuera del commit (10): `logo-marca.png`, las 5 imagenes sin referencia y las 4 fotos de las historias de prueba de Clientes. `_backup/` ignorado.
- **Documentacion actualizada:** `README.md`, `guias/ESTADO-ACTUAL.md` (seccion **9.15** y cabecera), `guias/ENTREGA-CLIENTE.md`, `guias/RECORRIDO-CLIENTES.md`, `guias/PLAN-NUESTROS-CLIENTES.md` e `guias/INFORME-SEGURIDAD.md`.

### Correccion de estado verificada contra GitHub y produccion (2026-12-19)

- Antes de esta jornada, `origin/main` estaba en `f3f3f8a` (2026-12-07) y produccion servia `?v=1cbf82d2`; `index.html` no cambiaba desde `c37ed09` (2026-11-09). En `main` no existian `js/carrito.js`, `js/precio.js`, `js/clientes.js`, `css/clientes.css`, `clientes/index.html`, `data/clientes.json` ni `assets/img/logo-b00865.png`; `/clientes/` y `/data/clientes.json` respondian **404**. El logo publicado era `assets/img/logo.png`.
- Por lo tanto, las referencias previas de la documentacion a `?v=3a9f2dd7` como version publicada y a la tanda del 2026-11-18/22 como ya publicada eran **erroneas**: esa tanda y todo el trabajo local posterior (2026-11-25 a 2026-12-19) nunca habian estado en `main`. Se corrigio la documentacion vigente (`README.md`, `guias/ESTADO-ACTUAL.md` §9.16, `guias/ENTREGA-CLIENTE.md`, `guias/RECORRIDO-CLIENTES.md` §17, `guias/PLAN-NUESTROS-CLIENTES.md`) sin reescribir las entradas historicas de esta bitacora.

### Publicacion (2026-12-19)

- **Integracion de `origin/main`:** `git fetch origin`; `origin/main` = `f3f3f8a` (solo `data/pagina.json`, 1 commit delante de `HEAD` `2a1d4c4`). El arbol local ya estaba reconciliado con ese commit (§9.11 de `ESTADO-ACTUAL.md`); se avanzo `main` a `f3f3f8a` conservando el working tree.
- **Staging exacto:** los 15 archivos nuevos requeridos (`admin/editor-carrito.js`, `admin/editor-clientes.js`, `assets/img/alimento-2-30da39-d1bdce.jpg`, `assets/img/logo-b00865.png`, `clientes/index.html`, `css/clientes.css`, `data/clientes.json` con `historias: []`, `guias/PLAN-NUESTROS-CLIENTES.md`, `guias/RECORRIDO-CLIENTES.md`, `js/carrito.js`, `js/cliente-senda.js`, `js/cliente-tarjeta.js`, `js/clientes-portada.js`, `js/clientes.js`, `js/precio.js`) mas los 27 archivos trackeados modificados. Fuera del commit quedaron las **10 imagenes**: `logo-marca.png`, las 5 originales sin referencia y las 4 fotos de las historias de prueba de Clientes (respaldadas en `_backup/clientes-prueba-2026-12-19.json`; `_backup/` ignorado por git).
- **Commit y push (primera subida):** commit `3e88b8d` (42 archivos) y push normal `git push origin main` (nunca `--force`; `main` esta protegida). Assets en `?v=6195ef77` en `index.html`, `clientes/index.html` y `admin/editor.html`. **No se desplego ni toco Cloudflare**: el Worker activo sigue siendo el del 2026-11-22; `CNAME` y `_config.yml` sin cambios.
- **Pendientes recordados:** Cloudflare (rate limiting definitivo 3 intentos/min por IP en `/auth` y cabeceras defensivas P2 del sitio), que administra el CEO; historias reales de clientes con consentimiento (mientras tanto «Clientes» sigue oculto y `/clientes/` en estado vacio); revisar `privacidad.html` al publicar la primera foto real de una persona.

### Bump de version por cache de 404 en Cloudflare (2026-12-19, mismo dia)

- Al verificar produccion apenas terminado el push (mientras GitHub Pages terminaba de propagar el deploy de `3e88b8d`), algunas URLs nuevas respondieron 404 desde GitHub y Cloudflare las guardo en cache con `Cache-Control: max-age=14400` (`cf-cache-status: HIT`): `/css/clientes.css?v=6195ef77`, `/js/precio.js?v=6195ef77`, `/js/clientes.js?v=6195ef77`, `/admin/editor-clientes.js?v=6195ef77` y `/assets/img/logo-b00865.png`. El origen ya servia 200 para todas.
- **Solucion sin tocar Cloudflare:** se agrego una nota inocua en `css/clientes.css`, se corrio `node tools/actualizar-version.js` -> **`?v=242e31de`** en los 3 HTML, y las referencias al logo pasaron a `?v=2` (`clientes/index.html`, `admin/editor.html`, `manifest.json`, `data/sitio.json` y fallback de `js/main.js`). `node --check` OK, los 4 JSON parsean y la version quedo idempotente. Commit de seguimiento y push normal a `main`.
- **Documentacion actualizada al hash final:** `README.md`, `guias/ESTADO-ACTUAL.md` (§9.16 y cabecera), `guias/ENTREGA-CLIENTE.md`, `guias/RECORRIDO-CLIENTES.md`, `guias/PLAN-NUESTROS-CLIENTES.md` y esta bitacora. No se toco Cloudflare ni el Worker.

## 2026-12-21 - Correcciones de login, ventana de edicion de producto y errores de red (publicadas)

- Pedido: investigar y corregir en local tres fallas reportadas en produccion (al iniciar la jornada, publicada desde `62f3fd5`, assets `?v=242e31de`): (1) «Entrar con usuario y contraseña» exigia 2–3 clics; (2) al cargar un producto y elegir imagen, la ventana de edicion no abria o tardaba y luego se minimizaba/cerraba sola; (3) «No se pudo cargar el contenido (Failed to fetch)» al intentar cambios o cargar cosas nuevas. El trabajo de codigo y QA se hizo primero en local (**sin commit, sin push, sin deploy; no se toco Cloudflare, el Worker, `CNAME`, `_config.yml` ni `data/*.json`**). Durante la jornada `origin/main` avanzo por ediciones del panel hasta `f2b2662` (ver integracion y publicacion abajo).
- **Red del panel (`admin/editor.js`):** helper global `window.BQRed` (`pedir`/`esRed`) con `AbortController`, timeout, reintentos acotados `[600, 1600]` ms para lecturas y mensajes en castellano (sin conexion / tiempo agotado / fallo generico); `apiGet` con 3 intentos, 12 s y reintento de 429/5xx; `guardarArchivo` con 1 intento, 45 s y mensajes especificos 401/403/409/422/429/5xx; `pedirEnLocal`/`opcionesRedLocal` para el servidor local. `cargarEditor`, `cargarEditorLocal`, `guardarLocal` y `admin/editor-media.js` (`apiFetch`, `pedirLocalMedia`, `guardarLocalMedia`, `listarGaleria`, `miniaturaDe`, `cargarImagenRuta`, `subirDatos`, `subirAGithub`) usan el helper; el mensaje exacto reportado ya no se muestra: se reemplaza por el aviso de red claro y el boton «Reintentar» (verificado con red caida simulada: «No se pudo conectar con GitHub. Revisa tu conexion e intenta de nuevo.», sin `(Failed to fetch)` visible).
- **Falla 1 - login (corregido):** el inline temprano del `<head>` de `admin/editor.html` se amplio (hash CSP actualizado a `sha256-1YZ+dSu5Rq4HHFxe+va5Ty3Xsy3hWdROtQq5jXlGxdE=`): captura el clic en `#boton-login`/`#boton-token` antes de que cargue `editor.js`, marca «Entrando…»/`disabled`/`aria-busy` guardando el texto original en `data-bq-texto`; el login con GitHub navega directo al Worker en produccion (marca `BQ_LOGIN=1`; en local no navega) y el token queda pendiente (`__bqTomarAuthPendiente`). `editor.js` marca `window.BQAuthListo=true` al conectar eventos, consume el pendiente en `init()`, restaura botones en `pageshow`/`mostrarVista("vista-auth")`, valida el token pegado contra GitHub antes de guardarlo en `sessionStorage`, lo limpia en `TOKEN_INVALIDO` o permiso denegado y lo conserva en memoria/`sessionStorage` para permitir «Reintentar» tras un fallo de red. `secuenciaCarga` descarta respuestas viejas.
- **Falla 2 - ventana de edicion de producto (corregido):** listeners `input`/`change` unicos en `#modal-item-cuerpo` (`conectarModalItem`), `pintarModalItem` sin listeners repetidos; `modalAbierto()` elige el modal superior por z-index y, a igualdad, por `data-bq-orden`; `abrirModal`/`cerrarModal` guardan el foco previo por modal y lo devuelven al modal inferior o a la pagina; `enfocarPrimeroDelModal` filtra visibles; cierres directos reemplazados por `cerrarModal`; `#modal-imagenes` avisa a `BQMedia.cerrar()` al cerrarse y `moverItem`/`refrescarFotosDelModal` repintan la ficha. `BQ_SUBIDAS` deja de guardar data URLs base64 gigantes y pasa a blob URLs cortas con revocacion (`publicarSubida`, `urlPrevista`, limpieza en `cerrar()`), reduciendo el DOM a ~68 KB. `aperturaId` ignora subidas viejas; si el selector se cerro durante la subida, `finalizarLote`/`subirPendiente` avisan con `BQToast` y no aplican la foto a la ficha.
- **CSP de vista previa (corregido):** `img-src` de `index.html` y `clientes/index.html` suma `blob:` (`img-src 'self' data: blob:`) para que el iframe de vista previa muestre las fotos recien subidas; verificado en navegador: la vista previa carga la imagen `blob:` (1280×959) sin violaciones CSP. Los scripts inline y el hash CSP de las paginas publicas no cambiaron.
- **Portada y Clientes (`js/main.js`, `js/clientes.js`):** `loadJSON`/`cargarJSON` reintentan una vez (600 ms) ante corte de red o 429/5xx antes de fallar; `showLoadError` de la portada muestra un mensaje claro («Revisa tu conexion a internet y volve a intentar.») y un boton «Reintentar» (recarga la pagina), sin exponer el error tecnico; `js/clientes.js` ya no concatena `err.message` al aviso de historias y registra el detalle solo en consola. Probado en local con fallo simulado: primer intento fallido, segundo OK (portada con 4 secciones; Clientes inicializa), y fallo persistente (portada con aviso + boton; Clientes en estado vacio), sin `Failed to fetch` visible.
- **Verificado en navegador local:** login temprano local (boton marcado y restaurado; sin navegacion), token vacio («Pega un token de acceso para entrar.»), token falso con GitHub inaccesible (6 intentos = 3 por endpoint, aviso de conexion, boton restaurado, token no guardado, consola sin errores), token en sesion con GitHub inaccesible (pantalla de carga con aviso y «Reintentar», token conservado para reintentar), pageshow restaura botones. Producto nuevo con foto: selector encima, recorte y subida, ficha abierta en ~93 ms, sigue abierta con 1 foto y posicion «Producto 9 de 9»; Escape solo cierra el selector y devuelve foco a la ficha; en pruebas previas de la misma sesion: agregar/editar/quitar/mover fotos y producto, foco conservado al escribir, cierre del selector durante subida con aviso sin aplicar a la ficha, body ~68 KB. Archivos QA temporales (`admin/__qa_early.*`, `__qa_public.js`, `__qa_index.html`, `clientes/__qa_clientes.html`) eliminados; una imagen de prueba subida al servidor local tambien se elimino.
- **Integridad:** `node --check` OK en `admin/editor.js`, `admin/editor-media.js`, `admin/editor-form.js`, `js/main.js` y `js/clientes.js`; `node tools/actualizar-version.js` -> **`?v=70ba09ae`** en `index.html`, `clientes/index.html` y `admin/editor.html` (idempotente al repetir). Esta tanda no modifico `data/*.json`; los cambios de datos que llego publicando el panel (`f2b2662`) se conservaron.
- **Git:** se modificaron `admin/editor.js`, `admin/editor-media.js`, `admin/editor-form.js`, `admin/editor.html`, `index.html`, `clientes/index.html`, `js/main.js`, `js/clientes.js` y documentacion. Las **11 imagenes acordadas** siguen sin trackear (`logo-marca.png`, `assets/img/51525...`, `6a76...`, `accesorios-2-192b50.jpg`, `b3bf47...png`); no se agregaron ni tocaron.

### Integracion, publicacion y verificacion (2026-12-21)

- **Integracion con `origin/main`:** al ir a publicar, `git fetch origin` mostro que `main` habia avanzado 4 commits desde `62f3fd5` hasta `f2b2662` por ediciones del panel (`b45c1e2`, `0a5836d`, `afd5fe5`, `f2b2662`): `data/sitio.json` (direccion «Bº El Tribuni»), `data/pagina.json` (dos precios vaciados: 20000 y 25000) y la imagen nueva `assets/img/transporte-2-421a6c.jpg`. Se integro con `git merge --ff-only origin/main` (sin conflictos, conservando esos cambios) y la correccion se publico encima.
- **Autorizacion, commit y push:** el usuario autorizo actualizar la documentacion y el repo el 2026-12-21. Se agregaron solo los 8 archivos de codigo, commit **`b129b35`** («Corregir login, ventana de producto y errores de red (assets ?v=70ba09ae)») y push normal `git push origin main` (`f2b2662..b129b35`, nunca `--force`). Las 11 imagenes acordadas quedaron fuera del commit. No se toco Cloudflare ni el Worker.
- **Deploy de Pages:** se espero a que terminara el workflow `pages-build-deployment` del commit `b129b35` (run `50941644373`: build 21 s + deploy 9 s, conclusion `success`) antes de pedir URLs nuevas, para no cachear 404 en Cloudflare.
- **Verificacion en produccion (tras el deploy):** `/`, `/clientes/` y `/admin/editor.html` responden 200, referencian `?v=70ba09ae` (sin `?v=242e31de`), tienen `img-src 'self' data: blob:` y el panel sirve el CSP con hash nuevo e inline temprano; los 17 CSS/JS versionados `?v=70ba09ae` responden 200 (`cf-cache-status` `HIT`/`MISS` según la consulta, ninguno 404 cacheado); los datos conservan los cambios del panel (`El Tribuni` y precios vacios); `/data/clientes.json` en 200; `/robots.txt`, `/sitemap.xml`, `/privacidad.html`, `/terminos.html` y `/404.html` en 200; `/README.md`, `/BITACORA.md`, `/guias/ESTADO-ACTUAL.md`, `/tools/actualizar-version.js` y `/_config.yml` en 404. En navegador: portada con 4 secciones y sin error de carga, menu sin «Clientes»; panel en login con boton habilitado «Entrar con usuario y contraseña», `BQAuthListo=true` y CSP valido (unico error de consola: el beacon de Cloudflare bloqueado por CSP, ajeno a esta tanda).
- **Documentacion:** `README.md`, `guias/ESTADO-ACTUAL.md` (§9.17 y cabecera), `guias/ENTREGA-CLIENTE.md`, `guias/RECORRIDO-CLIENTES.md`, `guias/PLAN-NUESTROS-CLIENTES.md` y esta bitacora actualizadas al estado publicado en un commit de documentacion posterior a `b129b35` (push normal a `main`); siguen sin publicarse en la web (excluidas por `_config.yml`).

## 2026-12-22 - Texto del dialogo «Publicar cambios» sin mencionar GitHub (publicado)

- **Pedido:** el cliente confirmo que la publicacion del 2026-12-21 funciona bien y pidio cambiar solo el texto de confirmacion que se muestra al aplicar un cambio. Texto anterior: «¿Publicar los cambios? Sí: crea un commit en GitHub y la web se actualiza en ~1 minuto.». No debia mencionar GitHub ni dar esa informacion tecnica. **Ningun otro cambio de codigo.**
- **Cambio:** en `admin/editor.js` (`publicar()`), el texto de `pedirConfirmacion` paso a **«¿Publicar los cambios? La web se actualizará en menos de un minuto.»**.
- **Integridad y version:** `node --check admin/editor.js` OK; `node tools/actualizar-version.js` -> **`?v=5c38759b`** en `index.html`, `clientes/index.html` y `admin/editor.html` (idempotente al repetir). Sin cambios en `data/*.json`, Cloudflare, Worker, `CNAME` ni `_config.yml`.
- **Integracion, commit y push:** al ir a publicar, `origin/main` habia avanzado 4 commits del panel hasta `09d0bfb` (`4af9491`, `b352e11`, `c76aedb`, `09d0bfb`: imagenes `og-image-af5471.jpg` y `5152511045283810902-29dc07-abc4f2.jpg` y actualizaciones de portada). Se integro con `git rebase origin/main` (sin conflictos, conservando esos cambios), commit **`896a900`** («Cambiar texto de confirmacion al publicar sin mencionar GitHub (assets ?v=5c38759b)») y push normal `git push origin main` (`09d0bfb..896a900`, nunca `--force`). Las 11 imagenes acordadas siguen sin trackear y quedaron fuera del commit.
- **Deploy y verificacion en produccion:** workflow `pages-build-deployment` del commit `896a900` (run `51106429315`) `success`, esperado antes de pedir las URLs nuevas. Verificado: `/`, `/clientes/` y `/admin/editor.html` responden 200 con `?v=5c38759b` (sin `?v=70ba09ae`); los 17 CSS/JS versionados responden 200; `/admin/editor.js?v=5c38759b` contiene el texto nuevo y ya no contiene «crea un commit en GitHub».
- **Documentacion:** `README.md` y `guias/ESTADO-ACTUAL.md` (§9.18 y cabecera) actualizadas en un commit de seguimiento; siguen sin publicarse en la web (excluidas por `_config.yml`).
