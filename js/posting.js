// Photo Hunt: Posting a photo, code words and questions, and the account sheet.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ---------------- posting ----------------
function closeSheet() {
    $("#sheet").classList.add("hidden"); pending = null;
    if (sheetCleanup) { const f = sheetCleanup; sheetCleanup = null; f(); }
}
function openPost(s) {
    if (!s || (!isOpen() && !state.practice) || mustPickTeam(() => openPost(s))) return;
    if (state.practice && !practiceLeft()) { toast(`You've used all ${PRACTICE_MAX} practice posts. Delete one in the Feed, or exit practice mode.`, 4000); return; }
    const q = hasQ(s) ? s.q : null;
    pending = {
        stop: s, full: null, thumb: null, q,
        photoMode: q ? (s.photo === "optional" || s.photo === "none" ? s.photo : "required") : "required",
        answer: null, correct: null, tries: 0, step: q ? "question" : "photo",
        order: q && q.type === "match" ? shuffledIndexes(q.pairs.length) : null
    };
    renderPostSheet();
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
}
function shuffledIndexes(n) {
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (n > 1 && a.every((v, i) => v === i)) [a[0], a[1]] = [a[1], a[0]];   // never show the answers in order
    return a;
}
function postSheetHead(s) {
    const both = pending.q && pending.photoMode !== "none";
    const step = !both ? "" : pending.step === "question" ? "Step 1 of 2: answer the question"
        : `Step 2 of 2: ${pending.photoMode === "optional" ? "add a photo if you like" : "add your photo"}`;
    const photoStep = pending.step === "photo" && pending.photoMode !== "none";
    return `<div class="grab"></div>
    <h2>${esc(s.name)}</h2>
    <div class="hint" style="font-size:14px">${s.head != null ? s.head : `${s.task && pending.photoMode !== "none" ? `Challenge: <b style="color:var(--coral-dk)">${esc(s.task)}</b> · ` : ""}${teamHas(s.id) ? "your team already scored this stop" : `worth ${s.points} pts${teamAll() && s.head == null ? " once your whole team checks in" : ""}`}`}</div>
    ${step ? `<div class="step-pill">${step}</div>` : ""}
    ${state.practice ? `<div class="hint note-teal">Practice post: it stays on this phone, isn't scored, and no one else sees it.</div>` : ""}
    ${state.meta && state.meta.public && !state.practice && photoStep ? `<div class="hint note-gold">This hunt has a public page. Anyone with its link can see your photo, caption and username.</div>` : ""}`;
}
function renderPostSheet() {
    const s = pending.stop, q = pending.q, me = state.profile.username;
    if (pending.step === "question") {
        const checks = q.must && (q.type !== "short" || (q.accept || []).length);
        $("#sheetPanel").innerHTML = postSheetHead(s) + questionHTML(q) + `<div class="err" id="qErr"></div>
    <div class="stack"><button class="btn" id="qSubmit">${checks ? "Check answer" : "Submit answer"}</button><button class="btn ghost" id="cancelBtn">Cancel</button></div>`;
        $("#cancelBtn").onclick = closeSheet;
        $("#qSubmit").onclick = checkAnswer;
        return;
    }
    const done = pending.answer != null ? `<div class="answered">${pending.correct === true ? "✓ Correct!" : "✓ Answer saved."}${pending.photoMode === "optional" ? " Add a photo if you like, or finish now." : pending.photoMode === "required" ? " Now add your photo." : ""}</div>` : "";
    if (pending.photoMode === "none") {
        $("#sheetPanel").innerHTML = postSheetHead(s) + done + `<div class="err" id="postErr"></div>
    <div class="stack"><button class="btn" id="postBtn">Finish this stop</button><button class="btn ghost" id="cancelBtn">Cancel</button></div>`;
        $("#cancelBtn").onclick = closeSheet;
        $("#postBtn").onclick = submitPost;
        return;
    }
    const optional = pending.photoMode === "optional";
    const label = () => pending.full || !optional ? `Post as ${me}` : "Finish without a photo";
    $("#sheetPanel").innerHTML = postSheetHead(s) + done + `
    <input type="file" id="photoIn" accept="image/*" class="hidden">
    <label class="pick" id="pickBox" for="photoIn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg><span>${optional ? "Add a photo (optional)" : "Take or choose a photo"}</span></label>
    <img id="prev" class="preview hidden" alt="">
    <label class="field"><span>Caption</span><textarea id="capIn" rows="2" maxlength="${CAPTION_MAX}" placeholder="Say something…"></textarea></label>
    <div class="count"><span id="capN">0</span>/${CAPTION_MAX}</div>
    <div class="err" id="postErr"></div>
    <div class="stack"><button class="btn" id="postBtn" ${optional ? "" : "disabled"}>${esc(label())}</button>
    <button class="btn ghost" id="cancelBtn">Cancel</button></div>`;
    $("#cancelBtn").onclick = closeSheet;
    $("#capIn").oninput = e => $("#capN").textContent = e.target.value.length;
    $("#photoIn").onchange = async e => {
        const file = e.target.files && e.target.files[0]; if (!file) return;
        $("#postErr").textContent = ""; $("#postBtn").disabled = true; $("#postBtn").textContent = "Preparing photo…";
        try {
            const img = await loadImage(file);
            pending.full = shrink(img, 1280, 0.72, 550000) || shrink(img, 960, 0.6, 550000);
            pending.thumb = shrink(img, 400, 0.62, 75000) || shrink(img, 280, 0.55, 75000);
            if (!pending.full || !pending.thumb) { pending.full = pending.thumb = null; throw new Error("That photo couldn't be processed. Try another."); }
            $("#prev").src = pending.full; $("#prev").classList.remove("hidden");
            $("#pickBox span").textContent = "Change photo";
        } catch (err) { $("#postErr").textContent = err.message; }
        $("#postBtn").disabled = !pending.full && !optional;
        $("#postBtn").textContent = label();
    };
    $("#postBtn").onclick = submitPost;
}
function questionHTML(q) {
    let body = "";
    if (q.type === "mc") body = q.options.map((o, i) => `<label class="q-choice"><input type="radio" name="qa" value="${i}"> <span>${esc(o)}</span></label>`).join("");
    if (q.type === "tf") body = `<label class="q-choice"><input type="radio" name="qa" value="true"> <span>True</span></label><label class="q-choice"><input type="radio" name="qa" value="false"> <span>False</span></label>`;
    if (q.type === "match") body = `<div class="hint" style="margin:0 0 8px">Choose the match for each item.</div>` + q.pairs.map((pr, i) =>
        `<div class="q-match"><span>${esc(pr[0])}</span><select data-mi="${i}" aria-label="Match for ${esc(pr[0])}"><option value="">Choose…</option>${pending.order.map(j => `<option value="${j}">${esc(q.pairs[j][1])}</option>`).join("")}</select></div>`).join("");
    if (q.type === "short") body = `<textarea id="qShort" class="q-short" rows="3" maxlength="300" placeholder="Type your answer" aria-label="Your answer"></textarea>`;
    return `<div class="q-card"><div class="q-prompt">${esc(q.prompt)}</div>${body}</div>`;
}
function checkAnswer() {
    const q = pending.q, err = msg => { $("#qErr").textContent = msg; };
    let text = null, correct = null;
    if (q.type === "mc" || q.type === "tf") {
        const r = $('#sheetPanel input[name="qa"]:checked');
        if (!r) return err("Pick an answer.");
        if (q.type === "mc") { const i = +r.value; text = q.options[i]; correct = i === q.answer; }
        else { const v = r.value === "true"; text = v ? "True" : "False"; correct = v === !!q.answer; }
    }
    if (q.type === "match") {
        const sels = $$("#sheetPanel [data-mi]");
        if (sels.some(x => x.value === "")) return err("Choose a match for every item.");
        correct = sels.every(x => +x.value === +x.dataset.mi);
        text = sels.map(x => `${q.pairs[+x.dataset.mi][0]} → ${q.pairs[+x.value][1]}`).join("; ");
    }
    if (q.type === "short") {
        const v = $("#qShort").value.trim();
        if (!v) return err("Type an answer.");
        text = v;
        if (q.accept && q.accept.length) correct = q.accept.includes(normAnswer(v));
    }
    if (q.must && correct === false) {
        pending.tries++;
        return err(pending.tries >= 3 ? "Not quite. Look around the stop for clues, then try again." : "Not quite. Try again.");
    }
    pending.answer = text; pending.correct = correct; pending.step = "photo";
    renderPostSheet(); $("#sheetPanel").scrollTop = 0;
}
// Code word entry for stops that can be unlocked with a word posted at the location
function openCodeEntry(s) {
    if (!s) return;
    $("#sheetPanel").innerHTML = `<div class="grab"></div><h2>${esc(s.name)}</h2>
    <p class="hint" style="font-size:14px">Look for the code word posted at this stop and type it here. It unlocks the stop even when GPS can't find you indoors.</p>
    <form id="codeForm"><label class="field"><span>Code word</span><input id="codeIn" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"></label>
    <div class="err" id="codeErr"></div>
    <div class="stack"><button class="btn" type="submit">Unlock</button><button class="btn ghost" type="button" id="codeCancel">Cancel</button></div></form>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
    setTimeout(() => { const i = $("#codeIn"); if (i) i.focus(); }, 150);
    $("#codeCancel").onclick = closeSheet;
    $("#codeForm").onsubmit = e => {
        e.preventDefault();
        const typed = normAnswer($("#codeIn").value);
        if (typed && typed === normAnswer(s.code)) {
            state.codeOK.add(state.gameId + "/" + s.id);
            closeSheet(); toast("Unlocked!"); render(); openPost(s);
        } else $("#codeErr").textContent = "That isn't the code word for this stop. Check the spelling and try again.";
    };
}
function loadImage(file) {
    return new Promise((res, rej) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => res(img);
        img.onerror = () => rej(new Error("This phone can't read that file. Try a regular photo."));
        img.src = url;
    });
}
function shrink(img, max, q, limit) {
    const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * sc), h = Math.round(img.naturalHeight * sc);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(img, 0, 0, w, h);
    const out = c.toDataURL("image/jpeg", q);
    return out.length <= limit ? out : null;
}
// Posts still on their way to the database. Firebase keeps trying when the signal drops and doesn't
// report an error, so this is what stops the same post from being sent twice.
const sendingPosts = new Set();
const SLOW_SEND = 15000;   // after this long, tell the player the signal is weak
async function submitPost() {
    if (!pending) return;
    if (pending.q && pending.answer == null) return;
    if (pending.photoMode === "required" && !pending.full) return;
    const s = pending.stop, btn = $("#postBtn"), errEl = $("#postErr");
    const kind = pending.kind || "stops";
    errEl.textContent = "";
    const sendKey = [envPath(), s.id, kind === "charades" ? pending.seq : kind === "collect" ? pending.full : ""].join("/");
    if (sendingPosts.has(sendKey)) { errEl.textContent = "This post is still sending. Keep the app open and it will finish when your signal is stronger."; return; }
    if (kind !== "stops") {
        // Find as many and Picture Charades: post from anywhere, pinned where the player is
        if (!currentPos()) {
            errEl.textContent = state.gpsErr && /blocked/i.test(state.gpsErr)
                ? "This hunt pins every photo on the map, so it needs your location. Allow location for this site in your browser settings, then try again."
                : "Still finding your location, which this hunt uses to pin your photo on the map. Wait a moment and try again.";
            return;
        }
        if (kind === "collect" && maxFinds() && findsUsed() >= maxFinds()) { errEl.textContent = `${sharedLimit() ? "Your team has" : "You've"} reached the limit of ${maxFinds()} finds.`; return; }
        if (kind === "charades") {
            const st = myCharades();
            if (!st.topic || st.topic.id !== s.id) { errEl.textContent = "Your topic changed. Close this and check the Hunt tab."; return; }
            if (st.set && st.set.slots[pending.seq - 1]) { errEl.textContent = `You've already posted photo ${pending.seq}.`; return; }
        }
    } else if (state.myFound.has(s.id)) { errEl.textContent = "You've already posted here."; return; }
    else if (!inRange(s) && !state.sim && !gpsFresh()) {
        refreshGps();
        errEl.textContent = state.gpsErr || "Checking your location again. Wait a moment, then try again.";
        return;
    } else if (!inRange(s)) {
        errEl.textContent = unlockMode(s) === "code"
            ? `You need to be within ${fmtRadius(stopRadius(s))} of ${s.name}, or enter its code word.`
            : `You need to be within ${fmtRadius(stopRadius(s))} of ${s.name} to post. Move a little closer and try again.`;
        return;
    }
    const capEl = $("#capIn");
    const caption = capEl ? capEl.value.trim().slice(0, CAPTION_MAX) : "";
    const extra = {};
    if (pending.answer != null) extra.answer = String(pending.answer).slice(0, 300);
    if (pending.correct != null) extra.correct = pending.correct;
    if (!pending.full) extra.noPhoto = true;
    if (kind === "charades") extra.seq = pending.seq;
    const here = currentPos();
    if (!here) extra.noGps = true;   // honor-system or code-word stop with no GPS fix: placed at the stop
    const spot = here || { lat: s.lat, lng: s.lng, acc: 0 };
    if (state.practice) {
        if (state.practicePosts.some(x => x.locId === s.id)) { errEl.textContent = "You already made a practice post here. Try another stop."; return; }
        if (!practiceLeft()) { errEl.textContent = `You've used all ${PRACTICE_MAX} practice posts. Delete one in the Feed, or exit practice mode.`; return; }
        const post = {
            id: "practice-" + Date.now().toString(36), practice: true, uid: uid(), username: state.profile.username,
            locId: s.id, caption, lat: +spot.lat.toFixed(6), lng: +spot.lng.toFixed(6), ts: Date.now(), full: pending.full, ...extra
        };
        if (pending.thumb) thumbCache.set(state.gameId + "/" + post.id, Promise.resolve(pending.thumb));
        state.practicePosts.unshift(post);
        closeSheet(); render();
        const left = practiceLeft();
        toast(left ? `Practice post added! ${left} left. See it in the Feed and on the Map.` : "Practice post added! That was your last one. When you're ready, exit practice mode and play for real.", 4000);
        return;
    }
    const me = uid(), e = envPath();
    const restore = pending.full ? `Post as ${state.profile.username}` : pending.photoMode === "none" ? "Finish this stop" : "Finish without a photo";
    const job = pending, gid = state.gameId, closeBtn = $("#cancelBtn");
    btn.disabled = true; btn.textContent = pending.full ? "Uploading…" : "Saving…";
    if (closeBtn) closeBtn.textContent = "Close";   // the post can't be called back once it's sending
    const id = db.ref(e + "/posts").push().key;
    const updates = {};
    updates[`${e}/posts/${id}`] = {
        uid: me, username: state.profile.username, locId: s.id, caption,
        lat: +spot.lat.toFixed(6), lng: +spot.lng.toFixed(6), acc: Math.round(spot.acc || 0), ts: TS(), ...extra
    };
    if (kind === "stops") updates[`${e}/claims/${me}/${s.id}`] = id;
    if (pending.full) {
        updates[`${e}/thumbs/${id}`] = pending.thumb;
        updates[`${e}/photos/${id}`] = pending.full;
    }
    const thumb = pending.thumb, seqNow = pending.seq;
    const slow = setTimeout(() => {
        const msg = "Weak signal. Your post is still sending. Keep the app open and it will finish when the signal is stronger.";
        if (pending === job) errEl.textContent = msg; else toast(msg, 6000);
    }, SLOW_SEND);
    sendingPosts.add(sendKey);
    try {
        try { await db.ref().update(updates); }
        catch (err) {
            // After a dropped connection the same post can be sent twice and the repeat refused. If it's there, it saved.
            const saved = await db.ref(`${e}/posts/${id}`).once("value").then(x => x.exists()).catch(() => false);
            if (!saved) throw err;
        }
        if (thumb) thumbCache.set(gid + "/" + id, Promise.resolve(thumb));
        if (pending === job) closeSheet();
        if (state.gameId !== gid) { toast("Your post was saved."); return; }
        const late = teamOnce() && (state.noPts.has(id) || state.noPts.has(me + "|" + s.id));
        if (kind === "collect") toast(late ? "Posted. Your team had already reached its limit." : `+${s.points} points! Keep looking.`);
        else if (kind === "charades") {
            const n = chSet().n, st = state.sets.find(x => x.uid === me && x.topicId === s.id);
            const have = st ? st.filled : 0;
            toast(have >= n ? (late ? "Set finished! Your team already scored this topic." : `Set finished! +${s.points} points`) : `Photo ${seqNow} of ${n} saved`, 3000);
        }
        else toast(teamAll() ? checkInToast(s) : late ? `Posted at ${s.name}. Your team already scored this stop.` : `+${s.points} points at ${s.name}!`);
    } catch (err) {
        const msg = String(err.message || err).toLowerCase().includes("permission")
            ? "That post was refused. You may have already posted here, or the hunt may be closed."
            : "Saving failed. Check your signal and try again.";
        if (pending !== job) { toast(msg, 6000); return; }   // they closed the sheet while it was sending
        errEl.textContent = msg;
        btn.disabled = false; btn.textContent = restore;
        if (closeBtn) closeBtn.textContent = "Cancel";
    } finally { clearTimeout(slow); sendingPosts.delete(sendKey); }
}

// ---------------- account sheet ----------------
function openAccount() {
    $("#sheetPanel").innerHTML = `<div class="grab"></div>
    <h2>${esc(state.profile.username)}</h2>
    <div class="hint" style="font-size:14px">${esc(state.user.email || "")}</div>
    ${myTeam() ? `<div style="margin-top:8px">${teamChip(myTeam())}</div>` : ""}
    <div class="stats" style="margin:16px 0">
      <div class="stat" style="background:#fff;border:1px solid var(--line)"><div class="n">${state.myPts}</div><div class="l" style="color:var(--muted)">${ptsLabel()}</div></div>
      <div class="stat" style="background:#fff;border:1px solid var(--line)"><div class="n">${gameKind() === "collect" ? findsUsed() : gameKind() === "charades" ? state.mySets : state.myFound.size}</div><div class="l" style="color:var(--muted)">${gameKind() === "collect" ? (sharedLimit() ? "Team finds" : "Finds") : gameKind() === "charades" ? "Sets done" : "Stops found"}</div></div>
    </div>
    <div class="stack">
      <button class="btn ghost" id="acSwitch">Switch hunt</button>
      ${state.isOrg ? '<button class="btn ghost" id="acOrg">Organizer tools</button>' : ""}
      ${DEMO ? '<button class="btn ghost" id="acReset">Reset the demo</button>' : ""}
      <button class="btn ghost" id="outBtn">Sign out</button>
    </div>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
    $("#acSwitch").onclick = () => { closeSheet(); showPicker(); };
    if ($("#acOrg")) $("#acOrg").onclick = () => { closeSheet(); openOrg(); };
    if ($("#acReset")) $("#acReset").onclick = () => { try { localStorage.removeItem(DEMO_KEY); localStorage.removeItem(LAST_KEY); } catch { } location.reload(); };
    $("#outBtn").onclick = () => { closeSheet(); auth.signOut(); };
}
