// Photo Hunt: Starts the app. Loaded last, after every other file.
// Part of the app split across js/*.js. These are plain scripts that share one global scope,
// so index.html must load them in order (see the list at the bottom of index.html).

// ---------------- go ----------------
if (NOT_CONFIGURED) show("screen-setup");
else boot();
