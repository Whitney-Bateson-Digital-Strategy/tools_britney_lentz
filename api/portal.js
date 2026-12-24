// The client portal's data. GET /api/portal?key=rec... returns what her page needs. POST saves a form or a tick.
// The key is her Airtable record ID: long, random, and only ever in her own link.
// Needs AIRTABLE_TOKEN in Vercel (read and write records, DFY Funnel Leads base only).
const { notion, textChunks } = require("./_notion");
const TABLE = "https://api.airtable.com/v0/appT34gYP3ckqat1B/tblmuF0eT95SXTvax/";

// Days the team is out. One list for every client.
const AWAY = [{ start: "2026-12-24", end: "2027-01-01", back: "2027-01-04" }];

const F = {
  stage: "fld6nmdysFsnXIGjP",
  firstName: "fldmEyJ4KONqI0FKf", client: "fldvw8dnanK0J2grB", platform: "fld9I7mg27OwejKXH", website: "fldjdup4nxMOID9u7",
  webStatus: "fldjYCiJAxcfJS9S0", emailStatus: "flds1BeOo4eGD4VkN", webHow: "fld81p4p6KLvU4T7K", emailHow: "fldUhV1d6rxF22A5E",
  schedule: "fldRRoAiDoRWJWWGT", facebook: "fldsLYSjgxtUdBZGb", access: "fldWvkMkeQApeulkK", direction: "fldv6hOREXxTvZonH", revisions: "fldcUaxa4V8FfNn5k", zapier: "fldvo9kOiJXyjdPJZ", talk: "fld1kAymlm6aPxxlK", edits: "fldJXx83zHBfyN7VB",
  readyDirection: "fldBAc4Scc1WMZKT0", readyLm: "fldewz0FxOXTcmtad", readyFunnel: "fldSoQq2Vk7LGUskA"
};
const DATES = { access: "fldvbzvDcOyY8zAoO", directionSent: "fldVwJek3RExE3l9x", directionDue: "fld7PjVbnXajUcezu", lmSent: "fldvi4KrVjOGkKn6T", revisionsDue: "fldpgZzMqapOGprbC", handoff: "fld5aQyfNFvX1apKg", editsDue: "fldHwBKA35YRuKdaw", adsOn: "fldolrVvWxjrhZgC4", recap: "fldYyK93wwlS9xgF5" };
const LINKS = { direction: "fldI3IE4aNrZOK414", leadMagnet: "fldDdSiwfq0JgjN8G", emails: "fld0roAXlz2wyIKgi", optIn: "fldofHp94avZs6wtO", thankYou: "fldkXEkNgGXtUckRz", commandCenter: "fldZsufePZufVk6ok", digitalSero: "flddyaA1vxvgcUxw8", pdf: "fldkOwG7TNYgi8bjz", adImages: "fld3KYXiZyztnslbx", recap: "fldi9vWIS7ZQT21hY" };

// step she finished -> [what it changes in Airtable, form name in Client Feedback, access item]
const DIFFERENT = "I'd like to talk through a different direction";
const STEPS = {
  schedule: [{ [F.schedule]: true }, "Schedule acknowledgement"],
  website: [{ [F.webStatus]: "Shared" }, "Access checklist", "Website access"],
  email: [{ [F.emailStatus]: "Shared" }, "Access checklist", "Email software access"],
  facebook: [{ [F.facebook]: true }, "Access checklist", "Facebook access"],
  zapier: [{ [F.zapier]: true }, "Access checklist", "Zapier access"],
  direction: [{ [F.direction]: true }, "Lead magnet direction"],
  revisions: [{ [F.revisions]: true }, "Lead magnet & email feedback"],
  edits: [{ [F.edits]: true }, "Funnel edits"]
};

async function airtable(key, fields) {
  const res = await fetch(TABLE + key + "?returnFieldsByFieldId=true", {
    method: fields ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + process.env.AIRTABLE_TOKEN, "Content-Type": "application/json" },
    body: fields ? JSON.stringify({ fields, returnFieldsByFieldId: true }) : undefined
  });
  if (res.status === 404 || res.status === 403) return null;
  if (!res.ok) throw new Error("Airtable " + res.status);
  return (await res.json()).fields;
}

// Only what her page shows. Her email address, internal notes and everything else stay in Airtable.
function toPortal(f) {
  const pick = map => Object.fromEntries(Object.entries(map).map(([k, id]) => [k, f[id] || ""]));
  const how = t => String(t || "").replace("reply to this email with a screenshot and I'll walk you through it", "email us a screenshot and we'll walk you through it");
  return {
    firstName: f[F.firstName] || "there", platform: f[F.platform] || "", website: f[F.website] || "",
    dates: pick(DATES), links: pick(LINKS), away: AWAY,
    directions: { website: how(f[F.webHow]), email: how(f[F.emailHow]) },
    talk: !!f[F.talk], complete: String(f[F.stage] || "").startsWith("8"),
    lost: { website: f[F.webStatus] === "Can't find it", email: f[F.emailStatus] === "Can't find it" },
    ready: { direction: !!f[F.readyDirection], lm: !!f[F.readyLm], funnel: !!f[F.readyFunnel] },
    done: { schedule: !!f[F.schedule], access: !!f[F.access], website: f[F.webStatus] === "Shared", email: f[F.emailStatus] === "Shared", facebook: !!f[F.facebook], direction: !!f[F.direction], revisions: !!f[F.revisions], zapier: !!f[F.zapier], edits: !!f[F.edits] }
  };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = String((req.query || {}).key || "");
  if (!/^rec[A-Za-z0-9]{14}$/.test(key)) return res.status(404).json({ error: "Not found" });
  try {
    let f = await airtable(key);
    if (!f) return res.status(404).json({ error: "Not found" });
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const step = Object.prototype.hasOwnProperty.call(STEPS, body.step) && STEPS[body.step];
      if (!step) return res.status(400).json({ error: "Unknown step" });
      const [change, form, item] = step, name = String(f[F.client] || "Client");
      const answers = (Array.isArray(body.answers) ? body.answers : []).slice(0, 20);
      const properties = {
        "Name": { title: [{ type: "text", text: { content: (name + ": " + (item ? item + " ✓" : form)).slice(0, 200) } }] },
        "Client": { select: { name: name.replace(/,/g, " ").slice(0, 100) } }, "Form": { select: { name: form } },
        "Submitted": { date: { start: new Date().toISOString() } }, "Status": { select: { name: "New" } }
      };
      if (item) properties["Item"] = { select: { name: item } };
      const children = answers.flatMap(x => [
        { object: "block", type: "heading_3", heading_3: { rich_text: textChunks(x && x.q).slice(0, 1) } },
        { object: "block", type: "paragraph", paragraph: { rich_text: textChunks(x && x.a).slice(0, 20) } }]);
      await notion("/pages", { parent: { database_id: process.env.NOTION_DATABASE_ID }, properties, children });
      // Asking for a different direction isn't an approval, so that box stays for us to check
      const different = body.step === "direction" && answers.some(x => x && x.a === DIFFERENT);
      f = await airtable(key, different ? { [F.talk]: true } : change) || f;
      return res.status(200).json(toPortal(f));
    }
    return res.status(200).json(toPortal(f));
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ error: "Could not load" });
  }
};
module.exports.toPortal = toPortal;
