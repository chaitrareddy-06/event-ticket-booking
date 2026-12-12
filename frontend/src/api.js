import { errorMessage } from "./errorMessage.js";

// All calls to the backend live in this file.
const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
const UNREACHABLE = "We could not reach Sandadi. Please check your connection and try again.";

async function post(path, body) {
  let response;
  try {
    response = await fetch(API_URL + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(UNREACHABLE);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(errorMessage(data.detail));
  return data;
}

export function register(email, password) {
  return post("/api/auth/register", { email, password });
}

export async function login(email, password) {
  const data = await post("/api/auth/login", { email, password });
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("role", data.role);
}

export function isLoggedIn() {
  return localStorage.getItem("token") !== null;
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
}
