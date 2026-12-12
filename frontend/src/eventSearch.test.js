import { describe, expect, it } from "vitest";
import { buildSearchQuery, endOfDay, startOfDay } from "./eventSearch.js";

// The tests pretend the visitor is in India (UTC+5:30), so they give the same answer on any computer.
process.env.TZ = "Asia/Kolkata";

describe("startOfDay and endOfDay", () => {
  it("start of a day is midnight in the visitor's timezone", () => {
    expect(startOfDay("2026-12-20")).toBe("2026-12-19T18:30:00.000Z");
  });

  it("end of a day is the last moment of that day in the visitor's timezone", () => {
    expect(endOfDay("2026-12-20")).toBe("2026-12-20T18:29:59.999Z");
  });

  it("give nothing when no date is picked", () => {
    expect(startOfDay("")).toBeUndefined();
    expect(endOfDay("")).toBeUndefined();
  });
});

describe("buildSearchQuery", () => {
  it("is empty when nothing is filled in", () => {
    expect(buildSearchQuery({})).toBe("");
  });

  it("skips blank boxes and trims spaces", () => {
    const query = new URLSearchParams(buildSearchQuery({ name: "  rock night ", venue: "   ", category: null }));

    expect(query.get("name")).toBe("rock night");
    expect(query.has("venue")).toBe(false);
    expect(query.has("category")).toBe(false);
  });

  it("keeps a minimum price of 0", () => {
    const query = new URLSearchParams(buildSearchQuery({ minPrice: "0", maxPrice: "" }));

    expect(query.get("min_price")).toBe("0");
    expect(query.has("max_price")).toBe(false);
  });

  it("turns all the boxes into the names the backend expects", () => {
    const query = new URLSearchParams(
      buildSearchQuery({
        name: "rock",
        venue: "stadium",
        category: "concert",
        minPrice: "100",
        maxPrice: "2000",
        dateFrom: "2026-12-20",
        dateTo: "2026-12-21",
      })
    );

    expect(query.get("name")).toBe("rock");
    expect(query.get("venue")).toBe("stadium");
    expect(query.get("category")).toBe("concert");
    expect(query.get("min_price")).toBe("100");
    expect(query.get("max_price")).toBe("2000");
    expect(query.get("date_from")).toBe("2026-12-19T18:30:00.000Z");
    expect(query.get("date_to")).toBe("2026-12-21T18:29:59.999Z");
  });

  it("starts with a question mark when there is something to send", () => {
    expect(buildSearchQuery({ name: "rock" })).toBe("?name=rock");
  });
});
