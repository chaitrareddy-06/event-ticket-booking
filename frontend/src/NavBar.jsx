import { Link } from "react-router-dom";

/**
 * The top bar of the logged-in pages. The EventWave name leads home, or to the Admin page for an admin.
 * An admin has no My Bookings button, only Log out.
 */
export default function NavBar({ onLogout, admin = false }) {
  return (
    <nav className="relative mx-auto flex max-w-6xl items-center justify-between pt-24">
      <Link to={admin ? "/admin" : "/"} className="brand text-3xl">EventWave</Link>
      <div className="flex items-center gap-3">
        {!admin && (
          <Link
            to="/bookings"
            className="rounded-full border border-white px-6 py-2 transition hover:bg-white/15"
          >
            My Bookings
          </Link>
        )}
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
