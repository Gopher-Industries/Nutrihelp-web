import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "react-toastify";
import { API_BASE_URL } from "../../utils/authApi";
import SignUp from "./SignUp";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));
jest.mock("../../supabaseClient", () => ({
  supabase: { auth: { signInWithOAuth: jest.fn() } },
}));
jest.mock("react-toastify", () => ({
  toast: { success: jest.fn(), info: jest.fn() },
}));

const originalFetch = global.fetch;
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
});

afterAll(() => {
  global.fetch = originalFetch;
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

function fillForm(overrides = {}, consent = true) {
  render(<SignUp />);
  const fields = {
    "First Name": " Local ",
    "Last Name": " Test ",
    Email: " Local.Test@example.com ",
    "Phone Number": "0412345678",
    Address: " 123 Test Street ",
    Password: "Valid#123",
    "Confirm Password": "Valid#123",
    ...overrides,
  };
  Object.entries(fields).forEach(([label, value]) => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  });
  if (consent) fireEvent.click(screen.getByRole("checkbox"));
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
}

function respond(status, body) {
  global.fetch.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  });
}

test("registers with real form fields and explicit consent, then redirects to login", async () => {
  respond(201, {
    success: true,
    data: { user: { id: 1, email: "local.test@example.com" } },
    meta: { message: "User registered successfully" },
  });
  fillForm();
  submit();

  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/login"));
  expect(global.fetch).toHaveBeenCalledTimes(1);
  const [url, request] = global.fetch.mock.calls[0];
  expect(url).toBe(`${API_BASE_URL}/api/auth/register`);
  expect(request.method).toBe("POST");
  expect(request.headers).toEqual({ "Content-Type": "application/json" });
  expect(JSON.parse(request.body)).toEqual({
    name: "Local Test",
    first_name: "Local",
    last_name: "Test",
    email: "local.test@example.com",
    password: "Valid#123",
    contact_number: "0412345678",
    address: "123 Test Street",
    privacy_consent: true,
  });
  expect(toast.success).toHaveBeenCalledTimes(1);
});

test.each([
  ["missing phone", { "Phone Number": "" }, true, "This field is required"],
  ["missing address", { Address: "" }, true, "This field is required"],
  ["short address", { Address: "Street" }, true, "Address should be at least 10 characters long"],
  ["missing consent", {}, false, "Privacy policy consent is required"],
  ["missing lowercase letter", { Password: "VALID#123", "Confirm Password": "VALID#123" }, true,
    "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."],
  ["mismatched passwords", { "Confirm Password": "Different#123" }, true, "Passwords do not match"],
])("blocks registration for %s", async (_name, fields, consent, error) => {
  fillForm(fields, consent);
  submit();
  expect(await screen.findByText(error)).toBeTruthy();
  expect(global.fetch).not.toHaveBeenCalled();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("shows duplicate-email errors from the canonical error object", async () => {
  respond(400, {
    success: false,
    error: { code: "REGISTER_FAILED", message: "User already exists" },
  });
  fillForm();
  submit();
  expect(await screen.findByText("An account with this email already exists.")).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("maps server validation errors to address, phone, and consent fields", async () => {
  respond(400, {
    success: false,
    errors: [
      { field: "contact_number", message: "Please enter a valid contact number" },
      { path: "address", msg: "Address was rejected" },
      { param: "privacy_consent", msg: "Consent was rejected" },
    ],
  });
  fillForm();
  submit();
  expect(await screen.findByText("Please enter a valid contact number")).toBeTruthy();
  expect(screen.getByText("Address was rejected")).toBeTruthy();
  expect(screen.getByText("Consent was rejected")).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("keeps validation messages visible when the server omits the field name", async () => {
  respond(400, {
    success: false,
    errors: [{ message: "Please enter a valid contact number" }],
  });
  fillForm();
  submit();
  expect((await screen.findByRole("alert")).textContent).toBe("Please enter a valid contact number");
});

test("shows database failures without rendering an error object or reporting success", async () => {
  respond(400, {
    success: false,
    error: { code: "REGISTER_FAILED", message: "Registration failed: fetch failed" },
  });
  fillForm();
  submit();
  expect((await screen.findByRole("alert")).textContent).toBe("Registration failed: fetch failed");
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
});

test("does not report success for an HTTP 200 failure envelope", async () => {
  respond(200, { success: false, error: { message: "Registration was rejected" } });
  fillForm();
  submit();
  expect(await screen.findByText("Registration was rejected")).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test("shows an HTTP fallback when a proxy returns a non-JSON response", async () => {
  global.fetch.mockResolvedValue({
    ok: false,
    status: 502,
    json: jest.fn().mockRejectedValue(new SyntaxError("Unexpected token <")),
  });
  fillForm();
  submit();
  expect(await screen.findByText("Sign up failed (HTTP 502)")).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
});
