/**
 * Indiekit configuration — TEMPLATE (registry-driven)
 *
 * The plugins array below is filled by scripts/compose-site.mjs from
 * config/plugins.yaml + the plugin-registry. Do NOT hand-edit the plugins array
 * here — edit config/plugins.yaml and recompose. The compiled result lands at
 * .compiled/indiekit.config.js (consumed by the Docker build).
 *
 * RATIONALE — why the plugins array is static (no `if (process.env.X) push`):
 * In the registry model every SELECTED plugin is always loaded. The per-plugin
 * `checked: !!process.env.X` config below already makes a syndicator
 * inactive-but-present when its env vars are unset (same as indiekit-cloudron),
 * so conditional loading is no longer needed. Non-plugin config stays env-driven
 * exactly as before — the blocks below are harmless when a plugin is unconfigured.
 */

export default {
  application: {
    mongodbUrl: process.env.MONGODB_URL,
    redisUrl: process.env.REDIS_URL || undefined,
    url: process.env.SITE_URL,
    name: process.env.SITE_NAME || "My IndieWeb Blog",
    locale: process.env.SITE_LOCALE || "en",
    timeZone: process.env.SITE_TIMEZONE || "UTC",
  },

  publication: {
    me: process.env.SITE_URL,
    categories: process.env.SITE_CATEGORIES?.split(",") || [
      "blog",
      "notes",
      "links",
      "photos",
    ],
    // Optional layouts for the post editor's layout selector
    // layouts: [
    //   { name: "Full width", path: "layouts/fullwidth.njk" },
    // ],
  },

  plugins: [
{{PLUGINS}}
  ],

  // Local file storage
  "@indiekit/store-file-system": {
    directory: "/data/content",
  },

  // Mastodon syndication
  "@rmdes/indiekit-syndicator-mastodon": {
    url: process.env.MASTODON_INSTANCE,
    user: process.env.MASTODON_USER,
    accessToken: process.env.MASTODON_ACCESS_TOKEN,
    checked: !!process.env.MASTODON_ACCESS_TOKEN,
    syndicateExternalLikes: true,
    syndicateExternalReposts: true,
  },

  // Bluesky syndication
  "@rmdes/indiekit-syndicator-bluesky": {
    handle: process.env.BLUESKY_HANDLE,
    password: process.env.BLUESKY_PASSWORD,
    checked: !!process.env.BLUESKY_PASSWORD,
    syndicateExternalLikes: true,
    syndicateExternalReposts: true,
  },

  // LinkedIn syndication
  "@rmdes/indiekit-syndicator-linkedin": {
    accessToken: process.env.LINKEDIN_ACCESS_TOKEN,
    authorName: process.env.LINKEDIN_AUTHOR_NAME,
    authorProfileUrl: process.env.LINKEDIN_PROFILE_URL,
    checked: !!process.env.LINKEDIN_ACCESS_TOKEN,
  },

  // IndieNews syndicator
  "@rmdes/indiekit-syndicator-indienews": {
    languages: process.env.INDIENEWS_LANGUAGES?.split(",") || ["en"],
    checked: false,
  },

  // Conversations endpoint
  "@rmdes/indiekit-endpoint-conversations": {
    mountPath: "/conversations",
  },

  // Webmention.io integration
  "@rmdes/indiekit-endpoint-webmention-io": {
    token: process.env.WEBMENTION_IO_TOKEN,
    domain: process.env.SITE_URL?.replace(/^https?:\/\//, "").replace(
      /\/$/,
      "",
    ),
    syncInterval: 900_000,
    cacheTtl: 60,
  },

  // ─── Optional plugins (config/plugins.yaml) ───
  // The theme reads each at the address in `mountPath`.

  // GitHub activity endpoint (optional)
  // Accessible at /githubapi - powers the GitHub activity page
  "@rmdes/indiekit-endpoint-github": {
    mountPath: "/githubapi",
    username: process.env.GITHUB_USERNAME,
    token: process.env.GITHUB_TOKEN,
    cacheTtl: 900_000, // 15 minutes
    limits: { commits: 10, stars: 20, contributions: 10, activity: 20, repos: 10 },
    repos: [],
    featuredRepos: process.env.GITHUB_FEATURED_REPOS?.split(",") || [],
  },

  // Funkwhale listening activity endpoint (optional)
  // Accessible at /funkwhaleapi - powers the listening activity page
  "@rmdes/indiekit-endpoint-funkwhale": {
    mountPath: "/funkwhaleapi",
    instanceUrl: process.env.FUNKWHALE_INSTANCE,
    username: process.env.FUNKWHALE_USERNAME,
    token: process.env.FUNKWHALE_TOKEN,
    cacheTtl: 900_000, // 15 minutes
    syncInterval: 300_000, // 5 minutes
    limits: {
      listenings: 20,
      favorites: 20,
      topArtists: 10,
      topAlbums: 10,
    },
  },

  // Last.fm listening activity endpoint (optional)
  // Accessible at /lastfmapi - powers the listening activity page
  "@rmdes/indiekit-endpoint-lastfm": {
    mountPath: "/lastfmapi",
    apiKey: process.env.LASTFM_API_KEY,
    username: process.env.LASTFM_USERNAME,
    cacheTtl: 900_000, // 15 minutes
    syncInterval: 300_000, // 5 minutes
    limits: {
      scrobbles: 20,
      loved: 20,
      topArtists: 10,
      topAlbums: 10,
    },
  },

  // YouTube channel endpoint (optional)
  // Accessible at /youtubeapi - powers the YouTube activity page
  "@rmdes/indiekit-endpoint-youtube": {
    mountPath: "/youtubeapi",
    apiKey: process.env.YOUTUBE_API_KEY,
    channels: process.env.YOUTUBE_CHANNELS?.split(",").map((handle) => ({
      handle: handle.trim(),
      name: handle.trim().replace("@", ""),
    })) || [],
    cacheTtl: 300_000, // 5 minutes
    liveCacheTtl: 60_000, // 1 minute for live status
    limits: { videos: 10 },
  },

  // RSS feed reader endpoint (optional)
  // Accessible at /rssapi - powers the /news/ page
  // Add feeds via the admin UI at /rssapi/
  "@rmdes/indiekit-endpoint-rss": {
    mountPath: "/rssapi",
    syncInterval: 900_000, // 15 minutes
    maxItemsPerFeed: 50,
    fetchTimeout: 10_000,
    maxConcurrentFetches: 3,
  },

  // Podroll endpoint (optional)
  // Give your podcasts (OPML) at /podrollapi, or read episodes from FreshRSS
  "@rmdes/indiekit-endpoint-podroll": {
    mountPath: "/podrollapi",
    episodesUrl: process.env.PODROLL_EPISODES_URL,
    opmlUrl: process.env.PODROLL_OPML_URL,
    syncInterval: 900_000, // 15 minutes
    maxEpisodes: 100,
  },

  // Blogroll endpoint (optional)
  // Aggregates blogs from OPML sources and RSS feeds
  // Admin dashboard at /blogrollapi/, public API at /blogrollapi/api/*
  "@rmdes/indiekit-endpoint-blogroll": {
    mountPath: "/blogrollapi",
    syncInterval: 900_000, // 15 minutes
    maxItemAge: 7, // Keep items for 7 days to encourage fresh discovery
  },

  // CV/Resume editor endpoint (optional)
  // Admin UI at /cv for managing work experience, projects, skills, etc.
  // Public API at GET /cv/data.json
  "@rmdes/indiekit-endpoint-cv": {
    mountPath: "/cv",
  },

  // ActivityPub federation — makes the site a full AP actor
  // Admin UI at /activitypub, federation at /activitypub/inbox, /activitypub/outbox, etc.
  // Set AP_ACTOR_HANDLE, AP_ACTOR_NAME, AP_ACTOR_SUMMARY, AP_ACTOR_ICON env vars
  "@rmdes/indiekit-endpoint-activitypub": {
    mountPath: "/activitypub",
    actor: {
      handle: process.env.AP_HANDLE || "me",
      name: process.env.AP_ACTOR_NAME || "",
      summary: process.env.AP_ACTOR_SUMMARY || "",
      icon: process.env.AP_ACTOR_ICON || "",
    },
    checked: true,
    alsoKnownAs: process.env.AP_ALSO_KNOWN_AS || "",
    activityRetentionDays: 90,
    storeRawActivities: false,
    redisUrl: process.env.REDIS_URL || "",
    parallelWorkers: 5,
    actorType: process.env.AP_ACTOR_TYPE || "Person",
    // Fedify log level — controls verbosity of federation logs in container output
    // Uncomment ONE of the following lines (restart required to take effect):
    logLevel: "warning",       // Production default — only warnings and errors
    // logLevel: "info",       // Debugging — delivery attempts, HTTP signatures, queue processing
    // logLevel: "debug",      // Full Fedify internals — very verbose
    // logLevel: "error",      // Errors only — minimal output
    // Fedify 2.0 debug dashboard — live traces, activities, HTTP signatures, OpenTelemetry
    // Accessible at {mountPath}/__debug__/ (set a password to protect it!)
    // debugDashboard: true,
    // debugPassword: process.env.AP_DEBUG_PASSWORD || "",
  },
};
