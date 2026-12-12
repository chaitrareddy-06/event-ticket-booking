import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getEvents, isLoggedIn } from "./api.js";
import { formatEventTime, formatPrice, isSoldOut } from "./eventFormat.js";

// Under 6 seats left, the card says how many are left.
const FEW_LEFT = 5;

function seatsText(event) {
  if (isSoldOut(event)) return "Sold out";
  if (event.seats_available <= FEW_LEFT) return `Only ${event.seats_available} left!`;
  return `${event.seats_available} seats left`;
}

/** Upcoming events, all of them or only one category. */
export default function EventList({ category }) {
  const navigate = useNavigate();
  // null means "still loading".
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // If the category changes while a request is running, the old answer is ignored.
    let ignore = false;
    setEvents(null);
    setError("");

    getEvents({ category })
      .then((data) => {
        if (!ignore) setEvents(data);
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
  }, [category, navigate]);

  if (error) {
    return (
      <p role="alert" className="mx-auto mt-10 max-w-xl rounded-lg bg-red-50 p-3 text-center text-red-800">
        {error}
      </p>
    );
  }
  if (events === null) return <p className="mt-10 text-center">Loading events...</p>;
  if (events.length === 0) {
    return <p className="mt-10 text-center">There are no upcoming events here yet.</p>;
  }

  return (
    <ul className="mx-auto mt-6 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id} className="rounded-2xl bg-white p-5 text-gray-800 shadow-lg">
          <h3 className="text-lg font-semibold">{event.name}</h3>
          <p className="text-sm text-gray-500">{event.venue}</p>
          <p className="mt-2 text-sm">{formatEventTime(event.starts_at)}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-lg font-semibold">{formatPrice(event.price)}</span>
            <span className="text-sm text-gray-500">{seatsText(event)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
