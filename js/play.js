// Photo Hunt: Playing a scavenger hunt: joining, public view, GPS, practice mode, scoring and drawing the screens.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Playing a hunt
// ============================================================================
function detachGame() {
    gameRefs.forEach(r => r.off()); gameRefs = [];
    if (map) map.closePopup();
    state.roster = {}; state.rosterLoaded = false; state.rosterFor = null;
}
function closeGame() {
    detachGame();
    state.gameId = null; state.meta = null; state.rawStops = {}; state.posts = []; state.guesses = {};
    restock(); recompute();
}
// A hunt with a join code opens only for players who've joined it (organizers join their own automatically).
async function hasAccess(id) {
    const m = state.gamesMeta[id];
    if (!m || !m.locked || state.spectator || state.access.has(id)) return true;
    try {
        if (canEdit(m)) {
            const code = (await readWithRetry("gameCodes/" + id)).val();
            if (code) await db.ref(`gameMembers/${id}/${uid()}`).set(code);
            state.access.add(id); return true;
        }
        if ((await readWithRetry(`gameMembers/${id}/${uid()}`)).exists()) { state.access.add(id); return true; }
    } catch { }
    return false;
}
async function openGame(id) {
    if (!(await hasAccess(id))) {
        if (state.gameId) closeGame();
        if (screen !== "screen-picker") showPicker();
        openJoin(id);
        return;
    }
    enterGame(id);
}
function openJoin(id) {
    const m = state.gamesMeta[id]; if (!m) return;
    $("#sheetPanel").innerHTML = `<div class="grab"></div><h2>${nameHTML(m.name1, m.name2)}</h2>
    <p class="hint" style="font-size:14px">This hunt needs a join code. Your organizer has it, and you only need to type it once.</p>
    <form id="joinForm"><label class="field"><span>Join code</span><input id="joinIn" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30"></label>
    <div class="err" id="joinErr"></div>
    <div class="stack"><button class="btn" type="submit" id="joinBtn">Join the hunt</button><button class="btn ghost" type="button" id="joinCancel">Cancel</button></div></form>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
    setTimeout(() => { const i = $("#joinIn"); if (i) i.focus(); }, 150);
    $("#joinCancel").onclick = closeSheet;
    $("#joinForm").onsubmit = async e => {
        e.preventDefault();
        const code = normCode($("#joinIn").value), errEl = $("#joinErr"), btn = $("#joinBtn");
        errEl.textContent = "";
        if (!code) { errEl.textContent = "Type the join code."; return; }
        btn.disabled = true;
        try {
            // the database checks the code; the demo has no database rules, so it checks here
            if (DEMO && code !== normCode(firebase._read("gameCodes/" + id))) throw new Error("PERMISSION_DENIED");
            await db.ref(`gameMembers/${id}/${uid()}`).set(code);
            state.access.add(id); closeSheet(); toast("You're in!"); enterGame(id);
        } catch (err) {
            errEl.textContent = /permission/i.test(String(err && err.message || err))
                ? "That code isn't right. Check it with your organizer and try again."
                : "Couldn't join. Check your signal and try again.";
        }
        btn.disabled = false;
    };
}
function enterGame(id) {
    detachGame();
    state.gameId = id; writeLS(LAST_KEY, id);
    state.meta = state.gamesMeta[id]; state.rawStops = {}; state.posts = []; state.confirmRm = null;
    state.practice = false; state.practicePosts = []; state.guesses = {};
    state.teamAsked = null; state.teamFailed = null;
    if (DEMO) state.sim = null;
    restock(); recompute(); mapNeedsFit = true;
    const sref = listen(() => db.ref("gameStops/" + id), s => {
        state.rawStops = s.val() || {};
        restock(); recompute();
        if (DEMO && !state.sim && state.stops.length) {
            if (isStops()) {
                const h = state.stopById[state.meta && state.meta.homeId] || state.stops[0];
                state.sim = { lat: h.lat + 0.0002, lng: h.lng, acc: 5, ts: Date.now() };
            } else state.sim = { lat: 36.1627, lng: -86.7816, acc: 5, ts: Date.now() };   // demo: downtown Nashville
            updateMeMarker();
        }
        render();
    }, "stops");
    if (kindOf(state.meta) === "charades") {
        gameRefs.push(listen(() => db.ref(envPath(id) + "/guesses"), s => {
            state.guesses = s.val() || {};
            recompute(); render();
        }, "guesses"));
    }
    const pref = listen(() => db.ref(envPath(id) + "/posts").orderByChild("ts"), snap => {
        const arr = [];
        snap.forEach(c => { const v = c.val(); v.id = c.key; arr.push(v); });
        arr.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        state.posts = arr;
        recompute(); render();
    }, "posts");
    gameRefs.push(sref, pref);
    watchRoster();
    show("screen-main");
    setTab(state.spectator ? "map" : "hunt");
}
function restock() {
    state.stops = buildStops(state.meta || {}, state.rawStops);
    state.stopById = Object.fromEntries(state.stops.map(s => [s.id, s]));
    state.total = state.stops.reduce((a, s) => a + s.points, 0);
}
function applyGameHeader() {
    const m = state.meta || {};
    $("#gameBrand").innerHTML = nameHTML(m.name1, m.name2);
    document.title = nameText(m) || APP_TITLE.join(" ");
    $("#testBanner").classList.toggle("hidden", !TEST);
    if (DEMO) $("#testBanner").textContent = "DEMO: nothing is shared with anyone. Tap the map or use Jump here to move around.";
    $("#closedBanner").classList.toggle("hidden", isOpen() || state.practice);
    $("#practiceBanner").classList.toggle("hidden", !state.practice);
    if (state.practice) $("#practiceText").textContent = `Practice mode · ${practiceLeft()} of ${PRACTICE_MAX} practice posts left`;
    const spec = !!state.spectator;
    $("#orgBtn").classList.toggle("hidden", !state.isOrg || spec);
    $("#homeBtn").classList.toggle("hidden", spec);
    $("#scorePill").classList.toggle("hidden", spec);
    $("#gpsBar").classList.toggle("hidden", spec);
    $("#watchBanner").classList.toggle("hidden", !spec);
    $('.tabs [data-tab="hunt"]').classList.toggle("hidden", spec);
    $("#shareBtn").classList.toggle("hidden", !m.public);
    if (spec) $("#joinLink").href = gameLink(state.gameId);
    if (spec) $("#closedBanner").classList.add("hidden");
}

// ---------------- public map and feed ----------------
function routeSpectator() {
    const m = state.gamesMeta[WATCH];
    if (!m || !m.public) {
        closeGame();
        show("screen-picker");
        $$(".app-name").forEach(el => el.innerHTML = m ? nameHTML(m.name1, m.name2) : nameHTML(APP_TITLE[0], APP_TITLE[1]));
        $("#screen-picker .tag").textContent = m ? "This hunt doesn't have a public map and feed." : "This link doesn't match a hunt.";
        $("#pickList").innerHTML = m ? `<a class="btn" href="${esc(gameLink(WATCH))}">Sign in to play</a>` : "";
        $("#pickOrg").classList.add("hidden"); $("#pickOut").classList.add("hidden");
        return;
    }
    if (state.gameId !== WATCH) openGame(WATCH);
    else { state.meta = m; restock(); recompute(); watchRoster(); render(); }
}
// Copies the hunt's public link so it can be pasted into a post, text or email.
async function shareHunt(id = state.gameId) {
    const url = watchLink(id);
    if (await copyText(url)) toast("Link Copied", 2000);
    else toast("Couldn't copy automatically. Here's the link: " + url, 8000);
}

function wireMain() {
    $$(".tabs button").forEach(b => b.onclick = () => setTab(b.dataset.tab));
    wireHuntPress();
    $("#scorePill").onclick = openAccount;
    $("#homeBtn").onclick = () => { closeSheet(); showPicker(); };
    $("#orgBtn").onclick = () => { closeSheet(); openOrg(); };
    $("#practiceExit").onclick = () => endPractice();
    $("#shareBtn").onclick = () => shareHunt();
    $("#recenter").onclick = () => { const p = currentPos(); if (p && map) map.setView([p.lat, p.lng], 16); else toast("No location yet"); };
    $("#sheet").onclick = e => { if (e.target.id === "sheet") closeSheet(); };
    $("#lightbox").onclick = () => $("#lightbox").classList.add("hidden");
}
function setTab(t) {
    state.tab = t;
    $$(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
    ["hunt", "map", "feed", "ranks"].forEach(x => $("#tab-" + x).classList.toggle("hidden", x !== t));
    if (t === "map") ensureMap();
    render();
}

// ---------------- GPS ----------------
function startGps() {
    if (!("geolocation" in navigator)) { state.gpsErr = "This browser can't share location."; renderGps(); return; }
    if (watchId != null) return;
    watchGps();
    // Phones can go quiet while a player stands still, so ask again before the last reading gets too old.
    setInterval(() => {
        if (document.hidden) return;
        if (gpsAge() > GPS_ASK_AGAIN) refreshGps();
        if (gpsWasFresh !== gpsFresh()) gpsChanged();
    }, 10000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && gpsAge() > 20000) refreshGps(); });
}
const GPS_MAX_AGE = 120000;     // a reading older than this can't unlock a stop
const GPS_ASK_AGAIN = 45000;    // ask the phone for a new reading once the last one is this old
let gpsAskedAt = 0, gpsBlocked = false, gpsWasFresh = false;
const gpsAge = () => state.pos ? Date.now() - state.pos.ts : Infinity;
const gpsFresh = () => gpsAge() <= GPS_MAX_AGE;
function watchGps() {
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    watchId = navigator.geolocation.watchPosition(gotGps, gpsFailed, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function gotGps(p) {
    state.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now() };
    state.gpsErr = null; gpsBlocked = false;
    gpsChanged();
}
function gpsFailed(err) {
    gpsBlocked = err.code === 1;
    state.gpsErr = gpsBlocked
        ? "Location is blocked. Allow location for this site in your browser settings, then reload."
        : "Can't get a GPS fix yet. Try stepping outside.";
    gpsChanged();
}
function gpsChanged() {
    gpsWasFresh = gpsFresh();
    if (screen === "screen-main") { renderGps(); if (state.tab === "hunt") renderHunt(); updateMeMarker(); }
}
// Turning tracking off and on makes the phone send a new reading. Asking for a single reading
// (getCurrentPosition) isn't as reliable: it can wait until the player moves.
function refreshGps() {
    if (!state.pos || gpsBlocked || Date.now() - gpsAskedAt < 40000) return;
    gpsAskedAt = Date.now();
    watchGps();
}
function currentPos() { return state.sim || state.pos; }

// ---------------- practice mode ----------------
// Lets anyone try posting from anywhere: they pick their spot on the map, and up to
// PRACTICE_MAX practice posts are kept only on their phone (never saved, scored or shared).
const PRACTICE_MAX = 3;
const simOK = () => TEST || state.practice;          // may the player choose a pretend location?
const shownPosts = () => state.practice ? state.practicePosts.concat(state.posts) : state.posts;
const findPost = id => shownPosts().find(x => x.id === id);
const practiceLeft = () => Math.max(0, PRACTICE_MAX - state.practicePosts.length);
function startPractice() {
    state.practice = true; state.practicePosts = []; state.confirmRm = null;
    state.sim = state.pos ? { lat: state.pos.lat, lng: state.pos.lng, acc: 5, ts: Date.now() } : null;
    render();
    toast("Practice mode: use Jump here, or tap the map, to pick where you are.", 4000);
}
function endPractice() {
    state.practice = false; state.practicePosts = []; state.confirmRm = null;
    if (!TEST) state.sim = null;
    updateMeMarker(); render();
    toast("Practice mode ended. Your practice posts were cleared.", 3000);
}
function nearestInfo() {
    const p = currentPos(); if (!p || !state.stops.length || !isStops()) return null;
    let best = null;
    for (const s of state.stops) { const d = distM(p, s); if (!best || d < best.d) best = { s, d }; }
    return best;
}
function renderGps() {
    if (state.spectator) { $("#gpsBar").classList.add("hidden"); return; }   // public viewers have no GPS
    const bar = $("#gpsBar"), txt = $("#gpsText");
    bar.className = "gps";
    if (state.sim) { bar.classList.add("warn"); txt.textContent = state.practice ? "Practice location. Use Jump here or tap the map to move it." : "Using a test location (tap the map to move it)."; return; }
    if (state.practice && !state.sim) { bar.classList.add("warn"); txt.textContent = "Practice mode: use Jump here or tap the map to pick where you are."; return; }
    if (state.gpsErr && !state.pos) { bar.classList.add("bad"); txt.textContent = state.gpsErr; return; }
    if (!state.pos) { txt.textContent = "Finding your location…"; return; }
    const n = nearestInfo(), acc = Math.round(state.pos.acc);
    if (!isStops()) {
        bar.classList.add(acc > 150 ? "warn" : "ok");
        txt.textContent = `GPS ±${acc} m · each photo is pinned on the map where you take it`;
        return;
    }
    if (!n) { txt.textContent = "This hunt doesn't have any stops yet."; return; }
    if (!gpsFresh()) { bar.classList.add("warn"); txt.textContent = state.gpsErr || "Checking your location again…"; return; }
    if (acc > Math.max(stopRadius(n.s), 30)) { bar.classList.add("warn"); txt.textContent = `Weak GPS signal (±${acc} m). Step outside or away from tall buildings.`; return; }
    bar.classList.add("ok");
    txt.textContent = n.d <= stopRadius(n.s) ? `You're at ${n.s.name}!` : `GPS ±${acc} m · nearest stop: ${n.s.name}, ${fmtDist(n.d)}`;
}
function nearStop(s) {   // GPS (or a practice/test location) inside this stop's unlock area
    const p = currentPos(); if (!p) return false;
    if (!state.sim && !gpsFresh()) return false;
    return distM(p, s) <= stopRadius(s);
}
function inRange(s) {    // may the player post at this stop right now?
    const m = unlockMode(s);
    if (m === "none") return true;
    if (m === "code" && state.codeOK.has(state.gameId + "/" + s.id)) return true;
    return nearStop(s);
}

// ---------------- scoring ----------------
function recompute() { recomputePlayers(); recomputeTeams(); }
function recomputePlayers() {
    state.counted = new Set(); state.sets = []; state.setByPost = new Map();
    state.myFinds = 0; state.myByItem = new Map(); state.mySets = 0; state.myGuessed = 0;
    if (gameKind() === "collect") return recomputeCollect();
    if (gameKind() === "charades") return recomputeCharades();
    const by = new Map();
    for (const p of [...state.posts].reverse()) {   // oldest first
        const s = state.stopById[p.locId]; if (!s) continue;
        let u = by.get(p.uid);
        if (!u) { u = { uid: p.uid, username: p.username, points: 0, stops: new Set(), last: 0 }; by.set(p.uid, u); }
        if (u.stops.has(p.locId)) continue;
        u.stops.add(p.locId); u.points += s.points; u.last = Math.max(u.last, p.ts || 0);
    }
    state.board = [...by.values()].sort((a, b) => b.points - a.points || b.stops.size - a.stops.size || a.last - b.last);
    const me = uid();
    const idx = state.board.findIndex(u => u.uid === me);
    state.myRank = idx >= 0 ? idx + 1 : null;
    state.myPts = idx >= 0 ? state.board[idx].points : 0;
    state.myFound = new Map(state.posts.filter(p => p.uid === me && state.stopById[p.locId]).map(p => [p.locId, p]));
}

// ---------------- rendering ----------------
function render() {
    if (screen !== "screen-main") return;
    applyGameHeader();
    $("#pillPts").textContent = shownPts();   // your team's points and rank in team mode
    $("#pillRank").textContent = shownRank() ? " · #" + shownRank() : "";
    renderGps();
    if (state.tab === "hunt") renderHunt();
    if (state.tab === "feed") renderFeed();
    if (state.tab === "ranks") renderRanks();
    updateMapLayers();
}

// Redrawing the Hunt tab while a finger is on it would replace the button being tapped, and the tap
// would be lost. So redraws wait until the tap (or the start of a scroll) is over.
let huntPressed = false, huntRedrawDue = false, huntPressT = null, huntHTML = "", huntNode = null;
function wireHuntPress() {
    const done = () => {
        clearTimeout(huntPressT); huntPressed = false;
        if (huntRedrawDue) setTimeout(() => { if (huntRedrawDue && !huntPressed && screen === "screen-main" && state.tab === "hunt") renderHunt(); }, 0);
    };
    const releaseIn = ms => { clearTimeout(huntPressT); huntPressT = setTimeout(done, ms); };
    $("#tab-hunt").addEventListener("pointerdown", () => { huntPressed = true; releaseIn(5000); });
    document.addEventListener("click", () => { if (huntPressed) done(); }, true);          // runs before the button's own action
    document.addEventListener("pointerup", () => { if (huntPressed) releaseIn(400); });    // the click comes just after this
    document.addEventListener("pointercancel", () => { if (huntPressed) done(); });
}
function renderHunt() {
    if (huntPressed) { huntRedrawDue = true; return; }
    huntRedrawDue = false;
    if (gameKind() === "collect") return renderHuntCollect();
    if (gameKind() === "charades") return renderHuntCharades();
    const p = currentPos(), found = state.myFound, open = isOpen();
    const pFound = new Map(state.practicePosts.map(x => [x.locId, x]));
    const canPost = open || state.practice;
    const homeLabel = (state.meta && state.meta.homeLabel) || "home base";
    const list = state.stops.map(s => ({ s, d: p ? distM(p, s) : null, f: found.get(s.id), near: inRange(s) }));
    list.sort((a, b) => (b.near - a.near) || (!!a.f - !!b.f) || (a.d != null && b.d != null ? a.d - b.d : 0));
    const pct = state.total ? Math.round(100 * state.myPts / state.total) : 0;
    const html = `<div class="wrap">
    <div class="dash">
      <div class="hello">Your hunt</div>
      <div class="who">${esc(state.profile ? state.profile.username : "")}</div>
      ${teamDash()}
      <div class="stats">
<div class="stat"><div class="n">${state.myPts}</div><div class="l">${ptsLabel()}</div></div>
<div class="stat"><div class="n">${found.size}/${state.stops.length}</div><div class="l">Stops</div></div>
<div class="stat"><div class="n">${shownRank() ? "#" + shownRank() : "—"}</div><div class="l">${rankLabel()}</div></div>
      </div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </div>
    ${state.practice ? "" : teamCard()}
    ${state.practice
? `<div class="practice-card on"><div><b>Practice mode</b> · ${practiceLeft()} of ${PRACTICE_MAX} left<br>Tap <b>Jump here</b> on a stop, or tap the map, to pretend you're there. Practice posts aren't saved or scored, and only you can see them.</div><button type="button" class="btn small ghost" data-practice-end>Exit</button></div>`
: `<div class="practice-card"><div><b>New to the hunt?</b> Try up to ${PRACTICE_MAX} practice posts from anywhere. They aren't saved or scored.</div><button type="button" class="btn small teal" data-practice-start>Practice</button></div>`}
    <div class="sect">Stops${p ? " · nearest first" : ""}</div>
    ${list.length ? list.map(({ s, d, f, near }) => `
      <div class="stop ${f ? "found" : ""} ${near && !f && !pFound.has(s.id) && canPost ? "inrange" : ""}">
<div class="pts">${s.points}<small>PTS</small></div>
<div class="body">
  <h3>${esc(s.name)}</h3>
  ${s.about ? `<div class="about">${esc(s.about)}</div>` : ""}
  ${s.task && s.photo !== "none" ? `<span class="task">📸 ${esc(s.task)}</span>` : ""}
  ${hasQ(s) ? `<span class="task qchip">❓ ${Q_LABEL[s.q.type]}</span>` : ""}
  ${!f && teamHas(s.id) ? `<div class="unlock-hint"><b>Your team already scored this stop.</b> You can still post, but it won't add points.</div>` : ""}
  ${teamStopLine(s) ? `<div class="unlock-hint">${teamStopLine(s)}</div>` : ""}
  <div class="unlock-hint">${unlockMode(s) === "none" ? "No location check" : unlockMode(s) === "code" ? `Unlocks within ${fmtRadius(stopRadius(s))}, or with a code word posted there` : `Unlocks within ${fmtRadius(stopRadius(s))}`}</div>
  <div class="meta">
    ${f ? `<span class="badge found">${foundBadge(s, f)}</span>`
            : pFound.has(s.id) ? `<span class="badge practice">✓ Practice</span>`
            : near && canPost ? `<button class="btn small teal" data-post="${esc(s.id)}">${state.practice ? "Practice post" : hasQ(s) ? "Start" : "Post here"}</button>`
            : unlockMode(s) === "code" && canPost ? `<button class="btn small ghost" data-code="${esc(s.id)}">Enter code</button>`
                : `<span>${d != null ? fmtDist(d) + " away" : s.miles + " mi from " + esc(homeLabel)}</span>`}
    ${f ? `<button class="linkbtn" data-view="${esc(f.id)}">View post</button>`
            : pFound.has(s.id) ? `<button class="linkbtn" data-view="${esc(pFound.get(s.id).id)}">View</button>`
            : simOK() ? (near ? "" : `<button class="linkbtn" data-jump="${esc(s.id)}">Jump here ›</button>`)
                : `<a href="${dirUrl(s)}" target="_blank" rel="noopener">Directions ›</a>`}
  </div>
</div>
      </div>`).join("") : `<div class="empty small">This hunt doesn't have any stops yet.</div>`}
    <p class="hint" style="text-align:center;margin-top:16px">${open ? "Get close to a stop and its button appears. Each stop says how close you need to be." : "This hunt is closed, so posting is turned off."}</p>
  </div>`;
    const box = $("#tab-hunt");
    if (html === huntHTML && huntNode && box.firstElementChild === huntNode) return;   // nothing changed
    box.innerHTML = html; huntHTML = html; huntNode = box.firstElementChild;
    wireTeamCard();
    $$("#tab-hunt [data-post]").forEach(b => b.onclick = () => openPost(state.stopById[b.dataset.post]));
    $$("#tab-hunt [data-practice-start]").forEach(b => b.onclick = () => startPractice());
    $$("#tab-hunt [data-code]").forEach(b => b.onclick = () => openCodeEntry(state.stopById[b.dataset.code]));
    $$("#tab-hunt [data-practice-end]").forEach(b => b.onclick = () => endPractice());
    $$("#tab-hunt [data-view]").forEach(b => b.onclick = () => openPhoto(findPost(b.dataset.view)));
    $$("#tab-hunt [data-jump]").forEach(b => b.onclick = () => {
        const s = state.stopById[b.dataset.jump];
        state.sim = { lat: s.lat + 0.0002, lng: s.lng, acc: 5, ts: Date.now() };
        updateMeMarker(); render(); toast("Moved to " + s.name);
        $("#tab-hunt").scrollTop = 0;
    });
}

function renderFeed() {
    if (gameKind() === "charades") return renderFeedCharades();
    const collect = gameKind() === "collect";
    const posts = shownPosts().filter(p => state.stopById[p.locId]).slice(0, 80);
    const mod = canEdit(state.meta);
    if (!posts.length) { $("#tab-feed").innerHTML = `<div class="wrap empty">No posts yet.<br>Be the first one out the door!</div>`; return; }
    $("#tab-feed").innerHTML = `<div class="wrap">${posts.map(p => {
        const s = state.stopById[p.locId];
        const mine = !!uid() && p.uid === uid();
        return `<div class="post">
      <div class="hd">${avatar(p)}
<div class="who"><div class="nm">${esc(p.username)}${teamTag(p.uid)}</div><div class="sub">${esc(postLabel(p))} · ${ago(p.ts)}</div></div>
${p.practice ? `<span class="chip practice-chip">Practice</span>` : teamAll() ? (teamOf(p.uid) ? `<span class="chip ${state.noPts.has(p.id) ? "kind" : "open"}">${checkedIn(teamOf(p.uid), p.locId)} of ${teamOf(p.uid).members.length} here</span>` : "") : (collect && !state.counted.has(p.id)) || state.noPts.has(p.id) ? "" : `<div class="plus">+${s.points}</div>`}
${mine ? `<button class="linkbtn danger-link rm" data-rm="${esc(p.id)}">Delete</button>`
      : mod ? `<button class="linkbtn danger-link rm" data-rm="${esc(p.id)}">Remove</button>` : ""}</div>
      ${p.noPhoto ? `<div class="no-photo">❓ Answered the question${p.correct === true ? " correctly" : ""}</div>` : `<div class="ph" data-thumb="${esc(p.id)}"></div>`}
      ${p.answer && !p.noPhoto ? `<div class="answer-line">❓ Answered the question${p.correct === true ? " correctly" : ""}</div>` : ""}
      ${p.answer && (mine || mod) ? `<div class="answer-txt"><b>${mine ? "Your answer" : "Answer"}:</b> ${esc(p.answer)}</div>` : ""}
      ${p.caption ? `<div class="cap">${esc(p.caption)}</div>` : ""}
      ${state.confirmRm === p.id ? (mine
  ? `<div class="confirm"><span>${p.practice ? "Delete this practice post? You'll get that practice post back." : teamAll() ? "Delete your post? This stop won't count for your team until you post here again." : state.noPts.has(p.id) ? "Delete your post? It isn't scoring any points." : collect ? `Delete this find? You'll lose its ${s.points} points.` : `Delete your post? You'll lose its ${s.points} points, and you can post at this stop again.`}</span>
<button class="btn small danger" data-rmyes="${esc(p.id)}">Delete</button><button class="btn small ghost" data-rmno>Keep</button></div>`
  : `<div class="confirm"><span>Remove this post for everyone?${teamAll() ? " This stop won't count for their team until they post here again." : state.noPts.has(p.id) ? "" : " The player loses its points."}</span>
<button class="btn small danger" data-rmyes="${esc(p.id)}">Remove</button><button class="btn small ghost" data-rmno>Keep</button></div>`) : ""}
    </div>`;
    }).join("")}</div>`;
    $$("#tab-feed [data-thumb]").forEach(el => {
        loadThumb(el.dataset.thumb).then(u => { if (u) el.style.backgroundImage = `url(${u})`; });
        el.onclick = () => openPhoto(findPost(el.dataset.thumb));
    });
    $$("#tab-feed [data-rm]").forEach(b => b.onclick = () => { state.confirmRm = b.dataset.rm; renderFeed(); });
    $$("#tab-feed [data-rmno]").forEach(b => b.onclick = () => { state.confirmRm = null; renderFeed(); });
    $$("#tab-feed [data-rmyes]").forEach(b => b.onclick = () => removePost(findPost(b.dataset.rmyes)));
}
async function removePost(p) {
    if (!p) return;
    if (p.practice) {
        state.practicePosts = state.practicePosts.filter(x => x !== p);
        state.confirmRm = null; render(); toast("Practice post deleted");
        return;
    }
    const e = envPath(), u = {};
    u[`${e}/posts/${p.id}`] = null; u[`${e}/thumbs/${p.id}`] = null; u[`${e}/photos/${p.id}`] = null;
    if (isStops()) u[`${e}/claims/${p.uid}/${p.locId}`] = null;
    const mine = p.uid === uid();
    try { await db.ref().update(u); state.confirmRm = null; thumbCache.delete(state.gameId + "/" + p.id); toast(gameKind() === "charades" ? "Photo deleted. Take it again when you're ready." : mine ? "Post deleted" : "Post removed"); render(); }
    catch (err) {
        toast(String(err.message || err).toLowerCase().includes("permission")
            ? "Firebase didn't allow that. The latest database.rules.json may not be published yet."
            : "Couldn't delete it: " + err.message, 5000);
    }
}

function renderRanks() {
    if (teamMode()) return renderTeamRanks();
    const b = state.board, me = uid();
    if (!b.length) { $("#tab-ranks").innerHTML = `<div class="wrap empty">No one's on the board yet.</div>`; return; }
    const medal = ["🥇", "🥈", "🥉"];
    $("#tab-ranks").innerHTML = `<div class="wrap"><div class="sect">Leaderboard · ${b.length} player${b.length === 1 ? "" : "s"}</div>
    ${b.map((u, i) => `<div class="rank ${u.uid === me ? "me" : ""}">
      <div class="pos ${i < 3 ? "m" : ""}">${i < 3 ? medal[i] : i + 1}</div>
      <div class="av" style="background:${userColor(u.username)}">${esc((u.username || "?")[0].toUpperCase())}</div>
      <div class="nm">${esc(u.username)}<small>${rankSub(u)}</small></div>
      <div class="sc">${u.points}</div></div>`).join("")}
    <p class="hint" style="text-align:center;margin-top:14px">${gameKind() === "charades" ? "Points come from finished sets and right guesses. Ties go to whoever scored first." : gameKind() === "collect" ? "Ties go to whoever got there first." : "Ties go to whoever got there first."}</p></div>`;
}
function rankSub(u) {
    if (gameKind() === "collect") return plural(u.count, "find");
    if (gameKind() === "charades") return plural(u.sets, "set") + (chSet().guess ? ` · ${u.guessed} guessed` : "");
    return `${u.stops.size} of ${state.stops.length} stops`;
}
