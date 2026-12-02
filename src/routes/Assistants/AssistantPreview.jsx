import React, { useState } from "react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import AssistantNavLink, { assistantPreviewPath } from "./AssistantNavLink";
import { AssistantConsent, AssistantConnections } from "./AssistantPages";

const example = {
  name: "Example assistant",
  origin: "https://assistant.example",
  scopes: ["nutrition:read"],
  resource: "https://nutrihelp.example/mcp",
  redirectUri: "https://assistant.example/callback",
};

const firstQuestion = "What nutrients are in 100 g of broccoli?";

function ChatGPTSetupGuide() {
  return <section aria-labelledby="staging-guide">
    <h2 id="staging-guide">How to connect NutriHelp in ChatGPT</h2>
    <p><strong>Staging setup is pending.</strong> You’ll need the team’s HTTPS MCP address and a test account with OAuth enabled. The address of this local page cannot be used as the server URL.</p>
    <ol>
      <li>In ChatGPT on the web, go to <strong>Plugins → + → Add custom MCP server</strong>. If your workspace uses the older interface, go to <strong>Settings → Apps → Create</strong>. If neither option appears, ask your workspace admin about access.</li>
      <li>Name the connection <strong>NutriHelp</strong>. Paste the full staging MCP address under <strong>Connection</strong> and choose <strong>OAuth</strong>. Review the notice, then create the plugin and check the tools it discovers.</li>
      <li>When ChatGPT asks you to connect, sign in to NutriHelp using your test account, complete MFA if prompted, and approve the requested nutrition access.</li>
      <li>In a new chat, select NutriHelp and ask “Use NutriHelp to look up broccoli.” Check that ChatGPT calls <code>nutrition_lookup</code> and returns a result from the tool.</li>
    </ol>
    <a href="https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt" target="_blank" rel="noopener noreferrer">OpenAI’s connection guide</a>
  </section>;
}

function ContinueToChatGPT() {
  return <a className="assistant-nav-link" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">
    Continue to ChatGPT
  </a>;
}

export function AssistantJourney() {
  const [page, setPage] = useState("guide");
  const [grants, setGrants] = useState([]);
  const [message, setMessage] = useState("");
  function show(next) { setMessage(""); setPage(next); }

  function approve() {
    setGrants([{ ...example, id: "example-grant", connectedOn: new Date().toLocaleDateString() }]);
    show("success");
  }
  function decline() {
    setMessage("Preview request declined.");
    setPage("connections");
  }
  function disconnect(id) {
    setGrants(current => current.filter(grant => grant.id !== id));
    setMessage("Preview assistant disconnected.");
  }
  return <>
    <header className="assistant-preview">
      <small>Local preview · Sample assistant and data</small>
      {message && <p role="status">{message}</p>}
    </header>
    {page === "guide" && <main className="assistant-page">
      <h1>Connect an AI assistant</h1>
      <h2>Try the local demo</h2>
      <ol>
        <li>Select <strong>Try with Example assistant</strong> below.</li>
        <li>Review the nutrition permission and choose <strong>Approve</strong>. Choosing <strong>Decline</strong> leaves the request unapproved.</li>
        <li>On the approval screen, choose <strong>Continue to ChatGPT</strong> to try an ordinary chat, or <strong>Manage connections → Disconnect</strong> to remove the example connection.</li>
      </ol>
      <div className="assistant-actions">
        <button onClick={() => show("consent")}>Try with Example assistant</button>
        <button onClick={() => show("connections")}>Manage connections</button>
      </div>
      <ChatGPTSetupGuide />
    </main>}
    {page === "consent" && <AssistantConsent request={example}
      privacyNotice="Preview only. The final data-use notice is pending review."
      onApprove={approve} onDecline={decline} />}
    {page === "success" && <main className="assistant-page">
      <h1>Example assistant is connected in this preview</h1>
      <h2>Try your first nutrition question</h2>
      <p>Open a new chat in ChatGPT and try this question:</p>
      <blockquote>{firstQuestion}</blockquote>
      <p>ChatGPT opens in a new tab. This preview approval applies only to Example assistant.</p>
      <div className="assistant-actions">
        <ContinueToChatGPT />
        <button onClick={() => show("connections")}>Manage connections</button>
      </div>
      <ChatGPTSetupGuide />
    </main>}
    {page === "connections" && <>
      <AssistantConnections grants={grants} onDisconnect={disconnect} />
      <div className="assistant-preview"><button onClick={() => show("guide")}>Back to connection guide</button></div>
    </>}
  </>;
}

export default function AssistantPreview() {
  return <MemoryRouter initialEntries={["/home"]}><Routes>
    <Route path="/home" element={<>
      <nav aria-label="Main" className="assistant-home-nav"><strong>NutriHelp</strong><AssistantNavLink /></nav>
      <main className="assistant-page">
        <small>Local homepage preview</small>
        <h1>NutriHelp Home</h1>
        <p>Want to ask about food in your AI assistant? Choose <strong>Connect an AI assistant</strong> in the navigation above.</p>
      </main>
    </>} />
    <Route path={assistantPreviewPath} element={<AssistantJourney />} />
  </Routes></MemoryRouter>;
}
