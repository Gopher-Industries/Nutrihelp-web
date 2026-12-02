import React from "react";
import { Link } from "react-router-dom";
import "./AssistantPages.css";

export const assistantPreviewPath = "/connect-assistant";

export default function AssistantNavLink() {
  return <Link className="assistant-nav-link" to={assistantPreviewPath}>Connect an AI assistant</Link>;
}
