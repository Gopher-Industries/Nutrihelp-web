import React, { useContext } from "react";
import { webcrypto } from "crypto";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { UserContext, UserProvider } from "../../context/user.context";
import {
  GUEST_SESSION_TTL_MS,
  GUEST_STORAGE_KEY,
  createGuestSession,
  saveGuestSession,
} from "../../utils/guestMode";
import GuestBanner from "./GuestBanner";
import GuestRouteGate from "./GuestRouteGate";
import Login from "../../routes/Login/Login";

jest.mock("../../supabaseClient", () => ({
  supabase: { auth: { signInWithOAuth: jest.fn(), onAuthStateChange: jest.fn() } },
}));
jest.mock("../../routes/DarkModeToggle/DarkModeContext", () => ({
  useDarkMode: () => ({ darkMode: false }),
}));
jest.mock("react-toastify", () => ({
  toast: { info: jest.fn(), error: jest.fn(), success: jest.fn() },
}));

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
  global.fetch = jest.fn(() => Promise.reject(new Error("no network calls expected")));
});

afterAll(() => {
  if (ORIGINAL_FLAG === undefined) delete process.env.REACT_APP_GUEST_MODE;
  else process.env.REACT_APP_GUEST_MODE = ORIGINAL_FLAG;
});

function LocationProbe() {
  const { pathname } = useLocation();
  return <div data-testid="path">{pathname}</div>;
}

function UserProbe() {
  const { currentUser, authReady } = useContext(UserContext);
  return (
    <div data-testid="user">
      {authReady ? (currentUser ? currentUser.id : "none") : "loading"}
    </div>
  );
}

describe("Login page guest button", () => {
  const renderLogin = () =>
    render(
      <UserProvider>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/home" element={<LocationProbe />} />
          </Routes>
        </MemoryRouter>
      </UserProvider>
    );

  it("is hidden when the flag is off", () => {
    process.env.REACT_APP_GUEST_MODE = "false";
    renderLogin();
    expect(screen.getByText("Continue with Google")).toBeTruthy();
    expect(screen.queryByText("Continue as Guest")).toBeNull();
  });

  it("shows the privacy notice and only enters guest mode after accepting", async () => {
    renderLogin();
    fireEvent.click(screen.getByText("Continue as Guest"));

    expect(screen.getByRole("dialog").textContent).toContain("Guest data is temporary.");
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();

    fireEvent.click(screen.getByText("I understand, continue"));

    await waitFor(() => expect(screen.getByTestId("path").textContent).toContain("/home"));
    const stored = JSON.parse(localStorage.getItem(GUEST_STORAGE_KEY));
    expect(stored).toMatchObject({ isGuest: true, role: "guest" });
    expect(stored.id).toMatch(/^guest-/);
    expect(localStorage.getItem("auth_token")).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("cancelling the notice creates no session", () => {
    renderLogin();
    fireEvent.click(screen.getByText("Continue as Guest"));
    fireEvent.click(screen.getByText("Cancel"));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();
  });
});

describe("guest session lifecycle", () => {
  it("rejects an expired stored guest session on load", async () => {
    saveGuestSession(createGuestSession(Date.now() - GUEST_SESSION_TTL_MS - 1000));

    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>
    );

    await waitFor(() => expect(screen.getByTestId("user").textContent).toContain("none"));
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();
  });

  it("restores a valid guest on reload without any backend call", async () => {
    const session = createGuestSession();
    saveGuestSession(session);

    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>
    );

    await waitFor(() => expect(screen.getByTestId("user").textContent).toContain(session.id));
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("'Delete my data and exit' clears guest storage and returns to /login", async () => {
    const session = createGuestSession();
    saveGuestSession(session);
    localStorage.setItem(`notes_${session.id}`, "temp");

    render(
      <UserProvider>
        <MemoryRouter initialEntries={["/home"]}>
          <GuestBanner />
          <LocationProbe />
        </MemoryRouter>
      </UserProvider>
    );

    expect(await screen.findByText("Guest mode (demo)")).toBeTruthy();
    expect(screen.getByText(/^(23:59:5[0-9]|24:00:00)$/)).toBeTruthy();

    fireEvent.click(screen.getByText("Delete my data and exit"));

    await waitFor(() => expect(screen.getByTestId("path").textContent).toContain("/login"));
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(`notes_${session.id}`)).toBeNull();
    expect(screen.queryByText("Guest mode (demo)")).toBeNull();
  });

  it("shows no banner for guests when the flag is off", () => {
    process.env.REACT_APP_GUEST_MODE = "false";
    render(
      <UserContext.Provider value={{ currentUser: createGuestSession(), logOut: jest.fn() }}>
        <MemoryRouter>
          <GuestBanner />
        </MemoryRouter>
      </UserContext.Provider>
    );
    expect(screen.queryByText("Guest mode (demo)")).toBeNull();
  });
});

describe("GuestRouteGate", () => {
  const renderAt = (path, currentUser) =>
    render(
      <UserContext.Provider value={{ currentUser, authReady: true }}>
        <MemoryRouter initialEntries={[path]}>
          <GuestRouteGate>
            <Routes>
              <Route path="/home" element={<div>home page</div>} />
              <Route path="/settings" element={<div>settings page</div>} />
              <Route path="/symptomassessment" element={<div>symptom page</div>} />
            </Routes>
          </GuestRouteGate>
          <LocationProbe />
        </MemoryRouter>
      </UserContext.Provider>
    );

  it("redirects a guest away from a blocked route and shows a message", () => {
    const { toast } = require("react-toastify");
    renderAt("/settings", createGuestSession());

    expect(screen.getByTestId("path").textContent).toContain("/home");
    expect(screen.getByText("home page")).toBeTruthy();
    expect(screen.queryByText("settings page")).toBeNull();
    expect(toast.info).toHaveBeenCalledWith(
      "That page is not available in guest mode.",
      expect.anything()
    );
  });

  it("lets a guest open an allowed route", () => {
    renderAt("/home", createGuestSession());
    expect(screen.getByText("home page")).toBeTruthy();
  });

  it("does not interfere with a registered user", () => {
    renderAt("/settings", { id: "u1", role: "user" });
    expect(screen.getByText("settings page")).toBeTruthy();
  });

  it("does nothing when the flag is off", () => {
    process.env.REACT_APP_GUEST_MODE = "false";
    renderAt("/settings", createGuestSession());
    expect(screen.getByText("settings page")).toBeTruthy();
  });
});
