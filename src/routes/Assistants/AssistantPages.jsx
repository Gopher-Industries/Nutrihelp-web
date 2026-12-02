import React from "react";
import "./AssistantPages.css";

function Permissions({ scopes }) {
  return <ul>{scopes.map(scope => (
    <li key={scope}>{scope === "nutrition:read" ? "Read food nutrition information" : scope}</li>
  ))}</ul>;
}

// Props are UI view data. The backend response and privacy copy are pending.
export function AssistantConsent({ request, privacyNotice, onApprove, onDecline, busy, error }) {
  return (
    <main className="assistant-page">
      <h1>Connect an assistant</h1>
      {error && <p role="alert">{error}</p>}
      {request ? <>
        <h2>{request.name}</h2>
        <p className="assistant-origin">{request.origin}</p>
        <h3>Requested access</h3>
        <Permissions scopes={request.scopes} />
        <dl>
          <dt>Service</dt><dd>{request.resource}</dd>
          <dt>Return address</dt><dd>{request.redirectUri}</dd>
        </dl>
        <p>{privacyNotice || "The data-use notice is not available yet."}</p>
        <div className="assistant-actions">
          <button type="button" disabled={busy || !privacyNotice || !onApprove} onClick={onApprove}>Approve</button>
          <button type="button" disabled={busy || !onDecline} onClick={onDecline}>Decline</button>
        </div>
      </> : !error && <p role="status">Loading connection request…</p>}
    </main>
  );
}

export function AssistantConnections({ grants, onDisconnect, busy, error }) {
  return (
    <main className="assistant-page">
      <h1>Connected assistants</h1>
      {error && <p role="alert">{error}</p>}
      {grants == null && !error && <p role="status">Loading connections…</p>}
      {grants?.length === 0 && !error && <p>No assistants are connected.</p>}
      {grants?.map(grant => (
        <section key={grant.id} aria-label={grant.name} className="assistant-grant">
          <h2>{grant.name}</h2>
          <p className="assistant-origin">{grant.origin}</p>
          <Permissions scopes={grant.scopes} />
          <dl>
            <dt>Service</dt><dd>{grant.resource}</dd>
            <dt>Connected on</dt><dd>{grant.connectedOn}</dd>
          </dl>
          <button type="button" disabled={busy || !onDisconnect} onClick={() => onDisconnect(grant.id)}>
            Disconnect
          </button>
        </section>
      ))}
    </main>
  );
}
