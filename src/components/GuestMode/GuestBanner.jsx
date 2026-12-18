import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../../context/user.context";
import {
  GUEST_EXIT_PATH,
  clearGuestData,
  formatGuestCountdown,
  isGuestModeEnabled,
} from "../../utils/guestMode";

const styles = {
  bar: {
    position: "fixed",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10000,
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px 16px",
    padding: "8px 16px",
    background: "#1f2937",
    color: "#ffffff",
    fontSize: "14px",
    boxShadow: "0 -2px 8px rgba(0,0,0,0.25)",
  },
  label: { fontWeight: 700 },
  button: {
    border: "1px solid #ffffff",
    borderRadius: "6px",
    background: "transparent",
    color: "#ffffff",
    padding: "4px 12px",
    cursor: "pointer",
    fontSize: "14px",
  },
};

/** Visible on every page while a guest session is active. Renders nothing otherwise. */
export default function GuestBanner() {
  const { currentUser, logOut } = useContext(UserContext);
  const navigate = useNavigate();
  const isGuest = isGuestModeEnabled() && Boolean(currentUser?.isGuest);
  const expiresAt = isGuest ? currentUser.expiresAt : 0;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isGuest) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isGuest, expiresAt]);

  if (!isGuest) return null;

  const handleExit = async () => {
    clearGuestData(currentUser);
    await logOut();
    navigate(GUEST_EXIT_PATH, { replace: true });
  };

  return (
    <div style={styles.bar} role="region" aria-label="Guest mode">
      <span style={styles.label}>Guest mode (demo)</span>
      <span>
        Expires in <time>{formatGuestCountdown(expiresAt - now)}</time>
      </span>
      <button type="button" style={styles.button} onClick={handleExit}>
        Delete my data and exit
      </button>
    </div>
  );
}
