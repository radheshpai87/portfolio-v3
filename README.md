# radhesh.me — portfolio v3

Personal site of **Radhesh Pai**: black, typographic, and built as one terminal session. It opens on
`neofetch` (a dot-matrix portrait beside system info). Every section is on the page from the start, as the
output of a command; as each one scrolls into view its command types itself and the output fades in.
No navbar, no prompt to type into: just scroll.

React 19 + Vite + plain CSS. No UI libraries. The previous version (v2) lives at
[radheshpai87/portfolio_website_v2](https://github.com/radheshpai87/portfolio_website_v2).

## Run it

```bash
npm install
npm run dev            # http://localhost:5173
```

### Docker

```bash
docker compose up -d --build   # http://localhost:3020
```

A multi-stage build: Node builds the site, nginx serves `dist/` (long cache for fingerprinted assets, real
404s for missing files). Build-time settings (`VITE_EMAILJS_*`, `VITE_LAB_STATUS_URL`) are read from `.env` and
passed as build args. Vercel Analytics is only included when building on Vercel.

## What's in it

| Section | Idea |
| --- | --- |
| **neofetch** | Dot-matrix portrait that prints in and reacts to the cursor, the name (rolls into leetspeak on hover), and info rows: roles, education, projects, wins |
| `ls ~/work` | A "functions window": every project is a function with a C signature, preview, award, and imports. Grouped, filterable, keyboard-navigable |
| `cat about.md` | Bio next to a C `struct radhesh` memory layout |
| `ls ~/stack` | Skills as an import table, each symbol cross-referenced to the projects that use it |
| `git log` | Roles, hackathon wins and education as `git log --graph`, open-source PRs on their own branch, plus a `gh pr list` of merged PRs |
| `./contact.sh` | Direct links plus a validated contact form |

### Keyboard

| Key | Action |
| --- | --- |
| `/` | filter projects (while the work output is on screen) |
| `↑ ↓` / `j k` | step through projects |

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
```

## Editing content

**Everything the site says lives in [`src/data.js`](src/data.js).** Components only handle presentation.

### Add a project

Append an object to `projects`:

```js
{
  id: 'my-app',                 // unique, used for xrefs
  group: 'builds',              // flagship | flz | builds | campus | early (see `groups`)
  sym: 'my_app',                // shown as the function name
  title: 'My App',
  year: 2026,
  ret: 'int',                   // return type in the signature
  params: 'const char *input',  // or 'void'
  comment: '/* optional */',
  kind: 'web · AI',             // short category label
  description: 'One or two sentences on what it does and why.',
  tech: ['React', 'Node.js'],
  image: '/project-img/my-app.webp',   // or null for a typographic placeholder
  github: 'https://github.com/…',      // or null
  private: true,                       // optional: closed-source client work
  live: 'https://…',                   // or null
}
```

Screenshots go in `public/project-img/`. Convert to WebP to keep the site fast:

```bash
cwebp -q 82 -resize 1280 0 shot.png -o public/project-img/my-app.webp
```

Then add the project's `id` to the `xrefs` of the matching skills in `modules`, so the Stack section links to it.
The list is filterable and scrolls, so it handles dozens of projects.

### Experience, skills, certificates

- `commits`: timeline rows, newest first. `lane: 1` puts a row on the side branch.
- `modules`: skill libraries and their symbols.
- `certs`: the `git tag` list.

### Git log branches

`commits` in `src/data.js` are newest first, and each has a `branch`: `main`, `yentech` (events I've run or
spoken at), `hackathons`, or `open-source`. Branches are declared in `branches` with the main commit they fork
from (`from`) and, if merged, the main commit they merge into (`to`). Add a commit to a branch by giving it that
`branch` and placing it in date order; the graph draws itself.

### Photos on git log commits

Any commit in `commits` (in `src/data.js`) can carry photos. Hovering the row fans them out next to the cursor (tap on
phones). Put the images in `public/log/`, then add:

```js
photos: [
  ['/log/openloop-stage.webp', 'Opening talk at OpenLoop'],
  ['/log/openloop-teams.webp', 'Teams at 3 a.m.'],
],
```

Up to four are shown. Convert first to keep them light: `magick in.jpg -resize x900 -quality 82 public/log/name.webp`.

## Colour

Black background, one accent: **Bondi Blue `#0095B6`**, the colour of Apple's translucent 1998 iMac G3 (credited in the footer with a `git blame` on the CSS line). Set as `--accent` in `src/index.css`.

## Setting up the contact form (EmailJS)

The form works without setup: it opens the visitor's mail app with the message pre-filled. To have it **send email
directly** instead:

1. Create a free account at [emailjs.com](https://www.emailjs.com/).
2. **Email Services → Add New Service →** Gmail. Connect `radheshpaiwork@gmail.com`. Copy the **Service ID**.
3. **Email Templates → Create New Template** (the one that notifies you):
   - **To email:** `radheshpaiwork@gmail.com`
   - **Reply To:** `{{reply_to}}`
   - **Subject:** `[portfolio] {{subject}}`
   - **Content:**
     ```
     From: {{name}} <{{email}}>
     Sent: {{time}} IST

     {{message}}
     ```
   Copy the **Template ID**.
4. *(Optional)* Create a second template that auto-replies to the visitor: set **To email** to `{{email}}` and write
   a short thank-you. Copy its ID.
5. **Account → General**: copy your **Public Key**.
6. Copy `.env.example` to `.env` and paste the values in. Restart `npm run dev`.
7. **On Vercel:** Project → Settings → Environment Variables → add the same four `VITE_EMAILJS_*` variables, then
   redeploy.

When it's configured, the form header shows **● smtp ready** instead of **● via mail app**.

Template variables available: `name`, `email`, `reply_to`, `subject`, `message`, `time`.
The form also has validation and a hidden honeypot field to filter out spam bots.

## Project structure

```
src/
  data.js            ← all content
  portrait.js        ← dot-matrix portrait (generated from a photo)
  theme.js           ← reads CSS variables
  hooks.js           ← in-view, tilt, media queries
  index.css          ← tokens, shared styles
  App.jsx            ← layout
  components/
    Hero             the terminal session: neofetch, then each section as a command's output
    Portrait         canvas dot-matrix portrait (data in src/portrait.js)
    Work, About, Stack, Log, Contact, Footer
    SectionHead
```

Accessibility: semantic landmarks, skip link, visible focus, keyboard support throughout, and `prefers-reduced-motion`
respected.
