// Photo Hunt: shows a readable message if the app's own code fails. Loaded before the app's other files.

// Shows a readable message if the app's code fails to start (for example after an edit).
// Errors from scripts on other sites (the map and Firebase libraries, browser extensions,
// or the browser built into apps like Gmail or Facebook) arrive as a bare "Script error."
// with no details. The app normally keeps working, so those are only logged, not shown.
window.addEventListener("error", function (e) {
    if (!e.message) return;
    // The app's own code is this page plus the files in its js/ folder; anything else is an outside script.
    var page = location.href.split(/[?#]/)[0];
    var appFolder = page.replace(/[^\/]*$/, "");
    var file = e.filename ? e.filename.split(/[?#]/)[0] : "";
    var ownFile = !file || file === page || file.indexOf(appFolder + "js/") === 0;
    var fromOtherScript = /^Script error\.?$/i.test(e.message) || !ownFile;
    if (fromOtherScript) { console.warn("Ignored an error from an outside script:", e.message, e.filename || ""); return; }
    var d = document.getElementById("bootErr");
    if (!d) {
        d = document.createElement("div"); d.id = "bootErr";
        d.setAttribute("role", "alert");
        d.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:3000;background:#fde8e3;color:#7a1f10;border:1px solid #e2553b;border-radius:12px;padding:12px 40px 12px 14px;font:14px/1.45 system-ui,sans-serif";
        var x = document.createElement("button");
        x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "Close this message");
        x.style.cssText = "position:absolute;top:6px;right:8px;width:30px;height:30px;border:0;background:none;color:#7a1f10;font-size:22px;line-height:1;cursor:pointer";
        x.onclick = function () { d.remove(); };
        var t = document.createElement("span"); t.id = "bootErrText";
        d.appendChild(t); d.appendChild(x);
        document.body.appendChild(d);
    }
    document.getElementById("bootErrText").textContent = "Something went wrong in the app: " + e.message +
        (e.lineno ? " (" + (file && file !== page ? file.slice(appFolder.length) + ", " : "") + "line " + e.lineno + ")" : "") + ". If things stop working, reload the page.";
});
