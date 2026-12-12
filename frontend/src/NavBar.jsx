import { Link } from "react-router-dom";

/** The top bar of the logged-in pages: the Sandadi name leads home, then My Bookings and Log out. */
export default function NavBar({ onLogout }) {
  return (
    <nav className="relative mx-auto flex max-w-6xl items-center justify-between pt-24">
      <Link to="/" className="brand text-3xl">Sandadi</Link>
      <div className="flex items-center gap-3">
        <Link
          to="/bookings"
          className="rounded-full border border-white px-6 py-2 transition hover:bg-white/15"
        >
          My Bookings
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-full border border-white px-6 py-2 transition hover:bg-white/15"
        >
          Log out
        </button>
      </div>
    </nav>
  );
}
