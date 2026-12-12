import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getEvents, isLoggedIn } from "./api.js";
import EventCard from "./EventCard.jsx";
import { buildSearchQuery } from "./eventSearch.js";

/** Upcoming events that match the category and the search boxes. */
export default function EventList({ category, filters }) {
  const navigate = useNavigate();
  // null means "still loading".
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // If the search changes while a request is running, the old answer is ignored.
    let ignore = false;
    setEvents(null);
    setError("");

    getEvents({ ...filters, category })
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
  }, [category, filters, navigate]);

  if (error) {
    return (
      <p role="alert" className="mx-auto mt-10 max-w-xl rounded-lg bg-red-50 p-3 text-center text-red-800">
        {error}
      </p>
    );
  }
  if (events === null) return <p className="mt-10 text-center">Loading events...</p>;
  if (events.length === 0) {
    // With nothing chosen, there are simply no events. Otherwise the search found nothing.
    const isSearching = buildSearchQuery({ ...filters, category }) !== "";
    return (
      <p className="mt-10 text-center">
        {isSearching ? "No events match your search." : "There are no upcoming events here yet."}
      </p>
    );
  }

  return (
    <ul className="mx-auto mt-6 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </ul>
  );
}
