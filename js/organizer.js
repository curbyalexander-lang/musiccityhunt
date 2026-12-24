// Photo Hunt: Organizer tools: hunt list, hunt editor and stop editor.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Organizer tools
// ============================================================================
function wireOrg() {
    $("#pickOrg").onclick = openOrg;
    $("#pickOut").onclick = () => auth.signOut();
    $("#orgBack").onclick = () => { if (state.gameId && state.meta) { show("screen-main"); setTab(state.tab); } else showPicker(); };
    $("#editBack").onclick = () => { state.draft = null; openOrg(); };
    $("#editSave").onclick = saveEditor;
    $("#actBack").onclick = () => { act = null; openOrg(); };
}
function openOrg() { show("screen-org"); renderOrg(); }
function renderOrg() {
    const body = $("#orgBody");
    if (!state.isOrg) {
        body.innerHTML = `<div class="empty small">Only organizers can make hunts. Ask the app owner to add the email you sign in with.</div>`;
        return;
    }
    const games = Object.entries(state.gamesMeta).map(([id, m]) => ({ ...m, id }))
        .filter(g => state.isOwner || g.owner === uid())
        .sort((a, b) => num(b.created, 0) - num(a.created, 0));
    let html = `<div class="org-head"><div><h2>Your hunts</h2><p class="hint">${state.isOwner ? "As the owner, you can manage every hunt." : "You can manage the hunts you created."}</p></div>
    <button class="btn small" id="orgNew">+ New hunt</button></div>`;
    if (state.isOwner && !state.gamesMeta[DEFAULT_GAME.id]) html += `<div class="card soft">
      <h3>${nameHTML(DEFAULT_GAME.meta.name1, DEFAULT_GAME.meta.name2)}</h3>
      <p>Add the Nashville hunt with its ${DEFAULT_GAME.stops.length} stops, ready to edit.</p>
      <button class="btn small teal" id="orgImport">Add this hunt</button></div>`;
    html += games.length ? games.map(g => `<div class="row-card">
      <div class="rc-top"><div class="rc-name">${nameHTML(g.name1, g.name2)}</div>
<span class="chip kind">${KINDS[kindOf(g)].label}</span>
${teamMode(g) ? '<span class="chip kind">Teams</span>' : ""}
<span class="chip ${g.status === "closed" ? "closed" : "open"}">${g.status === "closed" ? "Closed" : "Open"}</span></div>
      <div class="rc-link" id="link-${esc(g.id)}">${esc(gameLink(g.id))}</div>
      ${g.public ? `<div class="rc-link" style="margin-top:-8px"><b>Public page:</b> ${esc(watchLink(g.id))}</div>` : ""}
      ${g.locked || g.hidden ? `<div class="rc-link" style="margin-top:-8px">${g.locked ? `<b>🔒 Join code:</b> <span data-jcode="${esc(g.id)}">…</span>` : ""}${g.locked && g.hidden ? " · " : ""}${g.hidden ? "<b>Hidden</b> from the hunt list" : ""}</div>` : ""}
      <div class="btn-row">
<button class="btn small" data-edit="${esc(g.id)}">Edit</button>
<button class="btn small ghost" data-dup="${esc(g.id)}">Duplicate</button>
<button class="btn small ghost" data-copy="${esc(g.id)}">Copy link</button>
<button class="btn small ghost" data-toggle="${esc(g.id)}">${g.status === "closed" ? "Reopen" : "Close"}</button>
${teamMode(g) ? `<button class="btn small teal" data-teams="${esc(g.id)}">Teams</button>` : ""}
<button class="btn small ghost" data-play="${esc(g.id)}">Play</button>
<button class="btn small ghost" data-act="${esc(g.id)}">Export activity</button>
${g.public ? `<button class="btn small teal" data-share="${esc(g.id)}">Copy public link</button>` : ""}
      </div></div>`).join("")
        : `<div class="empty small">No hunts yet. Tap <b>New hunt</b> to make one.</div>`;
    if (state.isOwner) {
        const orgs = Object.entries(state.organizers).map(([k, v]) => ({ k, email: (v && v.email) || k.replace(/,/g, ".") }))
            .sort((a, b) => a.email.localeCompare(b.email));
        html += `<div class="sect" style="margin-top:28px">Organizers</div>
      <p class="hint" style="margin:0 2px 8px">Organizers can make hunts and manage the ones they made. Add them by the email they sign in with.</p>
      <div class="card" style="padding:6px 14px 12px">
${orgs.length ? orgs.map(o => `<div class="org-row"><span>${esc(o.email)}</span><button class="linkbtn danger-link" data-unorg="${esc(o.k)}">Remove</button></div>`).join("")
                : `<p class="hint" style="margin:10px 0 4px">No other organizers yet.</p>`}
<form class="add-row" id="orgAddForm"><input id="orgEmail" type="email" placeholder="colleague@tcu.edu" aria-label="Organizer email"><button class="btn small teal" type="submit">Add</button></form>
<div class="err" id="orgErr" style="margin:0;min-height:0"></div>
      </div>`;
    }
    body.innerHTML = html;
    $("#orgNew").onclick = () => openEditor(null);
    if ($("#orgImport")) $("#orgImport").onclick = importDefault;
    $$("#orgBody [data-edit]").forEach(b => b.onclick = () => openEditor(b.dataset.edit));
    $$("#orgBody [data-dup]").forEach(b => b.onclick = () => openEditor(b.dataset.dup, true));
    $$("#orgBody [data-teams]").forEach(b => b.onclick = () => openTeamManager(b.dataset.teams));
    $$("#orgBody [data-act]").forEach(b => b.onclick = () => openActivityBuilder(b.dataset.act));
    $$("#orgBody [data-play]").forEach(b => b.onclick = () => openGame(b.dataset.play));
    $$("#orgBody [data-jcode]").forEach(el => db.ref("gameCodes/" + el.dataset.jcode).once("value")
        .then(c => { el.textContent = c.val() || "not set (edit the hunt to set one)"; }).catch(() => { el.textContent = "couldn't load"; }));
    $$("#orgBody [data-share]").forEach(b => b.onclick = () => shareHunt(b.dataset.share));
    $$("#orgBody [data-copy]").forEach(b => b.onclick = async () => {
        const link = gameLink(b.dataset.copy);
        if (await copyText(link)) { toast("Link copied"); return; }
        const el = $("#link-" + CSS.escape(b.dataset.copy));
        const r = document.createRange(); r.selectNodeContents(el);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        toast("The link is selected. Copy it from there.");
    });
    $$("#orgBody [data-toggle]").forEach(b => b.onclick = async () => {
        const id = b.dataset.toggle, m = state.gamesMeta[id];
        const next = m.status === "closed" ? "open" : "closed";
        try { await db.ref("gameMeta/" + id).update({ status: next, updated: TS() }); toast(next === "open" ? "Hunt reopened" : "Hunt closed. Players can look but not post."); }
        catch (err) { toast("Couldn't change it: " + err.message, 4000); }
    });
    $$("#orgBody [data-unorg]").forEach(b => b.onclick = async () => {
        try { await db.ref("organizers/" + b.dataset.unorg).set(null); toast("Organizer removed"); }
        catch (err) { toast("Couldn't remove: " + err.message, 4000); }
    });
    if ($("#orgAddForm")) $("#orgAddForm").onsubmit = async e => {
        e.preventDefault();
        const email = $("#orgEmail").value.trim().toLowerCase();
        $("#orgErr").textContent = "";
        if (!/^\S+@\S+\.\S+$/.test(email)) { $("#orgErr").textContent = "Type a full email address."; return; }
        try { await db.ref("organizers/" + emailKey(email)).set({ email, added: TS() }); toast("Added " + email); }
        catch (err) { $("#orgErr").textContent = "Couldn't add: " + err.message; }
    };
}
async function importDefault() {
    const d = DEFAULT_GAME, stops = {};
    d.stops.forEach((s, i) => { const { id, ...rest } = s; stops[id] = clean({ ...rest, order: i }); });
    try {
        await db.ref().update({ ["gameMeta/" + d.id]: { ...d.meta, owner: uid(), created: TS(), updated: TS() }, ["gameStops/" + d.id]: stops });
        toast("Added " + nameText(d.meta));
    } catch (err) { toast("Couldn't add it: " + err.message, 4000); }
}

// ---------------- hunt editor ----------------
// A link name not used by any hunt yet: "nashville-2027" -> "nashville-2027-2", "-3", ...
function freeLinkName(base) {
    const root = slugify(base).replace(/-\d{1,2}$/, "").slice(0, 36) || "hunt";   // drop an earlier copy number, keep years like 2027
    for (let n = 2; ; n++) { const id = `${root}-${n}`; if (!state.gamesMeta[id]) return id; }
}

async function openEditor(id, duplicate) {
    let d;
    if (id && duplicate) {
        // Copy of a hunt: same stops and settings, new link, no players or posts
        const m = state.gamesMeta[id]; if (!m) return;
        const raw = (await readWithRetry("gameStops/" + id)).val() || {};
        const stops = Object.entries(raw).map(([sid, s]) => ({ ...s, id: sid, q: normQ(s.q) })).sort((a, b) => num(a.order, 0) - num(b.order, 0));
        const { owner, created, updated, ...settings } = m;
        d = { isNew: true, duplicateOf: id, id: freeLinkName(id), idTouched: false, meta: { ...settings, status: "open" }, stops };
    } else if (id) {
        const m = state.gamesMeta[id]; if (!m) return;
        const raw = (await db.ref("gameStops/" + id).once("value")).val() || {};
        const stops = Object.entries(raw).map(([sid, s]) => ({ ...s, id: sid, q: normQ(s.q) })).sort((a, b) => num(a.order, 0) - num(b.order, 0));
        d = { isNew: false, id, idTouched: true, meta: { ...m }, stops };
    } else {
        d = {
            isNew: true, id: "", idTouched: false, stops: [],
            meta: { kind: "stops", name1: "", name2: "Hunt", tagline: "", homeLabel: "home base", geofence: 100, ppm: 10, status: "open", homeId: null }
        };
    }
    d.teams = teamsOf(d.meta); if (!teamMode(d.meta)) d.meta.teamMode = null;
    d.confirmDel = false; d.confirmStop = null; d.code = "";
    if (id && state.gamesMeta[id] && state.gamesMeta[id].locked) {
        try { d.code = (await db.ref("gameCodes/" + id).once("value")).val() || ""; } catch { }
    }
    state.draft = d;
    show("screen-edit");
    renderEditor();
}
function renderEditor() {
    const d = state.draft, m = d.meta, kind = kindOf(m), K = KINDS[kind], cs = chSet(m);
    $("#editTitle").textContent = d.duplicateOf ? "Copy of hunt" : d.isNew ? "New hunt" : "Edit hunt";
    $("#editErr").textContent = "";
    $("#editBody").innerHTML = `
    ${d.duplicateOf ? `<div class="card soft" style="margin-bottom:14px"><p style="margin:0">This copy of <b>${nameHTML(state.gamesMeta[d.duplicateOf] ? state.gamesMeta[d.duplicateOf].name1 : "", state.gamesMeta[d.duplicateOf] ? state.gamesMeta[d.duplicateOf].name2 : "")}</b> has the same ${d.stops.length} ${K.items.toLowerCase()} and settings, with no players, posts or photos. It gets its own link and leaderboard. Change anything you like, then tap <b>Save hunt</b>. The original isn't changed.</p></div>` : ""}
    <div class="logo preview-name" id="edPreview"></div>
    ${d.isNew && !d.duplicateOf
? `<div class="sect" style="margin-top:4px">Type of hunt</div><div class="kind-pick">${Object.entries(KINDS).map(([k, v]) =>
    `<button type="button" data-kind="${k}" class="${kind === k ? "on" : ""}" aria-pressed="${kind === k}"><b>${v.label}</b><small>${v.blurb}</small></button>`).join("")}</div>`
: `<p style="margin:-2px 0 12px;text-align:center"><span class="chip kind">${K.label}</span></p>`}
    <div class="card">
      <div class="field-row">
<label class="field"><span>Hunt name</span><input id="ed_name1" maxlength="40" value="${esc(m.name1)}" placeholder="Music City"></label>
<label class="field"><span>Accent word</span><input id="ed_name2" maxlength="20" value="${esc(m.name2 || "")}" placeholder="Hunt"></label>
      </div>
      <div class="hint" style="margin:-8px 0 14px">The accent word shows in color, as in the preview above. Leave it blank if you don't want one.</div>
      <label class="field"><span>Tagline (shown on the sign-in screen)</span><textarea id="ed_tag" rows="2" maxlength="200" placeholder="${kind === "collect" ? "Spot as many birds as you can around campus…" : kind === "charades" ? "Act out your secret topic in photos, then guess everyone else's…" : "A GPS photo scavenger hunt across…"}">${esc(m.tagline || "")}</textarea></label>
      <label class="field"><span>Link name</span><input id="ed_id" maxlength="40" value="${esc(d.id)}" ${d.isNew ? "" : "disabled"} placeholder="music-city-hunt" autocapitalize="off" spellcheck="false">
<div class="hint" id="ed_link"></div></label>
      <div class="${kind === "stops" ? "" : "hidden"}">
      <div class="field-row">
<label class="field"><span>Unlock distance (meters)</span><input id="ed_geo" type="number" inputmode="numeric" min="20" max="2000" value="${num(m.geofence, 100)}"></label>
<label class="field"><span>Points per mile</span><input id="ed_ppm" type="number" inputmode="decimal" min="0" max="1000" value="${num(m.ppm, 10)}"></label>
      </div>
      <label class="field"><span>Home base is called</span><input id="ed_home" maxlength="40" value="${esc(m.homeLabel || "")}" placeholder="the hotel">
<div class="hint">Used in phrases like "7.0 mi from the hotel".</div></label>
      </div>
      <label class="field" style="margin-bottom:4px"><span>Status</span><select id="ed_status">
<option value="open">Open: players can post</option><option value="closed">Closed: players can look but not post</option></select></label>
      <label class="check" style="margin:14px 0 0"><input type="checkbox" id="ed_public" ${m.public ? "checked" : ""}>
<span><b>Public map and feed.</b> Anyone with the public link can see the map, photos, captions, usernames and leaderboard without signing in. Players are told when they post.</span></label>
      <label class="check" style="margin:14px 0 0"><input type="checkbox" id="ed_hidden" ${m.hidden ? "checked" : ""}>
<span><b>Hide from the hunt list.</b> Players can still open it with its link. You'll still see it here in Organizer tools.</span></label>
      <label class="check" style="margin:14px 0 0"><input type="checkbox" id="ed_locked" ${m.locked ? "checked" : ""}>
<span><b>Require a join code.</b> Players type the code once to join. Only players who've joined can see the hunt's posts, map and leaderboard, or post. Leave it off to let anyone play.</span></label>
      <div id="ed_codeWrap" class="${m.locked ? "" : "hidden"}" style="margin-top:12px"><label class="field" style="margin:0"><span>Join code</span>
<input id="ed_code" maxlength="20" value="${esc(d.code || "")}" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="e.g. SITE27">
<div class="hint">3 to 20 letters or numbers. Capitals don't matter. Changing the code later doesn't remove players who already joined.</div></label></div>
    </div>
    <div class="sect">Teams</div><div class="card" id="edTeams"></div>
    ${kind === "collect" ? `<div class="sect">Scoring</div><div class="card">
      <label class="field" style="margin:0"><span id="ed_maxLabel">Most finds that count per player</span><input id="ed_max" type="number" inputmode="numeric" min="0" max="100000" value="${maxFinds(m) || ""}" placeholder="No limit">
<div class="hint">Leave blank for no limit. Each thing to find has its own points, set below.</div></label></div>` : ""}
    ${kind === "charades" ? `<div class="sect">Charades settings</div><div class="card">
      <div class="field-row">
<label class="field"><span>Photos per set</span><input id="ed_n" type="number" inputmode="numeric" min="2" max="10" value="${cs.n}"></label>
<label class="field"><span>Topics per player</span><input id="ed_sets" type="number" inputmode="numeric" min="1" max="50" value="${cs.sets}"></label>
      </div>
      <label class="field"><span>How players get a topic</span><select id="ed_deal">
<option value="random">Dealt at random, kept secret</option><option value="choose">Players choose from the list</option></select></label>
      <label class="check" style="margin:0 0 14px"><input type="checkbox" id="ed_guess" ${cs.guess ? "checked" : ""}>
<span><b>Players guess each other's topics.</b> A set's topic stays hidden from other players until they guess it, use up their ${GUESS_TRIES} tries, or you close the hunt.</span></label>
      <div class="field-row">
<label class="field"><span>Points for a finished set</span><input id="ed_setPts" type="number" inputmode="numeric" min="0" max="10000" value="${cs.setPts}"></label>
<label class="field ${cs.guess ? "" : "hidden"}" id="ed_gpWrap"><span>Points for a right guess</span><input id="ed_guessPts" type="number" inputmode="numeric" min="0" max="10000" value="${cs.guessPts}"></label>
      </div>
      <label class="field ${cs.guess ? "" : "hidden"}" id="ed_apWrap" style="margin:0"><span>Bonus for the actor, per right guess</span><input id="ed_actorPts" type="number" inputmode="numeric" min="0" max="10000" value="${cs.actorPts}">
<div class="hint">Rewards players whose photos are easy to read.</div></label></div>` : ""}
    <div class="sect-row"><div class="sect">${K.items}</div><button class="btn small teal" id="ed_add">+ Add${kind === "stops" ? " stop" : ""}</button></div>
    <div id="edStops"></div>
    ${d.isNew ? "" : `<div class="danger-zone" id="edDanger"></div>`}`;
    $("#ed_status").value = m.status === "closed" ? "closed" : "open";
    const syncId = () => {
        if (d.isNew && !d.idTouched) {
            let s = slugify([m.name1, m.name2].filter(Boolean).join(" "));
            if (s && state.gamesMeta[s]) s = freeLinkName(s);   // that link is taken: suggest the next free one
            d.id = s; $("#ed_id").value = d.id;
        }
        updateEditorPreview();
    };
    $("#ed_name1").oninput = e => { m.name1 = e.target.value; syncId(); };
    $("#ed_name2").oninput = e => { m.name2 = e.target.value; syncId(); };
    $("#ed_tag").oninput = e => { m.tagline = e.target.value; };
    $("#ed_id").oninput = e => {
        d.idTouched = true;
        d.id = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40);
        if (e.target.value !== d.id) e.target.value = d.id;
        updateEditorPreview();
    };
    $("#ed_geo").oninput = e => { m.geofence = parseFloat(e.target.value); };
    $("#ed_ppm").oninput = e => { m.ppm = parseFloat(e.target.value); renderEditorStops(); };
    $("#ed_home").oninput = e => { m.homeLabel = e.target.value; };
    $("#ed_status").onchange = e => { m.status = e.target.value; };
    $("#ed_public").onchange = e => { m.public = e.target.checked; };
    $("#ed_hidden").onchange = e => { m.hidden = e.target.checked; };
    $("#ed_locked").onchange = e => {
        m.locked = e.target.checked;
        $("#ed_codeWrap").classList.toggle("hidden", !m.locked);
        if (m.locked && !normCode(d.code)) { d.code = randomCode(); $("#ed_code").value = d.code; }
    };
    $("#ed_code").oninput = e => { d.code = e.target.value; };
    $("#ed_add").onclick = () => {
        if (kind === "stops") return openStopEditor(null);
        d.stops.push({ id: newId("t"), name: "", points: kind === "collect" ? 10 : undefined });
        renderEditorStops();
        const all = $$("#edStops [data-iname]"); if (all.length) all[all.length - 1].focus();
    };
    $$("#editBody [data-kind]").forEach(b => b.onclick = () => {
        const k = b.dataset.kind; if (k === kind) return;
        d.byKind = d.byKind || {}; d.byKind[kind] = d.stops;
        d.stops = d.byKind[k] || (k === "stops" ? [] : [{ id: newId("t"), name: "", points: k === "collect" ? 10 : undefined }]);
        if (!m.name2 || Object.values(KINDS).some(v => v.accent === m.name2)) m.name2 = KINDS[k].accent;
        m.kind = k; renderEditor(); syncId();
    });
    const setNum = (sel, key) => { const el = $(sel); if (el) el.oninput = e => { m[key] = e.target.value === "" ? undefined : parseFloat(e.target.value); }; };
    setNum("#ed_max", "maxFinds"); setNum("#ed_n", "photosPerSet"); setNum("#ed_sets", "setsMax");
    setNum("#ed_setPts", "setPts"); setNum("#ed_guessPts", "guessPts"); setNum("#ed_actorPts", "actorPts");
    if ($("#ed_deal")) { $("#ed_deal").value = cs.deal; $("#ed_deal").onchange = e => { m.deal = e.target.value; renderEditorStops(); }; }
    if ($("#ed_guess")) $("#ed_guess").onchange = e => {
        m.guessing = e.target.checked;
        $("#ed_gpWrap").classList.toggle("hidden", !m.guessing); $("#ed_apWrap").classList.toggle("hidden", !m.guessing);
    };
    updateEditorPreview(); renderEditorTeams(); renderEditorStops(); renderDanger();
}
function updateEditorPreview() {
    const d = state.draft, m = d.meta;
    $("#edPreview").innerHTML = m.name1 || m.name2 ? nameHTML(m.name1, m.name2) : '<span style="color:var(--muted)">Your hunt</span>';
    const id = d.isNew ? slugify(d.id) : d.id;
    $("#ed_link").innerHTML = d.isNew
        ? `Players open the hunt with this link: <b>${esc(gameLink(id || "…"))}</b>`
        : `The link can't change after a hunt is made: <b>${esc(gameLink(id))}</b>`;
}
// Things to find (Find as many) or topics (Picture Charades): a simple list typed in place
function renderEditorItems() {
    const d = state.draft, k = kindOf(d.meta), collect = k === "collect";
    const intro = collect
        ? "Players choose one of these each time they post a find. One is often enough, like Birds. The number is its points per find."
        : chSet(d.meta).deal === "choose" ? "Players pick one of these to act out."
            : "Each player is dealt one of these at random. With more players than topics, some players will share a topic.";
    $("#edStops").innerHTML = `<p class="hint" style="margin:-4px 2px 10px">${intro}</p>` + (d.stops.length ? d.stops.map((t, i) => `<div class="item-row">
<div class="ir-top"><input data-iname="${i}" maxlength="80" value="${esc(t.name || "")}" placeholder="${collect ? "e.g. Birds" : "e.g. Jack and the Beanstalk"}" aria-label="${collect ? "Thing to find" : "Topic"} ${i + 1}">
  ${collect ? `<input class="ir-pts" data-ipts="${i}" type="number" inputmode="numeric" min="0" max="10000" value="${typeof t.points === "number" ? t.points : ""}" placeholder="pts" aria-label="Points for each ${esc(t.name || "find")}">` : ""}
  <button type="button" class="q-x" data-idel="${i}" aria-label="Remove ${esc(t.name || "this one")}">×</button></div>
<div class="ir-sub"><input data-isub="${i}" maxlength="${collect ? 140 : 200}" value="${esc(collect ? t.hint || "" : t.alt || "")}" placeholder="${collect ? "Tip for players (optional), e.g. Any bird counts" : "Also accept as a guess (optional), e.g. Jack & the Beanstalk, beanstalk"}" aria-label="${collect ? "Tip" : "Other accepted guesses"}"></div>
      </div>`).join("") : `<div class="empty small">Nothing here yet. Tap <b>+ Add</b>.</div>`);
    $$("#edStops [data-iname]").forEach(el => el.oninput = () => { d.stops[+el.dataset.iname].name = el.value; });
    $$("#edStops [data-ipts]").forEach(el => el.oninput = () => { const v = parseInt(el.value, 10); d.stops[+el.dataset.ipts].points = isFinite(v) ? v : undefined; });
    $$("#edStops [data-isub]").forEach(el => el.oninput = () => { d.stops[+el.dataset.isub][collect ? "hint" : "alt"] = el.value; });
    $$("#edStops [data-idel]").forEach(b => b.onclick = () => { d.stops.splice(+b.dataset.idel, 1); renderEditorStops(); });
}
function renderEditorStops() {
    const d = state.draft;
    if (kindOf(d.meta) !== "stops") return renderEditorItems();
    const raw = Object.fromEntries(d.stops.map((s, i) => [s.id, { ...s, order: i }]));
    const built = buildStops(d.meta, raw);
    const homeLabel = d.meta.homeLabel || "home base";
    $("#edStops").innerHTML = built.length ? built.map((s, i) => d.confirmStop === i
        ? `<div class="stop-row confirming"><div class="body"><b>Delete ${esc(s.name)}?</b><div class="hint">Posts already made here stop counting.</div></div>
<div class="sr-btns"><button class="btn small danger" data-sdelyes="${i}">Delete</button><button class="btn small ghost" data-sdelno>Keep</button></div></div>`
        : `<div class="stop-row">
<div class="pts">${s.points}<small>PTS</small></div>
<div class="body"><div class="sr-name">${esc(s.name)}${s.id === d.meta.homeId ? ' <span class="chip home">Home base</span>' : ""}</div>
  <div class="hint">${s.id === d.meta.homeId ? "Distances are measured from here" : `${s.miles} mi from ${esc(homeLabel)}`}${s.task ? " · " + esc(s.task) : ""}${hasQ(s) ? " · ❓ " + Q_LABEL[s.q.type] : ""} · ${unlockMode(s) === "none" ? "honor system" : (typeof s.radius === "number" ? fmtRadius(s.radius) : "default area") + (unlockMode(s) === "code" ? " or code word" : "")}</div></div>
<div class="sr-btns">
  <button class="iconbtn" data-up="${i}" ${i === 0 ? "disabled" : ""} aria-label="Move ${esc(s.name)} up">↑</button>
  <button class="linkbtn" data-sedit="${i}">Edit</button>
  <button class="linkbtn danger-link" data-sdel="${i}">Delete</button>
</div></div>`).join("")
        : `<div class="empty small">No stops yet. Start with your home base, the place players start from.</div>`;
    $$("#edStops [data-sedit]").forEach(b => b.onclick = () => openStopEditor(+b.dataset.sedit));
    $$("#edStops [data-sdel]").forEach(b => b.onclick = () => { d.confirmStop = +b.dataset.sdel; renderEditorStops(); });
    $$("#edStops [data-sdelno]").forEach(b => b.onclick = () => { d.confirmStop = null; renderEditorStops(); });
    $$("#edStops [data-sdelyes]").forEach(b => b.onclick = () => {
        const i = +b.dataset.sdelyes, [gone] = d.stops.splice(i, 1);
        if (gone && d.meta.homeId === gone.id) d.meta.homeId = null;
        d.confirmStop = null; renderEditorStops();
    });
    $$("#edStops [data-up]").forEach(b => b.onclick = () => {
        const i = +b.dataset.up; if (i < 1) return;
        [d.stops[i - 1], d.stops[i]] = [d.stops[i], d.stops[i - 1]]; renderEditorStops();
    });
}
function renderDanger() {
    const el = $("#edDanger"); if (!el) return;
    const d = state.draft;
    el.innerHTML = d.confirmDel
        ? `<p><b>Delete this hunt?</b> Its stops, posts, photos and leaderboard are removed for everyone. This can't be undone.</p>
       <div class="btn-row"><button class="btn small danger" id="edDelYes">Delete hunt</button><button class="btn small ghost" id="edDelNo">Keep it</button></div>`
        : `<button class="linkbtn danger-link" id="edDel">Delete this hunt…</button>`;
    if ($("#edDel")) $("#edDel").onclick = () => { d.confirmDel = true; renderDanger(); };
    if ($("#edDelNo")) $("#edDelNo").onclick = () => { d.confirmDel = false; renderDanger(); };
    if ($("#edDelYes")) $("#edDelYes").onclick = async () => {
        try {
            const links = await activityDeletes(d.id);
            await db.ref().update({ ["gameMeta/" + d.id]: null, ["gameStops/" + d.id]: null, ["games/" + d.id]: null, ["gameCodes/" + d.id]: null, ["gameMembers/" + d.id]: null, ...links });
            if (readLS(LAST_KEY) === d.id) { try { localStorage.removeItem(LAST_KEY); } catch { } }
            state.draft = null; toast("Hunt deleted"); openOrg();
        } catch (err) { $("#editErr").textContent = "Couldn't delete it: " + err.message; }
    };
}
async function saveEditor() {
    const d = state.draft; if (!d) return;
    const m = d.meta, errEl = $("#editErr"), btn = $("#editSave");
    const fail = msg => { errEl.textContent = msg; };
    errEl.textContent = "";
    const id = d.isNew ? slugify(d.id) : d.id;
    if (!String(m.name1 || "").trim()) return fail("Give the hunt a name.");
    if (!/^[a-z0-9-]{1,40}$/.test(id)) return fail("The link name can use lowercase letters, numbers and dashes.");
    if (d.isNew && state.gamesMeta[id]) return fail("Another hunt already uses that link name. Try a different one.");
    if (m.locked && !/^[A-Z0-9]{3,20}$/.test(normCode(d.code))) return fail("Give the join code 3 to 20 letters or numbers, or turn off the join code.");
    if (teamProblem(d)) return fail(teamProblem(d));
    if (kindOf(m) !== "stops") return saveItemsHunt(d, id, fail, btn);
    if (!d.stops.length) return fail("Add at least one stop.");
    const geo = num(m.geofence, NaN), ppm = num(m.ppm, NaN);
    if (!(geo >= 20 && geo <= 2000)) return fail("Unlock distance must be between 20 and 2,000 meters.");
    if (!(ppm >= 0 && ppm <= 1000)) return fail("Points per mile must be between 0 and 1,000.");
    const homeId = d.stops.some(s => s.id === m.homeId) ? m.homeId : d.stops[0].id;
    const old = state.gamesMeta[id];
    const meta = clean({
        name1: m.name1.trim(), name2: (m.name2 || "").trim(), tagline: (m.tagline || "").trim(),
        homeLabel: (m.homeLabel || "").trim() || "home base", geofence: Math.round(geo), ppm,
        status: m.status === "closed" ? "closed" : "open", homeId, public: !!m.public, hidden: !!m.hidden, locked: !!m.locked, ...teamSettings(d),
        owner: d.isNew ? uid() : (old && old.owner) || uid(),
        created: d.isNew ? TS() : (old && old.created) || TS(), updated: TS()
    });
    const stops = {};
    d.stops.forEach((s, i) => stops[s.id] = clean({
        name: s.name, about: s.about || "", task: s.task || "", lat: s.lat, lng: s.lng, miles: s.miles, points: s.points, order: i,
        radius: s.radius, verify: s.verify, code: s.code, q: s.q, photo: s.photo
    }));
    btn.disabled = true; btn.textContent = "Saving…";
    try {
        await db.ref().update({ ["gameMeta/" + id]: meta, ["gameStops/" + id]: stops, ["gameCodes/" + id]: m.locked ? normCode(d.code) : null });
        if (homeId !== m.homeId) toast(`Saved. ${d.stops[0].name} is the home base.`, 3500); else toast(d.duplicateOf ? "Copy saved. It has its own link to share with players." : "Hunt saved", 3500);
        state.draft = null; openOrg();
    } catch (err) {
        fail(String(err.message || err).toLowerCase().includes("permission")
            ? "Firebase refused the save. Check that your account is an organizer and that the latest database.rules.json is published."
            : "Couldn't save: " + err.message);
    }
    btn.disabled = false; btn.textContent = "Save hunt";
}

// Saves a Find as many or Picture Charades hunt
async function saveItemsHunt(d, id, fail, btn) {
    const m = d.meta, kind = kindOf(m), collect = kind === "collect";
    const items = d.stops.map(t => ({ ...t, name: String(t.name || "").trim() })).filter(t => t.name);
    if (!items.length) return fail(collect ? "Add at least one thing to find." : "Add at least one topic.");
    const cs = chSet(m);
    if (!collect && cs.guess && items.length < 2) return fail("Guessing needs at least two topics. Add another topic, or turn off guessing.");
    const old = state.gamesMeta[id];
    const meta = clean({
        kind, name1: m.name1.trim(), name2: (m.name2 || "").trim(), tagline: (m.tagline || "").trim(),
        homeLabel: "home base", geofence: 100, ppm: 10,
        status: m.status === "closed" ? "closed" : "open", public: !!m.public, hidden: !!m.hidden, locked: !!m.locked, ...teamSettings(d),
        owner: d.isNew ? uid() : (old && old.owner) || uid(),
        created: d.isNew ? TS() : (old && old.created) || TS(), updated: TS(),
        ...(collect ? { maxFinds: maxFinds(m) || undefined } : {
            photosPerSet: cs.n, deal: cs.deal, setsMax: cs.sets, guessing: cs.guess,
            setPts: cs.setPts, guessPts: cs.guessPts, actorPts: cs.actorPts
        })
    });
    const stops = {};
    items.forEach((t, i) => stops[t.id] = clean({
        name: t.name.slice(0, 80), order: i,
        points: collect ? clampInt(t.points, 0, 10000, 10) : undefined,
        hint: collect ? (String(t.hint || "").trim().slice(0, 140) || undefined) : undefined,
        alt: !collect ? (String(t.alt || "").trim().slice(0, 200) || undefined) : undefined
    }));
    btn.disabled = true; btn.textContent = "Saving…";
    try {
        await db.ref().update({ ["gameMeta/" + id]: meta, ["gameStops/" + id]: stops, ["gameCodes/" + id]: m.locked ? normCode(d.code) : null });
        toast(d.duplicateOf ? "Copy saved. It has its own link to share with players." : "Hunt saved", 3500);
        state.draft = null; openOrg();
    } catch (err) {
        fail(String(err.message || err).toLowerCase().includes("permission")
            ? "Firebase refused the save. Check that your account is an organizer and that the latest database.rules.json is published."
            : "Couldn't save: " + err.message);
    }
    btn.disabled = false; btn.textContent = "Save hunt";
}

// ---------------- stop editor ----------------
function editPinIcon() {
    return L.divIcon({ className: "", html: '<div class="stop-pin"><b>●</b></div>', iconSize: [34, 34], iconAnchor: [4, 34] });
}
// Finds where you are: uses the game's GPS reading if it's fresh, otherwise asks the phone.
// With cachedOnly, it never asks (so no permission pop-up) and does nothing if nothing is known.
function locateMe(ok, fail, cachedOnly) {
    const p = state.pos;
    if (p && Date.now() - p.ts < 120000) return ok({ lat: p.lat, lng: p.lng });
    if (state.sim) return ok({ lat: state.sim.lat, lng: state.sim.lng });   // demo or test location
    if (cachedOnly) return;
    if (!navigator.geolocation) return fail("This browser can't share your location. Search or tap the map instead.");
    navigator.geolocation.getCurrentPosition(
        q => ok({ lat: q.coords.latitude, lng: q.coords.longitude }),
        e => fail(e.code === 1
            ? "Location is blocked for this site. Allow it in your browser settings, or search instead."
            : "Couldn't find your location. Search or tap the map instead."),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}

function openStopEditor(idx) {
    const d = state.draft, isNewStop = idx == null;
    const s = isNewStop ? { id: newId("s"), name: "", about: "", task: "", lat: null, lng: null } : { ...d.stops[idx] };
    const isHome = d.meta.homeId === s.id || (isNewStop && !d.stops.length);
    $("#sheetPanel").innerHTML = `<div class="grab"></div>
    <h2>${isNewStop ? "Add a stop" : "Edit stop"}</h2>
    <p class="hint" style="font-size:13.5px;margin:2px 0 12px">Search for a place, use your location, or tap the map to drop the pin. Drag the pin to fine-tune it.</p>
    <form id="stSearch" class="add-row"><input id="st_q" type="search" placeholder="Search for a place" aria-label="Search for a place"><button class="btn small teal" type="submit">Search</button></form>
    <div id="stResults"></div>
    <div id="stopMap"></div>
    <div class="coord-row"><span id="stCoords" class="hint" style="margin:0"></span><button type="button" class="linkbtn" id="stHere">Put the pin where I am</button></div>
    <label class="field"><span>Stop name</span><input id="st_name" maxlength="80" value="${esc(s.name)}"></label>
    <label class="field"><span>Description</span><input id="st_about" maxlength="140" value="${esc(s.about || "")}" placeholder="One line about the place"></label>
    <label class="field"><span>Photo challenge</span><input id="st_task" maxlength="80" value="${esc(s.task || "")}" placeholder="e.g. Selfie with the statue"></label>
    <div class="field-row">
      <label class="field"><span>Miles from home base</span><input id="st_miles" type="number" inputmode="decimal" step="0.1" min="0" value="${typeof s.miles === "number" ? s.miles : ""}"></label>
      <label class="field"><span>Points</span><input id="st_points" type="number" inputmode="numeric" min="0" max="10000" value="${typeof s.points === "number" ? s.points : ""}"></label>
    </div>
    <div class="hint" id="stAuto" style="margin:-8px 0 12px"></div>
    <label class="check"><input type="checkbox" id="st_home" ${isHome ? "checked" : ""}> <span>This is the home base. Distances are measured from here.</span></label>
    <div class="ed-sect">How players unlock this stop</div>
    <label class="field"><span>Unlock by</span><select id="st_verify">
      <option value="gps">GPS: be nearby</option>
      <option value="code">GPS or a code word</option>
      <option value="none">Honor system (no check)</option>
    </select></label>
    <div id="st_radiusWrap">
      <label class="field"><span>Unlock area</span><select id="st_radius">
<option value="">Hunt default (${fmtRadius(num(d.meta.geofence, 100))})</option>
<option value="30">Up close: 30 m</option>
<option value="75">A building: 75 m</option>
<option value="200">A large site: 200 m</option>
<option value="500">Campus or park: 500 m</option>
<option value="1000">Neighborhood: 1 km</option>
<option value="custom">Custom distance…</option>
      </select></label>
      <label class="field hidden" id="st_radiusCustomWrap"><span>Custom unlock distance (meters)</span><input id="st_radiusCustom" type="number" inputmode="numeric" min="10" max="5000" placeholder="e.g. 350"></label>
      <div class="hint" style="margin:-8px 0 12px">30 m suits a statue or sign, 75 m a building, 200 m museum grounds or a plaza, 500 m a campus or park. The circle on the map shows the area; for a big place, drag the pin to its middle.</div>
    </div>
    <div id="st_codeWrap" class="hidden">
      <label class="field"><span>Code word</span><input id="st_code" maxlength="40" value="${esc(s.code || "")}" placeholder="e.g. GUITAR" autocapitalize="characters" spellcheck="false"></label>
      <div class="hint" style="margin:-8px 0 12px">Post this word somewhere at the stop, such as a sign at the registration desk. Players who type it can post even when GPS doesn't work indoors. Capital letters don't matter.</div>
    </div>
    <div id="st_noneNote" class="hint hidden" style="margin:-6px 0 12px">Anyone can post here from anywhere. Their photo or answer is the proof.</div>
    <div class="ed-sect">What players do here</div>
    <label class="field"><span>Question</span><select id="st_qtype">
      <option value="">No question</option>
      <option value="mc">Multiple choice</option>
      <option value="tf">True or false</option>
      <option value="match">Matching</option>
      <option value="short">Short answer</option>
    </select></label>
    <div id="st_qBody"></div>
    <label class="field"><span>Photo</span><select id="st_photo">
      <option value="required">Required</option>
      <option value="optional">Optional, after the question</option>
      <option value="none">Not used (question only)</option>
    </select></label>
    <div class="hint" id="st_photoHint" style="margin:-8px 0 12px">With a question, players answer it first. That unlocks the photo step.</div>
    <div class="err" id="stErr"></div>
    <div class="stack"><button class="btn" id="stSave">${isNewStop ? "Add stop" : "Save stop"}</button><button class="btn ghost" id="stCancel">Cancel</button></div>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;

    const home = d.stops.find(x => x.id === d.meta.homeId);
    let drawRadius = () => { };   // set once the map exists
    const updAuto = () => {
        const homeNow = $("#st_home").checked ? null : (home && home.id !== s.id ? home : null);
        $("#stCoords").textContent = s.lat != null ? `Pin at ${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}` : "No pin yet";
        const autoMiles = homeNow && s.lat != null ? +(distM(homeNow, s) / 1609.34).toFixed(1) : 0;
        const typed = parseFloat($("#st_miles").value);
        const miles = isFinite(typed) ? typed : autoMiles;
        const autoPts = Math.max(MIN_POINTS, Math.round(miles * num(d.meta.ppm, 10)));
        $("#st_miles").placeholder = `${autoMiles} (auto)`;
        $("#st_points").placeholder = `${autoPts} (auto)`;
        $("#stAuto").textContent = $("#st_home").checked ? "The home base counts as 0 miles."
            : homeNow ? "Leave these blank to use the straight-line distance and the hunt's points per mile."
                : "Once the hunt has a home base, distances and points fill in automatically.";
        drawRadius();
    };
    // Open the map on this stop, the home base or another stop. For a brand-new hunt
    // with no stops yet, open on the whole country and then move to where you are.
    const ref = s.lat != null ? [s.lat, s.lng] : home ? [home.lat, home.lng] : d.stops[0] ? [d.stops[0].lat, d.stops[0].lng] : null;
    const sm = L.map("stopMap", { zoomControl: true, maxZoom: 22 });
    if (ref) sm.setView(ref, s.lat != null ? 17 : 15); else sm.setView([39.5, -98.35], 4);
    addBaseLayers(sm, $("#stopMap"));
    // ---- unlock area: a circle on the map that follows the pin ----
    const DEF_R = num(d.meta.geofence, 100), PRESETS = [30, 75, 200, 500, 1000];
    let radCircle = null;
    const radiusValue = () => {
        const v = $("#st_radius").value;
        if (v === "") return DEF_R;
        if (v === "custom") { const c = parseFloat($("#st_radiusCustom").value); return isFinite(c) && c >= 10 ? Math.min(5000, c) : DEF_R; }
        return +v;
    };
    drawRadius = () => {
        const mode = $("#st_verify").value;
        if (radCircle) { sm.removeLayer(radCircle); radCircle = null; }
        if (s.lat == null || mode === "none") return;
        radCircle = L.circle([s.lat, s.lng], { radius: radiusValue(), color: "#1f8a84", weight: 1.5, fillOpacity: .1, dashArray: mode === "code" ? "5 5" : null, interactive: false }).addTo(sm);
    };
    const syncUnlock = () => {
        const mode = $("#st_verify").value;
        $("#st_radiusWrap").classList.toggle("hidden", mode === "none");
        $("#st_codeWrap").classList.toggle("hidden", mode !== "code");
        $("#st_noneNote").classList.toggle("hidden", mode !== "none");
        $("#st_radiusCustomWrap").classList.toggle("hidden", $("#st_radius").value !== "custom");
        drawRadius();
    };
    $("#st_verify").value = unlockMode(s);
    if (typeof s.radius === "number") {
        if (PRESETS.includes(s.radius)) $("#st_radius").value = String(s.radius);
        else { $("#st_radius").value = "custom"; $("#st_radiusCustom").value = s.radius; }
    }
    $("#st_verify").onchange = syncUnlock;
    $("#st_radius").onchange = syncUnlock;
    $("#st_radiusCustom").oninput = drawRadius;
    syncUnlock();
    // ---- question builder ----
    const qState = hasQ(s) ? JSON.parse(JSON.stringify(s.q)) : { type: "" };
    const readQ = () => {   // copy what's typed in the question form into qState
        const t = qState.type; if (!t) return;
        const pr = $("#st_qPrompt"); if (pr) qState.prompt = pr.value;
        const must = $("#st_must"); if (must) qState.must = must.checked;
        if (t === "mc") { qState.options = $$("#st_qBody .st-opt").map(i => i.value); qState.answer = $$('#st_qBody input[name="st_correct"]').findIndex(x => x.checked); }
        if (t === "tf") { const r = $('#st_qBody input[name="st_tf"]:checked'); qState.answer = r ? r.value === "true" : undefined; }
        if (t === "match") { const R = $$("#st_qBody .st-mr").map(i => i.value); qState.pairs = $$("#st_qBody .st-ml").map((l, i) => [l.value, R[i] || ""]); }
        if (t === "short") qState.acceptText = $("#st_accept").value;
    };
    const renderQBody = () => {
        const t = qState.type, box = $("#st_qBody");
        $("#st_photo").disabled = !t;
        $("#st_photoHint").classList.toggle("hidden", !t);
        if (!t) { $("#st_photo").value = "required"; box.innerHTML = ""; return; }
        let body = `<label class="field"><span>The question</span><textarea id="st_qPrompt" rows="2" maxlength="300" placeholder="${t === "tf" ? "e.g. The Ryman was first built as a church." : t === "match" ? "e.g. Match each president to his home." : "e.g. What year did the Ryman open?"}">${esc(qState.prompt || "")}</textarea></label>`;
        if (t === "mc") {
            const opts = qState.options && qState.options.length >= 2 ? qState.options : ["", "", ""];
            body += `<div class="q-edit-label">Choices <small>(tap the circle beside the correct one)</small></div>` + opts.map((o, i) =>
                `<div class="q-row"><input type="radio" name="st_correct" ${qState.answer === i ? "checked" : ""} aria-label="Mark choice ${i + 1} correct"><input class="st-opt" maxlength="120" value="${esc(o)}" placeholder="Choice ${i + 1}">${opts.length > 2 ? `<button type="button" class="q-x" data-qdel="${i}" aria-label="Remove choice ${i + 1}">×</button>` : ""}</div>`).join("") +
                (opts.length < 6 ? `<button type="button" class="linkbtn" id="st_qAdd">+ Add a choice</button>` : "");
        }
        if (t === "tf") body += `<div class="q-edit-label">The correct answer</div><div class="q-row">
                <label class="check" style="margin:0"><input type="radio" name="st_tf" value="true" ${qState.answer === true ? "checked" : ""}> <span>True</span></label>
                <label class="check" style="margin:0 0 0 22px"><input type="radio" name="st_tf" value="false" ${qState.answer === false ? "checked" : ""}> <span>False</span></label></div>`;
        if (t === "match") {
            const pairs = qState.pairs && qState.pairs.length >= 2 ? qState.pairs : [["", ""], ["", ""], ["", ""]];
            body += `<div class="q-edit-label">Pairs <small>(players see the right side mixed up)</small></div>` + pairs.map((pr, i) =>
                `<div class="q-row"><input class="st-ml" maxlength="80" value="${esc(pr[0])}" placeholder="Item ${i + 1}"><span class="q-arrow">→</span><input class="st-mr" maxlength="80" value="${esc(pr[1])}" placeholder="Its match">${pairs.length > 2 ? `<button type="button" class="q-x" data-qdel="${i}" aria-label="Remove pair ${i + 1}">×</button>` : ""}</div>`).join("") +
                (pairs.length < 6 ? `<button type="button" class="linkbtn" id="st_qAdd">+ Add a pair</button>` : "");
        }
        if (t === "short") body += `<label class="field"><span>Accepted answers (optional)</span><input id="st_accept" maxlength="300" value="${esc(qState.acceptText != null ? qState.acceptText : (qState.accept || []).join(", "))}" placeholder="e.g. 1892, eighteen ninety-two">
                <div class="hint">Separate answers with commas. Capitals and extra spaces don't matter. Leave this blank to accept any answer, such as a reflection.</div></label>`;
        body += `<label class="check" style="margin-top:6px"><input type="checkbox" id="st_must" ${qState.must !== false ? "checked" : ""}> <span>Players must get it right before moving on${t === "short" ? " (only when accepted answers are listed)" : ""}. If unchecked, any answer counts.</span></label>`;
        box.innerHTML = body;
        const add = $("#st_qAdd");
        if (add) add.onclick = () => { readQ(); if (t === "mc") qState.options = (qState.options || []).concat(""); else qState.pairs = (qState.pairs || []).concat([["", ""]]); renderQBody(); };
        $$("#st_qBody [data-qdel]").forEach(b => b.onclick = () => {
            readQ(); const i = +b.dataset.qdel;
            if (t === "mc") { qState.options.splice(i, 1); if (qState.answer === i) qState.answer = -1; else if (qState.answer > i) qState.answer--; }
            else qState.pairs.splice(i, 1);
            renderQBody();
        });
    };
    const buildQ = () => {   // the finished question to save, or an error message
        readQ();
        const t = qState.type; if (!t) return { q: undefined };
        const prompt = String(qState.prompt || "").trim();
        if (!prompt) return { error: "Write the question, or set Question to No question." };
        const must = !!qState.must;
        if (t === "mc") {
            const kept = []; let ans = -1;
            (qState.options || []).forEach((o, i) => { const v = String(o).trim(); if (v) { if (i === qState.answer) ans = kept.length; kept.push(v); } });
            if (kept.length < 2) return { error: "Give the question at least two choices." };
            if (ans < 0) return { error: "Mark the correct choice by tapping the circle beside it." };
            return { q: { type: t, prompt, options: kept, answer: ans, must } };
        }
        if (t === "tf") {
            if (typeof qState.answer !== "boolean") return { error: "Choose whether the statement is true or false." };
            return { q: { type: t, prompt, answer: qState.answer, must } };
        }
        if (t === "match") {
            const pairs = (qState.pairs || []).map(x => [String(x[0]).trim(), String(x[1]).trim()]).filter(x => x[0] || x[1]);
            if (pairs.some(x => !x[0] || !x[1])) return { error: "Fill in both sides of each pair, or remove the incomplete ones." };
            if (pairs.length < 2) return { error: "Give the matching question at least two pairs." };
            return { q: { type: t, prompt, pairs, must } };
        }
        const accept = String(qState.acceptText != null ? qState.acceptText : (qState.accept || []).join(",")).split(",").map(normAnswer).filter(Boolean);
        const q = { type: "short", prompt, must: must && accept.length > 0 };
        if (accept.length) q.accept = accept;
        return { q };
    };
    $("#st_qtype").value = qState.type || "";
    $("#st_photo").value = s.photo === "optional" || s.photo === "none" ? s.photo : "required";
    $("#st_qtype").onchange = () => {
        readQ();
        const t = $("#st_qtype").value;
        if (t !== qState.type) { qState.type = t; qState.answer = undefined; }
        renderQBody();
    };
    renderQBody();
    // the hunt's other stops, for reference
    d.stops.forEach(o => {
        if (o.id === s.id || typeof o.lat !== "number") return;
        L.circleMarker([o.lat, o.lng], { radius: 6, color: "#fff", weight: 2, fillColor: o.id === d.meta.homeId ? "#1d2235" : "#e2553b", fillOpacity: 1, interactive: false })
            .bindTooltip(o.name, { permanent: true, direction: "right", offset: [8, 0], className: "stop-label" }).addTo(sm);
    });
    let marker = null, meDot = null, touched = false, alive = true;
    const showMe = p => {
        if (!alive) return;
        if (!meDot) meDot = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false, zIndexOffset: -100 }).addTo(sm);
        else meDot.setLatLng([p.lat, p.lng]);
    };
    const place = (lat, lng, zoom) => {
        touched = true;
        s.lat = +(+lat).toFixed(6); s.lng = +(+lng).toFixed(6);
        if (!marker) {
            marker = L.marker([s.lat, s.lng], { draggable: true, icon: editPinIcon() }).addTo(sm);
            marker.on("dragend", e => { const p = e.target.getLatLng(); s.lat = +p.lat.toFixed(6); s.lng = +p.lng.toFixed(6); updAuto(); });
        } else marker.setLatLng([s.lat, s.lng]);
        if (zoom) sm.setView([s.lat, s.lng], zoom);
        updAuto();
    };
    if (s.lat != null) place(s.lat, s.lng);
    sm.on("click", e => place(e.latlng.lat, e.latlng.lng));
    sm.on("dragstart", () => { touched = true; });
    setTimeout(() => sm.invalidateSize(), 80);
    sheetCleanup = () => { alive = false; sm.remove(); };
    updAuto();
    // "My location" button on the map: moves the map to you without moving the pin
    const LocCtl = L.Control.extend({
        options: { position: "topright" }, onAdd() {
            const b = L.DomUtil.create("button", "loc-btn");
            b.type = "button"; b.textContent = "◎ My location"; b.setAttribute("aria-label", "Show my location on the map");
            L.DomEvent.disableClickPropagation(b);
            b.onclick = () => {
                $("#stCoords").textContent = "Finding your location…";
                locateMe(p => { showMe(p); touched = true; sm.setView([p.lat, p.lng], 17); updAuto(); if (s.lat == null) $("#stCoords").textContent = "Showing where you are. Tap the map to drop the pin."; },
                         msg => { $("#stCoords").textContent = msg; });
            };
            return b;
        }
    });
    new LocCtl().addTo(sm);
    if (!ref) {
        // new hunt: go to where you are, unless you've already searched or tapped the map
        $("#stCoords").textContent = "Finding your location…";
        locateMe(p => {
            if (!alive) return;
            showMe(p);
            if (!touched) { sm.setView([p.lat, p.lng], 16); $("#stCoords").textContent = "Showing where you are. Tap the map to drop the pin."; }
        }, () => { if (alive && s.lat == null) $("#stCoords").textContent = "Search for a place or tap the map to drop the pin."; });
    } else {
        locateMe(showMe, () => { }, true);   // show the blue dot only if your location is already known
    }

    $("#st_home").onchange = updAuto;
    $("#st_miles").oninput = updAuto;
    $("#stSearch").onsubmit = async e => {
        e.preventDefault();
        const q = $("#st_q").value.trim(); if (!q) return;
        const box = $("#stResults"); box.innerHTML = `<div class="hint" style="margin:0 0 8px">Searching…</div>`;
        try {
            const c = sm.getCenter();
            const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=" + encodeURIComponent(q) +
                `&viewbox=${c.lng - 0.6},${c.lat + 0.6},${c.lng + 0.6},${c.lat - 0.6}`;
            const res = await fetch(url, { headers: { "Accept-Language": "en" } });
            if (!res.ok) throw new Error("search failed");
            const list = await res.json();
            if (!list.length) { box.innerHTML = `<div class="hint" style="margin:0 0 8px">No places found. Try adding the city, or tap the map instead.</div>`; return; }
            box.innerHTML = list.map((r, i) => `<button type="button" class="result" data-r="${i}">${esc(r.display_name)}</button>`).join("");
            $$("#stResults [data-r]").forEach(b => b.onclick = () => {
                const r = list[+b.dataset.r];
                place(r.lat, r.lon, 17);
                if (!$("#st_name").value.trim()) $("#st_name").value = (r.name || r.display_name.split(",")[0]).trim();
                box.innerHTML = "";
            });
        } catch {
            box.innerHTML = `<div class="hint" style="margin:0 0 8px">Place search isn't available here. Tap the map to drop the pin instead.</div>`;
        }
    };
    $("#stHere").onclick = () => {
        $("#stCoords").textContent = "Finding your location…";
        locateMe(p => { showMe(p); place(p.lat, p.lng, 17); }, msg => { $("#stCoords").textContent = msg; });
    };
    $("#stCancel").onclick = closeSheet;
    $("#stSave").onclick = () => {
        const err = msg => { $("#stErr").textContent = msg; };
        const name = $("#st_name").value.trim();
        if (!name) return err("Give the stop a name.");
        if (s.lat == null) return err("Place the stop on the map first.");
        const mode = $("#st_verify").value, code = $("#st_code").value.trim();
        if (mode === "code" && !normAnswer(code)) return err("Type the code word players will look for, or choose another way to unlock.");
        const qr = buildQ(); if (qr.error) return err(qr.error);
        s.name = name; s.about = $("#st_about").value.trim(); s.task = $("#st_task").value.trim();
        s.verify = mode === "gps" ? undefined : mode;
        s.code = mode === "code" ? code : undefined;
        s.radius = mode === "none" || $("#st_radius").value === "" ? undefined : Math.round(radiusValue());
        s.q = qr.q;
        s.photo = qr.q && $("#st_photo").value !== "required" ? $("#st_photo").value : undefined;
        const mi = parseFloat($("#st_miles").value); s.miles = isFinite(mi) && mi >= 0 ? +mi.toFixed(2) : undefined;
        const pt = parseInt($("#st_points").value, 10); s.points = isFinite(pt) && pt >= 0 ? pt : undefined;
        if ($("#st_home").checked) d.meta.homeId = s.id;
        else if (d.meta.homeId === s.id) d.meta.homeId = null;
        if (isNewStop) d.stops.push(s); else d.stops[idx] = s;
        closeSheet(); renderEditorStops();
    };
}
