import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { getMyBookings, isLoggedIn, logout } from "./api.js";
import BookingCard from "./BookingCard.jsx";
import Decorations from "./Decorations.jsx";
import NavBar from "./NavBar.jsx";

/** The My Bookings page: the logged-in user's bookings, newest first. */
export default function BookingsPage() {
  const navigate = useNavigate();
  // null means "still loading".
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoggedIn()) return;
    let ignore = false;

    getMyBookings()
      .then((data) => {
        // Newest booking first, whatever order the backend sends.
        const newestFirst = [...data].sort((a, b) => new Date(b.booked_at) - new Date(a.booked_at));
        if (!ignore) setBookings(newestFirst);
      })
      .catch((failure) => {
        if (ignore) return;
        // api.js has already removed the token when the login expired.
        if (!isLoggedIn()) {
          navigate("/login", { state: { message: failure.message } });
          return;
        }
        setError(failure.message);
      });

    return () => {
      ignore = true;
    };
  }, [navigate]);

  if (!isLoggedIn()) return <Navigate to="/" replace />;

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  let content;
  if (error) {
    content = (
      <p role="alert" className="mx-auto mt-10 max-w-xl rounded-lg bg-red-50 p-3 text-center text-red-800">
        {error}
      </p>
    );
  } else if (bookings === null) {
    content = <p className="mt-10 text-center">Loading your bookings...</p>;
  } else if (bookings.length === 0) {
    content = (
      <div className="mt-10 text-center">
        <p>You have no bookings yet.</p>
        <Link
          to="/events"
          className="mt-4 inline-block rounded-full bg-white px-8 py-3 font-semibold text-gray-800 transition hover:shadow-xl"
        >
          Upcoming events
        </Link>
      </div>
    );
  } else {
    content = (
      <ul className="mx-auto mt-6 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {bookings.map((booking) => (
          <BookingCard key={booking.id} booking={booking} />
        ))}
      </ul>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-16">
      <Decorations />
      <NavBar onLogout={handleLogout} />
      <main className="relative mx-auto max-w-6xl">
        <h1 className="pt-10 text-center text-3xl font-bold">My Bookings</h1>
        {content}
      </main>
    </div>
  );
}
