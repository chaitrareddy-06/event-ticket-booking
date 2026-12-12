// Turns the search boxes on the events page into the web address part the backend expects.

// A date picker gives only a day, like 2026-12-20, but the backend needs an exact moment
// with a timezone. We use the start or the end of that day in the visitor's own timezone.
export function startOfDay(date) {
  if (!date) return undefined;
  // A time without a timezone is read as the visitor's own time.
  return new Date(`${date}T00:00:00`).toISOString();
}

export function endOfDay(date) {
  if (!date) return undefined;
  return new Date(`${date}T23:59:59.999`).toISOString();
}

// Returns "" when nothing is filled in, otherwise "?name=rock&min_price=0 ...".
// Blank boxes are skipped. A price of "0" is kept, because 0 is a real price (Free).
export function buildSearchQuery(filters) {
  const values = {
    name: filters.name?.trim(),
    venue: filters.venue?.trim(),
    category: filters.category,
    min_price: filters.minPrice?.trim(),
    max_price: filters.maxPrice?.trim(),
    date_from: startOfDay(filters.dateFrom),
    date_to: endOfDay(filters.dateTo),
  };

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}
