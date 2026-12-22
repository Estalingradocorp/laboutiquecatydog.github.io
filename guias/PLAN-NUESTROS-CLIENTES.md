# Plan — Sección “Nuestros clientes”

> **Documento interno** (no se publica: `guias/` está excluido por `_config.yml` y `robots.txt`).  
> Estado: **planificado, implementado y publicado** (ver abajo).
> Fecha: 2026-11-26.
> Regla original: todo en local hasta aprobación explícita; **no commit, no push, no despliegue**.
>
> **Estado actual (2026-12-19):** la sección **«Nuestros clientes»** quedó implementada en local (2026-11-26/27), rediseñada como recorrido vertical (`guias/RECORRIDO-CLIENTES.md`, 2026-12-09) y **publicada en `main` el 2026-12-19** con assets `?v=242e31de` (subpágina `/clientes/`, franja de portada, pestaña «Clientes» y `data/clientes.json`). Hasta esa fecha la publicación vigente era `f3f3f8a` (`?v=1cbf82d2`), sin `/clientes/` ni `data/clientes.json`; la referencia previa a `?v=3a9f2dd7` como versión publicada era errónea. `data/clientes.json` sigue vacío (`historias: []`) hasta que el cliente cargue historias reales con consentimiento; mientras tanto el enlace «Clientes» se oculta en la web y `/clientes/` muestra el estado vacío. El cuerpo de este documento conserva el plan original.
>
> **Cambios publicados del 2026-12-21 (commit `b129b35`, `?v=70ba09ae`):** `js/clientes.js` reintenta una vez las lecturas JSON ante corte breve o 429/5xx y muestra un aviso sin mensaje técnico; `clientes/index.html` suma `blob:` a `img-src` para la vista previa del panel. Deploy de Pages OK y verificado en producción. Detalle en `guias/ESTADO-ACTUAL.md` §9.17.

## Objetivo

Agregar una sección **“Nuestros clientes”** para mostrar fotos reales de clientes y mascotas con productos comprados, con consentimiento explícito, de forma minimalista, moderna, estética y sobria. Debe integrarse con el panel de administración y con el catálogo existente, sin alargar excesivamente el scroll de la portada.

## Decisiones recomendadas

| Tema | Decisión | Motivo |
|---|---|---|
| Ubicación | **Subpágina independiente** `/clientes/` | Evita que la portada crezca demasiado y permite SEO, carga y mantenimiento propios. |
| Nombre visible | **Nuestros clientes** | Claro y comercial; cubre clientes, mascotas y testimonios. |
| Portada | Franja compacta + enlace en menú | Descubre la sección sin convertir la home en un feed largo. |
| Identidad | Nombre de pila/alias + nombre de mascota | Más humano, con menor exposición de datos personales. |
| Testimonio | Opcional, nunca inventado | Mantiene autenticidad y reduce riesgo legal/editorial. |
| Publicación | Solo con **consentimiento confirmado** y **estado aprobado** | Evita publicar fotos sin autorización. |
| Datos | Archivo separado `data/clientes.json` | No infla `pagina.json`; facilita borrador, historial, backup y retiro de contenido. |
| Productos relacionados | Selección desde catálogo por `id` + copia de título | Mantiene vínculo útil sin romperse si cambia el catálogo. |

## Alcance funcional

### 1. Página pública `/clientes/`

**Ruta:** `clientes/index.html`

**Estructura propuesta:**

1. **Encabezado editorial breve**
   - Eyebrow: “Historias que nos mueven” (editable).
   - Título: “Nuestros clientes”.
   - Intro corta.
   - CTA suave a WhatsApp/contacto opcional.
2. **Galería tipo bento/grid**
   - Tarjetas con foto grande, nombre, mascota, tipo (perro/gato), texto breve y chips de productos.
   - Filtros discretos: `Todos`, `Perros`, `Gatos`.
   - Orden: destacadas primero, luego fecha descendente.
   - Carga progresiva: bloques de 12 con botón “Ver más historias” (no scroll infinito).
3. **Visor/lightbox**
   - Foto ampliada, alt, nombre, mascota, testimonio, productos relacionados y “Ver producto”.
   - Navegación por teclado, Escape, foco atrapado, cierre accesible.
4. **Estado vacío**
   - Mensaje sobrio si no hay historias aprobadas/publicables.

**Estética:**

- Minimalista, tecnológica, editorial.
- Fondo crema/crudo, texto oscuro, acento rojo de marca, líneas finas, radios suaves.
- Sin efectos futuristas pesados; transiciones cortas.
- Respeta `prefers-reduced-motion`.

### 2. Integración con portada

- Agregar ítem **Nuestros clientes** en navegación (`data/sitio.json` / render del header).
- Agregar franja compacta en portada (después de Productos o antes de Nosotros, a confirmar en implementación):
  - 3 fotos destacadas/aprobadas.
  - Texto corto.
  - Botón “Ver todas las historias”.
- La franja no debe mostrarse si no hay historias publicables.

### 3. Panel de administración

Agregar una pestaña/área **Clientes** en `admin/editor.html`.

**Capacidades:**

- Editar cabecera de la subpágina: eyebrow, título, intro, CTA opcional.
- Listar historias con miniatura, nombre, mascota, estado, consentimiento y visibilidad.
- Crear, editar, duplicar, ocultar, eliminar y reordenar historias.
- Marcar como destacada.
- Seleccionar productos relacionados desde el catálogo actual.
- Subir/cambiar foto con el flujo existente de medios/recorte.
- Validaciones antes de publicar:
  - foto obligatoria,
  - alt obligatorio,
  - consentimiento obligatorio para estado aprobado/visible,
  - nombre o alias obligatorio,
  - tipo de mascota válido.

**Flujo de estado:**

- `borrador` / `pendiente` / `aprobada`.
- `visible`: boolean.
- Publicable en web solo si: `estado === "aprobada" && visible === true && consentimiento === true`.

## Modelo de datos propuesto

### `data/clientes.json`

```json
{
  "pagina": {
    "eyebrow": "Historias que nos mueven",
    "titulo": "Nuestros clientes",
    "intro": "Personas y mascotas que confiaron en La Boutique Cat & Dog.",
    "ctaTexto": "Quiero compartir mi foto",
    "ctaEnlace": "#contacto"
  },
  "historias": [
    {
      "id": "historia-marina-toto",
      "nombre": "Marina",
      "mascota": "Toto",
      "tipoMascota": "perro",
      "foto": "assets/img/clientes/marina-toto.jpg",
      "alt": "Marina junto a su perro Toto",
      "testimonio": "Texto opcional aprobado por la clienta.",
      "productos": [
        { "id": "alimento-y-nutricion", "titulo": "Alimento y nutrición" }
      ],
      "consentimiento": true,
      "fechaConsentimiento": "2026-11-26",
      "origenConsentimiento": "WhatsApp",
      "estado": "aprobada",
      "visible": true,
      "destacada": false,
      "fecha": "2026-11-26"
    }
  ]
}
```

### Reglas de datos

- `id` estable, generado una vez.
- `tipoMascota`: `perro | gato | otro` (o solo perro/gato si se decide simplificar).
- `productos[].id` referencia catálogo; `productos[].titulo` se guarda como copia legible.
- No guardar datos sensibles innecesarios (DNI, teléfono, dirección, email).
- `fechaConsentimiento` y `origenConsentimiento` quedan en admin/datos internos; no hace falta exponerlos públicamente.

## Cambios técnicos previstos

| Área | Archivo/s | Cambio previsto |
|---|---|---|
| Datos | `data/clientes.json` | Nuevo archivo de contenido. |
| Página pública | `clientes/index.html` | Subpágina con shell, SEO y contenedor. |
| Render público | `js/render.js` o `js/clientes.js` | Render de cabecera, grilla, filtros, visor y franja de portada. |
| Interacciones | `js/main.js` / JS específico | Filtros, lightbox, paginación progresiva, focus trap. |
| Estilos | `css/styles.css` o CSS específico | Grid bento, tarjetas, visor, responsive, motion-safe. |
| Admin | `admin/editor.html`, `admin/editor.js`, `admin/editor-form.js`, `admin/editor.css` | Nueva pestaña Clientes, CRUD, validaciones, preview. |
| Medios | `admin/editor-media.js` / flujo actual | Reutilizar subida/recorte; carpeta sugerida `assets/img/clientes/`. |
| Publicación | `tools/worker-editor.js` / flujo de guardado | Incluir `data/clientes.json` en borrador, backup, historial y publicación. |
| Navegación | `data/sitio.json`, `js/render.js` | Enlace de menú y franja en portada. |
| SEO | `clientes/index.html`, sitemap/metadata según corresponda | Título, descripción, OG, canonical de subpágina. |

## Seguridad, privacidad y cumplimiento

- **Consentimiento obligatorio** antes de publicar.
- Casilla/registro interno: autoriza uso en web; si se va a usar en redes, registrar ese alcance por separado.
- Permitir retiro rápido: ocultar historia sin borrar evidencia interna, o eliminar si se solicita.
- Texto alternativo obligatorio.
- Evitar publicar menores de forma identificable sin validación específica del cliente; por defecto no contemplado.
- Revisar/actualizar `privacidad.html` y `terminos.html` **solo con aprobación del cliente** antes de publicar.
- No exponer datos de consentimiento en el HTML público más allá de lo necesario.

## Accesibilidad y calidad

- Filtros y visor operables por teclado.
- Focus visible y trap en modal.
- `aria-live` para conteos/cambios de filtro si aplica.
- Contraste AA.
- Imágenes con `alt`, dimensiones y carga diferida.
- Responsive verificado en 320/360/768/1280.
- Sin errores de consola.

## Plan de implementación por etapas

1. **Modelo y datos** — **hecho (2026-11-26)**
   - Crear `data/clientes.json` vacío/semilla.
   - Definir migración/validación defensiva.
2. **Página pública** — **hecho (2026-11-26)**
   - Maquetar `/clientes/` con diseño minimalista.
   - Renderizar historias aprobadas y visibles.
3. **Interacción** — **hecho (2026-11-26), ajustado el 2026-11-27**
   - Filtros, “ver más”, lightbox, deep-link opcional.
   - **Ajuste:** se quitaron los filtros (Todos/Perros/Gatos) y el botón «Quiero compartir mi historia»; la grilla pasó a ser una **trayectoria** con el día en el eje. El deep-link opcional no se implementó.
4. **Portada** — **hecho (2026-11-26)**
   - Enlace en menú y franja compacta condicional.
5. **Panel** — **hecho (2026-11-26)**
   - Pestaña Clientes, formulario, validaciones, orden, destacados.
6. **Publicación** — **hecho (2026-11-26)**
   - Incluir `clientes.json` en borrador, backup, historial, conflicto y commit/publicación.
7. **QA** — **hecho (2026-11-26)**
   - Pruebas headless/manuales, responsive, accesibilidad, sin regresiones.
8. **Documentación** — **hecho (2026-11-26)**
   - Actualizar README, ESTADO-ACTUAL, BITACORA y guía de entrega.

> **Deep-link opcional:** no se implementó (cada historia tiene su URL propia). Queda anotado por si en el futuro se quiere.
> **Revisión de `privacidad.html` / `terminos.html`:** sigue **pendiente de aprobación del cliente**; no se tocaron esos archivos.

## Criterios de aceptación

- Existe `/clientes/` con diseño responsive y sin scroll horizontal.
- Solo se muestran historias aprobadas, visibles y con consentimiento.
- El panel permite crear/editar/ocultar/eliminar/reordenar historias.
- Los productos relacionados apuntan a productos reales y no rompen si falta uno.
- La portada enlaza a la sección sin volverse larga.
- No se modifica `BQ_CARRITO` ni el carrito real.
- No se tocan `CNAME`, `_config.yml`, ni secretos del Worker.
- Todo queda local hasta aprobación explícita.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Publicar foto sin permiso | Consentimiento + estado aprobado obligatorios; validación en panel. |
| Portada demasiado larga | Subpágina + franja compacta de 3 ítems. |
| Datos personales excesivos | Nombre/alias, mascota, testimonio opcional; sin datos sensibles. |
| Productos enlazados rotos | Guardar `id` + `titulo`; resolver contra catálogo al renderizar. |
| Complejidad en publicación | Tratar `clientes.json` igual que `pagina.json/sitio.json` en el flujo del editor. |
| Rendimiento por imágenes | Recorte/optimización, lazy loading, tamaños adecuados. |

## Estado

- **Documentado:** sí.
- **Implementado:** sí, **en local** (2026-11-26/27) — subpágina `/clientes/` **como trayectoria** (línea de tiempo, la más antigua arriba), franja en la portada, pestaña «Clientes» del panel y `data/clientes.json` como tercer documento de primera clase.
- **Ajustes pedidos por el cliente (2026-11-27):** se quitaron el botón **«Quiero compartir mi historia»** y los **filtros Todos/Perros/Gatos**; la sección dejó de ser una grilla tipo catálogo y pasó a ser una **trayectoria** que crece con cada historia cargada. El orden lo define la **fecha** de cada historia (editable en el panel).
- **Ajustes pedidos por el cliente (2026-11-29) - reorganizacion de la pestana «Clientes» del panel:** el cliente la sentia tosca. Se hizo primero el analisis y despues se reorganizo, **sin reescribir el modulo**: se conservan el modelo de datos, la API publica de `BQClientes`, las reglas de publicacion, el consentimiento, el historial de deshacer y las claves de `data/clientes.json`.
  - La **lista paso de grilla a trayectoria**: una fila por historia (foto 4:5, nombre, mascota y tipo, fecha), como la web, con el estado y las acciones en una columna lateral. Escala mejor con muchas historias.
  - **Una sola insignia de publicacion** («Se publica» / «No se publica») en lugar del par Visible/Oculta que se contradecia con «No se publica».
  - La **ventana de edicion** adopto la anatomia moderna que ya tenia la de producto: cabecera fija (titulo, quien es, etiqueta de estado), cuerpo en dos columnas que se desplaza solo (la historia a la izquierda, la publicacion a la derecha) y **pie fijo** con el estado en vivo y el boton «Listo».
  - **Texto de la pagina** en tres campos en fila; **fechas con selector nativo** (`input type="date"`); se eliminaron los parrafos de ayuda que repetian la regla de publicacion.
  - Arreglos de fondo: `BQToast` se invoca como funcion (los avisos no salian de la consola), las fotos recien subidas se leen de `window.BQ_SUBIDAS`, y al duplicar una historia tambien se limpia el origen del consentimiento.
- **Aprobado para publicar:** al cierre del plan (2026-11-29) era **no**; todo quedó entonces sin commit, sin push y sin publicación (assets locales de esa fecha: `?v=6117f18e`; la publicación remota vigente era `?v=1cbf82d2`, no `3a9f2dd7`). **Se publicó el 2026-12-19** con assets `?v=242e31de` (subpágina `/clientes/` en estado vacío, «Clientes» oculto en el menú y pestaña «Clientes» en el panel).
- **Verificación:** pruebas headless propias (`check-clientes.js` con datos de prueba y `check-clientes-vacio.js` con el archivo real) y regresiones existentes en verde; 0 errores de consola; sin desbordes desde 320 px. Los datos de prueba se retiraron (`data/clientes.json` quedó con `historias: []`).
- **Siguiente paso:** cargar historias reales con consentimiento desde el panel; al publicar la primera foto real de una persona, revisar el aviso de `privacidad.html` (pendiente anotado). `/clientes/` ya está incluido en `sitemap.xml` desde el 2026-12-04.
