const UNEXPECTED = "Something went wrong. Please try again.";

// Friendly text for the fields a person can type wrongly.
const FIELD_MESSAGES = {
  email: "Please enter a valid email address.",
  password:
    "Please check your password. It must have at least 8 characters and not be too long.",
};

/** Turn the "detail" of a backend error into words a normal person understands. */
export function errorMessage(detail) {
  // Our own backend errors are already plain sentences.
  if (typeof detail === "string") return detail;
  // Badly formed input comes back as a list; the last part of "loc" names the field.
  const field = Array.isArray(detail) ? detail[0]?.loc?.at(-1) : undefined;
  return FIELD_MESSAGES[field] ?? UNEXPECTED;
}
