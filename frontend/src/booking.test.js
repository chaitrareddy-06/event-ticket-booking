import { describe, expect, it } from "vitest";
import {
  bookedMessage,
  canCancel,
  cancelledMessage,
  bookingBlockedReason,
  decreaseTickets,
  increaseTickets,
  totalPrice,
} from "./booking.js";

const NOW = new Date("2026-12-12T10:00:00Z");
const UPCOMING = "2026-12-20T13:30:00Z";
const STARTED = "2026-12-01T13:30:00Z";

describe("increaseTickets", () => {
  it("adds one ticket", () => {
    expect(increaseTickets(1, 5)).toBe(2);
  });

  it("stops at the seats available", () => {
    expect(increaseTickets(5, 5)).toBe(5);
  });
});

describe("decreaseTickets", () => {
  it("removes one ticket", () => {
    expect(decreaseTickets(3)).toBe(2);
  });

  it("never goes below 1", () => {
    expect(decreaseTickets(1)).toBe(1);
  });
});

describe("totalPrice", () => {
  it("is the ticket price times the number of tickets", () => {
    expect(totalPrice(1500, 2)).toBe(3000);
  });

  it("is 0 for a free event", () => {
    expect(totalPrice(0, 4)).toBe(0);
  });
});

describe("bookingBlockedReason", () => {
  it("is null when the event is upcoming and has seats", () => {
    const event = { starts_at: UPCOMING, seats_available: 10 };
    expect(bookingBlockedReason(event, NOW)).toBeNull();
  });

  it("says Sold out when there are no seats left", () => {
    const event = { starts_at: UPCOMING, seats_available: 0 };
    expect(bookingBlockedReason(event, NOW)).toBe("Sold out");
  });

  it("says the event has already started when its time has passed", () => {
    const event = { starts_at: STARTED, seats_available: 10 };
    expect(bookingBlockedReason(event, NOW)).toBe("This event has already started");
  });

  it("says Sold out when the event is both sold out and started", () => {
    const event = { starts_at: STARTED, seats_available: 0 };
    expect(bookingBlockedReason(event, NOW)).toBe("Sold out");
  });
});

describe("bookedMessage", () => {
  it("tells the tickets, the total and the seats left", () => {
    expect(bookedMessage(2, 3000, 18)).toBe("Booked 2 tickets. Total: \u20b93,000. 18 seats left.");
  });

  it("uses singular words and Free for a free ticket", () => {
    expect(bookedMessage(1, 0, 1)).toBe("Booked 1 ticket. Total: Free. 1 seat left.");
  });
});

describe("canCancel", () => {
  it("is true for a confirmed booking of an event that has not started", () => {
    const booking = { status: "confirmed", starts_at: UPCOMING };
    expect(canCancel(booking, NOW)).toBe(true);
  });

  it("is false for a booking that is already cancelled", () => {
    const booking = { status: "cancelled", starts_at: UPCOMING };
    expect(canCancel(booking, NOW)).toBe(false);
  });

  it("is false when the event has already started", () => {
    const booking = { status: "confirmed", starts_at: STARTED };
    expect(canCancel(booking, NOW)).toBe(false);
  });

  it("is false when the event starts exactly now", () => {
    const booking = { status: "confirmed", starts_at: "2026-12-12T10:00:00Z" };
    expect(canCancel(booking, NOW)).toBe(false);
  });
});

describe("cancelledMessage", () => {
  it("tells how many tickets were returned", () => {
    expect(cancelledMessage(2)).toBe("Booking cancelled. 2 tickets returned.");
  });

  it("uses the singular word for one ticket", () => {
    expect(cancelledMessage(1)).toBe("Booking cancelled. 1 ticket returned.");
  });
});
