// Photo Hunt: Small shared helpers, the app state, stop rules and hunt types.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Helpers
// ============================================================================
const params = new URLSearchParams(location.search);
const DEMO = DEMO_MODE || params.has("demo") || location.protocol === "file:";
const TEST = params.has("test") || DEMO;
const URL_GAME = params.get("game");
const WATCH    = params.get("watch");   // public view: ?watch=hunt-id, no sign-in needed
const NOT_CONFIGURED = !DEMO && FIREBASE_CONFIG.apiKey.startsWith("PASTE");
const LAST_KEY = "photohunt-last-hunt";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const STREET_ALT_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const STREET_ALT_ATTR = 'Map &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors';
const SAT_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SAT_ATTR = 'Imagery &copy; Esri, Maxar, Earthstar Geographics';
const LABELS_URL = ""; // Cleared out so it doesn't load the watermarked CARTO labels

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SCREENS = ["screen-setup", "screen-auth", "screen-username", "screen-picker", "screen-main", "screen-org", "screen-edit", "screen-act", "screen-do", "screen-paper"];
let screen = null;
const show = id => { screen = id; SCREENS.forEach(x => $("#" + x).classList.toggle("hidden", x !== id)); window.scrollTo(0, 0); };
const readLS = k => { try { return localStorage.getItem(k); } catch { return null; } };
const writeLS = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
const num = (v, d) => (typeof v === "number" && isFinite(v)) ? v : d;
const emailKey = e => String(e || "").toLowerCase().replace(/\./g, ",");
const slugify = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const nameHTML = (n1, n2) => esc(n1 || "") + (n2 ? " <span>" + esc(n2) + "</span>" : "");
const nameText = m => [m && m.name1, m && m.name2].filter(Boolean).join(" ");
const gameLink = id => location.href.split(/[?#]/)[0] + "?game=" + encodeURIComponent(id);
const watchLink = id => location.href.split(/[?#]/)[0] + "?watch=" + encodeURIComponent(id);
const TS = () => firebase.database.ServerValue.TIMESTAMP;
function clean(o) {
    const r = {};
    for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && !(typeof v === "number" && !isFinite(v))) r[k] = v;
    return r;
}
function distM(a, b) {
    const R = 6371000, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}
function fmtDist(m) {
    if (m < 300) return Math.round(m * 3.281) + " ft";
    const mi = m / 1609.34;
    return (mi < 10 ? mi.toFixed(1) : Math.round(mi)) + " mi";
}
function ago(ts) {
    const s = Math.max(1, (Date.now() - ts) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function userColor(name) {
    let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return `hsl(${h % 360} 62% 44%)`;
}
function toast(msg, ms = 2600) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms);
}
async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { }
    // older browsers and some in-app browsers: copy through a hidden text box
    try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
        const ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch { return false; }
}
const dirUrl = s => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;

// Points: a stop's own points if set, otherwise miles from home base x points per mile.
// Miles: the stop's own miles if set, otherwise the straight-line distance from home base.
function buildStops(meta, raw) {
    const list = Object.entries(raw || {}).map(([id, s]) => ({ ...s, id, q: normQ(s.q) }));
    list.sort((a, b) => num(a.order, 0) - num(b.order, 0));
    const home = list.find(s => s.id === (meta && meta.homeId));
    const ppm = num(meta && meta.ppm, 10);
    return list.map(s => {
        const autoMiles = home && home.id !== s.id ? +(distM(home, s) / 1609.34).toFixed(1) : 0;
        const miles = typeof s.miles === "number" ? s.miles : autoMiles;
        const points = typeof s.points === "number" ? s.points : Math.max(MIN_POINTS, Math.round(miles * ppm));
        return { ...s, autoMiles, miles, points };
    });
}

// ============================================================================
// State
// ============================================================================
let auth, db;
const state = {
    user: null, profile: null, isOwner: false, isOrg: false, organizers: {},
    gamesMeta: {}, metaLoaded: false, pendingRoute: false,
    gameId: null, meta: null, rawStops: {}, stops: [], stopById: {}, total: 0,
    posts: [], tab: "hunt", pos: null, sim: null, gpsErr: null,
    board: [], myPts: 0, myRank: null, myFound: new Map(), confirmRm: null,
    draft: null,
    practice: false, practicePosts: [],  // practice mode: posts kept only on this phone
    codeOK: new Set(),                   // stops unlocked with their code word this visit
    // Find as many / Picture Charades
    counted: new Set(), myFinds: 0, myByItem: new Map(),
    guesses: {}, sets: [], setByPost: new Map(), mySets: 0, myGuessed: 0,
    revealed: new Set(),                 // charades sets an organizer chose to peek at on this phone
    // team mode: who is on which team, and team scores
    roster: {}, rosterLoaded: false, rosterFor: null, teamById: {}, teamBoard: [], myTeamRank: null, myTeamPts: 0,
    noPts: new Set(),   // posts, sets and guesses that score nothing because a teammate got there first
    teamAsked: null, teamBusy: false, teamFailed: null,
    access: new Set()                    // hunts with a join code that this player has joined
};
const thumbCache = new Map();
let pending = null, sheetCleanup = null, signingUp = false, signUpMode = false;
let gameRefs = [], orgRef = null, metaRef = null, watchId = null;
let map = null, stopLayer = null, postLayer = null, meMarker = null, meAcc = null, mapNeedsFit = true;

const uid = () => state.user && state.user.uid;
const envPath = (id = state.gameId) => `games/${id}/${TEST ? "sandbox" : "live"}`;
const geofence = () => num(state.meta && state.meta.geofence, 100);
// Each stop can have its own unlock area (radius in meters) and its own way to unlock:
//   "gps"  = be inside the area,  "code" = be inside the area OR type the code word posted there,
//   "none" = honor system, no location check.
const stopRadius = s => num(s && s.radius, geofence());
const unlockMode = s => (s && (s.verify === "code" || s.verify === "none")) ? s.verify : "gps";
const fmtRadius = m => m >= 1000 ? `${+(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
// Each stop can also ask a question before (or instead of) the photo.
const Q_LABEL = { mc: "Multiple choice", tf: "True or false", match: "Matching", short: "Short answer" };
const hasQ = s => !!(s && s.q && Q_LABEL[s.q.type]);
// Firebase can return a saved list as an object with keys "0", "1", ... so turn those back into lists.
const toArr = v => Array.isArray(v) ? v : (v && typeof v === "object" ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
function normQ(q) {
    if (!q || typeof q !== "object") return undefined;
    const out = { ...q };
    if (q.options != null) out.options = toArr(q.options);
    if (q.pairs != null) out.pairs = toArr(q.pairs).map(toArr);
    if (q.accept != null) out.accept = toArr(q.accept);
    return out;
}
// Answers and code words are compared ignoring capitals, punctuation and extra spaces.
const normAnswer = v => String(v == null ? "" : v).toLowerCase().replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
const isOpen = () => !!state.meta && state.meta.status !== "closed";
const canEdit = m => !!m && (state.isOwner || (state.isOrg && m.owner === uid()));

// ---------------- hunt types ----------------
//   "stops"    = scavenger hunt: go to the organizer's stops (the original game)
//   "collect"  = Find as many: photograph as many of something as you can (birds, trucks…)
//   "charades" = Picture Charades: act out a topic in a set number of photos; others guess it
// A hunt's things to find and its charades topics are saved where stops are (gameStops),
// and each post's locId names the stop, thing or topic it belongs to.
const KINDS = {
    stops: { label: "Scavenger hunt", blurb: "Players go to the stops you set and post a photo at each one.", items: "Stops", item: "stop", accent: "Hunt" },
    collect: { label: "Find as many", blurb: "Players photograph as many of something as they can, such as birds or trucks.", items: "Things to find", item: "thing to find", accent: "Count" },
    charades: { label: "Picture Charades", blurb: "Each player acts out a topic in a set number of photos. Others guess it.", items: "Topics", item: "topic", accent: "Charades" }
};
const kindOf = m => (m && KINDS[m.kind]) ? m.kind : "stops";
const gameKind = () => kindOf(state.meta);
const isStops = () => gameKind() === "stops";
const clampInt = (v, a, b, d) => Math.min(b, Math.max(a, Math.round(num(typeof v === "string" ? parseFloat(v) : v, d))));
const maxFinds = (m = state.meta) => clampInt(m && m.maxFinds, 0, 100000, 0);   // 0 = no limit
const GUESS_TRIES = 3;
// Join codes: letters and numbers only, compared in capitals
const normCode = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const randomCode = () => Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
function chSet(m = state.meta) {   // Picture Charades settings, with defaults
    m = m || {};
    return {
        n: clampInt(m.photosPerSet, 2, 10, 3), deal: m.deal === "choose" ? "choose" : "random",
        sets: clampInt(m.setsMax, 1, 50, 1), guess: m.guessing !== false,
        setPts: clampInt(m.setPts, 0, 10000, 30), guessPts: clampInt(m.guessPts, 0, 10000, 10), actorPts: clampInt(m.actorPts, 0, 10000, 5)
    };
}
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + "s")}`;
// Guesses are compared loosely: capitals, punctuation, "and"/"&", a leading "the" or "a",
// spaces and one or two typos don't matter.
function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
        const cur = [i];
        for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
    }
    return prev[n];
}
const guessKey = v => normAnswer(String(v || "").replace(/&/g, " and ")).replace(/^(the|a|an) /, "").replace(/[' ]/g, "");
function guessMatches(text, topic) {
    const g = guessKey(text); if (!g) return false;
    const answers = [topic.name].concat(String(topic.alt || "").split(",")).map(guessKey).filter(Boolean);
    return answers.some(a => a === g || lev(a, g) <= (a.length >= 14 ? 2 : a.length >= 6 ? 1 : 0));
}

function updateRole() {
    const email = (state.user && state.user.email || "").toLowerCase();
    state.isOwner = DEMO || (!!email && email === OWNER_EMAIL.toLowerCase());
    state.isOrg = state.isOwner || !!state.organizers[emailKey(email)];
}
