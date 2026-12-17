#!/bin/sh
# Ask for the site's settings, write .env, and rebuild the container.
#
#   On the server:   /opt/apps/portfolio-v3/ops/setup-env.sh
#   From a laptop:   ssh -t alpine-server /opt/apps/portfolio-v3/ops/setup-env.sh
#
# Press Enter to keep a value, or type "-" to clear it.
set -eu
cd "$(dirname "$0")/.."
ENV_FILE=.env

current() { [ -f "$ENV_FILE" ] && sed -n "s/^$1=//p" "$ENV_FILE" | head -n1 || true; }

printf 'Gmail address that sends and receives (Enter = the one on the site)\n  GMAIL_USER [%s]: ' "$(current GMAIL_USER)"
IFS= read -r user || user=""
user=$(printf '%s' "$user" | tr -d " \t\r\"'")
[ -z "$user" ] && user=$(current GMAIL_USER)
[ "$user" = "-" ] && user=""

old=$(current GMAIL_APP_PASSWORD)
if [ -n "$old" ]; then hint="Enter = keep the saved one"; else hint="not set yet"; fi
printf '\nGmail App Password: 16 letters from https://myaccount.google.com/apppasswords\n  GMAIL_APP_PASSWORD (%s, typing is hidden): ' "$hint"
stty -echo 2>/dev/null || true
IFS= read -r pass || pass=""
stty echo 2>/dev/null || true
printf '\n'
pass=$(printf '%s' "$pass" | tr -d " \t\r\"'") # Google shows it with spaces
case "$pass" in
  "") pass="$old" ;;
  "-") pass="" ;;
  *[!a-zA-Z]*) echo "  An App Password is letters only; keeping the old value."; pass="$old" ;;
  ????????????????) ;;
  *) echo "  An App Password has exactly 16 letters; keeping the old value."; pass="$old" ;;
esac

stats=$(current NEXT_PUBLIC_LAB_STATUS_URL)

umask 077
tmp=$(mktemp "$ENV_FILE.XXXXXX")
printf 'GMAIL_USER=%s\nGMAIL_APP_PASSWORD=%s\nNEXT_PUBLIC_LAB_STATUS_URL=%s\n' "$user" "$pass" "$stats" > "$tmp"
mv "$tmp" "$ENV_FILE"
printf '\nSaved %s (readable by you only).\n' "$ENV_FILE"

printf 'Rebuild and restart the site now? [Y/n] '
IFS= read -r go || go=""
case "$go" in
  n | N) echo "Later: docker compose up -d --build"; exit 0 ;;
esac
docker compose up -d --build

# Ask Gmail whether it accepts the password, without sending anything.
if [ -n "$pass" ]; then
  sleep 3
  docker compose exec -T portfolio node -e '
    const n = require("nodemailer");
    const user = process.env.GMAIL_USER || "radheshpaiwork@gmail.com";
    n.createTransport({ service: "gmail", auth: { user, pass: process.env.GMAIL_APP_PASSWORD } })
      .verify()
      .then(() => console.log("Gmail accepted the password for " + user + "."))
      .catch((e) => { console.log("Gmail refused it: " + e.message); process.exit(1); });
  ' || echo "Check the password, then run this script again."
fi
echo "Done: http://127.0.0.1:3020 on this machine."
