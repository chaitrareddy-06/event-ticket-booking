import { describe, expect, it } from "vitest";
import { formatEventTime, formatPrice, hasStarted, isSoldOut } from "./eventFormat.js";

describe("formatPrice", () => {
  it("shows Free when the price is 0", () => {
    expect(formatPrice(0)).toBe("Free");
  });

  it("shows the rupee sign before the price", () => {
    expect(formatPrice(1500)).toBe("\u20b91,500");
    expect(formatPrice(400)).toBe("\u20b9400");
  });
});

describe("formatEventTime", () => {
  const startsAt = "2026-12-20T13:30:00Z";

  it("shows the time in the given timezone, with the timezone name", () => {
    expect(formatEventTime(startsAt, "Asia/Kolkata")).toBe("Sun 20 Dec 2026, 7:00 PM IST");
  });

  it("changes the time when the timezone changes", () => {
    expect(formatEventTime(startsAt, "UTC")).toBe("Sun 20 Dec 2026, 1:30 PM UTC");
  });
});

describe("isSoldOut", () => {
  it("is true when no seats are left", () => {
    expect(isSoldOut({ seats_available: 0 })).toBe(true);
  });

  it("is false when seats are left", () => {
    expect(isSoldOut({ seats_available: 1 })).toBe(false);
  });
});

describe("hasStarted", () => {
  const now = new Date("2026-12-20T12:00:00Z");

  it("is true when the start time has passed", () => {
    expect(hasStarted({ starts_at: "2026-12-20T11:59:00Z" }, now)).toBe(true);
  });

  it("is true when the event starts exactly now", () => {
    expect(hasStarted({ starts_at: "2026-12-20T12:00:00Z" }, now)).toBe(true);
  });

  it("is false when the event is still in the future", () => {
    expect(hasStarted({ starts_at: "2026-12-20T12:01:00Z" }, now)).toBe(false);
  });
});
