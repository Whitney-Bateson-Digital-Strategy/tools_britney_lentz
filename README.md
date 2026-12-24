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
| `penelope/index.html` | Penelope's settings (Nutrition 2 Nourish & Flourish; follows her Wrike folder) |
| `test/index.html` | Not a real client. Test page tied to the TEST CLIENT row in Airtable |
| `sara/index.html` | Sara Kahn's String → Kit migration roadmap (a standalone page, not a DFY funnel; its settings and script are both in the file) |
| `api/submit.js` | Saves a form or checkmark to Notion |
| `api/_airtable.js` | Checks the matching box in Airtable when a client finishes a step |
| `api/status.js` | Tells the page what's already been submitted, so it matches on every device |
| `api/_notion.js` | Shared Notion helper |
| `api/wrike.js` | Reads a client's Wrike folder and returns her dates, received items and review links |
| `assets/roadmap-live.js` | Loader for pages that follow Wrike. Fetches from `api/wrike.js`, then loads `roadmap.js` |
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

## Live pages: let Wrike drive the roadmap
A page can follow the client's Wrike folder, so dates, received items and review links don't have to be
edited here during the build. Her settings file stays as the fallback: if Wrike can't be reached, the page
shows what's in the file.

### One-time setup
1. In Wrike, open **Apps & Integrations → API**, create an app, and generate a **permanent access token**.
2. In Vercel, add it as the environment variable `WRIKE_TOKEN` and redeploy.
   (Accounts on Wrike's EU data center also set `WRIKE_HOST` to `app-eu.wrike.com`.)

### Switching a client on
1. In `clients.json`, add her Wrike folder: `"wrike": "4611497629"`. Use the number at the end of her
   folder's link (`open.htm?id=...`), or the folder's API id.
2. In her `index.html`, change the last script from `/assets/roadmap.js` to `/assets/roadmap-live.js`.

### What the page reads from Wrike
It goes by the step number in each task title (the `dfy-wrike-project-setup` naming).

| Wrike task | What it sets on the page |
|---|---|
| `02b` access due | The Step 1 due date. Marked Completed: email, website, Facebook and the acknowledgement show as received |
| `05c` email platform (only if she has one) | Marked Completed: the email item shows as received. Until then it stays open, even if `02b` is done |
| `04` direction delivered | The date it arrives. Marked Completed: the "Ready for your review" card turns on. Link in the description: her direction doc |
| `05` direction approved | Her approval due date |
| `08` lead magnet and emails delivered | The date they arrive. Links in the description: her lead magnet and email doc |
| `09` revisions and Zapier due | Her revisions due date. Marked Completed: Zapier shows as received |
| `12` handoff | Handoff date. Links in the description: Command Center, opt-in page, thank you page |
| `13` funnel edits due | Her funnel edits due date |
| `14` funnel complete, ads on | The complete and ads-on dates |
| `15c` recap sent | The recap date |

Links go in the task description, one per line. Label them so the page knows which is which:

```
Lead magnet: https://...
Emails: https://...
Command Center: https://...
Opt-in: https://...
Thank you: https://...
```
A single unlabeled link on `04` is the direction doc, on `08` the combined lead magnet and emails link, and on
`12` the Command Center. Links on a line starting with `SOPs:` are ignored.

Wrike only ever switches things on. Anything set to `true` or filled in in her settings file stays that way,
so one-off items (like website access arriving before the rest) can still be ticked in the file.
Wording, `away` notes, `pause`, `bonusWeek`, the DigitalSero link and `finale` still live in the settings file.

## Airtable: checking off steps
When a client finishes a step on her roadmap, the matching box on her **Funnel Builds** row in Airtable
(the DFY Funnel Leads base) gets checked. Everything still saves to Notion first.

| On the roadmap | Box in Airtable |
|---|---|
| Lead magnet direction sent (unless she asks to talk through a different direction) | Direction approved |
| Lead magnet and email review sent | Revisions received |
| Zapier access ticked | Zapier received |
| Funnel edits sent | Funnel edits received |

- Setup: in Vercel, add the environment variable `AIRTABLE_ROADMAP_WEBHOOK` (the webhook link from the
  "Roadmap update" automation in Airtable) and redeploy. Without it, the pages work as before.
- Her row is found by its **Roadmap page** link, so that link has to end in her folder name.
- It only ever checks boxes. Unticking on the roadmap doesn't uncheck Airtable.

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

## Client portal (in progress, not live for any client)
One page for every client at `/p/<her Airtable record ID>`. It reads her Funnel Builds row and works out what to show:
her stage, what she needs to do, her dates and her links. There are no client files to edit.

| File | What it does |
|---|---|
| `portal/index.html`, `portal/portal.css` | The page and its design |
| `portal/portal.js` | The rules for what she sees at each point, plus the wording and forms |
| `api/portal.js` | Reads her row from Airtable. Saves forms and ticks to Notion, then checks the matching box |

- Setup: add `AIRTABLE_TOKEN` in Vercel (read and write records, DFY Funnel Leads base only).
- Her page switches to the support-ended version when `Recap link` is filled in. The Recap email automation sends at the same time.
- Team time off is the `AWAY` list at the top of `api/portal.js`. It shows for every client.
