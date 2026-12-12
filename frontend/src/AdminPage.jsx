import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { getEvents, isAdmin, isLoggedIn, logout } from "./api.js";
import AdminEventCard from "./AdminEventCard.jsx";
import AdminEventForm from "./AdminEventForm.jsx";
import Decorations from "./Decorations.jsx";
import NavBar from "./NavBar.jsx";

/** The Admin page: add, edit and delete events, and add seats. Only for a logged-in admin. */
export default function AdminPage() {
  const navigate = useNavigate();
  // null means "still loading".
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // null: no form. { event: null }: the Add event form. { event }: the Edit form for that event.
  const [form, setForm] = useState(null);
  // Counting up makes the list load again.
  const [reloads, setReloads] = useState(0);
  const allowed = isLoggedIn() && isAdmin();

  useEffect(() => {
    if (!allowed) return;
    let ignore = false;

    getEvents()
      .then((data) => {
        if (ignore) return;
        setEvents(data);
        setError("");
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
  }, [allowed, navigate, reloads]);

  // Not logged in: the welcome page. A normal user: the home page. Both are at "/".
  if (!allowed) return <Navigate to="/" replace />;

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  // After an add, an edit, a delete or added seats: show what was done and load the list again.
  function handleChanged(message) {
    setSuccess(message);
    setForm(null);
    setReloads(reloads + 1);
  }

  function openForm(event) {
    setSuccess("");
    setForm({ event });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  let list;
  if (error) {
    list = (
      <p role="alert" className="mx-auto mt-10 max-w-xl rounded-lg bg-red-50 p-3 text-center text-red-800">
        {error}
      </p>
    );
  } else if (events === null) {
    list = <p className="mt-10 text-center">Loading events...</p>;
  } else if (events.length === 0) {
    list = <p className="mt-10 text-center">There are no upcoming events yet.</p>;
  } else {
    list = (
      <ul className="mx-auto mt-6 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <AdminEventCard
            key={event.id}
            event={event}
            onEdit={openForm}
            onChanged={handleChanged}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-16">
      <Decorations />
      <NavBar admin onLogout={handleLogout} />
      <main className="relative mx-auto max-w-6xl">
        <h1 className="pt-10 text-center text-3xl font-bold">Admin</h1>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => openForm(null)}
            className="rounded-full bg-white px-8 py-3 font-semibold text-gray-800 transition hover:shadow-xl"
          >
            Add event
          </button>
        </div>

        {success && (
          <p role="status" className="mx-auto mt-4 max-w-xl rounded-lg bg-green-50 p-2 text-center text-green-800">
            {success}
          </p>
        )}

        {form && (
          <AdminEventForm
            key={form.event?.id ?? "new"}
            event={form.event}
            onDone={handleChanged}
            onCancel={() => setForm(null)}
          />
        )}

        {list}
      </main>
    </div>
  );
}
