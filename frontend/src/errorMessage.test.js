import { expect, test } from "vitest";
import { errorMessage } from "./errorMessage.js";

const UNEXPECTED = "Something went wrong. Please try again.";

// The backend describes badly formed input as a list, naming the wrong field in "loc".
const invalid = (field) => [{ loc: ["body", field], msg: "technical text" }];

test("shows the backend's plain message unchanged", () => {
  expect(errorMessage("Email is already registered")).toBe("Email is already registered");
});

test("explains a wrongly typed email", () => {
  expect(errorMessage(invalid("email"))).toBe("Please enter a valid email address.");
});

test("explains a password that is too short or too long", () => {
  expect(errorMessage(invalid("password"))).toBe(
    "Please check your password. It must have at least 8 characters and not be too long."
  );
});

test("never shows technical text for other fields", () => {
  expect(errorMessage(invalid("something_else"))).toBe(UNEXPECTED);
});

test("copes with a reply that has no message", () => {
  expect(errorMessage(undefined)).toBe(UNEXPECTED);
});
