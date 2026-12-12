import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createEvent, isLoggedIn, updateEvent } from "./api.js";
import { eventPayload, eventToForm, newEventPayload, timezoneName } from "./adminEvent.js";

const INPUT = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2";
const EMPTY = { code: "", name: "", venue: "", category: "concert", startsAt: "", price: "", seats: "" };
const CATEGORIES = [
  { id: "concert", label: "Concert" },
  { id: "conference", label: "Conference" },
  { id: "sports", label: "Sports" },
  { id: "theatre", label: "Theatre" },
];

/** The form to add an event, or to edit one when an event is given. */
export default function AdminEventForm({ event, onDone, onCancel }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(event ? eventToForm(event) : EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  function change(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      if (event) {
        await updateEvent(event.id, eventPayload(form));
        onDone("Event updated.");
      } else {
        await createEvent(newEventPayload(form));
        onDone("Event added.");
      }
    } catch (failure) {
      // api.js has already removed the token when the login expired.
      if (!isLoggedIn()) {
        navigate("/login", { state: { message: failure.message } });
        return;
      }
      setError(failure.message);
      setSending(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mx-auto mt-6 max-w-2xl rounded-2xl bg-white p-6 text-gray-800 shadow-lg"
    >
      <h2 className="text-xl font-semibold">{event ? "Edit event" : "Add event"}</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          Event code
          <input className={INPUT} value={form.code} onChange={change("code")} />
        </label>
        <label className="block">
          Name
          <input className={INPUT} value={form.name} onChange={change("name")} />
        </label>
        <label className="block">
          Venue
          <input className={INPUT} value={form.venue} onChange={change("venue")} />
        </label>
        <label className="block">
          Category
          <select className={INPUT} value={form.category} onChange={change("category")}>
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Date and time
          <span className="block text-sm text-gray-500">The time is in your timezone: {timezoneName()}</span>
          <input type="datetime-local" className={INPUT} value={form.startsAt} onChange={change("startsAt")} />
        </label>
        <label className="block">
          Price in rupees (0 means free)
          <input type="number" min="0" className={INPUT} value={form.price} onChange={change("price")} />
        </label>
        {!event && (
          <label className="block">
            Seats
            <input type="number" min="1" className={INPUT} value={form.seats} onChange={change("seats")} />
          </label>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          disabled={sending}
          className="rounded-full bg-cherry px-6 py-2 text-white transition hover:shadow-lg disabled:opacity-60"
        >
          {sending ? "Please wait..." : event ? "Save changes" : "Add event"}
        </button>
        <button
          type="button"
          disabled={sending}
          onClick={onCancel}
          className="rounded-full border border-gray-300 px-6 py-2 transition hover:bg-gray-100 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
