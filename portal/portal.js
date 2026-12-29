// The client portal. One page for every client: it works out what to show from her Airtable row.
// Portal.mount(element, data, { save, now }) draws it. save(step, answers) returns the updated data.
(function (root) {
  const EMAIL = "admin@whitneybateson.com";
  const parse = s => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const long = s => parse(s).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const short = s => parse(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const link = u => /^https:\/\//.test(u || "") ? u : "";
  const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
  const noPlatform = p => !p || p === "Not sure / don't have one";
  const kit = p => p === "Kit (ConvertKit)" ? "Kit" : p === "Other" || noPlatform(p) ? "your email platform" : p;

  const STAGES = ["Getting started", "Lead magnet and emails", "Pages and ads", "Review and launch"];

  const allAccess = d => d.done.access || ((d.done.website || d.website === "No website yet") && d.done.email && d.done.facebook);

  // ---- What's true right now ----
  function read(d, now) {
    const today = iso(now || new Date()), D = d.dates, done = d.done, on = d.ready;
    const needZap = !done.zapier && d.platform !== "Go High Level";
    const accessIn = allAccess(d);
    const started = accessIn && done.schedule;
    const recapIn = !!link(d.links.recap);
    const live = !!(d.complete || recapIn || (on.funnel && done.edits && D.adsOn && D.adsOn <= today));
    // Support is over once her recap link is in Airtable (or she's marked Complete and her recap date has passed)
    const ended = recapIn || (!!d.complete && !(D.recap && D.recap >= today));
    const stage = live ? 4 : on.funnel ? 3 : done.revisions ? 2 : done.direction || on.direction || started ? 1 : 0;
    const acts = []; let due = "";
    const add = (when, a) => { if (when && (!due || when < due)) due = when; acts.push(a); };

    if (!live) {
      if (!done.schedule && !done.direction) add(D.access, { id: "schedule", t: "Approve your schedule", d: "Read how your dates and reviews work, then let us know they're good.", form: "schedule", go: "Read and approve" });
      if (!done.access) {
        if (!done.website && d.website !== "No website yet") add(D.access, { id: "website", t: d.lost.website ? "Send your website invite again" : "Share your website access", d: d.lost.website ? "You marked this as shared, but we don't see the invite yet." : `Add ${EMAIL} as an administrator.`, how: d.directions.website, tick: "I've shared it" });
        if (!done.email) add(D.access, noPlatform(d.platform)
          ? { id: "email", t: "Choose your email platform", d: "Not sure which one to pick? Email us and we'll help you choose.", mail: "Help me choose an email platform" }
          : { id: "email", t: d.lost.email ? `Send your ${kit(d.platform)} invite again` : `Share your ${kit(d.platform)} access`, d: d.lost.email ? "You marked this as shared, but we don't see the invite yet." : `Add ${EMAIL} as a user.`, how: d.directions.email, tick: "I've shared it" });
        if (!done.facebook && link(d.links.digitalSero)) add(D.access, { id: "facebook", t: "Connect your Meta ad account (Facebook and Instagram)", d: "This gives us access to set up your ads, not to your personal Facebook profile. The link only works once, so open it when you're ready to finish.", open: [["Connect Meta ad account", d.links.digitalSero]], tick: "I've connected it" });
      }
      if (on.direction && !done.direction && !d.talk) add(D.directionDue, { id: "direction", t: "Approve your lead magnet direction", d: "This is the idea, the title, and who it's for. You'll review the finished wording later.", open: [["Open your direction", d.links.direction]], form: "direction", go: "Send feedback" });
      if (on.lm && !done.revisions) {
        add(D.revisionsDue, { id: "lm", t: "Review your lead magnet", d: "Make your edits, or leave comments and we'll make the changes.", open: [["Open lead magnet", d.links.leadMagnet]] });
        add(D.revisionsDue, { id: "emails", t: "Review your emails", d: "Make your edits, or leave comments and we'll make the changes.", open: [["Open emails", d.links.emails]] });
      }
      if (on.funnel && !done.edits) add(D.editsDue, { id: "funnel", t: "Look over your pages and ads", d: "Check your opt-in page, thank you page, and ads for anything that's wrong or doesn't sound like you.", open: [["Open Command Center", d.links.commandCenter], ["Opt-in page", d.links.optIn], ["Thank you page", d.links.thankYou]] });
      if (needZap && (on.lm || on.funnel)) add(on.funnel || done.revisions ? D.editsDue : D.revisionsDue, { id: "zapier", t: "Share your Zapier access", d: `Zapier sends people who sign up through your ad to ${kit(d.platform)}.`, how: `Use LastPass or another password sharing app to share your login with ${EMAIL}. You'll need a paid Zapier plan, since the free one doesn't connect to Facebook sign-up forms. Zapier may send you a code when we log in, so email us a day and time when you can watch for it.`, tick: "I've shared it" });
      if (on.lm && !done.revisions) add(D.revisionsDue, { id: "revisions", t: "Tell us you're done", d: "Send this once you've been through everything. It's your one round of revisions.", form: "revisions", go: "I'm done with my edits" });
      if (on.funnel && !done.edits) add(D.editsDue, { id: "edits", t: "Send your edits", d: "Put everything in one list. If it all looks good, just say so.", form: "edits", go: "Send my edits" });
    }

    // Nothing needed: say what we're doing and when she'll hear from us
    let quiet = null;
    if (!acts.length && !live) {
      const by = (when, a, b) => when && when >= today ? `${a} on <b>${long(when)}</b>.` : `${a} ${b || "as soon as it's ready"}.`;
      quiet = d.talk && !done.direction ? ["Thanks for telling us you'd like a different direction. ", "We'll email you to talk it through."]
        : !started ? ["We're getting your project set up. ", "We'll email you when there's something for you to do."]
        : !on.direction && !done.direction ? ["We have everything we need to start, and we're working on your lead magnet direction. ", by(D.directionSent, "We'll email it to you")]
        : !on.lm ? ["We have your feedback, and we're writing your lead magnet and emails. ", by(D.lmSent, "We'll email them to you")]
        : !on.funnel ? ["We have your edits, and we're building your pages and ads. ", by(D.handoff, "We'll email you", "as soon as your funnel is ready")]
        : ["We have your edits, and we're making the final changes. ", D.adsOn ? `As of right now, your ads are set to go live on <b>${long(D.adsOn)}</b>. You can turn them on yourself, or we can do it for you. Just email us which you'd prefer.` : "We'll email you when your ads are ready to go live."];
    }
    return { today, stage, live, ended, acts, due, late: !!(due && due < today), quiet, needZap };
  }

  // ---- Forms (same questions as the current roadmap) ----
  const REVIEWED = ["I've reviewed my full lead magnet and made my edits or left comments on it.", "I've reviewed all of my emails and made my edits or left comments in the email doc.", "I've double-checked the details that need to be exactly right: names, credentials, program names, pricing and links.", "These are all of my changes, and I'm ready for you to get to work."];
  const FORMS = {
    schedule: d => ({ title: "Your schedule and how reviews work", send: "Approve my schedule", html: `
      <h4>Your dates</h4><ul>${mine(d).filter(x => x[1]).map(x => `<li><b>${long(x[1])}</b>: ${x[2]}</li>`).join("")}</ul><p>Getting us what we need on these days keeps your launch on track${d.dates.adsOn ? `, with your ads set to go live on ${long(d.dates.adsOn)}` : ""}.</p>
      <h4>Reviewing your funnel</h4><p>${HELP.reviews(d)}</p><h4>Zapier &amp; your ad budget</h4><p>${HELP.costs}</p>`,
      fields: [{ k: "text", l: "Any dates that won't work?", h: "Let us know within two business days and we'll see what we can do. All good? Leave this blank." }, { k: "check", l: "I've read my schedule and how reviews work, and I'm ready to get started.", r: 1 }] }),
    direction: () => ({ title: "Your lead magnet direction", send: "Send my feedback", fields: [
      { k: "radio", l: "How do you feel about this direction?", r: 1, o: ["Love it, go ahead and build it", "Love it, with a few small tweaks", "I'd like to talk through a different direction"] },
      { k: "text", l: "What would you like us to tweak?", h: "The title, the angle, who it's for, or what's inside. No tweaks? Leave this blank." }] }),
    revisions: () => ({ title: "Tell us you're done", send: "Send it over", fields: REVIEWED.map(l => ({ k: "check", l, r: 1 })).concat({ k: "text", l: "Anything else you'd like to share with us?" }) }),
    edits: () => ({ title: "Your funnel edits", send: "Send my edits", html: "<p>Your ads are written to meet Meta's rules for health and wellness ads, so for those we're only looking for big things, like a wrong name, credential or link.</p>", fields: [
      { k: "text", l: "Anything that looks off?", h: "Tell us which piece and what's wrong. All good? Just write none.", r: 1 },
      { k: "check", l: "This is my complete list of changes, and I'm ready for you to get to work.", r: 1 }] })
  };
  const HELP = {
    reviews: d => `We'll have a few opportunities for you to weigh in as we build your funnel!</p>
      <p>You'll have one round of revisions on your lead magnet and emails. Simply make your edits directly in the files we share and use the form on this page to let us know when you're finished.</p>
      <p>Once your full funnel is ready, you'll have ${d.dates.editsDue ? "until " + long(d.dates.editsDue) : "a couple of days"} to review your pages and ads and send us any final edits.`,
    costs: `Zapier works behind the scenes to automatically send your new subscribers from your Meta ads to your email platform. Unless you're using GoHighLevel, you'll need a paid Zapier subscription.</p>
      <p>If you're new to Zapier, we recommend starting with a monthly plan. This gives you the flexibility to pause your subscription during months when you're not running ads. We've also included ideas in your Ads Made Simple course for using Zapier in other areas of your business!</p>
      <p>Your ad budget is separate and paid directly to Meta. We recommend starting at $5 per day.`,
    support: d => `We'll be here to support you from launch day through your personalized recap${d.dates.recap ? " on " + long(d.dates.recap) : ""}!</p>
      <p>Have questions about your results? Notice something odd in your ad account? Get a notification from Meta that you're not sure what to do with? <a href="mailto:${EMAIL}">Email Priscilla</a>, and she'll get back to you within one business day. We'll also make sure your new subscribers are successfully making their way into your email platform.</p>
      <p>We've intentionally kept your campaign simple: one campaign, one audience, and three ads. At $5 per day, you can typically expect anywhere from 1 to 8 new subscribers a day, depending on your cost per lead.</p>
      <p><b>Our biggest piece of advice? Give your funnel time to work!</b></p>
      <p>We recommend keeping your campaign as-is until you've welcomed 300 to 400 new subscribers. This can take a few months, but it gives you a much better picture of what's working and where there might be opportunities to improve.</p>
      <p>That's why our post-launch support focuses on monitoring, troubleshooting, and understanding your results rather than creating new ads, testing new audiences, or making changes to your live campaign.`,
    course: `You don't need to become a Meta ads expert to manage your funnel moving forward!</p>
      <p>Your step-by-step course is already available and will walk you through understanding your results, managing your ads, and making simple adjustments when the time comes.</p>
      <ul><li><b>Username:</b> The email address you used to purchase your funnel</li><li><b>Password:</b> Your last name, starting with a lowercase letter</li></ul>
      <p><a href="https://tools.whitneybateson.com/ads/course-login/" target="_blank" rel="noopener noreferrer">Access Ads Made Simple</a></p>
      <p>Have trouble logging in? Just <a href="mailto:${EMAIL}">send us an email</a> and we'll get you squared away.`
  };

  // The four dates that are hers: [step, date, what to do, done?]
  function mine(d) {
    return [["access", d.dates.access, "Approve your schedule and share your access", d.done.schedule && allAccess(d)],
      ["direction", d.dates.directionDue, "Approve your lead magnet direction", d.done.direction],
      ["revisions", d.dates.revisionsDue, "Send your lead magnet and email edits" + (d.platform === "Go High Level" ? "" : ", and share Zapier"), d.done.revisions],
      ["edits", d.dates.editsDue, "Send your funnel edits", d.done.edits]];
  }
  function dates(d, s) {
    const ours = [["", d.dates.directionSent, "Your lead magnet direction arrives", d.ready.direction || d.done.direction], ["", d.dates.lmSent, "Your lead magnet and emails arrive", d.ready.lm || d.done.revisions],
      ["", d.dates.handoff, "Your funnel is ready to look over", d.ready.funnel], ["", d.dates.adsOn, "Your ads go live", s.live], ["", d.dates.recap, "Your ad support recap", d.dates.recap < s.today && s.live]];
    return mine(d).map(x => x.concat(true)).concat(ours.map(x => x.concat(false))).map((x, i) => [x, i]).filter(([x]) => x[1]).sort((a, b) => a[0][1] < b[0][1] ? -1 : a[0][1] > b[0][1] ? 1 : a[0][4] - b[0][4] || a[1] - b[1]).map(([x]) => x);
  }
  function cal(day, what) {
    const n = parse(day); n.setDate(n.getDate() + 1);
    const t = encodeURIComponent(what + " (Whitney Bateson)"), a = day.slice(0, 10).replace(/-/g, ""), b = iso(n).replace(/-/g, ""), x = encodeURIComponent("Open your client portal to see what to do. Questions? Email " + EMAIL);
    return `<details class="cal"><summary aria-label="Add to calendar: ${esc(what)}">Add to calendar</summary><div><a target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${t}&dates=${a}/${b}&details=${x}">Google</a><a target="_blank" rel="noopener noreferrer" href="https://outlook.live.com/calendar/0/deeplink/compose?subject=${t}&startdt=${day.slice(0, 10)}&enddt=${iso(n)}&allday=true&body=${x}">Outlook</a></div></details>`;
  }

  // ---- Drawing ----
  const pin = c => `<svg viewBox="0 0 30 38" aria-hidden="true"><path class="pin" d="M15 2a12 12 0 0 1 12 12c0 9-12 22-12 22S3 23 3 14A12 12 0 0 1 15 2z"/>${c === "done" ? '<path class="tk" d="M10 14.5l3.6 3.6L20.5 11"/>' : c === "now" ? '<circle cx="15" cy="14" r="4.5"/>' : ""}</svg>`;
  const btn = (t, u, go) => link(u) ? `<a class="b${go ? " go" : ""}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : "";

  function field(f, id) {
    if (f.k === "text") return `<div class="f"><label for="${id}">${esc(f.l)}</label>${f.h ? `<small id="${id}h">${esc(f.h)}</small>` : ""}<textarea id="${id}" rows="3" data-q="${esc(f.l)}"${f.r ? " required" : ""}${f.h ? ` aria-describedby="${id}h"` : ""}></textarea></div>`;
    if (f.k === "radio") return `<fieldset class="f"><legend>${esc(f.l)}</legend>${f.o.map((o, i) => `<label class="ck"><input type="radio" id="${id}${i}" name="${id}" value="${esc(o)}" data-q="${esc(f.l)}"${f.r ? " required" : ""}><span>${esc(o)}</span></label>`).join("")}</fieldset>`;
    return `<label class="ck"><input type="checkbox" id="${id}" data-q="${esc(f.l)}"${f.r ? " required" : ""}><span>${esc(f.l)}</span></label>`;
  }
  function action(a, d) {
    const F = a.form && FORMS[a.form](d), opens = (a.open || []).filter(o => link(o[1]));
    const missing = a.open && !opens.length ? `<span class="ok">Link coming soon</span>` : "";
    return `<li id="a-${a.id}"><div class="act"><div><b>${esc(a.t)}</b><span class="d">${esc(a.d)}</span></div><div class="bt">${missing}${opens.map((o, i) => btn(o[0], o[1], !i && !a.form)).join("")}
      ${a.how ? `<button type="button" class="b" data-how="${a.id}" aria-expanded="false">Show me how</button>` : ""}${a.mail ? `<a class="b" href="mailto:${EMAIL}?subject=${encodeURIComponent(a.mail)}">Email us</a>` : ""}
      ${a.tick ? `<button type="button" class="b${opens.length ? "" : " go"}" data-tick="${a.id}">${esc(a.tick)}</button>` : ""}${F ? `<button type="button" class="b go" data-form="${a.form}" aria-expanded="false">${esc(a.go)}</button>` : ""}</div></div>
      ${a.how ? `<div class="how" id="how-${a.id}" hidden>${esc(a.how)}</div>` : ""}
      ${F ? `<form class="form" id="form-${a.form}" data-step="${a.form}" novalidate hidden><h3>${F.title}</h3>${F.html || ""}${F.fields.map((f, i) => field(f, `${a.form}-${i}`)).join("")}<p class="msg" role="alert"></p><div class="bt" style="margin-top:16px"><button class="b go">${F.send}</button></div></form>` : ""}<p class="msg" role="alert" data-err="${a.id}"></p></li>`;
  }

  // ---- After support ends: her links, what to do now, and ways to keep working together ----
  function endPage(d, s, name) {
    const L = d.links, cc = link(L.commandCenter);
    const tiles = [["Your recap", "Your results from ad support, and what we recommend you do next.", L.recap, "Read your recap"],
      ["Opt-in page", "Where new subscribers sign up. Share it anywhere: your website, newsletter, or email signature.", L.optIn, "Open page"],
      ["Thank you page", "What people see right after they sign up.", L.thankYou, "Open page"],
      ["Lead magnet PDF", "The file your welcome emails link to.", L.pdf, "Open PDF"],
      ["Lead magnet in Canva", "Where you edit the design and wording. Before you change it, watch the steps in your Command Center for updating your PDF.", L.leadMagnet, "Edit in Canva"],
      ["Welcome emails", "The doc with your email copy.", L.emails, "Open emails"],
      ["Ad images", "Your ads in Canva, ready to change or refresh.", L.adImages, "Edit in Canva"]].filter(t => link(t[2]));
    const mailBtn = (t, subject) => `<a class="b" href="mailto:${EMAIL}?subject=${encodeURIComponent(subject)}">${t}</a>`;
    const offers = [["Get a one-time ads review", "We'll look at your ads with you, explain what your numbers mean, and help you decide what to do next.", mailBtn("Email Priscilla", "One-time ads review")],
      ["Build another funnel", "A new lead magnet, emails, and ads for a different offer or audience. Returning clients get a discount, so email Priscilla for your coupon code.", mailBtn("Get my coupon code", "Coupon code for another funnel")],
      ["Get found on Google", "SEO support that helps people find your website without an ad.", btn("See SEO services", "https://offers.whitneybateson.com/seo-services/")],
      ["Book a coaching call with Whitney", "Talk one-on-one with Whitney to plan your marketing or get answers about your funnel.", btn("Book a call", "https://whitneybateson.as.me/coaching-call")]];
    const ds = dates(d, s);
    return `<header class="top"><div class="in"><p class="brand">Whitney Bateson Digital Strategy</p><h1>Your funnel is up and running, ${name}!</h1>
      <p>${d.dates.recap && d.dates.recap <= s.today ? `Your ad support wrapped up on ${long(d.dates.recap)}. ` : "Your ad support has wrapped up. "}Here's everything we built, and where you can go from here.</p></div></header>
    <main class="in"><section class="card quiet" id="card" tabindex="-1"><h2>Start with your Command Center</h2><p>${cc ? "It has every piece of your funnel, with short videos that show you how each one works and how to make changes." : `Need a file or a walkthrough? Email ${mail} and we'll send you the link.`}</p>${cc ? `<div class="bt" style="margin-top:18px">${btn("Open your Command Center", cc, 1)}</div>` : ""}</section>
      ${tiles.length ? `<section class="sec"><h2>Your links</h2><ul class="acts">${tiles.map(t => `<li><div class="act"><div><b>${t[0]}</b><span class="d">${t[1]}</span></div><div class="bt">${btn(t[3], t[2])}</div></div></li>`).join("")}</ul></section>` : ""}
      <section class="next"><h2>Want our help with what's next?</h2><ul>${offers.map(o => `<li><h3>${o[0]}</h3><p>${o[1]}</p>${o[2]}</li>`).join("")}</ul><p class="alt">Not sure which one fits? Email ${mail} and tell us what you're working on.</p></section>
      ${ds.length ? `<section class="sec more"><details><summary>See your project timeline</summary><div><ul class="list">${ds.map(x => `<li><span class="w">${short(x[1])}</span><span class="n">${x[2]}</span></li>`).join("")}</ul></div></details></section>` : ""}</main>
    <footer class="foot"><div class="in"><p>Bookmark this page so it's easy to come back to. It's just for you, so please don't share the link.</p></div></footer>`;
  }

  function view(d, now) {
    const s = read(d, now), L = d.links, name = esc(d.firstName), n = s.acts.length;
    if (s.ended) return endPage(d, s, name);
    const away = (d.away || []).find(a => { const w = parse(a.start); w.setDate(w.getDate() - 7); return iso(w) <= s.today && s.today < a.back; });
    const cc = (d.ready.funnel || d.complete) && link(L.commandCenter);
    const support = s.live && d.dates.recap && s.today <= d.dates.recap;
    const links = [["Lead magnet direction", L.direction, d.ready.direction], ["Lead magnet", L.leadMagnet, d.ready.lm], ["Emails", L.emails, d.ready.lm], ["Opt-in page", L.optIn, d.ready.funnel], ["Thank you page", L.thankYou, d.ready.funnel], ["Lead magnet PDF", L.pdf, s.live], ["Ad images", L.adImages, s.live], ["Funnel Command Center", L.commandCenter, d.ready.funnel]].filter(x => (x[2] || d.complete) && link(x[1]));
    const ds = dates(d, s);

    const card = s.live ? `<h2>Everything lives in your Command Center</h2><p>Your lead magnet, pages, emails, and ads are all there, with short videos that show you how each piece works.</p>${cc ? `<div class="bt" style="margin-top:18px">${btn("Open your Command Center", cc, 1)}</div>` : ""}
        ${support ? `<p style="margin-top:18px"><b>Ad support is on through ${long(d.dates.recap)}.</b> Questions about your results or your new subscribers? Email ${mail}.</p>` : ""}`
      : n ? `<h2>Here's what we need from you</h2><p class="due${s.late ? " late" : ""}">${!s.due ? "" : s.late ? `This was due <b>${long(s.due)}</b>. Please send it as soon as you can. Your live date may need to move to the next opening in our schedule.` : s.due === s.today ? `Due by the end of the day <b>today</b>` : `By the end of the day <b>${long(s.due)}</b>`}</p><ul class="acts">${s.acts.map(a => action(a, d)).join("")}</ul>`
      : `<h2>Nothing needed from you right now</h2><p>${s.quiet.join("")}</p>`;

    return `<header class="top"><div class="in"><p class="brand">Whitney Bateson Digital Strategy</p><h1>${s.live ? `Your funnel is live, ${name}!` : `Hi, ${name}!`}</h1>
      <p>${s.live ? "Your lead magnet, emails, and ads are up and running." : "Welcome to your funnel headquarters! This is where you'll find everything you need throughout our time together, including your upcoming dates, action items, and project updates."}</p>
      ${away ? `<p class="away">${s.today < away.start ? "We'll be" : "We're"} out ${short(away.start)} to ${short(away.end)}. Replies pick back up ${long(away.back)}.</p>` : ""}
      <ol class="route" aria-label="Your project stages">${STAGES.map((t, i) => { const c = i < s.stage ? "done" : i === s.stage ? "now" : ""; return `<li class="${c}"${c === "now" ? ' aria-current="step"' : ""}>${pin(c)}${t}${c === "done" ? '<span class="sr"> (done)</span>' : ""}</li>`; }).join("")}</ol></div></header>
    <main class="in"><section class="card${n && !s.live ? "" : " quiet"}" id="card" tabindex="-1">${card}</section>
      ${ds.length ? `<section class="sec"><h2>${s.live ? "Your timeline" : "Your dates"}</h2><ul class="list">${ds.map(x => `<li><span class="w">${short(x[1])}</span><span class="n">${x[2]}${x[4] && !x[3] && !d.complete ? ' <span class="you">Your turn</span>' : ""}</span>${x[3] || (d.complete && x[1] < s.today) ? '<span class="ok">Done</span>' : x[4] && x[1] >= s.today ? cal(x[1], x[2]) : ""}</li>`).join("")}</ul></section>` : ""}
      ${links.length ? `<section class="sec"><h2>Your links</h2><ul class="list lk">${links.map(x => `<li><a href="${esc(x[1])}" target="_blank" rel="noopener noreferrer">${x[0]}</a></li>`).join("")}</ul></section>` : ""}
      <section class="sec more"><h2>${s.live ? "What's next" : "A few things to know along the way"}</h2>
        ${s.live ? "" : `<details><summary>Reviewing your funnel</summary><div><p>${HELP.reviews(d)}</p></div></details><details><summary>Zapier &amp; your ad budget</summary><div><p>${HELP.costs}</p></div></details>`}
        <details><summary>${s.live ? "Ad support" : "What happens once your ads go live?"}</summary><div><p>${HELP.support(d)}</p></div></details><details><summary>Your Ads Made Simple course</summary><div><p>${HELP.course}</p></div></details>
        ${s.live ? `<details><summary>Keep working with us</summary><div><p>We can keep managing your ads month to month, build another funnel, help people find you on Google, or plan your marketing with you one-on-one. Email ${mail} and we'll talk through what fits.</p></div></details>` : ""}</section></main>
    <footer class="foot"><div class="in"><p>Questions? Email ${mail}. This page is just for you, so please don't share the link.</p></div></footer>`;
  }

  function mount(el, data, opt) {
    let d = data;
    const now = () => opt.now ? opt.now() : new Date();
    const draw = () => { el.innerHTML = view(d, now()); };
    async function send(step, answers, b, err) {
      const label = b.textContent; b.disabled = true; b.textContent = "Sending..."; err.textContent = "";
      try { d = await opt.save(step, answers); draw(); el.querySelector("#card").focus({ preventScroll: true }); el.querySelector("#card").scrollIntoView({ block: "center" }); }
      catch (e) { b.disabled = false; b.textContent = label; err.textContent = "That didn't go through. Please try again, or email us at " + EMAIL + "."; }
    }
    el.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      const box = b.dataset.how ? "#how-" + b.dataset.how : b.dataset.form ? "#form-" + b.dataset.form : "";
      if (box) { const t = el.querySelector(box); t.hidden = !t.hidden; b.setAttribute("aria-expanded", !t.hidden); if (!t.hidden) t.scrollIntoView({ block: "nearest" }); }
      if (b.dataset.tick) send(b.dataset.tick, [], b, el.querySelector(`[data-err="${b.dataset.tick}"]`));
    };
    el.onsubmit = e => {
      const f = e.target; e.preventDefault();
      const err = f.querySelector(".msg"), bad = f.querySelector(":invalid:not(fieldset)");
      if (bad) { err.textContent = bad.type === "checkbox" ? "Please check each box before you send this." : bad.type === "radio" ? "Please choose one of the options." : "Please fill in this answer. If there's nothing to add, just write none."; bad.focus(); return; }
      const answers = [...f.querySelectorAll("[data-q]")].filter(i => i.type !== "radio" || i.checked).map(i => ({ q: i.dataset.q, a: i.type === "checkbox" ? (i.checked ? "Yes" : "No") : i.value.trim() }));
      send(f.dataset.step, answers, f.querySelector("button.go"), err);
    };
    draw();
    return { set(x) { d = x; draw(); }, draw };
  }
  root.Portal = { mount, read, view };
  if (typeof module !== "undefined") module.exports = root.Portal;
})(typeof window === "undefined" ? globalThis : window);
