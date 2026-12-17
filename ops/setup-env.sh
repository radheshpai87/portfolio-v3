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

ask() { # ask NAME "label"
  old=$(current "$1")
  if [ -n "$old" ]; then hint=" [keep: $old]"; else hint=" [empty]"; fi
  printf '\n%s\n  %s%s: ' "$2" "$1" "$hint"
  IFS= read -r new || new=""
  new=$(printf '%s' "$new" | tr -d " \t\r\"'")
  case "$new" in
    "") new="$old" ;;
    "-") new="" ;;
  esac
  case "$new" in
    *[!A-Za-z0-9_.:/-]*) printf '  Unexpected characters, keeping the old value.\n'; new="$old" ;;
  esac
  eval "V_$1=\$new"
}

echo "Contact form (EmailJS, https://dashboard.emailjs.com). Leave empty to use the visitor's mail app."
ask NEXT_PUBLIC_EMAILJS_SERVICE_ID  "Email Services -> your service -> Service ID"
ask NEXT_PUBLIC_EMAILJS_TEMPLATE_ID "Email Templates -> the one that emails you -> Template ID"
ask NEXT_PUBLIC_EMAILJS_AUTO_REPLY_TEMPLATE_ID "Optional auto-reply Template ID"
ask NEXT_PUBLIC_EMAILJS_PUBLIC_KEY  "Account -> General -> Public Key"
ask NEXT_PUBLIC_LAB_STATUS_URL      "Live stats URL (empty = https://status.radhesh.me)"

umask 077
tmp=$(mktemp "$ENV_FILE.XXXXXX")
for name in NEXT_PUBLIC_EMAILJS_SERVICE_ID NEXT_PUBLIC_EMAILJS_TEMPLATE_ID \
  NEXT_PUBLIC_EMAILJS_AUTO_REPLY_TEMPLATE_ID NEXT_PUBLIC_EMAILJS_PUBLIC_KEY NEXT_PUBLIC_LAB_STATUS_URL; do
  eval "printf '%s=%s\n' \"$name\" \"\$V_$name\""
done > "$tmp"
mv "$tmp" "$ENV_FILE"
printf '\nSaved %s (readable by you only).\n' "$ENV_FILE"

# A half-filled EmailJS setup makes the form fall back to the mail app.
if [ -n "$V_NEXT_PUBLIC_EMAILJS_SERVICE_ID$V_NEXT_PUBLIC_EMAILJS_TEMPLATE_ID$V_NEXT_PUBLIC_EMAILJS_PUBLIC_KEY" ] &&
  { [ -z "$V_NEXT_PUBLIC_EMAILJS_SERVICE_ID" ] || [ -z "$V_NEXT_PUBLIC_EMAILJS_TEMPLATE_ID" ] || [ -z "$V_NEXT_PUBLIC_EMAILJS_PUBLIC_KEY" ]; }; then
  echo "Note: Service ID, Template ID and Public Key are all needed for the form to send directly."
fi

printf 'Rebuild and restart the site now? [Y/n] '
IFS= read -r go || go=""
case "$go" in
  n | N) echo "Later: docker compose up -d --build"; exit 0 ;;
esac
docker compose up -d --build
echo "Done: http://127.0.0.1:3020 on this machine."
