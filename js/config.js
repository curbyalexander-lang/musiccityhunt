// Photo Hunt: Settings: Firebase connection, owner email, app name, demo switch and the Nashville sample hunt.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ============================================================================
// SETUP
// ============================================================================

const FIREBASE_CONFIG = {
    apiKey: "AIzaSyATlcbZvEF4fWIvnU_13MpkKhQq5EVPAmg",
    authDomain: "music-city-hunt-2ce4b.firebaseapp.com",
    databaseURL: "https://music-city-hunt-2ce4b-default-rtdb.firebaseio.com",
    projectId: "music-city-hunt-2ce4b",
    storageBucket: "music-city-hunt-2ce4b.firebasestorage.app",
    messagingSenderId: "920687343559",
    appId: "1:920687343559:web:68314843b86a5d49534be2",
    measurementId: "G-5G5H2BQQX4"
};

// The app owner can manage every hunt and add organizers.
// This must match the email written in database.rules.json.
const OWNER_EMAIL = "curbyalexander@gmail.com";

// Name shown before someone picks a hunt (each hunt has its own name).

const APP_TITLE = ["Photo", "Hunt"];
const APP_TAGLINE = "GPS photo scavenger hunts. Get close to a stop, take the photo challenge, and score points.";

// DEMO_MODE = true runs the whole app in this browser with sample players and
// posts, no Firebase needed. Adding ?demo to the address does the same.
const DEMO_MODE = false;
const SHOW_TILES = true;  // street and satellite maps (false where map images can't load)

const MIN_POINTS = 10;    // lowest score a stop can be worth when points are worked out automatically
const CAPTION_MAX = 140;

// The Nashville hunt. In Organizer tools, the owner can add it with one tap.
const DEFAULT_GAME = {
    id: "nashville-2027",
    meta: {
        name1: "Music City", name2: "Hunt", tagline: "A GPS photo scavenger hunt across Nashville. Get within 100 m of a stop, snap the challenge, score points.",
        homeLabel: "the hotel", geofence: 100, ppm: 10, status: "open", homeId: "sheraton"
    },
    stops: [
        { id: "sheraton", name: "Sheraton Music City (Conference Hotel)", lat: 36.15970, lng: -86.68170, miles: 0, about: "Conference HQ, where every hunt starts", task: "Check-in selfie" },
        { id: "cmhof", name: "Country Music Hall of Fame", lat: 36.15820, lng: -86.77610, miles: 7.0, about: "Cool music", task: "Diva pose" },
        { id: "bna", name: "Nashville International Airport", lat: 36.12450, lng: -86.67820, miles: 3.0, about: "The amazing science of transportation", task: "Airplane arms" },
        { id: "polk-tomb", name: "James K. Polk Tomb", lat: 36.16610, lng: -86.78380, miles: 7.8, about: "Dead president", task: "Selfie" },
        { id: "wwii", name: "Tennessee WWII Memorial", lat: 36.17230, lng: -86.78680, miles: 9.1, about: "War", task: "Selfie" },
        { id: "ped-bridge", name: "John Seigenthaler Pedestrian Bridge", lat: 36.16170, lng: -86.77160, miles: 7.8, about: "Old bridge", task: "Walking on the bridge" },
        { id: "polk-death", name: "James K. Polk Death Place", lat: 36.16430, lng: -86.78210, miles: 8.8, about: "Dead. President.", task: "Selfie" },
        { id: "ryman", name: "Ryman Auditorium", lat: 36.16120, lng: -86.77850, miles: 8.1, about: "Mother Church of Country Music", task: "Singing on the steps" },
        { id: "parthenon", name: "The Parthenon", lat: 36.14960, lng: -86.81330, miles: 10, about: "Fake Greek thing", task: "Selfie" },
        { id: "hermitage", name: "The Hermitage", lat: 36.21500, lng: -86.61330, miles: 6.2, about: "Dead president home — racist, anti-Indigenous a**hole", task: "Scowling selfie" },
        { id: "fort-negley", name: "Fort Negley", lat: 36.14270, lng: -86.77570, miles: 6.2, about: "Civil War fort", task: "Cannon selfie" },
        { id: "nashborough", name: "Fort Nashborough", lat: 36.16410, lng: -86.77450, miles: 7.9, about: "Foundation of Nashville", task: "Fort selfie" }
    ]
};
