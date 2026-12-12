// Small helpers that turn raw event data into what people see on the page.

// 0 means free. Otherwise the rupee sign and the number, grouped the Indian way.
export function formatPrice(price) {
  if (price === 0) return "Free";
  return "\u20b9" + price.toLocaleString("en-IN");
}

// Shows the time in the given timezone, or in the visitor's own timezone if none is given.
// Example: Sat 20 Dec 2026, 7:00 PM IST
export function formatEventTime(startsAt, timeZone) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
    timeZone,
  }).formatToParts(new Date(startsAt));

  // We pick the pieces ourselves, so the result does not depend on the browser's wording.
  const get = (type) => parts.find((part) => part.type === type).value;
  const date = `${get("weekday")} ${get("day")} ${get("month")} ${get("year")}`;
  const time = `${get("hour")}:${get("minute")} ${get("dayPeriod").toUpperCase()}`;
  return `${date}, ${time} ${get("timeZoneName")}`;
}

export function isSoldOut(event) {
  return event.seats_available === 0;
}

// An event that starts exactly now counts as started, the same rule as the backend.
export function hasStarted(event, now = new Date()) {
  return new Date(event.starts_at) <= now;
}
