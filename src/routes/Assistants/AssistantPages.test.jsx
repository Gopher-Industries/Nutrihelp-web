import React from "react";
import { render, fireEvent, screen, within } from "@testing-library/react";
import AssistantPreview from "./AssistantPreview";
import { AssistantConsent, AssistantConnections } from "./AssistantPages";

const click = name => fireEvent.click(screen.getByRole("button", { name }));
const openGuide = () => fireEvent.click(within(screen.getByRole("navigation", { name: "Main" }))
  .getByRole("link", { name: "Connect an AI assistant" }));

test("approve, list and disconnect the sample assistant", () => {
  render(<AssistantPreview />);
  openGuide();
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  click("Try with Example assistant");
  expect(screen.getByText("Read food nutrition information")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
  click("Approve");
  expect(screen.getByRole("heading", { name: "Try your first nutrition question" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "How to connect NutriHelp in ChatGPT" })).toBeTruthy();
  const link = screen.getByRole("link", { name: "Continue to ChatGPT" });
  expect(link.href).toBe("https://chatgpt.com/");
  expect(link.target).toBe("_blank");
  expect(link.rel).toContain("noreferrer");
  expect(screen.getByText("What nutrients are in 100 g of broccoli?")).toBeTruthy();
  click("Manage connections");
  expect(screen.getByRole("heading", { name: "Connected assistants" })).toBeTruthy();
  expect(screen.getByText("Example assistant")).toBeTruthy();
  click("Disconnect");
  expect(screen.getByText("No assistants are connected.")).toBeTruthy();
});

test("the setup guide explains local and staging steps before approval without a launch link", () => {
  render(<AssistantPreview />);
  openGuide();
  expect(screen.queryByRole("link", { name: "Continue to ChatGPT" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Try the local demo" })).toBeTruthy();
  expect(screen.getByText("Plugins → + → Add custom MCP server")).toBeTruthy();
  expect(screen.getByText("nutrition_lookup")).toBeTruthy();
});

test("declining creates no connection", () => {
  render(<AssistantPreview />);
  openGuide();
  click("Try with Example assistant");
  click("Decline");
  expect(screen.getByText("Preview request declined.")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Continue to ChatGPT" })).toBeNull();
  expect(screen.getByText("No assistants are connected.")).toBeTruthy();
});

test("the homepage guide also opens management before a connection exists", () => {
  render(<AssistantPreview />);
  openGuide();
  click("Manage connections");
  expect(screen.getByText("No assistants are connected.")).toBeTruthy();
  click("Back to connection guide");
  expect(screen.getByRole("heading", { name: "Try the local demo" })).toBeTruthy();
});

test("disconnect identifies the selected grant even for duplicate assistant names", () => {
  const grant = { name: "Assistant", origin: "https://assistant.example", scopes: ["nutrition:read"] };
  const disconnect = jest.fn();
  render(<AssistantConnections grants={[{ ...grant, id: "a" }, { ...grant, id: "b" }]} onDisconnect={disconnect} />);
  fireEvent.click(within(screen.getAllByRole("region")[1]).getByRole("button", { name: "Disconnect" }));
  expect(disconnect).toHaveBeenCalledWith("b");
});

test("an unavailable list does not claim that there are no connections", () => {
  render(<AssistantConnections error="Unable to load your connections." />);
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(screen.queryByText("No assistants are connected.")).toBeNull();
});

test("approval requires notice text and a loaded request", () => {
  const approve = jest.fn();
  const { rerender } = render(<AssistantConsent onApprove={approve} />);
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  rerender(<AssistantConsent request={{ name: "Assistant", scopes: ["nutrition:read"] }} onApprove={approve} />);
  expect(screen.getByRole("button", { name: "Approve" }).disabled).toBe(true);
  click("Approve");
  expect(approve).not.toHaveBeenCalled();
});
