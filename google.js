/* Connexion Google + pont vers Google Sheets / Google Drive.
   Remplace les connecteurs de Claude : la liseuse appelle toujours callTool("Google Sheets", "get_values", …),
   ce fichier traduit ces appels vers les API Google officielles avec le compte de l'utilisateur. */
(() => {
  "use strict";
  const CFG = window.LISEUSE_CONFIG || {};
  const SCOPES = "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.readonly";
  const TOO_WIDE = "https://www.googleapis.com/auth/drive";
  const KT = "liseuse-google-token", KC = "liseuse-google-connected", KS = "liseuse-oauth-state", KR = "liseuse-oauth-route", KSIL = "liseuse-oauth-silent", KN = "liseuse-google-nom-v1", KP = "liseuse-google-photo-v1";
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: k => { try { sessionStorage.removeItem(k); } catch (e) {} } };
  const configured = () => CFG.GOOGLE_CLIENT_ID && !/COLLE-ICI/.test(CFG.GOOGLE_CLIENT_ID);
  const redirectUri = () => location.origin + location.pathname;
  let lastError = "";

  /* Un jeton aux droits insuffisants ou trop larges ne compte pas : il faut se reconnecter une fois */
  const hasScopes = sc => !!sc && SCOPES.split(" ").every(x => sc.split(" ").includes(x)) && !sc.split(" ").includes(TOO_WIDE);
  function readToken() { try { const t = JSON.parse(ls.get(KT) || "null"); return t && t.token && t.exp > Date.now() + 60000 && hasScopes(t.scope) ? t : null; } catch (e) { return null; } }
  const token = () => (readToken() || {}).token || null;

  /* Retour de Google : le jeton arrive dans le # de l'adresse. On le range puis on restaure la page d'avant. */
  (function dropWideToken() {
    /* Ancien jeton avec accès complet à Drive : on rend cet accès à Google */
    try {
      const t = JSON.parse(ls.get(KT) || "null");
      if (!t || !t.token || !(t.scope || "").split(" ").includes(TOO_WIDE)) return;
      ls.del(KT);
      if (t.exp > Date.now()) { ls.del(KC); lastError = "L'accès à Drive passe en lecture seule : reconnecte-toi à Google."; fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(t.token), { method: "POST", keepalive: true }).catch(() => {}); }
    } catch (e) {}
  })();
  (function handleRedirect() {
    const h = location.hash.slice(1);
    if (!/(^|&)(access_token|error)=/.test(h)) return;
    const p = new URLSearchParams(h);
    const okState = p.get("state") && p.get("state") === ss.get(KS);
    if (okState && p.get("access_token")) {
      ls.set(KT, JSON.stringify({ token: p.get("access_token"), exp: Date.now() + (+p.get("expires_in") || 3600) * 1000, scope: p.get("scope") || SCOPES }));
      ls.set(KC, "1"); ss.del(KSIL);
    } else if (p.get("error")) {
      lastError = ["interaction_required", "login_required", "consent_required"].includes(p.get("error")) ? "" : "La connexion Google a échoué (" + p.get("error") + ").";
    }
    ss.del(KS);
    const route = ss.get(KR) || ""; ss.del(KR);
    history.replaceState(null, "", location.pathname + location.search + route);
  })();

  function signIn(silent) {
    if (!configured()) { alertBox("Il manque l'ID client Google dans config.js (voir README.md)."); return; }
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, "0")).join("");
    ss.set(KS, state); ss.set(KR, location.hash);
    const q = new URLSearchParams({ client_id: CFG.GOOGLE_CLIENT_ID, redirect_uri: redirectUri(), response_type: "token", scope: SCOPES, state });
    if (silent) q.set("prompt", "none");
    location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + q);
  }
  function signOut() {
    const t = token(); ls.del(KT); ls.del(KC); ls.del(KN); ls.del(KP); ls.del("liseuse-profil-v1");
    if (t) fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(t), { method: "POST" }).catch(() => {});
    location.reload();
  }
  /* Jeton expiré (1 h) alors qu'on était connecté : on le renouvelle sans rien demander, une fois par session. */
  function silentRenew() {
    if (readToken() || ls.get(KC) !== "1" || !configured() || ss.get(KSIL) || !navigator.onLine) return false;
    ss.set(KSIL, "1"); signIn(true); return true;
  }
  silentRenew();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !readToken() && ls.get(KC) === "1") { ss.del(KSIL); silentRenew(); } });

  /* ---------- Appels aux API Google ---------- */
  async function api(url, opts = {}) {
    const t = token(); if (!t) throw new Error("non connecté");
    const r = await fetch(url, { ...opts, headers: { Authorization: "Bearer " + t, ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.headers || {}) } });
    if (r.status === 401) { ls.del(KT); paintButton(); throw new Error("session expirée"); }
    if (!r.ok) throw new Error("Google " + r.status);
    return opts.raw ? r.text() : r.json();
  }
  const SH = "https://sheets.googleapis.com/v4/spreadsheets/", DR = "https://www.googleapis.com/drive/v3/files";
  const mimes = new Map();
  const tools = {
    "Google Sheets": {
      get_values: i => api(`${SH}${i.spreadsheetId}/values/${encodeURIComponent(i.range)}`),
      append_values: i => api(`${SH}${i.spreadsheetId}/values/${encodeURIComponent(i.range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, { method: "POST", body: JSON.stringify({ values: i.values }) }),
      update_values: i => api(`${SH}${i.spreadsheetId}/values/${encodeURIComponent(i.range)}?valueInputOption=USER_ENTERED`, { method: "PUT", body: JSON.stringify({ values: i.values }) }),
      update_spreadsheet: i => api(`${SH}${i.spreadsheetId}:batchUpdate`, { method: "POST", body: JSON.stringify({ requests: i.requests }) })
    },
    "Google Drive": {
      async search_files(i) {
        const m = /parentId\s*=\s*'([^']+)'/.exec(i.query || "");
        if (!m) throw new Error("requête Drive non prise en charge");
        const q = new URLSearchParams({ q: `'${m[1]}' in parents and trashed = false`, fields: "nextPageToken,files(id,name,mimeType,modifiedTime)", pageSize: String(Math.min(i.pageSize || 100, 1000)), supportsAllDrives: "true", includeItemsFromAllDrives: "true" });
        if (i.pageToken) q.set("pageToken", i.pageToken);
        const r = await api(`${DR}?${q}`);
        const files = (r.files || []).map(f => { mimes.set(f.id, f.mimeType); return { id: f.id, title: f.name, mimeType: f.mimeType, modifiedTime: f.modifiedTime }; });
        return { files, nextPageToken: r.nextPageToken || "" };
      },
      async read_file_content(i) {
        /* Fichier pas vu dans une liste de dossier (ex. la synthèse lue par son id) : on demande son type */
        if (!mimes.has(i.fileId)) { const f = await api(`${DR}/${i.fileId}?fields=mimeType&supportsAllDrives=true`); mimes.set(i.fileId, f.mimeType); }
        const isDoc = mimes.get(i.fileId) === "application/vnd.google-apps.document";
        const text = isDoc
          ? await api(`${DR}/${i.fileId}/export?mimeType=text/markdown`, { raw: true }).catch(() => api(`${DR}/${i.fileId}/export?mimeType=text/plain`, { raw: true }))
          : await api(`${DR}/${i.fileId}?alt=media&supportsAllDrives=true`, { raw: true });
        return { fileContent: text };
      }
    }
  };
  const mcp = { callTool: (server, tool, input) => { const f = tools[server] && tools[server][tool]; return f ? f(input || {}) : Promise.reject(new Error("outil inconnu : " + server + " / " + tool)); } };

  /* La liseuse demande ses connecteurs via window.claude.use(…) : on lui donne le pont Google quand on est connecté. */
  window.claude = window.claude || {};
  window.claude.use = async name => (name === "mcp" && token() ? mcp : null);
  window.liseuseGoogle = { signIn, signOut, connected: () => !!token(), user: () => ({ name: ls.get(KN) || "", photo: ls.get(KP) || "" }) };

  /* ---------- Menu en haut à droite : prénom, synchro totale, connexion ---------- */
  let armed = 0;
  /* Prénom et photo du compte : lus avec le droit Drive déjà accordé, gardés pour l'affichage hors ligne ; la liseuse est prévenue (avatar de l'onglet Profil) */
  async function loadName() {
    try {
      const r = await api("https://www.googleapis.com/drive/v3/about?fields=user(displayName,photoLink)");
      const n = ((r.user && r.user.displayName) || "").trim().split(/\s+/)[0], ph = (r.user && r.user.photoLink) || "";
      if (n) { ls.set(KN, n); paintButton(); }
      if (/^https:\/\/lh[3-6]\.googleusercontent\.com\//.test(ph)) ls.set(KP, ph); else ls.del(KP);
      document.dispatchEvent(new CustomEvent("liseuse-user"));
    } catch (e) {}
  }
  const CHEV = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5l4 4 4-4"/></svg>';
  function paintButton() {
    const b = document.getElementById("gauth"), m = document.getElementById("gmenu"); if (!b || !m) return;
    const on = !!token(), known = ls.get(KC) === "1", name = ls.get(KN) || "";
    b.dataset.on = on ? "1" : "";
    b.querySelector("span").textContent = name || (on ? "Mon compte" : "Connexion");
    const who = m.querySelector("p"); who.textContent = "";
    if (on) { who.append(name ? "Connecté : " : "Connecté à Google"); if (name) { const x = document.createElement("b"); x.textContent = name; who.append(x); } }
    else who.textContent = known ? "Session Google expirée : reconnecte-toi pour synchroniser." : "Connecte-toi pour charger tes fiches, tes favoris et tes films.";
    m.querySelector("[data-sync]").hidden = !on;
    m.querySelector("[data-gact]").textContent = on ? (armed ? "Confirmer la déconnexion ?" : "Se déconnecter de Google") : (known ? "Se reconnecter à Google" : "Se connecter à Google");
  }
  function toggleMenu(open) {
    const b = document.getElementById("gauth"), m = document.getElementById("gmenu"); if (!b || !m) return;
    m.hidden = !open; b.setAttribute("aria-expanded", String(open)); armed = 0; paintButton();
  }
  function alertBox(msg) {
    let n = document.getElementById("gmsg");
    if (!n) { n = document.createElement("div"); n.id = "gmsg"; n.setAttribute("role", "status"); document.body.append(n); }
    n.textContent = msg; n.hidden = false; clearTimeout(n._t); n._t = setTimeout(() => { n.hidden = true; }, 6000);
  }
  /* Politique de sécurité : posée une fois les scripts de la page exécutés, donc plus aucun script intégré ensuite
     (version PWA seulement ; l'Artifact a la sienne). Nouvelle adresse Google appelée = l'ajouter à connect-src. */
  function lockPage() {
    const m = document.createElement("meta"); m.httpEquiv = "Content-Security-Policy";
    m.content = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://lh3.googleusercontent.com https://lh4.googleusercontent.com https://lh5.googleusercontent.com https://lh6.googleusercontent.com; connect-src 'self' https://www.googleapis.com https://sheets.googleapis.com https://oauth2.googleapis.com; object-src 'none'; base-uri 'none'; form-action 'none'";
    document.head.append(m);
  }
  document.addEventListener("DOMContentLoaded", () => {
    lockPage();
    const wrap = document.querySelector(".top .wrap"); if (!wrap) return;
    const box = document.createElement("div"); box.id = "gbox";
    box.innerHTML = `<button id="gauth" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="gmenu"><span></span>${CHEV}</button>
      <div id="gmenu" hidden><p></p><button type="button" data-sync="full" data-label="Tout resynchroniser"><span>Tout resynchroniser</span></button><button type="button" data-gact></button></div>`;
    wrap.append(box);
    box.querySelector("#gauth").addEventListener("click", () => toggleMenu(box.querySelector("#gmenu").hidden));
    box.querySelector("[data-gact]").addEventListener("click", () => {
      if (!token()) return signIn(false);
      if (armed) return signOut();
      armed = 1; paintButton(); setTimeout(() => { armed = 0; paintButton(); }, 3000);
    });
    document.addEventListener("click", e => { if (!box.contains(e.target)) toggleMenu(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.querySelector("#gmenu").hidden) { toggleMenu(false); box.querySelector("#gauth").focus(); } });
    if (token()) loadName();
    paintButton();
    if (lastError) alertBox(lastError);
    else if (!configured()) alertBox("Configuration à finir : colle ton ID client Google dans config.js.");
  });
})();
