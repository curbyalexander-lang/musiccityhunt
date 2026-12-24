// Photo Hunt: Starting up: Firebase connection, sign in and sign up, and the hunt picker.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Start
// ============================================================================
function boot() {
    if (DEMO) { window.firebase = makeFakeFirebase(); seedDemo(); }
    firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth();
    db = firebase.database();
    wireAuthScreen(); wireMain(); wireOrg();
    if (DEMO) prepDemoForm();
    if (ACTIVITY) { bootActivity(); return; }        // a student opened an activity link: no sign-in
    renderAuthBrand();
    metaRef = listen(() => db.ref("gameMeta"), onGamesMeta, "hunts");
    if (WATCH) { state.spectator = true; return; }   // public map and feed: no sign-in
    auth.onAuthStateChanged(async user => {
        if (signingUp) return;   // signUp() finishes the flow itself
        signedOut();
        state.user = user;
        if (!user) { show("screen-auth"); return; }
        // Right after signing in, the database can take a moment to recognize the
        // new sign-in, so wait for it and retry the first read if it's refused.
        let snap;
        try { if (user.getIdToken) await user.getIdToken(); } catch { }
        try {
            snap = await readWithRetry("users/" + user.uid);
        } catch (err) {
            show("screen-auth");
            $("#authErr").textContent = "You're signed in, but your profile didn't load. Check your connection and tap Sign in again.";
            return;
        }
        if (state.user !== user) return;   // signed out or switched while waiting
        state.profile = snap.val();
        if (!state.profile || !state.profile.username) { show("screen-username"); return; }
        afterLogin();
    });
}

function signedOut() {
    closeGame();
    if (orgRef) { orgRef.off(); orgRef = null; }
    state.organizers = {}; state.isOwner = false; state.isOrg = false;
}

// A one-time read that retries a few times if the database refuses it at first.
async function readWithRetry(path, tries = 6) {
    for (let i = 0; ; i++) {
        try { return await db.ref(path).once("value"); }
        catch (err) {
            if (i >= tries - 1) throw err;
            await new Promise(r => setTimeout(r, 400 * (i + 1)));
        }
    }
}
// A live listener that re-attaches a few times if the database refuses it at first.
// Returns an object with off(), like a Firebase reference.
function listen(makeRef, cb, label) {
    let ref = null, stopped = false, tries = 0;
    const attach = () => {
        ref = makeRef();
        ref.on("value", cb, err => {
            if (stopped) return;
            if (++tries <= 5) setTimeout(() => { if (!stopped) attach(); }, 500 * tries);
            else if (label) toast("Couldn't load " + label + ": " + err.message, 5000);
        });
    };
    attach();
    return { off() { stopped = true; if (ref) ref.off(); } };
}

function afterLogin() {
    updateRole();
    const key = emailKey(state.user.email);
    // The owner reads the whole organizer list; everyone else can only check their own entry.
    const whole = state.isOwner;
    orgRef = listen(() => whole ? db.ref("organizers") : db.ref("organizers/" + key), s => {
        const v = s.val();
        state.organizers = whole ? (v || {}) : (v ? { [key]: v } : {});
        updateRole();
        if (screen === "screen-picker") renderPicker();
        if (screen === "screen-org") renderOrg();
        if (screen === "screen-main") applyGameHeader();
    });
    // if the hunt list hasn't loaded yet (for example it was refused before sign-in), ask again
    if (!state.metaLoaded) { if (metaRef) metaRef.off(); metaRef = listen(() => db.ref("gameMeta"), onGamesMeta, "hunts"); }
    if (!DEMO) startGps();
    routeAfterLogin();
}

function routeAfterLogin() {
    if (!state.metaLoaded) { state.pendingRoute = true; return; }
    const want = URL_GAME || readLS(LAST_KEY);
    const m = want && state.gamesMeta[want];
    if (m && (want === URL_GAME || m.status !== "closed" || canEdit(m))) { openGame(want); return; }
    if (URL_GAME && !m) toast("That link doesn't match a hunt. Pick one below.", 4000);
    showPicker();
}

function onGamesMeta(snap) {
    state.gamesMeta = snap.val() || {};
    state.metaLoaded = true;
    if (state.spectator) { routeSpectator(); return; }
    renderAuthBrand();
    if (state.pendingRoute) { state.pendingRoute = false; routeAfterLogin(); return; }
    if (state.gameId) {
        const m = state.gamesMeta[state.gameId];
        if (!m) {
            const wasPlaying = screen === "screen-main";
            closeGame();
            if (wasPlaying) { toast("That hunt was deleted."); showPicker(); }
        } else if (m.locked && !state.spectator && !state.access.has(state.gameId)) {
            const gid = state.gameId, wasPlaying = screen === "screen-main";
            closeGame(); if (wasPlaying) { showPicker(); openGame(gid); }   // a join code was just added
        } else {
            state.meta = m; restock(); recompute(); watchRoster();
            if (screen === "screen-main") { render(); joinTeams(); }
        }
    }
    if (screen === "screen-picker") renderPicker();
    if (screen === "screen-org") renderOrg();
}

function renderAuthBrand() {
    const m = URL_GAME && state.gamesMeta[URL_GAME];
    $$(".app-name").forEach(el => el.innerHTML = m ? nameHTML(m.name1, m.name2) : nameHTML(APP_TITLE[0], APP_TITLE[1]));
    $("#authTag").textContent = (m && m.tagline) || APP_TAGLINE;
    if (screen !== "screen-main") document.title = m ? nameText(m) : APP_TITLE.join(" ");
}

// ============================================================================
// Sign in
// ============================================================================
function wireAuthScreen() {
    const setMode = up => {
        signUpMode = up;
        $("#segIn").classList.toggle("on", !up); $("#segUp").classList.toggle("on", up);
        $("#unameField").classList.toggle("hidden", !up);
        $("#authBtn").textContent = up ? "Create account" : "Sign in";
        $("#authPass").autocomplete = up ? "new-password" : "current-password";
        $("#authErr").textContent = "";
    };
    $("#segIn").onclick = () => setMode(false);
    $("#segUp").onclick = () => setMode(true);
    $("#authForm").onsubmit = async e => {
        e.preventDefault();
        const email = $("#authEmail").value.trim(), pass = $("#authPass").value;
        const btn = $("#authBtn"); btn.disabled = true; $("#authErr").textContent = "";
        try {
            if (signUpMode) await signUp(email, pass, $("#authUser").value.trim());
            else await auth.signInWithEmailAndPassword(email, pass);
        } catch (err) { $("#authErr").textContent = friendlyAuthError(err); }
        btn.disabled = false;
    };
    $("#forgotBtn").onclick = async () => {
        const email = $("#authEmail").value.trim();
        if (!email) { $("#authErr").textContent = "Type your email above first, then tap Forgot password."; return; }
        try { await auth.sendPasswordResetEmail(email); toast("Reset link sent. Check your email."); }
        catch (err) { $("#authErr").textContent = friendlyAuthError(err); }
    };
    $("#fixBtn").onclick = async () => {
        $("#fixErr").textContent = "";
        try {
            await claimUsername($("#fixUser").value.trim());
            state.profile = (await readWithRetry("users/" + state.user.uid)).val();
            afterLogin();
        } catch (err) { $("#fixErr").textContent = err.message || String(err); }
    };
    $("#fixOut").onclick = () => auth.signOut();
}
function validUsername(u) {
    if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) throw new Error("Usernames are 3–20 letters, numbers, or underscores.");
}
async function claimUsername(u) {
    validUsername(u);
    const key = u.toLowerCase(), id = auth.currentUser.uid;
    const ref = db.ref("usernames/" + key);
    const existing = (await ref.once("value")).val();
    if (existing && existing !== id) throw new Error("That username is taken. Try another.");
    if (!existing) {
        try { await ref.set(id); } catch { throw new Error("That username is taken. Try another."); }
    }
    await db.ref("users/" + id).set({ username: u, created: TS() });
}
async function signUp(email, pass, u) {
    validUsername(u);
    if ((await db.ref("usernames/" + u.toLowerCase()).once("value")).exists()) throw new Error("That username is taken. Try another.");
    signingUp = true;
    try {
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        try { await claimUsername(u); }
        catch (err) { signingUp = false; await cred.user.delete().catch(() => { }); throw err; }
        signingUp = false;
        state.user = cred.user;
        state.profile = { username: u };
        afterLogin();
    } finally { signingUp = false; }
}
// Turns Firebase's sign-in errors into plain messages. Firebase sometimes sends its
// raw error text (for example {"error":{"message":"INVALID_LOGIN_CREDENTIALS"...}}),
// so the message text is checked as well as the error code. Raw codes are never shown.
function friendlyAuthError(err) {
    const c = String(err && err.code || "");
    const msg = String(err && err.message || "");
    const has = re => re.test(c) || re.test(msg);
    if (has(/invalid-credential|wrong-password|user-not-found|invalid-login|INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND/i))
        return "That email and password don't match an account. Check them and try again, or tap Forgot password.";
    if (has(/email-already-in-use|EMAIL_EXISTS/i)) return "There's already an account with that email. Try signing in.";
    if (has(/weak-password|WEAK_PASSWORD/i)) return "Use a password with at least 6 characters.";
    if (has(/invalid-email|INVALID_EMAIL/i)) return "That email address doesn't look right.";
    if (has(/too-many-requests|TOO_MANY_ATTEMPTS/i)) return "Too many tries. Wait a few minutes and try again, or tap Forgot password.";
    if (has(/user-disabled|USER_DISABLED/i)) return "This account has been turned off. Contact the organizer.";
    if (has(/network|timeout/i)) return "No connection. Check your signal and try again.";
    if (has(/operation-not-allowed|OPERATION_NOT_ALLOWED/i)) return "Email sign-in isn't turned on yet in Firebase (Authentication → Sign-in method).";
    // the app's own messages (like "That username is taken") have no code: show them as they are
    if (!c && msg && !/[{}]|firebase|auth\//i.test(msg)) return msg;
    return "Sign-in didn't work. Check your email and password and try again.";
}

// ============================================================================
// Hunt picker
// ============================================================================
function showPicker() { show("screen-picker"); renderAuthBrand(); renderPicker(); }
function renderPicker() {
    const games = Object.entries(state.gamesMeta).map(([id, m]) => ({ ...m, id }))
        .filter(g => (g.status !== "closed" && !g.hidden) || canEdit(g))
        .sort((a, b) => num(b.created, 0) - num(a.created, 0));
    $("#pickList").innerHTML = games.length ? games.map(g => `
    <button class="game-card" data-play="${esc(g.id)}">
      <h3>${nameHTML(g.name1, g.name2)}</h3>
      ${g.tagline ? `<p>${esc(g.tagline)}</p>` : ""}
      <p style="margin:6px 0 0"><span class="chip kind">${KINDS[kindOf(g)].label}</span>${teamMode(g) ? ' <span class="chip kind">Teams</span>' : ""}${g.locked ? ' <span class="chip kind">🔒 Join code</span>' : ""}${g.hidden ? ' <span class="chip kind">Hidden</span>' : ""}</p>
      <div class="go">${g.status === "closed" ? '<span class="chip closed">Closed</span>' : "<span></span>"}<span>Play ›</span></div>
    </button>`).join("")
        : `<div class="empty small">No hunts are open right now.${state.isOrg ? " Make one in Organizer tools." : " Check back soon."}</div>`;
    $$("#pickList [data-play]").forEach(b => b.onclick = () => openGame(b.dataset.play));
    $("#pickOrg").classList.toggle("hidden", !state.isOrg);
}
