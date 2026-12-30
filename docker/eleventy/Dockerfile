FROM node:24-slim

RUN apt-get update && apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

# The theme (git submodule). In a directory of its own, as it reads what plugins
# write from /app/data/content/_data.
WORKDIR /app/pkg/eleventy-site
COPY eleventy-site/ ./

# What this deployment replaces in the theme
COPY docker/eleventy/overrides/ ./

# Which plugins are on, for the theme to show their pages and links
COPY .compiled/plugin-loadout.json /app/pkg/loaded-plugins.json

RUN npm ci --no-audit --no-fund && npm run prebuild && \
    ./node_modules/.bin/tailwindcss -i css/tailwind.css -o css/style.css --minify

# Links to the volumes, which are there when the container runs
RUN rm -rf content .cache images/user uploads media && mkdir -p images && \
    ln -s /app/data/content content && \
    ln -s /app/data/content/media media && \
    ln -s /data/cache .cache && \
    ln -s /data/uploads images/user && \
    ln -s /data/uploads uploads

ENV NODE_ENV=production

COPY docker/eleventy/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

CMD ["/app/entrypoint.sh"]
