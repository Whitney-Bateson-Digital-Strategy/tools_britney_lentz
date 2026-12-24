// Tells Airtable when a client finishes a step, so the matching box gets checked on her Funnel Builds row.
// Airtable's "Roadmap update" automation finds her row by the end of her Roadmap page link (like /kelsey).
// Notion stays the main record: if Airtable is down or not set up, the client's form still saves as usual.
const DIFFERENT = "I'd like to talk through a different direction";

// Which box this submission checks, or null if it doesn't check one.
function stepFor(form, item, answers) {
  if (form === "access") return item === "zap" ? "zapier" : null;
  if (form === "lmemail" || form === "edits") return form;
  if (form === "direction") {
    // Asking for a different direction isn't an approval, so leave the box for us
    const wantsChange = (Array.isArray(answers) ? answers : []).some(x => x && x.a === DIFFERENT);
    return wantsChange ? null : "direction";
  }
  return null;
}

async function tellAirtable(slug, form, item, answers) {
  const url = process.env.AIRTABLE_ROADMAP_WEBHOOK;
  const step = stepFor(form, item, answers);
  if (!url || !step) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: JSON.stringify({ client: slug, step }) }),
      signal: AbortSignal.timeout(4000)   // never keep her waiting on Airtable
    });
    if (!res.ok) throw new Error("Airtable " + res.status);
    return true;
  } catch (err) {
    console.error("Airtable update failed for " + slug + " (" + step + "):", err.message);
    return false;
  }
}

module.exports = { tellAirtable, stepFor };
