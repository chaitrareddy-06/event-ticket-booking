import { beforeEach, describe, expect, it, vi } from "vitest";
import { bookTickets, getEvents } from "./api.js";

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
