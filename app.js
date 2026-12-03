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
function current() { return state.profiles.find(p => p.id === state.currentId) || null; }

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

async function rpc(fn, body) {
  const headers = { "Content-Type": "application/json", apikey: SYNC_KEY };
  if (SYNC_KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + SYNC_KEY; // claves "anon" antiguas
  const res = await fetch(SYNC_URL.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
    method: "POST", headers, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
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
    if (remote && typeof remote === "object") mergeRemote(remote);
    await rpc("save_family", { p_code: state.family, p_data: familyPayload() });
    syncStatus = { state: "ok", at: Date.now() };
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

// ---------------- Administración (PIN) ----------------
// El PIN evita que otros miembros de la familia (por ejemplo los niños) borren perfiles
// o vean el enlace secreto. Se guarda solo su "huella" (hash), nunca el PIN en sí.
let adminUntil = 0;          // hasta cuándo queda abierta la administración en este dispositivo
let pinFails = 0;
let pinBlockedUntil = 0;
const ADMIN_MINUTES = 10;

function hasPin() { return !!state.settings.pinHash; }
function adminUnlocked() { return Date.now() < adminUntil; }
function canAdmin() { return !hasPin() || adminUnlocked(); }
function randomHex(bytes) { return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, "0")).join(""); }
async function hashPin(pin, salt) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pin));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
}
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
  // Pantallas protegidas: administración y, si la familia ya está conectada, el enlace secreto.
  const locked = !canAdmin() && (view.name === "admin" || (view.name === "family" && state.family));
  if (!session && !draft && locked) return renderPin();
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
  if (view.name === "grammar") return renderGrammarList();
  if (view.name === "lesson") return renderLesson(view.id);
  if (view.name === "badges") return renderBadges();
  renderHome();
}
function go(name, extra) { view = Object.assign({ name }, extra || {}); render(); window.scrollTo(0, 0); }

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
  const list = state.profiles.map(p => `
    <button class="profile-btn" data-action="pickProfile" data-id="${p.id}">
      <span class="avatar">${p.avatar}</span>
      <span>
        <span class="name">${esc(p.name)}</span><br>
        <span class="muted">Nivel ${p.level} · ⭐ ${p.xp} XP · 🔥 ${streakOf(p)}</span>
      </span>
    </button>`).join("");

  app.innerHTML = `
    <div class="center" style="margin:24px 0 20px">
      <div style="font-size:3rem">🎓</div>
      <h1>Inglés en Familia</h1>
      <p class="muted">${state.profiles.length ? "¿Quién va a practicar hoy?" : "Crea un perfil para cada persona de la familia."}</p>
    </div>
    <div class="profile-list">${list}</div>
    <button class="btn-primary btn-block" data-action="newProfile" style="margin-bottom:10px">＋ Agregar persona</button>
    ${state.profiles.length > 1 ? `<button class="btn-secondary btn-block" data-action="go" data-to="ranking" style="margin-bottom:10px">🏆 Ranking de la semana</button>` : ""}
    ${familyButton()}
    <button class="btn-ghost btn-block" data-action="go" data-to="admin" style="margin-top:8px">🔐 Administración</button>`;
}

// ---------- Ranking familiar ----------
function renderRanking() {
  const medals = ["🥇", "🥈", "🥉"];
  const rows = state.profiles.slice()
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
    <p class="muted">Puntos ganados desde el lunes. Cada lunes empieza una nueva competencia.</p>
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
        <p class="muted">Guarda el progreso en la nube: cada persona ve su avance igual en la PC y en el celular, y el ranking muestra a toda la familia.</p>
      </div>
      <div class="card">
        <h3>¿Es el primer dispositivo?</h3>
        <p class="muted">Crea la familia aquí y luego comparte el enlace con los demás.</p>
        <button class="btn-primary btn-block" data-action="createFamily">Crear familia</button>
      </div>
      <div class="card">
        <h3>¿Ya alguien la creó?</h3>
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

  const topics = level.topics.map(t => {
    const words = topicWords(p.level, t);
    const done = words.filter(w => isLearned(p, w.key)).length;
    const pct = Math.round((done / words.length) * 100);
    return `
      <div class="card topic">
        <div class="topic-head">
          <span class="topic-emoji">${t.emoji}</span>
          <div class="info">
            <h3>${esc(t.name)}</h3>
            <div class="muted">${done} de ${words.length} aprendidas</div>
          </div>
        </div>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <div class="btn-row topic-actions">
          <button class="btn-secondary" data-action="startCards" data-topic="${t.id}">🃏 Tarjetas</button>
          <button class="btn-primary" data-action="startQuiz" data-topic="${t.id}">✏️ Ejercicios</button>
          ${Recognition ? `<button class="btn-secondary" data-action="startSpeak" data-topic="${t.id}">🎤 Hablar</button>` : ""}
        </div>
      </div>`;
  }).join("");

  app.innerHTML = `
    <div class="topbar">
      <div class="who">
        <span class="avatar">${p.avatar}</span>
        <div>
          <h2 style="margin:0">¡Hola, ${esc(p.name)}!</h2>
          <span class="level-chip">${p.level} · ${level.name}</span>
        </div>
      </div>
      <button class="btn-ghost" data-action="go" data-to="settings" aria-label="Ajustes">⚙️</button>
    </div>

    <div class="stats">
      <div class="stat"><div class="value">🔥 ${streakOf(p)}</div><div class="label">días seguidos</div></div>
      <div class="stat"><div class="value">⭐ ${p.xp}</div><div class="label">puntos XP</div></div>
      <div class="stat"><div class="value">📚 ${learnedTotal(p)}</div><div class="label">aprendidas</div></div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px">
        <strong>Meta de hoy</strong>
        <span class="muted">${xpToday} / ${DAILY_GOAL} XP ${goalPct >= 100 ? "✅" : ""}</span>
      </div>
      <div class="progress"><div style="width:${goalPct}%"></div></div>
    </div>

    <div class="btn-row topic-actions" style="margin-bottom:14px">
      ${lessons.length ? `<button class="btn-secondary" data-action="go" data-to="grammar">📖 Gramática<br><span class="muted">${lessonsDone}/${lessons.length}</span></button>` : ""}
      <button class="btn-secondary" data-action="go" data-to="badges">🏅 Logros<br><span class="muted">${p.badges.length}/${BADGES.length}</span></button>
      <button class="btn-secondary" data-action="go" data-to="ranking">🏆 Ranking<br><span class="muted">${weekXpOf(p)} XP</span></button>
    </div>

    ${due ? `
    <div class="card">
      <h3>🔄 Repaso del día</h3>
      <p class="muted">Tienes ${due} palabra${due === 1 ? "" : "s"} para repasar. Repasar a tiempo es la clave para no olvidar.</p>
      <button class="btn-primary btn-block" data-action="startReview">Repasar ahora</button>
    </div>` : ""}

    <h3 style="margin:18px 4px 10px">Vocabulario del nivel ${p.level}</h3>
    ${topics}`;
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
      ${SYNC_ON ? `<button class="btn-secondary btn-block" data-action="go" data-to="family" style="margin-bottom:10px">👨‍👩‍👧 ${state.family ? "Mi familia · " + syncLabel() : "Conectar con mi familia"}</button>` : ""}
      <button class="btn-secondary btn-block" data-action="go" data-to="admin">🔐 Administración</button>
    </div>`;
}

// ---------- PIN de administrador ----------
function renderPin() {
  const back = current() ? "settings" : "profiles";
  const blocked = Date.now() < pinBlockedUntil;
  app.innerHTML = `
    ${topbar("🔐 Solo administrador", back)}
    <div class="card center">
      <div style="font-size:3rem">🔒</div>
      <p>Esta sección está protegida. Escribe el PIN de administrador.</p>
      <input type="password" id="pinInput" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN" class="pin-input" ${blocked ? "disabled" : ""}>
      ${view.pinError ? `<div class="feedback bad">${esc(view.pinError)}</div>` : ""}
      <button class="btn-primary btn-block" data-action="unlockAdmin" ${blocked ? "disabled" : ""}>Entrar</button>
    </div>
    <p class="muted center">¿Olvidaste el PIN? El dueño de la cuenta de Supabase puede borrarlo (ver la guía de ayuda).</p>`;
  if (!blocked) document.getElementById("pinInput").focus();
}

// ---------- Panel de administración ----------
function renderAdmin() {
  const back = current() ? "settings" : "profiles";
  const pinCard = hasPin() ? `
    <div class="card">
      <h3>🔑 PIN de administrador</h3>
      <p class="tag ok">✅ Activo. La administración se cierra sola a los ${ADMIN_MINUTES} minutos.</p>
      <details>
        <summary>Cambiar PIN</summary>
        <input type="password" id="pin1" inputmode="numeric" maxlength="8" placeholder="PIN nuevo (4 a 8 números)" autocomplete="new-password">
        <input type="password" id="pin2" inputmode="numeric" maxlength="8" placeholder="Repite el PIN nuevo" autocomplete="new-password">
        <button class="btn-secondary btn-block" data-action="setPin">Guardar PIN nuevo</button>
      </details>
      <button class="btn-ghost btn-block" data-action="lockAdmin" style="margin-top:8px">🔒 Cerrar administración ahora</button>
    </div>` : `
    <div class="card warn-card">
      <h3>⚠️ Crea un PIN de administrador</h3>
      <p class="muted">Sin PIN, cualquiera que use la app puede borrar perfiles o ver el enlace secreto de la familia. Elige 4 a 8 números que solo sepan los adultos.</p>
      <input type="password" id="pin1" inputmode="numeric" maxlength="8" placeholder="PIN (4 a 8 números)" autocomplete="new-password">
      <input type="password" id="pin2" inputmode="numeric" maxlength="8" placeholder="Repite el PIN" autocomplete="new-password">
      <button class="btn-primary btn-block" data-action="setPin">Crear PIN</button>
    </div>`;

  const people = state.profiles.map(p => `
    <div class="admin-row">
      <span class="avatar">${p.avatar}</span>
      <div class="admin-info">
        <strong>${esc(p.name)}</strong>
        <div class="muted">⭐ ${p.xp} XP · 📚 ${learnedTotal(p)} palabras</div>
        <select class="admin-level" data-id="${p.id}" aria-label="Nivel de ${esc(p.name)}">
          ${LEVEL_ORDER.map(l => `<option value="${l}" ${l === p.level ? "selected" : ""}>${l} · ${LEVELS[l].name}</option>`).join("")}
        </select>
      </div>
      <div class="admin-actions">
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

  app.innerHTML = `
    ${topbar("🔐 Administración", back)}
    ${pinCard}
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

  app.innerHTML = `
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
    state.currentId = p.id;
    draft = null;
    view = { name: "home" };
    save();
    render();
  },
  pickProfile(d) { state.currentId = d.id; view = { name: "home" }; writeLocal(); render(); },
  switchProfile() { state.currentId = null; view = { name: "profiles" }; writeLocal(); render(); },
  createFamily() {
    state.family = newFamilyCode();
    writeLocal();
    syncStatus = { state: "idle" };
    render();
    syncNow();
  },
  joinFamily() {
    const input = document.getElementById("familyCode");
    const code = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length < 20) { input.focus(); input.style.borderColor = "var(--bad)"; return; }
    state.family = code;
    writeLocal();
    syncStatus = { state: "idle" };
    input.blur();
    render();
    syncNow();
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
    if (!canAdmin()) return go("admin");
    if (!confirm("¿Desconectar este dispositivo? El progreso se queda en este dispositivo y en la nube, pero ya no se sincronizará aquí.")) return;
    state.family = null;
    syncStatus = { state: "idle" };
    writeLocal();
    render();
  },
  go(d) { go(d.to); },
  setLevel(d) { current().level = d.v; save(); render(); },
  // ----- Administración -----
  async unlockAdmin() {
    if (Date.now() < pinBlockedUntil) return;
    const input = document.getElementById("pinInput");
    const pin = input.value.trim();
    if (!pin) return input.focus();
    const ok = (await hashPin(pin, state.settings.pinSalt)) === state.settings.pinHash;
    if (ok) {
      pinFails = 0;
      adminUntil = Date.now() + ADMIN_MINUTES * 60000;
      view.pinError = null;
    } else {
      pinFails++;
      if (pinFails >= 5) { pinBlockedUntil = Date.now() + 60000; pinFails = 0; setTimeout(render, 60000); }
      view.pinError = Date.now() < pinBlockedUntil ? "Demasiados intentos. Espera un minuto." : "PIN incorrecto.";
    }
    render();
  },
  lockAdmin() { adminUntil = 0; go(current() ? "settings" : "profiles"); },
  async setPin() {
    if (!canAdmin()) return render();
    const a = document.getElementById("pin1").value.trim();
    const b = document.getElementById("pin2").value.trim();
    if (!/^\d{4,8}$/.test(a)) return alert("El PIN debe tener entre 4 y 8 números.");
    if (a !== b) return alert("Los dos PIN no coinciden.");
    const salt = randomHex(16);
    state.settings = { pinHash: await hashPin(a, salt), pinSalt: salt, updatedAt: Date.now() };
    adminUntil = Date.now() + ADMIN_MINUTES * 60000;
    save(false);
    alert("PIN guardado. Apúntalo en un lugar seguro.");
    render();
  },
  adminReset(d) {
    if (!canAdmin()) return render();
    const p = state.profiles.find(x => x.id === d.id);
    if (!p || !confirm(`¿Reiniciar el progreso de ${p.name}? Se borrarán sus puntos, palabras aprendidas y logros.`)) return;
    Object.assign(p, { xp: 0, todayXp: 0, weekXp: 0, streak: 0, lastActive: null, xpDate: null, week: null, cards: {}, badges: [], stats: null });
    ensureProfile(p);
    touchProfile(p);
    save(false);
    render();
  },
  adminDelete(d) {
    if (!canAdmin()) return render();
    const p = state.profiles.find(x => x.id === d.id);
    if (!p || !confirm(`¿Borrar el perfil de ${p.name}? Se perderá todo su progreso en todos los dispositivos.`)) return;
    state.profiles = state.profiles.filter(x => x.id !== p.id);
    state.deleted.push(p.id);
    if (state.currentId === p.id) state.currentId = null;
    save(false);
    render();
  },
  async rotateFamily() {
    if (!canAdmin() || !state.family) return render();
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
  pickBackup() { if (canAdmin()) document.getElementById("restoreFile").click(); },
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

app.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  if (e.target.id === "name") actions.saveProfile();
  if (e.target.id === "answer") actions.checkType();
  if (e.target.id === "familyCode") actions.joinFamily();
  if (e.target.id === "pinInput") actions.unlockAdmin();
});

app.addEventListener("change", async e => {
  const el = e.target;
  if (el.classList.contains("admin-level")) {
    if (!canAdmin()) return render();
    const p = state.profiles.find(x => x.id === el.dataset.id);
    if (p && LEVELS[el.value]) { p.level = el.value; touchProfile(p); save(false); }
  }
  if (el.id === "restoreFile" && el.files[0]) {
    if (!canAdmin()) return render();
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
    view = { name: "family" };
    writeLocal();
  }
  history.replaceState(null, "", location.pathname);
}
syncNow();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") syncNow(); });
window.addEventListener("online", () => syncNow());

// ---------------- Modo sin conexión (PWA) ----------------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

render();
