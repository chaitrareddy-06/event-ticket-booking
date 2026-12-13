import { isLoggedIn } from "./api.js";

/**
 * Call this when a request to the backend failed.
 * api.js removes the saved token when the login has expired, so no token means expired:
 * the person is sent to the log in page with the message, and true is returned.
 * Otherwise nothing happens and false is returned, so the caller shows the error itself.
 */
export function redirectIfLoginExpired(failure, navigate) {
  if (isLoggedIn()) return false;
  navigate("/login", { state: { message: failure.message } });
  return true;
}
