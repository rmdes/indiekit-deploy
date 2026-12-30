#!/bin/bash
# Starts the whole stack at https://localhost, from this checkout, and checks that
# it works: Indiekit answers, the site is built, and a new post appears on it.
# Uses a Compose project and ports of its own, and removes them at the end.
#
#   make test
set -euo pipefail
cd "$(dirname "$0")/.."

dir=$(mktemp -d)
export COMPOSE_PROJECT_NAME=indiekit-deploy-test
sed -E -e 's|^DOMAIN=.*|DOMAIN=localhost|' -e 's|^SITE_URL=.*|SITE_URL=https://localhost|' \
    -e 's|^PASSWORD_SECRET=.*|PASSWORD_SECRET=set|' .env.example > "$dir/env"
echo "SECRET=only-for-this-test" >> "$dir/env"
cat > "$dir/compose.yml" <<YAML
services:
  indiekit: { env_file: !override "$dir/env", image: indiekit-deploy-test-server, extra_hosts: ["localhost:host-gateway"] }
  eleventy: { env_file: !override "$dir/env", image: indiekit-deploy-test-site, environment: ["INDIEKIT_URL=http://indiekit:8080", "NODE_TLS_REJECT_UNAUTHORIZED=0"] }
  cron: { env_file: !override "$dir/env", image: indiekit-deploy-test-cron }
  caddy: { env_file: !override "$dir/env", ports: !override ["127.0.0.1:8444:443"] }
YAML
compose() { docker compose -f docker-compose.yml -f "$dir/compose.yml" "$@"; }
finish() {
    local code=$?
    if [ $code -ne 0 ]; then
        compose ps -a || true
        compose logs --no-color --tail=60 indiekit eleventy || true
    fi
    compose down -v --rmi local > /dev/null 2>&1 || true
    rm -rf "$dir"
    exit $code
}
trap finish EXIT

fetch() { curl -sk --max-time 20 --resolve localhost:8444:127.0.0.1 "$@"; }
status() { fetch -o /dev/null -w '%{http_code}' -H 'Host: localhost' "https://localhost:8444$1"; }
wait_for() { # <seconds> <what> <command…>
    local limit=$1 what=$2; shift 2
    for _ in $(seq "$limit"); do if "$@" > /dev/null 2>&1; then echo "ok   $what"; return; fi; sleep 1; done
    echo "FAIL $what"; return 1
}
answers() { [ "$(status "$1")" = "$2" ]; }
shows() { fetch -H 'Host: localhost' "https://localhost:8444$1" | grep -q "$2"; }

compose up -d --build --quiet-pull
wait_for 90 "Indiekit answers" answers /session/login 200
wait_for 240 "the site is built" shows / "My IndieWeb Blog"
for path in /css/style.css /feed.xml /webmentions/api/mentions /conversations/api/responses; do
    wait_for 30 "$path" answers "$path" 200
done

token=$(compose exec -T cron node /app/generate-token.js "create update")
created=$(compose exec -T cron curl -s -i -X POST http://indiekit:8080/micropub -H "Authorization: Bearer $token" --data-urlencode h=entry --data-urlencode "content=Posted by the test")
url=$(printf '%s' "$created" | tr -d '\r' | sed -n 's/^[Ll]ocation: //p')
[[ "$url" = https://localhost/* ]] || { echo "FAIL a post is accepted: $created"; exit 1; }
echo "ok   a post is accepted: $url"
wait_for 120 "the post is on the site" shows "${url#https://localhost}/" "Posted by the test"
image=$(fetch -H 'Host: localhost' "https://localhost:8444${url#https://localhost}/" | grep -o 'property="og:image" content="[^"]*"' | cut -d'"' -f4)
[[ "$image" = */og/notes-* ]] || { echo "FAIL the post has a preview image of its own, not $image"; exit 1; }
wait_for 10 "its preview image: ${image#https://localhost}" answers "${image#https://localhost}" 200
