// Photo Hunt: Demo mode: an in-browser stand-in for Firebase with sample players and hunts.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// DEMO MODE: an in-browser stand-in for Firebase, saved in this browser
// ============================================================================
const DEMO_KEY = "photohunt-demo-v4";
function makeFakeFirebase() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DEMO_KEY) || "null"); } catch { }
    const TSV = { ".sv": "timestamp" }, tree = (saved && saved.tree) || {}, subs = new Set();
    const parts = p => String(p || "").split("/").filter(Boolean);
    const read = p => parts(p).reduce((o, k) => (o && typeof o === "object") ? o[k] : undefined, tree);
    const clone = v => v === undefined ? null : JSON.parse(JSON.stringify(v));
    const fill = v => (v && typeof v === "object")
        ? (Array.isArray(v) ? v.map(fill) : v[".sv"] === "timestamp" ? Date.now() : Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, fill(x)])))
        : v;
    const prune = ks => {   // remove empty parents, like Firebase does
        for (let n = ks.length - 1; n > 0; n--) {
            const parent = ks.slice(0, n - 1).reduce((o, k) => o && o[k], tree), key = ks[n - 1];
            const node = parent && parent[key];
            if (node && typeof node === "object" && !Object.keys(node).length) delete parent[key]; else break;
        }
    };
    const write = (p, v) => {
        const ks = parts(p); if (!ks.length) return;
        let o = tree;
        for (const k of ks.slice(0, -1)) { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; }
        if (v == null) { delete o[ks[ks.length - 1]]; prune(ks); } else o[ks[ks.length - 1]] = fill(v);
    };
    const accounts = {};
    if (saved && saved.accounts) for (const [k, a] of Object.entries(saved.accounts)) accounts[k] = { pass: a.pass, user: mkUser(k, a.uid, a.email) };
    let current = saved && saved.current && accounts[saved.current] ? accounts[saved.current].user : null;
    let listener = null, saveT = null;
    function mkUser(k, id, email) { return { uid: id, email, delete: async () => { delete accounts[k]; current = null; persist(); } }; }
    function persist() {
        clearTimeout(saveT);
        saveT = setTimeout(() => {
            try {
                const t = JSON.parse(JSON.stringify(tree));
                // full-size photos aren't kept (too big for browser storage); sample photos are redrawn on load
                for (const g of Object.values(t.games || {})) for (const env of Object.values(g || {})) {
                    if (!env || typeof env !== "object") continue;
                    delete env.photos;
                    if (env.thumbs) for (const k of Object.keys(env.thumbs)) if (k.startsWith("seed")) delete env.thumbs[k];
                }
                const acc = {};
                for (const [k, a] of Object.entries(accounts)) acc[k] = { pass: a.pass, uid: a.user.uid, email: a.user.email };
                localStorage.setItem(DEMO_KEY, JSON.stringify({ tree: t, accounts: acc, current: current ? current.email.toLowerCase() : null }));
            } catch { }
        }, 400);
    }
    const snap = (key, v) => ({
        key, val: () => clone(v), exists: () => v != null,
        forEach(fn) { if (v && typeof v === "object") Object.keys(v).forEach(k => fn(snap(k, v[k]))); }
    });
    const notify = () => { subs.forEach(s => s.cb(snap(s.key, read(s.path)))); persist(); };
    let n = 0;
    const newKey = () => "d" + Date.now().toString(36) + (n++).toString(36).padStart(4, "0");
    const ref = (path = "") => {
        const key = parts(path).pop() || null, mine = [];
        const r = {
            once: async () => snap(key, read(path)),
            set: async v => { write(path, v); notify(); },
            remove: async () => { write(path, null); notify(); },
            update: async u => { Object.entries(u).forEach(([p, v]) => write(path ? path + "/" + p : p, v)); notify(); },
            push: () => ({ key: newKey() }),
            orderByChild: () => r,
            on: (ev, cb) => { const s = { path, key, cb }; subs.add(s); mine.push(s); setTimeout(() => { if (subs.has(s)) cb(snap(key, read(path))); }, 0); },
            off: () => mine.forEach(s => subs.delete(s))
        };
        return r;
    };
    const fire = () => { persist(); listener && listener(current); };
    const authErr = code => Object.assign(new Error(code), { code });
    const auth = {
        get currentUser() { return current; },
        onAuthStateChanged(cb) { listener = cb; setTimeout(() => cb(current), 0); },
        async signInWithEmailAndPassword(email, pass) {
            const a = accounts[email.toLowerCase()];
            if (!a || a.pass !== pass) throw authErr("auth/invalid-credential");
            current = a.user; fire(); return { user: current };
        },
        async createUserWithEmailAndPassword(email, pass) {
            const k = email.toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(email)) throw authErr("auth/invalid-email");
            if (pass.length < 6) throw authErr("auth/weak-password");
            if (accounts[k]) throw authErr("auth/email-already-in-use");
            const user = mkUser(k, "u_" + k.replace(/[^a-z0-9]/g, "_"), email);
            accounts[k] = { pass, user }; current = user; persist(); return { user };
        },
        async sendPasswordResetEmail() { },
        async signOut() { current = null; fire(); }
    };
    const db = { ref };
    return {
        initializeApp() { }, auth: () => auth, database: Object.assign(() => db, { ServerValue: { TIMESTAMP: TSV } }),
        _write: write, _read: read, _fresh: !saved
    };
}

function demoPhoto(title, sub, hue, w) {
    const h = Math.round(w * 0.75), c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, `hsl(${hue} 55% 46%)`); gr.addColorStop(1, `hsl(${(hue + 40) % 360} 60% 26%)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.arc(w * .8, h * .28, h * .2, 0, 7); g.fill();
    g.fillStyle = "rgba(0,0,0,.24)";
    let x = 0, seed = hue * 13 + title.length * 7;
    while (x < w) {
        seed = (seed * 9301 + 49297) % 233280; const bw = w * (.05 + .07 * seed / 233280);
        seed = (seed * 9301 + 49297) % 233280; const bh = h * (.12 + .3 * seed / 233280);
        g.fillRect(x, h - bh, bw, bh); x += bw + 2;
    }
    g.fillStyle = "#fff"; g.textAlign = "center";
    g.font = `800 ${Math.round(w / 13)}px Inter, system-ui, sans-serif`; g.fillText(title, w / 2, h * .46, w * .92);
    g.globalAlpha = .9; g.font = `600 ${Math.round(w / 28)}px Inter, system-ui, sans-serif`; g.fillText(sub, w / 2, h * .46 + w / 15, w * .92);
    g.globalAlpha = .7; g.font = `700 ${Math.round(w / 40)}px Inter, system-ui, sans-serif`; g.fillText("SAMPLE PHOTO", w / 2, h * .88);
    return c.toDataURL("image/jpeg", .72);
}

function seedDemo() {
    const fb = firebase, w = fb._write, g = DEFAULT_GAME, env = `games/${g.id}/sandbox`;
    const defaults = Object.fromEntries(g.stops.map(s => [s.id, s]));
    if (fb._fresh) {
        w(`gameMeta/${g.id}`, { ...g.meta, owner: "seed_owner", created: Date.now() - 86400000 });
        const so = {}; g.stops.forEach((s, i) => { const { id, ...r } = s; so[id] = { ...r, order: i }; });
        // one stop of each unlock and question type, so the demo shows them all
        so.ryman = { ...so.ryman, radius: 30, photo: "optional",
            q: { type: "mc", prompt: "What was the Ryman first built as?", options: ["A theater", "A church", "A train station"], answer: 1, must: true } };
        so.parthenon = { ...so.parthenon, verify: "none", photo: "none", about: "Honor system: you can finish this stop from anywhere",
            q: { type: "tf", prompt: "Nashville's Parthenon is a full-scale replica of the one in Athens.", answer: true, must: true } };
        so.cmhof = { ...so.cmhof, verify: "code", code: "GUITAR", about: "Indoor stop. The code word for this demo is GUITAR" };
        so.wwii = { ...so.wwii, radius: 500,
            q: { type: "match", prompt: "Match each president to his Tennessee home.", pairs: [["Andrew Jackson", "The Hermitage"], ["James K. Polk", "Polk Place"], ["Andrew Johnson", "Greeneville"]], must: true } };
        so.bna = { ...so.bna, radius: 1200,
            q: { type: "short", prompt: "What three-letter code does Nashville's airport use?", accept: ["bna"], must: true } };
        w(`gameStops/${g.id}`, so);
        // [player, stop, caption, minutes ago]
        const posts = [
            ["mapnerd", "parthenon", "Athena is 42 feet tall. I am not.", 300],
            ["mapnerd", "wwii", "Pushed the granite globe. It moved!", 250],
            ["mapnerd", "polk-tomb", "Paying respects to No. 11.", 220],
            ["mapnerd", "polk-death", "The house is gone. The marker stays.", 205],
            ["mapnerd", "cmhof", "Full diva. No regrets.", 150],
            ["honkytonk_hist", "ryman", "Sang on the steps. A tourist clapped.", 280],
            ["honkytonk_hist", "cmhof", "Diva pose, piano-key windows behind me.", 240],
            ["honkytonk_hist", "ped-bridge", "Best skyline view in town.", 190],
            ["honkytonk_hist", "nashborough", "Where Nashville started, more or less.", 170],
            ["polk_fan_11", "polk-tomb", "Pilgrimage complete.", 130],
            ["polk_fan_11", "polk-death", "Two Polk stops, 250 meters apart.", 110],
            ["ssed_dave", "sheraton", "Badge on, hunt on.", 400],
            ["ssed_dave", "fort-negley", "Cannon selfie, as assigned.", 90],
            ["ssed_dave", "ped-bridge", "Windy up here.", 45],
            ["civics_kate", "sheraton", "Day one check-in!", 380],
            ["civics_kate", "bna", "Airplane arms at baggage claim.", 360],
            ["civics_kate", "hermitage", "Scowling, as instructed.", 60]
        ];
        const now = Date.now();
        posts.forEach(([u, loc, cap, mins], i) => {
            const id = "seed" + String(i).padStart(3, "0"), s = defaults[loc], who = "seed_" + u;
            const j1 = Math.sin(i * 12.9898) * 0.0005, j2 = Math.cos(i * 78.233) * 0.0006;
            w(`usernames/${u}`, who);
            w(`users/${who}`, { username: u, created: now - 86400000 });
            w(`${env}/posts/${id}`, { uid: who, username: u, locId: loc, caption: cap, lat: +(s.lat + j1).toFixed(6), lng: +(s.lng + j2).toFixed(6), acc: 8, ts: now - mins * 60000 });
            w(`${env}/claims/${who}/${loc}`, id);
        });
        seedDemoNewKinds(w, now);
        seedDemoTeams(w, now, so);
    }
    // sample photos aren't stored between visits, so draw them each time
    for (const gid of Object.keys(fb._read("gameMeta") || {})) {
        const m = fb._read(`gameMeta/${gid}`) || {}, e = `games/${gid}/sandbox`;
        const posts = fb._read(`${e}/posts`) || {};
        for (const [id, p] of Object.entries(posts)) {
            if (!id.startsWith("seed")) continue;
            const s = fb._read(`gameStops/${gid}/${p.locId}`) || defaults[p.locId];
            if (!s) continue;
            const hue = (+id.replace(/\D/g, "") * 47) % 360;
            const [title, sub] = m.kind === "collect" ? [s.name, "Spotted by " + p.username]
                : m.kind === "charades" ? ["Scene " + (p.seq || 1), "Picture Charades"]
                    : [s.task || "Sample", String(s.name).replace(/ \(.*\)/, "")];
            w(`${e}/thumbs/${id}`, demoPhoto(title, sub, hue, 400));
            w(`${e}/photos/${id}`, demoPhoto(title, sub, hue, 900));
        }
    }
}
// Demo: a sample Find as many hunt and a sample Picture Charades hunt
function seedDemoNewKinds(w, now) {
    const C = "birds-and-trucks", H = "history-charades";
    w(`gameMeta/${C}`, { kind: "collect", name1: "Birds & Trucks", name2: "Count", tagline: "Photograph every bird and truck you spot around town. Each one scores.",
        status: "open", owner: "seed_owner", created: now - 2 * 86400000, geofence: 100, ppm: 10, homeLabel: "home base" });
    w(`gameStops/${C}`, { birds: { name: "Birds", points: 5, hint: "Any bird counts, even pigeons", order: 0 }, trucks: { name: "Trucks", points: 3, hint: "Pickups, food trucks, fire trucks…", order: 1 } });
    [["mapnerd", "birds", "Heron at Shelby Bottoms!", 200], ["mapnerd", "birds", "Pigeon convention on Broadway.", 150], ["mapnerd", "trucks", "Taco truck. Lunch solved.", 120],
     ["civics_kate", "trucks", "Fire truck parade!", 260], ["civics_kate", "trucks", "Monster truck at the fairgrounds.", 90], ["civics_kate", "birds", "Mockingbird, the state bird.", 70],
     ["civics_kate", "birds", "Ducks at Centennial Park.", 40], ["ssed_dave", "birds", "Goose standing guard.", 30]]
        .forEach(([u, t, cap, mins], i) => {
            const id = "seedc" + String(i).padStart(3, "0");
            w(`games/${C}/sandbox/posts/${id}`, { uid: "seed_" + u, username: u, locId: t, caption: cap, lat: +(36.1627 + Math.sin(i * 3.1) * 0.03).toFixed(6), lng: +(-86.7816 + Math.cos(i * 2.3) * 0.04).toFixed(6), acc: 8, ts: now - mins * 60000 });
        });
    w(`gameMeta/${H}`, { kind: "charades", name1: "Picture", name2: "Charades", tagline: "Act out your secret topic in 3 photos, then guess what everyone else acted out.",
        status: "open", owner: "seed_owner", created: now - 3 * 86400000, geofence: 100, ppm: 10, homeLabel: "home base",
        photosPerSet: 3, deal: "random", setsMax: 1, guessing: true, setPts: 30, guessPts: 10, actorPts: 5 });
    w(`gameStops/${H}`, {
        jack: { name: "Jack and the Beanstalk", alt: "jack & the beanstalk, beanstalk", order: 0 },
        tea: { name: "The Boston Tea Party", alt: "boston tea party", order: 1 },
        delaware: { name: "Washington Crossing the Delaware", alt: "crossing the delaware", order: 2 },
        tortoise: { name: "The Tortoise and the Hare", alt: "tortoise and hare", order: 3 },
        revere: { name: "Paul Revere's Ride", alt: "midnight ride of paul revere, paul revere", order: 4 },
        pigs: { name: "The Three Little Pigs", alt: "three little pigs", order: 5 }
    });
    [["mapnerd", "tea", ["Step 1: buy a lot of tea.", "Step 2: dress for the occasion.", "Step 3: splash!"], 300],
     ["civics_kate", "tortoise", ["The race begins.", "Someone took a nap…", "Slow and steady!"], 200],
     ["ssed_dave", "pigs", ["Straw was a bad idea.", "Sticks, also bad."], 60]]
        .forEach(([u, t, caps, mins], k) => caps.forEach((cap, i) => {
            const id = `seedh${k}${i}`;
            w(`games/${H}/sandbox/posts/${id}`, { uid: "seed_" + u, username: u, locId: t, seq: i + 1, caption: cap, lat: +(36.155 + k * 0.012 + i * 0.0006).toFixed(6), lng: +(-86.79 + k * 0.02 - i * 0.0005).toFixed(6), acc: 8, ts: now - (mins - i * 12) * 60000 });
        }));
    w(`games/${H}/sandbox/guesses/seed_mapnerd/tea/seed_civics_kate`, { ok: true, tries: 1, ts: now - 150 * 60000, username: "civics_kate" });
    w(`games/${H}/sandbox/guesses/seed_civics_kate/tortoise/seed_mapnerd`, { ok: true, tries: 2, ts: now - 100 * 60000, username: "mapnerd" });
    w(`games/${H}/sandbox/guesses/seed_mapnerd/tea/seed_honkytonk_hist`, { ok: false, tries: 1, ts: now - 90 * 60000, username: "honkytonk_hist" });
}

// Demo: a scavenger hunt played in teams, where players choose their own team
function seedDemoTeams(w, now, stops) {
    const T = "nashville-teams", env = `games/${T}/sandbox`;
    w(`gameMeta/${T}`, { name1: "Nashville", name2: "Teams", tagline: "The same city, played in teams. Pick a side and help it climb the leaderboard.",
        status: "open", owner: "seed_owner", created: now - 3600000, geofence: 100, ppm: 10, homeLabel: "the hotel", homeId: "sheraton", teamMode: "choose",
        teams: { red: { name: "Red Team", color: "#b71c2b", order: 0 }, blue: { name: "Blue Team", color: "#2456c7", order: 1 }, gold: { name: "Gold Team", color: "#f2b61c", order: 2 } } });
    w(`gameStops/${T}`, Object.fromEntries(["sheraton", "ryman", "ped-bridge", "polk-tomb", "nashborough", "fort-negley", "parthenon"].map(k => [k, { ...stops[k] }])));
    Object.entries({ mapnerd: "red", ssed_dave: "red", civics_kate: "blue", honkytonk_hist: "blue", polk_fan_11: "gold" })
        .forEach(([u, team], i) => w(`${env}/roster/seed_${u}`, { username: u, team, ts: now - (500 - i) * 60000 }));
    [["mapnerd", "ryman", "Red Team was here first.", 210], ["mapnerd", "polk-tomb", "Paying respects for the team.", 160], ["ssed_dave", "fort-negley", "Cannon selfie for Red.", 120],
     ["civics_kate", "ped-bridge", "Blue skies, Blue Team.", 190], ["civics_kate", "ryman", "Singing louder than Red.", 140], ["honkytonk_hist", "nashborough", "Fort secured.", 80],
     ["honkytonk_hist", "polk-tomb", "Hello again, No. 11.", 50], ["polk_fan_11", "polk-tomb", "Gold for Polk!", 100], ["polk_fan_11", "parthenon", "Athena is Team Gold.", 30]]
        .forEach(([u, loc, cap, mins], i) => {
            const id = "seedt" + String(i).padStart(3, "0"), s = stops[loc], who = "seed_" + u;
            w(`${env}/posts/${id}`, { uid: who, username: u, locId: loc, caption: cap, lat: +(s.lat + Math.sin(i * 12.9898) * 0.0005).toFixed(6), lng: +(s.lng + Math.cos(i * 78.233) * 0.0006).toFixed(6), acc: 8, ts: now - mins * 60000 });
            w(`${env}/claims/${who}/${loc}`, id);
        });
}

function prepDemoForm() {
    $("#demoNote").classList.remove("hidden");
    $("#segUp").click();
    $("#authUser").value = "demo_player";
    $("#authEmail").value = "demo@example.com";
    $("#authPass").value = "demo1234";
}
