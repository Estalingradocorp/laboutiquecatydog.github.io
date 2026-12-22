# Guía de entrega — cómo pasarle el proyecto al cliente

> Documentación interna: **no se publica** en el sitio (excluida por `_config.yml`).

> **Nota de estado (2026-12-19, actualizada con la publicación):** hasta el 2026-12-07 la publicación
> vigente era `main` en `f3f3f8a` con assets `?v=1cbf82d2` (logo anterior `assets/img/logo.png`, sin
> carrito, sin `/clientes/` y sin `data/clientes.json`). La referencia anterior a `?v=3a9f2dd7` como versión
> publicada era errónea: esa tanda nunca estuvo en `main`.
> **La actualización del 2026-12-19 publica todo el árbol local con `?v=242e31de`:** la tanda del
> 2026-11-18/22 (carrito de pedidos, buscador nuevo, panel moderno, precios y accesibilidad), la subpágina
> `/clientes/` y la pestaña «Clientes» (con `data/clientes.json` en `historias: []`, «Clientes» oculto en el
> menú y `/clientes/` en estado vacío), el logo definitivo `logo-b00865.png` (300×300), «Datos del local»
> y las secciones de la portada por tareas, «Editar → Productos» con bloques, la reconciliación de
> `data/pagina.json` con `origin/main` y los ajustes previos a publicar (hero «Todo para ellos.», fotos del
> modal corregidas, bordes blancos recortados y Worker local con límite de intentos y cabeceras de auth).
> Detalle y checklist de publicación en `guias/ESTADO-ACTUAL.md` §§9.13–9.16 y `README.md`.
> Publicar en GitHub Pages **no** despliega ni toca el Worker de Cloudflare, el DNS ni los secretos: el
> Worker activo sigue siendo el del 2026-11-22.
>
> **Actualización del 2026-12-21 (publicada, commit `b129b35`):** correcciones de login, ventana de edición de
> producto y mensajes/reintentos de red en el panel y en las lecturas públicas; assets `?v=70ba09ae`. Deploy
> de GitHub Pages OK y verificado en producción; la publicación anterior era `62f3fd5` con `?v=242e31de`.
> Detalle en `guias/ESTADO-ACTUAL.md` §9.17 y `BITACORA.md`. No se tocaron Cloudflare ni el Worker.

Respondé las preguntas clave antes de la entrega. Regla general que lo explica todo:

> **El cliente NO necesita instalar NADA en su computadora.** Su página y su panel viven en internet (GitHub Pages + GitHub + Cloudflare) y se usan desde el navegador, igual que Gmail o WhatsApp Web. La copia local del proyecto es solo para desarrolladores.

---

## 0. La llave del login: decisión tomada

El **Worker de login** y la cuenta técnica de publicación viven en la cuenta del **desarrollador**. Es la "llave de la puerta" del panel, no el contenido: el sitio, el catálogo y el derecho operativo a publicar se administran para el cliente y quedan respaldados en un repositorio propio. El acceso principal del panel es por usuario y contraseña; el flujo OAuth heredado de Sveltia se conserva únicamente como compatibilidad y Sveltia ya no está activo.

> **Decisión (2026-11-03): la llave se queda en la cuenta del desarrollador.** Motivos: el cliente no tiene por qué administrar Cloudflare, ya está todo andando y probado, y el traspaso queda documentado por si algún día lo pide. El plan B (PAT de alcance fino) cubre el escenario de que el desarrollador desaparezca.

**Estado al 2026-11-03 (todo verificado):**

| Qué | Estado |
|---|---|
| Worker de login desplegado con modo principal `provider=password` | ✅ activo; el bundle real quedó capturado en el repo el 2026-11-21 |
| `main` protegida (sin force-push ni borrado) | ✅ activa |
| Documentación interna oculta (404 en producción) | ✅ verificado |
| Login real end-to-end (usuario/contraseña → token de publicación → panel) | ✅ verificado |
| Cuenta sin permiso de escritura → rechazada con mensaje claro | ✅ verificado (4/4 pruebas) |
| Desarrollador con acceso de escritura al repo (rol `push`) | ✅ activo |

### Estado real del login hoy (verificado el 2026-11-19)

El panel publicado entra con **usuario y contraseña** (no con una cuenta de GitHub). Las credenciales se validan **dentro del Worker**; el token de GitHub se conserva allí como secreto y llega al editor únicamente en el fragmento `#`, que no vuelve a enviarse al servidor.

| Comprobación | Resultado |
|---|---|
| `GET /auth?provider=password&site_id=laboutiquecatydog.com.ar&client=editor` | **200** con el formulario real («Acceso al panel / Ingresá con tu usuario y contraseña») |
| Credenciales **incorrectas** | **401 HTML** con el mensaje «Usuario o contraseña incorrectos. Probá de nuevo.» |
| Credenciales correctas | El Worker devuelve el token de GitHub (secreto `GITHUB_TOKEN`) y redirige al panel con `#access_token=…` |
| Dónde viven las credenciales | Se escriben en el formulario del navegador y se envían por HTTPS al Worker para validarlas. Sus valores reales están **solo en Cloudflare** (`ADMIN_USER`, `ADMIN_PASS` como secretos cifrados): nunca en el repo, nunca en el sitio público y la aplicación no las almacena |

> **Nunca hay que compartir `ADMIN_USER`, `ADMIN_PASS` ni `GITHUB_TOKEN`** — ni por chat, ni por mail, ni en un documento (el repositorio es público). Para tocar el código del Worker **no hacen falta**.

### Cómo actualizar el Worker sin romper el login

1. El código real ya quedó capturado en `tools/worker-editor.js`; el original sin parche está en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js`.
2. Cloudflare → cuenta `nicotips27` → *Workers & Pages* → **`sveltia-cms-auth`** → *Edit code*. Reemplazar el código por el contenido de `tools/worker-editor.js` (incluye el parche del login incorrecto) y **Deploy**, solo con autorización.
3. **Las variables y secretos no se tocan**: viven en *Settings → Variables*, no en el código → el Deploy las conserva y **no hay que reconfigurar nada** (ni DNS, ni dominio, ni SSL).
4. Verificar: *Settings → Variables* sigue listando `ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN` y `ALLOWED_DOMAINS` · el login entra · el login incorrecto muestra el formulario con «Usuario o contraseña incorrectos. Probá de nuevo.» · el redirect correcto sigue llevando al panel.
5. Si algo sale mal: *Deployments* → volver a la versión anterior (un clic).

> Si se hace por API en lugar del panel, el pedido de deploy debe llevar `keep_bindings: ["plain_text","secret_text"]`; sin eso, las variables se borran y el login deja de funcionar.

### Traspaso opcional — si el cliente quiere ser 100 % autónomo

Solo si el cliente lo pide. El flujo principal no usa GitHub OAuth: usa **usuario y contraseña validados en el Worker**.

### Paso 1 — Crear el Worker en la cuenta de Cloudflare del cliente

1. Entrar a la cuenta de Cloudflare del cliente → Workers & Pages → Create → Worker → nombre `sveltia-cms-auth` (o el que se prefiera).
2. Pegar el contenido de `tools/worker-editor.js` (bundle real del Worker + mensaje claro para credenciales incorrectas).
3. Edit → Deploy.
4. Editar las **variables de entorno** del Worker (Settings → Variables and Secrets) con estos nombres exactos:
   - `ADMIN_USER` = usuario del panel (tipo **Secret**)
   - `ADMIN_PASS` = contraseña del panel (tipo **Secret**)
   - `GITHUB_TOKEN` = token de publicación del panel (tipo **Secret**)
   - `ALLOWED_DOMAINS` = dominios desde los que se acepta volver al panel, separados por coma
   - `GITHUB_CLIENT_ID` y `GITHUB_CLIENT_SECRET` = solo si se quiere conservar el flujo OAuth heredado como compatibilidad; no son necesarios para el login principal.

> Al pegar el código **no** borres las variables: si las sacás, el login deja de funcionar. Verificalo después del Deploy entrando a Settings → Variables.

### Paso 2 — Apuntar el panel al Worker nuevo

En `admin/editor.js`, cambiar una sola constante:

```js
var WORKER_BASE = "https://<EL-WORKER-DEL-CLIENTE>.workers.dev";
```

Después: commit → push → esperar 1 minuto → probar el login con el usuario y la contraseña del panel.

### Paso 3 — Verificar publicación y acceso

Probar el login, abrir y cerrar el panel, editar un texto de prueba y publicarlo. El token de publicación debe seguir funcionando y `ALLOWED_DOMAINS` debe incluir el dominio desde el que se abre el editor.

### Plan B — si el cliente no quiere administrar Cloudflare

Se deja el Worker del desarrollador (funciona) y se le entrega al cliente un **token personal (PAT) de alcance fino** como alternativa técnica:

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate.
2. **Only select repositories** → marcar únicamente el repositorio del sitio.
3. Permisos: **Contents → Read and write**. Nada más.
4. Guardar el token en un gestor de contraseñas.

Este PAT es el plan B; el acceso recomendado para el cliente sigue siendo usuario y contraseña, sin acceso a GitHub.

### El dominio: se compra aparte, en NIC.ar

El cliente pidió un dominio propio. **No se compra en Cloudflare ni en GitHub**: los dominios `.ar` solo se registran en **NIC Argentina** (`nic.ar`), y Cloudflare después lo usa como zona de DNS.

- **Candidatos libres** (verificado por WHOIS de NIC.ar): `laboutiquecatydog.com.ar` ($8.500/año, **el recomendado**), `laboutiquecatydog.ar` ($25.500/año), `laboutiquecatydog.net.ar`, `boutiquecatydog.com.ar`, `la-boutique-cat-y-dog.com.ar`. `laboutique.com.ar` está ocupado. `laboutiquecatydog.com` también está libre, pero ese se compra en un registrador internacional (Cloudflare Registrar, a costo).
- **Quién es el titular:** el cliente (el nombre es su marca). El desarrollador puede registrarlo a nombre del cliente **como apoderado** (NIC.ar exige Clave Fiscal nivel 3 para operar en representación de otra persona) o, si el cliente no quiere compartir su Clave Fiscal, en una videollamada guiada. Si se registra a nombre del desarrollador, hace falta la autorización firmada de `guias/AUTORIZACION-DOMINIO.md` y luego se transfiere ($8.500).
- **Estalingrado Corp todavía no puede ser titular**: sin inscripción en ARCA no tiene CUIT y NIC.ar no tramita sin él. Es un pendiente de la empresa, no del sitio.
- **Datos que hay que pedirle al cliente:** CUIT, Clave Fiscal nivel 2, nombre o razón social, domicilio legal, teléfono, email y DNI del representante.
- **Configuración (en este orden):** NIC.ar *Delegar* → los 2 nameservers de Cloudflare → Cloudflare DNS (4 registros A `185.199.108.153`, `.109`, `.110`, `.111` para `@`; CNAME `www` → `laboutiquecatydog.github.io`; SSL "Full (strict)"; regla 301 de `www`) → GitHub Pages *Custom domain* + TXT `_github-pages-challenge-laboutiquecatydog.github.io` → **agregar el dominio a `ALLOWED_DOMAINS` del Worker** (sin esto el login del panel rebota con "error de acceso") → cambiar las URLs absolutas del repo.
- **Renovación:** anual y **en NIC.ar**, no en Cloudflare → recordatorio en el calendario.

---

## 1. ¿Qué necesita el cliente SÍ o SÍ?

| Elemento | ¿Dónde se consigue? | Nota |
|---|---|---|
| **Usuario y contraseña del panel** | Los entrega la Empresa | Acceso principal al editor visual; se guardan en un gestor de contraseñas y se pueden reemitir sin cambiar el Worker |
| **Cuenta técnica de GitHub con 2FA** | Ya existe en Estalingrado Corp | Es la cuenta que publica; el cliente no necesita conocer su contraseña para usar el panel |
| **Cuenta de Cloudflare** (la del Worker del login) | Solo si quiere ser autónomo | Hoy el login vive en la cuenta del desarrollador: **no la necesita** |
| Un navegador | Chrome/Edge/Safari | Celular o PC, indistinto |

Con eso y el link `https://laboutiquecatydog.com.ar/admin/editor.html` el cliente puede **editar TODO su sitio desde cualquier dispositivo, para siempre**. No hay nada que instalar, mantener ni actualizar.

## 2. ¿Le instalo Node.js? ¿Git? ¿GitHub Desktop?

- **Node.js: NO** — solo sirve para el servidor de desarrollo local (el `preview.cmd`). El cliente jamás lo necesita.
- **Git (línea de comandos): NO** — el panel hace los commits por ella.
- **GitHub Desktop: NO recomendado** — es TU herramienta de desarrollador. En manos del cliente agrega riesgo (un push accidental fuera del panel puede romper el sitio) y complejidad. El editor visual ES su "git".

> **¿Y los archivos `preview.cmd` y `Abrir panel (local).cmd`?** Son herramientas **del desarrollador** (levantan un servidor local para probar cambios ANTES de publicar). El cliente NO los usa ni los necesita: su panel está en internet, en `https://laboutiquecatydog.com.ar/admin/editor.html`. No tiene que levantar ningún "localhost" nunca. Si encuentra esos archivos en la copia de respaldo, que los ignore.

> Si algún día otro desarrollador continúa el proyecto, ESE desarrollador instala git/Node — y encuentra todo documentado en el README.

## 3. ¿Es mejor que ejecute todo en local con git?

**No — el flujo del cliente es 100 % web.** Ella edita en el panel de producción, publica, y listo. Ejecutar en local solo tiene sentido para desarrollar (vos). Para el cliente, "local" es agregar pasos y confusiones sin ningún beneficio.

## 4. ¿Para qué sirve el pendrive entonces?

Como **respaldo físico** de entrega (buena práctica), NO como requisito. Grabale:

1. **Copia completa del proyecto** (la carpeta, sin `_backup/`) — por si algún día quiere auditoría o cambio de proveedor.
2. `guias/` — el manual del panel, el informe de seguridad y la guía de presentación.
3. **Un archivo de credenciales** (preferiblemente un sobre cerrado o gestor de contraseñas) con: usuario/contraseña del panel, datos de la cuenta técnica de GitHub y sus códigos de recuperación, usuario/contraseña de Cloudflare y el mail asociado.

> Aclarale: "esto es un respaldo; tu página funciona igual sin el pendrive".

## 5. El acceso al panel

- **Ícono de usuario (arriba a la derecha de la web):** abre el panel. Sigue pidiendo login con usuario y contraseña.
- **Botón «Filtros»** junto al buscador del catálogo: pliega/despliega los grupos de filtros (Perros/Gatos + categorías) para que no ocupen pantalla; la selección elegida no se pierde.
- **Soporte:** ícono de auriculares en el pie de la web, en la barra superior del panel y «¿Problemas para entrar? Ir a soporte» en el login → `estalingradocorp.com.ar/soporte/soporte.html` (pestaña nueva).
- **Forma principal:** el link `…/admin/editor.html` guardado como **marcador/favorito** en su navegador y su celu (enseñale a guardarlo en la pantalla de inicio del celu — es un atajo de navegador, se llama "Agregar a la pantalla principal").
- `/admin/` también redirige al panel.
- Recordale: la sesión vive en la pestaña; si la cierra, vuelve a "Iniciar sesión".

## 5.b — Cómo carga y clasifica productos el cliente (para explicarle en la reunión)

El catálogo de la web tiene **dos grupos de filtros** (por mascota y por categoría de producto), **buscador**, **contador** y aviso cuando no hay resultados. Todo eso se arma solo a partir de lo que el cliente marca en el panel.

**Dónde se hace cada cosa:**

| Qué quiere hacer | Dónde lo hace en el panel |
|---|---|
| Cargar un producto | Sección **Productos** → modo **Editar** → botón **«Agregar producto»**, en la barra de filtros después de «Sin foto» (elegí la foto y después completá título, descripción, precio, fotos y presentación) |
| Marcar para qué mascotas sirve | En la ventanita del producto → **«Para qué mascotas»** → casillas **Perros** / **Gatos**. Si no marca ninguna, sirve para todas (botón «Todos») |
| Marcar a qué categoría pertenece | En la ventanita del producto → **«Categorías de producto»** → casillas (Alimentos, Descanso, Transporte, Accesorios, Juguetes…). Un producto puede estar en **varias** a la vez |
| Crear una categoría nueva | En la sección **Productos** (modo **Editar**), bloque **«Categorías de producto»** → «+ Nueva categoría», y le ponés el nombre. Las categorías se ven como píldoras, igual que los filtros de la web |
| Renombrar una categoría | En ese mismo bloque: escribís el nombre nuevo en la píldora y listo (no se rompe lo que ya está cargado) |
| Quitar una categoría | En ese mismo bloque: botón **✕** de la píldora. Los productos que la usaban quedan sin esa categoría |
| Agregar varias fotos de una vez | Hay dos formas, y **las dos cargan todas las fotos**: (1) en la galería, tocás varias (✓) y confirmás con el contador + botón junto a «Subir desde la PC»; (2) en «Subir desde la PC» elegís **varios archivos de una vez** en el explorador. Cada foto pasa por el editor de recorte (encuadre y zoom) una por una —vas a ver «Imagen 2 de 4», etc.— y al terminar **todas quedan cargadas**: en un producto, todas como fotos suyas; en el carrusel o las tarjetas, cada una como foto nueva |
| Poner un producto arriba de todo | En la ventanita del producto → interruptor **«Destacado»** |
| Poner el precio | Campo **«Precio (opcional)»**: si escribe un número (12000) sale `$12.000`; también acepta `20.000` y `20.000,50`. Si escribe un texto ambiguo («Desde $8.000») el sistema **no se inventa un importe**: lo deja como *precio a consultar* y el total del pedido queda pendiente de confirmación |
| Poner la presentación (formato, peso, tamaño) | En la ventanita del producto → campo **«Presentación (opcional)»** (ej.: «Bolsa de 15 kg»). Sale en la tarjeta del catálogo y en el pedido de WhatsApp |
| Cambiar el texto con el que se abre el pedido | Pestaña **«Datos del local»** → bloque **«Mensaje general de pedidos por WhatsApp»** (mensaje inicial + cierre opcional, con vista previa en vivo). Es el **único** lugar: ya no hay un mensaje por producto |

> **El «Identificador del producto»** que aparece arriba en la ventanita es un **código interno** que el sistema genera solo y **no se puede editar** (se muestra en gris). Sirve para que el carrito reconozca el producto aunque le cambien el nombre o el precio. **Decírselo al cliente para que no intente tocarlo.**

**La idea clave para explicarlo:** una categoría **no es una carpeta con productos dentro**: es una **etiqueta** que se le pone a cada producto. Si sube tres marcas de alimento, son tres productos sueltos y a los tres les tilda «Alimentos»; el filtro «Alimentos» de la web los muestra juntos sin que haya que armar nada más. Los filtros se combinan: **mascota Y categoría** (perros + alimentos), y **Perros O Gatos** dentro del mismo grupo.

**Tip para la reunión:** carguen un producto real con el cliente (una marca de alimento que venda) y muéstrenle cómo aparece cuando toca el filtro. Es la forma más rápida de que se entienda.

## 5.c — El carrito de pedidos (publicado el 2026-12-19)

La web ahora tiene un **carrito**: cada producto tiene un botón **«Agregar al carrito»**, el canasto del header muestra cuántas unidades hay, y el pedido se manda a WhatsApp con **un solo botón**.

**Lo que hay que explicarle al cliente:**

| Qué | Cómo funciona |
|---|---|
| Armar el pedido | «Agregar al carrito» en cada tarjeta → el canasto del header (arriba a la derecha) muestra el contador → se abre el panel con el detalle, las cantidades y el total |
| **El pedido se guarda solo** | Queda en el navegador (`localStorage`): si recarga o cierra y vuelve a abrir, el pedido sigue ahí. Si tiene dos pestañas abiertas, se actualizan solas |
| **Los precios los manda el catálogo** | Si cambió el precio de un producto que ya está en el pedido, se le avisa («el precio cambió») y **tiene que confirmarlo** antes de enviar. El sistema nunca usa un precio viejo |
| Producto que ya no existe | Se marca **«No disponible»** y no se manda en el pedido |
| Producto sin precio | Se puede agregar igual: conserva el texto original (por ejemplo, «Desde $8.000») o indica **«Precio a consultar»**. Si hay importes conocidos, el total los suma; si no hay ninguno, muestra **«A confirmar»** en lugar de `$0`. Debajo se aclara cuántos quedan por confirmar y el mensaje de WhatsApp lleva la suma con la aclaración de lo que falta |
| **Pedidos largos** | No se cortan nunca: si el mensaje es largo, se avisa y está el botón **«Copiar el pedido»** para pegarlo en el chat |
| **Abrir WhatsApp no vacía el carrito** | El pedido queda guardado hasta que el cliente (o el comprador) vacía el carrito a propósito |
| Los botones de WhatsApp de siempre | Los del header, el hero, el pie y el botón flotante **siguen siendo consulta general**: no cambian |

**Para el cliente:** el **precio es opcional**: si un producto no tiene precio cargado, el carrito conserva el texto que haya o muestra «precio a consultar». El total suma solo importes conocidos y aclara abajo cuántos quedan por confirmar; si ninguno es conocido, dice «A confirmar». El sistema nunca inventa un importe. El texto con el que se abre el pedido se edita en **«Datos del local» → «Mensaje general de pedidos por WhatsApp»**, con vista previa.

> **Estado:** esta mejora está probada y **publicada el 2026-12-19** (assets `?v=242e31de`). Antes estaba
> solo en local: la tanda del 2026-11-22 nunca llegó a `main` (que seguía en `f3f3f8a` / `?v=1cbf82d2`, sin
> `js/carrito.js` ni `js/precio.js`). La revisión final corrigió la confirmación de cambios de precio, los
> identificadores al duplicar secciones, la persistencia, la vista previa y la accesibilidad; la publicación
> en GitHub Pages no cambia el Worker de Cloudflare.

## 5.d — Probar el carrito sin tocar el carrito de los visitantes

En la barra superior del panel hay un botón **«Probar carrito»**. Abre una ventana aparte con los productos del borrador actual para comprobar el flujo completo: agregar, cambiar cantidades, quitar, vaciar, ver el total y revisar el mensaje de WhatsApp.

**Lo importante para explicarle al cliente:**

- La prueba usa **los cambios del borrador**, aunque todavía no estén publicados.
- **No modifica el carrito de los visitantes**: no usa la clave `BQ_CARRITO` ni comparte el pedido con el sitio público.
- Al cerrar la ventana (X, Escape o clic afuera), la prueba se borra y empieza de nuevo.
- Si edita un precio, un título o una foto y vuelve a abrir la prueba, ve el resultado nuevo. Deshacer y rehacer también se reflejan.

Es la forma segura de comprobar un cambio de precio o de mensaje **sin ensuciar el carrito real**.

## 5.e — Publicar las historias de los clientes (“Nuestros clientes”, publicado el 2026-12-19)

En el panel hay una pestaña nueva llamada **«Clientes»** (panel → Clientes). Desde ahí se cargan las fotos de los clientes con sus mascotas, los productos que compraron y el testimonio. La subpágina `/clientes/` y la pestaña están publicadas desde el 2026-12-19, pero `data/clientes.json` está vacío (`historias: []`) hasta que el negocio cargue historias reales con consentimiento.

**Lo importante para explicarle al cliente:**

- **Cada historia se publica solo si está en las tres condiciones**: **aprobada** + **visible** + **con consentimiento**. Si falta alguna, **no sale en la web** y el panel lo avisa con el motivo exacto («Falta el consentimiento para publicar», «La historia está oculta», «La historia todavía no está aprobada»).
- **El consentimiento es real, no un nota al pie**: se marca una casilla y se anota **fecha** y **origen** (por ejemplo, «WhatsApp», «Instagram»). Conviene guardar el mensaje o el «OK» de la persona en un lugar accesible (WhatsApp, correo) para tener respaldo.
- **El texto alternativo de la foto es obligatorio**: sin él la historia tampoco se publica. Describe la foto («Marta con su perro Toto en el parque»).
- **La fecha de la historia** define en qué punto de la trayectoria aparece (por defecto es el día en que la cargás). Si una historia es más vieja, editá esa fecha y se acomoda sola.
- **Retirar rápido**: ocultar la historia (icono de ojo) la saca de la web sin borrar el registro; si la persona lo pide, se elimina.
- **Los productos** se eligen de la lista del catálogo (no se escriben a mano): se guardan con su identificador, así que si el negocio renombra un producto, el enlace sigue funcionando.
- **Privacy**: se muestran nombre o alias, mascota y testimonio. **No** se cargan datos sensibles (teléfono, DNI, dirección).
- Con **consentimiento de la web** no implica permiso para **redes sociales**: son alcances distintos; si se va a publicar en redes, se registra aparte.

En la web, las historias viven en la subpágina **`/clientes/`** y se muestran como una **trayectoria**: una línea de tiempo que empieza con la primera historia y **crece hacia abajo** a medida que se cargan más (la más antigua arriba). No hay filtros ni botón de «compartir»: no parece un catálogo, parece el camino que hacen los clientes con la tienda. La portada muestra una franja chica con 3 fotos y un botón «Ver todas las historias». El enlace «Clientes» de la cabecera y del pie, la franja y la subpágina muestran contenido **solo si hay historias publicables**: con `data/clientes.json` vacío el menú no muestra «Clientes», la portada no dibuja la franja y `/clientes/` avisa «Todavía no hay historias publicadas. Volvé pronto.» (contador «0 historias»). El texto del inicio (eyebrow) es **«Todo para ellos.»**.

> **Pendiente antes de publicar la primera foto real:** revisar con el cliente el aviso de privacidad (`privacidad.html`) para incorporar el criterio de fotos de personas. Ese archivo **no se tocó** en esta tanda.

### Borradores viejos (ya se adaptan solos)

El panel guarda un **borrador automático en el navegador**. Si ese navegador se usó antes del cambio de categorías, el borrador tiene el **formato anterior** (sin bloque de categorías). Desde el 2026-11-08 el panel **lo migra solo al abrir**: el bloque aparece, las etiquetas viejas se conservan como categorías y queda marcado como borrador («Cambios sin publicar») para revisarlo antes de publicar. Nada se pierde ni se publica solo. Si aun así no aparece el bloque, pulsar **«Descartar»** (borra el borrador y recarga lo publicado) y volver a abrir la sección Productos en modo **Editar**.

## 6. Checklist de la reunión de entrega

### Antes de la reunión (técnico)

- [x] **Worker de login desplegado con mensajes claros.** El bundle de `tools/worker-editor.js` conserva el flujo OAuth heredado (`repo,user` como alcance predeterminado) y agrega el modo principal `provider=password`. El parche del `401` fue desplegado el 2026-11-22 sin cambiar bindings ni secretos.
- [x] Push a producción y **verificar los 404** de la documentación interna: `/BITACORA.md`, `/README.md`, `/guias/*`, `/tools/*` y `/preview.cmd` → **404 verificado en producción**.
- [x] Verificar que dan **200**: `/privacidad.html`, `/404.html`, `/manifest.json` → **verificado**.
- [x] Verificar que la rama `main` está protegida (force-push y borrado bloqueados) → **verificado**.
- [x] Probar el login con una cuenta **sin** permiso de escritura → la rechaza con el mensaje claro y borra el token de la sesión → **4/4 pruebas OK**.
- [x] Login real end-to-end del modo principal: formulario `/auth` → validación en el Worker → redirect al panel con `#access_token` → publicación por API de GitHub. El flujo OAuth heredado solo se conserva como compatibilidad y no es el acceso operativo del cliente.
- [ ] ~~Trasladar la cuenta técnica y el Worker a las cuentas del cliente~~ → **descartado por ahora**: la llave se queda en la cuenta del desarrollador (sección 0). Queda documentado por si el cliente lo pide.
- [x] **Prueba de escritura** con el token técnico: el camino real de escritura contra la API de GitHub quedó verificado (rama de prueba + `PUT /contents` con el mismo formato que usa el panel → commit `b81b5b23`, rama borrada después, `main` intacto).
- [x] **Worker: login con credenciales incorrectas que muestra un mensaje**. El bundle real de `tools/worker-editor.js` fue desplegado; el POST incorrecto devuelve `401` HTML con «Usuario o contraseña incorrectos. Probá de nuevo.» y el login correcto conserva el redirect `302` al editor con `#access_token`. Ver «Cómo actualizar el Worker sin romper el login», sección 0.
- [ ] Dar de alta al cliente en el panel con su propia cuenta y **practicar un cambio real** (texto + foto) → ver checklist de la reunión.
- [ ] **Verificar en el navegador del cliente que el panel muestra el bloque «Categorías de producto»** en la sección Productos. Si no aparece, pulsar **«Descartar»** (borra el borrador viejo) y recargar → ver la sección 5.b. Con el cliente delante, para que lo practice él mismo.

> **El sitio publicado no necesita que se actualice nada a mano:** el panel publica con un commit a `data/pagina.json`, `data/sitio.json` y/o `data/clientes.json`, y GitHub Pages reconstruye solo en ~1 minuto. La documentación interna (bitácora, README, guías) **no se publica** y no influye en la web.

### En la reunión (con el cliente)

- [ ] Entregar credenciales (sobre cerrado o gestor de contraseñas) y verificar que el cliente **inicia sesión él mismo** desde su propio celu.
- [ ] Activar 2FA juntos y guardar los códigos de recuperación.
- [ ] Guardar el marcador del panel en el celu del cliente.
- [ ] Practicar con él/ella un cambio real (un texto + una foto) y publicarlo.
- [ ] Practicar la carga de un producto **clasificado** (mascota + categoría + precio) y mostrar cómo la web lo filtra.
- [ ] Mostrar el bloque **«Categorías de producto»** (crear una categoría nueva y asignársela a un producto) → dejar claro que esa es la lista que ve la gente en los filtros debajo del buscador.
- [ ] Mostrar el **carrito de pedidos** (agregar dos productos, cambiar cantidades, ver que el pedido se conserva al recargar y enviarlo por WhatsApp) y el bloque **«Mensaje general de pedidos por WhatsApp»** en «Datos del local» (ver sección 5.c) → dejar claro que el **«Identificador del producto» no se toca**.
- [ ] Mostrar **«Probar carrito»** desde el panel: agregar un producto, cambiar una cantidad y cerrar la prueba → explicar que **no toca el carrito de los visitantes** (ver sección 5.d).
- [ ] Mostrar la pestaña **«Clientes»**: cargar una historia de prueba, **desmarcar el consentimiento** (el aviso debe decir que no se va a publicar) y **volver a marcarlo** → explicar que el consentimiento es lo que habilita la publicación (ver sección 5.e).
- [ ] **Cargar los precios** de los productos que los tengan (es **opcional**: sin precio, el carrito muestra «precio a consultar» y el total suma solo los que tienen precio, con la aclaración debajo de cuántos falta confirmar).
- [ ] Mostrar el botón **«?»** del panel y regalarle el `guias/` impreso o en PDF.
- [ ] Dejar el pendrive de respaldo.
- [ ] Aclarar el plan de soporte acordado (ej.: ajustes incluidos por 30 dias).
- [ ] Explicar el modelo de seguridad en 30 segundos: "la web es pública (se puede ver el código), pero solo el login autorizado del panel puede publicar; GitHub registra cada cambio en el historial".

## 7. Qué hacer si mañana te llamás "desaparecido"

Nada se pierde: el repositorio, el código y la documentación están respaldados en la cuenta técnica de Estalingrado Corp; el código es estándar (HTML/CSS/JS sin dependencias) y está documentado (README + bitácora). Cualquier desarrollador autorizado puede continuar.

La infraestructura crítica es la **llave del login** (Worker, secretos y acceso de publicación): si el desarrollador se ausenta, se entrega el usuario/contraseña del panel y, si hace falta, se rota el token técnico de GitHub sin cambiar el sitio. El traspaso de la infraestructura está documentado en la sección 0.

---

## 8. Si el negocio compra un dominio propio

El dominio propio ya está activo en `https://laboutiquecatydog.com.ar/`. El repositorio conserva el nombre `laboutiquecatydog.github.io` como origen de Pages y el dominio propio se agrega mediante `CNAME`, sin reemplazar la estructura del proyecto.

> Los `.ar` **solo se compran en NIC Argentina** (`nic.ar`), no en Cloudflare ni en GitHub. Cloudflare se usa después como zona de DNS. Detalle completo en la sección 0.

1. **Registrar en NIC.ar** con el CUIT del titular: `laboutiquecatydog.com.ar` ($8.500/año) es el recomendado; `laboutiquecatydog.ar` cuesta $25.500/año. El titular debe poder iniciar sesión en Trámites a Distancia (Clave Fiscal nivel 2) y, si el developer tramita en su nombre, necesita **nivel 3** + apoderamiento. Datos que hay que pedirle al cliente: CUIT, Clave Fiscal, razón social, domicilio legal, teléfono, email, DNI del representante.
2. **Delegar en Cloudflare**: NIC.ar → *Delegar* → los 2 nameservers que muestra la zona de Cloudflare. Ojo: los nameservers no se inventan, se leen de la zona.
3. **Cloudflare DNS** (solo A y CNAME; sin reglas de caché):
   - `@` → A → `185.199.108.153`, `185.199.108.109`, `185.199.108.110`, `185.199.108.111`
   - `www` → CNAME → `laboutiquecatydog.github.io`
   - SSL/TLS → **Full (strict)** · Rules → 301 de `www` → dominio naked (si no, "Too many redirects")
   - **Sin HSTS todavía** hasta que el HTTPS propio esté verificado.
4. **GitHub** → repo → Settings → Pages → **Custom domain** → el dominio naked → Save. GitHub crea el `CNAME` y pide verificar con el TXT `_github-pages-challenge-laboutiquecatydog.github.io`.
5. **Cloudflare Worker — verificación**: Settings → Variables → `ALLOWED_DOMAINS` debe incluir el dominio desde el que se abre el editor (por ejemplo, `laboutiquecatydog.com.ar, www.laboutiquecatydog.com.ar`). Sin ese dominio, el login rebota con *"error de acceso"*.
6. **Archivos del repo con URLs absolutas** (4 lugares):
   - `index.html`: `link rel="canonical"`, `og:url`, `og:image`, `twitter:image`
   - `robots.txt`: la línea `Sitemap: ...`
   - `sitemap.xml`: el `<loc>`
   - `js/main.js`: el link de ayuda que aparece si se abre el `index.html` con doble clic
   (las URLs de SEO que se calculan en vivo ya toman el dominio nuevo solas, pero conviene actualizarlas para los rastreadores que no ejecutan JavaScript).
7. **Verificar**: la web abre en el dominio nuevo con HTTPS, el panel entra con usuario y contraseña, y `Publicar` sigue funcionando (el `CNAME` que crea GitHub hay que commitearlo si GitHub no lo hace solo).
8. **Search Console**: mover el sitemap al dominio nuevo (el sitio se mantiene en las dos direcciones; la canonical apunta a la nueva).

**Transferencia y renovación:** si el dominio quedó a nombre del desarrollador, se transfiere al cliente sin cargo una vez que entregue su CUIT (el arancel de transferencia de NIC es el mismo que el del alta). La **renovación es anual y se hace en NIC.ar**, no en Cloudflare → recordatorio en el calendario.

> **Estado verificado el 2026-11-19:** el dominio ya está en producción en `https://laboutiquecatydog.com.ar/` (registrado en NIC.ar, DNS en Cloudflare, `CNAME` de GitHub Pages, Worker con el dominio en `ALLOWED_DOMAINS` y URLs absolutas migradas). Comprobado hoy: `http://` → **301** a `https://` (HTTPS forzado, activo) · `www` → **301** al ápex, sin loops · ápex → **200** · panel → **200**. **Queda por revisar en el panel de Cloudflare:** que **Web Analytics** esté desactivado (inyecta un beacon que la CSP bloquea y que contradice el aviso de privacidad) — no se puede comprobar desde afuera.

---

## 9. Documentos legales y pendientes con el cliente

### Lo que ya está hecho (sin nada pendiente del cliente)

| Documento | Dónde | Para qué |
|---|---|---|
| `terminos.html` | publicado en la web |quién es el responsable, naturaleza del sitio, precios, propiedad intelectual, reclamos, ley aplicable |
| `privacidad.html` | publicado en la web | aviso de privacidad (Ley 25.326) con responsable, cookies y contacto |
| `LICENSE` | raíz del repo (**no se publica**) | evidencia pública de titularidad: copyright de Estalingrado Corp, autoría a nombre de la empresa (sin nominación personal), licencia de uso al negocio |
| `guias/CONTRATO-LICENCIA-USO.md` | interno (**no se publica**) | modelo en blanco del contrato entre Estalingrado Corp y el cliente |
| `guias/AUTORIZACION-DOMINIO.md` | interno (**no se publica**) | autorización para registrar/administrar el dominio + datos que hay que pedirle al cliente |
| `guias/ESTADO-ACTUAL.md` | interno (**no se publica**) | informe de estado para revisión: cómo está hecho el proyecto, cómo funciona, qué se verificó, **problemas conocidos** y pendientes por área |

### Los dos motivos por los que existen los documentos internos

1. **Reservar los derechos del software.** El código es estándar (HTML/CSS/JS sin dependencias) y el repo es público: sin documento, cualquiera puede copiarlo y publicarlo como propio. El `LICENSE` + el contrato lo cubren.
2. **Que el negocio no dependa del desarrollador.** Si mañana el developer "desaparece", el cliente tiene el contrato, el `LICENSE`, la autorización del dominio y el respaldo en la cuenta de la empresa.

### Pendientes que requieren al cliente

- [ ] **Firmar el contrato de licencia de uso** (se completa e imprime **fuera del repo**: el repositorio es público y no lleva CUIT, razón social, domicilio fiscal ni honorarios). **No se firma ahora**: la web funciona sin él y la reserva de derechos del software ya está cubierta por el `LICENSE` público. Se firma en la reunión de entrega, en este orden: autorización del dominio → traspaso de dominio y cuentas → contrato.
- [ ] **Entregar los datos de inscripción**: CUIT, Clave Fiscal nivel 2, razón social, domicilio legal, teléfono, email, DNI del representante.
- [ ] **Decidir la titularidad del dominio.** Hoy `laboutiquecatydog.com.ar` está **a nombre del desarrollador**. Dos caminos: (a) el cliente lo registra/transfiere a su nombre con su CUIT (NIC.ar: $8.500, tiene 4 días corridos para aceptar la transferencia y debe haber entrado antes a Trámites a Distancia) o (b) se mantiene a nombre del desarrollador y el cliente firma la **autorización** (`guias/AUTORIZACION-DOMINIO.md`), con compromiso de transferencia en 30 días una vez que entregue su CUIT.
- [ ] **Confirmar el texto del libro de reclamos virtual** con el contador (la Ley 27.266 no se pudo verificar en fuente oficial: `argentina.gob.ar` estaba caído) antes de darlo por exacto.
- [ ] **Completear los datos de la Empresa** cuando Estalingrado Corp tenga inscripción en ARCA: domicilio y CUIT (hoy no están en ningún documento público, a propósito).

### Lo que se decidió del lado de la Empresa

- El pie de la web dice **"Desarrollo y operación: Estalingrado Corp"** y la línea de copyright la tiene Estalingrado Corp: la reserva de derechos es de la empresa, no del nombre comercial del negocio. El negocio sigue apareciendo con su marca en todo el sitio.
- **Nada sensible en el repositorio público**: ni CUIT, ni razón social, ni domicilio fiscal, ni honorarios, ni datos del cliente.

---

## 10. Que la gente encuentre el sitio: Search Console y Google Business Profile

El sitio ya está en producción con el dominio propio; lo que falta es que Google lo indexe y que el local aparezca en las búsquedas locales ("pet shop cerca mío"). Son dos tareas separadas: la primera la puede hacer el desarrollador en 10 minutos; la segunda requiere al cliente (o alguien de su confianza).

### 10.1 — Google Search Console (propiedad del dominio)

1. Entrar a <https://search.google.com/search-console> con la cuenta de Google que se vaya a administrar.
2. **"Agregar propiedad"** → tipo **"Dominio"** (no "Prefijo de URL") → escribir `laboutiquecatydog.com.ar` → **Continuar**.
3. Google muestra un **registro TXT** de verificación (tipo `google-site-verification=...`).
   - En Cloudflare: **DNS → Registros → Añadir registro** → **Tipo: TXT** · **Nombre: `@`** · **Contenido: el valor que dio Google** · TTL Automático → **Guardar**.
   - Los TXT **no** se proxied: la nube queda gris siempre.
4. Volver a Search Console → **Verificar**. Puede tardar unos minutos.
5. **Sitemaps** (menú lateral) → escribir `sitemap.xml` → **Enviar**. El archivo ya apunta al dominio nuevo (`https://laboutiquecatydog.com.ar/sitemap.xml`) ✓.
6. **Inspección de URL** → escribir `https://laboutiquecatydog.com.ar/` → **Solicitar indexación**.
7. **La propiedad anterior** (`https://laboutiquecatydog.github.io/`, tipo prefijo) ya no sirve para nada: esa URL ahora redirige al dominio propio. Se puede borrar de Search Console y dejar solo la del dominio.

### 10.2 — Google Business Profile (la ficha del local)

Es lo que hace que el negocio aparezca en el mapa cuando alguien busca "pet shop Salta" o "tienda de mascotas cerca mío".

1. Entrar en <https://www.google.com/business/> → **"Agregar ubicación"**.
2. **Nombre del negocio**: `La Boutique Cat & Dog` (tiene que coincidir **exactamente** con el letrero del local).
3. **Categoría principal**: "Tienda de mascotas" (y secundarias: "Tienda de productos para mascotas", "Veterinario" solo si realmente ofrecen ese servicio).
4. **Dirección y zona de servicio**: el local en Diario La Nación y Diario El Litoral, B.º Periodista, Salta.
5. **Teléfono** y **horarios** → deben ser **idénticos** a los de la web y a los de Instagram (NAP consistente: nombre, dirección y teléfono iguales en todos lados).
6. **Fotos**: logo, vidriera y productos. Google penaliza las fichas sin fotos.
7. **Verificación**: Google manda una postcard o un SMS/llamada → puede tardar días o semanas. Se puede hacer el alta antes y completar después.

### 10.3 — Otros pendientes de presencia digital

- **Bing Webmaster Tools**: se importa la web desde Search Console en 2 clics (recomendado, gratis).
- **Actualizar los enlaces viejos**: códigos QR impresos, cartelería, la bio de Instagram, el WhatsApp de contacto y los marcadores del panel → que apunten a `https://laboutiquecatydog.com.ar/`. La URL anterior sigue redirigiendo, pero conviene dejar todo en el dominio definitivo.
- **Recordatorio anual**: la renovación del `.com.ar` se hace en **NIC.ar** (no en Cloudflare) → poner un recordatorio en el calendario para renewing.
- **El dominio a nombre del cliente**: hasta que entregue su CUIT, el `.com.ar` sigue a nombre del desarrollador. Mientras tanto, la **autorización** firmada (`guias/AUTORIZACION-DOMINIO.md`) es lo que amarra el vínculo.

