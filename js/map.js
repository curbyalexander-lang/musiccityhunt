// Photo Hunt: Photo thumbnails and the Leaflet map.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ---------------- photos ----------------
function loadThumb(id) {
    const key = state.gameId + "/" + id;
    if (thumbCache.has(key)) return thumbCache.get(key);
    const pr = db.ref(`${envPath()}/thumbs/${id}`).once("value").then(s => s.val()).catch(() => null);
    thumbCache.set(key, pr); return pr;
}
async function openPhoto(p) {
    if (!p) return;
    $("#lbImg").classList.toggle("hidden", !!p.noPhoto);
    if (p.noPhoto) {
        const mineOrMod = p.uid === uid() || canEdit(state.meta);
        $("#lbCap").innerHTML = `<b>${esc(p.username)}</b>${teamTag(p.uid)} at ${esc(postLabel(p))}<br>Answered the question${p.correct === true ? " correctly" : ""}.` +
            (p.answer && mineOrMod ? `<br><i>${esc(p.answer)}</i>` : "") + (p.caption ? `<br>${esc(p.caption)}` : "");
        $("#lightbox").classList.remove("hidden");
        return;
    }
    const s = { name: postLabel(p) }, at = isStops() ? " at " : " · ";
    const lb = $("#lightbox"), img = $("#lbImg");
    if (p.practice) {
        img.src = p.full;
        $("#lbCap").innerHTML = `<b>${esc(p.username)}</b>${teamTag(p.uid)}${at}${esc(s.name)} · practice<br>${esc(p.caption || "")}`;
        lb.classList.remove("hidden");
        return;
    }
    img.src = (await loadThumb(p.id)) || "";
    $("#lbCap").innerHTML = `<b>${esc(p.username)}</b>${teamTag(p.uid)}${at}${esc(s.name)}<br>${esc(p.caption || "")}`;
    lb.classList.remove("hidden");
    const full = (await db.ref(`${envPath()}/photos/${p.id}`).once("value")).val();
    if (full && !lb.classList.contains("hidden")) img.src = full;
}

// ---------------- map ----------------
function addBaseLayers(m, el) {
    if (!SHOW_TILES) { el.classList.add("notiles"); return; }
    let lastLoad = 0, note = null;
    const watch = layer => layer.on("tileload", () => { lastLoad = Date.now(); if (note) { note.remove(); note = null; } });
    const streetsMain = watch(L.tileLayer(TILE_URL, { attribution: TILE_ATTR, maxZoom: 22, maxNativeZoom: 20 }));
    const streetsAlt = watch(L.tileLayer(STREET_ALT_URL, { attribution: STREET_ALT_ATTR, maxZoom: 22, maxNativeZoom: 19 }));
    const streets = L.layerGroup([streetsMain]);
    // If the first street map refuses to load, switch to the backup source.
    let errs = 0, swapped = false;
    streetsMain.on("tileerror", () => {
        if (swapped || lastLoad) return;
        if (++errs >= 3) { swapped = true; streets.clearLayers(); streets.addLayer(streetsAlt); }
    });
    const sat = L.layerGroup([
        watch(L.tileLayer(SAT_URL, { attribution: SAT_ATTR, maxZoom: 22, maxNativeZoom: 19 })),
        watch(L.tileLayer(LABELS_URL, { attribution: TILE_ATTR, maxZoom: 22, maxNativeZoom: 20 }))
    ]);
    let box = null;
    const Toggle = L.Control.extend({
        options: { position: "topleft" }, onAdd() {
            box = L.DomUtil.create("div", "basemap");
            box.innerHTML = '<button type="button" data-b="streets">Streets</button><button type="button" data-b="satellite">Satellite</button>';
            L.DomEvent.disableClickPropagation(box);
            box.querySelectorAll("button").forEach(b => b.onclick = () => choose(b.dataset.b));
            return box;
        }
    });
    new Toggle().addTo(m);
    function choose(which) {
        m.removeLayer(streets); m.removeLayer(sat);
        (which === "satellite" ? sat : streets).addTo(m);
        box.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.b === which));
        writeLS("photohunt-basemap", which);
        const t0 = Date.now();
        setTimeout(() => {
            if (lastLoad >= t0 || note || !el.isConnected) return;
            note = document.createElement("div");
            note.className = "map-note tiles-fail";
            note.textContent = navigator.onLine === false
                ? "Map images can't load because this device is offline. The stops and posts still work."
                : "Map images aren't loading. If you opened this inside a preview window, download the file and open it in Chrome, Safari or Edge instead. A school or work network can also block map images.";
            el.appendChild(note);
        }, 8000);
    }
    choose(readLS("photohunt-basemap") === "satellite" ? "satellite" : "streets");
}
function stopIcon(s, found) {
    const cls = state.meta && s.id === state.meta.homeId ? "hotel" : (found ? "found" : "");
    return L.divIcon({ className: "", html: `<div class="stop-pin ${cls}"><b>${found ? "✓" : s.points}</b></div>`, iconSize: [34, 34], iconAnchor: [4, 34], popupAnchor: [13, -30] });
}
function ensureMap() {
    if (map) { setTimeout(() => { map.invalidateSize(); updateMapLayers(); }, 50); return; }
    map = L.map("map", { zoomControl: false, maxZoom: 22 }).setView([36.1627, -86.7816], 11);
    addBaseLayers(map, $("#map"));
    // Buttons along the top of the map: zoom out to everything, and show or hide players' posts
    const Tools = L.Control.extend({
        options: { position: "topleft" }, onAdd() {
            const d = L.DomUtil.create("div", "map-tools");
            d.innerHTML = '<button type="button" id="mtAll">⤢ Show all</button><button type="button" id="mtPosts">Hide posts</button>';
            L.DomEvent.disableClickPropagation(d);
            d.querySelector("#mtAll").onclick = () => { map.closePopup(); fitAll(); };
            d.querySelector("#mtPosts").onclick = () => { state.hidePosts = !state.hidePosts; map.closePopup(); updateMapLayers(); };
            return d;
        }
    });
    new Tools().addTo(map);
    if (!SHOW_TILES) {
        const note = document.createElement("div");
        note.className = "map-note";
        note.textContent = "Street and satellite maps can't load in this preview. They appear when the app runs from your own website or from the downloaded file.";
        $("#tab-map").appendChild(note);
    }
    L.control.zoom({ position: "topright" }).addTo(map);
    stopLayer = L.layerGroup().addTo(map);
    postLayer = L.layerGroup().addTo(map);
    map.on("zoomend", () => updateMapLayers(true));
    map.on("popupopen", e => { openPop = e.popup; });
    map.on("popupclose", e => {
        if (openPop === e.popup) openPop = null;
        if (mapRedrawDue) setTimeout(() => { if (mapRedrawDue) updateMapLayers(); }, 0);
    });
    map.on("click", e => {
        if (!simOK()) return;
        state.sim = { lat: e.latlng.lat, lng: e.latlng.lng, acc: 5, ts: Date.now() };
        updateMeMarker(); render(); toast(state.practice ? "Practice location set. Check the Hunt tab for stops you can post at." : "Test location set", 2600);
    });
    mapNeedsFit = true;
    updateMapLayers(); updateMeMarker();
    setTimeout(() => { map.invalidateSize(); if (mapNeedsFit) updateMapLayers(); }, 60);
}
function fitAll() {   // returns false when there's nothing to show yet
    const pts = (isStops() ? state.stops.map(s => [s.lat, s.lng]) : [])
        .concat(state.hidePosts ? [] : shownPosts().filter(p => typeof p.lat === "number" && state.stopById[p.locId] && postVisible(p)).map(p => [p.lat, p.lng]));
    if (pts.length) { map.fitBounds(L.latLngBounds(pts).pad(0.08), { maxZoom: 17 }); return true; }
    const me = currentPos();
    if (me) { map.setView([me.lat, me.lng], 14); return true; }
    return false;
}
// Redrawing the pins closes any open pop-up, so while one is open, new posts wait until it's closed.
// A pop-up for a post that has since been deleted doesn't hold anything up.
let openPop = null, mapRedrawDue = false;
const popInUse = () => !!openPop && state.tab === "map" && (openPop._postIds || []).every(id => findPost(id));
function updateMapLayers(force) {
    if (!map || screen !== "screen-main") return;
    if (!force && popInUse()) { mapRedrawDue = true; return; }
    mapRedrawDue = false;
    stopLayer.clearLayers(); postLayer.clearLayers();
    const counts = {};
    state.posts.forEach(p => counts[p.locId] = (counts[p.locId] || 0) + 1);
    const stopsKind = isStops();
    ["#legendStop", "#legendFound"].forEach(x => { const el = $(x); if (el) el.classList.toggle("hidden", !stopsKind); });
    if (stopsKind) state.stops.forEach(s => {
        const f = state.myFound.has(s.id);
        if (unlockMode(s) !== "none") L.circle([s.lat, s.lng], { radius: stopRadius(s), color: f ? "#1f8a84" : "#e2553b", weight: 1, fillOpacity: .07, dashArray: unlockMode(s) === "code" ? "5 5" : null, interactive: false }).addTo(stopLayer);
        const sm = L.marker([s.lat, s.lng], { icon: stopIcon(s, f), zIndexOffset: 500 }).addTo(stopLayer);
        if (!SHOW_TILES) sm.bindTooltip(s.name.replace(/ \(.*\)/, ""), { permanent: true, direction: "right", offset: [14, -18], className: "stop-label" });
        sm.bindPopup(`<div class="pop-nm">${esc(s.name)}</div><div class="pop-sub">${s.points} pts${s.task ? " · " + esc(s.task) : ""}<br>${counts[s.id] || 0} post${counts[s.id] === 1 ? "" : "s"} so far${teamStopLine(s) ? "<br>" + teamStopLine(s) : ""}</div><a href="${dirUrl(s)}" target="_blank" rel="noopener">Directions ›</a>`);
    });
    // Dots closer than about a fingertip on screen are drawn as one numbered circle.
    // Tapping it lists those posts. Groups are recalculated every time the zoom changes.
    const zoom = map.getZoom(), groups = [];
    const tb = document.getElementById("mtPosts");
    if (tb) { tb.textContent = state.hidePosts ? "Show posts" : "Hide posts"; tb.classList.toggle("on", !!state.hidePosts); }
    const lp = document.getElementById("legendPosts");
    if (lp) lp.style.opacity = state.hidePosts ? ".4" : "";
    renderTeamLegend();
    shownPosts().forEach(p => {
        if (state.hidePosts) return;
        if (typeof p.lat !== "number" || !state.stopById[p.locId] || !postVisible(p)) return;
        const pt = map.project([p.lat, p.lng], zoom);
        const g = groups.find(g => g.pt.distanceTo(pt) < 26);
        if (g) g.posts.push(p); else groups.push({ pt, posts: [p] });
    });
    groups.filter(g => g.posts.length > 1).forEach(g => {
        const n = g.posts.length;
        const lat = g.posts.reduce((a, p) => a + p.lat, 0) / n, lng = g.posts.reduce((a, p) => a + p.lng, 0) / n;
        const mk = L.marker([lat, lng], { zIndexOffset: 800, icon: L.divIcon({ className: "", html: `<div class="post-cluster${teamMode() ? " teams" : ""}"${clusterRing(g.posts)}><span>${n}</span></div>`, iconSize: [32, 32], iconAnchor: [16, 16] }) }).addTo(postLayer);
        const canZoom = zoom < map.getMaxZoom() - 1;
        mk.bindPopup(`<div class="pop-nm">${n} posts here</div>
            ${canZoom ? `<button type="button" class="linkbtn" data-zoomin style="padding:2px 0 6px">Zoom in to spread them out ›</button>` : ""}
            <div class="pop-list">${g.posts.map(p => `<button type="button" class="pop-item" data-pid="${esc(p.id)}">
                ${p.noPhoto ? `<span class="pop-th q">❓</span>` : `<span class="pop-th" data-th="${esc(p.id)}"></span>`}
                <span class="pop-txt"><b>${esc(p.username)}${teamTag(p.uid)}</b><small>${esc(postLabel(p))} · ${ago(p.ts)}</small>${p.caption ? `<span>${esc(p.caption)}</span>` : ""}</span>
            </button>`).join("")}</div>`, { maxHeight: 280, minWidth: 230, autoPanPaddingTopLeft: L.point(12, 64), autoPanPaddingBottomRight: L.point(12, 60) });
        mk.getPopup()._postIds = g.posts.map(p => p.id);
        mk.on("popupopen", ev => {
            const el = ev.popup.getElement();
            el.querySelectorAll("[data-th]").forEach(t => loadThumb(t.dataset.th).then(u => { if (u) t.style.backgroundImage = `url(${u})`; }));
            el.querySelectorAll("[data-pid]").forEach(b => b.onclick = () => openPhoto(findPost(b.dataset.pid)));
            const zb = el.querySelector("[data-zoomin]");
            if (zb) zb.onclick = () => { map.closePopup(); map.setView([lat, lng], Math.min(map.getMaxZoom(), zoom + 3)); };
        });
    });
    groups.filter(g => g.posts.length === 1).map(g => g.posts[0]).forEach(p => {
        const mk = L.marker([p.lat, p.lng], { zIndexOffset: 800, icon: L.divIcon({ className: "", html: `<div class="post-dot" style="background:${playerColor(p)}"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] }) }).addTo(postLayer);
        mk.bindPopup(`${p.noPhoto ? `<div class="pop-q">❓ Answered the question${p.correct === true ? " correctly" : ""}</div>` : `<div class="pop-ph" data-pop="${esc(p.id)}"></div>`}<div class="pop-nm">${esc(p.username)}${teamTag(p.uid)}</div><div class="pop-sub">${esc(postLabel(p))} · ${ago(p.ts)}</div>${p.caption ? `<div style="margin-top:4px">${esc(p.caption)}</div>` : ""}`, { autoPanPaddingTopLeft: L.point(12, 64), autoPanPaddingBottomRight: L.point(12, 60) });
        mk.getPopup()._postIds = [p.id];
        mk.on("popupopen", ev => {
            const el = ev.popup.getElement().querySelector("[data-pop]");
            loadThumb(p.id).then(u => { if (u && el) el.style.backgroundImage = `url(${u})`; });
            if (el) el.onclick = () => openPhoto(p);
        });
    });
    if (mapNeedsFit && $("#map").offsetWidth && fitAll()) mapNeedsFit = false;
}
function updateMeMarker() {
    if (!map) return;
    const p = currentPos();
    if (!p) return;
    if (!meMarker) {
        meAcc = L.circle([p.lat, p.lng], { radius: p.acc || 10, color: "#2f7cf6", weight: 1, fillOpacity: .1, interactive: false }).addTo(map);
        meMarker = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000 }).addTo(map);
    } else {
        meMarker.setLatLng([p.lat, p.lng]); meAcc.setLatLng([p.lat, p.lng]).setRadius(p.acc || 10);
    }
}
