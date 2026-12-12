import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addSeats,
  bookTickets,
  cancelBooking,
  createEvent,
  deleteEvent,
  getEvents,
  getMyBookings,
  isAdmin,
  login,
  updateEvent,
} from "./api.js";

// A tiny stand-in for the browser's localStorage, so the tests run without a browser.
function fakeStorage(items) {
  const store = { ...items };
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
  };
}

// A tiny stand-in for what fetch gives back.
function fakeResponse(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe("getEvents", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "user" }));
  });

  it("sends the saved token and returns the events", async () => {
    const events = [{ id: 1, name: "Rock Night" }];
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, events));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getEvents();

    expect(result).toEqual(events);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer abc");
  });

  it("clears the login and asks to log in again when the token is rejected", async () => {
    const rejected = fakeResponse(401, { detail: "Invalid token" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(rejected));

    await expect(getEvents()).rejects.toThrow("Please log in again.");
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("role")).toBeNull();
  });

  it("asks for only one category when a category is given", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, []));
    vi.stubGlobal("fetch", fetchMock);

    await getEvents({ category: "sports" });

    expect(fetchMock.mock.calls[0][0]).toContain("/api/events/search?category=sports");
  });

  it("sends every filled-in box to the search address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, []));
    vi.stubGlobal("fetch", fetchMock);

    await getEvents({ name: "rock", minPrice: "0", category: "concert" });

    const address = fetchMock.mock.calls[0][0];
    expect(address).toContain("/api/events/search?");
    expect(address).toContain("name=rock");
    expect(address).toContain("min_price=0");
    expect(address).toContain("category=concert");
  });
});

describe("bookTickets", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "user" }));
  });

  it("sends the number of tickets to the book address with the saved token and returns the booking", async () => {
    const booking = { id: 7, event_id: 3, tickets: 2, total_price: 3000, status: "confirmed" };
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(201, booking));
    vi.stubGlobal("fetch", fetchMock);

    const result = await bookTickets(3, 2);

    expect(result).toEqual(booking);
    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toContain("/api/events/3/book");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ tickets: 2 });
    expect(options.headers.Authorization).toBe("Bearer abc");
  });

  it("throws the plain message from the backend when the booking is refused", async () => {
    const refused = fakeResponse(400, { detail: "Not enough seats available" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(refused));

    await expect(bookTickets(3, 50)).rejects.toThrow("Not enough seats available");
  });

  it("clears the login and asks to log in again when the token is rejected", async () => {
    const rejected = fakeResponse(401, { detail: "Invalid token" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(rejected));

    await expect(bookTickets(3, 1)).rejects.toThrow("Please log in again.");
    expect(localStorage.getItem("token")).toBeNull();
  });
});

describe("getMyBookings", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "user" }));
  });

  it("asks for the logged-in user's bookings with the saved token and returns them", async () => {
    const bookings = [{ id: 7, event_name: "Rock Night", status: "confirmed" }];
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, bookings));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getMyBookings();

    expect(result).toEqual(bookings);
    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toContain("/api/bookings/me");
    expect(options.headers.Authorization).toBe("Bearer abc");
  });
});

describe("cancelBooking", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "user" }));
  });

  it("sends the cancel request for that booking with the saved token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, { id: 7, status: "cancelled" }));
    vi.stubGlobal("fetch", fetchMock);

    await cancelBooking(7);

    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toContain("/api/bookings/7/cancel");
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer abc");
  });

  it("throws the plain message from the backend when the cancel is refused", async () => {
    const refused = fakeResponse(409, { detail: "This booking is already cancelled." });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(refused));

    await expect(cancelBooking(7)).rejects.toThrow("This booking is already cancelled.");
  });
});

describe("isAdmin", () => {
  it("is true when the saved role is admin", () => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "admin" }));
    expect(isAdmin()).toBe(true);
  });

  it("is false for a normal user", () => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "user" }));
    expect(isAdmin()).toBe(false);
  });
});

describe("login with the Admin choice", () => {
  it("does not keep the login when the account is not an admin", async () => {
    vi.stubGlobal("localStorage", fakeStorage({}));
    const answer = { access_token: "abc", role: "user" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(fakeResponse(200, answer)));

    await expect(login("a@b.com", "password1", true)).rejects.toThrow(
      "This account is not an admin. Please use the User log in.",
    );
    expect(localStorage.getItem("token")).toBeNull();
  });
});

describe("admin calls", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage({ token: "abc", role: "admin" }));
  });

  it("createEvent sends the event to the events address with the saved token", async () => {
    const event = { code: "EV-1", name: "Rock Night", seats: 50 };
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(201, { id: 9, ...event }));
    vi.stubGlobal("fetch", fetchMock);

    await createEvent(event);

    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toMatch(/\/api\/events$/);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual(event);
    expect(options.headers.Authorization).toBe("Bearer abc");
  });

  it("updateEvent sends the changes to that event with PUT", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, { id: 9 }));
    vi.stubGlobal("fetch", fetchMock);

    await updateEvent(9, { name: "New name" });

    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toContain("/api/events/9");
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body)).toEqual({ name: "New name" });
  });

  it("deleteEvent sends DELETE for that event", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, {}));
    vi.stubGlobal("fetch", fetchMock);

    await deleteEvent(9);

    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toContain("/api/events/9");
    expect(options.method).toBe("DELETE");
    expect(options.headers.Authorization).toBe("Bearer abc");
  });

  it("deleteEvent throws the plain message when the backend refuses", async () => {
    const refused = fakeResponse(409, { detail: "This event has bookings and cannot be deleted." });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(refused));

    await expect(deleteEvent(9)).rejects.toThrow("This event has bookings and cannot be deleted.");
  });

  it("addSeats sends the number of seats to the add-seats address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(200, { id: 9 }));
    vi.stubGlobal("fetch", fetchMock);

    await addSeats(9, 25);

    const [address, options] = fetchMock.mock.calls[0];
    expect(address).toContain("/api/events/9/add-seats");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ seats: 25 });
  });
});
