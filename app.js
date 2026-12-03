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

const app = document.getElementById("app");
let state = loadState();
let session = null;   // sesión de estudio en curso
let draft = null;     // perfil que se está creando

// ---------------- Utilidades ----------------
function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || { profiles: [], currentId: null };
  } catch {
    return { profiles: [], currentId: null };
  }
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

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
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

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
  }
  if (p.xpDate !== t) { p.xpDate = t; p.todayXp = 0; }
  p.xp += amount;
  p.todayXp += amount;
}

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

function grade(p, key, knew) {
  const c = p.cards[key] || { box: 0, due: today() };
  c.box = knew ? Math.min(c.box + 1, INTERVALS.length - 1) : 0;
  c.due = addDays(INTERVALS[c.box]);
  p.cards[key] = c;
}

function dueWords(p, level) {
  return levelWords(level).filter(w => isDue(cardOf(p, w.key)));
}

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
  if (!p) return draft ? renderNewProfile() : renderProfiles();
  if (session) return session.type === "cards" ? renderCard() : renderQuiz();
  renderHome();
}

// ---------- Elegir perfil ----------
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
      <div style="font-size:3rem">🇬🇧</div>
      <h1>Inglés en Familia</h1>
      <p class="muted">${state.profiles.length ? "¿Quién va a practicar hoy?" : "Crea un perfil para cada persona de la familia."}</p>
    </div>
    <div class="profile-list">${list}</div>
    <button class="btn-primary btn-block" data-action="newProfile">＋ Agregar persona</button>`;
}

// ---------- Crear perfil ----------
function renderNewProfile() {
  const avatars = AVATARS.map(a =>
    `<button class="${a === draft.avatar ? "selected" : ""}" data-action="draftAvatar" data-v="${a}" aria-label="Avatar ${a}">${a}</button>`).join("");
  const levels = LEVEL_ORDER.map(l => `
    <button class="level-option ${l === draft.level ? "selected" : ""}" data-action="draftLevel" data-v="${l}">
      <strong>${l} · ${LEVELS[l].name}</strong>
      <span class="muted">${LEVELS[l].description}</span>
    </button>`).join("");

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
      <div class="level-options">${levels}</div>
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
  const learned = levelWords(p.level).filter(w => isLearned(p, w.key)).length;
  const due = dueWords(p, p.level).length;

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
        <div class="btn-row">
          <button class="btn-secondary" data-action="startCards" data-topic="${t.id}">🃏 Tarjetas</button>
          <button class="btn-primary" data-action="startQuiz" data-topic="${t.id}">✏️ Ejercicios</button>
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
      <button class="btn-ghost" data-action="settings" aria-label="Ajustes">⚙️</button>
    </div>

    <div class="stats">
      <div class="stat"><div class="value">🔥 ${streakOf(p)}</div><div class="label">días seguidos</div></div>
      <div class="stat"><div class="value">⭐ ${p.xp}</div><div class="label">puntos XP</div></div>
      <div class="stat"><div class="value">📚 ${learned}</div><div class="label">aprendidas</div></div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px">
        <strong>Meta de hoy</strong>
        <span class="muted">${xpToday} / ${DAILY_GOAL} XP ${goalPct >= 100 ? "✅" : ""}</span>
      </div>
      <div class="progress"><div style="width:${goalPct}%"></div></div>
    </div>

    ${due ? `
    <div class="card">
      <h3>🔄 Repaso del día</h3>
      <p class="muted">Tienes ${due} palabra${due === 1 ? "" : "s"} para repasar. Repasar a tiempo es la clave para no olvidar.</p>
      <button class="btn-primary btn-block" data-action="startReview">Repasar ahora</button>
    </div>` : ""}

    <h3 style="margin:18px 4px 10px">Temas del nivel ${p.level}</h3>
    ${topics}`;
}

// ---------- Ajustes del perfil ----------
function renderSettings() {
  const p = current();
  const levels = LEVEL_ORDER.map(l => `
    <button class="level-option ${l === p.level ? "selected" : ""}" data-action="setLevel" data-v="${l}">
      <strong>${l} · ${LEVELS[l].name}</strong>
      <span class="muted">${LEVELS[l].description}</span>
    </button>`).join("");

  app.innerHTML = `
    <div class="topbar">
      <h2>Ajustes de ${esc(p.name)}</h2>
      <button class="btn-ghost" data-action="home">Volver</button>
    </div>
    <div class="card">
      <label class="field">Cambiar nivel</label>
      <p class="muted">Tu progreso en cada nivel se conserva aunque cambies.</p>
      <div class="level-options">${levels}</div>
    </div>
    <div class="card">
      <button class="btn-secondary btn-block" data-action="switchProfile" style="margin-bottom:10px">👥 Cambiar de persona</button>
      <button class="btn-danger btn-block" data-action="deleteProfile">Borrar este perfil</button>
    </div>`;
}

// ---------- Tarjetas (flashcards) ----------
function startCards(topicId) {
  const p = current();
  const words = topicWords(p.level, findTopic(p.level, topicId));
  const due = words.filter(w => isDue(cardOf(p, w.key)));
  const fresh = words.filter(w => !cardOf(p, w.key));
  let items = shuffle(due).concat(shuffle(fresh));
  if (!items.length) items = shuffle(words); // todo al día: práctica libre
  session = { type: "cards", items: items.slice(0, 10), i: 0, flipped: false, right: 0, xp: 0 };
  render();
}

function startReview() {
  const p = current();
  session = { type: "cards", items: shuffle(dueWords(p, p.level)).slice(0, 20), i: 0, flipped: false, right: 0, xp: 0 };
  render();
}

function sessionHeader() {
  const total = session.items ? session.items.length : session.questions.length;
  const pct = Math.round((session.i / total) * 100);
  return `
    <div class="session-top">
      <button class="btn-ghost" data-action="quitSession" aria-label="Salir">✕</button>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <span class="muted">${Math.min(session.i + 1, total)}/${total}</span>
    </div>`;
}

function renderCard() {
  if (session.i >= session.items.length) return renderResults();
  const w = session.items[session.i];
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
  const w = session.items[session.i];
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

// ---------- Ejercicios (quiz) ----------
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

function buildQuestion(w, pool) {
  const types = ["en-es", "es-en", "listen"];
  if (blankSentence(w)) types.push("fill");
  const type = types[Math.floor(Math.random() * types.length)];
  const field = type === "es-en" || type === "fill" ? "en" : "es";
  return { type, word: w, options: pickOptions(w, pool, field), answer: w[field], chosen: null };
}

function startQuiz(topicId) {
  const p = current();
  const words = topicWords(p.level, findTopic(p.level, topicId));
  const pool = levelWords(p.level);
  session = { type: "quiz", questions: shuffle(words).map(w => buildQuestion(w, pool)), i: 0, right: 0, xp: 0 };
  render();
}

function renderQuiz() {
  if (session.i >= session.questions.length) return renderResults();
  const q = session.questions[session.i];
  const w = q.word;
  let prompt = "";
  if (q.type === "en-es") {
    prompt = `<div class="muted">¿Qué significa?</div>
      <div class="prompt">${esc(w.en)}</div>
      <button class="speak-btn" data-action="speak" data-text="${esc(w.en)}">🔊 Escuchar</button>`;
  } else if (q.type === "es-en") {
    prompt = `<div class="muted">¿Cómo se dice en inglés?</div>
      <div class="prompt">${esc(w.es)}</div>`;
  } else if (q.type === "listen") {
    prompt = `<div class="muted">Escucha y elige el significado</div>
      <div style="margin:14px 0"><button class="speak-btn speak-big" data-action="speak" data-text="${esc(w.en)}" aria-label="Escuchar">🔊</button></div>`;
  } else {
    prompt = `<div class="muted">Completa la frase</div>
      <div class="sentence">${esc(blankSentence(w))}</div>
      <div class="muted">(${esc(w.es)})</div>`;
  }

  const answered = q.chosen !== null;
  const options = q.options.map((o, idx) => {
    let cls = "option";
    if (answered && o === q.answer) cls += " correct";
    else if (answered && o === q.chosen) cls += " wrong";
    return `<button class="${cls}" data-action="quizAnswer" data-idx="${idx}" ${answered ? "disabled" : ""}>${esc(o)}</button>`;
  }).join("");

  const ok = q.chosen === q.answer;
  const feedback = answered ? `
    <div class="feedback ${ok ? "ok" : "bad"}">
      <strong>${ok ? "¡Correcto! +" + QUIZ_XP + " XP" : "Casi… la respuesta es: " + esc(q.answer)}</strong><br>
      <span>${esc(w.en)} = ${esc(w.es)}</span><br>
      <em>"${esc(w.ex)}"</em>
      <button class="speak-btn" data-action="speak" data-text="${esc(w.ex)}" style="margin-top:8px">🔊 Frase</button>
    </div>
    <button class="btn-primary btn-block" data-action="nextQuestion">Continuar</button>` : "";

  app.innerHTML = `
    ${sessionHeader()}
    <div class="question">${prompt}</div>
    <div class="options">${options}</div>
    ${feedback}`;

  if (!answered && !q.spoken && (q.type === "listen" || q.type === "en-es")) { q.spoken = true; speak(w.en); }
}

function quizAnswer(idx) {
  const q = session.questions[session.i];
  if (q.chosen !== null) return;
  q.chosen = q.options[idx];
  const p = current();
  const ok = q.chosen === q.answer;
  grade(p, q.word.key, ok);
  if (ok) {
    session.right++;
    session.xp += QUIZ_XP;
    addXp(p, QUIZ_XP);
  }
  save();
  if (navigator.vibrate) navigator.vibrate(ok ? 30 : [60, 40, 60]);
  render();
}

// ---------- Resultados ----------
function renderResults() {
  const total = session.items ? session.items.length : session.questions.length;
  const pct = total ? session.right / total : 0;
  const emoji = pct >= 0.9 ? "🏆" : pct >= 0.6 ? "🎉" : "💪";
  const msg = pct >= 0.9 ? "¡Excelente trabajo!" : pct >= 0.6 ? "¡Muy bien!" : "¡Sigue practicando, vas mejorando!";
  app.innerHTML = `
    <div class="result-emoji">${emoji}</div>
    <h1 class="center">${msg}</h1>
    <p class="center muted">${session.right} de ${total} correctas</p>
    <div class="stats" style="grid-template-columns:repeat(2,1fr)">
      <div class="stat"><div class="value">⭐ +${session.xp}</div><div class="label">XP ganados</div></div>
      <div class="stat"><div class="value">🔥 ${streakOf(current())}</div><div class="label">días seguidos</div></div>
    </div>
    <button class="btn-primary btn-block" data-action="home">Volver al inicio</button>`;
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
    state.profiles.push(p);
    state.currentId = p.id;
    draft = null;
    save();
    render();
  },
  pickProfile(d) { state.currentId = d.id; save(); render(); },
  switchProfile() { state.currentId = null; save(); render(); },
  settings() { renderSettings(); },
  setLevel(d) { current().level = d.v; save(); renderSettings(); },
  deleteProfile() {
    const p = current();
    if (!confirm(`¿Borrar el perfil de ${p.name}? Se perderá todo su progreso.`)) return;
    state.profiles = state.profiles.filter(x => x.id !== p.id);
    state.currentId = null;
    save();
    render();
  },
  home() { session = null; render(); window.scrollTo(0, 0); },
  startCards(d) { startCards(d.topic); },
  startQuiz(d) { startQuiz(d.topic); },
  startReview() { startReview(); },
  flip() { if (!session.flipped) { session.flipped = true; render(); } },
  cardAnswer(d) { cardAnswer(d.knew === "1"); },
  quizAnswer(d) { quizAnswer(Number(d.idx)); },
  nextQuestion() { session.i++; render(); },
  speak(d) { speak(d.text); },
  quitSession() {
    if (session.i > 0 && !confirm("¿Salir? Lo que ya respondiste queda guardado.")) return;
    session = null;
    render();
  },
};

app.addEventListener("click", e => {
  const el = e.target.closest("[data-action]");
  if (!el || el.disabled) return;
  e.stopPropagation();
  const fn = actions[el.dataset.action];
  if (fn) fn(el.dataset);
});

app.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id === "name") actions.saveProfile();
});

// ---------------- Modo sin conexión (PWA) ----------------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

render();
