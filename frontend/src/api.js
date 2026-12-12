import { errorMessage } from "./errorMessage.js";
import { buildSearchQuery } from "./eventSearch.js";

// All calls to the backend live in this file.
const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
const UNREACHABLE = "We could not reach Sandadi. Please check your connection and try again.";
const LOGIN_EXPIRED = "Please log in again.";

// The one place that talks to the backend.
// withToken adds the saved login token. Sign up and log in do not use it.
async function call(method, path, body, withToken) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = localStorage.getItem("token");
  if (withToken && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(UNREACHABLE);
  }

  const data = await response.json().catch(() => ({}));
  // A token was sent and the backend refused it, so the login has expired.
  if (withToken && token && response.status === 401) {
    logout();
    throw new Error(LOGIN_EXPIRED);
  }
  if (!response.ok) throw new Error(errorMessage(data.detail));
  return data;
}

export function register(email, password) {
  return call("POST", "/api/auth/register", { email, password }, false);
}

export async function login(email, password) {
  const data = await call("POST", "/api/auth/login", { email, password }, false);
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("role", data.role);
}

// With filters, the search address is used. With none, all upcoming events come back.
export function getEvents(filters = {}) {
  const query = buildSearchQuery(filters);
  const path = query ? `/api/events/search${query}` : "/api/events";
  return call("GET", path, undefined, true);
}

// Books tickets for one event. The backend sends back the booking.
export function bookTickets(eventId, tickets) {
  return call("POST", `/api/events/${eventId}/book`, { tickets }, true);
}

// The bookings of the logged-in user, with the details of each event.
export function getMyBookings() {
  return call("GET", "/api/bookings/me", undefined, true);
}

// Cancels one booking of the logged-in user.
export function cancelBooking(bookingId) {
  return call("POST", `/api/bookings/${bookingId}/cancel`, undefined, true);
}

export function isLoggedIn() {
  return localStorage.getItem("token") !== null;
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
}
