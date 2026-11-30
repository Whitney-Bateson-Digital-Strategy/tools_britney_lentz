// GET /api/wrike?client=maryellen&token=...
// Reads the client's Wrike folder and returns her dates, what's been received and her review links,
// so the roadmap page follows Wrike instead of being edited by hand.
//
// It looks at the numbered steps in each task title ("... | 04. ◆ Lead magnet direction delivered"):
//   02b  access due                 -> dates.access, and when Completed: Step 1 items received
//   04   direction delivered        -> dates.directionArrives, review card on when Completed, direction link
//   05   direction approved         -> dates.directionDue
//   05c  email platform set up      -> received.email (only if this task exists)
//   08   lead magnet + emails       -> dates.lmArrives, lead magnet and email links
//   09   revisions + Zapier due     -> dates.revisionsDue, received.zap when Completed
//   12   handoff                    -> dates.handoff, Command Center / opt-in / thank you links
//   13   funnel edits due           -> dates.editsDue
//   14   funnel complete, ads on    -> dates.complete and dates.adsOn
//   15c  recap sent (or 15)         -> dates.recap
// Links come from the task description. Label a line ("Lead magnet: https://...") or just paste the link.
const { findClient } = require("./_notion");

const HOST = process.env.WRIKE_HOST || "www.wrike.com";

async function wrike(path) {
  const res = await fetch("https://" + HOST + "/api/v4" + path, {
    headers: { "Authorization": "bearer " + process.env.WRIKE_TOKEN }
  });
  const data = await res.json();
  if (!res.ok) throw new Error("Wrike " + res.status + ": " + (data.errorDescription || data.error || "unknown error"));
  return data;
}

// A folder can be given as its Wrike API id, or as the number at the end of its link (open.htm?id=123).
async function folderId(value) {
  const v = String(value);
  if (!/^\d+$/.test(v)) return v;
  const data = await wrike("/ids?type=ApiV2Folder&ids=" + encodeURIComponent("[" + v + "]"));
  const hit = data.data && data.data[0];
  if (!hit) throw new Error("Wrike folder " + v + " not found");
  return hit.id;
}

async function folderTasks(id) {
  const out = [];
  let next = "";
  do {
    const q = "?descendants=true&pageSize=200&fields=" + encodeURIComponent('["description"]') + (next ? "&nextPageToken=" + encodeURIComponent(next) : "");
    const data = await wrike("/folders/" + encodeURIComponent(id) + "/tasks" + q);
    out.push(...(data.data || []));
    next = data.nextPageToken || "";
  } while (next && out.length < 1000);
  return out;
}

// "Mary Ellen | 05b. Create Funnel Command Center" -> "05b"
function stepOf(title) {
  const m = /\|\s*(\d{2}[a-z]?)\.\s/.exec(String(title || ""));
  return m ? m[1] : null;
}

// Wrike descriptions are HTML. Turn them into plain lines, keeping each link's address.
function lines(html) {
  return String(html || "")
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>[\s\S]*?<\/a>/gi, " $1 ")
    .replace(/<br\s*\/?>|<\/p>|<\/li>|<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&#61;/g, "=").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ")
    .split("\n").map(s => s.trim()).filter(Boolean);
}
const URL_RE = /https?:\/\/[^\s<>"')]+/i;
// SOP links live in task descriptions too, so they never count as a client link.
const isSop = line => /^\s*SOPs?\s*:/i.test(line);

function linkFor(ls, label) {
  for (const l of ls) {
    if (isSop(l)) continue;
    const m = URL_RE.exec(l);
    if (m && label.test(l.slice(0, m.index))) return m[0];
  }
  return null;
}
function firstLink(ls) {
  for (const l of ls) {
    if (isSop(l)) continue;
    const m = URL_RE.exec(l);
    if (m) return m[0];
  }
  return null;
}

// The whole translation from Wrike tasks to roadmap settings. Kept separate so it can be tested.
function mapTasks(tasks) {
  const by = {};
  tasks.forEach(t => {
    if (t.status === "Cancelled" || t.status === "Deferred") return;
    const s = stepOf(t.title);
    if (s && !by[s]) by[s] = t;
  });
  const due = s => (by[s] && by[s].dates && by[s].dates.due ? String(by[s].dates.due).slice(0, 10) : null);
  const done = s => !!(by[s] && by[s].status === "Completed");
  const desc = s => lines(by[s] && by[s].description);

  const dates = {};
  const put = (k, v) => { if (v) dates[k] = v; };
  put("access", due("02b"));
  put("directionArrives", due("04"));
  put("directionDue", due("05"));
  put("lmArrives", due("08"));
  put("revisionsDue", due("09"));
  put("handoff", due("12"));
  put("editsDue", due("13"));
  put("complete", due("14"));
  put("adsOn", due("14"));
  put("recap", due("15c") || due("15"));

  // Only ever switches things on. Anything already true in her settings file stays true.
  const received = {};
  if (done("02b")) { received.email = true; received.web = true; received.fb = true; received.ack = true; }
  // A separate "email platform" task (05c) decides the email item on its own
  if (by["05c"] && /email/i.test(by["05c"].title)) {
    if (done("05c")) received.email = true; else delete received.email;
  }
  if (done("09")) received.zap = true;

  const reviewLinks = {};
  const d04 = desc("04"), d08 = desc("08"), d12 = desc("12");
  const direction = linkFor(d04, /direction/i) || firstLink(d04);
  if (direction) reviewLinks.direction = direction;
  const lm = linkFor(d08, /lead\s*magnet|freebie|guide/i);
  const emails = linkFor(d08, /emails?|sequence/i);
  if (lm || emails) { if (lm) reviewLinks.leadMagnet = lm; if (emails) reviewLinks.emails = emails; }
  else { const one = firstLink(d08); if (one) reviewLinks.lmemail = one; }
  const optIn = linkFor(d12, /opt[\s-]*in/i);
  const thankYou = linkFor(d12, /thank\s*you|ty\s*page/i);
  if (optIn) reviewLinks.optIn = optIn;
  if (thankYou) reviewLinks.thankYou = thankYou;
  const cc = linkFor(d12, /command\s*cent/i) || (optIn || thankYou ? null : firstLink(d12)) || linkFor(desc("05b"), /command\s*cent/i);

  const out = { dates, received, reviewLinks };
  if (cc) out.commandCenterUrl = cc;
  if (done("04")) out.showReview = true;
  return out;
}

module.exports = async (req, res) => {
  const { client: slug, token } = req.query || {};
  const client = findClient(slug, token);
  if (!client) return res.status(403).json({ error: "Unknown client" });
  if (!client.wrike) return res.status(404).json({ error: "No Wrike folder set for this client" });
  if (!process.env.WRIKE_TOKEN) return res.status(500).json({ error: "WRIKE_TOKEN is not set" });
  try {
    const tasks = await folderTasks(await folderId(client.wrike));
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(mapTasks(tasks));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not load Wrike" });
  }
};
module.exports.mapTasks = mapTasks;
module.exports.stepOf = stepOf;
