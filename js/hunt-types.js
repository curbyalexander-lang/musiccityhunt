// Photo Hunt: Find as many and Picture Charades hunts: scoring, the Hunt tab and guessing.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Find as many  &  Picture Charades
// ============================================================================
const boardEntry = (by, id, name) => {
    let u = by.get(id);
    if (!u) { u = { uid: id, username: name, points: 0, count: 0, last: 0, sets: 0, guessed: 0 }; by.set(id, u); }
    else if (!u.username && name) u.username = name;
    return u;
};
function finishBoard(by) {
    state.board = [...by.values()].sort((a, b) => b.points - a.points || b.count - a.count || a.last - b.last);
    const me = uid(), idx = state.board.findIndex(u => u.uid === me);
    state.myRank = idx >= 0 ? idx + 1 : null;
    state.myPts = idx >= 0 ? state.board[idx].points : 0;
    state.myFound = new Map();
    return idx >= 0 ? state.board[idx] : null;
}
// Every photo is a find, worth its thing's points. With a limit, a player's earliest finds count.
function recomputeCollect() {
    const by = new Map(), cap = maxFinds(), me = uid();
    for (const p of [...state.posts].reverse()) {   // oldest first
        const t = state.stopById[p.locId]; if (!t) continue;
        const u = boardEntry(by, p.uid, p.username);
        if (p.uid === me) state.myByItem.set(t.id, (state.myByItem.get(t.id) || 0) + 1);
        if (cap && u.count >= cap) continue;
        u.count++; u.points += t.points; u.last = Math.max(u.last, p.ts || 0);
        state.counted.add(p.id);
    }
    const mine = finishBoard(by);
    state.myFinds = mine ? mine.count : 0;
}
// A set = one player's photos for one topic. It's finished when every photo slot is filled.
function recomputeCharades() {
    const cs = chSet(), me = uid(), groups = new Map();
    for (const p of [...state.posts].reverse()) {   // oldest first
        if (!state.stopById[p.locId]) continue;
        const key = p.uid + "|" + p.locId;
        let s = groups.get(key);
        if (!s) { s = { key, uid: p.uid, username: p.username, topicId: p.locId, posts: [], last: 0 }; groups.set(key, s); }
        s.posts.push(p); s.last = Math.max(s.last, p.ts || 0);
    }
    const sets = [...groups.values()];
    sets.forEach(s => {
        const slots = new Array(cs.n).fill(null), loose = [];
        s.posts.forEach(p => { const i = Math.round(num(p.seq, 0)) - 1; if (i >= 0 && i < cs.n && !slots[i]) slots[i] = p; else loose.push(p); });
        loose.forEach(p => { const i = slots.indexOf(null); if (i >= 0) slots[i] = p; });   // e.g. after the organizer lowers the photo count
        s.slots = slots; s.filled = slots.filter(Boolean).length; s.complete = s.filled >= cs.n;
        s.doneTs = s.complete ? Math.max(...slots.map(p => p.ts || 0)) : 0;
        s.guessedBy = 0;
        s.posts.forEach(p => state.setByPost.set(p.id, s));
    });
    const by = new Map();
    sets.filter(s => s.complete).sort((a, b) => a.doneTs - b.doneTs).forEach(s => {
        const u = boardEntry(by, s.uid, s.username);
        if (u.sets >= cs.sets) return;   // over the hunt's limit of sets per player
        u.sets++; u.count++; u.points += cs.setPts; u.last = Math.max(u.last, s.doneTs);
        s.counted = true;
    });
    // a right guess scores for the guesser, plus a bonus for the player who acted it out
    if (cs.guess) sets.filter(s => s.counted).forEach(s => {
        const gs = (state.guesses[s.uid] || {})[s.topicId] || {};
        for (const [gid, g] of Object.entries(gs)) {
            if (!g || g.ok !== true || gid === s.uid) continue;
            const gu = boardEntry(by, gid, g.username);
            gu.points += cs.guessPts; gu.guessed++; gu.last = Math.max(gu.last, num(g.ts, 0));
            by.get(s.uid).points += cs.actorPts; s.guessedBy++;
        }
    });
    state.sets = sets.sort((a, b) => (b.doneTs || b.last) - (a.doneTs || a.last));
    const mine = finishBoard(by);
    state.mySets = mine ? mine.sets : 0; state.myGuessed = mine ? mine.guessed : 0;
}
const myGuess = s => ((state.guesses[s.uid] || {})[s.topicId] || {})[uid()] || null;
// While guessing is on and the hunt is open, a set's topic is hidden from other players
// until they guess it or run out of tries. Closing the hunt reveals every topic.
function topicShown(s) {
    if (!chSet().guess || !isOpen()) return true;
    if (state.spectator) return false;
    if (s.uid === uid() || state.revealed.has(state.gameId + "/" + s.key)) return true;
    const g = myGuess(s); return !!g && (g.ok === true || num(g.tries, 0) >= GUESS_TRIES);
}
function postLabel(p) {   // what a post is "of", for the feed, map and photo viewer
    const t = state.stopById[p.locId]; if (!t) return "";
    if (gameKind() === "collect") return "Found: " + t.name;
    if (gameKind() === "charades") {
        const s = state.setByPost.get(p.id), i = s ? s.slots.indexOf(p) : -1;
        return (s && topicShown(s) ? t.name : "Picture Charades") + (i >= 0 ? ` · photo ${i + 1} of ${chSet().n}` : "");
    }
    return t.name;
}
// Charades photos appear for other players once the whole set is posted.
function postVisible(p) {
    if (gameKind() !== "charades" || p.practice) return true;
    const s = state.setByPost.get(p.id);
    return !!s && (s.complete || s.uid === uid());
}
const chooseKey = () => `photohunt-topic-${state.gameId}-${uid()}`;
// This player's charades status: the set in progress, their next topic, or a list to choose from.
// Random topics are dealt the same way on every phone, so a player's topic doesn't change on reload.
function myCharades() {
    const cs = chSet(), me = uid();
    const mine = state.sets.filter(s => s.uid === me);
    const done = mine.filter(s => s.complete);
    const prog = mine.filter(s => !s.complete).sort((a, b) => b.last - a.last)[0];
    if (prog && state.stopById[prog.topicId]) return { topic: state.stopById[prog.topicId], set: prog, done };
    if (done.length >= cs.sets) return { finished: true, done };
    const used = new Set(mine.map(s => s.topicId));
    const left = state.stops.filter(t => !used.has(t.id));
    if (!left.length) return { finished: true, done };
    if (cs.deal === "choose") {
        const t = left.find(x => x.id === readLS(chooseKey()));
        return t ? { topic: t, done, chosen: true } : { choose: left, done };
    }
    return { topic: left[hashStr(me + "|" + state.gameId + "|" + done.length) % left.length], done };
}

// ---------------- Hunt tab ----------------
function renderHuntCollect() {
    const open = isOpen(), cap = maxFinds(), used = findsUsed(), full = !!cap && used >= cap;
    $("#tab-hunt").innerHTML = `<div class="wrap">
    <div class="dash">
      <div class="hello">Find as many as you can</div>
      <div class="who">${esc(state.profile ? state.profile.username : "")}</div>
      ${teamDash()}
      <div class="stats">
<div class="stat"><div class="n">${state.myPts}</div><div class="l">${ptsLabel()}</div></div>
<div class="stat"><div class="n">${cap ? `${used}/${cap}` : used}</div><div class="l">${sharedLimit() ? "Team finds" : "Finds"}</div></div>
<div class="stat"><div class="n">${shownRank() ? "#" + shownRank() : "—"}</div><div class="l">${rankLabel()}</div></div>
      </div>
      ${cap ? `<div class="bar"><i style="width:${Math.round(100 * Math.min(1, used / cap))}%"></i></div>` : ""}
    </div>
    ${teamCard()}
    <div class="sect">What to find</div>
    ${state.stops.length ? state.stops.map(t => {
        const n = state.myByItem.get(t.id) || 0;
        return `<div class="stop ${open && !full ? "inrange" : ""}">
<div class="pts">${t.points}<small>EACH</small></div>
<div class="body">
  <h3>${esc(t.name)}</h3>
  ${t.hint ? `<div class="about">${esc(t.hint)}</div>` : ""}
  <div class="meta">
    <span class="find-count">${n ? `You've found ${n}` : "None yet"}</span>
    ${open && !full ? `<button class="btn small teal" data-find="${esc(t.id)}">📸 Post a find</button>` : ""}
  </div>
</div>
      </div>`;
    }).join("") : `<div class="empty small">The organizer hasn't added anything to find yet.</div>`}
    <p class="hint" style="text-align:center;margin-top:16px">${!open ? "This hunt is closed, so posting is turned off."
            : full ? `${sharedLimit() ? "Your team has" : "You've"} reached the limit of ${cap} finds. Nice work!`
                : `Each photo counts as one find and is pinned on the map where you take it.${cap ? ` Up to ${cap} finds count${sharedLimit() ? " for your team" : ""}.` : ""} Organizers can remove repeats.`}</p>
  </div>`;
    wireTeamCard();
    $$("#tab-hunt [data-find]").forEach(b => b.onclick = () => openFind(state.stopById[b.dataset.find]));
}

function renderHuntCharades() {
    const cs = chSet(), open = isOpen(), st = myCharades(), me = uid();
    const toGuess = cs.guess && open ? state.sets.filter(s => s.counted && s.uid !== me && !topicShown(s)).length : 0;
    let card;
    if (!state.stops.length) card = `<div class="empty small">The organizer hasn't added any topics yet.</div>`;
    else if (st.finished) card = `<div class="topic-card"><div class="tc-label">All done</div>
      <div class="tc-topic">${st.done.length === 1 ? "Your set is in!" : "Your sets are in!"}</div>
      <p class="hint" style="font-size:14px;margin:0">${cs.guess ? "Now see if you can guess what everyone else acted out." : "See everyone's photos in the Feed."}</p></div>`;
    else if (st.choose) card = `<div class="topic-card"><div class="tc-label">${st.done.length ? "Pick your next topic" : "Pick a topic to act out"}</div>
      <p class="hint" style="font-size:14px;margin:6px 0 0">You'll act it out in ${cs.n} photos.${cs.guess ? " Keep your choice secret: other players will try to guess it." : ""}</p>
      <div class="tc-pick">${st.choose.map(t => `<button type="button" class="btn ghost" data-choose="${esc(t.id)}">${esc(t.name)}</button>`).join("")}</div></div>`;
    else {
        const s = st.set, slots = s ? s.slots : new Array(cs.n).fill(null), next = slots.indexOf(null) + 1;
        const cols = `grid-template-columns:repeat(${Math.min(cs.n, 5)},1fr)`;
        const rm = s && s.posts.find(p => p.id === state.confirmRm);
        card = `<div class="topic-card"><div class="tc-label">${st.done.length ? "Your next topic" : "Your topic"}${cs.guess ? " · top secret 🤫" : ""}</div>
      <div class="tc-topic">${esc(st.topic.name)}</div>
      <p class="hint" style="font-size:14px;margin:0">Act it out in ${cs.n} photos, in order.${cs.guess ? " Other players will try to guess the topic from your photos, so don't spell it out in a sign or caption." : ""}</p>
      <div class="slots" style="${cols}">${slots.map((p, i) => p
            ? `<div class="slot filled" data-slot="${esc(p.id)}" role="button" aria-label="See photo ${i + 1}"><span class="n">${i + 1}</span></div>`
            : `<div class="slot">${i + 1}</div>`).join("")}</div>
      ${s ? `<div class="slot-tools" style="${cols}">${slots.map((p, i) => p ? `<button type="button" class="linkbtn" data-retake="${esc(p.id)}" aria-label="Retake photo ${i + 1}">Retake</button>` : "<span></span>").join("")}</div>` : ""}
      ${rm ? `<div class="post" style="margin:0 0 10px"><div class="confirm" style="border-top:0"><span>Delete photo ${slots.indexOf(rm) + 1} so you can take it again?</span>
<button class="btn small danger" data-rmyes="${esc(rm.id)}">Delete</button><button class="btn small ghost" data-rmno>Keep</button></div></div>` : ""}
      ${open ? `<button type="button" class="btn teal" data-act="${next}">📸 Take photo ${next} of ${cs.n}</button>` : ""}
      ${!s && st.chosen ? `<div style="text-align:center;margin-top:10px"><button type="button" class="linkbtn" data-unchoose>Pick a different topic</button></div>` : ""}
    </div>`;
    }
    $("#tab-hunt").innerHTML = `<div class="wrap">
    <div class="dash">
      <div class="hello">Picture Charades</div>
      <div class="who">${esc(state.profile ? state.profile.username : "")}</div>
      ${teamDash()}
      <div class="stats">
<div class="stat"><div class="n">${state.myPts}</div><div class="l">${ptsLabel()}</div></div>
<div class="stat"><div class="n">${state.mySets}/${cs.sets}</div><div class="l">Sets</div></div>
<div class="stat"><div class="n">${shownRank() ? "#" + shownRank() : "—"}</div><div class="l">${rankLabel()}</div></div>
      </div>
    </div>
    ${teamCard()}
    ${card}
    ${cs.guess ? `<div class="practice-card"><div><b>Guess the others.</b> ${toGuess ? `${plural(toGuess, "set")} waiting for your guess.` : open ? "No sets to guess right now. Check back soon." : "Guessing is over."}
      A right guess is worth ${cs.guessPts} pts${cs.actorPts ? `, and earns the actor ${cs.actorPts}` : ""}. You get ${GUESS_TRIES} tries per set.${state.myGuessed ? ` You've guessed ${state.myGuessed} so far.` : ""}</div>
      ${toGuess ? `<button type="button" class="btn small teal" data-gofeed>Guess</button>` : ""}</div>` : ""}
    <p class="hint" style="text-align:center;margin-top:16px">${open ? `Each finished set is worth ${cs.setPts} pts.${teamOnce() ? " " + onceRule() : ""} Every photo is pinned on the map where you take it.` : "This hunt is closed, so posting is turned off."}</p>
  </div>`;
    const st2 = st;
    wireTeamCard();
    $$("#tab-hunt [data-choose]").forEach(b => b.onclick = () => { writeLS(chooseKey(), b.dataset.choose); renderHunt(); });
    $$("#tab-hunt [data-unchoose]").forEach(b => b.onclick = () => { writeLS(chooseKey(), ""); renderHunt(); });
    $$("#tab-hunt [data-act]").forEach(b => b.onclick = () => openAct(st2.topic, +b.dataset.act));
    $$("#tab-hunt [data-slot]").forEach(el => {
        loadThumb(el.dataset.slot).then(u => { if (u) el.style.backgroundImage = `url(${u})`; });
        el.onclick = () => openPhoto(findPost(el.dataset.slot));
    });
    $$("#tab-hunt [data-retake]").forEach(b => b.onclick = () => { state.confirmRm = b.dataset.retake; renderHunt(); });
    $$("#tab-hunt [data-rmno]").forEach(b => b.onclick = () => { state.confirmRm = null; renderHunt(); });
    $$("#tab-hunt [data-rmyes]").forEach(b => b.onclick = () => removePost(findPost(b.dataset.rmyes)));
    $$("#tab-hunt [data-gofeed]").forEach(b => b.onclick = () => setTab("feed"));
}

// ---------------- posting a find or a charades photo ----------------
function openSheetPost(p) {
    pending = { full: null, thumb: null, q: null, photoMode: "required", step: "photo", ...p };
    renderPostSheet();
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
}
function openFind(t) {
    if (!t || !isOpen() || mustPickTeam(() => openFind(t))) return;
    openSheetPost({ kind: "collect", stop: { id: t.id, name: "Found: " + t.name, points: t.points, head: `Worth ${t.points} pts${t.hint ? " · " + esc(t.hint) : ""}` } });
}
function openAct(t, seq) {
    if (!t || !isOpen() || !(seq >= 1) || mustPickTeam(() => openAct(t, seq))) return;
    const cs = chSet();
    openSheetPost({ kind: "charades", seq, stop: { id: t.id, name: t.name, points: cs.setPts, head: `Photo <b>${seq} of ${cs.n}</b>${cs.guess ? " · keep the topic out of your caption" : ""}` } });
}

// ---------------- Feed: charades sets and guessing ----------------
function renderFeedCharades() {
    const cs = chSet(), me = uid(), mod = canEdit(state.meta), open = isOpen();
    const sets = state.sets.filter(s => s.complete || s.uid === me).slice(0, 60);
    if (!sets.length) { $("#tab-feed").innerHTML = `<div class="wrap empty">No finished sets yet.<br>Sets appear here once all ${cs.n} photos are posted.</div>`; return; }
    $("#tab-feed").innerHTML = `<div class="wrap">${sets.map(s => {
        const t = state.stopById[s.topicId], shown = topicShown(s), mine = !!me && s.uid === me, g = myGuess(s);
        const tries = num(g && g.tries, 0);
        let guess = "";
        if (cs.guess && s.counted) {
            if (mine) guess = `<div class="guess"><div class="g-note" style="margin:0">${s.guessedBy ? `${plural(s.guessedBy, "player")} guessed it${cs.actorPts ? ` (+${(teamOnce() && myTeam() ? s.paidGuesses : s.guessedBy) * cs.actorPts} pts for you)` : ""}.` : "No one has guessed it yet."}</div></div>`;
            else if (g && g.ok === true) guess = `<div class="guess"><span class="g-ok">✓ You guessed it!${state.noPts.has(s.key + "|" + me) ? " Your team already had it." : " +" + cs.guessPts}</span></div>`;
            else if (state.spectator) guess = open ? `<div class="guess"><div class="g-note" style="margin:0">Players are guessing this one in the app.</div></div>` : "";
            else if (tries >= GUESS_TRIES) guess = `<div class="guess"><div class="g-note" style="margin:0">Out of guesses. It was <b>${esc(t.name)}</b>.</div></div>`;
            else if (open && !shown) guess = `<div class="guess"><form data-guess="${esc(s.key)}"><input maxlength="80" placeholder="What are they acting out?" aria-label="Your guess" autocomplete="off"><button class="btn small teal" type="submit">Guess</button></form>
  <div class="g-note">${tries ? `Not quite. ${plural(GUESS_TRIES - tries, "try", "tries")} left.` : `${GUESS_TRIES} tries. ${teamGuessed(s) ? "Your team already guessed this one, so it won't add points." : `A right guess is worth ${cs.guessPts} pts.`}`}${mod ? ` <button type="button" class="linkbtn" data-reveal="${esc(s.key)}">Organizer: show the topic</button>` : ""}</div></div>`;
        }
        const caps = s.slots.map((p, i) => p && p.caption ? `<div><b>${i + 1}</b>${esc(p.caption)}</div>` : "").join("");
        return `<div class="post">
      <div class="hd">${avatar(s)}
<div class="who"><div class="nm">${esc(s.username)}${teamTag(s.uid)}</div><div class="sub">${shown ? `acted out <b>${esc(t.name)}</b>` : "What are they acting out?"} · ${ago(s.doneTs || s.last)}</div></div>
${s.complete ? (s.counted && !state.noPts.has(s.key) ? `<div class="plus">+${cs.setPts}</div>` : "") : `<span class="chip practice-chip">${s.filled} of ${cs.n}</span>`}
${mine ? `<button class="linkbtn danger-link rm" data-rmset="${esc(s.key)}">Delete</button>`
                : mod ? `<button class="linkbtn danger-link rm" data-rmset="${esc(s.key)}">Remove</button>` : ""}</div>
      <div class="set-ph" style="grid-template-columns:repeat(${Math.min(cs.n, 3)},1fr)">${s.slots.map((p, i) => p
            ? `<div class="ph" data-thumb="${esc(p.id)}" role="button" aria-label="See photo ${i + 1}"><span class="n">${i + 1}</span></div>`
            : `<div class="ph empty-slot"></div>`).join("")}</div>
      ${caps ? `<div class="caps">${caps}</div>` : ""}
      ${guess}
      ${state.confirmRm === s.key ? `<div class="confirm"><span>${mine ? "Delete your whole set? You'll lose any points it scored, and you can act this topic out again." : "Remove this set for everyone? The player loses any points it scored."}</span>
<button class="btn small danger" data-rmsetyes="${esc(s.key)}">${mine ? "Delete" : "Remove"}</button><button class="btn small ghost" data-rmno>Keep</button></div>` : ""}
    </div>`;
    }).join("")}</div>`;
    const setByKey = k => state.sets.find(s => s.key === k);
    $$("#tab-feed [data-thumb]").forEach(el => {
        loadThumb(el.dataset.thumb).then(u => { if (u) el.style.backgroundImage = `url(${u})`; });
        el.onclick = () => openPhoto(findPost(el.dataset.thumb));
    });
    $$("#tab-feed [data-rmset]").forEach(b => b.onclick = () => { state.confirmRm = b.dataset.rmset; renderFeed(); });
    $$("#tab-feed [data-rmno]").forEach(b => b.onclick = () => { state.confirmRm = null; renderFeed(); });
    $$("#tab-feed [data-rmsetyes]").forEach(b => b.onclick = () => removeSet(setByKey(b.dataset.rmsetyes)));
    $$("#tab-feed [data-reveal]").forEach(b => b.onclick = () => { state.revealed.add(state.gameId + "/" + b.dataset.reveal); render(); });
    $$("#tab-feed [data-guess]").forEach(f => f.onsubmit = e => {
        e.preventDefault();
        const s = setByKey(f.dataset.guess), inp = f.querySelector("input");
        if (s && inp.value.trim()) { f.querySelector("button").disabled = true; submitGuess(s, inp.value); }
    });
}
async function submitGuess(s, text) {
    const t = state.stopById[s.topicId], cs = chSet(), g = myGuess(s);
    const tries = num(g && g.tries, 0) + 1;
    if (!t || (g && g.ok === true) || tries > GUESS_TRIES) return;
    const ok = guessMatches(text, t), late = teamGuessed(s);
    try {
        await db.ref(`${envPath()}/guesses/${s.uid}/${s.topicId}/${uid()}`).set({ ok, tries, ts: TS(), username: state.profile.username });
        toast(ok ? `Yes! It was ${t.name}.${late ? " Your team already had it." : ` +${cs.guessPts} pts`}` : tries >= GUESS_TRIES ? `Not quite. It was ${t.name}.` : `Not quite. ${plural(GUESS_TRIES - tries, "try", "tries")} left.`, 3500);
    } catch (err) {
        toast(String(err.message || err).toLowerCase().includes("permission")
            ? "Firebase didn't allow that guess. The latest database.rules.json may not be published yet."
            : "Couldn't save your guess: " + err.message, 5000);
        renderFeed();
    }
}
async function removeSet(s) {
    if (!s) return;
    const e = envPath(), u = {}, mine = s.uid === uid();
    s.posts.forEach(p => { u[`${e}/posts/${p.id}`] = null; u[`${e}/thumbs/${p.id}`] = null; u[`${e}/photos/${p.id}`] = null; });
    try { await db.ref().update(u); state.confirmRm = null; toast(mine ? "Set deleted" : "Set removed"); render(); }
    catch (err) {
        toast(String(err.message || err).toLowerCase().includes("permission")
            ? "Firebase didn't allow that. The latest database.rules.json may not be published yet."
            : "Couldn't delete it: " + err.message, 5000);
    }
}
