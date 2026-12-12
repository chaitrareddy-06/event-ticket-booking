// Small helpers for the admin event form.

// A blank box becomes nothing, so the backend answers with its own plain message
// instead of the event quietly getting a price or seats of 0.
function toNumber(text) {
  const trimmed = String(text ?? "").trim();
  return trimmed === "" ? undefined : Number(trimmed);
}

// What the backend wants for an event, without seats (editing does not change seats).
// The time picker gives a time like 2026-12-20T19:00 with no timezone. It is read as the
// admin's own time and sent as an exact UTC time, because the backend needs a timezone.
export function eventPayload(form) {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    venue: form.venue.trim(),
    category: form.category,
    starts_at: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
    price: toNumber(form.price),
  };
}

// A new event also needs its seats.
export function newEventPayload(form) {
  return { ...eventPayload(form), seats: toNumber(form.seats) };
}

function twoDigits(number) {
  return String(number).padStart(2, "0");
}

// Fills the Edit form with the current values. The time is shown in the admin's own timezone,
// in the form the time picker understands, for example 2026-12-20T19:00.
export function eventToForm(event) {
  const start = new Date(event.starts_at);
  const day = `${start.getFullYear()}-${twoDigits(start.getMonth() + 1)}-${twoDigits(start.getDate())}`;
  const time = `${twoDigits(start.getHours())}:${twoDigits(start.getMinutes())}`;
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: `${day}T${time}`,
    price: String(event.price),
  };
}

// The name of the admin's own timezone, for example Asia/Kolkata.
export function timezoneName() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
