# DFY Funnel Roadmaps

Client roadmap pages for Whitney Bateson Digital Strategy. Each client gets a page at
`your-site.vercel.app/<client>` (for example `/britney`). Form answers and access
checkmarks are saved as rows in a Notion database.

## What's in here

| File | What it does |
|---|---|
| `assets/roadmap.css` | The shared design. Change it once and every client's page updates |
| `assets/roadmap.js` | The shared page: layout, wording, forms. Dates and names come from each client's settings |
| `britney/index.html` | Britney's settings: name, key, dates, links, what's been received |
| `heidi/index.html` | Heidi's settings |
| `bethany/index.html` | Bethany's settings |
| `tracey/index.html` | Tracey's settings |
| `nicole/index.html` | Nicole's settings |
| `selena/index.html` | Selena's settings |
| `amanda/index.html` | Amanda's settings |
| `jeani/index.html` | Jeani's settings |
| `tracyc/index.html` | Tracy C.'s settings (`tracyc` so it isn't confused with `/tracey`) |
| `angie/index.html` | Angie's settings (her second funnel, for courses and programs) |
| `kristie/index.html` | Kristie's settings |
| `kelsey/index.html` | Kelsey's settings (Restore Family Therapy) |
| `maryellen/index.html` | Mary Ellen's settings (Mary Ellen B Nutrition Therapy) |
| `sara/index.html` | Sara Kahn's String → Kit migration roadmap (a standalone page, not a DFY funnel; its settings and script are both in the file) |
| `api/submit.js` | Saves a form or checkmark to Notion |
| `api/status.js` | Tells the page what's already been submitted, so it matches on every device |
| `api/_notion.js` | Shared Notion helper |
| `clients.json` | Each client's name and private key (the key is also in their page) |
| `.env.example` | The two secrets Vercel needs |

## One-time setup

### 1. Notion: the database
Create a full-page database called **Client Feedback** with these properties
(names must match exactly):

| Property | Type |
|---|---|
| Name | Title |
| Client | Select |
| Form | Select |
| Item | Select |
| Submitted | Date |
| Status | Select (add options: New, Reviewed) |

### 2. Notion: the connection
1. Go to https://www.notion.so/profile/integrations and click **New integration**.
2. Name it "DFY Roadmaps", pick your workspace, and save.
3. Copy the **Internal Integration Secret**. That's your `NOTION_TOKEN`.
4. Open the Client Feedback database, click **•••** (top right) → **Connections** →
   add "DFY Roadmaps". Without this step, the page can't write to it.
5. Copy the database link. The 32-character string before `?v=` is your `NOTION_DATABASE_ID`.

### 3. GitHub
1. Create a new **private** repository (for example `dfy-roadmaps`).
2. Click **uploading an existing file** and drag in everything from this folder
   (keep the `api` and `britney` folders as folders).
3. Commit.

### 4. Vercel
1. At vercel.com, click **Add New → Project** and import the GitHub repo.
2. Framework preset: **Other**. No build command needed.
3. Under **Environment Variables**, add `NOTION_TOKEN` and `NOTION_DATABASE_ID`.
4. Deploy. Britney's page is at `https://<your-project>.vercel.app/britney`.
5. Optional: add a custom domain like `roadmap.whitneybateson.com` under
   Settings → Domains.

## Test it
1. Open the Britney page, open the acknowledgement form, check the box and submit.
2. A row called "Britney Lentz: Schedule acknowledgement" should appear in Notion.
3. Open the page on your phone. The form should already show as sent.

## Adding a new client
1. Copy the `heidi` folder and rename it to the client's first name (for example `jessica`).
   That name is the end of her link: `roadmap.whitneybateson.com/jessica`.
2. In the new `index.html`, update the settings at the top:
   - `client`: the folder name
   - `token`: a new long random string (letters and numbers)
   - `firstName`, `bonusWeek`, and her links once you have them
   - `pause` (optional): a day replies pause during ad support, like
     `{ date: "2026-11-26", reason: "Thanksgiving" }`. Add `end` for a pause longer than a day.
     Shows as a note under Phase 2.
   - `away` (optional): days the team is out, like
     `{ start: "2026-10-28", end: "2026-11-02", back: "2026-11-03", note: "..." }`. Add `reason` (like `"Thanksgiving"`) to name why. For more than one, use a list: `away: [{...}, {...}]`, or write your own wording with `{ text: "..." }`. Dated ones show as a small marker on the route, between the stops they fall between; `text` ones show as a note under Phase 1.
   - `reviewLinks`: her lead magnet and email doc links. The page asks her to leave comments
     in the email doc, so share it with her as a Commenter. Add `emailEdits: true` to have her
     edit it directly instead.
   - `reviewLinks.optIn` / `reviewLinks.thankYou` (optional): her live opt-in and thank you pages.
     They show as buttons on the "Your pages and ads" review, next to the Command Center link.
   - `copy.reviewNote` (optional): a short note shown at the top of the "Ready for your review"
     card, like extra time to send feedback. It doesn't change any dates on the page.
   - `copy.emailItem` / `copy.emailShort` / `copy.emailMore` (optional): replace the wording of the
     email access item in Step 1, for example when she still needs to choose an email platform.
   - `dates`: her nine dates. Everything else on the page (phase ranges, calendar
     reminders, ad support weeks, the acknowledgement text) is worked out from these.
3. Add her to `clients.json` with the same folder name, her full name, and the same token.
   Without this, her forms won't save.
4. Commit to `main`. Vercel redeploys on its own.

As things come in, flip them to `true` under `received`. Once her four Step 1 items are all
`true`, Step 1 hides itself and the "Ready for your review" card takes its place.

The page tidies itself as she moves along, so the current step stays near the top:
- Reviews she's already sent fold into one "Already sent" line at the bottom of the review card.
- Two or more finished stops at the start of the route fold into one "stops done" row, with a
  "Show them" button.
- From handoff day on, Step 1 hides once it's done, and the intro at the top says her funnel is
  built. Change that line with `copy.introHandoff`.

## After the ads go on: the finale page
Add `finale` to a client's settings and, from her `adsOn` date, her link shows a "your funnel is live" page
instead of the roadmap: a big Command Center button, an "Ad support is on" box (it hides itself after the
recap date), quick links to her funnel, Ads Made Simple, her folded project timeline, and the
"Ready for what's next?" cards. Clients without `finale` keep the roadmap as before.

```js
finale: {
  links: {
    pdf: "...",          // the PDF her emails link to
    canva: "...",        // lead magnet in Canva (shows the "check your Command Center first" warning)
    adCreative: "...",   // ad images in Canva
    recap: "..."         // optional: her recap, once it's ready
  }
}
```
Opt-in, thank you page and email doc come from `reviewLinks`, and any link left out just doesn't show.
To see it before her ads-on date, add `?preview=finale` to her link (for example `/heidi?preview=finale`).

- Pages are hidden from search engines (`noindex`), but anyone with the link can open
  one, so keep passwords off the page.
- Screenshots: for now the forms ask clients to email screenshots. Uploads straight
  into Notion can be added later.
- To get notified: in Notion, open the database → **•••** → **Automations** (or turn on
  notifications for new pages) so you hear about each submission.
