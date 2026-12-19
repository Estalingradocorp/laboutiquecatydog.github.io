# Informe de seguridad — La Boutique Cat & Dog

> **Documento interno** (no se publica: `guias/` está excluido de la publicación y bloqueado en `robots.txt`).
> Fecha: **2026-11-22** (actualización del estado del Worker; **actualizado el 2026-12-19** con la mitigación local del login y el pendiente de Cloudflare). Alcance: código del repo (sitio público, panel visual, servidor local y los endpoints `/__local/*`) más la validación del bundle del Worker capturado. El parche del `401` fue desplegado por el CEO en Cloudflare; este informe no ejecutó requests de escritura ni cambios de secretos.
> Metodología: análisis estático sobre el código + pruebas acotadas en local (Edge headless + peticiones directas). Un hallazgo requiere **frontera de confianza + resultado concreto**; lo demás se marca como observación o `needs_validation`.

---

## Resumen ejecutivo

| # | Hallazgo | Prioridad | Estado |
|---|---|---|---|
| 1 | **CSRF local**: cualquier web podía escribir archivos en la PC mientras corre el servidor local (y subir SVG con script) | **Media** | ✅ **Corregido** (origen + Content-Type + sin `svg`) |
| 2 | **XSS almacenado** vía `footer.empresaUrl` (esquema `javascript:` sin validar) | **Media** | ✅ **Corregido** (`hrefSeguro()`) |
| 3 | Worker `401` vacío ante credenciales incorrectas → página en blanco sin mensaje | Baja (UX) | ✅ **Corregido y desplegado** el 2026-11-22 |
| 4 | El código del Worker **desplegado** no está en el repo | Media | ✅ **Resuelto**: bundle real capturado en `tools/worker-editor.js` y original respaldado; sin secretos |
| 5 | **Sin límite de intentos en el login del Worker** (S1 de la revisión 2026-12-04) | **P2 (medio)** | 🟡 **Mitigado en local el 2026-12-19** (3 fallos/min por IP en memoria → `429` con `Retry-After`, más cabeceras de auth; **sin desplegar**). La regla definitiva de 3 intentos/min por IP en `/auth` y las cabeceras defensivas P2 del sitio van en Cloudflare (pendiente; las administra el CEO) |

Verificado y **correcto**: escape sistemático de datos, CSP en sitio y panel, token solo en `sessionStorage` dirigido únicamente a `api.github.com`, servidor local en `127.0.0.1` con bloqueo de path traversal, sin secretos en el repo, documentación interna no publicada, cero dependencias.

---

## Hallazgo 1 — CSRF local: escritura de archivos desde cualquier web (Media)

**Dónde:** `tools/serve.js` — `POST /__local/guardar`, `POST /__local/subir-imagen`, `GET /__local/imagenes`.

**Frontera:** principal de menor confianza (un sitio web arbitrario que el usuario visita) → recurso de mayor confianza (archivos en disco de la máquina del desarrollador).

**Problema:** los handlers aceptaban cualquier `POST` sin validar `Origin`, `Referer` ni `Content-Type`. Un pedido cruzado con un `Content-Type` simple (`text/plain`) **no dispara preflight CORS** y llegaba al servidor, que parseaba el cuerpo como JSON y escribía el archivo. Además, la subida de imágenes aceptaba la extensión **`svg`**: un SVG con `<script>`, servido como `image/svg+xml` y abierto directo, ejecuta script en el origen `localhost:8080` (XSS almacenado en el origen local, que además puede llamar a `/__local/guardar`).

**Explotación (antes del arreglo):** usuario con `preview.cmd` corriendo visita una web trampa → la web hace `fetch("http://localhost:8080/__local/guardar", { method: "POST", headers: {"Content-Type":"text/plain"}, body: '{"archivo":"data/pagina.json","contenido":"…"}' })` → sobrescribe el catálogo local. O sube `assets/img/x.svg` con script y luego lo navega.

**Corrección aplicada:**
- Exigir **origen local** (`Origin` ausente o `http://localhost[:puerto]` / `http://127.0.0.1[:puerto]`) en los tres endpoints.
- Exigir **`Content-Type: application/json`** en los POST (un pedido cruzado con ese tipo dispara preflight, que el servidor no aprueba → bloqueado por el navegador).
- Rechazar `svg` en la subida (las subidas reales son JPEG/PNG generadas por canvas).

**Verificación:** con `Origin` forjado real (Node directo): cruzado → `403`, sin preflight (`text/plain`) → `403`, legítimo → `200`, `svg` → `400`. El navegador no permite forjar `Origin` desde JS (header prohibido); la prueba con navegador confirmó el resto.

## Hallazgo 2 — XSS almacenado vía `empresaUrl` (Media)

**Dónde:** `js/render.js` — `buildFooter()`.

**Problema:** el `href` de la huella legal usaba `a()` (solo escapa `& < > "`), que **no valida el esquema**. Todas las demás URL del sitio usan `hrefSeguro()` (solo `#`, rutas internas, `https:`, `mailto:`, `tel:`). Un valor `javascript:alert(document.domain)` en `footer.empresaUrl` (editable desde el panel «Datos del local») se renderizaba tal cual y ejecutaba script en el origen del sitio al hacer clic en el copyright.

**Nota de confianza:** el editor del panel ya tiene escritura sobre el repo, pero el dato es *contenido*, no código: un enlace `javascript:` supera esa confianza y ejecuta código en visitantes. Por eso se corrige en el lugar donde se construye la URL, no en el editor.

**Corrección aplicada:** `href="' + hrefSeguro(f.empresaUrl) + '"`. Verificado: el HTML servido no contiene `javascript:`.

## Hallazgo 3 — Worker: `401` vacío ante login incorrecto (Baja, externo)

**Dónde:** Worker desplegado (`sveltia-cms-auth.nicotips27.workers.dev`), fuera de este repo.

**Problema (observado):** POST con credenciales incorrectas → `401` sin cuerpo → el navegador muestra una página **totalmente en blanco**, sin mensaje. El usuario no puede distinguir «credenciales mal» de «algo roto».

**Corrección recomendada (en el repo del Worker):** devolver el formulario de login con el mensaje de error (la plantilla ya tiene `.err`) y status `401`, en vez de un cuerpo vacío.

**Estado:** el bundle real del Worker quedó capturado en el repo el 2026-11-21. `tools/worker-editor.js` ahora devuelve, ante credenciales falsas, el formulario HTML con status `401` y el mensaje **«Usuario o contraseña incorrectos. Probá de nuevo.»**; conserva `provider`, `client`, `redirect` y `site_id` para que el reintento no pierda contexto.

**Verificación local (sin tokens reales):** GET del formulario `200`; POST incorrecto `401` HTML con mensaje y campos ocultos; POST correcto `302` al editor con `#access_token`; el original conservado en `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js` mantiene el `401 text/plain` anterior.

**Estado remoto:** ✅ **desplegado el 2026-11-22**. El bundle capturado en `tools/worker-editor.js` fue pegado y desplegado en Cloudflare; el POST incorrecto devuelve `401` HTML con el mensaje y conserva el contexto del reintento. Las variables y secretos no se tocaron.

### Hallazgo 4 (2026-11-21) — código del Worker desplegado capturado (Resuelto en repo)

**Dónde:** `tools/worker-editor.js` y `_backup/worker-password-2026-11-21/worker-editor.deployed-original.js`.

**Resolución:** el bundle real con modo `provider=password` quedó incorporado al repo. El archivo actual es la base parcheada para el `401`; el original sin cambios quedó respaldado. Se verificó que el código solo menciona `env.ADMIN_USER`, `env.ADMIN_PASS`, `env.GITHUB_TOKEN` y `env.ALLOWED_DOMAINS`, sin valores reales de secretos.

**Estado:** ✅ resuelto dentro del repositorio y desplegado. El bundle activo conserva el flujo OAuth heredado y el modo principal `provider=password`; no se alteraron los secretos.

---

### Hallazgo 5 (2026-12-19) — Defensa del login en el Worker: mitigación local (P2, parcial)

**Dónde:** `tools/worker-editor.js` (`/auth`, modo `provider=password`).

**Problema (S1 de la revisión 2026-12-04):** sin límite de intentos, un script podía probar credenciales contra `/auth` sin restricción. La contraseña era el único control.

**Mitigación aplicada en local (sin desplegar):**
- Límite en memoria por IP (`CF-Connecting-IP`/`X-Forwarded-For`): **3 fallos en una ventana de 60 s**; el 4.º intento responde `429` con `Retry-After: 60` y un mensaje claro. Un login correcto limpia el contador.
- Cabeceras defensivas en las respuestas de auth (formulario, error y redirección): `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` y `Content-Security-Policy: frame-ancestors 'none'`.

**Verificación local (Node, sin credenciales reales):** fallos 1–3 → `401`; fallo 4 → `429` con `retry-after: 60`; login correcto desde otra IP → `302` con `#access_token`; `GET` del formulario → `200` con las cabeceras. `node --check` OK.

**Límite honesto:** al ser memoria por isolate del Worker, es una mitigación y no una garantía global. La regla **definitiva** es de **rate limiting en el borde de Cloudflare** (3 intentos/min por IP en `/auth`), junto con las cabeceras defensivas **P2** del sitio (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`), aceptadas para aplicar luego. Todo eso es configuración de Cloudflare, la administra el CEO y **no toca el repo**. El bundle desplegado sigue siendo el del 2026-11-22 (el push a `main` no despliega el Worker).

---

## Verificado correcto (con evidencia)

| Área | Sitio | Resultado |
|---|---|---|
| Escape de textos/atributos | `js/render.js` (`e()`, `a()`) | ✅ Todos los datos del JSON se escapan antes de interpolar |
| URL desde datos | `hrefSeguro()` en nav, tarjetas, redes, pie | ✅ Esquemas restringidos (excepción: Hallazgo 2, corregido) |
| WhatsApp / Maps | `js/main.js` | ✅ `encodeURIComponent` en número/mensaje/consulta |
| `innerHTML` | `render.js` | ✅ Solo asigna cadenas construidas con las funciones de escape |
| CSP del sitio | `index.html` | ✅ `script-src 'self'` + hash del único inline (verificado); JSON-LD exento correctamente |
| CSP del panel | `admin/editor.html` | ✅ `connect-src 'self' + api.github.com`; `frame-src 'self'` |
| Token de sesión | `admin/editor.js` | ✅ `sessionStorage`, se captura de `#` y se limpia con `replaceState`; destinos verificados: solo `api.github.com` (+ relativos locales) |
| Servidor local | `tools/serve.js` | ✅ Solo `127.0.0.1`; path traversal bloqueado (verificado con variantes codificadas); límite de tamaño por request |
| Secretos | repo completo | ✅ Barrido sin valores reales (solo nombres de variables); `.env` ignorado |
| Exposición | `_config.yml` + `robots.txt` | ✅ `guias/`, `tools/`, `LICENSE`, `*.cmd` no se publican |
| Dependencias | — | ✅ Ninguna (`node_modules` inexistente): superficie mínima; único tercero: Google Fonts (CDN, sin SRI) |
| Vista previa (iframe) | `admin/editor.js` | ✅ `same-origin` (`ORIGEN_SITIO = location.origin`); el ícono de acceso no se dibuja embebido |

## Observaciones (no vulnerabilidades)
- El repositorio es **público** (exigencia de GitHub Pages): código, datos e historial son visibles. Lo protegido es *quién puede publicar*: el token se entrega solo tras validar el login en el Worker y se usa únicamente contra `api.github.com`.
- El aviso de privacidad declara que no hay cookies ni analítica; Cloudflare Web Analytics está apagado — coherente.
- Activar 2FA en la cuenta técnica de GitHub de Estalingrado Corp sigue siendo una recomendación de operación.

## Pendientes de validación externa
1. Mantener `ADMIN_USER`, `ADMIN_PASS`, `GITHUB_TOKEN` y `ALLOWED_DOMAINS` exclusivamente como bindings de Cloudflare; nunca pegar sus valores en el repositorio.
2. En cualquier futuro redeploy, usar el bundle capturado en `tools/worker-editor.js` y conservar `keep_bindings: ["plain_text","secret_text"]`; después comprobar que el POST incorrecto devuelve `401` HTML, que el 4.º fallo seguido responde `429` con `Retry-After`, que el login correcto conserva el redirect `302` al editor con `#access_token` y que las respuestas de auth llevan las cabeceras defensivas. **El bundle de `tools/worker-editor.js` incluye cambios locales del 2026-12-19 aún no desplegados**; el Worker activo sigue siendo el del 2026-11-22.
3. **Cloudflare (pendiente, lo administra el CEO; sin tocar la cuenta ahora):** regla definitiva de rate limiting de **3 intentos/min por IP** en `/auth` (la del Worker es en memoria por isolate) y cabeceras defensivas **P2** del sitio: HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `frame-ancestors`.

> El dominio propio ya fue verificado con TLS válido, redirección `http:// → https://` activa y `www →` ápex sin loops; HTTPS ya no es un pendiente externo.
