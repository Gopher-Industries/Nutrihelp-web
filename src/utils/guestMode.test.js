import { webcrypto } from "crypto";
import {
  GUEST_ALLOWED_ROUTES,
  GUEST_SESSION_TTL_MS,
  GUEST_STORAGE_KEY,
  clearGuestData,
  createGuestSession,
  formatGuestCountdown,
  isGuestModeEnabled,
  isRouteAllowedForGuest,
  restoreGuestSession,
  saveGuestSession,
} from "./guestMode";

const ORIGINAL_FLAG = process.env.REACT_APP_GUEST_MODE;

beforeAll(() => {
  if (!globalThis.crypto || !globalThis.crypto.getRandomValues) {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  }
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  process.env.REACT_APP_GUEST_MODE = "true";
});

afterAll(() => {
  if (ORIGINAL_FLAG === undefined) delete process.env.REACT_APP_GUEST_MODE;
  else process.env.REACT_APP_GUEST_MODE = ORIGINAL_FLAG;
});

describe("isGuestModeEnabled", () => {
  it("is on by default", () => {
    delete process.env.REACT_APP_GUEST_MODE;
    expect(isGuestModeEnabled()).toBe(true);
    process.env.REACT_APP_GUEST_MODE = "true";
    expect(isGuestModeEnabled()).toBe(true);
  });

  it("is off only for the exact string 'false'", () => {
    process.env.REACT_APP_GUEST_MODE = "false";
    expect(isGuestModeEnabled()).toBe(false);
  });
});

describe("createGuestSession", () => {
  it("builds a tokenless guest with a fixed 24h expiry and a random id", () => {
    const now = 1_700_000_000_000;
    const a = createGuestSession(now);
    const b = createGuestSession(now);

    expect(a).toMatchObject({
      name: "Guest",
      role: "guest",
      isGuest: true,
      createdAt: now,
      expiresAt: now + GUEST_SESSION_TTL_MS,
    });
    expect(a.id).toMatch(/^guest-[0-9a-f]{32}$/);
    expect(a.id).not.toBe(b.id);
    expect(a.token).toBeUndefined();
    expect(a.accessToken).toBeUndefined();
  });
});

describe("restoreGuestSession", () => {
  it("restores a valid, unexpired session", () => {
    const session = createGuestSession();
    saveGuestSession(session);
    expect(restoreGuestSession()).toEqual(session);
  });

  it("rejects and wipes an expired session", () => {
    const session = createGuestSession(Date.now() - GUEST_SESSION_TTL_MS - 1000);
    saveGuestSession(session);

    expect(restoreGuestSession()).toBeNull();
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();
  });

  it("rejects a session whose expiry was extended", () => {
    const session = createGuestSession();
    saveGuestSession({ ...session, expiresAt: session.expiresAt + 60_000 });

    expect(restoreGuestSession()).toBeNull();
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();
  });

  it("drops tampered fields such as an elevated role", () => {
    const session = createGuestSession();
    saveGuestSession({ ...session, role: "admin", token: "x" });

    const restored = restoreGuestSession();
    expect(restored.role).toBe("guest");
    expect(restored.token).toBeUndefined();
  });

  it("does nothing when the flag is off", () => {
    const session = createGuestSession();
    saveGuestSession(session);
    process.env.REACT_APP_GUEST_MODE = "false";

    expect(restoreGuestSession()).toBeNull();
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).not.toBeNull();
  });
});

describe("clearGuestData", () => {
  it("removes the session and other entries keyed by the guest id", () => {
    const session = createGuestSession();
    saveGuestSession(session);
    localStorage.setItem(`contacts_${session.id}`, "[]");
    sessionStorage.setItem(`draft:${session.id}`, "x");
    localStorage.setItem("theme", "dark");

    clearGuestData(session);

    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(`contacts_${session.id}`)).toBeNull();
    expect(sessionStorage.getItem(`draft:${session.id}`)).toBeNull();
    expect(localStorage.getItem("theme")).toBe("dark");
  });
});

describe("isRouteAllowedForGuest", () => {
  it("allows demo-safe routes", () => {
    [
      "/home",
      "/faq",
      "/meal",
      "/meal/breakfast",
      "/meal/detail",
      "/weekly-plan",
      "/recipe",
      "/recipe/12",
      "/searchRecipes",
      "/searchRecipes/dessert",
      "/HOME/",
    ].forEach((path) => expect(isRouteAllowedForGuest(path)).toBe(true));
  });

  it("blocks account, settings, admin, health assessment and symptom pages", () => {
    [
      "/account",
      "/settings",
      "/admin",
      "/admin/integration-audit",
      "/userProfile",
      "/survey",
      "/survey/result",
      "/symptomassessment",
      "/HealthTools",
      "/createRecipe",
      "/mealplanner",
    ].forEach((path) => expect(isRouteAllowedForGuest(path)).toBe(false));
  });

  it("keeps the list in one constant", () => {
    expect(Array.isArray(GUEST_ALLOWED_ROUTES)).toBe(true);
  });
});

describe("formatGuestCountdown", () => {
  it("formats remaining time and floors at zero", () => {
    expect(formatGuestCountdown(GUEST_SESSION_TTL_MS)).toBe("24:00:00");
    expect(formatGuestCountdown(3_661_000)).toBe("01:01:01");
    expect(formatGuestCountdown(-5)).toBe("00:00:00");
  });
});
