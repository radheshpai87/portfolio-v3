# lab-status: real-time metrics for the homelab section

A tiny dependency-free Node server samples the host every 2 s and streams it
over Server-Sent Events. One sampler for all viewers; max 300 connections.
Only numbers leave the box (CPU %, load, memory, temperature, network rates,
uptime, battery, container health counts). No IPs, ports or names.

## Install on alpine-server
1. Copy this folder to `/opt/apps/lab-status/`.
2. Root crontab: `* * * * * /opt/apps/lab-status/write-status.sh`
3. `cd /opt/apps/lab-status && docker compose up -d`
4. Cloudflare Zero Trust → Tunnels → this tunnel → Public hostname:
   `status.radhesh.me` → `HTTP` → `localhost:3099`
5. Check: `curl -N https://status.radhesh.me/stream`

The site reads `NEXT_PUBLIC_LAB_STATUS_URL` (default `https://status.radhesh.me`) and
falls back to the saved reading in `src/data.js` when it can't connect.
