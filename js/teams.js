// Photo Hunt: Team mode: joining a team, team scores and colors, and the organizer's team tools.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// Teams
// ============================================================================
// A hunt's teams are part of its settings: gameMeta/{hunt}/teamMode and gameMeta/{hunt}/teams.
// Who is on which team is saved at games/{hunt}/{live|sandbox}/roster/{player} = { username, team, ts }.
// Posts don't store a team, so moving a player moves all of that player's points too.
const TEAM_MODES = {
    choose: { label: "Players choose their own team", hint: "Players pick a team when they join. After that, only you can move them." },
    random: { label: "Players are placed at random", hint: "Each player lands on one of the smallest teams when they join, which keeps the teams even. You can still move people." },
    assign: { label: "I put players on teams", hint: "Players appear in this hunt's Teams list once they open it, or you can add them early by username. They can post while they wait, and those points count once they're on a team." }
};
const TEAM_COLORS = [["Red", "#b71c2b"], ["Blue", "#2456c7"], ["Green", "#2c8a3f"], ["Gold", "#f2b61c"], ["Purple", "#8636b8"], ["Orange", "#f0761d"], ["Pink", "#f06fae"], ["Brown", "#74492b"]];
const TEAM_MIN = 2, TEAM_MAX = 8, NO_TEAM = "#8b8a92";
const isHex = c => /^#[0-9a-f]{6}$/i.test(String(c || ""));
const textOn = hex => {   // black or white text, whichever reads better on this color
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#1d2235" : "#fff";
};
function teamsOf(m) {
    return Object.entries((m && m.teams) || {}).filter(([, t]) => t && t.name)
        .map(([id, t]) => ({ id, name: String(t.name), color: isHex(t.color) ? t.color : NO_TEAM, order: num(t.order, 0) }))
        .sort((a, b) => a.order - b.order);
}
const teamMode = (m = state.meta) => m && Object.hasOwn(TEAM_MODES, m.teamMode) && teamsOf(m).length ? m.teamMode : null;
const teamOf = id => (teamMode() && state.roster[id] && state.teamById[state.roster[id].team]) || null;
const myTeam = () => teamOf(uid());
const playerColor = p => { if (!teamMode()) return userColor(p.username); const t = teamOf(p.uid); return t ? t.color : NO_TEAM; };
const avatar = p => { const c = playerColor(p); return `<div class="av" style="background:${c}${isHex(c) ? ";color:" + textOn(c) : ""}">${esc((p.username || "?")[0].toUpperCase())}</div>`; };
const teamChip = t => `<span class="chip team-chip" style="background:${t.color};color:${textOn(t.color)}">${esc(t.name)}</span>`;
const teamTag = id => { const t = teamOf(id); return t ? " " + teamChip(t) : ""; };   // blank when the hunt has no teams

// ---------------- team scores ----------------
// A team's score is the sum of its players' scores (state.board is worked out first).
function recomputeTeams() {
    state.teamById = {}; state.teamBoard = []; state.myTeamRank = null; state.myTeamPts = 0;
    if (!teamMode()) return;
    const rows = teamsOf(state.meta).map(t => ({ ...t, points: 0, count: 0, sets: 0, guessed: 0, stops: new Set(), last: 0, players: [] }));
    rows.forEach(t => state.teamById[t.id] = t);
    for (const [id, r] of Object.entries(state.roster)) { const t = teamOf(id); if (t) t.players.push((r && r.username) || "Player"); }
    for (const u of state.board) {
        const t = teamOf(u.uid); if (!t) continue;
        t.points += u.points; t.last = Math.max(t.last, u.last);
        t.count += u.count || 0; t.sets += u.sets || 0; t.guessed += u.guessed || 0;
        if (u.stops) u.stops.forEach(s => t.stops.add(s));
    }
    rows.forEach(t => t.players.sort((a, b) => a.localeCompare(b)));
    state.teamBoard = rows.sort((a, b) => b.points - a.points || (a.last || Infinity) - (b.last || Infinity) || a.order - b.order);
    const mine = myTeam();
    if (mine) { state.myTeamPts = mine.points; state.myTeamRank = mine.points ? state.teamBoard.indexOf(mine) + 1 : null; }
}
// In team mode, the rank shown to a player is their team's rank.
const shownRank = () => teamMode() ? state.myTeamRank : state.myRank;
const shownPts = () => teamMode() ? state.myTeamPts : state.myPts;
const rankLabel = () => teamMode() ? "Team rank" : "Rank";
const ptsLabel = () => teamMode() ? "Your points" : "Points";

// ---------------- joining a team ----------------
// Starts following who's on which team. Called when a hunt opens and when its settings change.
function watchRoster() {
    const id = state.gameId;
    if (!id || !teamMode() || state.rosterFor === id) return;
    state.rosterFor = id;
    gameRefs.push(listen(() => db.ref(envPath(id) + "/roster"), s => {
        const was = myTeam(), first = !state.rosterLoaded;
        state.roster = s.val() || {}; state.rosterLoaded = true;
        recompute();
        const now = myTeam();
        if (!first && now && (!was || was.id !== now.id)) toast(`You're on ${now.name}!`, 3500);
        render(); joinTeams();
    }, "teams"));
}
// Organizers who only open a hunt to look at it aren't put on a team until they post.
const justLooking = () => canEdit(state.meta) && !DEMO;
function saveMyTeam(team) {
    return db.ref(`${envPath()}/roster/${uid()}`).set(clean({ username: state.profile.username, team, ts: TS() }));
}
const teamError = err => /permission/i.test(String(err && err.message || err))
    ? "Firebase didn't allow that. The latest database.rules.json may not be published yet, or the hunt may be closed."
    : "Couldn't save the team. Check your signal and try again.";
function joinTeams() {   // what happens when a player opens a team hunt
    if (state.spectator || !state.rosterLoaded || !state.profile || !isOpen() || myTeam() || justLooking()) return;
    const mode = teamMode();
    if (mode === "random") joinRandomTeam();
    else if (mode === "assign" && !state.roster[uid()]) quietJoin(undefined);   // adds them to the organizer's list
    else if (mode === "choose" && state.teamAsked !== state.gameId && screen === "screen-main" && $("#sheet").classList.contains("hidden")) {
        state.teamAsked = state.gameId; openTeamPicker();
    }
}
async function quietJoin(team) {
    if (state.teamBusy || state.teamFailed === state.gameId) return;
    const gid = state.gameId; state.teamBusy = true;
    try { await saveMyTeam(team); }
    catch (err) { state.teamFailed = gid; toast(teamError(err), 5000); }
    state.teamBusy = false;
}
// One of the teams with the fewest players, chosen at random
function smallestTeam(counts) {
    const low = Math.min(...counts.map(c => c.n)), pick = counts.filter(c => c.n === low);
    return pick[Math.floor(Math.random() * pick.length)];
}
const joinRandomTeam = () => quietJoin(smallestTeam(teamsOf(state.meta).map(t => ({ id: t.id, n: state.teamById[t.id].players.length }))).id);
// Called before posting. Returns true if the player has to choose a team first.
function mustPickTeam(then) {
    if (state.practice || !state.rosterLoaded || myTeam()) return false;
    if (teamMode() === "random") { state.teamFailed = null; joinRandomTeam(); }
    if (teamMode() !== "choose") return false;
    openTeamPicker(then); return true;
}
function openTeamPicker(then) {
    let sel = null;
    $("#sheetPanel").innerHTML = `<div class="grab"></div><h2>Choose your team</h2>
    <p class="hint" style="font-size:14px">Your points count toward your team's score. Once you join, only the organizer can move you.</p>
    <div class="team-pick">${teamsOf(state.meta).map(t => {
        const n = state.teamById[t.id].players.length;
        return `<button type="button" data-team="${esc(t.id)}" aria-pressed="false"><i style="background:${t.color}"></i><span><b>${esc(t.name)}</b><small>${plural(n, "player")}</small></span></button>`;
    }).join("")}</div>
    <div class="err" id="teamErr"></div>
    <div class="stack"><button class="btn" type="button" id="teamJoin" disabled>Pick a team</button><button class="btn ghost" type="button" id="teamLater">Look around first</button></div>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
    $$("#sheetPanel [data-team]").forEach(b => b.onclick = () => {
        sel = state.teamById[b.dataset.team];
        $$("#sheetPanel [data-team]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
        $("#teamJoin").disabled = !sel; $("#teamJoin").textContent = sel ? "Join " + sel.name : "Pick a team";
    });
    $("#teamLater").onclick = closeSheet;
    $("#teamJoin").onclick = async () => {
        const btn = $("#teamJoin"); if (!sel) return;
        btn.disabled = true; $("#teamErr").textContent = "";
        try { await saveMyTeam(sel.id); closeSheet(); if (then) then(); }
        catch (err) { if ($("#teamErr")) { $("#teamErr").textContent = teamError(err); btn.disabled = false; } }
    };
}
// The line about your team at the top of the Hunt tab
function teamDash() {
    const t = myTeam();
    return t ? `<div class="team-line">${teamChip(t)}<span>${t.points} team pts · ${plural(t.players.length, "player")}</span></div>` : "";
}
function teamCard() {
    const mode = teamMode();
    if (!mode || !state.rosterLoaded || myTeam() || !isOpen()) return "";
    if (mode === "choose") return `<div class="practice-card"><div><b>Choose your team.</b> You need one before you can post.</div><button type="button" class="btn small teal" data-pickteam>Choose</button></div>`;
    return `<div class="practice-card"><div>${mode === "random" ? "<b>This is a team hunt.</b> You'll be put on a team when you post."
        : "<b>You're not on a team yet.</b> The organizer will put you on one. You can start now, and your points will count once you're on a team."}</div></div>`;
}
const wireTeamCard = () => $$("#tab-hunt [data-pickteam]").forEach(b => b.onclick = () => openTeamPicker());

// ---------------- leaderboard, map legend and map groups ----------------
function renderTeamRanks() {
    const mine = myTeam(), medal = ["🥇", "🥈", "🥉"], kind = gameKind();
    const sub = t => kind === "collect" ? plural(t.count, "find")
        : kind === "charades" ? plural(t.sets, "set") + (chSet().guess ? ` · ${t.guessed} guessed` : "")
            : `${t.stops.size} of ${state.stops.length} stops`;
    const names = new Map(Object.entries(state.roster).map(([id, r]) => [id, r && r.username]));
    state.board.forEach(u => names.set(u.uid, u.username));
    const loose = [...names].filter(([id]) => !teamOf(id)).map(([, n]) => n || "Player").sort((a, b) => a.localeCompare(b));
    $("#tab-ranks").innerHTML = `<div class="wrap"><div class="sect-row" style="margin-top:0"><div class="sect">Leaderboard · ${plural(state.teamBoard.length, "team")}</div>
      ${canEdit(state.meta) && !state.spectator ? `<button type="button" class="btn small ghost" id="ranksTeams">Manage teams</button>` : ""}</div>
    ${state.teamBoard.map((t, i) => `<div class="rank team ${mine === t ? "me" : ""}">
      <div class="pos ${i < 3 && t.points ? "m" : ""}">${i < 3 && t.points ? medal[i] : i + 1}</div>
      <div class="av" style="background:${t.color};color:${textOn(t.color)}">${esc(t.name[0].toUpperCase())}</div>
      <div class="nm">${esc(t.name)}<small>${plural(t.players.length, "player")} · ${sub(t)}</small>${t.players.length ? `<small class="mates">${t.players.map(esc).join(", ")}</small>` : ""}</div>
      <div class="sc">${t.points}</div></div>`).join("")}
    ${loose.length ? `<div class="sect">Not on a team yet</div><p class="hint" style="margin:0 2px">${loose.map(esc).join(", ")}. Their points will count once they're on a team.</p>` : ""}
    <p class="hint" style="text-align:center;margin-top:14px">A team's score adds up its players' points. Ties go to whichever team got there first.</p></div>`;
    if ($("#ranksTeams")) $("#ranksTeams").onclick = () => openTeamManager(state.gameId);
}
function renderTeamLegend() {
    const el = $("#legendTeams"); if (!el) return;
    const on = !!teamMode();
    $("#legendPosts").classList.toggle("hidden", on); el.classList.toggle("hidden", !on);
    el.style.opacity = state.hidePosts ? ".4" : "";
    if (!on) { el.innerHTML = ""; return; }
    const dot = (c, n) => `<div><i style="background:${c}"></i><span>${esc(n)}</span></div>`;
    const loose = shownPosts().some(p => state.stopById[p.locId] && postVisible(p) && !teamOf(p.uid));
    el.innerHTML = teamsOf(state.meta).map(t => dot(t.color, t.name)).join("") + (loose ? dot(NO_TEAM, "No team yet") : "");
}
// A numbered circle on the map gets a ring showing which teams' posts are in it.
function clusterRing(posts) {
    if (!teamMode()) return "";
    const by = new Map(); posts.forEach(p => { const c = playerColor(p); by.set(c, (by.get(c) || 0) + 1); });
    let at = 0;
    const cuts = [...by].sort((a, b) => b[1] - a[1]).map(([c, n]) => { const a = at; at += 360 * n / posts.length; return `${c} ${a.toFixed(1)}deg ${at.toFixed(1)}deg`; });
    return ` style="background:conic-gradient(${cuts.join(",")})"`;
}

// ---------------- organizer: put players on teams ----------------
async function openTeamManager(id) {
    const m = state.gamesMeta[id]; if (!m || !teamMode(m)) return;
    const base = envPath(id) + "/roster", teams = teamsOf(m), mode = teamMode(m), known = t => teams.some(x => x.id === t);
    let roster = {}, posters = {}, ref = null, alive = true;
    $("#sheetPanel").innerHTML = `<div class="grab"></div><h2>Teams</h2>
    <p class="hint" style="font-size:14px">${nameHTML(m.name1, m.name2)} · ${TEAM_MODES[mode].label}. Moving a player moves all of their points too.</p>
    <form class="add-row" id="tmAdd"><input id="tmName" maxlength="20" placeholder="Add a player by username" aria-label="Username" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="btn small teal" type="submit">Add</button></form>
    <div class="err" id="tmErr" style="margin:0"></div><div id="tmList"><p class="hint">Loading players…</p></div>
    <div class="stack"><button class="btn ghost" type="button" id="tmDone">Done</button></div>`;
    $("#sheet").classList.remove("hidden"); $("#sheetPanel").scrollTop = 0;
    const err = e => { if (alive) $("#tmErr").textContent = e ? teamError(e) : ""; };
    const place = (pid, username, team) => db.ref(`${base}/${pid}`).set(clean({ username, team, ts: TS() }));
    const players = () => {   // everyone who has joined or posted
        const all = new Map(Object.entries(posters));
        Object.entries(roster).forEach(([pid, r]) => all.set(pid, (r && r.username) || "Player"));
        return [...all].map(([pid, name]) => { const t = roster[pid] && roster[pid].team; return { pid, name, team: known(t) ? t : "" }; })
            .sort((a, b) => a.name.localeCompare(b.name));
    };
    const draw = () => {
        const list = $("#tmList");
        if (!alive || !list || (document.activeElement && document.activeElement.matches("#tmList select"))) return;   // don't close an open menu
        const all = players(), loose = all.filter(p => !p.team);
        const row = p => `<div class="org-row"><span>${esc(p.name)}</span><select data-mv="${esc(p.pid)}" aria-label="Team for ${esc(p.name)}">
          ${!p.team || mode !== "random" ? `<option value="">No team</option>` : ""}${teams.map(t => `<option value="${esc(t.id)}" ${t.id === p.team ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select></div>`;
        const group = (head, ps) => `<div class="tm-head">${head}<small>${plural(ps.length, "player")}</small></div>${ps.map(row).join("")}`;
        list.innerHTML = (all.length ? "" : `<p class="hint">No one has joined yet. Players show up here when they open the hunt.</p>`) +
            (loose.length ? group("<b>Not on a team</b>", loose) + `<button type="button" class="btn small teal" id="tmFill" style="margin:8px 0">Place ${loose.length === 1 ? "this player" : `these ${loose.length}`} at random</button>` : "") +
            teams.map(t => group(teamChip(t), all.filter(p => p.team === t.id))).join("");
        $$("#tmList [data-mv]").forEach(s => {
            s.onblur = () => setTimeout(draw, 0);
            s.onchange = async () => {
                const p = all.find(x => x.pid === s.dataset.mv), to = s.value; err(null);
                try { await place(p.pid, p.name, to || undefined); } catch (e) { err(e); }
                s.blur(); draw();
            };
        });
        if ($("#tmFill")) $("#tmFill").onclick = async () => {
            const counts = teams.map(t => ({ id: t.id, n: all.filter(p => p.team === t.id).length })), u = {};
            const mix = loose.slice(); for (let i = mix.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[mix[i], mix[j]] = [mix[j], mix[i]]; }
            mix.forEach(p => { const t = smallestTeam(counts); t.n++; u[`${base}/${p.pid}`] = { username: p.name, team: t.id, ts: TS() }; });
            err(null);
            try { await db.ref().update(u); } catch (e) { err(e); }
        };
    };
    sheetCleanup = () => { alive = false; if (ref) ref.off(); };
    $("#tmDone").onclick = closeSheet;
    $("#tmAdd").onsubmit = async e => {
        e.preventDefault(); err(null);
        const name = $("#tmName").value.trim().replace(/^@/, ""); if (!name) return;
        if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) { $("#tmErr").textContent = "Usernames are 3–20 letters, numbers, or underscores."; return; }
        try {
            const pid = (await db.ref("usernames/" + name.toLowerCase()).once("value")).val();
            const prof = pid && (await db.ref("users/" + pid).once("value")).val();
            if (!alive) return;
            if (!prof) { $("#tmErr").textContent = "No player has that username. They need to create an account first."; return; }
            if (roster[pid]) { $("#tmErr").textContent = `${prof.username} is already on the list.`; return; }
            const counts = teams.map(t => ({ id: t.id, n: players().filter(p => p.team === t.id).length }));
            await place(pid, prof.username, mode === "random" ? smallestTeam(counts).id : undefined);
            if (alive) $("#tmName").value = "";
        } catch (e2) { err(e2); }
    };
    ref = listen(() => db.ref(base), s => { roster = s.val() || {}; draw(); }, "teams");
    try {
        const ps = (await db.ref(envPath(id) + "/posts").once("value")).val() || {};
        Object.values(ps).forEach(p => { if (p && p.uid) posters[p.uid] = p.username; });
        draw();
    } catch { }
}

// ---------------- organizer: team settings in the hunt editor ----------------
function newTeam(teams) {   // the next unused color, named after it
    const [name, color] = TEAM_COLORS.find(([, c]) => !teams.some(t => t.color === c)) || TEAM_COLORS[0];
    return { id: newId("t"), name: name + " Team", color };
}
function renderEditorTeams() {
    const d = state.draft, m = d.meta, el = $("#edTeams"), on = !!m.teamMode;
    el.innerHTML = `<label class="check" style="margin:0"><input type="checkbox" id="ed_teams" ${on ? "checked" : ""}>
<span><b>Play in teams.</b> The leaderboard shows team scores, and posts on the map are colored by team. Everyone still sees every post.</span></label>
    ${on ? `<label class="field" style="margin:14px 0 0"><span>How players get on a team</span><select id="ed_teamMode">${Object.entries(TEAM_MODES).map(([k, v]) => `<option value="${k}" ${k === m.teamMode ? "selected" : ""}>${v.label}</option>`).join("")}</select>
<div class="hint">${TEAM_MODES[m.teamMode].hint}${m.teamMode === "assign" ? "" : " Use the <b>Teams</b> button on the hunt after you save."}</div></label>
    <div class="q-edit-label" style="margin-top:14px">Teams</div>
    ${d.teams.map((t, i) => `<div class="team-row"><input type="color" data-tcolor="${i}" value="${t.color}" aria-label="Color for team ${i + 1}"><input data-tname="${i}" maxlength="30" value="${esc(t.name)}" placeholder="Team name" aria-label="Name of team ${i + 1}">
      ${d.teams.length > TEAM_MIN ? `<button type="button" class="q-x" data-tdel="${i}" aria-label="Remove ${esc(t.name || "this team")}">×</button>` : ""}</div>`).join("")}
    ${d.teams.length < TEAM_MAX ? `<button type="button" class="linkbtn" id="ed_teamAdd">+ Add a team</button>` : ""}` : ""}`;
    $("#ed_teams").onchange = e => {
        m.teamMode = e.target.checked ? "choose" : null;
        while (m.teamMode && d.teams.length < TEAM_MIN) d.teams.push(newTeam(d.teams));
        renderEditorTeams();
    };
    if (!on) return;
    $("#ed_teamMode").onchange = e => { m.teamMode = e.target.value; renderEditorTeams(); };
    $$("#edTeams [data-tname]").forEach(x => x.oninput = () => { d.teams[+x.dataset.tname].name = x.value; });
    $$("#edTeams [data-tcolor]").forEach(x => x.oninput = () => { d.teams[+x.dataset.tcolor].color = x.value; });
    $$("#edTeams [data-tdel]").forEach(b => b.onclick = () => { d.teams.splice(+b.dataset.tdel, 1); renderEditorTeams(); });
    if ($("#ed_teamAdd")) $("#ed_teamAdd").onclick = () => { d.teams.push(newTeam(d.teams)); renderEditorTeams(); };
}
function teamProblem(d) {   // what's wrong with the team settings, if anything
    if (!d.meta.teamMode) return "";
    const names = d.teams.map(t => t.name.trim().toLowerCase());
    if (names.some(n => !n)) return "Give every team a name.";
    if (new Set(names).size < names.length) return "Two teams have the same name. Change one of them.";
    if (new Set(d.teams.map(t => t.color.toLowerCase())).size < d.teams.length) return "Two teams have the same color. Change one of them so the map is easy to read.";
    return "";
}
const teamSettings = d => d.meta.teamMode ? {
    teamMode: d.meta.teamMode,
    teams: Object.fromEntries(d.teams.map((t, i) => [t.id, { name: t.name.trim().slice(0, 30), color: t.color.toLowerCase(), order: i }]))
} : {};
