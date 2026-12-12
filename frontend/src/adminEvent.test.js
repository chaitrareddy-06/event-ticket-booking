process.env.TZ = "Asia/Kolkata";

import { describe, expect, it } from "vitest";
import { eventPayload, eventToForm, newEventPayload, timezoneName } from "./adminEvent.js";

// 19:00 in India (UTC+05:30) is 13:30 in UTC.
const FORM = {
  code: " ev-1 ",
  name: " Rock Night ",
  venue: " Arena ",
  category: "concert",
  startsAt: "2026-12-20T19:00",
  price: "1500",
};

describe("eventPayload", () => {
  it("turns the time the admin picked into an exact UTC time", () => {
    expect(eventPayload(FORM).starts_at).toBe("2026-12-20T13:30:00.000Z");
  });

  it("trims the text and turns the price into a number", () => {
    const payload = eventPayload(FORM);
    expect(payload.code).toBe("ev-1");
    expect(payload.name).toBe("Rock Night");
    expect(payload.venue).toBe("Arena");
    expect(payload.price).toBe(1500);
  });

  it("has no seats, because editing an event does not change seats", () => {
    expect(eventPayload(FORM)).not.toHaveProperty("seats");
  });
});

describe("newEventPayload", () => {
  it("adds the seats as a number", () => {
    expect(newEventPayload({ ...FORM, seats: "50" }).seats).toBe(50);
  });
});

describe("eventToForm", () => {
  it("fills the form with the current values, with the time in the admin's timezone", () => {
    const event = {
      id: 3,
      code: "EV-1",
      name: "Rock Night",
      venue: "Arena",
      category: "concert",
      starts_at: "2026-12-20T13:30:00Z",
      price: 1500,
      seats_available: 20,
    };
    expect(eventToForm(event)).toEqual({
      code: "EV-1",
      name: "Rock Night",
      venue: "Arena",
      category: "concert",
      startsAt: "2026-12-20T19:00",
      price: "1500",
    });
  });
});

describe("timezoneName", () => {
  it("is the name of the admin's own timezone", () => {
    // India has two names, and which one a computer gives depends on the computer.
    expect(["Asia/Kolkata", "Asia/Calcutta"]).toContain(timezoneName());
  });
});
