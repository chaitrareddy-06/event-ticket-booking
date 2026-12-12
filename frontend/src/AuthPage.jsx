import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { login, register } from "./api.js";
import Decorations from "./Decorations.jsx";

const INPUT = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2";

/** One page for both forms, because they only differ in a few words. */
export default function AuthPage({ isSignUp }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const location = useLocation();
  // A message can come with the page change, for example: Please log in again.
  const [error, setError] = useState(location.state?.message ?? "");

  useEffect(() => {
    // Remove the message from the browser history, so a refresh does not show it again.
    if (location.state?.message) navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [busy, setBusy] = useState(false);
  const title = isSignUp ? "Sign up" : "Log in";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isSignUp) await register(email, password);
      await login(email, password);
      navigate("/");
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pt-28">
      <Decorations />
      <Link to="/" className="brand block text-center text-5xl">
        Sandadi
      </Link>

      {/* noValidate: we show our own plain messages instead of the browser's. */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="relative mx-auto mt-8 max-w-sm space-y-4 rounded-2xl bg-white p-6 text-gray-800 shadow-2xl"
      >
        <h1 className="text-2xl font-semibold">{title}</h1>

        <label className="block">
          Email
          <input
            type="email"
            autoComplete="email"
            className={INPUT}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label className="block">
          Password
          <input
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className={INPUT}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {isSignUp && (
          <p className="text-sm text-gray-500">
            At least 8 characters, at most 72. Emojis and some symbols count as more than one.
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          className="w-full rounded-full bg-cherry py-2 text-white transition hover:shadow-lg disabled:opacity-60"
        >
          {busy ? "Please wait..." : title}
        </button>

        <p className="text-center text-sm">
          {isSignUp ? "Already have an account? " : "New here? "}
          <Link to={isSignUp ? "/login" : "/signup"} className="text-cherry underline">
            {isSignUp ? "Log in" : "Sign up"}
          </Link>
        </p>
      </form>
    </div>
  );
}

