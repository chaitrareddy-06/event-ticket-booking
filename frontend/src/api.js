import { errorMessage } from "./errorMessage.js";
import { buildSearchQuery } from "./eventSearch.js";

// All calls to the backend live in this file.
const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
const UNREACHABLE = "We could not reach EventWave. Please check your connection and try again.";
const LOGIN_EXPIRED = "Please log in again.";
const NOT_ADMIN = "This account is not an admin. Please use the User log in.";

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

// With adminOnly (the Admin choice), a normal account is not kept logged in.
export async function login(email, password, adminOnly = false) {
  const data = await call("POST", "/api/auth/login", { email, password }, false);
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("role", data.role);
  if (adminOnly && data.role !== "admin") {
    logout();
    throw new Error(NOT_ADMIN);
  }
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

// Admin only: adds an event. The backend makes the code uppercase.
export function createEvent(event) {
  return call("POST", "/api/events", event, true);
}

// Admin only: changes the details of an event (not its seats).
export function updateEvent(eventId, event) {
  return call("PUT", `/api/events/${eventId}`, event, true);
}

// Admin only: deletes an event. The backend refuses if it has bookings.
export function deleteEvent(eventId) {
  return call("DELETE", `/api/events/${eventId}`, undefined, true);
}

// Admin only: adds seats to an event.
export function addSeats(eventId, seats) {
  return call("POST", `/api/events/${eventId}/add-seats`, { seats }, true);
}

// The saved role only decides what the screens show. The backend checks it again.
export function isAdmin() {
  return localStorage.getItem("role") === "admin";
}

export function isLoggedIn() {
  return localStorage.getItem("token") !== null;
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
}
