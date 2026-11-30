(function () {
  // Live roadmap loader. Use this instead of roadmap.js on a client's page and her dates, received
  // items and review links come from her Wrike folder (see api/wrike.js). Her settings file stays as
  // the fallback: if Wrike can't be reached, the page shows what's in the file.
  var C = window.ROADMAP || {};
  var started = false;
  function start() {
    if (started) return; started = true;
    var s = document.createElement("script");
    s.src = "/assets/roadmap.js";
    document.body.appendChild(s);
  }
  function ok(u) { return typeof u === "string" && /^https?:\/\//.test(u); }
  function merge(w) {
    if (!w || started) return;
    C.dates = Object.assign({}, C.dates, w.dates || {});
    // Received only switches on: true in the file or true in Wrike both count
    var r = Object.assign({}, C.received);
    Object.keys(w.received || {}).forEach(function (k) { if (w.received[k]) r[k] = true; });
    C.received = r;
    var links = Object.assign({}, C.reviewLinks);
    Object.keys(w.reviewLinks || {}).forEach(function (k) { if (ok(w.reviewLinks[k])) links[k] = w.reviewLinks[k]; });
    // Two separate links from Wrike replace a single combined placeholder
    if (links.leadMagnet || links.emails) delete links.lmemail;
    C.reviewLinks = links;
    if (ok(w.commandCenterUrl)) C.commandCenterUrl = w.commandCenterUrl;
    if (w.showReview === true) C.showReview = true;
    window.ROADMAP = C;
  }
  var timer = setTimeout(start, 4000);   // never leave her looking at a blank page
  fetch("/api/wrike?client=" + encodeURIComponent(C.client || "") + "&token=" + encodeURIComponent(C.token || ""))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(merge)
    .catch(function () {})
    .then(function () { clearTimeout(timer); start(); });
})();
