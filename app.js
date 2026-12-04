// ================================================================
//  Inglés en Familia: lógica de la app
//  Todo el progreso se guarda en el navegador (localStorage).
// ================================================================

const STORE_KEY = "ingles-familia-v1";
const INTERVALS = [0, 1, 3, 7, 14, 30]; // días hasta el próximo repaso según la "caja"
const LEARNED_BOX = 3;                  // desde esta caja se cuenta como palabra aprendida
const DAILY_GOAL = 50;                  // XP por día
const AVATARS = ["🦊", "🐼", "🐯", "🐸", "🦁", "🐨", "🐙", "🦄", "🐶", "🐱"];
const QUIZ_XP = 10;
const SPEAK_XP = 5;
const QUIZ_SIZE = 10;
const LESSON_PASS = 4;                  // respuestas correctas (de 6) para aprobar una lección
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const HAS_GRAMMAR = typeof GRAMMAR !== "undefined";
const SYNC_ON = typeof SYNC_URL !== "undefined" && !!SYNC_URL && !!SYNC_KEY;

const app = document.getElementById("app");
let state;                   // se carga al final del archivo, cuando todo está definido
let session = null;          // práctica en curso
let draft = null;            // perfil que se está creando
let justJoined = false;      // acaba de entrar con el enlace de la familia
let view = { name: "home" }; // pantalla actual fuera de una práctica

// ---------------- Utilidades ----------------
function loadState() {
  let s;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { s = null; }
  s = s || { profiles: [], currentId: null };
  s.deleted = s.deleted || [];   // perfiles borrados (para que no "revivan" al sincronizar)
  s.family = s.family || null;   // código de familia para sincronizar
  s.settings = cleanSettings(s.settings);
  s.profiles = cleanProfiles(s.profiles);
  s.mine = Array.isArray(s.mine) ? s.mine.filter(isId).slice(0, 30) : []; // perfiles creados o abiertos en ESTE dispositivo
  return s;
}

// ---------------- Validación de datos ----------------
// Todo lo que llega de la nube o de una copia de seguridad se revisa antes de usarlo,
// para que datos manipulados no puedan romper la app ni meter código en la página.
const num = (v, max = 1e9) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isId = v => typeof v === "string" && /^[a-z0-9]{1,40}$/i.test(v);

function cleanProfiles(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter(p => p && isId(p.id) && !seen.has(p.id) && seen.add(p.id)).slice(0, 30).map(ensureProfile);
}
function ensureProfile(p) {
  p.name = String(p.name || "Sin nombre").slice(0, 20);
  if (!AVATARS.includes(p.avatar)) p.avatar = "🙂";
  if (!LEVELS[p.level]) p.level = "A1";
  p.xp = num(p.xp);
  p.todayXp = num(p.todayXp);
  p.weekXp = num(p.weekXp);
  p.streak = num(p.streak, 10000);
  p.updatedAt = num(p.updatedAt, 9e15);
  if (!isDay(p.xpDate)) p.xpDate = null;
  if (!isDay(p.lastActive)) p.lastActive = null;
  if (!isDay(p.week)) p.week = null;
  const st = p.stats && typeof p.stats === "object" ? p.stats : {};
  const lessons = {};
  if (st.lessons && typeof st.lessons === "object") {
    for (const [k, v] of Object.entries(st.lessons)) if (/^[a-z0-9-]{1,40}$/.test(k)) lessons[k] = num(v, 100);
  }
  p.stats = {
    sessions: num(st.sessions), quizzes: num(st.quizzes), perfect: num(st.perfect),
    speakOk: num(st.speakOk), bestStreak: num(st.bestStreak ?? p.streak, 10000), lessons,
  };
  p.badges = Array.isArray(p.badges) ? p.badges.filter(b => BADGES.some(x => x.id === b)) : [];
  const cards = {};
  if (p.cards && typeof p.cards === "object") {
    for (const [k, c] of Object.entries(p.cards)) {
      if (typeof k === "string" && k.length < 80 && c && isDay(c.due)) cards[k] = { box: num(c.box, INTERVALS.length - 1), due: c.due };
    }
  }
  p.cards = cards;
  return p;
}
function cleanSettings(s) {
  s = s && typeof s === "object" ? s : {};
  const hex = v => typeof v === "string" && /^[0-9a-f]{16,128}$/.test(v) ? v : null;
  return { pinHash: hex(s.pinHash), pinSalt: hex(s.pinSalt), updatedAt: num(s.updatedAt, 9e15) };
}
function writeLocal() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
// Guarda el progreso. touch=true marca el perfil actual como modificado (para sincronizar).
function save(touch = true) {
  const p = current();
  if (touch && p) p.updatedAt = Date.now();
  writeLocal();
  schedulePush();
}

function fmt(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function today() { return fmt(new Date()); }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return fmt(d); }
function yesterday() { return addDays(-1); }

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// Normaliza un texto para comparar respuestas: minúsculas, sin signos, espacios simples.
function norm(s) {
  return String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
}
function levenshtein(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}
function similarity(heard, target) {
  const a = norm(heard), b = norm(target);
  if (!a || !b) return 0;
  if (a === b || (" " + a + " ").includes(" " + b + " ")) return 1;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

// ---------------- Perfil actual ----------------
// Cada dispositivo solo puede usar sus propios perfiles (el administrador puede usar todos).
function canUse(id) { return !SYNC_ON || state.mine.includes(id) || !!adminSession; }
function claim(id) { if (!state.mine.includes(id)) state.mine = [...state.mine, id].slice(-30); }
function current() { return state.profiles.find(p => p.id === state.currentId && canUse(p.id)) || null; }

function streakOf(p) {
  return p.lastActive === today() || p.lastActive === yesterday() ? p.streak : 0;
}
function todayXp(p) { return p.xpDate === today() ? p.todayXp : 0; }

function addXp(p, amount) {
  const t = today();
  if (p.lastActive !== t) {
    p.streak = p.lastActive === yesterday() ? p.streak + 1 : 1;
    p.lastActive = t;
    p.stats.bestStreak = Math.max(p.stats.bestStreak, p.streak);
  }
  if (p.xpDate !== t) { p.xpDate = t; p.todayXp = 0; }
  const wk = weekId();
  if (p.week !== wk) { p.week = wk; p.weekXp = 0; }
  p.xp += amount;
  p.todayXp += amount;
  p.weekXp += amount;
}

// La semana empieza el lunes; se identifica por la fecha de ese lunes.
function weekId() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return fmt(d);
}
function weekXpOf(p) { return p.week === weekId() ? p.weekXp : 0; }

// ---------------- Sincronización familiar (Supabase) ----------------
let syncTimer = null;
let syncing = false;
let syncAgain = false;
let syncStatus = { state: "idle" };

const API = SYNC_ON ? SYNC_URL.replace(/\/$/, "") : "";
// token: sesión del administrador (solo para las funciones de administrador).
async function rpc(fn, body, token) {
  const headers = { "Content-Type": "application/json", apikey: SYNC_KEY };
  if (token) headers.Authorization = "Bearer " + token;
  else if (SYNC_KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + SYNC_KEY; // claves "anon" antiguas
  const res = await fetch(API + "/rest/v1/rpc/" + fn, {
    method: "POST", headers, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ---------------- Sesión del administrador (Supabase Auth) ----------------
// Se guarda solo mientras la app está abierta (sessionStorage): al cerrarla hay que volver a entrar.
const ADMIN_KEY = "ingles-admin-session";
let adminSession = (() => {
  try {
    const s = JSON.parse(sessionStorage.getItem(ADMIN_KEY));
    return s && typeof s.access_token === "string" && typeof s.refresh_token === "string" ? s : null;
  } catch { return null; }
})();
function storeAdminSession(r) {
  adminSession = {
    access_token: r.access_token,
    refresh_token: r.refresh_token,
    expires_at: Number(r.expires_at) || Math.floor(Date.now() / 1000) + (Number(r.expires_in) || 3600),
  };
  sessionStorage.setItem(ADMIN_KEY, JSON.stringify(adminSession));
}
function clearAdminSession() { adminSession = null; adminData = null; sessionStorage.removeItem(ADMIN_KEY); }
async function authRequest(grant, body) {
  const res = await fetch(API + "/auth/v1/token?grant_type=" + grant, {
    method: "POST", headers: { "Content-Type": "application/json", apikey: SYNC_KEY }, body: JSON.stringify(body),
  });
  if (!res.ok) { const e = new Error("HTTP " + res.status); e.status = res.status; throw e; }
  return res.json();
}
async function adminLogin(email, password) {
  storeAdminSession(await authRequest("password", { email, password }));
  let ok = false;
  try { ok = await rpc("is_admin", {}, adminSession.access_token) === true; } catch { }
  if (!ok) { await adminLogout(); const e = new Error("no admin"); e.notAdmin = true; throw e; }
}
// Devuelve un token válido (lo renueva si está por vencer) o null si la sesión terminó.
async function adminToken() {
  if (!adminSession) return null;
  if (adminSession.expires_at - 60 > Date.now() / 1000) return adminSession.access_token;
  try { storeAdminSession(await authRequest("refresh_token", { refresh_token: adminSession.refresh_token })); }
  catch (e) { if (e.status) clearAdminSession(); return null; }
  return adminSession.access_token;
}
async function adminLogout() {
  const token = adminSession && adminSession.access_token;
  clearAdminSession();
  if (token) {
    try { await fetch(API + "/auth/v1/logout", { method: "POST", headers: { apikey: SYNC_KEY, Authorization: "Bearer " + token } }); } catch { }
  }
}

// ---------------- Presencia: "este dispositivo está conectado" ----------------
let adminData = null;   // datos del panel general
let adminBusy = false;
let adminError = "";
function deviceId() {
  let id = localStorage.getItem("ingles-device");
  if (!id || !/^[A-Za-z0-9]{10,64}$/.test(id)) {
    const chars = "abcdefghijkmnpqrstuvwxyz23456789";
    id = Array.from(crypto.getRandomValues(new Uint8Array(20)), b => chars[b % chars.length]).join("");
    localStorage.setItem("ingles-device", id);
  }
  return id;
}
function platformName() {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iPad"
    : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Celular Android" : "Tablet Android")
    : /Windows/.test(ua) ? "PC Windows" : /Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "PC Linux" : "Otro";
  const installed = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
  return os + (installed ? " · app instalada" : " · navegador");
}
async function ping() {
  if (!SYNC_ON || !state.family || document.visibilityState !== "visible" || !navigator.onLine) return;
  const p = current();
  try {
    await rpc("ping", {
      p_code: state.family, p_device: deviceId(),
      p_profile_id: p ? p.id : null, p_profile_name: p ? p.name : null, p_platform: platformName(),
    });
  } catch { }
}

// Une los datos de la nube con los de este dispositivo: por cada persona gana la versión más reciente.
function mergeRemote(remote, preferRemote = false) {
  const remoteDeleted = Array.isArray(remote.deleted) ? remote.deleted.filter(isId) : [];
  const deleted = new Set([...state.deleted, ...remoteDeleted]);
  const remoteProfiles = cleanProfiles(remote.profiles);
  if (preferRemote) remoteProfiles.forEach(p => deleted.delete(p.id)); // restaurar una copia "revive" perfiles
  const byId = new Map();
  const order = preferRemote ? [...state.profiles, ...remoteProfiles] : [...remoteProfiles, ...state.profiles];
  for (const p of order) {
    if (deleted.has(p.id)) continue;
    const prev = byId.get(p.id);
    if (!prev || preferRemote || p.updatedAt > prev.updatedAt) byId.set(p.id, p);
  }
  state.profiles = [...byId.values()].slice(0, 30);
  state.deleted = [...deleted].slice(-200);
  const rs = cleanSettings(remote.settings);
  if (preferRemote || rs.updatedAt > state.settings.updatedAt) state.settings = rs;
  if (!state.profiles.some(p => p.id === state.currentId)) state.currentId = null;
}
function familyPayload() { return { profiles: state.profiles, deleted: state.deleted, settings: state.settings }; }

async function syncNow() {
  if (!SYNC_ON || !state.family) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  syncStatus = { state: "syncing" };
  try {
    const remote = await rpc("get_family", { p_code: state.family });
    if (remote && remote.moved) {
      // El administrador cambió el código de la familia: este enlace ya no sirve.
      state.family = null;
      syncStatus = { state: "idle" };
      writeLocal();
      syncing = false;
      alert("El administrador cambió el código de la familia. Pídele el enlace nuevo para volver a conectar este dispositivo. Tu progreso sigue guardado aquí.");
      if (!session) render();
      return;
    }
    if (!remote || typeof remote !== "object") {
      // El código no existe: la app es solo con invitación.
      state.family = null;
      syncStatus = { state: "idle" };
      writeLocal();
      syncing = false;
      syncAgain = false;
      alert("Ese código de familia no existe. Revisa el enlace o pídele uno nuevo al administrador.");
      if (!session) render();
      return;
    }
    mergeRemote(remote);
    await rpc("save_family", { p_code: state.family, p_data: familyPayload() });
    syncStatus = { state: "ok", at: Date.now() };
    await loadAccounts();
    writeLocal();
  } catch {
    syncStatus = { state: "error", error: navigator.onLine ? "No se pudo conectar con el servidor." : "Sin internet: se sincronizará cuando vuelva la conexión." };
  }
  syncing = false;
  if (syncAgain) { syncAgain = false; return syncNow(); }
  const typing = document.activeElement && document.activeElement.tagName === "INPUT";
  if (!session && !draft && !typing) render();
}
function schedulePush() {
  if (!SYNC_ON || !state.family) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 1500);
}
function newFamilyCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin letras que se confunden (O/0, I/1)
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, b => chars[b % chars.length]).join("");
}
function prettyCode(c) { return c.match(/.{1,4}/g).join("-"); }
function familyLink() { return location.origin + location.pathname + "#familia=" + state.family; }
function syncLabel() {
  if (!state.family) return "";
  if (syncStatus.state === "syncing") return "🔄 Sincronizando…";
  if (syncStatus.state === "error") return "⚠️ " + syncStatus.error;
  if (syncStatus.state === "ok") return "✅ Sincronizado";
  return "🔄 Conectando…";
}

// ---------------- Usuarios (usuario + PIN de cada persona) ----------------
let accounts = null; // Map perfil -> usuario de esta familia (null = todavía no se sabe)
async function loadAccounts() {
  if (!SYNC_ON || !state.family) { accounts = null; return; }
  try {
    const list = await rpc("family_accounts", { p_code: state.family });
    accounts = new Map((Array.isArray(list) ? list : [])
      .filter(a => a && isId(a.profile_id) && typeof a.username === "string")
      .map(a => [a.profile_id, a.username.slice(0, 20)]));
  } catch { }
}
const isUsername = v => /^[a-z0-9._-]{3,20}$/.test(v);
const isPin = v => /^[0-9]{4}$/.test(v);
// Sugerencia de usuario a partir del nombre: "José Luis" -> "joseluis".
function suggestUsername(name) {
  return String(name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 20);
}
const sameName = (a, b) => suggestUsername(a) === suggestUsername(b) && suggestUsername(a) !== "";
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Sube los cambios ya, esperando si hay una sincronización en curso.
async function pushNow() {
  for (let i = 0; i < 50 && syncing; i++) await sleep(200);
  await syncNow();
}
// Une "drop" dentro de "keep": suma puntos, guarda el mejor avance y borra "drop".
function mergeProfiles(keep, drop) {
  keep.xp += drop.xp;
  const wk = weekId(), t = today();
  keep.weekXp = weekXpOf(keep) + weekXpOf(drop); keep.week = wk;
  keep.todayXp = todayXp(keep) + todayXp(drop); keep.xpDate = t;
  if ((drop.lastActive || "") > (keep.lastActive || "")) { keep.lastActive = drop.lastActive; keep.streak = drop.streak; }
  else if (drop.lastActive && drop.lastActive === keep.lastActive) keep.streak = Math.max(keep.streak, drop.streak);
  const a = keep.stats, b = drop.stats;
  for (const k of ["sessions", "quizzes", "perfect", "speakOk"]) a[k] += b[k];
  a.bestStreak = Math.max(a.bestStreak, b.bestStreak);
  for (const [k, v] of Object.entries(b.lessons)) a.lessons[k] = Math.max(a.lessons[k] || 0, v);
  for (const [k, c] of Object.entries(drop.cards)) {
    const mine = keep.cards[k];
    if (!mine || c.box > mine.box) keep.cards[k] = c;
  }
  keep.badges = [...new Set([...keep.badges, ...drop.badges])];
  touchProfile(keep);
  state.profiles = state.profiles.filter(x => x.id !== drop.id);
  state.deleted.push(drop.id);
  state.mine = state.mine.filter(id => id !== drop.id);
}
// Perfiles con el mismo nombre que podrían ser de la misma persona (sin usuario propio).
function duplicatesOf(p) {
  return state.profiles.filter(x => x.id !== p.id && sameName(x.name, p.name) && !(accounts && accounts.has(x.id)));
}

// ---------------- Administración ----------------
function touchProfile(p) { p.updatedAt = Date.now(); }

// ---------------- Palabras y repaso espaciado ----------------
function wordObj(level, topic, w) {
  return { key: level + "|" + w[0], en: w[0], es: w[1], ex: w[2], level, topicId: topic.id };
}
function topicWords(level, topic) { return topic.words.map(w => wordObj(level, topic, w)); }
function levelWords(level) { return LEVELS[level].topics.flatMap(t => topicWords(level, t)); }
function findTopic(level, id) { return LEVELS[level].topics.find(t => t.id === id); }

function cardOf(p, key) { return p.cards[key]; }
function isDue(card) { return card && card.due <= today(); }
function isLearned(p, key) { const c = cardOf(p, key); return !!c && c.box >= LEARNED_BOX; }
function learnedTotal(p) { return Object.values(p.cards).filter(c => c.box >= LEARNED_BOX).length; }

function grade(p, key, knew) {
  const c = p.cards[key] || { box: 0, due: today() };
  c.box = knew ? Math.min(c.box + 1, INTERVALS.length - 1) : 0;
  c.due = addDays(INTERVALS[c.box]);
  p.cards[key] = c;
}
function dueWords(p, level) { return levelWords(level).filter(w => isDue(cardOf(p, w.key))); }

// ---------------- Gramática ----------------
function lessonsOf(level) { return HAS_GRAMMAR ? GRAMMAR[level] || [] : []; }
function findLesson(id) {
  if (!HAS_GRAMMAR) return null;
  for (const l of LEVEL_ORDER) {
    const found = (GRAMMAR[l] || []).find(x => x.id === id);
    if (found) return found;
  }
  return null;
}
function lessonsPassed(p) { return Object.values(p.stats.lessons).filter(s => s >= LESSON_PASS).length; }

// ---------------- Logros ----------------
const BADGES = [
  { id: "first", emoji: "👣", name: "Primer paso", desc: "Completa tu primera práctica", test: p => p.stats.sessions >= 1 },
  { id: "streak3", emoji: "🔥", name: "En racha", desc: "Practica 3 días seguidos", test: p => p.stats.bestStreak >= 3 },
  { id: "streak7", emoji: "🌟", name: "Una semana", desc: "Practica 7 días seguidos", test: p => p.stats.bestStreak >= 7 },
  { id: "streak30", emoji: "🏆", name: "Imparable", desc: "Practica 30 días seguidos", test: p => p.stats.bestStreak >= 30 },
  { id: "words25", emoji: "📗", name: "Coleccionista", desc: "Aprende 25 palabras", test: p => learnedTotal(p) >= 25 },
  { id: "words100", emoji: "📚", name: "Biblioteca", desc: "Aprende 100 palabras", test: p => learnedTotal(p) >= 100 },
  { id: "words250", emoji: "🧠", name: "Diccionario andante", desc: "Aprende 250 palabras", test: p => learnedTotal(p) >= 250 },
  { id: "perfect", emoji: "💯", name: "Perfecto", desc: "Termina unos ejercicios sin errores", test: p => p.stats.perfect >= 1 },
  { id: "grammar1", emoji: "📖", name: "Estudioso", desc: "Aprueba una lección de gramática", test: p => lessonsPassed(p) >= 1 },
  { id: "grammar8", emoji: "🎓", name: "Gramático", desc: "Aprueba 8 lecciones de gramática", test: p => lessonsPassed(p) >= 8 },
  { id: "speak10", emoji: "🎤", name: "Buena pronunciación", desc: "Pronuncia bien 10 palabras", test: p => p.stats.speakOk >= 10 },
  { id: "speak50", emoji: "🗣️", name: "Como nativo", desc: "Pronuncia bien 50 palabras", test: p => p.stats.speakOk >= 50 },
  { id: "xp1000", emoji: "⭐", name: "Mil puntos", desc: "Consigue 1000 XP", test: p => p.xp >= 1000 },
];

// ---------------- Voz (pronunciación) ----------------
let voices = [];
function loadVoices() { if ("speechSynthesis" in window) voices = speechSynthesis.getVoices(); }
if ("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  const v = voices.find(v => v.lang === "en-US") || voices.find(v => v.lang && v.lang.startsWith("en"));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

// ================================================================
//  Pantallas
// ================================================================
function render() {
  const p = current();
  document.body.dataset.level = p ? p.level : "";
  renderScreen();
  renderTabbar();
}

// Barra de navegación inferior (como en las apps del celular).
const tabbar = document.createElement("nav");
tabbar.className = "tabbar";
tabbar.setAttribute("aria-label", "Navegación principal");
document.body.appendChild(tabbar);
tabbar.addEventListener("click", e => {
  const b = e.target.closest("[data-to]");
  if (b) go(b.dataset.to);
});
function renderTabbar() {
  const show = !!current() && !session && !draft && !gated();
  document.body.classList.toggle("has-tabbar", show);
  if (!show) { tabbar.innerHTML = ""; return; }
  const active = { lesson: "grammar", admin: "settings", family: "settings", login: "settings", overview: "settings", account: "settings", merge: "home", userLogin: "settings" }[view.name] || view.name;
  const tabs = [["home", "🏠", "Inicio"], ["grammar", "📖", "Gramática"], ["badges", "🏅", "Logros"], ["ranking", "🏆", "Ranking"], ["settings", "⚙️", "Ajustes"]];
  tabbar.innerHTML = tabs.map(([to, icon, label]) =>
    `<button data-to="${to}" class="${active === to ? "active" : ""}" ${active === to ? 'aria-current="page"' : ""}><span class="tab-icon">${icon}</span><span class="tab-label">${label}</span></button>`).join("");
}

function gated() { return SYNC_ON && !state.family && !adminSession; }
function renderScreen() {
  // App solo con invitación: sin familia (y sin ser administrador) solo se puede unir con un código.
  if (gated()) {
    if (view.name === "login") return renderLogin();
    if (view.name === "userLogin") return renderUserLogin();
    return renderInvite();
  }
  if (!session && view.name === "login") return renderLogin();
  if (!session && view.name === "overview") return renderOverview();
  if (!session && view.name === "userLogin") return renderUserLogin();
  const p = current();
  if (!p) {
    if (draft) return renderNewProfile();
    if (view.name === "family") return renderFamily();
    if (view.name === "ranking") return renderRanking();
    if (view.name === "admin") return renderAdmin();
    return renderProfiles();
  }
  if (!session && view.name === "family") return renderFamily();
  if (!session && view.name === "ranking") return renderRanking();
  if (!session && view.name === "admin") return renderAdmin();
  if (session) {
    if (session.i >= session.list.length) {
      if (!session.finished) finishSession();
      return renderResults();
    }
    if (session.type === "cards") return renderCard();
    if (session.type === "speak") return renderSpeak();
    return renderQuiz();
  }
  if (view.name === "settings") return renderSettings();
  if (view.name === "account") return renderAccountSetup();
  if (view.name === "merge") return renderMergeOffer();
  if (view.name === "grammar") return renderGrammarList();
  if (view.name === "lesson") return renderLesson(view.id);
  if (view.name === "badges") return renderBadges();
  renderHome();
}
function go(name, extra) { formError = ""; view = Object.assign({ name }, extra || {}); render(); window.scrollTo(0, 0); }

function topbar(title, backTo) {
  return `<div class="topbar"><h2>${title}</h2><button class="btn-ghost" data-action="go" data-to="${backTo}">Volver</button></div>`;
}

// ---------- Elegir perfil ----------
function familyButton() {
  if (!SYNC_ON) return "";
  return state.family
    ? `<button class="btn-ghost btn-block" data-action="go" data-to="family">👨‍👩‍👧 Familia conectada · ${syncLabel()}</button>`
    : `<button class="btn-secondary btn-block" data-action="go" data-to="family">👨‍👩‍👧 Conectar con mi familia</button>`;
}

function renderProfiles() {
  const visible = state.profiles.filter(p => canUse(p.id));
  const welcome = justJoined || !visible.length;
  const list = visible.map(p => `
    <button class="profile-btn" data-action="pickProfile" data-id="${p.id}">
      <span class="avatar">${p.avatar}</span>
      <span>
        <span class="name">${esc(p.name)}</span><br>
        <span class="muted">Nivel ${p.level} · ⭐ ${p.xp} XP · 🔥 ${streakOf(p)}${SYNC_ON && !state.mine.includes(p.id) ? " · 🛡️ de otro dispositivo" : ""}</span>
      </span>
    </button>`).join("");

  app.innerHTML = `
    <div class="center" style="margin:24px 0 20px">
      <div style="font-size:3rem">🎓</div>
      <h1>Inglés en Familia</h1>
      <p class="muted">${visible.length ? "¿Quién va a practicar hoy?" : "Cada persona usa su propio perfil."}</p>
    </div>
    ${welcome ? `
    <div class="card welcome-card">
      <h3>${justJoined ? "🎉 ¡Ya estás en la familia!" : "👋 ¡Hola!"}</h3>
      <p>¿Es tu primera vez? Crea tu perfil para empezar a practicar.</p>
      <button class="btn-primary btn-block" data-action="newProfile" style="margin-bottom:10px">＋ Crear mi perfil</button>
      ${SYNC_ON ? `<p class="muted">¿Ya tienes usuario? Entra con él y verás todo tu avance:</p>
      <button class="btn-secondary btn-block" data-action="go" data-to="userLogin">🔑 Entrar con mi usuario</button>` : ""}
    </div>` : ""}
    <div class="profile-list">${list}</div>
    ${welcome ? "" : `<button class="btn-primary btn-block" data-action="newProfile" style="margin-bottom:10px">＋ Agregar persona</button>`}
    ${SYNC_ON && state.family && !welcome ? `<button class="btn-ghost btn-block" data-action="go" data-to="userLogin" style="margin-bottom:6px">🔑 Entrar con otro usuario</button>` : ""}
    ${SYNC_ON && state.family && !adminSession ? `<p class="muted center">🔒 Cada persona solo ve su propio perfil.</p>` : ""}
    ${visible.length > 1 ? `<button class="btn-secondary btn-block" data-action="go" data-to="ranking" style="margin-bottom:10px">🏆 Ranking de la semana</button>` : ""}
    ${familyButton()}
    <button class="btn-ghost btn-block" data-action="go" data-to="admin" style="margin-top:8px">🔐 Administración</button>`;
}

// ---------- Ranking familiar ----------
function renderRanking() {
  const medals = ["🥇", "🥈", "🥉"];
  // Solo el administrador ve a toda la familia; cada persona ve sus propios perfiles.
  const rows = state.profiles.filter(p => canUse(p.id))
    .sort((a, b) => weekXpOf(b) - weekXpOf(a) || b.xp - a.xp)
    .map((p, i) => `
      <div class="rank-row ${p.id === state.currentId ? "me" : ""}">
        <span class="rank-pos">${weekXpOf(p) > 0 && i < 3 ? medals[i] : i + 1}</span>
        <span class="avatar">${p.avatar}</span>
        <span class="rank-name"><strong>${esc(p.name)}</strong><br>
          <span class="muted">${p.level} · 🔥 ${streakOf(p)} · ${learnedTotal(p)} palabras</span></span>
        <span class="rank-xp"><strong>${weekXpOf(p)}</strong><br><span class="muted">XP</span></span>
      </div>`).join("");
  const back = current() ? "home" : "profiles";
  app.innerHTML = `
    ${topbar("🏆 Ranking de la semana", back)}
    <p class="muted">${adminSession ? "Puntos de toda la familia desde el lunes (solo lo ves tú como administrador)." : "Tus puntos ganados desde el lunes. Cada lunes empieza una semana nueva."}</p>
    <div class="card">${rows || `<p class="muted">Todavía no hay perfiles.</p>`}</div>
    ${SYNC_ON && !state.family ? `<p class="muted">Para ver a toda la familia aunque cada uno use su celular, <a href="#" data-action="go" data-to="family">conecta tu familia</a>.</p>` : ""}`;
}

// ---------- Familia (sincronización) ----------
function renderFamily() {
  const back = current() ? "settings" : "profiles";
  if (!state.family) {
    app.innerHTML = `
      ${topbar("👨‍👩‍👧 Conectar familia", back)}
      <div class="card">
        <h3>¿Para qué sirve?</h3>
        <p class="muted">Guarda el progreso en la nube: cada persona ve su avance igual en la PC y en el celular.</p>
      </div>
      ${adminSession ? `<div class="card">
        <h3>🛡️ Crear una familia nueva</h3>
        <p class="muted">Como administrador puedes crear la familia aquí y luego compartir el enlace con los demás.</p>
        <button class="btn-primary btn-block" data-action="createFamily">Crear familia</button>
      </div>` : ""}
      <div class="card">
        <h3>¿Ya tienes un enlace o código?</h3>
        <p class="muted">Abre el enlace que te enviaron, o escribe aquí el código de familia:</p>
        <input type="text" id="familyCode" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button class="btn-secondary btn-block" data-action="joinFamily">Unirme</button>
      </div>`;
    return;
  }
  app.innerHTML = `
    ${topbar("👨‍👩‍👧 Mi familia", back)}
    <div class="card">
      <p><strong>${syncLabel()}</strong></p>
      <p class="muted">Para conectar otro celular o PC, envíale este enlace (por ejemplo por WhatsApp) y ábrelo allí.</p>
      <div class="btn-row" style="margin-bottom:10px">
        <button class="btn-primary" data-action="shareLink">📤 Compartir enlace</button>
        <button class="btn-secondary" data-action="copyLink">📋 Copiar</button>
      </div>
      <p class="muted">En iPhone, si instalaste la app en la pantalla de inicio, ábrela y escribe este código en "Conectar con mi familia":</p>
      <p class="family-code">${prettyCode(state.family)}</p>
      <p class="muted">⚠️ Quien tenga este enlace o código puede ver y cambiar el progreso de la familia. Compártelo solo con ellos.</p>
    </div>
    <div class="card">
      <button class="btn-secondary btn-block" data-action="syncNow" style="margin-bottom:10px">🔄 Sincronizar ahora</button>
      <button class="btn-danger btn-block" data-action="leaveFamily">Desconectar este dispositivo</button>
    </div>`;
}

// ---------- Crear perfil ----------
function levelButtons(selected, action) {
  return LEVEL_ORDER.map(l => `
    <button class="level-option ${l === selected ? "selected" : ""}" data-action="${action}" data-v="${l}">
      <strong>${l} · ${LEVELS[l].name}</strong>
      <span class="muted">${LEVELS[l].description}</span>
    </button>`).join("");
}

function renderNewProfile() {
  const avatars = AVATARS.map(a =>
    `<button class="${a === draft.avatar ? "selected" : ""}" data-action="draftAvatar" data-v="${a}" aria-label="Avatar ${a}">${a}</button>`).join("");

  app.innerHTML = `
    <div class="topbar">
      <h2>Nueva persona</h2>
      ${state.profiles.length ? `<button class="btn-ghost" data-action="cancelDraft">Cancelar</button>` : ""}
    </div>
    <div class="card">
      <label class="field" for="name">Nombre</label>
      <input type="text" id="name" maxlength="20" placeholder="Ej. Ana" value="${esc(draft.name)}" autocomplete="off">
      <label class="field">Avatar</label>
      <div class="avatar-picker">${avatars}</div>
      <label class="field">Nivel de inglés</label>
      <div class="level-options">${levelButtons(draft.level, "draftLevel")}</div>
      <button class="btn-primary btn-block" data-action="saveProfile">Empezar</button>
    </div>`;
  const input = document.getElementById("name");
  input.addEventListener("input", () => { draft.name = input.value; });
  if (!draft.name) input.focus();
}

// ---------- Inicio ----------
function renderHome() {
  const p = current();
  const level = LEVELS[p.level];
  const xpToday = todayXp(p);
  const goalPct = Math.min(100, Math.round((xpToday / DAILY_GOAL) * 100));
  const due = dueWords(p, p.level).length;
  const lessons = lessonsOf(p.level);
  const lessonsDone = lessons.filter(l => (p.stats.lessons[l.id] || 0) >= LESSON_PASS).length;

  const levelWordsList = levelWords(p.level);
  const levelLearned = levelWordsList.filter(w => isLearned(p, w.key)).length;
  const levelPct = Math.round((levelLearned / levelWordsList.length) * 100);

  const topics = level.topics.map(t => {
    const words = topicWords(p.level, t);
    const done = words.filter(w => isLearned(p, w.key)).length;
    const pct = Math.round((done / words.length) * 100);
    return `
      <div class="topic-card ${pct === 100 ? "complete" : ""}">
        <div class="topic-head">
          <span class="topic-emoji">${t.emoji}</span>
          <div class="info">
            <h3>${esc(t.name)}</h3>
            <div class="topic-progress">
              <div class="progress"><div style="width:${pct}%"></div></div>
              <span class="muted">${pct === 100 ? "✅" : `${done}/${words.length}`}</span>
            </div>
          </div>
        </div>
        <div class="topic-actions">
          <button class="pill" data-action="startCards" data-topic="${t.id}">🃏 Tarjetas</button>
          <button class="pill pill-primary" data-action="startQuiz" data-topic="${t.id}">✏️ Ejercicios</button>
          ${Recognition ? `<button class="pill" data-action="startSpeak" data-topic="${t.id}">🎤 Hablar</button>` : ""}
        </div>
      </div>`;
  }).join("");

  const greeting = (h => h < 12 ? "¡Buenos días" : h < 19 ? "¡Buenas tardes" : "¡Buenas noches")(new Date().getHours());

  app.innerHTML = `
    <section class="hero">
      <div class="hero-top">
        <button class="hero-avatar" data-action="go" data-to="settings" aria-label="Ajustes de ${esc(p.name)}">${p.avatar}</button>
        <div class="hero-hello">
          <div class="hero-greeting">${greeting},</div>
          <h1>${esc(p.name)}!</h1>
          <span class="level-chip">${p.level} · ${level.name}</span>
        </div>
        <div class="goal-ring" style="--pct:${goalPct}" aria-label="Meta de hoy: ${xpToday} de ${DAILY_GOAL} XP">
          <div><strong>${goalPct >= 100 ? "✅" : xpToday}</strong><span>${goalPct >= 100 ? "¡meta!" : `/${DAILY_GOAL} XP`}</span></div>
        </div>
      </div>
      <div class="hero-stats">
        <div><strong>🔥 ${streakOf(p)}</strong><span>días seguidos</span></div>
        <div><strong>⭐ ${p.xp}</strong><span>puntos XP</span></div>
        <div><strong>📚 ${learnedTotal(p)}</strong><span>aprendidas</span></div>
      </div>
    </section>

    ${SYNC_ON && state.family && accounts && !accounts.has(p.id) ? `
    <button class="review-banner account-banner" data-action="go" data-to="account">
      <span class="review-icon">🔑</span>
      <span><strong>Crea tu usuario y PIN</strong><br><span class="muted">Para entrar a tu perfil desde cualquier celular o PC</span></span>
      <span class="review-go">›</span>
    </button>` : ""}

    ${due ? `
    <button class="review-banner" data-action="startReview">
      <span class="review-icon">🔄</span>
      <span><strong>Repaso del día</strong><br><span class="muted">${due} palabra${due === 1 ? "" : "s"} para no olvidar</span></span>
      <span class="review-go">›</span>
    </button>` : ""}

    ${lessons.length ? `
    <button class="review-banner grammar-banner" data-action="go" data-to="grammar">
      <span class="review-icon">📖</span>
      <span><strong>Gramática ${p.level}</strong><br><span class="muted">${lessonsDone} de ${lessons.length} lecciones aprobadas</span></span>
      <span class="review-go">›</span>
    </button>` : ""}

    <div class="section-title">
      <h2>Vocabulario ${p.level}</h2>
      <span class="muted">${levelLearned}/${levelWordsList.length} · ${levelPct}%</span>
    </div>
    <div class="topics">${topics}</div>`;
}

// ---------- Ajustes del perfil ----------
function renderSettings() {
  const p = current();
  app.innerHTML = `
    ${topbar("Ajustes de " + esc(p.name), "home")}
    <div class="card">
      <label class="field">Cambiar nivel</label>
      <p class="muted">Tu progreso en cada nivel se conserva aunque cambies.</p>
      <div class="level-options">${levelButtons(p.level, "setLevel")}</div>
    </div>
    <div class="card">
      <button class="btn-secondary btn-block" data-action="switchProfile" style="margin-bottom:10px">👥 Cambiar de persona</button>
      ${SYNC_ON && state.family && accounts ? (accounts.has(p.id)
        ? `<p class="muted" style="margin-bottom:10px">🔑 Tu usuario es <strong>${esc(accounts.get(p.id))}</strong>. Con él y tu PIN puedes entrar desde cualquier celular o PC. Si olvidas el PIN, pídele uno nuevo al administrador.</p>`
        : `<button class="btn-primary btn-block" data-action="go" data-to="account" style="margin-bottom:10px">🔑 Crear mi usuario y PIN</button>`) : ""}
      ${SYNC_ON ? `<button class="btn-secondary btn-block" data-action="go" data-to="family" style="margin-bottom:10px">👨‍👩‍👧 ${state.family ? "Mi familia · " + syncLabel() : "Conectar con mi familia"}</button>` : ""}
      <button class="btn-secondary btn-block" data-action="go" data-to="admin">🔐 Administración</button>
    </div>`;
}

// ---------- Usuario y PIN ----------
let formError = "";
function renderAccountSetup() {
  const p = current();
  if (accounts && accounts.has(p.id)) { view = { name: "home" }; return renderHome(); }
  app.innerHTML = `
    ${topbar("🔑 Tu usuario", "home")}
    <div class="card">
      <p>Con tu <strong>usuario</strong> y un <strong>PIN de 4 números</strong> podrás entrar a tu perfil, con todo tu avance, desde cualquier celular o PC.</p>
      <form id="accountForm" novalidate>
        <label class="field" for="accUser">Usuario</label>
        <input type="text" id="accUser" maxlength="20" value="${esc(suggestUsername(p.name))}" autocomplete="username" autocapitalize="none" spellcheck="false">
        <p class="hint">De 3 a 20 letras o números, sin espacios. Ej: ${esc(suggestUsername(p.name) || "ana")}</p>
        <label class="field" for="accPin">PIN (4 números)</label>
        <input type="password" id="accPin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password">
        <label class="field" for="accPin2">Repite el PIN</label>
        <input type="password" id="accPin2" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password">
        <p class="login-error" id="accError" role="alert">${esc(formError)}</p>
        <button type="submit" class="btn-primary btn-block">Crear mi usuario</button>
      </form>
    </div>
    <button class="btn-ghost btn-block" data-action="go" data-to="home">Ahora no</button>`;
}

function renderMergeOffer() {
  const p = current();
  const dups = duplicatesOf(p);
  if (!dups.length) { view = { name: "home" }; return renderHome(); }
  app.innerHTML = `
    ${topbar("🔗 ¿Perfiles repetidos?", "home")}
    <div class="card">
      <p>Encontramos ${dups.length === 1 ? "otro perfil" : "otros perfiles"} con tu mismo nombre. Si ${dups.length === 1 ? "también es tuyo" : "también son tuyos"} (por ejemplo, ${dups.length === 1 ? "lo creaste" : "los creaste"} en otro celular), únelos con el tuyo: se suman los puntos y se guarda tu mejor avance.</p>
      ${dups.map(d => `
        <div class="ov-row">
          <span class="avatar">${d.avatar}</span>
          <span class="ov-main"><strong>${esc(d.name)}</strong><br><span class="muted">${d.level} · ⭐ ${d.xp} XP · ${learnedTotal(d)} palabras</span></span>
          <button class="btn-primary small" data-action="mergeMine" data-id="${d.id}">Es mío: unir</button>
        </div>`).join("")}
    </div>
    <button class="btn-ghost btn-block" data-action="go" data-to="home">No son míos</button>`;
}

function renderUserLogin() {
  const back = state.family ? "profiles" : "family";
  app.innerHTML = `
    ${topbar("🔑 Entrar con mi usuario", back)}
    <div class="card">
      <p class="muted">Escribe el usuario y el PIN que creaste en tu otro celular o en la PC.</p>
      <form id="userLoginForm" novalidate>
        <label class="field" for="loginUser">Usuario</label>
        <input type="text" id="loginUser" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false">
        <label class="field" for="loginPin">PIN</label>
        <input type="password" id="loginPin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="current-password">
        <p class="login-error" id="userLoginError" role="alert">${esc(formError)}</p>
        <button type="submit" class="btn-primary btn-block">Entrar</button>
      </form>
    </div>
    <p class="muted center">¿Olvidaste tu PIN? Pídele uno nuevo al administrador de la familia.</p>`;
}

// ---------- Invitación (sin familia) ----------
function renderInvite() {
  app.innerHTML = `
    <div class="center" style="margin:24px 0 20px">
      <div style="font-size:3rem">🎓</div>
      <h1>Inglés en Familia</h1>
      <p class="muted">Esta app es privada: para usarla necesitas la invitación de tu familia.</p>
    </div>
    <div class="card">
      <h3>📩 ¿Te enviaron un enlace?</h3>
      <p class="muted">Ábrelo en este dispositivo y entrarás directo. También puedes escribir aquí el código de familia:</p>
      <input type="text" id="familyCode" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <button class="btn-primary btn-block" data-action="joinFamily">Unirme a mi familia</button>
    </div>
    <div class="card">
      <h3>🔑 ¿Ya tienes usuario?</h3>
      <p class="muted">Si ya usas la app en otro celular o en la PC, entra con tu usuario y tu PIN.</p>
      <button class="btn-secondary btn-block" data-action="go" data-to="userLogin">Entrar con mi usuario</button>
    </div>
    <button class="btn-ghost btn-block" data-action="go" data-to="login">🛡️ Soy el administrador</button>`;
}

// ---------- Login del administrador ----------
function renderLogin() {
  const back = state.family ? "admin" : "family";
  app.innerHTML = `
    ${topbar("🛡️ Administrador", back)}
    <div class="card">
      <p class="muted">Entra con el correo y la contraseña de administrador que creaste en Supabase.</p>
      <form id="loginForm" novalidate>
        <label class="field" for="adminEmail">Correo</label>
        <input type="email" id="adminEmail" autocomplete="username" required>
        <label class="field" for="adminPass">Contraseña</label>
        <input type="password" id="adminPass" autocomplete="current-password" required>
        <p class="login-error" id="loginError" role="alert">${esc(adminError)}</p>
        <button type="submit" class="btn-primary btn-block" ${adminBusy ? "disabled" : ""}>${adminBusy ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>`;
}

// ---------- Panel general del administrador ----------
function ago(iso, nowMs) {
  const s = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 1000));
  if (!isFinite(s)) return "—";
  if (s < 120) return "ahora";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? "ayer" : `hace ${d} días`;
}
const ONLINE_MS = 2 * 60 * 1000;
function renderOverview() {
  if (!adminSession) { view = { name: "login" }; return renderLogin(); }
  const head = topbar("🛡️ Panel general", "admin");
  if (!adminData) {
    app.innerHTML = `${head}<div class="card center">${adminError ? `<p>⚠️ ${esc(adminError)}</p><button class="btn-secondary" data-action="loadOverview">Reintentar</button>` : `<p class="muted">Cargando…</p>`}</div>`;
    if (!adminBusy && !adminError) actions.loadOverview();
    return;
  }
  const now = Date.parse(adminData.now) || Date.now();
  const families = Array.isArray(adminData.families) ? adminData.families : [];
  let people = 0, devices = 0;
  const online = [];
  const famHtml = families.map((f, i) => {
    const profs = cleanProfiles(f.profiles);
    const devs = (Array.isArray(f.devices) ? f.devices : []).filter(d => d && typeof d.last_seen === "string");
    people += profs.length;
    devices += devs.length;
    const name = `Familia ${i + 1} · ${esc(String(f.hint || "").slice(0, 4))}…`;
    devs.forEach(d => { if (now - Date.parse(d.last_seen) < ONLINE_MS) online.push({ d, fam: name }); });
    const accs = new Map((Array.isArray(f.accounts) ? f.accounts : [])
      .filter(a => a && isId(a.profile_id) && typeof a.username === "string").map(a => [a.profile_id, a]));
    const profRows = profs.map(p => {
      const acc = accs.get(p.id);
      return `
      <div class="ov-row">
        <span class="avatar">${p.avatar}</span>
        <span class="ov-main"><strong>${esc(p.name)}</strong><br>
          <span class="muted">${p.level} · ⭐ ${p.xp} XP · 🔥 ${streakOf(p)} · ${learnedTotal(p)} palabras</span><br>
          <span class="muted">${acc ? `🔑 ${esc(acc.username.slice(0, 20))}${acc.locked ? " · 🔒 bloqueado por intentos" : ""} · <a href="#" data-action="adminSetPin" data-username="${esc(acc.username.slice(0, 20))}" data-name="${esc(p.name)}">nuevo PIN</a>` : "sin usuario todavía"}</span></span>
        <span class="muted ov-side">${p.lastActive ? (p.lastActive === today() ? "practicó hoy" : "última vez " + esc(p.lastActive)) : "sin practicar"}</span>
      </div>`;
    }).join("") || `<p class="muted">Sin personas todavía.</p>`;
    const devRows = devs.map(d => {
      const on = now - Date.parse(d.last_seen) < ONLINE_MS;
      return `
      <div class="ov-row">
        <span class="dot ${on ? "on" : ""}" aria-hidden="true"></span>
        <span class="ov-main">${esc(String(d.platform || "Dispositivo"))}<br>
          <span class="muted">${d.profile_name ? "Usando: " + esc(String(d.profile_name)) : "En la pantalla de perfiles"}</span></span>
        <span class="muted ov-side">${on ? "🟢 conectado" : ago(d.last_seen, now)}</span>
      </div>`;
    }).join("") || `<p class="muted">Ningún dispositivo se ha conectado desde que se activó el panel.</p>`;
    return `
      <div class="card">
        <h3>👨‍👩‍👧 ${name}</h3>
        <p class="muted">Último cambio: ${ago(f.updated_at, now)}</p>
        <h4>Personas</h4>${profRows}
        <h4>Dispositivos</h4>${devRows}
        ${/^[0-9a-f]{32}$/.test(f.id) ? `<button class="btn-danger btn-block small" style="margin-top:12px" data-action="deleteFamily" data-id="${f.id}" data-name="${name}" data-people="${profs.length}">🗑️ Borrar familia</button>` : ""}
      </div>`;
  }).join("") || `<div class="card"><p class="muted">Todavía no hay familias creadas.</p></div>`;

  const onlineHtml = online.length
    ? online.map(({ d, fam }) => `
      <div class="ov-row"><span class="dot on" aria-hidden="true"></span>
        <span class="ov-main"><strong>${esc(String(d.profile_name || "Sin perfil elegido"))}</strong><br>
        <span class="muted">${esc(String(d.platform || ""))} · ${fam}</span></span></div>`).join("")
    : `<p class="muted">Nadie tiene la app abierta en este momento.</p>`;

  app.innerHTML = `
    ${head}
    <div class="ov-stats">
      <div class="ov-stat"><strong>${families.length}</strong><span>familias</span></div>
      <div class="ov-stat"><strong>${people}</strong><span>personas</span></div>
      <div class="ov-stat"><strong>${devices}</strong><span>dispositivos</span></div>
      <div class="ov-stat"><strong>${online.length}</strong><span>conectados</span></div>
    </div>
    <div class="card">
      <h3>🟢 Conectados ahora</h3>
      ${onlineHtml}
    </div>
    ${famHtml}
    <p class="muted">Solo aparecen los dispositivos conectados a una familia. Como la app es solo con invitación, nadie más puede guardar datos.</p>
    <div class="btn-row">
      <button class="btn-secondary" data-action="loadOverview" ${adminBusy ? "disabled" : ""}>🔄 Actualizar</button>
      <button class="btn-danger" data-action="adminLogout">Cerrar sesión</button>
    </div>`;
}

// ---------- Panel de administración ----------
function renderAdmin() {
  const back = current() ? "settings" : "profiles";
  const adminCard = !SYNC_ON ? "" : adminSession ? `
    <div class="card">
      <h3>🛡️ Sesión de administrador</h3>
      <p class="muted">Ves todas las familias, sus personas y quién está conectado ahora.</p>
      <button class="btn-primary btn-block" data-action="openOverview" style="margin-bottom:10px">🛡️ Panel general</button>
      <button class="btn-ghost btn-block" data-action="adminLogout">Cerrar sesión</button>
    </div>` : `
    <div class="card">
      <h3>🛡️ Administrador</h3>
      <p class="muted">Entra con tu cuenta para ver todas las familias y quién está conectado.</p>
      <button class="btn-secondary btn-block" data-action="go" data-to="login">Entrar como administrador</button>
    </div>`;
  const people = state.profiles.map(p => `
    <div class="admin-row">
      <span class="avatar">${p.avatar}</span>
      <div class="admin-info">
        <strong>${esc(p.name)}</strong>
        <div class="muted">⭐ ${p.xp} XP · 📚 ${learnedTotal(p)} palabras${accounts ? " · " + (accounts.has(p.id) ? "🔑 " + esc(accounts.get(p.id)) : "sin usuario") : ""}</div>
        ${state.profiles.length > 1 ? `<select class="admin-merge" data-id="${p.id}" aria-label="Unir el perfil de ${esc(p.name)}">
          <option value="">🔗 Unir este perfil dentro de…</option>
          ${state.profiles.filter(x => x.id !== p.id).map(x => `<option value="${x.id}">${esc(x.name)} (${x.xp} XP)</option>`).join("")}
        </select>` : ""}
        <select class="admin-level" data-id="${p.id}" aria-label="Nivel de ${esc(p.name)}">
          ${LEVEL_ORDER.map(l => `<option value="${l}" ${l === p.level ? "selected" : ""}>${l} · ${LEVELS[l].name}</option>`).join("")}
        </select>
      </div>
      <div class="admin-actions">
        ${accounts && accounts.has(p.id) ? `<button class="btn-secondary small" data-action="adminSetPin" data-username="${esc(accounts.get(p.id))}" data-name="${esc(p.name)}">Nuevo PIN</button>` : ""}
        <button class="btn-secondary small" data-action="adminReset" data-id="${p.id}">Reiniciar</button>
        <button class="btn-danger small" data-action="adminDelete" data-id="${p.id}">Borrar</button>
      </div>
    </div>`).join("") || `<p class="muted">Todavía no hay perfiles.</p>`;

  const familyCard = !SYNC_ON ? "" : state.family ? `
    <div class="card">
      <h3>👨‍👩‍👧 Familia conectada</h3>
      <p class="muted">${syncLabel()}</p>
      <button class="btn-secondary btn-block" data-action="go" data-to="family" style="margin-bottom:10px">📤 Ver o compartir el enlace</button>
      <button class="btn-secondary btn-block" data-action="rotateFamily" style="margin-bottom:10px">🔁 Cambiar el código de la familia</button>
      <p class="muted">Úsalo si el enlace llegó a alguien que no debía: el enlace viejo deja de funcionar y tendrás que enviar el nuevo a tu familia.</p>
      <button class="btn-danger btn-block" data-action="leaveFamily">Desconectar este dispositivo</button>
    </div>` : `
    <div class="card">
      <h3>👨‍👩‍👧 Familia</h3>
      <p class="muted">Este dispositivo no está conectado con la familia.</p>
      <button class="btn-secondary btn-block" data-action="go" data-to="family">Conectar con mi familia</button>
    </div>`;

  // Sin sesión de administrador solo se ve cómo entrar: cambiar o borrar perfiles es del administrador.
  if (SYNC_ON && !adminSession) {
    app.innerHTML = `
      ${topbar("🔐 Administración", back)}
      ${adminCard}
      <p class="muted">Cambiar el nivel, reiniciar o borrar perfiles, y las copias de seguridad, son solo para el administrador.</p>`;
    return;
  }

  app.innerHTML = `
    ${topbar("🔐 Administración", back)}
    ${adminCard}
    <div class="card">
      <h3>👥 Personas</h3>
      ${people}
    </div>
    ${familyCard}
    <div class="card">
      <h3>💾 Copia de seguridad</h3>
      <p class="muted">Descarga un archivo con todo el progreso de la familia. Guárdalo en tu PC o en Google Drive por si algo falla.</p>
      <div class="btn-row">
        <button class="btn-secondary" data-action="downloadBackup">⬇️ Descargar</button>
        <button class="btn-secondary" data-action="pickBackup">⬆️ Restaurar</button>
      </div>
      <input type="file" id="restoreFile" accept="application/json,.json" hidden>
    </div>`;
}

// ---------- Gramática ----------
function renderGrammarList() {
  const p = current();
  const items = lessonsOf(p.level).map(l => {
    const best = p.stats.lessons[l.id];
    const status = best === undefined ? `<span class="muted">Sin hacer</span>`
      : best >= LESSON_PASS ? `<span class="tag ok">✅ Aprobada · ${best}/${l.exercises.length}</span>`
      : `<span class="tag">Mejor resultado: ${best}/${l.exercises.length}</span>`;
    return `
      <button class="profile-btn" data-action="openLesson" data-id="${l.id}">
        <span class="avatar">${l.emoji}</span>
        <span><span class="name">${esc(l.title)}</span><br>${status}</span>
      </button>`;
  }).join("");
  app.innerHTML = `
    ${topbar("📖 Gramática · " + p.level, "home")}
    <p class="muted">Lee la explicación y luego practica. Se aprueba con ${LESSON_PASS} respuestas correctas.</p>
    <div class="profile-list">${items}</div>`;
}

function renderLesson(id) {
  const l = findLesson(id);
  if (!l) return go("grammar");
  const examples = l.examples.map(([en, es]) => `
    <li class="example-row">
      <button class="speak-btn small" data-action="speak" data-text="${esc(en)}" aria-label="Escuchar">🔊</button>
      <span><b>${esc(en)}</b><br><span class="muted">${esc(es)}</span></span>
    </li>`).join("");
  app.innerHTML = `
    ${topbar(l.emoji + " " + esc(l.title), "grammar")}
    <div class="card lesson">${l.explanation}</div>
    <div class="card">
      <h3>Ejemplos</h3>
      <ul class="examples">${examples}</ul>
    </div>
    <button class="btn-primary btn-block" data-action="startGrammar" data-id="${l.id}">✏️ Practicar (${l.exercises.length} preguntas)</button>`;
}

// ---------- Logros ----------
function renderBadges() {
  const p = current();
  const items = BADGES.map(b => {
    const got = p.badges.includes(b.id);
    return `<div class="badge ${got ? "" : "locked"}">
      <div class="badge-emoji">${b.emoji}</div>
      <strong>${b.name}</strong>
      <div class="muted">${b.desc}</div>
    </div>`;
  }).join("");
  app.innerHTML = `
    ${topbar("🏅 Logros", "home")}
    <p class="muted">Llevas ${p.badges.length} de ${BADGES.length}.</p>
    <div class="badges">${items}</div>`;
}

// ================================================================
//  Prácticas
// ================================================================
function sessionHeader() {
  const total = session.list.length;
  const pct = Math.round((session.i / total) * 100);
  return `
    <div class="session-top">
      <button class="btn-ghost" data-action="quitSession" aria-label="Salir">✕</button>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <span class="muted">${Math.min(session.i + 1, total)}/${total}</span>
    </div>`;
}
function newSession(type, list, extra) {
  session = Object.assign({ type, list, i: 0, right: 0, xp: 0, finished: false }, extra || {});
  render();
  window.scrollTo(0, 0);
}

// ---------- Tarjetas ----------
function startCards(topicId) {
  const p = current();
  const words = topicWords(p.level, findTopic(p.level, topicId));
  const due = words.filter(w => isDue(cardOf(p, w.key)));
  const fresh = words.filter(w => !cardOf(p, w.key));
  let items = shuffle(due).concat(shuffle(fresh));
  if (!items.length) items = shuffle(words); // todo al día: práctica libre
  newSession("cards", items.slice(0, 10), { flipped: false });
}
function startReview() {
  const p = current();
  newSession("cards", shuffle(dueWords(p, p.level)).slice(0, 20), { flipped: false });
}

function renderCard() {
  const w = session.list[session.i];
  const back = session.flipped ? `
      <div class="translation">${esc(w.es)}</div>
      <div class="example">"${esc(w.ex)}"</div>
      <button class="speak-btn" data-action="speak" data-text="${esc(w.ex)}">🔊 Escuchar frase</button>` :
    `<div class="hint">Toca la tarjeta para ver la traducción</div>`;

  app.innerHTML = `
    ${sessionHeader()}
    <div class="flashcard" data-action="flip">
      <div class="word">${esc(w.en)}</div>
      <button class="speak-btn" data-action="speak" data-text="${esc(w.en)}">🔊 Escuchar</button>
      ${back}
    </div>
    ${session.flipped ? `
      <div class="btn-row">
        <button class="btn-danger" data-action="cardAnswer" data-knew="0">😕 No la sabía</button>
        <button class="btn-primary" data-action="cardAnswer" data-knew="1" style="background:var(--ok)">😄 La sabía</button>
      </div>` : `<button class="btn-primary btn-block" data-action="flip">Mostrar respuesta</button>`}`;
  if (!session.flipped && !session.spoken) { session.spoken = true; speak(w.en); }
}

function cardAnswer(knew) {
  const p = current();
  const w = session.list[session.i];
  grade(p, w.key, knew);
  const xp = knew ? 5 : 1;
  addXp(p, xp);
  session.xp += xp;
  if (knew) session.right++;
  save();
  session.i++;
  session.flipped = false;
  session.spoken = false;
  render();
}

// ---------- Ejercicios de vocabulario ----------
function pickOptions(correct, pool, field) {
  const others = shuffle(pool.filter(w => w[field] !== correct[field])).map(w => w[field]);
  const unique = [...new Set(others)].slice(0, 3);
  return shuffle([correct[field], ...unique]);
}
function blankSentence(w) {
  const idx = w.ex.toLowerCase().indexOf(w.en.toLowerCase());
  if (idx < 0) return null;
  return w.ex.slice(0, idx) + "_____" + w.ex.slice(idx + w.en.length);
}
function orderTokens(sentence) {
  const tokens = sentence.replace(/[.?!]+$/, "").split(/\s+/);
  if (tokens.length < 3 || tokens.length > 9) return null;
  if (tokens[0] !== "I" && !tokens[0].startsWith("I'")) tokens[0] = tokens[0][0].toLowerCase() + tokens[0].slice(1);
  return tokens;
}

function wordQuestion(w, pool) {
  const kinds = ["en-es", "es-en", "listen", "dictation"];
  if (blankSentence(w)) kinds.push("fill", "fill");
  if (orderTokens(w.ex)) kinds.push("order");
  const kind = pick(kinds);
  const base = { word: w, done: false, ok: null, full: w.ex };

  if (kind === "order") {
    const answer = orderTokens(w.ex);
    return Object.assign(base, {
      kind: "order",
      prompt: `<div class="muted">Ordena la frase</div><div class="muted">(${esc(w.en)} = ${esc(w.es)})</div>`,
      answer,
      tokens: shuffle(answer.map((t, id) => ({ t, id }))),
      picked: [],
    });
  }
  if (kind === "dictation") {
    return Object.assign(base, {
      kind: "type",
      prompt: `<div class="muted">Escucha y escribe la palabra en inglés</div>
        <div style="margin:14px 0"><button class="speak-btn speak-big" data-action="speak" data-text="${esc(w.en)}" aria-label="Escuchar">🔊</button></div>`,
      answer: w.en,
      speakOnShow: w.en,
      value: "",
    });
  }
  const field = kind === "es-en" || kind === "fill" ? "en" : "es";
  const prompts = {
    "en-es": `<div class="muted">¿Qué significa?</div><div class="prompt">${esc(w.en)}</div>
      <button class="speak-btn" data-action="speak" data-text="${esc(w.en)}">🔊 Escuchar</button>`,
    "es-en": `<div class="muted">¿Cómo se dice en inglés?</div><div class="prompt">${esc(w.es)}</div>`,
    "listen": `<div class="muted">Escucha y elige el significado</div>
      <div style="margin:14px 0"><button class="speak-btn speak-big" data-action="speak" data-text="${esc(w.en)}" aria-label="Escuchar">🔊</button></div>`,
    "fill": `<div class="muted">Completa la frase</div><div class="sentence">${esc(blankSentence(w))}</div><div class="muted">(${esc(w.es)})</div>`,
  };
  return Object.assign(base, {
    kind: "choice",
    prompt: prompts[kind],
    options: pickOptions(w, pool, field),
    answer: w[field],
    speakOnShow: kind === "en-es" || kind === "listen" ? w.en : null,
  });
}

function startQuiz(topicId) {
  const p = current();
  const words = topicWords(p.level, findTopic(p.level, topicId));
  const pool = levelWords(p.level);
  newSession("quiz", shuffle(words).slice(0, QUIZ_SIZE).map(w => wordQuestion(w, pool)));
}

// ---------- Ejercicios de gramática ----------
function startGrammar(id) {
  const l = findLesson(id);
  const list = shuffle(l.exercises).map(ex => ({
    kind: "choice",
    prompt: `<div class="muted">Elige la opción correcta</div><div class="sentence">${esc(ex.q.replace("___", "_____"))}</div>`,
    options: shuffle(ex.options),
    answer: ex.answer,
    tip: ex.tip,
    full: ex.q.replace("___", ex.answer),
    done: false, ok: null,
  }));
  newSession("grammar", list, { lessonId: id });
}

// ---------- Pantalla de pregunta (vocabulario y gramática) ----------
function renderQuiz() {
  const q = session.list[session.i];
  let body = "";

  if (q.kind === "choice") {
    body = `<div class="options">${q.options.map((o, idx) => {
      let cls = "option";
      if (q.done && o === q.answer) cls += " correct";
      else if (q.done && o === q.chosen) cls += " wrong";
      return `<button class="${cls}" data-action="choose" data-idx="${idx}" ${q.done ? "disabled" : ""}>${esc(o)}</button>`;
    }).join("")}</div>`;
  } else if (q.kind === "order") {
    const chosen = q.picked.map((id, pos) => {
      const t = q.tokens.find(x => x.id === id).t;
      return `<button class="chip" data-action="unpickWord" data-pos="${pos}" ${q.done ? "disabled" : ""}>${esc(t)}</button>`;
    }).join("");
    const pool = q.tokens.map(t => q.picked.includes(t.id)
      ? `<span class="chip used">${esc(t.t)}</span>`
      : `<button class="chip" data-action="pickWord" data-id="${t.id}" ${q.done ? "disabled" : ""}>${esc(t.t)}</button>`).join("");
    body = `
      <div class="order-answer ${q.done ? (q.ok ? "correct" : "wrong") : ""}">${chosen || `<span class="muted">Toca las palabras en orden</span>`}</div>
      <div class="order-pool">${pool}</div>
      ${q.done ? "" : `<button class="btn-primary btn-block" data-action="checkOrder" ${q.picked.length < q.tokens.length ? "disabled" : ""}>Comprobar</button>`}`;
  } else {
    body = `
      <input type="text" id="answer" class="${q.done ? (q.ok ? "correct" : "wrong") : ""}" value="${esc(q.value)}"
        placeholder="Escribe aquí…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${q.done ? "disabled" : ""}>
      ${q.done ? "" : `<button class="btn-primary btn-block" data-action="checkType">Comprobar</button>`}`;
  }

  let feedback = "";
  if (q.done) {
    const head = q.ok ? `¡Correcto! +${QUIZ_XP} XP` : `Casi… la respuesta es: ${esc(q.kind === "order" ? q.full : q.answer)}`;
    const detail = q.word ? `<span>${esc(q.word.en)} = ${esc(q.word.es)}</span><br>` : `<span>${esc(q.tip || "")}</span><br>`;
    feedback = `
      <div class="feedback ${q.ok ? "ok" : "bad"}">
        <strong>${head}</strong><br>${detail}
        <em>"${esc(q.full)}"</em>
        <button class="speak-btn" data-action="speak" data-text="${esc(q.full)}" style="margin-top:8px">🔊 Frase</button>
      </div>
      <button class="btn-primary btn-block" data-action="nextQuestion">Continuar</button>`;
  }

  app.innerHTML = `
    ${sessionHeader()}
    <div class="question">${q.prompt}</div>
    ${body}
    ${feedback}`;

  if (q.kind === "type" && !q.done) {
    const input = document.getElementById("answer");
    input.addEventListener("input", () => { q.value = input.value; });
    input.focus();
  }
  if (!q.done && !q.spoken && q.speakOnShow) { q.spoken = true; speak(q.speakOnShow); }
}

function markAnswer(ok) {
  const q = session.list[session.i];
  const p = current();
  q.done = true;
  q.ok = ok;
  if (q.word) grade(p, q.word.key, ok);
  if (ok) {
    session.right++;
    session.xp += QUIZ_XP;
    addXp(p, QUIZ_XP);
  }
  save();
  if (navigator.vibrate) navigator.vibrate(ok ? 30 : [60, 40, 60]);
  render();
}

// ---------- Pronunciación con micrófono ----------
function startSpeak(topicId) {
  const p = current();
  const words = topicWords(p.level, findTopic(p.level, topicId));
  newSession("speak", shuffle(words).slice(0, 8), { phrase: false, status: null, gotIt: false });
}

function speakTarget() {
  const w = session.list[session.i];
  return session.phrase ? w.ex : w.en;
}

function renderSpeak() {
  const w = session.list[session.i];
  const target = speakTarget();
  const st = session.status;
  let status = `<p class="muted center">Pulsa el micrófono y di la ${session.phrase ? "frase" : "palabra"} en voz alta.</p>`;
  if (st === "listening") status = `<p class="center listening">🎙️ Te escucho…</p>`;
  else if (st && st.error) status = `<div class="feedback bad">${esc(st.error)}</div>`;
  else if (st) status = `
    <div class="feedback ${st.ok ? "ok" : "bad"}">
      <strong>${st.ok ? "¡Muy bien! Se entendió perfecto 👏" : "Casi… inténtalo otra vez"}</strong><br>
      Te entendí: <em>"${esc(st.heard || "…")}"</em>
    </div>`;

  app.innerHTML = `
    ${sessionHeader()}
    <div class="flashcard" style="cursor:default">
      <div class="muted">Di en voz alta:</div>
      <div class="${session.phrase ? "sentence" : "word"}">${esc(target)}</div>
      <div class="muted">${esc(w.es)}</div>
      <button class="speak-btn" data-action="speak" data-text="${esc(target)}">🔊 Escuchar primero</button>
    </div>
    <div class="center" style="margin-bottom:14px">
      <button class="mic-btn ${st === "listening" ? "active" : ""}" data-action="listen" aria-label="Hablar" ${st === "listening" ? "disabled" : ""}>🎤</button>
    </div>
    ${status}
    <div class="btn-row">
      <button class="btn-secondary" data-action="togglePhrase">${session.phrase ? "Solo la palabra" : "Probar con la frase"}</button>
      <button class="btn-primary" data-action="nextSpeak">${session.gotIt ? "Siguiente →" : "Saltar"}</button>
    </div>`;
}

function listen() {
  const s = session;
  const target = speakTarget();
  let rec;
  try { rec = new Recognition(); } catch { s.status = { error: "Tu navegador no permite usar el micrófono aquí." }; return render(); }
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  speechSynthesis && speechSynthesis.cancel();

  rec.onresult = e => {
    if (session !== s) return;
    const alts = Array.from(e.results[0]).map(a => a.transcript);
    let best = { text: alts[0], score: 0 };
    alts.forEach(t => { const sc = similarity(t, target); if (sc > best.score) best = { text: t, score: sc }; });
    const ok = best.score >= 0.75;
    s.status = { ok, heard: ok ? best.text : alts[0] };
    if (ok && !s.gotIt) {
      const p = current();
      s.gotIt = true;
      s.right++;
      s.xp += SPEAK_XP;
      addXp(p, SPEAK_XP);
      p.stats.speakOk++;
      save();
      if (navigator.vibrate) navigator.vibrate(30);
    }
    render();
  };
  rec.onerror = e => {
    if (session !== s) return;
    const msgs = {
      "not-allowed": "Necesito permiso para usar el micrófono. Permítelo en el candado de la barra de direcciones.",
      "service-not-allowed": "Necesito permiso para usar el micrófono.",
      "no-speech": "No te escuché. Acércate al micrófono e inténtalo de nuevo.",
      "network": "El reconocimiento de voz necesita conexión a internet.",
      "audio-capture": "No encuentro ningún micrófono.",
    };
    s.status = { error: msgs[e.error] || "No se pudo escuchar. Inténtalo de nuevo." };
    render();
  };
  rec.onend = () => {
    if (session !== s || s.status !== "listening") return;
    s.status = { error: "No te escuché. Inténtalo de nuevo." };
    render();
  };
  s.status = "listening";
  render();
  rec.start();
}

// ---------- Fin de la práctica y resultados ----------
function finishSession() {
  const p = current();
  session.finished = true;
  p.stats.sessions++;
  if (session.type === "quiz") {
    p.stats.quizzes++;
    if (session.right === session.list.length) p.stats.perfect++;
  }
  if (session.type === "grammar") {
    p.stats.lessons[session.lessonId] = Math.max(p.stats.lessons[session.lessonId] || 0, session.right);
    if (session.right === session.list.length) p.stats.perfect++;
  }
  session.newBadges = BADGES.filter(b => !p.badges.includes(b.id) && b.test(p));
  session.newBadges.forEach(b => p.badges.push(b.id));
  save();
}

function renderResults() {
  const total = session.list.length;
  const pct = total ? session.right / total : 0;
  const emoji = pct >= 0.9 ? "🏆" : pct >= 0.6 ? "🎉" : "💪";
  const msg = pct >= 0.9 ? "¡Excelente trabajo!" : pct >= 0.6 ? "¡Muy bien!" : "¡Sigue practicando, vas mejorando!";
  const label = session.type === "speak" ? "bien pronunciadas" : "correctas";
  let extra = "";
  if (session.type === "grammar") {
    extra = session.right >= LESSON_PASS
      ? `<div class="feedback ok center"><strong>✅ ¡Lección aprobada!</strong></div>`
      : `<div class="feedback bad center">Necesitas ${LESSON_PASS} correctas para aprobar. Repasa la explicación e inténtalo otra vez.</div>`;
  }
  const badges = (session.newBadges || []).map(b => `
    <div class="badge new"><div class="badge-emoji">${b.emoji}</div><strong>${b.name}</strong><div class="muted">${b.desc}</div></div>`).join("");
  const back = session.type === "grammar" ? "grammar" : "home";

  const confetti = pct >= 0.6
    ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
        `<span style="left:${Math.round(Math.random() * 100)}%;animation-delay:${(Math.random() * 0.6).toFixed(2)}s;animation-duration:${(1.6 + Math.random() * 1.2).toFixed(2)}s">${["🎉", "⭐", "✨", "🎊", "💜", "💚"][i % 6]}</span>`).join("")}</div>`
    : "";

  app.innerHTML = `
    ${confetti}
    <div class="result-emoji">${emoji}</div>
    <h1 class="center">${msg}</h1>
    <p class="center muted">${session.right} de ${total} ${label}</p>
    ${extra}
    <div class="stats" style="grid-template-columns:repeat(2,1fr)">
      <div class="stat"><div class="value">⭐ +${session.xp}</div><div class="label">XP ganados</div></div>
      <div class="stat"><div class="value">🔥 ${streakOf(current())}</div><div class="label">días seguidos</div></div>
    </div>
    ${badges ? `<h3 class="center">🏅 ¡Nuevo logro!</h3><div class="badges" style="margin-bottom:14px">${badges}</div>` : ""}
    <button class="btn-primary btn-block" data-action="endSession" data-to="${back}">${back === "grammar" ? "Volver a gramática" : "Volver al inicio"}</button>`;
}

// ================================================================
//  Acciones (clics)
// ================================================================
const actions = {
  newProfile() { draft = { name: "", avatar: AVATARS[state.profiles.length % AVATARS.length], level: "B1" }; render(); },
  cancelDraft() { draft = null; render(); },
  draftAvatar(d) { draft.avatar = d.v; renderNewProfile(); },
  draftLevel(d) { draft.level = d.v; renderNewProfile(); },
  saveProfile() {
    const name = draft.name.trim();
    if (!name) { const i = document.getElementById("name"); i.focus(); i.style.borderColor = "var(--bad)"; return; }
    const p = { id: uid(), name, avatar: draft.avatar, level: draft.level, xp: 0, todayXp: 0, xpDate: null, streak: 0, lastActive: null, cards: {} };
    ensureProfile(p);
    state.profiles.push(p);
    claim(p.id);
    state.currentId = p.id;
    draft = null;
    view = { name: SYNC_ON && state.family && accounts ? "account" : "home" };
    save();
    render();
  },
  pickProfile(d) { if (!canUse(d.id)) return; claim(d.id); state.currentId = d.id; view = { name: "home" }; writeLocal(); render(); ping(); },
  switchProfile() { justJoined = false; state.currentId = null; view = { name: "profiles" }; writeLocal(); render(); ping(); },
  async createFamily() {
    const token = await adminToken();
    if (!token) { alert("Tu sesión de administrador terminó. Vuelve a entrar."); return go("login"); }
    const code = newFamilyCode();
    try {
      await rpc("create_family", { p_code: code, p_data: familyPayload() }, token);
    } catch {
      alert("No se pudo crear la familia. Revisa tu conexión a internet e inténtalo de nuevo.");
      return;
    }
    state.family = code;
    writeLocal();
    syncStatus = { state: "idle" };
    render();
    syncNow();
    ping();
  },
  async loadOverview() {
    if (adminBusy) return;
    adminBusy = true;
    adminError = "";
    if (adminData) render();
    try {
      const token = await adminToken();
      if (!token) { adminBusy = false; adminError = "Tu sesión terminó. Vuelve a entrar."; return go("login"); }
      adminData = await rpc("admin_overview", {}, token);
      if (!adminData || typeof adminData !== "object") throw new Error("vacío");
    } catch {
      adminData = null;
      adminError = navigator.onLine ? "No se pudo cargar el panel." : "Sin internet.";
    }
    adminBusy = false;
    if (view.name === "overview") render();
  },
  async deleteFamily(d) {
    const people = Number(d.people) || 0;
    const msg = people
      ? `¿Borrar ${d.name}? Tiene ${people} persona(s): se borrará su progreso guardado en la nube y sus dispositivos quedarán desconectados. Esto no se puede deshacer.`
      : `¿Borrar ${d.name}? No tiene personas. Esto no se puede deshacer.`;
    if (!confirm(msg)) return;
    if (people && prompt('Para confirmar, escribe BORRAR:') !== "BORRAR") return;
    const token = await adminToken();
    if (!token) { adminError = "Tu sesión terminó. Vuelve a entrar."; return go("login"); }
    try {
      await rpc("admin_delete_family", { p_id: d.id }, token);
    } catch {
      alert("No se pudo borrar la familia. Revisa tu conexión a internet e inténtalo de nuevo.");
      return;
    }
    actions.loadOverview();
  },
  openOverview() { adminData = null; adminError = ""; go("overview"); },
  async adminLogout() {
    await adminLogout();
    adminError = "";
    go(state.family ? "admin" : "family");
  },
  joinFamily() {
    const input = document.getElementById("familyCode");
    const code = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length < 20) { input.focus(); input.style.borderColor = "var(--bad)"; return; }
    state.family = code;
    view = { name: "home" };
    justJoined = !current();
    writeLocal();
    syncStatus = { state: "idle" };
    input.blur();
    render();
    syncNow().then(ping);
  },
  async mergeMine(d) {
    const p = current();
    const drop = state.profiles.find(x => x.id === d.id);
    if (!p || !drop) return;
    if (!confirm(`¿Unir "${drop.name}" con tu perfil? Se suman los puntos y el avance, y queda un solo perfil.`)) return;
    mergeProfiles(p, drop);
    save(false);
    render();
  },
  async adminSetPin(d) {
    const pin = prompt(`PIN nuevo para ${d.name} (usuario ${d.username}). Escribe 4 números:`);
    if (pin === null) return;
    if (!isPin(pin.trim())) { alert("El PIN debe tener exactamente 4 números."); return; }
    const token = await adminToken();
    if (!token) { adminError = "Tu sesión terminó. Vuelve a entrar."; return go("login"); }
    try {
      await rpc("admin_set_pin", { p_username: d.username, p_pin: pin.trim() }, token);
      alert(`Listo. Dile a ${d.name} que su PIN nuevo es ${pin.trim()}.`);
      if (view.name === "overview") actions.loadOverview();
    } catch {
      alert("No se pudo cambiar el PIN. Revisa tu conexión e inténtalo de nuevo.");
    }
  },
  async shareLink() {
    if (navigator.share) {
      try { await navigator.share({ title: "Inglés en Familia", text: "Únete a nuestra familia en la app de inglés:", url: familyLink() }); } catch { }
    } else actions.copyLink();
  },
  async copyLink() {
    try { await navigator.clipboard.writeText(familyLink()); alert("Enlace copiado. Pégalo en WhatsApp o en un correo."); }
    catch { prompt("Copia este enlace:", familyLink()); }
  },
  syncNow() { syncNow(); render(); },
  leaveFamily() {
    if (!confirm("¿Desconectar este dispositivo? El progreso se queda en este dispositivo y en la nube, pero ya no se sincronizará aquí.")) return;
    state.family = null;
    syncStatus = { state: "idle" };
    writeLocal();
    render();
  },
  go(d) { go(d.to); },
  setLevel(d) { current().level = d.v; save(); render(); },
  // ----- Administración -----
  adminReset(d) {
    const p = state.profiles.find(x => x.id === d.id);
    if (!p || !confirm(`¿Reiniciar el progreso de ${p.name}? Se borrarán sus puntos, palabras aprendidas y logros.`)) return;
    Object.assign(p, { xp: 0, todayXp: 0, weekXp: 0, streak: 0, lastActive: null, xpDate: null, week: null, cards: {}, badges: [], stats: null });
    ensureProfile(p);
    touchProfile(p);
    save(false);
    render();
  },
  adminDelete(d) {
    const p = state.profiles.find(x => x.id === d.id);
    if (!p || !confirm(`¿Borrar el perfil de ${p.name}? Se perderá todo su progreso en todos los dispositivos.`)) return;
    state.profiles = state.profiles.filter(x => x.id !== p.id);
    state.deleted.push(p.id);
    adminToken().then(t => t && rpc("admin_delete_account", { p_profile_id: p.id }, t)).catch(() => { });
    if (accounts) accounts.delete(p.id);
    if (state.currentId === p.id) state.currentId = null;
    save(false);
    render();
  },
  async rotateFamily() {
    if (!state.family) return render();
    if (!confirm("¿Cambiar el código de la familia? Todos los dispositivos tendrán que volver a conectarse con el enlace nuevo.")) return;
    const newCode = newFamilyCode();
    try {
      const remote = await rpc("get_family", { p_code: state.family });
      if (remote && !remote.moved) mergeRemote(remote);
      await rpc("rotate_family", { p_old: state.family, p_new: newCode, p_data: familyPayload() });
      state.family = newCode;
      writeLocal();
      alert("Código cambiado. Ahora envía el enlace nuevo a tu familia.");
      go("family");
    } catch {
      alert("No se pudo cambiar el código. Revisa tu conexión a internet e inténtalo de nuevo.");
    }
  },
  downloadBackup() {
    const data = JSON.stringify({ app: "ingles-familia", version: 1, exportedAt: new Date().toISOString(), ...familyPayload() });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    a.download = `ingles-familia-copia-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  pickBackup() { document.getElementById("restoreFile").click(); },
  openLesson(d) { go("lesson", { id: d.id }); },
  startCards(d) { startCards(d.topic); },
  startQuiz(d) { startQuiz(d.topic); },
  startSpeak(d) { startSpeak(d.topic); },
  startGrammar(d) { startGrammar(d.id); },
  startReview() { startReview(); },
  flip() { if (!session.flipped) { session.flipped = true; render(); } },
  cardAnswer(d) { cardAnswer(d.knew === "1"); },
  choose(d) {
    const q = session.list[session.i];
    if (q.done) return;
    q.chosen = q.options[Number(d.idx)];
    markAnswer(q.chosen === q.answer);
  },
  pickWord(d) { session.list[session.i].picked.push(Number(d.id)); render(); },
  unpickWord(d) { session.list[session.i].picked.splice(Number(d.pos), 1); render(); },
  checkOrder() {
    const q = session.list[session.i];
    const built = q.picked.map(id => q.tokens.find(x => x.id === id).t).join(" ");
    markAnswer(norm(built) === norm(q.answer.join(" ")));
  },
  checkType() {
    const q = session.list[session.i];
    const input = document.getElementById("answer");
    q.value = input.value;
    if (!q.value.trim()) { input.focus(); return; }
    markAnswer(norm(q.value) === norm(q.answer));
  },
  nextQuestion() { session.i++; render(); window.scrollTo(0, 0); },
  listen() { listen(); },
  togglePhrase() { session.phrase = !session.phrase; session.status = null; render(); },
  nextSpeak() { session.i++; session.status = null; session.gotIt = false; session.phrase = false; render(); },
  speak(d) { speak(d.text); },
  endSession(d) { session = null; go(d.to); },
  quitSession() {
    if (session.i > 0 && !confirm("¿Salir? Lo que ya respondiste queda guardado.")) return;
    const back = session.type === "grammar" ? "lesson" : "home";
    const id = session.lessonId;
    session = null;
    go(back, { id });
  },
};

app.addEventListener("click", e => {
  const el = e.target.closest("[data-action]");
  if (!el || el.disabled) return;
  if (el.tagName === "A") e.preventDefault();
  const fn = actions[el.dataset.action];
  if (fn) fn(el.dataset);
});

app.addEventListener("submit", async e => {
  if (e.target.id !== "accountForm" && e.target.id !== "userLoginForm") return;
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector("button[type=submit]");
  if (btn.disabled) return;
  const isLogin = form.id === "userLoginForm";
  const errEl = document.getElementById(isLogin ? "userLoginError" : "accError");
  const fail = msg => { formError = msg; errEl.textContent = msg; btn.disabled = false; btn.textContent = isLogin ? "Entrar" : "Crear mi usuario"; };
  const user = document.getElementById(isLogin ? "loginUser" : "accUser").value.trim().toLowerCase();
  const pin = document.getElementById(isLogin ? "loginPin" : "accPin").value.trim();
  if (!isUsername(user)) return fail(isLogin ? "Escribe tu usuario." : "El usuario debe tener de 3 a 20 letras o números, sin espacios ni acentos.");
  if (!isPin(pin)) return fail("El PIN debe tener 4 números.");
  if (!isLogin && pin !== document.getElementById("accPin2").value.trim()) return fail("Los dos PIN no son iguales.");
  formError = "";
  btn.disabled = true;
  btn.textContent = isLogin ? "Entrando…" : "Creando…";

  if (!isLogin) {
    const p = current();
    try {
      await pushNow(); // el perfil tiene que estar ya en la nube
      const r = await rpc("create_account", { p_code: state.family, p_profile_id: p.id, p_username: user, p_pin: pin });
      if (!r || r.error) {
        const msg = { taken: "Ese usuario ya existe. Elige otro.", has_account: "Este perfil ya tiene usuario.", username: "Usuario no válido.", pin: "PIN no válido.", family: "Tu familia ya no existe. Habla con el administrador." }[r && r.error];
        if (r && r.error === "has_account") await loadAccounts();
        return fail(msg || "No se pudo crear el usuario.");
      }
      if (accounts) accounts.set(p.id, r.username || user);
      alert(`¡Listo! Tu usuario es "${r.username || user}". Guárdalo junto con tu PIN para entrar desde cualquier dispositivo.`);
      view = { name: duplicatesOf(p).length ? "merge" : "home" };
      render();
    } catch {
      fail(navigator.onLine ? "No se pudo conectar con el servidor." : "Sin internet. Inténtalo cuando tengas conexión.");
    }
    return;
  }

  try {
    const r = await rpc("login", { p_username: user, p_pin: pin });
    if (!r || r.error || typeof r.code !== "string" || !isId(r.profile_id)) {
      const msg = r && r.error === "locked" ? `Demasiados intentos. Espera ${Number(r.minutes) || 15} minutos.`
        : r && r.error === "family" ? "Tu familia ya no existe. Habla con el administrador."
        : "Usuario o PIN incorrecto.";
      document.getElementById("loginPin").value = "";
      return fail(msg);
    }
    const before = state.profiles.filter(x => state.mine.includes(x.id) && x.id !== r.profile_id);
    state.family = r.code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    claim(r.profile_id);
    state.currentId = r.profile_id;
    justJoined = false;
    syncStatus = { state: "idle" };
    writeLocal();
    await pushNow();
    ping();
    const p = current();
    if (!p) { view = { name: "profiles" }; render(); alert("Ese perfil ya no existe. Habla con el administrador."); return; }
    // ¿Este dispositivo tenía un perfil repetido de esta misma persona?
    view = { name: before.some(x => sameName(x.name, p.name) && state.profiles.some(y => y.id === x.id)) ? "merge" : "home" };
    render();
  } catch {
    fail(navigator.onLine ? "No se pudo conectar con el servidor." : "Sin internet. Inténtalo cuando tengas conexión.");
  }
});

app.addEventListener("submit", async e => {
  if (e.target.id !== "loginForm") return;
  e.preventDefault();
  if (adminBusy) return;
  const email = document.getElementById("adminEmail").value.trim();
  const pass = document.getElementById("adminPass").value;
  const errEl = document.getElementById("loginError");
  if (!email || !pass) { errEl.textContent = "Escribe tu correo y tu contraseña."; return; }
  adminBusy = true;
  adminError = "";
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true;
  btn.textContent = "Entrando…";
  try {
    await adminLogin(email, pass);
    adminBusy = false;
    actions.openOverview();
  } catch (err) {
    adminBusy = false;
    adminError = err.notAdmin ? "Esta cuenta no es de administrador."
      : err.status === 400 ? "Correo o contraseña incorrectos."
      : err.status === 429 ? "Demasiados intentos. Espera unos minutos."
      : "No se pudo conectar. Revisa tu internet.";
    errEl.textContent = adminError;
    btn.disabled = false;
    btn.textContent = "Entrar";
    document.getElementById("adminPass").value = "";
  }
});

app.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  if (e.target.id === "name") actions.saveProfile();
  if (e.target.id === "answer") actions.checkType();
  if (e.target.id === "familyCode") actions.joinFamily();
});

app.addEventListener("change", async e => {
  const el = e.target;
  if (el.classList.contains("admin-merge") && el.value) {
    const drop = state.profiles.find(x => x.id === el.dataset.id);
    const keep = state.profiles.find(x => x.id === el.value);
    el.value = "";
    if (!drop || !keep) return;
    if (!confirm(`¿Unir "${drop.name}" dentro de "${keep.name}"? Se suman los puntos y el avance, y "${drop.name}" desaparece. Esto no se puede deshacer.`)) return;
    mergeProfiles(keep, drop);
    if (accounts && accounts.has(drop.id)) {
      accounts.delete(drop.id);
      adminToken().then(t => t && rpc("admin_delete_account", { p_profile_id: drop.id }, t)).catch(() => { });
    }
    save(false);
    render();
    return;
  }
  if (el.classList.contains("admin-level")) {
    const p = state.profiles.find(x => x.id === el.dataset.id);
    if (p && LEVELS[el.value]) { p.level = el.value; touchProfile(p); save(false); }
  }
  if (el.id === "restoreFile" && el.files[0]) {
    const file = el.files[0];
    el.value = "";
    if (file.size > 3_000_000) return alert("Ese archivo es demasiado grande para ser una copia de esta app.");
    let data;
    try { data = JSON.parse(await file.text()); } catch { data = null; }
    if (!data || data.app !== "ingles-familia" || !Array.isArray(data.profiles)) return alert("Ese archivo no es una copia de seguridad de Inglés en Familia.");
    if (!confirm(`¿Restaurar la copia del ${String(data.exportedAt || "").slice(0, 10)}? Los perfiles que estén en la copia volverán a como estaban ese día, en todos los dispositivos.`)) return;
    mergeRemote(data, true);
    const now = Date.now();
    const restored = new Set(cleanProfiles(data.profiles).map(p => p.id));
    state.profiles.forEach(p => { if (restored.has(p.id)) p.updatedAt = now; });
    state.settings.updatedAt = now;
    save(false);
    alert("Copia restaurada.");
    render();
  }
});

// ---------------- Sincronización: unirse por enlace y mantener al día ----------------
state = loadState();
const joinMatch = location.hash.match(/familia=([A-Za-z0-9]+)/);
if (joinMatch) {
  if (SYNC_ON) {
    state.family = joinMatch[1].toUpperCase();
    view = { name: "home" };   // directo a elegir o crear el perfil
    const profileMatch = location.hash.match(/perfil=([A-Za-z0-9]{1,40})/);
    if (profileMatch) { claim(profileMatch[1]); state.currentId = profileMatch[1]; }
    justJoined = !current() && !profileMatch;
    writeLocal();
  }
  history.replaceState(null, "", location.pathname);
}
syncNow().then(ping);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { syncNow(); ping(); } });
window.addEventListener("online", () => syncNow());
setInterval(ping, 60 * 1000); // "sigo conectado" cada minuto mientras la app está abierta

// ---------------- Modo sin conexión (PWA) ----------------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

render();
