/**
 * Guest demo mode (FE-53).
 *
 * A client-side-only mock session so stakeholders can explore the UI without
 * logging in. It is ON by default; build with REACT_APP_GUEST_MODE=false to turn
 * it off. A guest session carries no token, makes no backend call and is
 * never written to the keys used by real sessions.
 */

export const GUEST_MODE_DISABLED_VALUE = "false";

/** Fixed lifetime of a guest session. It is never extended. */
export const GUEST_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/** Own storage key, separate from the keys used by real sessions. */
export const GUEST_STORAGE_KEY = "nutrihelp_guest_session";

export const GUEST_ID_PREFIX = "guest-";
export const GUEST_NAME = "Guest";
export const GUEST_ROLE = "guest";

/** Where guests are sent after login, after exit, and when they hit a blocked page. */
export const GUEST_HOME_PATH = "/home";
export const GUEST_EXIT_PATH = "/login";
export const GUEST_BLOCKED_MESSAGE = "That page is not available in guest mode.";

/**
 * Single source of truth for what guests may open. Matching is case-insensitive
 * and ignores a trailing slash. An entry ending in "/*" matches that path and
 * everything beneath it. Anything not listed here is blocked for guests
 * (account, settings, admin, health assessment, symptom pages, ...).
 */
export const GUEST_ALLOWED_ROUTES = [
  "/", // redirects to /home or /login
  "/login", // reachable so a guest can leave
  "/home",
  "/faq",
  // Meal plan
  "/meal/*",
  "/dish/detail",
  "/weekly-plan",
  // Recipes
  "/recipe/*",
  "/searchRecipes/*",
];

export const GUEST_PRIVACY_NOTICE = {
  title: "Before you continue as a guest",
  points: [
    "Guest data is temporary.",
    "It is kept in this browser only.",
    "It is deleted after 24 hours.",
    "Do not enter any health or personal data.",
  ],
  acceptLabel: "I understand, continue",
  cancelLabel: "Cancel",
};

const GUEST_ID_PATTERN = /^guest-[0-9a-f]{32}$/;

/** True unless the build was made with REACT_APP_GUEST_MODE=false. */
export function isGuestModeEnabled() {
  // Must stay a literal `process.env.REACT_APP_*` access so CRA inlines it at build time.
  return process.env.REACT_APP_GUEST_MODE !== GUEST_MODE_DISABLED_VALUE;
}

function randomHex(byteLength) {
  const cryptoApi =
    (typeof globalThis !== "undefined" && globalThis.crypto) ||
    (typeof window !== "undefined" && window.crypto);
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
    throw new Error("Secure random generator is not available.");
  }
  const bytes = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createGuestSession(now = Date.now()) {
  return {
    id: `${GUEST_ID_PREFIX}${randomHex(16)}`,
    name: GUEST_NAME,
    role: GUEST_ROLE,
    isGuest: true,
    createdAt: now,
    expiresAt: now + GUEST_SESSION_TTL_MS,
  };
}

export function isGuestExpired(session, now = Date.now()) {
  return !session || !Number.isFinite(session.expiresAt) || now >= session.expiresAt;
}

/**
 * Returns a clean guest session rebuilt from known fields only, or null if the
 * input is not a well-formed guest session. Extra or tampered fields (for
 * example a different role) are dropped, and the expiry must be exactly
 * createdAt + 24h so it cannot be extended.
 */
export function sanitizeGuestSession(candidate) {
  if (!candidate || typeof candidate !== "object") return null;
  if (candidate.isGuest !== true) return null;
  if (typeof candidate.id !== "string" || !GUEST_ID_PATTERN.test(candidate.id)) return null;
  if (!Number.isFinite(candidate.createdAt) || !Number.isFinite(candidate.expiresAt)) return null;
  if (candidate.expiresAt !== candidate.createdAt + GUEST_SESSION_TTL_MS) return null;

  return {
    id: candidate.id,
    name: GUEST_NAME,
    role: GUEST_ROLE,
    isGuest: true,
    createdAt: candidate.createdAt,
    expiresAt: candidate.expiresAt,
  };
}

function readStoredGuestRaw() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_error) {
    return null;
  }
}

export function saveGuestSession(session) {
  localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(session));
}

/**
 * Removes the guest session and any other browser storage entry whose key
 * contains the guest id (pages sometimes key local data by user id).
 */
export function clearGuestData(session) {
  const guestId = session?.id || readStoredGuestRaw()?.id;

  [localStorage, sessionStorage].forEach((storage) => {
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      keys.push(storage.key(i));
    }
    keys.forEach((key) => {
      if (key === GUEST_STORAGE_KEY || (guestId && key && key.includes(guestId))) {
        storage.removeItem(key);
      }
    });
  });
}

/**
 * Restores a guest session after a reload. When the flag is off nothing is
 * read or touched. An expired or malformed stored session is rejected and wiped.
 */
export function restoreGuestSession(now = Date.now()) {
  if (!isGuestModeEnabled()) return null;

  const raw = readStoredGuestRaw();
  if (!raw) return null;

  const session = sanitizeGuestSession(raw);
  if (!session || isGuestExpired(session, now)) {
    clearGuestData(session || raw);
    return null;
  }
  return session;
}

function normalizePath(pathname) {
  const lower = String(pathname || "").toLowerCase();
  return lower.length > 1 ? lower.replace(/\/+$/, "") : lower || "/";
}

export function isRouteAllowedForGuest(pathname) {
  const path = normalizePath(pathname);
  return GUEST_ALLOWED_ROUTES.some((entry) => {
    const rule = entry.toLowerCase();
    if (rule.endsWith("/*")) {
      const base = rule.slice(0, -2);
      return path === base || path.startsWith(`${base}/`);
    }
    return path === rule;
  });
}

/** "23:59:59" style countdown; "00:00:00" once expired. */
export function formatGuestCountdown(msRemaining) {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
