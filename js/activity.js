// Photo Hunt: Export activity: turns a hunt's photos into a follow-up lesson, on paper or on a device.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Wording for each grade level. Edit the text here to change what students see.
// ============================================================================
const ACT_BANDS = {
    elem: {
        label: "Elementary", photos: 12, groups: 3, evidence: 2, lines: 2, times: ["15 to 20", "10", "15"],
        sort: "Look closely at every photo. Put photos that go together in a group. Give each group a name.",
        why: "These photos go together because…",
        map: "Look at the map. What do you notice?",
        ask: "Good questions help us learn more. Write two questions about the photos.",
        starters: ["Why did", "Who", "How did", "I wonder"],
        questions: ["My first question", "My second question"],
        claim: "Answer the big question. Use photos to show how you know.",
        claimLabel: "My answer", evLabel: "This photo helps me because…", extras: [],
        tips: ["Do one photo together first. Ask students what they see, what they think and what they wonder.",
            "Students who aren't writing yet can draw, or tell a partner who writes it down.",
            "If three groups are too many, start with two."]
    },
    middle: {
        label: "Middle school", photos: 16, groups: 3, evidence: 3, lines: 2, times: ["15", "10", "20"],
        sort: "Sort the photos into groups that show a pattern or theme. Name each group and explain what its photos share.",
        why: "What do these photos have in common?",
        map: "Look at the map. Where do the photos cluster, and what might explain it?",
        ask: "Use the patterns you found to ask questions. Avoid questions with a yes or no answer.",
        starters: ["Why", "How did", "What if", "Who decided"],
        questions: ["A question about something you can see in the photos", "A question that starts with why or how", "A question you could research"],
        claim: "Answer the big question with a claim, then back it up with photos.",
        claimLabel: "My claim", evLabel: "How does this photo support your claim?",
        extras: ["Explain how your evidence fits together to support your claim."],
        tips: ["Have two groups compare their sorts. The same photos can support different themes, and both can be right.",
            "Ask students to mark their strongest question and say why they chose it.",
            "If students only describe a photo, ask: so how does that support your claim?"]
    },
    high: {
        label: "High school", photos: 20, groups: 4, evidence: 3, lines: 3, times: ["15", "10 to 15", "25"],
        sort: "Sort the photos into categories that reveal a pattern. Name each category and state the rule you used to decide what belongs.",
        why: "What rule decides what belongs here?",
        map: "Read the map as evidence. What does the location of these photos suggest that the photos alone don't?",
        ask: "Turn the patterns you found into questions worth investigating.",
        starters: ["To what extent", "Why", "How might", "Who benefits when"],
        questions: ["A question about why things are this way", "A question about whose point of view is shown", "The question most worth investigating, and where you would look for answers"],
        claim: "Make a claim that answers the big question and that someone could reasonably disagree with. Support it with evidence.",
        claimLabel: "Claim", evLabel: "What does this photo show, and how does it support your claim?",
        extras: ["What might someone who disagrees say? How would you respond?"],
        tips: ["Ask groups to sort a second time with a new rule. What does the new rule reveal that the first one hid?",
            "Remind students that each photo was also a choice: someone decided where to stand and what to include.",
            "Use the counterargument as a short partner debate before students write."]
    },
    college: {
        label: "College", photos: 24, groups: 4, evidence: 3, lines: 3, times: ["15 to 20", "15", "30"],
        sort: "Code the photos into categories. Name each category, define its criteria and note any photo that resists the scheme.",
        why: "Criteria for this category, including any hard cases",
        map: "Analyze the spatial pattern. What might explain it, and what does the scale of the map hide?",
        ask: "Move from pattern to inquiry. Develop a question you could pursue with further sources.",
        starters: ["To what extent", "Under what conditions", "How does", "Whose interests"],
        questions: ["What puzzles you in this set of photos?", "How did the way these photos were made (who, where, why) shape what they show?", "A researchable question that grows out of your categories", "The sources you would need to answer it"],
        claim: "Advance an interpretive claim that answers the big question. Treat the photos as evidence with limits.",
        claimLabel: "Claim", evLabel: "Interpret this photo as evidence for your claim",
        extras: ["What is the strongest alternative reading of these photos, and why is yours more convincing?", "What are the limits of this evidence?"],
        tips: ["Have groups swap category schemes and code a few photos with the other group's criteria. Discuss where they disagree.",
            "Discuss how the hunt itself shaped the evidence: who chose the stops, the challenges and the time limit?",
            "For preservice teachers, finish by adapting the activity for the grade they'll teach."]
    }
};
// Asked at the end of the sort, by type of hunt
const ACT_MISSING = {
    stops: {
        elem: "Who or what do we not see in these photos?",
        middle: "What is missing? Think about people, places and stories you didn't see.",
        high: "What patterns do you see in who and what these places present? Whose stories are left out?",
        college: "What does this set of places make visible, and what does it leave out? Consider who chose the stops as well as who built or preserved the places."
    },
    collect: {
        elem: "What did we not find? Why do you think that is?",
        middle: "What might we have missed? Think about where and when we looked.",
        high: "How did where, when and how we looked shape what we found?",
        college: "Treat the photos as a sample. What biases shaped it, and what can't it tell you?"
    },
    charades: {
        elem: "What parts of the stories are hard to see in the photos?",
        middle: "What got left out when a whole story became a few photos?",
        high: "What did the actors choose to show, and what did they leave out? How does that change the story?",
        college: "What interpretive choices turned each topic into a few frames, and what do those choices leave out?"
    }
};
// Suggested big questions, by type of hunt
const ACT_QUESTIONS = {
    stops: {
        elem: ["What do these places tell us about our community?", "Why do people save special places?", "What makes a place important?"],
        middle: ["What story does this place tell about its past?", "What do these places have in common, and why does it matter?", "Who gets remembered here, and how?"],
        high: ["Whose stories do these places tell, and whose do they leave out?", "What does this community choose to remember, and why?", "How does a place shape the people who live there?"],
        college: ["How do these sites construct public memory, and whose interests does that serve?", "What does the landscape reveal about power and belonging?", "What should a community preserve, and who should decide?"]
    },
    collect: {
        elem: ["What did we find out about the place we explored?", "Where do we find these things, and why there?"],
        middle: ["What patterns can we find in where these things turn up?", "What do our photos tell us about this place?"],
        high: ["What does what we found reveal about this place?", "What best explains the patterns in our photos?"],
        college: ["What can this collection support a claim about, and what can't it?", "What processes best explain the distribution we documented?"]
    },
    charades: {
        elem: ["How can pictures tell a story?", "What makes a story easy to understand without words?"],
        middle: ["How do we show the most important part of a story in only a few pictures?", "What do these stories have in common?"],
        high: ["How do images shape the way we remember a story or an event?", "What makes a visual account of the past trustworthy?"],
        college: ["How do visual conventions shape what counts as the story?", "What is gained and lost when a narrative becomes a few images?"]
    }
};
const ACT_MAX = 40, ACT_MIN = 3, ACT_Q_MAX = 300;
const ACTIVITY = params.get("activity");   // student view: ?activity=long-random-id, no sign-in needed
const activityLink = aid => location.href.split(/[?#]/)[0] + (params.has("demo") ? "?demo&" : "?") + "activity=" + encodeURIComponent(aid);
const actBand = b => ACT_BANDS[b] || ACT_BANDS.middle;
const actMissing = a => (ACT_MISSING[a.kind] || ACT_MISSING.stops)[ACT_BANDS[a.band] ? a.band : "middle"];
const actLetter = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + i % 26);
const actImg = s => /^data:image\/jpeg[;,]/.test(s || "") ? s : "";
// 120 bits of randomness: a link that can't be guessed
const activityId = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");

// ============================================================================
// Organizer: build an activity
// ============================================================================
let act = null;   // the activity being built
async function openActivityBuilder(gid) {
    const m = state.gamesMeta[gid]; if (!m) return;
    const b = act = { gid, meta: m, kind: kindOf(m), type: "photos", places: new Set(), routesOn: null, roster: {}, band: "middle", mode: "paper", question: "", posts: [], on: new Set(), caps: {}, touched: false,
        show: 24, opts: { captions: true, names: false, answers: false, about: false, map: kindOf(m) === "stops" }, links: {}, images: new Map() };
    show("screen-act");
    $("#actBody").innerHTML = `<div class="empty small">Loading the hunt…</div>`; $("#actBar").classList.add("hidden");
    try {
        const [stops, posts, links, roster] = await Promise.all([
            db.ref("gameStops/" + gid).once("value"), db.ref(envPath(gid) + "/posts").once("value"),
            db.ref("gameActivities/" + gid).once("value").catch(() => null),   // refused until the newest rules are published
            teamMode(m) ? db.ref(envPath(gid) + "/roster").once("value").catch(() => null) : null
        ]);
        if (act !== b) return;
        b.stops = stops.val() || {}; b.links = (links && links.val()) || {}; b.roster = (roster && roster.val()) || {};
        const n = chSet(m).n;
        b.posts = Object.entries(posts.val() || {}).map(([id, p]) => ({ ...p, id })).filter(p => b.stops[p.locId])
            .sort((x, y) => num(x.ts, 0) - num(y.ts, 0));
        b.posts.forEach(p => {
            p.label = b.stops[p.locId].name + (b.kind === "charades" && p.seq ? ` (photo ${p.seq} of ${n})` : "");
            b.caps[p.id] = p.caption || "";
        });
        if (b.posts.length < ACT_MIN && b.kind === "stops") b.type = "where";   // map activities work before anyone has played
        b.question = actSuggestions(b)[0];
        actPick(); geoPick(b); renderActivityBuilder();
    } catch (err) {
        console.error("Export activity:", err);
        if (act === b) $("#actBody").innerHTML = `<div class="empty small">The hunt didn't load. Check your connection, go back and try again.</div>`;
    }
}
// Chooses a starting set of photos, spread evenly over the hunt's stops, things or topics
function actPick() {
    const b = act, by = new Map(); b.on = new Set();
    b.posts.filter(p => !p.noPhoto).forEach(p => { const k = b.kind === "charades" ? p.uid + "|" + p.locId : p.locId; if (!by.has(k)) by.set(k, []); by.get(k).push(p.id); });
    const lists = [...by.values()], max = actBand(b.band).photos;
    if (b.kind === "charades") {   // whole sets, so each story stays together
        for (const l of lists) if (b.on.size + l.length <= max) l.forEach(id => b.on.add(id));
        return;
    }
    for (let i = 0; b.on.size < max && lists.some(l => l[i]); i++) for (const l of lists) if (l[i] && b.on.size < max) b.on.add(l[i]);
}
function renderActivityBuilder() {
    const b = act, body = $("#actBody"), shots = b.posts.filter(p => !p.noPhoto).length;
    const geo = isGeo(b), few = (!geo || b.kind === "collect") && b.posts.length < ACT_MIN, types = Object.entries(ACT_TYPES).filter(([, t]) => t.kinds.includes(b.kind));
    const typePick = types.length < 2 ? "" : `<div class="sect">Type of activity</div><div class="kind-pick act-types">${types.map(([k, t]) => `<button type="button" data-type="${k}" class="${b.type === k ? "on" : ""}" aria-pressed="${b.type === k}"><b>${t.label}</b><small>${t.blurb}</small></button>`).join("")}</div>
      ${b.kind === "collect" ? `<p class="hint act-under">Best route and Site a new stop need set stops, so they're only for scavenger hunts.</p>` : ""}`;
    const wireTypes = () => $$("#actBody [data-type]").forEach(x => x.onclick = () => {
        const was = actSuggestions(b); b.type = x.dataset.type;
        if (!b.question.trim() || was.includes(b.question.trim())) b.question = actSuggestions(b)[0];
        geoPick(b); b.placesTouched = false; b.routesOn = null; redrawKeeping(`[data-type="${b.type}"]`);
    });
    $("#actBar").classList.toggle("hidden", few);
    if (few) {
        body.innerHTML = `<h2 class="act-h">Export activity</h2>${actLinksHTML()}${typePick}<div class="empty small">This hunt has ${plural(b.posts.length, "post")} so far. This activity needs at least ${ACT_MIN}, so come back once people have played.</div>`;
        wireActLinks(); wireTypes(); return;
    }
    const sugg = actSuggestions(b), hasAnswers = b.posts.some(p => p.answer);
    const seg = (key, items) => `<div class="seg act-seg" role="group">${items.map(([v, l]) => `<button type="button" data-${key}="${v}" class="${b[key] === v ? "on" : ""}" aria-pressed="${b[key] === v}">${l}</button>`).join("")}</div>`;
    const check = (k, html) => `<label class="check"><input type="checkbox" data-opt="${k}" ${b.opts[k] ? "checked" : ""}><span>${html}</span></label>`;
    body.innerHTML = `<h2 class="act-h">Export activity</h2>
    <p class="hint act-intro">Turn <b>${esc(nameText(b.meta))}</b> into a follow-up lesson.${b.kind === "charades" ? " Picture Charades photos aren't tied to a place, so the map activities are only for other hunts." : ""}</p>
    ${actLinksHTML()}${typePick}
    <div class="sect">Grade level</div>${seg("band", Object.entries(ACT_BANDS).map(([k, v]) => [k, v.label]))}
    <p class="hint act-under">This sets the wording and how much support students get.</p>
    <div class="sect">Students work on</div>${seg("mode", [["paper", "Paper"], ["device", "A device"]])}
    <p class="hint act-under">${b.mode === "paper" ? `Makes a teacher guide${geo ? "" : ", a map and photo cards to share,"} and pages for students to write on.`
            : "Makes a link students open on a phone, tablet or computer. They don't sign in. Their work saves only on their own device, and they hand it in as a PDF or copied text."}</p>
    <div class="sect">Big question</div><div class="card">
      <label class="field" style="margin:0"><span>The question students answer at the end</span><textarea id="actQ" rows="2" maxlength="${ACT_Q_MAX}">${esc(b.question)}</textarea></label>
      <div class="act-sugg"><span class="hint">Or use one of these:</span>${sugg.map((q, i) => `<button type="button" data-sq="${i}">${esc(q)}</button>`).join("")}</div></div>
    ${geo ? geoOptionsHTML(b) : `<div class="sect">What to include</div><div class="card act-opts">
      ${check("captions", "<b>Captions.</b> You can edit them under each photo below.")}
      ${check("map", b.kind === "stops" ? "<b>Map</b> of the stops in the photos." : "<b>Map</b> of where the photos were taken, to the nearest 100 meters or so. Leave it off if students took photos at home.")}
      ${hasAnswers ? check("answers", "<b>Answers</b> to the stops' questions. Players can't see each other's answers in the hunt.") : ""}
      ${check("names", "<b>Usernames.</b> Leave this off to keep the photos anonymous.")}</div>
    ${b.kind === "charades" && b.meta.status !== "closed" && chSet(b.meta).guess ? `<div class="hint note-gold">The activity shows every topic, so use it after everyone has finished guessing.</div>` : ""}
    <div class="sect-row"><div class="sect">Photos</div><span class="hint" id="actCount" style="margin:0"></span></div>
    <p class="hint act-under">Tap a photo to add it or leave it out. ${shots ? "Look for faces, names or anything else you don't want to share." : "This hunt's posts have no photos."}</p>
    <div class="act-pick" id="actPick"></div>
    ${b.posts.length > b.show ? `<button type="button" class="btn ghost" id="actMore">Show more photos</button>` : ""}`}`;
    $$("#actBody [data-band]").forEach(x => x.onclick = () => {
        const was = actSuggestions(b); b.band = x.dataset.band;
        if (!b.question.trim() || was.includes(b.question.trim())) b.question = actSuggestions(b)[0];
        if (!b.touched) { actPick(); b.order = null; }
        if (!b.placesTouched) { geoPick(b); b.routesOn = null; }
        renderActivityBuilder();
    });
    $$("#actBody [data-mode]").forEach(x => x.onclick = () => { b.mode = x.dataset.mode; renderActivityBuilder(); });
    $$("#actBody [data-opt]").forEach(x => x.onchange = () => { b.opts[x.dataset.opt] = x.checked; if (x.dataset.opt === "captions") drawActPick(); if (geo && x.dataset.opt === "names") redrawKeeping('[data-opt="names"]'); });
    $$("#actBody [data-sq]").forEach(x => x.onclick = () => { b.question = sugg[+x.dataset.sq]; $("#actQ").value = b.question; });
    $("#actQ").oninput = e => { b.question = e.target.value; };
    if ($("#actMore")) $("#actMore").onclick = () => { b.show += 24; $("#actMore").classList.toggle("hidden", b.posts.length <= b.show); drawActPick(); };
    $("#actErr").textContent = "";
    $("#actGo").textContent = b.mode === "paper" ? "See the pages to print" : "Make the student link";
    $("#actTry").classList.toggle("hidden", b.mode === "paper");
    $("#actGo").onclick = () => b.mode === "paper" ? actPaper() : actPublish();
    $("#actTry").onclick = actPreview;
    wireActLinks(); wireTypes(); if (geo) wireGeoOptions(b); else drawActPick();
}
function drawActPick() {
    const b = act;
    // chosen photos first, so a teacher checks everything students will see
    if (!b.order) b.order = b.posts.map(p => p.id).sort((x, y) => b.on.has(y) - b.on.has(x));
    const byId = Object.fromEntries(b.posts.map(p => [p.id, p]));
    $("#actPick").innerHTML = b.order.slice(0, b.show).map(id => {
        const p = byId[id], on = b.on.has(id);
        return `<div class="act-ph ${on ? "on" : ""}"><button type="button" data-ap="${esc(id)}" aria-pressed="${on}" aria-label="${esc(p.label)}">
          ${p.noPhoto ? `<span class="act-noimg">No photo<br><small>Answered the question</small></span>` : `<span class="act-img" data-at="${esc(id)}"></span>`}<i>${on ? "✓" : ""}</i></button>
          <small>${esc(p.label)}</small>${b.opts.captions && on ? `<input data-ac="${esc(id)}" maxlength="${CAPTION_MAX}" value="${esc(b.caps[id])}" placeholder="No caption" aria-label="Caption for ${esc(p.label)}">` : ""}</div>`;
    }).join("");
    const count = () => { $("#actCount").textContent = `${b.on.size} chosen`; }; count();
    $$("#actPick [data-at]").forEach(el => actThumb(b.gid, el.dataset.at).then(u => { if (u) el.style.backgroundImage = `url(${u})`; }));
    $$("#actPick [data-ac]").forEach(el => el.oninput = () => { b.caps[el.dataset.ac] = el.value; });
    $$("#actPick [data-ap]").forEach(el => el.onclick = () => {
        const id = el.dataset.ap;
        if (!b.on.has(id) && b.on.size >= ACT_MAX) { toast(`An activity can hold up to ${ACT_MAX} photos. Take one out first.`, 3500); return; }
        b.on.has(id) ? b.on.delete(id) : b.on.add(id); b.touched = true; drawActPick();
        const again = $(`#actPick [data-ap="${CSS.escape(id)}"]`); if (again) again.focus({ preventScroll: true });
    });
}
function actThumb(gid, pid) {   // shares the cache used by the feed and map
    const key = gid + "/" + pid;
    if (!thumbCache.has(key)) thumbCache.set(key, db.ref(`${envPath(gid)}/thumbs/${pid}`).once("value").then(s => s.val()).catch(() => null));
    return thumbCache.get(key);
}
// A copy of the photo sharp enough to print on a card, but smaller than the original
async function actPhoto(b, pid) {
    if (b.images.has(pid)) return b.images.get(pid);
    let src = null;
    try { src = (await db.ref(`${envPath(b.gid)}/photos/${pid}`).once("value")).val(); } catch { }
    if (!src) src = await actThumb(b.gid, pid);
    if (!actImg(src)) return "";
    const img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    const out = img ? shrink(img, 800, 0.7, 200000) || shrink(img, 560, 0.6, 200000) || "" : "";
    if (out) b.images.set(pid, out);
    return out;
}
// Checks the choices and gathers everything the activity shows. Returns null if something needs fixing.
async function actCollect() {
    const b = act, err = $("#actErr"); err.textContent = "";
    if (isGeo(b)) return geoCollect(b);
    const chosen = b.posts.filter(p => b.on.has(p.id));
    if (!b.question.trim()) { err.textContent = "Add a big question."; return null; }
    if (chosen.length < ACT_MIN) { err.textContent = `Choose at least ${ACT_MIN} photos.`; return null; }
    const btns = ["#actGo", "#actTry"].map($), label = btns[0].textContent, items = [];
    btns.forEach(x => x.disabled = true);
    try {
        const places = [...new Set(chosen.map(p => p.locId))].sort((x, y) => num(b.stops[x].order, 0) - num(b.stops[y].order, 0));
        let missed = 0;
        for (const [i, p] of chosen.entries()) {
            btns[0].textContent = `Preparing photo ${i + 1} of ${chosen.length}…`;
            const img = p.noPhoto ? "" : await actPhoto(b, p.id);
            if (act !== b || screen !== "screen-act") return null;
            if (!p.noPhoto && !img) missed++;
            const s = b.stops[p.locId], stop = b.kind === "stops", round = v => +v.toFixed(3);
            items.push(clean({
                label: p.label, img: img || undefined,
                caption: b.opts.captions ? String(b.caps[p.id] || "").trim() || undefined : undefined,
                answer: b.opts.answers ? p.answer : undefined, by: b.opts.names ? p.username : undefined,
                key: b.opts.map && stop ? actLetter(places.indexOf(p.locId)) : undefined,
                lat: b.opts.map ? (stop ? s.lat : typeof p.lat === "number" ? round(p.lat) : undefined) : undefined,
                lng: b.opts.map ? (stop ? s.lng : typeof p.lng === "number" ? round(p.lng) : undefined) : undefined
            }));
        }
        if (missed) { err.textContent = `${plural(missed, "photo")} didn't load. Check your connection and try again, or leave ${missed === 1 ? "it" : "them"} out.`; return null; }
        return { game: b.gid, kind: b.kind, type: "photos", title: nameText(b.meta).slice(0, 80), band: b.band, question: b.question.trim(), map: b.opts.map, items };
    } finally { btns.forEach(x => x.disabled = false); btns[0].textContent = label; }
}
async function actPaper() {
    const a = await actCollect(); if (!a) return;
    openPaper({ title: "Pages to print", parts: paperParts(a), back: () => show("screen-act") });
}
async function actPreview() {
    const a = await actCollect(); if (!a) return;
    openStudent(null, a, () => show("screen-act"));
}
async function actPublish() {
    const b = act, a = await actCollect(); if (!a) return;
    const aid = activityId(), btn = $("#actGo"); btn.disabled = true; btn.textContent = "Saving…";
    const info = { type: actType(a), band: a.band, question: a.question, count: a.items.length, created: TS() };
    try {
        await db.ref().update({ ["activities/" + aid]: { ...a, created: TS() }, [`gameActivities/${b.gid}/${aid}`]: info });
        b.links[aid] = { ...info, created: Date.now() };
        if (act !== b) return;
        renderActivityBuilder(); $("#actBody").parentElement.scrollTop = 0;
        btn.disabled = false;
        toast(await copyText(activityLink(aid)) ? "The student link is ready and copied" : "The student link is ready at the top of this page", 3500);
    } catch (err) {
        $("#actErr").textContent = String(err.message || err).toLowerCase().includes("permission")
            ? "Firebase refused to save the activity. Publish the latest database.rules.json, then try again. The paper version works without it."
            : "Couldn't save the activity: " + err.message;
    }
    btn.disabled = false; btn.textContent = "Make the student link";
}
function actLinksHTML() {
    const list = Object.entries(act.links).sort((x, y) => num(y[1].created, 0) - num(x[1].created, 0));
    return !list.length ? "" : `<div class="sect">Student links</div><p class="hint act-under">Anyone with a link can open the activity, including any photos in it, without signing in. Turn a link off when the class is done. That also deletes its copy of the photos. Deleting a post from the hunt doesn't remove it from a link you've already made.${DEMO ? " <b>In this demo, links work only in this browser. Tap Open to try one.</b>" : ""}</p>
    ${list.map(([aid, l]) => `<div class="row-card act-link"><b>${esc(l.question)}</b><div class="hint">${ACT_TYPES[actType(l)].label} · ${esc(actBand(l.band).label)} · ${plural(num(l.count, 0), isGeo(l) ? "place" : "photo")} · ${new Date(num(l.created, Date.now())).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</div>
      <div class="rc-link" id="alink-${esc(aid)}">${esc(activityLink(aid))}</div>
      ${act.confirmOff === aid ? `<p class="hint">Students will no longer be able to open this activity.</p><div class="btn-row"><button class="btn small danger" data-aoffyes="${esc(aid)}">Turn off link</button><button class="btn small ghost" data-aoffno>Keep it</button></div>`
            : `<div class="btn-row"><button class="btn small teal" data-acopy="${esc(aid)}">Copy link</button><button class="btn small ghost" data-aopen="${esc(aid)}">Open</button><button class="btn small ghost" data-aguide="${esc(aid)}">Teacher guide</button><button class="btn small ghost" data-aoff="${esc(aid)}">Turn off</button></div>`}</div>`).join("")}`;
}
function wireActLinks() {
    const b = act;
    $$("#actBody [data-acopy]").forEach(x => x.onclick = async () => {
        if (await copyText(activityLink(x.dataset.acopy))) { toast("Link copied"); return; }
        const r = document.createRange(); r.selectNodeContents($("#alink-" + x.dataset.acopy));
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast("The link is selected. Copy it from there.");
    });
    const openLink = (aid, then) => async () => {
        try {
            const a = (await db.ref("activities/" + aid).once("value")).val();
            if (a) then({ ...a, items: toArr(a.items).filter(Boolean) }); else toast("That activity is no longer there.");
        } catch { toast("The activity didn't load. Check your connection and try again.", 4000); }
    };
    $$("#actBody [data-aopen]").forEach(x => x.onclick = openLink(x.dataset.aopen, a => openStudent(null, a, () => show("screen-act"))));
    $$("#actBody [data-aguide]").forEach(x => x.onclick = openLink(x.dataset.aguide, a => openPaper({ title: "Teacher guide", back: () => show("screen-act"), parts: [{ html: `<div class="paper">${isGeo(a) ? geoGuide(a, true) : photoGuide(a, true)}</div>` }] })));
    $$("#actBody [data-aoff]").forEach(x => x.onclick = () => { b.confirmOff = x.dataset.aoff; renderActivityBuilder(); });
    $$("#actBody [data-aoffno]").forEach(x => x.onclick = () => { b.confirmOff = null; renderActivityBuilder(); });
    $$("#actBody [data-aoffyes]").forEach(x => x.onclick = async () => {
        const aid = x.dataset.aoffyes;
        try {
            await db.ref().update({ ["activities/" + aid]: null, [`gameActivities/${b.gid}/${aid}`]: null });
            delete b.links[aid]; b.confirmOff = null; renderActivityBuilder(); toast("Link turned off");
        } catch (err) { toast("Couldn't turn it off: " + err.message, 4000); }
    });
}
// When a hunt is deleted, its student links go too
async function activityDeletes(gid) {
    let list = {};
    try { list = (await db.ref("gameActivities/" + gid).once("value")).val() || {}; } catch { return {}; }
    if (!Object.keys(list).length) return {};
    return Object.fromEntries([["gameActivities/" + gid, null], ...Object.keys(list).map(aid => ["activities/" + aid, null])]);
}

// ============================================================================
// Map drawn as a picture, so it prints and needs no zooming
// ============================================================================
function actPoints(a) {   // one point per stop (lettered), or per photo (numbered)
    const by = new Map();
    a.items.forEach((it, i) => {
        if (typeof it.lat !== "number" || typeof it.lng !== "number") return;
        const label = it.key || String(i + 1);
        if (!by.has(label)) by.set(label, { label, name: it.label, lat: it.lat, lng: it.lng, photos: [] });
        by.get(label).photos.push(i + 1);
    });
    return [...by.values()].sort((x, y) => x.label.length - y.label.length || (x.label < y.label ? -1 : 1));
}
function actMapSVG(points, W = 680, H = 380, { lines = [], pad = 55 } = {}) {
    const px = (p, z) => { const s = 256 * 2 ** z, r = Math.sin(p.lat * Math.PI / 180); return { x: (p.lng + 180) / 360 * s, y: (0.5 - Math.log((1 + r) / (1 - r)) / (4 * Math.PI)) * s }; };
    let z = 16;
    const span = k => { const v = points.map(p => px(p, z)[k]); return [Math.min(...v), Math.max(...v)]; };
    while (z > 1 && (span("x")[1] - span("x")[0] > W - 2 * pad || span("y")[1] - span("y")[0] > H - 2 * pad + 10)) z--;
    const [x0, x1] = span("x"), [y0, y1] = span("y"), left = Math.round((x0 + x1 - W) / 2), top = Math.round((y0 + y1 - H) / 2);
    let tiles = "";
    if (SHOW_TILES) for (let tx = Math.floor(left / 256); tx * 256 < left + W; tx++) for (let ty = Math.floor(top / 256); ty * 256 < top + H; ty++) {
        const n = 2 ** z; if (ty < 0 || ty >= n) continue;
        const url = u => esc(u.replace("{z}", z).replace("{x}", ((tx % n) + n) % n).replace("{y}", ty));
        tiles += `<image href="${url(TILE_URL)}" data-alt="${url(STREET_ALT_URL)}" x="${tx * 256 - left}" y="${ty * 256 - top}" width="256.5" height="256.5"/>`;
    }
    // Each place gets a dot where it is and a label. Labels that would overlap are pushed apart and tied to their dots with a line.
    const at = points.map((p, i) => { const q = px(p, z), x = q.x - left, y = q.y - top; return { p, x, y, lx: x + Math.cos(i * 2.4), ly: y + Math.sin(i * 2.4) }; });
    for (let n = 0; n < 300; n++) {
        let moved = false;
        at.forEach((a, i) => at.slice(i + 1).forEach(b => {
            const dx = b.lx - a.lx, dy = b.ly - a.ly, d = Math.hypot(dx, dy) || 0.01, gap = (30 - d) / 2;
            if (gap <= 0.1) return;
            moved = true; a.lx -= dx / d * gap; a.ly -= dy / d * gap; b.lx += dx / d * gap; b.ly += dy / d * gap;
        }));
        at.forEach(a => { a.lx = Math.min(W - 18, Math.max(18, a.lx)); a.ly = Math.min(H - 18, Math.max(18, a.ly)); });
        if (!moved) break;
    }
    const f = v => v.toFixed(1), far = a => Math.hypot(a.lx - a.x, a.ly - a.y) > 4;
    const paths = lines.map(l => `<path d="M${l.map(p => { const q = px(p, z); return f(q.x - left) + " " + f(q.y - top); }).join("L")}" fill="none" stroke="#1f8a84" stroke-width="4" stroke-linejoin="round"/>`).join("");
    const pins = at.filter(far).map(a => `<path d="M${f(a.x)} ${f(a.y)}L${f(a.lx)} ${f(a.ly)}" stroke="#1d2235" stroke-width="1.5"/><circle cx="${f(a.x)}" cy="${f(a.y)}" r="4" fill="#e2553b" stroke="#fff"/>`).join("") +
        at.map(a => `<circle cx="${f(a.lx)}" cy="${f(a.ly)}" r="13" fill="${a.p.fill || "#1d2235"}" stroke="#fff" stroke-width="2"/><text x="${f(a.lx)}" y="${f(a.ly + 5)}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${esc(a.p.label)}</text>`).join("");
    const near = at.map(a => at.filter(b => Math.hypot(a.x - b.x, a.y - b.y) < 30).map(b => b.p)).sort((x, y) => y.length - x.length)[0];
    const lat = points.reduce((s, p) => s + p.lat, 0) / points.length, mPer = 156543.03 * Math.cos(lat * Math.PI / 180) / 2 ** z;
    const bars = [[30.48, "100 ft"], [76.2, "250 ft"], [152.4, "500 ft"], [304.8, "1,000 ft"], [804.67, "½ mile"], [1609.34, "1 mile"], [3218.7, "2 miles"], [8046.7, "5 miles"], [16093, "10 miles"], [40234, "25 miles"], [80467, "50 miles"], [160934, "100 miles"], [804670, "500 miles"], [1609340, "1,000 miles"]];
    const [bm, bl] = bars.filter(x => x[0] / mPer <= 150).pop() || bars[0], bw = bm / mPer;
    const svg = `<svg class="act-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the places in the photos" font-family="Inter, system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#eef1ea"/>${tiles}
      <g><rect x="10" y="${H - 38}" width="${(bw + 20).toFixed(1)}" height="30" rx="5" fill="#fff" opacity=".9"/><path d="M20 ${H - 20}v5h${bw.toFixed(1)}v-5" fill="none" stroke="#1d2235" stroke-width="2"/><text x="20" y="${H - 24}" font-size="11" font-weight="600" fill="#1d2235">${bl}</text></g>
      <g transform="translate(${W - 26} 30)"><circle r="17" fill="#fff" opacity=".9"/><path d="M0 -13l5 11h-10z" fill="#1d2235"/><text y="11" text-anchor="middle" font-size="11" font-weight="700" fill="#1d2235">N</text></g>${paths}${pins}</svg>`;
    return { svg, crowd: near.length > 2 ? near : null };
}
function actMapHTML(a) {
    const pts = actPoints(a); if (!a.map || !pts.length) return "";
    const main = actMapSVG(pts), far = p => p.some(q => distM(q, p[0]) > 25);
    // A close-up of the most crowded spot, when the pins there can be told apart
    const close = main.crowd && main.crowd.length < pts.length && far(main.crowd) ? actMapSVG(main.crowd, 680, 300).svg : "";
    const lettered = a.items.some(it => it.key);
    return `<figure class="act-maps">${main.svg}${close ? `<figcaption>Close-up of ${esc(main.crowd.map(p => p.label).join(", "))}</figcaption>${close}` : ""}
      ${SHOW_TILES ? `<small class="act-attr">Map © OpenStreetMap contributors</small>` : ""}</figure>
      ${lettered ? `<ul class="act-key">${pts.map(p => `<li><b>${esc(p.label)}</b> ${esc(p.name)} <span>(${p.photos.length === 1 ? "photo" : "photos"} ${p.photos.join(", ")})</span></li>`).join("")}</ul>` : `<p class="act-note">The numbers match the photos.</p>`}`;
}
// Map squares that don't load are tried from the app's backup map, then left blank
function watchTiles(root) {
    root.querySelectorAll(".act-map image").forEach(el => el.addEventListener("error", () => {
        if (el.dataset.alt) { const u = el.dataset.alt; delete el.dataset.alt; el.setAttribute("href", u); } else el.remove();
    }));
}

// ============================================================================
// Paper: a preview on screen that prints as it looks
// ============================================================================
function openPaper({ title, parts, back }) {
    const from = () => { document.body.classList.remove("act-print"); back(); };
    show("screen-paper"); document.body.classList.add("act-print");
    $("#paperTitle").textContent = title; $("#paperBack").onclick = from;
    $("#paperParts").innerHTML = parts.length < 2 ? "" : parts.map((p, i) => `<label class="check"><input type="checkbox" data-part="${i}" ${p.off ? "" : "checked"}><span><b>${p.name}</b> <small>${p.note}</small></span></label>`).join("");
    $("#paperBody").innerHTML = parts.map((p, i) => `<div class="part ${p.off ? "hidden" : ""}" data-pt="${i}">${p.html}</div>`).join("");
    $("#screen-paper .scroll").scrollTop = 0;
    watchTiles($("#paperBody"));
    const none = () => { $("#paperPrint").disabled = !$$("#paperBody .part:not(.hidden)").length; };
    $$("#paperParts [data-part]").forEach(x => x.onchange = () => { $(`#paperBody [data-pt="${x.dataset.part}"]`).classList.toggle("hidden", !x.checked); none(); });
    none();
    // shrink the pages to fit a phone; printing ignores this
    $("#paperBody").style.zoom = Math.min(1, $("#paperBody").parentElement.clientWidth / 818);
    $("#paperPrint").onclick = () => window.print();
}
const paperLines = n => `<div class="lines">${"<i></i>".repeat(n)}</div>`;
const actCardText = it => `${it.caption ? `<p>“${esc(it.caption)}”</p>` : ""}${it.answer ? `<p><b>Answer:</b> ${esc(it.answer)}</p>` : ""}${it.by ? `<small>Photo by ${esc(it.by)}</small>` : ""}`;
function photoGuide(a, device) {
    const B = actBand(a.band), map = a.map && actPoints(a).length;
    const steps = [
        ["Find patterns", `${device ? "Students" : `Give each group of 3 or 4 students one set of photo cards${map ? " and the map" : ""}. They`} sort the ${device ? "photos" : "cards"} into ${B.groups} groups, name each one and explain it. Then they discuss what's missing.`],
        ["Ask questions", "Students turn the patterns into questions. Share a few aloud and keep a class list you can return to."],
        ["Make a claim", `Students answer the big question on their own, using ${B.evidence} photos as evidence.`]
    ];
    return `<section class="pg">${pgHead(a, "Teacher guide · " + B.label)}
      <h1>${esc(a.question)}</h1>
      <p>Students use ${plural(a.items.length, "photo")} from the hunt as evidence. They find patterns, ask questions, then make a claim.</p>
      ${device ? `<h2>Before you start</h2><p>Share the student link. Work saves on each student's own device, so they should finish and hand it in on the device they started with.</p>` : `<h2>What to print</h2><ul><li>One copy of this guide</li><li>One photo set for each group: ${map ? "the map and " : ""}the photo cards, cut apart</li><li>One set of student pages for each student</li></ul>`}
      <h2>Steps</h2><ol>${steps.map(([t, d], i) => `<li><b>${t}</b> (${B.times[i]} minutes)<br>${d}</li>`).join("")}</ol>
      <h2>Tips</h2><ul>${B.tips.map(t => `<li>${t}</li>`).join("")}</ul>
      <h2>What to look for</h2><ul><li>Each group has a clear reason, and its photos fit that reason.</li><li>Questions go beyond yes or no and grow out of the photos.</li><li>The claim answers the big question.</li><li>Students explain what each photo shows instead of only naming it.</li></ul>
      <p class="pg-foot">These photos came from people who played the hunt. Check with them, or their families, before sharing the photos outside your class.</p></section>`;
}
function paperParts(a) {
    if (isGeo(a)) return geoPaperParts(a);
    const B = actBand(a.band), map = actMapHTML(a), head = sub => `<header class="pg-head"><b>${esc(a.title)}</b><span>${sub}</span></header>`;
    const chunk = (l, n) => l.length ? [l.slice(0, n), ...chunk(l.slice(n), n)] : [];
    const guide = photoGuide(a);
    const cards = (map ? `<section class="pg">${head("Map")}<h1>Where the photos ${a.kind === "stops" ? "are from" : "were taken"}</h1>${map}</section>` : "") +
        chunk(a.items.map((it, i) => ({ ...it, n: i + 1 })), 6).map(six => `<section class="pg pg-cards">${six.map(it => `<div class="pcard"><div class="pc-img">${actImg(it.img) ? `<img src="${actImg(it.img)}" alt="">` : `<span>Question stop</span>`}</div>
          <div class="pc-txt"><b class="pc-n">${it.n}</b><div><strong>${it.key ? esc(it.key) + ". " : ""}${esc(it.label)}</strong>${actCardText(it)}</div></div></div>`).join("")}</section>`).join("");
    const nameRow = `<div class="pg-name"><span>Name</span><i></i><span>Date</span><i></i></div>`;
    const student = `<section class="pg">${head("Student pages")}${nameRow}<div class="pg-q"><small>Big question</small>${esc(a.question)}</div>
        <h2>1. Find patterns</h2><p>${B.sort}</p>
        <table class="pg-sort"><thead><tr><th>Group name</th><th>Photo numbers</th><th>${B.why}</th></tr></thead><tbody>${"<tr><td></td><td></td><td></td></tr>".repeat(B.groups)}</tbody></table>
        ${map ? `<p class="ask">${B.map}</p>${paperLines(2)}` : ""}<p class="ask">${actMissing(a)}</p>${paperLines(2)}</section>
      <section class="pg">${head("Student pages")}<h2>2. Ask questions</h2><p>${B.ask}</p><p class="act-note">Ways to start: ${B.starters.map(s => s + "…").join(" &nbsp; ")}</p>
        ${B.questions.map(q => `<p class="ask">${q}</p>${paperLines(3)}`).join("")}</section>
      <section class="pg">${head("Student pages")}<div class="pg-q"><small>Big question</small>${esc(a.question)}</div><h2>3. Make a claim</h2><p>${B.claim}</p>
        <p class="ask">${B.claimLabel}</p>${paperLines(B.lines)}
        ${Array.from({ length: B.evidence }, (_, i) => `<p class="ask">Evidence ${i + 1}: photo number <u></u></p><p class="act-note">${B.evLabel}</p>${paperLines(2)}`).join("")}
        ${B.extras.map(x => `<p class="ask">${x}</p>${paperLines(2)}`).join("")}</section>`;
    return [
        { name: "Teacher guide", note: "1 copy", html: guide },
        { name: map ? "Map and photo cards" : "Photo cards", note: "1 set per group of students", html: cards },
        { name: "Student pages", note: "1 set per student", html: student }
    ].map(p => ({ ...p, html: `<div class="paper band-${esc(a.band)}">${p.html}</div>` }));
}

// ============================================================================
// Device: the page students open from the link
// ============================================================================
let work = null;   // { a, key, data }
async function bootActivity() {
    document.title = "Activity";
    show("screen-do"); $("#doBack").classList.add("hidden");
    const say = t => { $("#doBody").innerHTML = `<div class="empty">${t}</div>`; };
    say("Loading the activity…");
    if (!/^[a-z0-9]{20,40}$/.test(ACTIVITY)) { say("This link isn't complete. Ask your teacher for the link again."); return; }
    try {
        const a = (await readWithRetry("activities/" + ACTIVITY, 3)).val();
        if (!a) { say("This activity isn't available anymore. Ask your teacher for a new link."); return; }
        document.title = a.title + " activity";
        openStudent(ACTIVITY, a, null);
    } catch { say("The activity didn't load. Check your connection, then reload the page."); }
}
function blankWork(a) {
    if (isGeo(a)) return blankGeo(a);
    const B = actBand(a.band), fill = (n, f) => Array.from({ length: n }, f);
    return { name: "", groups: fill(B.groups, () => ({ name: "", why: "" })), sort: {}, map: "", missing: "", q: B.questions.map(() => ""), claim: "", ev: fill(B.evidence, () => ({ i: "", why: "" })), extra: B.extras.map(() => "") };
}
// key is null in the organizer's preview, where nothing is saved
function openStudent(key, a, back) {
    a = { ...a, items: toArr(a.items).filter(Boolean) };
    let data = blankWork(a);
    if (key) try {
        const old = JSON.parse(readLS("photohunt-work-" + key) || "null");
        if (old && typeof old === "object") data = { ...data, ...old };
    } catch { }
    work = { a, key, data, back };
    show("screen-do"); $("#doBack").classList.toggle("hidden", !back);
    $("#doBack").onclick = () => { closeSheet(); clearGeoMaps(); if (back) back(); };
    renderStudent(); $("#screen-do .scroll").scrollTop = 0;
}
function saveWork() {
    if (!work.key) return;
    let ok = true;
    try { localStorage.setItem("photohunt-work-" + work.key, JSON.stringify(work.data)); } catch { ok = false; }
    const el = $("#doSaved"); if (el) el.textContent = ok ? "Saved on this device" : "This browser can't save your work. Finish it before you close the page.";
}
const workGet = path => path.split(".").reduce((o, k) => o == null ? o : o[k], work.data);
function workSet(path, v) { const ks = path.split("."), last = ks.pop(); ks.reduce((o, k) => o[k], work.data)[last] = v; saveWork(); }
const ansBox = (path, label, rows = 2) => `<label class="field"><span>${label}</span><textarea data-w="${path}" rows="${rows}" maxlength="3000">${esc(workGet(path))}</textarea></label>`;
function renderStudent() {
    clearGeoMaps();
    const { a, data: d, key } = work, B = actBand(a.band), geo = isGeo(a), map = geo ? "" : actMapHTML(a), rows = B.lines + 1;
    $("#doBody").innerHTML = `<div class="do">
    <h1 class="do-title">${esc(a.title)}</h1>
    <div class="do-q"><small>Big question</small>${esc(a.question)}</div>
    <label class="field"><span>Your name or group</span><input data-w="name" maxlength="80" autocomplete="off" value="${esc(d.name)}"></label>
    <p class="hint do-saved" id="doSaved" role="status">${key ? "Your work saves on this device as you go." : "This is a preview. What you type here isn't saved."}</p>
    ${geo ? geoStudentHTML(a) : `<section class="card"><h2>1. Find patterns</h2><p>${B.sort}</p><p class="hint">Tap a photo to look closely and choose its group.</p><div id="doSort"></div>
      ${map ? `<div class="do-map">${map}</div>${ansBox("map", B.map, rows)}` : ""}${ansBox("missing", actMissing(a), rows)}</section>
    <section class="card"><h2>2. Ask questions</h2><p>${B.ask}</p>
      <div class="act-sugg"><span class="hint">Tap a word to start your question:</span>${B.starters.map((s, i) => `<button type="button" data-st="${i}">${s}…</button>`).join("")}</div>
      ${B.questions.map((q, i) => ansBox("q." + i, q)).join("")}</section>
    <section class="card"><h2>3. Make a claim</h2><div class="do-q small"><small>Big question</small>${esc(a.question)}</div><p>${B.claim}</p>
      ${ansBox("claim", B.claimLabel, rows)}
      ${d.ev.map((e, i) => `<div class="do-ev"><div class="ev-pic" data-evp="${i}"></div><div><label class="field"><span>Evidence ${i + 1}</span><select data-ev="${i}"><option value="">Choose a photo…</option>${a.items.map((it, n) => `<option value="${n}" ${String(e.i) === String(n) ? "selected" : ""}>${n + 1}. ${esc(it.label)}</option>`).join("")}</select></label>${ansBox(`ev.${i}.why`, B.evLabel)}</div></div>`).join("")}
      ${B.extras.map((x, i) => ansBox("extra." + i, x, rows)).join("")}</section>`}
    <section class="card"><h2>Hand it in</h2><p>Print your work or save it as a PDF, or copy it and paste it where your teacher asked.</p>
      <div class="stack"><button type="button" class="btn" id="doPrint">Print or save as PDF</button><button type="button" class="btn ghost" id="doCopy">Copy my work</button></div>
      ${key ? `<div id="doOver"></div>` : ""}</section></div>`;
    let lastQ = null;
    $$("#doBody [data-w]").forEach(el => {
        el.oninput = () => workSet(el.dataset.w, el.value);
        if (el.dataset.w.startsWith("q.")) el.onfocus = () => { lastQ = el; };
    });
    $$("#doBody [data-st]").forEach(b => b.onclick = () => {
        const boxes = $$('#doBody [data-w^="q."]'), el = lastQ && !lastQ.value.trim() ? lastQ : boxes.find(x => !x.value.trim());
        if (!el) { toast("All of your question boxes have writing in them."); return; }
        el.value = B.starters[+b.dataset.st] + " "; workSet(el.dataset.w, el.value); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    });
    const evPic = i => { const it = a.items[d.ev[i].i === "" ? -1 : +d.ev[i].i], el = $(`#doBody [data-evp="${i}"]`); el.innerHTML = it && actImg(it.img) ? `<img src="${actImg(it.img)}" alt="">` : ""; };
    $$("#doBody [data-ev]").forEach(el => { evPic(+el.dataset.ev); el.onchange = () => { workSet(`ev.${el.dataset.ev}.i`, el.value); evPic(+el.dataset.ev); }; });
    $("#doPrint").onclick = () => openPaper({ title: "Your work", parts: [{ html: workPaper() }], back: () => show("screen-do") });
    $("#doCopy").onclick = async () => toast(await copyText(workText()) ? "Copied. Paste it where your teacher asked." : "This browser blocked copying. Use Print or save as PDF instead.", 4000);
    if (geo) wireGeoStudent(a); else renderSort();
    watchTiles($("#doBody")); renderStartOver(false);
}
function renderStartOver(sure) {
    const el = $("#doOver"); if (!el) return;
    el.innerHTML = sure ? `<p><b>Erase everything you wrote?</b> Hand in your work first.</p><div class="btn-row"><button type="button" class="btn small danger" id="ovYes">Erase it</button><button type="button" class="btn small ghost" id="ovNo">Keep it</button></div>`
        : `<p class="hint">On a shared device? After you hand in your work, <button type="button" class="linkbtn danger-link" id="ovAsk">erase it from this device</button></p>`;
    if ($("#ovAsk")) $("#ovAsk").onclick = () => renderStartOver(true);
    if ($("#ovNo")) $("#ovNo").onclick = () => renderStartOver(false);
    if ($("#ovYes")) $("#ovYes").onclick = () => {
        try { localStorage.removeItem("photohunt-work-" + work.key); } catch { }
        work.data = blankWork(work.a); renderStudent(); $("#screen-do .scroll").scrollTop = 0; toast("Erased. You're starting fresh.");
    };
}
const groupName = g => work.data.groups[g].name.trim() || "Group " + (g + 1);
const inGroup = g => work.a.items.map((_, i) => i).filter(i => work.data.sort[i] === g);
const unsorted = () => work.a.items.map((_, i) => i).filter(i => typeof work.data.sort[i] !== "number");
function renderSort() {
    const { a } = work, B = actBand(a.band), left = unsorted();
    const pic = i => { const it = a.items[i]; return `<button type="button" class="do-ph" data-look="${i}" aria-label="Photo ${i + 1}: ${esc(it.label)}">${actImg(it.img) ? `<img src="${actImg(it.img)}" alt="">` : `<span class="act-noimg">${esc(it.answer || it.label)}</span>`}<b>${i + 1}</b></button>`; };
    $("#doSort").innerHTML = `<div class="do-tray"><div class="do-left">${left.length ? `${plural(left.length, "photo")} to sort` : "✓ Every photo is in a group"}</div><div class="do-grid">${left.map(pic).join("")}</div></div>
      ${work.data.groups.map((g, n) => `<div class="do-group"><label class="field"><span>Name of group ${n + 1}</span><input data-g="${n}" maxlength="60" autocomplete="off" value="${esc(g.name)}"></label>
        <div class="do-grid">${inGroup(n).map(pic).join("") || `<p class="hint">No photos yet</p>`}</div>
        <label class="field"><span>${B.why}</span><textarea data-gw="${n}" rows="2" maxlength="1500">${esc(g.why)}</textarea></label></div>`).join("")}`;
    $$("#doSort [data-g]").forEach(el => el.oninput = () => workSet(`groups.${el.dataset.g}.name`, el.value));
    $$("#doSort [data-gw]").forEach(el => el.oninput = () => workSet(`groups.${el.dataset.gw}.why`, el.value));
    $$("#doSort [data-look]").forEach(el => el.onclick = () => lookAt(+el.dataset.look));
}
// A close look at one photo, with buttons to put it in a group. Sorting moves on to the next unsorted photo.
function lookAt(i) {
    const it = work.a.items[i], cur = work.data.sort[i], had = typeof cur === "number";
    $("#sheetPanel").innerHTML = `<div class="grab"></div><h2>${i + 1}. ${esc(it.label)}</h2>
      ${actImg(it.img) ? `<img class="look" src="${actImg(it.img)}" alt="Photo ${i + 1}">` : ""}<div class="look-t">${actCardText(it)}</div>
      <p class="hint" style="font-size:14px">${had ? "Move it to:" : "Which group does it belong in?"}</p>
      <div class="stack">${work.data.groups.map((_, g) => `<button type="button" class="btn ${cur === g ? "teal" : "ghost"}" data-put="${g}">${cur === g ? "✓ " : ""}${esc(groupName(g))}</button>`).join("")}
      ${had ? `<button type="button" class="linkbtn" data-put="">Take it out of the group</button>` : ""}<button type="button" class="linkbtn" id="lookDone">Close</button></div>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
    $("#lookDone").onclick = closeSheet;
    $$("#sheetPanel [data-put]").forEach(b => b.onclick = () => {
        if (b.dataset.put === "") delete work.data.sort[i]; else work.data.sort[i] = +b.dataset.put;
        saveWork(); renderSort();
        const left = unsorted(), next = left.find(x => x > i);
        if (!had && left.length) lookAt(next === undefined ? left[0] : next); else closeSheet();
    });
}
// The finished work, as a list of [heading, text, photos, picture] used for both the printout and the copied text
function workRows() {
    if (isGeo(work.a)) return geoWorkRows();
    const { a, data: d } = work, B = actBand(a.band), nums = l => l.map(i => i + 1).join(", "), out = [["1. Find patterns"]];
    d.groups.forEach((g, n) => out.push([`${groupName(n)} (${inGroup(n).length ? "photos " + nums(inGroup(n)) : "no photos"})`, g.why, inGroup(n)]));
    if (unsorted().length) out.push(["Not sorted", "Photos " + nums(unsorted())]);
    if (a.map) out.push([B.map, d.map]);
    out.push([actMissing(a), d.missing], ["2. Ask questions"]);
    B.questions.forEach((q, i) => out.push([q, d.q[i]]));
    out.push(["3. Make a claim"], [B.claimLabel, d.claim]);
    d.ev.forEach((e, i) => { const it = e.i === "" ? null : a.items[+e.i]; out.push([`Evidence ${i + 1}${it ? `: photo ${+e.i + 1}, ${it.label}` : ""}`, e.why, it ? [+e.i] : []]); });
    B.extras.forEach((x, i) => out.push([x, d.extra[i]]));
    return out;
}
const workText = () => [work.a.title, "Big question: " + work.a.question, "Name: " + work.data.name, ""].concat(workRows().map(r => r.length === 1 ? "\n" + r[0].toUpperCase() : `${r[0]}\n${String(r[1] || "").trim() || "(blank)"}\n`)).join("\n");
function workPaper() {
    const { a, data: d } = work;
    return `<div class="paper"><section class="pg"><header class="pg-head"><b>${esc(a.title)}</b><span>${esc(d.name)}</span></header><div class="pg-q"><small>Big question</small>${esc(a.question)}</div>
      ${workRows().map(r => r.length === 1 ? `<h2>${r[0]}</h2>` : `<div class="wk"><p class="ask">${esc(r[0])}</p>${r[2] && r[2].length ? `<div class="wk-ph">${r[2].map(i => actImg(a.items[i].img) ? `<span><img src="${actImg(a.items[i].img)}" alt=""><b>${i + 1}</b></span>` : "").join("")}</div>` : ""}<p class="wk-t">${esc(String(r[1] || "").trim() || "(blank)")}</p>${r[3] || ""}</div>`).join("")}</section></div>`;
}
