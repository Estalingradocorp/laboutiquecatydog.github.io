var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
var supportedProviders = ["github", "gitlab"];
var providerScopes = {
  github: {
    default: "repo,user",
    separator: ",",
    allowed: ["repo", "public_repo", "user", "read:user", "user:email"]
  },
  gitlab: {
    default: "api",
    separator: " ",
    allowed: ["api", "read_api", "read_user", "read_repository", "write_repository"]
  }
};
var getScope = /* @__PURE__ */ __name((provider, requested, env) => {
  const { default: fallback, separator, allowed } = providerScopes[provider];
  let scopes = (requested ?? "").split(/[\s,]+/).filter(Boolean);
  const allowWorkflow = provider === "github" && env.GITHUB_ALLOW_WORKFLOW_SCOPE === "true";
  if (!allowWorkflow && scopes.includes("workflow")) {
    console.warn(
      `Ignoring the "workflow" scope for ${provider}; set GITHUB_ALLOW_WORKFLOW_SCOPE to "true" to allow it.`
    );
    scopes = scopes.filter((scope) => scope !== "workflow");
  }
  if (!scopes.length) {
    return fallback;
  }
  if (scopes.every((scope) => allowed.includes(scope) || allowWorkflow && scope === "workflow")) {
    return scopes.join(separator);
  }
  console.warn(
    `Ignoring the unsupported "${requested}" scope for ${provider}; requesting "${fallback}".`
  );
  return fallback;
}, "getScope");
var escapeRegExp = /* @__PURE__ */ __name((str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "escapeRegExp");
var getDomainPatterns = /* @__PURE__ */ __name((allowedDomains) => (allowedDomains ?? "").split(/,/).map((str) => str.trim()).filter(Boolean).map((str) => `^${escapeRegExp(str).replaceAll("\\*", ".+")}$`), "getDomainPatterns");
var serialize = /* @__PURE__ */ __name((value) => JSON.stringify(value ?? null).replaceAll("<", "\\u003c"), "serialize");
var outputHTML = /* @__PURE__ */ __name(({ provider = "unknown", token, error, errorCode, env = {} }) => {
  const state = error ? "error" : "success";
  const content = error ? { provider, error, errorCode } : { provider, token };
  return new Response(
    `
      <!doctype html><html><body><script>
        (() => {
          const trustedPatterns = ${serialize(getDomainPatterns(env.ALLOWED_DOMAINS))};
          const hasToken = ${serialize(!!token)};

          const isTrusted = (origin) => {
            try {
              const { hostname } = new URL(origin);

              return trustedPatterns.some((pattern) => new RegExp(pattern).test(hostname));
            } catch {
              return false;
            }
          };

          window.addEventListener('message', ({ data, origin }) => {
            if (data !== 'authorizing:${provider}') {
              return;
            }

            // Unlike the site_id parameter, which the caller supplies, the origin of a message
            // event is set by the browser and cannot be forged by the sender, so it’s the only
            // reliable indication of who opened this popup. An error carries no secret, so it’s
            // always passed through to keep the sign-in screen informative
            if (hasToken && trustedPatterns.length && !isTrusted(origin)) {
              return;
            }

            window.opener?.postMessage(
              'authorization:${provider}:${state}:${JSON.stringify(content)}',
              origin
            );
          });
          window.opener?.postMessage('authorizing:${provider}', '*');
        })();
      <\/script></body></html>
    `,
    {
      headers: {
        "Content-Type": "text/html;charset=UTF-8",
        // Delete CSRF token
        "Set-Cookie": `csrf-token=deleted; HttpOnly; Max-Age=0; Path=/; SameSite=Lax; Secure`
      }
    }
  );
}, "outputHTML");
var handleAuth = /* @__PURE__ */ __name(async (request, env) => {
  const { url } = request;
  const { origin, searchParams } = new URL(url);
  const { provider, site_id: domain, scope: requestedScope } = Object.fromEntries(searchParams);
  if (!provider || !supportedProviders.includes(provider)) {
    return outputHTML({
      env,
      error: "Your Git backend is not supported by the authenticator.",
      errorCode: "UNSUPPORTED_BACKEND"
    });
  }
  const scope = getScope(provider, requestedScope, env);
  const {
    ALLOWED_DOMAINS,
    GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET,
    GITHUB_HOSTNAME = "github.com",
    GITLAB_CLIENT_ID,
    GITLAB_CLIENT_SECRET,
    GITLAB_HOSTNAME = "gitlab.com"
  } = env;
  const domainPatterns = getDomainPatterns(ALLOWED_DOMAINS);
  if (domainPatterns.length && !domainPatterns.some((pattern) => new RegExp(pattern).test(domain ?? ""))) {
    return outputHTML({
      env,
      provider,
      error: "Your domain is not allowed to use the authenticator.",
      errorCode: "UNSUPPORTED_DOMAIN"
    });
  }
  const csrfToken = globalThis.crypto.randomUUID().replaceAll("-", "");
  let authURL = "";
  if (provider === "github") {
    if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
      return outputHTML({
        env,
        provider,
        error: "OAuth app client ID or secret is not configured.",
        errorCode: "MISCONFIGURED_CLIENT"
      });
    }
    const params = new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      scope,
      state: csrfToken
    });
    authURL = `https://${GITHUB_HOSTNAME}/login/oauth/authorize?${params.toString()}`;
  }
  if (provider === "gitlab") {
    if (!GITLAB_CLIENT_ID || !GITLAB_CLIENT_SECRET) {
      return outputHTML({
        env,
        provider,
        error: "OAuth app client ID or secret is not configured.",
        errorCode: "MISCONFIGURED_CLIENT"
      });
    }
    const params = new URLSearchParams({
      client_id: GITLAB_CLIENT_ID,
      redirect_uri: `${origin}/callback`,
      response_type: "code",
      scope,
      state: csrfToken
    });
    authURL = `https://${GITLAB_HOSTNAME}/oauth/authorize?${params.toString()}`;
  }
  return new Response("", {
    status: 302,
    headers: {
      Location: authURL,
      // Cookie expires in 10 minutes; Use `SameSite=Lax` to make sure the cookie is sent by the
      // browser after redirect
      "Set-Cookie": `csrf-token=${provider}_${csrfToken}; HttpOnly; Path=/; Max-Age=600; SameSite=Lax; Secure`
    }
  });
}, "handleAuth");
var handleCallback = /* @__PURE__ */ __name(async (request, env) => {
  const { url, headers } = request;
  const { origin, searchParams } = new URL(url);
  const { code, state } = Object.fromEntries(searchParams);
  const [, provider, csrfToken] = headers.get("Cookie")?.match(/\bcsrf-token=([a-z-]+?)_([0-9a-f]{32})\b/) ?? [];
  if (!provider || !supportedProviders.includes(provider)) {
    return outputHTML({
      env,
      error: "Your Git backend is not supported by the authenticator.",
      errorCode: "UNSUPPORTED_BACKEND"
    });
  }
  if (!code || !state) {
    return outputHTML({
      env,
      provider,
      error: "Failed to receive an authorization code. Please try again later.",
      errorCode: "AUTH_CODE_REQUEST_FAILED"
    });
  }
  if (!csrfToken || state !== csrfToken) {
    return outputHTML({
      env,
      provider,
      error: "Potential CSRF attack detected. Authentication flow aborted.",
      errorCode: "CSRF_DETECTED"
    });
  }
  const {
    GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET,
    GITHUB_HOSTNAME = "github.com",
    GITLAB_CLIENT_ID,
    GITLAB_CLIENT_SECRET,
    GITLAB_HOSTNAME = "gitlab.com"
  } = env;
  let tokenURL = "";
  let requestBody = {};
  if (provider === "github") {
    if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
      return outputHTML({
        env,
        provider,
        error: "OAuth app client ID or secret is not configured.",
        errorCode: "MISCONFIGURED_CLIENT"
      });
    }
    tokenURL = `https://${GITHUB_HOSTNAME}/login/oauth/access_token`;
    requestBody = {
      code,
      client_id: GITHUB_CLIENT_ID,
      client_secret: GITHUB_CLIENT_SECRET
    };
  }
  if (provider === "gitlab") {
    if (!GITLAB_CLIENT_ID || !GITLAB_CLIENT_SECRET) {
      return outputHTML({
        env,
        provider,
        error: "OAuth app client ID or secret is not configured.",
        errorCode: "MISCONFIGURED_CLIENT"
      });
    }
    tokenURL = `https://${GITLAB_HOSTNAME}/oauth/token`;
    requestBody = {
      code,
      client_id: GITLAB_CLIENT_ID,
      client_secret: GITLAB_CLIENT_SECRET,
      grant_type: "authorization_code",
      redirect_uri: `${origin}/callback`
    };
  }
  let response;
  let token = "";
  let error = "";
  try {
    response = await fetch(tokenURL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });
  } catch {
  }
  if (!response) {
    return outputHTML({
      env,
      provider,
      error: "Failed to request an access token. Please try again later.",
      errorCode: "TOKEN_REQUEST_FAILED"
    });
  }
  try {
    ({ access_token: token, error } = await response.json());
  } catch {
    return outputHTML({
      env,
      provider,
      error: "Server responded with malformed data. Please try again later.",
      errorCode: "MALFORMED_RESPONSE"
    });
  }
  return outputHTML({ env, provider, token, error });
}, "handleCallback");
var escapeHtml = /* @__PURE__ */ __name((s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), "escapeHtml");
var safeEqual = /* @__PURE__ */ __name((a, b) => {
  const sa = String(a ?? "");
  const sb = String(b ?? "");
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}, "safeEqual");
/* Límite de intentos fallidos de ingreso: 3 por minuto por IP. Es una
   defensa en profundidad dentro del Worker; la regla definitiva se configura
   en Cloudflare (Rate Limiting) para que alcance a todos los isolates. */
var loginAttempts = /* @__PURE__ */ new Map();
var LOGIN_MAX_INTENTOS = 3;
var LOGIN_VENTANA_MS = 60 * 1000;
var ipDelCliente = /* @__PURE__ */ __name((request) => {
  const h = request.headers;
  const ip = h.get("CF-Connecting-IP") || h.get("X-Forwarded-For") || "local";
  return String(ip).split(",")[0].trim() || "local";
}, "ipDelCliente");
var estadoLimite = /* @__PURE__ */ __name((ip) => {
  const ahora = Date.now();
  const registro = loginAttempts.get(ip);
  if (!registro) { return { bloqueado: false }; }
  if (ahora - registro.desde >= LOGIN_VENTANA_MS) {
    loginAttempts.delete(ip);
    return { bloqueado: false };
  }
  if (registro.fallos < LOGIN_MAX_INTENTOS) { return { bloqueado: false }; }
  return {
    bloqueado: true,
    retryAfter: Math.max(1, Math.ceil((LOGIN_VENTANA_MS - (ahora - registro.desde)) / 1000))
  };
}, "estadoLimite");
var registrarIntentoFallido = /* @__PURE__ */ __name((ip) => {
  const ahora = Date.now();
  let registro = loginAttempts.get(ip);
  if (!registro || ahora - registro.desde >= LOGIN_VENTANA_MS) {
    registro = { desde: ahora, fallos: 0 };
    loginAttempts.set(ip, registro);
  }
  registro.fallos += 1;
  if (loginAttempts.size > 2000) {
    for (const [clave, valor] of loginAttempts) {
      if (ahora - valor.desde >= LOGIN_VENTANA_MS) { loginAttempts.delete(clave); }
    }
  }
}, "registrarIntentoFallido");
var limpiarIntentos = /* @__PURE__ */ __name((ip) => {
  loginAttempts.delete(ip);
}, "limpiarIntentos");
var handleLoginForm = /* @__PURE__ */ __name((request, env, options = {}) => {
  const qs = new URLSearchParams(new URL(request.url).search);
  const values = options.values || {};
  const provider = values.provider || qs.get("provider") || "github";
  const client = values.client || qs.get("client") || "";
  const redirect = values.redirect || qs.get("redirect") || "";
  const siteId = values.site_id || qs.get("site_id") || "";
  const errorMessage = options.error || "";
  const hidden = /* @__PURE__ */ __name((name, val) => val ? `<input type="hidden" name="${name}" value="${escapeHtml(val)}">` : "", "hidden");
  const errorHtml = errorMessage ? `<p class="err" id="auth-error" role="alert">${escapeHtml(errorMessage)}</p>` : "";
  const cabecerasAuth = {
    "Content-Type": "text/html;charset=UTF-8",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'"
  };
  const responseInit = options.status
    ? { status: options.status, headers: cabecerasAuth }
    : { headers: cabecerasAuth };
  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acceso al panel</title><style>body{font-family:system-ui;background:#faf8f5;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}.caja{background:#fff;border:1px solid #eee;padding:2rem;border-radius:12px;width:min(92vw,360px);box-shadow:0 4px 20px rgba(0,0,0,.06)}label{display:block;margin:12px 0 6px;font-size:14px}input{width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;box-sizing:border-box}button{width:100%;margin-top:16px;padding:10px;background:#c0272d;color:#fff;border:0;border-radius:8px;cursor:pointer;font-weight:700}.err{color:#b00;margin-top:12px;font-size:14px}</style></head><body><form class="caja" method="post" action="/auth">${hidden("provider", provider)}${hidden("client", client)}${hidden("redirect", redirect)}${hidden("site_id", siteId)}<h1 style="font-size:20px;margin:0 0 4px">Panel de administración</h1><p style="margin:0 0 8px;color:#666;font-size:14px">Ingresá con tu usuario y contraseña.</p><label>Usuario<input name="user" autocomplete="username" required></label><label>Contraseña<input type="password" name="pass" autocomplete="current-password" required></label>${errorHtml}<button type="submit">Entrar</button></form></body></html>`, responseInit);
}, "handleLoginForm");
var handleLoginSubmit = /* @__PURE__ */ __name(async (request, env) => {
  const { ADMIN_USER, ADMIN_PASS, GITHUB_TOKEN, ALLOWED_DOMAINS } = env;
  const ip = ipDelCliente(request);
  const limite = estadoLimite(ip);
  if (limite.bloqueado) {
    return new Response("Demasiados intentos de inicio de sesión. Esperá un minuto y probá de nuevo.", {
      status: 429,
      headers: {
        "Content-Type": "text/plain;charset=UTF-8",
        "Cache-Control": "no-store",
        "Retry-After": String(limite.retryAfter || 60),
        "Referrer-Policy": "no-referrer"
      }
    });
  }
  if (!ADMIN_USER || !ADMIN_PASS || !GITHUB_TOKEN) {
    return outputHTML({ env, provider: "github", error: "Panel no configurado.", errorCode: "MISCONFIGURED_CLIENT" });
  }
  let form;
  try {
    form = Object.fromEntries(await request.formData());
  } catch {
    return new Response("Solicitud inválida", { status: 400 });
  }
  const userOk = safeEqual(form.user ?? "", ADMIN_USER);
  const passOk = safeEqual(form.pass ?? "", ADMIN_PASS);
  if (!userOk || !passOk) {
    registrarIntentoFallido(ip);
    /* En lugar de una respuesta 401 vacía, se vuelve a mostrar el formulario
       con un mensaje legible. Se conservan los campos ocultos para que el
       reintento siga usando el mismo dominio, cliente y destino. */
    return handleLoginForm(request, env, {
      error: "Usuario o contraseña incorrectos. Probá de nuevo.",
      status: 401,
      values: {
        provider: form.provider || "password",
        client: form.client || "",
        redirect: form.redirect || "",
        site_id: form.site_id || ""
      }
    });
  }
  limpiarIntentos(ip);
  const redirect = String(form.redirect || "");
  const client = String(form.client || "");
  if (client === "editor" && redirect) {
    try {
      const target = new URL(redirect);
      const patterns = getDomainPatterns(ALLOWED_DOMAINS);
      const allowed = !patterns.length || patterns.some((p) => new RegExp(p).test(target.hostname));
      if (allowed) {
        const path = target.pathname === "/" ? "/admin/editor.html" : target.pathname;
        const loc = `${target.origin}${path}#access_token=${encodeURIComponent(GITHUB_TOKEN)}`;
        return new Response("", {
          status: 302,
          headers: { Location: loc, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }
        });
      }
    } catch {
    }
  }
  return outputHTML({ env, provider: "github", token: GITHUB_TOKEN });
}, "handleLoginSubmit");
var index_default = {
  /**
   * The main request handler.
   * @param {Request} request - HTTP request.
   * @param {{ [key: string]: string }} env - Environment variables.
   * @returns {Promise<Response>} HTTP response.
   * @see https://developers.cloudflare.com/workers/runtime-apis/fetch/
   * @see https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
   * @see https://docs.gitlab.com/ee/api/oauth2.html#authorization-code-flow
   */
  async fetch(request, env) {
    const { method, url } = request;
    const { pathname } = new URL(url);
    if (method === "GET" && ["/auth", "/oauth/authorize"].includes(pathname)) {
      const qs = new URLSearchParams(new URL(url).search);
      if (qs.get("provider") === "password" || qs.get("mode") === "password" || qs.get("client") === "editor") {
        return handleLoginForm(request, env);
      }
      return handleAuth(request, env);
    }
    if (method === "POST" && ["/auth", "/login", "/editor-auth"].includes(pathname)) {
      return handleLoginSubmit(request, env);
    }
    if (method === "GET" && ["/editor-auth", "/login"].includes(pathname)) {
      return handleLoginForm(request, env);
    }
    if (method === "GET" && ["/callback", "/oauth/redirect"].includes(pathname)) {
      return handleCallback(request, env);
    }
    return new Response("", { status: 404 });
  }
};
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
