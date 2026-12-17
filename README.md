<div align="center">

# radhesh.me

**A portfolio that boots like a terminal.**

Technical Lead at Freelanzzers Tech · President of YENTECH · Full-stack developer from Mangalore

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-0095b6?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Docker](https://img.shields.io/badge/Docker-ready-0095b6?style=flat-square&logo=docker&logoColor=white)](#run-it)
[![Self-hosted](https://img.shields.io/badge/self--hosted-on%20a%202012%20MacBook-333?style=flat-square)](#the-homelab)

<img src="docs/screenshots/home.webp" alt="neofetch hero: a dot-matrix portrait beside name, roles and stats" width="100%">

</div>

## Tour

It opens on `neofetch`: a portrait drawn in dots (hover it and your cursor reveals the real colours), then every
section prints as the output of a command.

<table>
<tr>
<td width="50%" valign="top">

### `ls ~/work`
30 projects as C functions: grouped, filterable with `/`, stepped with `↑ ↓`.

<img src="docs/screenshots/work.webp" alt="Selected work: a list of projects beside a preview">
</td>
<td width="50%" valign="top">

### `ls ~/stack`
Skills as linked libraries. Hover one to see which projects use it.

<img src="docs/screenshots/stack.webp" alt="Stack as import tables">
</td>
</tr>
<tr>
<td width="50%" valign="top">

### `git log`
A real multi-branch graph: `main`, `yentech`, `hackathons`, `open-source`. Click a branch to isolate it.

<img src="docs/screenshots/git-log.webp" alt="Career as a git log graph">
</td>
<td width="50%" valign="top">

### `ssh radz@alpine-server`
Live CPU, memory and network from my own server, with an animated architecture diagram.

<img src="docs/screenshots/homelab.webp" alt="Homelab: live metrics and architecture diagram">
</td>
</tr>
</table>

## Design notes

- **Black, with one accent.** Bondi Blue `#0095b6`, the colour of Apple's translucent 1998 iMac G3: you could see the machine working inside, which is the point of this site.
- **No navbar.** Scrolling is the navigation, and sections settle softly into place.
- **Accessible.** Keyboard support, visible focus, `prefers-reduced-motion`, and a screen-reader index of every project.
- **Fast and indexable.** Statically prerendered, self-hosted fonts, Open Graph card, JSON-LD, sitemap and robots.

<div align="center">
<img src="docs/screenshots/og.png" alt="Open Graph preview card" width="70%">
</div>

## The homelab

```
visitor ─▶ Cloudflare ─▶ tunnel (dialled out, no open ports) ─▶ apps ─▶ postgres
                              └──▶ lab_status ──▶ this site, every 2 s
```

A 2012 MacBook Pro running Alpine Linux. [`ops/lab-status`](ops/lab-status) is a dependency-free Node server that
samples `/proc` and `/sys` every 2 seconds and streams it over Server-Sent Events. Only numbers leave the box: no
IPs, ports or container names. One sampler serves every visitor.

## Run it

```bash
npm install
npm run dev                      # http://localhost:3000
```

**Docker** (what production runs):

```bash
cp .env.example .env             # fill in what you need
docker compose up -d --build     # http://localhost:3020
```

A multi-stage build into Next's standalone output, running as a non-root user on a read-only filesystem.

On the server, `ops/setup-env.sh` asks for each value, writes `.env` (owner-only) and rebuilds:

```bash
ssh -t alpine-server /opt/apps/portfolio-v3/ops/setup-env.sh
```

### Environment

All optional. `NEXT_PUBLIC_*` values are compiled into the browser bundle, so **rebuild after changing them**.

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_EMAILJS_SERVICE_ID` | EmailJS service for the contact form |
| `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID` | Template that emails you the message |
| `NEXT_PUBLIC_EMAILJS_AUTO_REPLY_TEMPLATE_ID` | Optional auto-reply to the sender |
| `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` | EmailJS public key |
| `NEXT_PUBLIC_LAB_STATUS_URL` | Live stats source (default `https://status.radhesh.me`) |

Without the EmailJS values the form opens the visitor's mail app instead.

<details>
<summary><b>Setting up EmailJS</b></summary>

1. Create a free account at [emailjs.com](https://www.emailjs.com).
2. **Email Services → Add New Service** (Gmail). Copy the **Service ID**.
3. **Email Templates → Create New Template.** Set *To email* to your address, *Reply To* to `{{reply_to}}`,
   subject `[portfolio] {{subject}}`, and a body using `{{name}} {{email}} {{time}} {{message}}`.
   Copy the **Template ID**.
4. **Account → General**: copy the **Public Key**.
5. Run `ops/setup-env.sh` (or put the three values in `.env` and rebuild).

The form header shows **● smtp ready** once it is configured. It also validates input and has a hidden
honeypot field against spam bots.
</details>

## Editing content

Everything the site says lives in [`src/data.js`](src/data.js): projects, skills, the git log, the homelab.

```js
{
  id: 'my-app', group: 'builds', sym: 'my_app', title: 'My App', year: 2026,
  ret: 'int', params: 'void', kind: 'web · AI',
  description: 'One short sentence.',
  tech: ['Next.js'], image: '/project-img/my-app.webp',
  github: 'https://github.com/…', live: null,
}
```

Groups: `flagship`, `flz`, `builds`, `campus`, `early`. For git log rows, give each commit a `branch`
(`main`, `yentech`, `hackathons`, `open-source`) in date order; add `photos: [[src, alt]]` to pop images on hover.

## Layout

```
src/
  app/            layout (metadata, fonts, JSON-LD), page, robots, sitemap, project index
  components/     Hero, Work, About, Stack, Log, Homelab, LabDiagram, Contact, Footer, Portrait
  data.js         all content
  portrait.js     the dot-matrix portrait
ops/lab-status/   live metrics server for the homelab
ops/setup-env.sh  interactive .env setup + rebuild
docs/             screenshots
```

The previous version (v2) lives at [radheshpai87/portfolio_website_v2](https://github.com/radheshpai87/portfolio_website_v2).

<div align="center">
<sub>Built by <a href="https://radhesh.me">Radhesh Pai</a></sub>
</div>
