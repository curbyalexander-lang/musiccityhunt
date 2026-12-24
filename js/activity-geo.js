// Photo Hunt: Export activity, map-based types: Where / Why there / Why does it matter, Best route, and Site a new stop.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// The kinds of activity, and which hunts each one fits
// ============================================================================
const ACT_TYPES = {
    photos: { label: "Photo patterns", blurb: "Sort the hunt's photos, ask questions, then make a claim with photos as evidence.", kinds: ["stops", "collect", "charades"] },
    where: { label: "Where, Why There, Why Does It Matter", blurb: "Read the map, explain why places are where they are, and weigh why it matters.", kinds: ["stops", "collect"] },
    route: { label: "Best route", blurb: "Plan the shortest route between stops, then compare it with the routes people took in the hunt.", kinds: ["stops"] },
    site: { label: "Site a new stop", blurb: "Set criteria, compare locations and defend the best place for a new stop.", kinds: ["stops"] }
};
const actType = a => Object.hasOwn(ACT_TYPES, a.type || "") ? a.type : "photos";
const isGeo = a => actType(a) !== "photos";
const ROUTE_MAX = 10, ROUTES_SHOWN = 4;
const ROUTE_STOPS = { elem: 5, middle: 6, high: 8, college: 10 };       // how many stops Best route starts with
const SITE_SPOTS = { elem: 2, middle: 2, high: 3, college: 3 };         // how many locations students compare
const SITE_CRITERIA = { elem: 3, middle: 3, high: 4, college: 4 };      // how many criteria they use
const SITE_WEIGHTS = ["high", "college"];                               // grade levels that weight their criteria
const SITE_START = ["Easy to get to", "Safe to visit", "Interesting to learn about"];   // filled in for elementary
const SITE_IDEAS = ["Easy to get to", "Safe to visit", "Tells an important story", "Open to everyone", "Works for people with disabilities", "Not too close to another stop", "Adds a missing point of view"];

// Suggested big questions
const GEO_QUESTIONS = {
    where: {
        elem: ["Where are these places, why are they there, and why does it matter?", "Why are these places where they are?"],
        middle: ["Where are these places, why are they there, and why does it matter?", "How does location shape what happens in a place?"],
        high: ["Where are these places, why are they there, and why does it matter?", "How do physical setting and human decisions explain this pattern?"],
        college: ["Where are these places, why are they there, and why does it matter?", "What processes produced this spatial pattern, and with what consequences?"]
    },
    route: {
        elem: ["What is the best way to visit every stop?"],
        middle: ["What is the best route, and what makes it the best?"],
        high: ["What makes a route the best one, and for whom?", "What is the best route, and what makes it the best?"],
        college: ["What does the best route optimize, and what does it trade away?", "What makes a route the best one, and for whom?"]
    },
    site: {
        elem: ["Where should we put a new stop?"],
        middle: ["Where should the next stop go, and why there?"],
        high: ["Where should the next stop go, and whose story should it add?", "Where should the next stop go, and why there?"],
        college: ["Where should the next stop go, and how should we decide?", "Whose places belong on this map, and who should choose?"]
    }
};
const actSuggestions = b => (isGeo(b) ? GEO_QUESTIONS[actType(b)] : ACT_QUESTIONS[b.kind])[b.band];

// ============================================================================
// Wording for each activity and grade level. Edit the text here to change what students see.
//   steps: h = heading, p = directions, w = the tool students use there, asks = questions to answer
//   In Best route, a step's soloP and soloAsks are used when there are no routes from the hunt to compare with.
// ============================================================================
const GEO_TEXT = {
    where: {
        elem: {
            times: ["10 to 15", "10 to 15", "10"],
            steps: [
                { h: "Where?", p: "Look at the map. Use words like near, far, north and south.", w: "pick", asks: ["Where is it? What is it close to?", "Which places are close together? Which one is far away?"] },
                { h: "Why there?", p: "Look around your place on the map for water, roads, parks and buildings.", asks: ["Why do you think people put it there?"] },
                { h: "Why does it matter?", p: "Think about the people who go there or live nearby.", asks: ["Who cares about this place? Why?", "What would change if it were somewhere else?"] }],
            claim: "Answer the big question. Tell what you saw on the map that helped you.", label: "My answer",
            tips: ["Practice with a place students know, such as the school: where is it, why there, and why does it matter?", "Find the arrow that points north together before you start.", "Let students point to the map and explain out loud before they write."]
        },
        middle: {
            times: ["15", "15", "15"],
            steps: [
                { h: "Where?", p: "Use the map and the distances to describe where things are.", w: "pick", asks: ["Describe its location in two ways: its distance and direction from another place, and what's around it.", "Where do you see places clustered together, gaps, or a place that stands alone?"] },
                { h: "Why there?", p: "Look for reasons on the map: water, roads, land use and what was there before.", asks: ["What might explain why your place is located there?", "What could you check to find out if you're right?"] },
                { h: "Why does it matter?", p: "Think about how a location helps some people and makes things harder for others.", asks: ["Who does this location affect, and how?", "What would be different if it were somewhere else?"] }],
            claim: "Answer the big question with a claim. Use at least two pieces of evidence from the map.", label: "My claim",
            tips: ["If students say a place is there because someone built it there, ask: why not two miles away?", "Give different groups different places, then compare reasons across the class.", "On a device, switch the map to Satellite to look at rivers, roads and land use."]
        },
        high: {
            times: ["15", "20", "15"],
            steps: [
                { h: "Where?", p: "Describe the pattern first, then focus on one place.", w: "pick", asks: ["What pattern do these places make? Point to clusters, gaps and outliers, with distances and directions as evidence.", "Describe your place's site (the land it's on) and its situation (how it connects to what's around it)."] },
                { h: "Why there?", p: "Location usually has more than one cause.", asks: ["Give two explanations for its location: one about the physical setting and one about human decisions.", "Which explanation is stronger? What source would help you test it?"] },
                { h: "Why does it matter?", p: "Consider consequences for different groups, then and now.", asks: ["Who benefits from this location, and who is left out or burdened by it?", "How might the area be different if this place were somewhere else?"] }],
            claim: "Make a claim that answers the big question. Support it with evidence from the map and at least one explanation you could test.", label: "Claim",
            tips: ["Site and situation are worth a quick example first: a fort on a bluff (site) near a river crossing (situation).", "Push for evidence: which feature on the map supports that explanation?", "Have students look up one explanation and report what they found."]
        },
        college: {
            times: ["15", "25", "20"],
            steps: [
                { h: "Where?", p: "Characterize the distribution, then select a case.", w: "pick", asks: ["How would you characterize this distribution? How does the pattern change with the scale of the map?", "Describe your case's site and situation. What can't this map show you?"] },
                { h: "Why there?", p: "Build rival explanations before you settle on one.", asks: ["Develop two competing explanations that draw on physical, economic, political or historical processes.", "What evidence would distinguish between them?"] },
                { h: "Why does it matter?", p: "Trace the consequences of location across groups and scales.", asks: ["What are the consequences of this location, for whom, and at what scale?", "What does this case suggest about the relationship between space and power?"] }],
            claim: "Advance an argument that answers the big question. Use spatial evidence, and say what would change your mind.", label: "Argument",
            tips: ["Remind students that the stops were chosen by an organizer, so the pattern is partly an artifact of the hunt.", "Have groups defend rival explanations for the same place.", "For preservice teachers, ask how they'd reword each question for the grade they'll teach."]
        }
    },
    route: {
        elem: {
            times: ["15 to 20", "10", "10"],
            steps: [
                { h: "Plan your route", p: "Plan a trip that visits every stop once. Try to make it short.", w: "route", asks: ["How did you pick which stop to visit next?"] },
                { h: "Compare", p: "Look at how people went during the hunt.", w: "compare", asks: ["Whose route was shorter? Why?"], soloP: "Trade routes with a partner.", soloAsks: ["Whose route was shorter? Why?"] },
                { h: "Think about a real trip", p: "The distances are in a straight line, like a bird flies.", asks: ["What could make a real trip longer?"] }],
            claim: "Answer the big question. Tell why your route is a good one.", label: "My answer",
            tips: ["Plan the first two stops together. Show students how to read the distance chart.", "Let students trace a route with a finger or string before they write it down.", "Celebrate different routes. Two routes can have the same length."]
        },
        middle: {
            times: ["20", "10", "15"],
            steps: [
                { h: "Plan your route", p: "Plan the shortest route you can that visits every stop once. Try at least two before you decide.", w: "route", asks: ["What strategy did you use to keep the route short?"] },
                { h: "Compare with the hunt", p: "See the order people visited these stops during the hunt.", w: "compare", asks: ["How is your route different from one of theirs? What might explain the difference?"], soloP: "Compare your route with a classmate's.", soloAsks: ["How are your routes different? Which choices made one shorter?"] },
                { h: "Decide what best means", p: "These distances are straight lines. Real trips follow streets.", asks: ["What would make a real trip longer or harder than the map shows?", "When might the shortest route not be the best one?"] }],
            claim: "Answer the big question with a claim. Use distances as evidence.", label: "My claim",
            tips: ["Always going to the nearest stop next feels right but often isn't shortest. Ask groups to test it.", "If a hunt route skipped stops, discuss how to compare it fairly.", "Extend it by checking one leg in a maps app to see how far it is by street."]
        },
        high: {
            times: ["20", "15", "20"],
            steps: [
                { h: "Plan your route", p: "Find the shortest route that visits every stop once. Test more than one strategy.", w: "route", asks: ["Describe two strategies you tried. Which worked better, and why?"] },
                { h: "Compare with the hunt", p: "These are the orders people visited these stops during the hunt.", w: "compare", asks: ["What do their choices suggest they cared about besides distance?", "If someone skipped stops, how could you compare the routes fairly?"], soloP: "Compare your route with two classmates'.", soloAsks: ["What did each person's strategy get right, and what did it miss?"] },
                { h: "Weigh the trade-offs", p: "Straight-line distance leaves out streets, barriers, cost, safety and time.", asks: ["Choose two factors the distances leave out. How would each one change your route?", "Who might need a different best route, and why?"] }],
            claim: "Make a claim that answers the big question. Say what you mean by best and what your route gives up.", label: "Claim",
            tips: ["Connect this to real planning: bus routes, deliveries and emergency services.", "Points can pull teams away from the shortest route. Ask whether the scoring shaped what people did.", "Have students redo the plan for someone who uses a wheelchair or takes the bus."]
        },
        college: {
            times: ["20", "15", "25"],
            steps: [
                { h: "Plan your route", p: "Minimize the total distance while visiting every stop once. Keep track of the strategies you test.", w: "route", asks: ["Compare the strategies you tested. How confident are you that your route is the shortest, and why?"] },
                { h: "Compare with the hunt", p: "These are the orders people visited these stops during the hunt.", w: "compare", asks: ["What do the differences suggest about wayfinding, incentives or knowledge of the place?", "What can't you infer from the order of visits alone?"], soloP: "Compare your route with two classmates'.", soloAsks: ["What assumptions did each strategy make about space?"] },
                { h: "Question the model", p: "Straight-line distance is a model of movement. Consider what it assumes.", asks: ["How would network distance, time, cost or accessibility change the result?", "Whose movement does your best route assume, and whose does it ignore?"] }],
            claim: "Answer the big question. Define what best optimizes, and evaluate the trade-offs.", label: "Argument",
            tips: ["This is a small traveling salesperson problem. Ten stops with a fixed start have 362,880 possible orders.", "Discuss how points and time limits shape behavior in ways a distance model can't show.", "For preservice teachers, discuss which math and geography standards the task could address."]
        }
    },
    site: {
        elem: {
            times: ["10", "10", "15", "10"],
            steps: [
                { h: "Study the map", p: "Look at where the stops are now.", asks: ["Where are there no stops?"] },
                { h: "Pick two spots", p: "Choose two places where a new stop could go. Mark them on the map.", w: "spots", asks: [] },
                { h: "Score your spots", p: "Give each spot 1, 2 or 3 points. Three is the best.", w: "score", asks: [] },
                { h: "Choose the best spot", p: "Which spot will you choose?", asks: ["What will people see or learn there?", "What photo should people take?"] }],
            claim: "Answer the big question. Tell why you picked this spot.", label: "My answer",
            tips: ["Start with places students know, such as a park, a library or a mural.", "Talk about what makes a place safe and easy to visit.", "Use the best ideas in your next hunt."]
        },
        middle: {
            times: ["10", "15", "10", "15"],
            steps: [
                { h: "Study the map", p: "Look at where the stops are now, and where they aren't.", asks: ["What kinds of places or parts of the area are missing?"] },
                { h: "Choose two locations", p: "Find two places where a new stop could go and mark them on the map.", w: "spots", asks: ["Why did you consider these two?"] },
                { h: "Compare them", p: "Decide what makes a good location. Write three criteria, then score each location from 1 (poor) to 3 (great).", w: "score", asks: [] },
                { h: "Design the stop", p: "Write what players will need.", asks: ["Write a short description of the stop.", "Write a photo challenge or a question for players."] }],
            claim: "Answer the big question. Use your criteria and the map to defend your choice.", label: "My claim",
            tips: ["Set the criteria as a class first if students need support.", "If the winning score doesn't feel right, ask which criterion is missing.", "Vote on the best ideas and add one to your next hunt."]
        },
        high: {
            times: ["10", "20", "15", "20"],
            steps: [
                { h: "Study the map", p: "Read the current stops as a set of choices.", asks: ["Which areas, communities or stories does this set leave out?"] },
                { h: "Choose three locations", p: "Identify three possible locations and mark them on the map. Research each one.", w: "spots", asks: ["What did you find out about each location, and from what sources?"] },
                { h: "Compare them", p: "Set four criteria. Give each a weight from 1 to 3 for how much it matters, then score each location from 1 (poor) to 3 (great).", w: "score", asks: ["Would a different weight change the result? What does that tell you?"] },
                { h: "Design the stop", p: "Write what players will need.", asks: ["Write a description of the stop.", "Write a question or photo challenge that makes players think about the place."] }],
            claim: "Make a claim that answers the big question. Defend your location with your criteria, and respond to someone who would prefer another one.", label: "Claim",
            tips: ["Planners use this method, called suitability analysis, to site parks, clinics and schools.", "Have groups with different top choices debate their weights.", "Ask who should be consulted before a place is added."]
        },
        college: {
            times: ["10", "25", "20", "25"],
            steps: [
                { h: "Study the map", p: "Analyze the current stops as a representation of the place.", asks: ["What does the current selection emphasize and omit? Whose choices does it reflect?"] },
                { h: "Choose three locations", p: "Identify three candidate locations, mark them on the map and research each one.", w: "spots", asks: ["Summarize your evidence for each location, with sources."] },
                { h: "Compare them", p: "Develop four criteria and weight them from 1 to 3. Score each location from 1 (poor) to 3 (strong).", w: "score", asks: ["How sensitive is the result to your weights? What values do the weights express?"] },
                { h: "Design the stop", p: "Draft what participants will encounter.", asks: ["Write an interpretive description of the stop.", "Write a question that prompts spatial or historical thinking."] }],
            claim: "Argue for your location. Justify your criteria, and address the strongest case for an alternative.", label: "Argument",
            tips: ["Discuss what a numeric score makes visible and what it hides.", "Ask who has standing to decide what gets marked, and how a community could take part.", "For preservice teachers, have them adapt the task for the grade they'll teach."]
        }
    }
};
// Find as many: the points on the map are things people found, not places someone chose
const GEO_FINDS = {
    elem: [["Look at the map. Each number is something people found. Use words like near, far, north and south.", ["Where was it found? What is it close to?", "Where did people find a lot? Where did they find only a little?"]],
        ["Look around it on the map for water, roads, parks and buildings.", ["Why do you think it was there?"]],
        ["Think about what lives, moves or happens there.", ["Why is this a good spot for it?", "What might change if this area changed?"]]],
    middle: [["Each number is something people found. Use the map and the distances to describe where things are.", ["Describe its location in two ways: its distance and direction from another find, and what's around it.", "Where do you see finds clustered together, gaps, or a find that stands alone?"]],
        ["Look for reasons on the map: water, roads, land use and where people went to look.", ["What might explain why it was found there?", "What could you check to find out if you're right?"]],
        ["Think about what the pattern tells you about this area.", ["Who or what does this pattern affect, and how?", "What might the map look like in a different season, or after new building?"]]],
    high: [["Each number is something people found. Describe the pattern first, then focus on one find.", ["What pattern do these finds make? Point to clusters, gaps and outliers, with distances and directions as evidence.", "Describe the setting of your find and how it connects to what's around it."]],
        ["Separate where things are from where people looked.", ["Give two explanations for its location: one about the environment and one about where people went.", "Which explanation is stronger? What data would help you test it?"]],
        ["Consider what the pattern means for people and the environment.", ["Why would someone want to know about this pattern?", "What decision could it help someone make, and what are the risks of relying on it?"]]],
    college: [["Each number is a recorded find. Characterize the distribution, then select a case.", ["How would you characterize this distribution? How does the pattern change with the scale of the map?", "Describe the setting of your case. What can't this map show you?"]],
        ["Separate the process that placed the thing from the process that recorded it.", ["Develop two competing explanations, including one based on sampling bias.", "What evidence would distinguish between them?"]],
        ["Weigh how data like this gets used.", ["What decisions could this pattern inform, and for whom?", "What would responsible use of this data require?"]]]
};
const GEO_LOOK = {
    where: ["Descriptions use distance, direction and what's nearby, not only the name of the place.", "Reasons point to something on the map.", "Students consider more than one group of people."],
    route: ["Totals add up, and every stop is visited once.", "Students can explain a strategy, not only an answer.", "Students name something the straight-line distances leave out."],
    site: ["Criteria are specific enough for someone else to use.", "Scores match the reasons students give.", "Students use the map as evidence, including what's near the new stop."]
};
// The text for one activity, with the changes for its type of hunt applied
function geoText(a) {
    const T = GEO_TEXT[actType(a)][ACT_BANDS[a.band] ? a.band : "middle"], band = ACT_BANDS[a.band] ? a.band : "middle";
    let steps = T.steps;
    if (actType(a) === "where" && a.kind === "collect") steps = steps.map((s, i) => ({ ...s, p: GEO_FINDS[band][i][0], asks: GEO_FINDS[band][i][1] }));
    if (actType(a) === "route" && !geoRoutes(a).length) steps = steps.map(s => s.soloAsks ? { h: "Compare", p: s.soloP, asks: s.soloAsks } : s);
    const tips = a.kind === "collect" ? T.tips.filter(t => !/built it there|chosen by an organizer|fort on a bluff/.test(t)).concat("The finds show where people looked as well as where things are. Ask what a gap on the map really means.") : T.tips;
    return { ...T, steps, tips, band };
}

// ============================================================================
// Distances and directions. They're rounded first, so students' sums match the app's.
// ============================================================================
const geoName = (a, i) => a.items[i].key || String(i + 1);
const geoFull = (a, i) => `${geoName(a, i)}. ${a.items[i].label}`;
const geoHome = a => a.items.findIndex(it => it.home);
const geoRoutes = a => toArr(a.routes).filter(Boolean).map(r => ({ name: String(r.name || ""), order: toArr(r.order).map(Number).filter(i => a.items[i]) })).filter(r => r.order.length > 1);
function geoUnits(a) {
    const pairs = a.items.flatMap((x, i) => a.items.slice(i + 1).map(y => distM(x, y))).filter(d => d > 1);
    const small = !pairs.length || Math.max(...pairs) < 965, near = pairs.length ? Math.min(...pairs) / 1609.34 : 1;
    const dec = near < 0.1 || ["high", "college"].includes(a.band) ? 2 : 1;
    const round = m => small ? Math.round(m * 3.28084 / 10) * 10 : +(m / 1609.34).toFixed(dec);
    return {
        unit: small ? "feet" : "miles", between: (i, j) => i === j ? 0 : round(distM(a.items[i], a.items[j])), from: (p, i) => round(distM(p, a.items[i])),
        fmt: v => small ? Math.round(v).toLocaleString() : v.toFixed(dec), full: v => small ? `${Math.round(v).toLocaleString()} ft` : `${v.toFixed(dec)} mi`
    };
}
function compass(from, to) {
    const r = Math.PI / 180, y = Math.sin((to.lng - from.lng) * r) * Math.cos(to.lat * r);
    const x = Math.cos(from.lat * r) * Math.sin(to.lat * r) - Math.sin(from.lat * r) * Math.cos(to.lat * r) * Math.cos((to.lng - from.lng) * r);
    return ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][Math.round((Math.atan2(y, x) / r + 360) % 360 / 45) % 8];
}
const routeTotal = (u, order) => order.slice(1).reduce((s, x, i) => s + u.between(order[i], x), 0);
// The shortest order through every stop (small enough to check every possibility)
function bestRoute(a) {
    const n = a.items.length, u = geoUnits(a), home = geoHome(a); if (n > ROUTE_MAX) return null;
    const size = 1 << n, cost = Array.from({ length: size }, () => new Float64Array(n).fill(Infinity)), prev = Array.from({ length: size }, () => new Int8Array(n).fill(-1));
    for (let i = 0; i < n; i++) if (home < 0 || i === home) cost[1 << i][i] = 0;
    for (let set = 1; set < size; set++) for (let i = 0; i < n; i++) {
        const c = cost[set][i]; if (c === Infinity) continue;
        for (let j = 0; j < n; j++) {
            if (set & 1 << j) continue;
            const s2 = set | 1 << j, c2 = c + u.between(i, j);
            if (c2 < cost[s2][j] - 1e-9) { cost[s2][j] = c2; prev[s2][j] = i; }
        }
    }
    let end = 0, set = size - 1; for (let i = 1; i < n; i++) if (cost[set][i] < cost[set][end]) end = i;
    const order = []; for (let i = end; i >= 0;) { order.unshift(i); const p = prev[set][i]; set ^= 1 << i; i = p; }
    return order;
}
function placeTable(a) {
    const u = geoUnits(a), home = geoHome(a), n = a.items.length;
    const nearest = i => { let k = -1; for (let j = 0; j < n; j++) if (j !== i && (k < 0 || distM(a.items[i], a.items[j]) < distM(a.items[i], a.items[k]))) k = j; return k; };
    const rel = (i, j) => { const d = u.between(i, j); return d ? `${u.full(d)} ${compass(a.items[j], a.items[i])}` : "same spot"; };
    return `<table class="geo-table"><thead><tr><th>${a.kind === "collect" ? "Find" : "Place"}</th>${home >= 0 ? `<th>From ${esc(geoName(a, home))}</th>` : ""}<th>From its nearest neighbor</th></tr></thead><tbody>
      ${a.items.map((it, i) => { const k = nearest(i); return `<tr><td><b>${esc(geoFull(a, i))}</b>${it.about ? `<br><small>${esc(it.about)}</small>` : ""}</td>${home >= 0 ? `<td>${i === home ? "Start" : rel(i, home)}</td>` : ""}<td>${k < 0 ? "" : rel(i, k) + " of " + esc(geoName(a, k))}</td></tr>`; }).join("")}</tbody></table>`;
}
function distanceChart(a) {
    const u = geoUnits(a), all = a.items.map((_, i) => i);
    return `<table class="geo-chart"><caption>Straight-line distances in ${u.unit}</caption><thead><tr><td></td>${all.map(i => `<th>${esc(geoName(a, i))}</th>`).join("")}</tr></thead><tbody>${all.map(i => `<tr><th>${esc(geoName(a, i))}</th>${all.map(j => `<td${i === j ? ' class="same"' : ""}>${i === j ? "" : u.fmt(u.between(i, j))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const placeKey = a => `<ul class="act-key">${a.items.map((it, i) => `<li><b>${esc(geoName(a, i))}</b> ${esc(it.label)}${it.home && actType(a) === "route" ? " <span>(start)</span>" : ""}</li>`).join("")}</ul>`;
// The map as a picture for paper. extra = more pins (new spots); lines = routes to draw
function geoPicture(a, { extra = [], lines = [], pad = 55 } = {}) {
    const pts = actPoints(a).concat(extra), opts = { lines, pad }, main = actMapSVG(pts, 680, 380, opts), c = main.crowd;
    const close = c && c.length < pts.length && c.some(q => distM(q, c[0]) > 25) ? actMapSVG(c, 680, 300, { lines }).svg : "";
    return `<figure class="act-maps">${main.svg}${close ? `<figcaption>Close-up of ${esc(c.map(p => p.label).join(", "))}</figcaption>${close}` : ""}${SHOW_TILES ? `<small class="act-attr">Map © OpenStreetMap contributors</small>` : ""}</figure>`;
}

// ============================================================================
// Organizer: choose the places and routes
// ============================================================================
function geoCandidates(b) {   // the hunt's stops, or a Find as many hunt's finds
    const ok = x => typeof x.lat === "number" && typeof x.lng === "number";
    if (b.kind === "stops") return Object.entries(b.stops).map(([id, s]) => ({ ...s, id })).filter(ok).sort((x, y) => num(x.order, 0) - num(y.order, 0))
        .map(s => ({ id: s.id, label: s.name, lat: s.lat, lng: s.lng, about: s.about, home: s.id === b.meta.homeId }));
    return b.posts.filter(ok).map(p => ({ id: p.id, label: p.label, sub: p.caption, lat: +p.lat.toFixed(3), lng: +p.lng.toFixed(3) }));
}
function geoPick(b) {   // the starting choice of places for this activity and grade level
    const all = geoCandidates(b);
    if (actType(b) !== "route") {
        const step = Math.max(1, all.length / ACT_MAX);
        b.places = new Set(Array.from({ length: Math.min(all.length, ACT_MAX) }, (_, i) => all[Math.floor(i * step)].id)); return;
    }
    const visits = {}; b.posts.forEach(p => { visits[p.locId] = (visits[p.locId] || 0) + 1; });
    b.places = new Set(all.map((s, i) => ({ ...s, i })).sort((x, y) => !!y.home - !!x.home || (visits[y.id] || 0) - (visits[x.id] || 0) || x.i - y.i).slice(0, ROUTE_STOPS[b.band]).map(s => s.id));
}
// The order each team or player first reached the chosen stops
function huntRoutes(b) {
    if (b.kind !== "stops") return [];
    const teams = teamMode(b.meta) ? teamsOf(b.meta) : null, by = new Map();
    b.posts.forEach(p => {   // oldest first
        if (!b.places.has(p.locId)) return;
        const t = teams && teams.find(x => x.id === (b.roster[p.uid] || {}).team), key = teams ? t && t.id : p.uid; if (!key) return;
        if (!by.has(key)) by.set(key, { id: key, who: teams ? t.name : p.username, team: !!teams, stops: [] });
        const r = by.get(key); if (!r.stops.includes(p.locId)) r.stops.push(p.locId);
    });
    // numbered in a fixed order, so a player's number doesn't depend on which stops or routes are chosen
    const ids = [...new Set(b.posts.map(p => p.uid))].sort((x, y) => hashStr(x + b.gid) - hashStr(y + b.gid));
    return [...by.values()].filter(r => r.stops.length > 1).map(r => ({ ...r, anon: r.team ? r.who : "Player " + (ids.indexOf(r.id) + 1) })).sort((x, y) => y.stops.length - x.stops.length);
}
const chosenRoutes = b => { const all = huntRoutes(b); return b.routesOn ? all.filter(r => b.routesOn.has(r.id)) : all.filter(r => r.stops.length > 2).slice(0, ROUTES_SHOWN); };
function geoOptionsHTML(b) {
    const t = actType(b), all = geoCandidates(b), routes = t === "route" ? huntRoutes(b) : [], on = new Set(chosenRoutes(b).map(r => r.id)), collect = b.kind === "collect";
    const teams = routes.some(r => r.team);
    return `${all.some(x => x.about) && t !== "route" ? `<div class="sect">What to include</div><div class="card act-opts"><label class="check"><input type="checkbox" data-opt="about" ${b.opts.about ? "checked" : ""}><span><b>Stop descriptions</b> from the hunt. Check that they suit your students first.</span></label></div>` : ""}
    ${t === "route" ? `<div class="sect">Routes from the hunt</div><div class="card act-opts">${routes.length ? `<p class="hint" style="margin:0 0 10px">Students compare their plan with the order ${teams ? "teams" : "players"} visited these stops. Choose up to ${ROUTES_SHOWN}, or none.</p>
        ${routes.map(r => `<label class="check"><input type="checkbox" data-route="${esc(r.id)}" ${on.has(r.id) ? "checked" : ""}><span><b>${esc(r.who)}</b>${r.team || b.opts.names ? "" : ` <small>(students see “${esc(r.anon)}”)</small>`} · ${plural(r.stops.length, "stop")}</span></label>`).join("")}
        ${teams ? "" : `<label class="check act-names"><input type="checkbox" data-opt="names" ${b.opts.names ? "checked" : ""}><span><b>Show usernames.</b> Leave this off to keep players anonymous.</span></label>`}`
            : `<p class="hint" style="margin:0">No ${teamMode(b.meta) ? "team" : "one"} has visited two of these stops yet, so students will compare routes with each other.</p>`}</div>` : ""}
    <div class="sect-row"><div class="sect">${collect ? "Finds" : "Stops"}</div><span class="hint" id="actCount" style="margin:0"></span></div>
    <p class="hint act-under">${collect ? "Places are shown to the nearest 100 meters or so. Leave out anything found at someone's home." : t === "route" ? `Choose 3 to ${ROUTE_MAX} stops. More stops make it harder.` : t === "site" ? "These show on the map as the stops the hunt already has." : "These show on the map for students to study."}</p>
    <div class="card act-places">${all.map(x => `<label class="check"><input type="checkbox" data-place="${esc(x.id)}" ${b.places.has(x.id) ? "checked" : ""}><span>${esc(x.label)}${x.home ? ' <span class="chip home">Home base</span>' : ""}${x.sub ? `<br><small>${esc(x.sub)}</small>` : ""}</span></label>`).join("") || `<p class="hint" style="margin:0">Nothing here has a location yet.</p>`}</div>`;
}
function wireGeoOptions(b) {
    const max = actType(b) === "route" ? ROUTE_MAX : ACT_MAX, count = () => { $("#actCount").textContent = `${b.places.size} chosen`; }; count();
    $$("#actBody [data-place]").forEach(x => x.onchange = () => {
        const id = x.dataset.place;
        if (x.checked && b.places.size >= max) { x.checked = false; toast(`This activity can hold up to ${max}. Take one out first.`, 3500); return; }
        x.checked ? b.places.add(id) : b.places.delete(id); b.placesTouched = true; count();
        if (actType(b) === "route") { b.routesOn = null; redrawKeeping(`[data-place="${CSS.escape(id)}"]`); }
    });
    $$("#actBody [data-route]").forEach(x => x.onchange = () => {
        const set = new Set(chosenRoutes(b).map(r => r.id));
        if (x.checked && set.size >= ROUTES_SHOWN) { x.checked = false; toast(`Choose up to ${ROUTES_SHOWN} routes.`); return; }
        x.checked ? set.add(x.dataset.route) : set.delete(x.dataset.route); b.routesOn = set;
    });
}
function redrawKeeping(sel) {   // redraws the options without losing the teacher's place on the page
    const sc = $("#actBody").parentElement, top = sc.scrollTop; renderActivityBuilder(); sc.scrollTop = top;
    const el = $("#actBody " + sel); if (el) el.focus({ preventScroll: true });
}
function geoCollect(b) {
    const err = $("#actErr"), t = actType(b), picked = geoCandidates(b).filter(x => b.places.has(x.id)), min = t === "site" ? 1 : 3; err.textContent = "";
    if (!b.question.trim()) { err.textContent = "Add a big question."; return null; }
    if (picked.length < min) { err.textContent = `Choose at least ${plural(min, b.kind === "collect" ? "find" : "stop")}.`; return null; }
    const at = Object.fromEntries(picked.map((x, i) => [x.id, i])), routes = t === "route" ? chosenRoutes(b).map(r => ({ name: b.opts.names ? r.who : r.anon, order: r.stops.map(id => at[id]) })) : [];
    return clean({
        game: b.gid, kind: b.kind, type: t, title: nameText(b.meta).slice(0, 80), band: b.band, question: b.question.trim(), map: true,
        items: picked.map((x, i) => clean({ label: x.label, key: b.kind === "stops" ? actLetter(i) : undefined, lat: x.lat, lng: x.lng, home: x.home || undefined, about: b.opts.about && t !== "route" ? x.about || undefined : undefined })),
        routes: routes.length ? routes : undefined, teams: routes.length && teamMode(b.meta) ? true : undefined
    });
}

// ============================================================================
// Paper
// ============================================================================
const pgHead = (a, sub) => `<header class="pg-head"><b>${esc(a.title)}</b><span>${sub}</span></header>`;
const routeLine = (a, u, r) => `${r.order.map(i => esc(geoName(a, i))).join(" → ")} <span>(${r.order.length} of ${a.items.length} stops, ${u.full(routeTotal(u, r.order))})</span>`;
function geoGuide(a, device) {
    const T = geoText(a), t = actType(a), u = geoUnits(a), routes = geoRoutes(a), best = t === "route" ? bestRoute(a) : null, last = T.steps.length - 1;
    const print = t === "where" ? ["One copy of this guide", "One map and place list for each group", "One set of student pages for each student"]
        : ["One copy of this guide", "One set of student pages for each student"].concat(routes.length ? ["One page of hunt routes for each group. Hand it out after students finish their own plans."] : []);
    return `<section class="pg pg-guide">${pgHead(a, "Teacher guide · " + actBand(a.band).label)}<h1>${esc(a.question)}</h1><p><b>${ACT_TYPES[t].label}.</b> ${ACT_TYPES[t].blurb}</p>
      ${device ? `<h2>Before you start</h2><p>Share the student link. Work saves on each student's own device, so they should finish and hand it in on the device they started with.</p>` : `<h2>What to print</h2><ul>${print.map(x => `<li>${x}</li>`).join("")}</ul>`}
      <h2>Steps</h2><ol>${T.steps.map((s, i) => `<li><b>${s.h}</b> (${T.times[i]} minutes)<br>${s.p}${i === last ? " Then students answer the big question." : ""}</li>`).join("")}</ol>
      ${best ? `<h2>Answer key</h2><p><b>Shortest route:</b> ${routeLine(a, u, { order: best })}${geoHome(a) < 0 ? " It can start at either end." : ""}</p>${routes.map(r => `<p><b>${esc(r.name)}:</b> ${routeLine(a, u, r)}</p>`).join("")}<p>Distances are straight lines, and other routes may tie.${routes.length ? " The hunt's routes show the order people posted at these stops. They may have gone other places in between." : ""}</p>` : ""}
      <h2>Tips</h2><ul>${T.tips.map(x => `<li>${x}</li>`).join("")}</ul><h2>What to look for</h2><ul>${GEO_LOOK[t].map(x => `<li>${x}</li>`).join("")}</ul></section>`;
}
function geoPaperParts(a) {
    const T = geoText(a), t = actType(a), B = actBand(a.band), u = geoUnits(a), routes = geoRoutes(a), lines = T.band === "elem" ? 2 : 3, home = geoHome(a);
    const asks = l => l.map(q => `<p class="ask">${q}</p>${paperLines(lines)}`).join("");
    const step = (s, i) => `<h2>${i + 1}. ${s.h}</h2><p>${s.p}</p>`;
    const claim = `<div class="keep"><h2>${T.steps.length + 1}. Answer the big question</h2><div class="pg-q">${esc(a.question)}</div><p style="margin-top:7pt">${T.claim}</p><p class="ask">${T.label}</p>${paperLines(B.lines + 2)}</div>`;
    const top = `${pgHead(a, "Student pages")}<div class="pg-name"><span>Name</span><i></i><span>Date</span><i></i></div><div class="pg-q"><small>Big question</small>${esc(a.question)}</div>`;
    const page = html => `<section class="pg">${pgHead(a, "Student pages")}${html}</section>`, S = T.steps;
    let student = "", more = [];
    if (t === "where") {
        const pick = `<p class="ask">The ${a.kind === "collect" ? "find" : "place"} I'm studying: <u style="width:220pt"></u></p>`;
        student = `<section class="pg">${top}${step(S[0], 0)}${pick}${asks(S[0].asks)}</section>` + page(step(S[1], 1) + asks(S[1].asks) + step(S[2], 2) + asks(S[2].asks) + claim);
        const long = a.items.length > 8 || a.items.some(it => it.about);
        more = [{ name: "Map and place list", note: "1 per group of students", html: `<section class="pg">${pgHead(a, "Map")}<h1>${a.kind === "collect" ? "What people found, and where" : "Where the stops are"}</h1>${geoPicture(a)}${long ? `</section><section class="pg">${pgHead(a, "Place list")}` : ""}${placeTable(a)}</section>` }];
    }
    if (t === "route") {
        const rows = a.items.map((_, i) => `<tr><td>${i + 1}</td><td>${i === 0 && home >= 0 ? esc(geoName(a, home)) : ""}</td><td>${i === 0 ? "0" : ""}</td><td>${i === 0 ? "0" : ""}</td></tr>`).join("");
        student = `<section class="pg">${top}${step(S[0], 0)}<p>${home >= 0 ? `Start at ${esc(geoFull(a, home))}.` : "You can start at any stop."} Draw your route on the map.</p><div class="geo-tight">${geoPicture(a)}</div>${placeKey(a)}</section>` +
            page(`${distanceChart(a)}<table class="geo-plan"><thead><tr><th>Order</th><th>Stop</th><th>Distance from the last stop</th><th>Total so far</th></tr></thead><tbody>${rows}</tbody></table>${asks(S[0].asks)}`) +
            page(step(S[1], 1) + asks(S[1].asks) + step(S[2], 2) + asks(S[2].asks) + claim);
        if (routes.length) more = [{ name: "Routes from the hunt", note: "1 per group, after students plan", last: true, html: `<section class="pg">${pgHead(a, "Routes from the hunt")}<h1>How people visited these stops</h1><p>Each line shows the order in which a ${a.teams ? "team" : "player"} posted at these stops. Use your distance chart to find each total.</p>${routes.map(r => `<h2>${esc(r.name)}</h2><p class="geo-order">${r.order.map(i => esc(geoName(a, i))).join(" → ")}</p><p class="act-note">Visited ${r.order.length} of ${a.items.length} stops. Total distance: <u style="display:inline-block;width:70pt;border-bottom:1px solid #555"></u></p>`).join("")}</section>` }];
    }
    if (t === "site") {
        const n = SITE_SPOTS[T.band], w = SITE_WEIGHTS.includes(T.band), sp = Array.from({ length: n }, (_, i) => i + 1);
        const crit = Array.from({ length: SITE_CRITERIA[T.band] }, (_, i) => `<tr><td>${T.band === "elem" ? SITE_START[i] : ""}</td>${w ? "<td></td>" : ""}${sp.map(() => "<td></td>").join("")}</tr>`).join("");
        student = `<section class="pg">${top}${step(S[0], 0)}<div class="geo-tight">${geoPicture(a, { pad: 130 })}</div>${placeKey(a)}</section>` +
            page(`${asks(S[0].asks)}${step(S[1], 1)}<p>Label them ${sp.slice(0, -1).join(", ")} and ${n}.</p>${sp.map(i => `<p class="ask">Location ${i}: <u style="width:300pt"></u></p>`).join("")}${asks(S[1].asks)}
              ${step(S[2], 2)}${T.band === "elem" ? "" : `<p class="act-note">Ideas: ${SITE_IDEAS.join("; ")}</p>`}<table class="geo-plan geo-score"><thead><tr><th>What matters</th>${w ? "<th>Weight (1 to 3)</th>" : ""}${sp.map(i => `<th>Location ${i}</th>`).join("")}</tr></thead><tbody>${crit}<tr><th>Total${w ? " (weight × score)" : ""}</th>${w ? "<td></td>" : ""}${sp.map(() => "<td></td>").join("")}</tr></tbody></table>${asks(S[2].asks)}`) +
            page(`${step(S[3], 3)}<p class="ask">Location I choose: <u style="width:240pt"></u></p>${asks(S[3].asks)}${claim}`);
    }
    const parts = [{ name: "Teacher guide", note: "1 copy", html: geoGuide(a) }, ...more.filter(m => !m.last), { name: "Student pages", note: "1 set per student", html: student }, ...more.filter(m => m.last)];
    return parts.map(p => ({ ...p, html: `<div class="paper band-${esc(a.band)}">${p.html}</div>` }));
}

// ============================================================================
// Device: the page students work on
// ============================================================================
let geoMaps = [];
function clearGeoMaps() { geoMaps.forEach(m => m.remove()); geoMaps = []; }
const spotPin = (label, cls = "") => L.divIcon({ className: "", html: `<div class="geo-pin ${cls}">${esc(label)}</div>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
function geoMap(el, a, onStop) {
    const m = L.map(el, { zoomControl: false, maxZoom: 20, scrollWheelZoom: false }); geoMaps.push(m);
    m.fitBounds(L.latLngBounds(a.items.map(it => [it.lat, it.lng])).pad(0.12), { maxZoom: 16 });
    addBaseLayers(m, el); L.control.zoom({ position: "topright" }).addTo(m); L.control.scale({ position: "bottomleft" }).addTo(m);
    a.items.forEach((it, i) => {
        const mk = L.marker([it.lat, it.lng], { icon: spotPin(geoName(a, i)), title: it.label, alt: geoFull(a, i) }).addTo(m);
        if (onStop) mk.on("click", () => onStop(i)); else mk.bindPopup(`<div class="pop-nm">${esc(geoFull(a, i))}</div>${it.about ? `<div>${esc(it.about)}</div>` : ""}`);
    });
    return m;
}
const mapBox = id => `<div class="geo-map" id="${id}"></div>${SHOW_TILES ? `<p class="hint">Zoom in to separate places that overlap. Switch to Satellite to see the land and buildings.</p>` : `<p class="hint">Street and satellite maps can't load in this preview. They show on your own site.</p>`}`;
function blankGeo(a) {
    const band = geoText(a).band, home = geoHome(a);
    return {
        name: "", pick: "", a: {}, claim: "", order: actType(a) === "route" && home >= 0 ? [home] : [],
        spots: Array.from({ length: SITE_SPOTS[band] }, () => ({ name: "" })), crit: Array.from({ length: SITE_CRITERIA[band] }, (_, i) => ({ name: band === "elem" ? SITE_START[i] : "", w: 1 })), score: {}, choice: ""
    };
}
function geoStudentHTML(a) {
    const T = geoText(a), rows = actBand(a.band).lines + 1, t = actType(a);
    return T.steps.map((s, i) => `<section class="card"><h2>${i + 1}. ${s.h}</h2><p>${s.p}</p>
      ${i === 0 && t !== "route" ? mapBox("geoMain") + (t === "where" ? `<details class="geo-more"><summary>Distances and directions</summary>${placeTable(a)}</details>` : placeKey(a)) : ""}
      ${s.w === "pick" ? `<label class="field"><span>The ${a.kind === "collect" ? "find" : "place"} I'm studying</span><select data-gp="pick"><option value="">Choose one…</option>${a.items.map((_, n) => `<option value="${n}" ${String(work.data.pick) === String(n) ? "selected" : ""}>${esc(geoFull(a, n))}</option>`).join("")}</select></label>` : ""}
      ${s.w === "route" ? mapBox("geoMain") + `<div id="geoRoute"></div>` : ""}${s.w === "compare" ? `<div id="geoCompare"></div>` : ""}${s.w === "spots" ? `<div id="geoSpots"></div>` : ""}${s.w === "score" ? `<div id="geoScore"></div>` : ""}
      ${t === "site" && i === T.steps.length - 1 ? `<div id="geoChoice"></div>` : ""}
      ${s.asks.map((q, k) => ansBox(`a.${i}_${k}`, q, rows)).join("")}</section>`).join("") +
        `<section class="card"><h2>${T.steps.length + 1}. Answer the big question</h2><div class="do-q small"><small>Big question</small>${esc(a.question)}</div><p>${T.claim}</p>${ansBox("claim", T.label, rows + 1)}</section>`;
}
function wireGeoStudent(a) {
    const t = actType(a), d = work.data;
    const pick = $('#doBody [data-gp="pick"]'); if (pick) pick.onchange = () => workSet("pick", pick.value);
    if (t === "where") geoMap($("#geoMain"), a);
    if (t === "route") wireRoute(a, d);
    if (t === "site") wireSite(a, d);
}
function wireRoute(a, d) {
    const u = geoUnits(a), home = geoHome(a), routes = geoRoutes(a);
    const line = (m, order, o) => L.polyline(order.map(i => [a.items[i].lat, a.items[i].lng]), { weight: 5, opacity: .85, interactive: false, ...o }).addTo(m);
    const add = i => { if (d.order.includes(i)) return; d.order.push(i); saveWork(); draw(); };
    const m = geoMap($("#geoMain"), a, add); let mine = null, theirs = null, shown = 0;
    const draw = () => {
        if (mine) mine.remove(); mine = line(m, d.order, { color: "#1f8a84" });
        const left = a.items.map((_, i) => i).filter(i => !d.order.includes(i)), now = d.order[d.order.length - 1]; let sum = 0;
        $("#geoRoute").innerHTML = `<ol class="geo-legs">${d.order.map((i, n) => { const leg = n ? u.between(d.order[n - 1], i) : 0; sum += leg; return `<li><b>${esc(geoFull(a, i))}</b><span>${n ? `+ ${u.full(leg)}` : "Start"}</span></li>`; }).join("")}</ol>
          <p class="geo-total" role="status">${left.length ? "So far" : "✓ Every stop visited. Total"}: <b>${u.full(sum)}</b></p>
          ${left.length ? `<p class="hint">${d.order.length ? "Where next? Tap a stop here or on the map. Distances are straight lines from your last stop." : "Tap the stop where you want to start."}</p><div class="geo-next">${left.map(i => `<button type="button" data-next="${i}">${esc(geoFull(a, i))}${d.order.length ? `<small>${u.full(u.between(now, i))}</small>` : ""}</button>`).join("")}</div>` : ""}
          <div class="btn-row"><button type="button" class="btn small ghost" id="geoUndo" ${d.order.length > (home >= 0 ? 1 : 0) ? "" : "disabled"}>Take back the last stop</button><button type="button" class="btn small ghost" id="geoClear">Start over</button></div>`;
        $$("#geoRoute [data-next]").forEach(b => b.onclick = () => { add(+b.dataset.next); const n = $("#geoRoute [data-next]") || $("#geoUndo"); n.focus({ preventScroll: true }); });
        $("#geoUndo").onclick = () => { d.order.pop(); saveWork(); draw(); };
        $("#geoClear").onclick = () => { d.order = home >= 0 ? [home] : []; saveWork(); draw(); };
        compare(!left.length, sum);
    };
    let cm = null, cMine = null;
    const compare = (done, sum) => {
        const el = $("#geoCompare"); if (!el) return;
        if (cm) { geoMaps = geoMaps.filter(x => x !== cm); cm.remove(); cm = null; }
        if (!done) { el.innerHTML = `<div class="empty small">Finish your own route first. Then you'll see the routes from the hunt here.</div>`; return; }
        el.innerHTML = `<div class="seg" role="group" aria-label="Route to compare">${routes.map((r, i) => `<button type="button" data-cr="${i}">${esc(r.name)}</button>`).join("")}</div>
          <div class="geo-map" id="geoCmp"></div><div id="geoCmpText"></div>`;
        cm = geoMap($("#geoCmp"), a); cMine = line(cm, d.order, { color: "#1f8a84" }); theirs = null;
        const showRoute = i => {
            shown = i; const r = routes[i]; if (theirs) theirs.remove();
            theirs = line(cm, r.order, { color: "#c23f27", dashArray: "8 8" });
            $$("#geoCompare [data-cr]").forEach(b => { const on = +b.dataset.cr === i; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
            const letters = o => o.map(x => esc(geoName(a, x))).join(" → ");
            $("#geoCmpText").innerHTML = `<table class="geo-table"><thead><tr><th>Route</th><th>Order</th><th>Stops</th><th>Total</th></tr></thead><tbody>
              <tr><td><i class="geo-sw"></i>Mine</td><td>${letters(d.order)}</td><td>${d.order.length}</td><td>${u.full(sum)}</td></tr>
              <tr><td><i class="geo-sw theirs"></i>${esc(r.name)}</td><td>${letters(r.order)}</td><td>${r.order.length}</td><td>${u.full(routeTotal(u, r.order))}</td></tr></tbody></table><p class="hint">This is the order they posted at these stops. They may have gone other places in between.</p>`;
        };
        $$("#geoCompare [data-cr]").forEach(b => b.onclick = () => showRoute(+b.dataset.cr));
        showRoute(Math.min(shown, routes.length - 1));
    };
    draw();
}
const spotName = (d, i) => String(d.spots[i].name || "").trim() || "Location " + (i + 1);
const spotNear = (a, u, s) => { let k = 0; a.items.forEach((it, i) => { if (distM(s, it) < distM(s, a.items[k])) k = i; }); return `${u.full(u.from(s, k))} ${compass(a.items[k], s)} of ${geoFull(a, k)}`; };
const placed = s => typeof s.lat === "number";
const siteTotal = (d, w, s) => { const v = d.crit.map((c, i) => num(d.score[i + "_" + s], 0) * (w ? num(c.w, 1) : 1)); return v.reduce((x, y) => x + y, 0); };
const siteScored = (d, s) => d.crit.every((_, i) => d.score[i + "_" + s]);
function wireSite(a, d) {
    const band = geoText(a).band, weights = SITE_WEIGHTS.includes(band), u = geoUnits(a);
    geoMap($("#geoMain"), a);
    let active = Math.max(0, d.spots.findIndex(s => !placed(s))), marks = [];
    $("#geoSpots").innerHTML = `<div class="seg" role="group" aria-label="Location to place">${d.spots.map((_, i) => `<button type="button" data-sp="${i}">Location ${i + 1}</button>`).join("")}</div>
      <p class="hint" id="geoTip" role="status"></p>${mapBox("geoSite")}<button type="button" class="linkbtn" id="geoMid">Put it in the middle of the map</button>
      ${d.spots.map((s, i) => `<label class="field"><span>Name of location ${i + 1}</span><input data-sn="${i}" maxlength="80" autocomplete="off" value="${esc(s.name)}"></label><p class="hint geo-near" data-near="${i}"></p>`).join("")}`;
    const m = geoMap($("#geoSite"), a);
    const put = ll => { const s = d.spots[active]; s.lat = +ll.lat.toFixed(5); s.lng = +ll.lng.toFixed(5); saveWork(); marksDraw(); };
    const marksDraw = () => {
        marks.forEach(x => x.remove()); marks = [];
        d.spots.forEach((s, i) => {
            if (placed(s)) { const mk = L.marker([s.lat, s.lng], { icon: spotPin(i + 1, "new"), draggable: true, zIndexOffset: 900, alt: "Location " + (i + 1) }).addTo(m); mk.on("dragend", () => { active = i; put(mk.getLatLng()); }); marks.push(mk); }
            $(`#geoSpots [data-near="${i}"]`).textContent = placed(s) ? spotNear(a, u, s) : "Not on the map yet";
        });
        $$("#geoSpots [data-sp]").forEach(b => { const on = +b.dataset.sp === active; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        $("#geoTip").textContent = placed(d.spots[active]) ? `Tap the map to move location ${active + 1}, or choose another one above.` : `Zoom in, then tap the map to place location ${active + 1}.`;
    };
    m.on("click", e => put(e.latlng));
    $("#geoMid").onclick = () => put(m.getCenter());
    $$("#geoSpots [data-sp]").forEach(b => b.onclick = () => { active = +b.dataset.sp; marksDraw(); });
    $$("#geoSpots [data-sn]").forEach(el => { el.oninput = () => workSet(`spots.${el.dataset.sn}.name`, el.value); el.onchange = () => { scores(); choice(); }; });
    const sel = (attr, v, label, blank) => `<select ${attr} aria-label="${esc(label)}">${blank ? `<option value="">–</option>` : ""}${[1, 2, 3].map(n => `<option ${num(v, 0) === n ? "selected" : ""}>${n}</option>`).join("")}</select>`;
    const totals = () => d.spots.forEach((_, i) => { $(`#geoScore [data-tot="${i}"]`).textContent = siteScored(d, i) ? siteTotal(d, weights, i) : "–"; });
    const scores = () => {
        $("#geoScore").innerHTML = `${band === "elem" ? "" : `<div class="act-sugg"><span class="hint">Tap an idea, or write your own:</span>${SITE_IDEAS.map((x, i) => `<button type="button" data-ci="${i}">${x}</button>`).join("")}</div>`}
          ${d.crit.map((c, i) => `<div class="geo-crit"><label class="field"><span>What matters: number ${i + 1}</span><input data-cn="${i}" maxlength="80" autocomplete="off" value="${esc(c.name)}"></label><div class="geo-scores">${weights ? `<label><span>Weight</span>${sel(`data-cw="${i}"`, c.w, `Weight for criterion ${i + 1}`)}</label>` : ""}
            ${d.spots.map((_, s) => `<label><span>${esc(spotName(d, s))}</span>${sel(`data-cs="${i}_${s}"`, d.score[i + "_" + s], `Score for ${spotName(d, s)} on criterion ${i + 1}`, true)}</label>`).join("")}</div></div>`).join("")}
          <div class="geo-sum" role="status"><b>Total</b>${d.spots.map((_, i) => `<span>${esc(spotName(d, i))}: <b data-tot="${i}"></b></span>`).join("")}</div>`;
        $$("#geoScore [data-cn]").forEach(el => el.oninput = () => workSet(`crit.${el.dataset.cn}.name`, el.value));
        $$("#geoScore [data-cw]").forEach(el => el.onchange = () => { workSet(`crit.${el.dataset.cw}.w`, +el.value); totals(); });
        $$("#geoScore [data-cs]").forEach(el => el.onchange = () => { if (el.value) d.score[el.dataset.cs] = +el.value; else delete d.score[el.dataset.cs]; saveWork(); totals(); });
        $$("#geoScore [data-ci]").forEach(b => b.onclick = () => {
            const i = d.crit.findIndex(c => !c.name.trim()); if (i < 0) { toast("You've already filled in every one. Clear one to change it."); return; }
            workSet(`crit.${i}.name`, SITE_IDEAS[+b.dataset.ci]); $(`#geoScore [data-cn="${i}"]`).value = d.crit[i].name;
        });
        totals();
    };
    const choice = () => {
        $("#geoChoice").innerHTML = `<label class="field"><span>The location I choose</span><select id="geoCh"><option value="">Choose one…</option>${d.spots.map((_, i) => `<option value="${i}" ${String(d.choice) === String(i) ? "selected" : ""}>${esc(spotName(d, i))}</option>`).join("")}</select></label>`;
        $("#geoCh").onchange = e => workSet("choice", e.target.value);
    };
    marksDraw(); scores(); choice();
}
// The finished work, in the same shape as workRows(): [heading, text, photos, picture]
function geoWorkRows() {
    const { a, data: d } = work, T = geoText(a), t = actType(a), u = geoUnits(a), out = [];
    T.steps.forEach((s, i) => {
        out.push([`${i + 1}. ${s.h}`]);
        if (s.w === "pick") out.push([`The ${a.kind === "collect" ? "find" : "place"} I'm studying`, d.pick === "" ? "" : geoFull(a, +d.pick), null, geoPicture(a) + placeKey(a)]);
        if (s.w === "route") {
            const legs = d.order.map((x, n) => geoFull(a, x) + (n ? ` (+ ${u.full(u.between(d.order[n - 1], x))})` : ""));
            out.push(["My route", legs.length > 1 ? legs.join("\n") + `\nTotal: ${u.full(routeTotal(u, d.order))}, ${d.order.length} of ${a.items.length} stops` : "", null, geoPicture(a, { lines: d.order.length > 1 ? [d.order.map(x => a.items[x])] : [] })]);
        }
        if (s.w === "compare") out.push(["Routes from the hunt", geoRoutes(a).map(r => `${r.name}: ${r.order.map(x => geoName(a, x)).join(" → ")} (${r.order.length} stops, ${u.full(routeTotal(u, r.order))})`).join("\n")]);
        if (s.w === "spots") out.push(["Locations", d.spots.map((x, n) => `${n + 1}. ${spotName(d, n)}${placed(x) ? `: ${spotNear(a, u, x)} (${x.lat}, ${x.lng})` : ""}`).join("\n"), null,
            geoPicture(a, { extra: d.spots.map((x, n) => ({ ...x, n })).filter(placed).map(x => ({ label: String(x.n + 1), name: x.name, lat: x.lat, lng: x.lng, fill: "#c23f27" })) }) + placeKey(a)]);
        if (s.w === "score") {
            const w = SITE_WEIGHTS.includes(T.band);
            out.push(["Scores", d.crit.map((c, n) => `${c.name.trim() || "Criterion " + (n + 1)}${w ? ` (weight ${c.w})` : ""}: ${d.spots.map((_, k) => `${spotName(d, k)} ${d.score[n + "_" + k] || "–"}`).join(", ")}`).join("\n") + `\nTotal: ${d.spots.map((_, k) => `${spotName(d, k)} ${siteScored(d, k) ? siteTotal(d, w, k) : "–"}`).join(", ")}`]);
        }
        if (t === "site" && i === T.steps.length - 1) out.push(["The location I choose", d.choice === "" ? "" : spotName(d, +d.choice)]);
        s.asks.forEach((q, k) => out.push([q, d.a[`${i}_${k}`]]));
    });
    return out.concat([[`${T.steps.length + 1}. Answer the big question`], [T.label, d.claim]]);
}
