// Keep in sync with links_slug_not_reserved in the SQL migration.
export const RESERVED_SLUGS = new Set([
  "api", "auth", "login", "logout", "signup", "signin", "register", "dashboard",
  "settings", "admin", "account", "pricing", "about", "help", "support",
  "terms", "privacy", "static", "assets", "public", "_next", "invite",
]);

export const SLUG_PATTERN = /^[A-Za-z0-9_-]{3,50}$/;

