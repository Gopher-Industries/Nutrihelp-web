import React, { useEffect, useRef } from "react";
import { GUEST_PRIVACY_NOTICE } from "../../utils/guestMode";

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 10001,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(0,0,0,0.55)",
    padding: "16px",
  },
  dialog: {
    background: "#ffffff",
    color: "#1f2937",
    borderRadius: "12px",
    maxWidth: "420px",
    width: "100%",
    padding: "24px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
  },
  title: { margin: "0 0 12px", fontSize: "20px" },
  list: { margin: "0 0 20px", paddingLeft: "20px", lineHeight: 1.6 },
  actions: { display: "flex", justifyContent: "flex-end", gap: "12px" },
  cancel: {
    border: "1px solid #9ca3af",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#1f2937",
    padding: "8px 16px",
    cursor: "pointer",
  },
  accept: {
    border: "none",
    borderRadius: "8px",
    background: "#1f2937",
    color: "#ffffff",
    padding: "8px 16px",
    cursor: "pointer",
  },
};

/** Notice the user must accept before a guest session is created. */
export default function GuestPrivacyNotice({ onAccept, onCancel }) {
  const acceptRef = useRef(null);

  useEffect(() => {
    acceptRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div style={styles.overlay}>
      <div
        style={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guest-privacy-title"
      >
        <h2 id="guest-privacy-title" style={styles.title}>
          {GUEST_PRIVACY_NOTICE.title}
        </h2>
        <ul style={styles.list}>
          {GUEST_PRIVACY_NOTICE.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <div style={styles.actions}>
          <button type="button" style={styles.cancel} onClick={onCancel}>
            {GUEST_PRIVACY_NOTICE.cancelLabel}
          </button>
          <button type="button" style={styles.accept} onClick={onAccept} ref={acceptRef}>
            {GUEST_PRIVACY_NOTICE.acceptLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
