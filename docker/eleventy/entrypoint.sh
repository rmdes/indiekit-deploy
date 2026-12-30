#!/bin/bash
#
# Builds the site at start, and again after each change.
#
# Every build is a full one, into a directory of its own, and goes live only if
# it succeeded: the site stays complete while it is built, and a failed build
# leaves it as it was. Not `eleventy --watch --incremental`: with Eleventy 3 that
# can fail on a new post, keep running, and never publish the post.
set -u

INDIEKIT_URL="${INDIEKIT_URL:-http://indiekit:8080}"
CONTENT=/app/data/content
RELEASES=/data/site/releases
LIVE=/data/site/current
STAMP=/data/cache/.last-build

mkdir -p "$RELEASES" /data/cache /data/site/og /data/site/img "$CONTENT/_data" "$CONTENT/pages"

# Pictures the theme makes. Outside the releases, so that a build only makes new ones.
export OG_PUBLIC_DIR=/data/site/og IMG_PUBLIC_DIR=/data/site/img
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=2048 --expose-gc}"

cp /app/pkg/loaded-plugins.json "$CONTENT/_data/loaded-plugins.json"

# Layouts for posts and pages
[ -f "$CONTENT/content.json" ] || echo '{"layout":"layouts/post.njk"}' > "$CONTENT/content.json"
[ -f "$CONTENT/pages/pages.json" ] || echo '{"layout":"layouts/page.njk"}' > "$CONTENT/pages/pages.json"

# Something to serve until the first build
if [ ! -e "$LIVE" ]; then
    mkdir -p "$RELEASES/0"
    echo '<!doctype html><meta http-equiv="refresh" content="5"><title>Building</title><p>Building site…</p>' > "$RELEASES/0/index.html"
    ln -sfn releases/0 "$LIVE"
fi

echo "==> Waiting for Indiekit at ${INDIEKIT_URL}"
for _ in $(seq 60); do
    curl -s -o /dev/null -w '%{http_code}' "$INDIEKIT_URL/" | grep -qE '200|302' && break
    sleep 1
done

build() {
    local id
    id=$(date +%s)
    # Before the build: what changes while it runs is for the next one
    touch "$STAMP.new"
    if ./node_modules/.bin/eleventy --quiet --output="$RELEASES/$id" && [ -s "$RELEASES/$id/index.html" ]; then
        mv "$STAMP.new" "$STAMP"
        ln -sfn "releases/$id" "$LIVE.new" && mv -T "$LIVE.new" "$LIVE"
        # Keep this release and the one before
        find "$RELEASES" -mindepth 1 -maxdepth 1 -printf '%f\n' | sort -rn | tail -n +3 | while read -r old; do rm -rf "${RELEASES:?}/$old"; done
        echo "==> Site built: release $id"
    else
        rm -rf "${RELEASES:?}/$id"
        echo "==> BUILD FAILED: the previous version stays online. Trying again in a minute"
        sleep 60
        return 1
    fi
}

cd /app/pkg/eleventy-site || exit 1
until build; do :; done

# Folders too, as deleting a post only changes its folder
while sleep 5; do
    [ -n "$(find "$CONTENT" -newer "$STAMP" ! -name '*.tmp' -print -quit)" ] || continue
    # Let a photo and its post arrive together
    sleep 5
    build
done
