import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addSeats, deleteEvent, isLoggedIn } from "./api.js";
import { formatEventTime, formatPrice } from "./eventFormat.js";

const BUTTON = "rounded-full px-5 py-2 transition disabled:cursor-not-allowed disabled:opacity-50";
const OUTLINE = `${BUTTON} border border-gray-300 hover:bg-gray-100`;

/** One event for the admin: its details, and the Edit, Add seats and Delete buttons. */
export default function AdminEventCard({ event, onEdit, onChanged }) {
  const navigate = useNavigate();
  // What is open on the card: nothing, the Add seats box, or the Are you sure question.
  const [open, setOpen] = useState(null);
  const [seatsText, setSeatsText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  function show(what) {
    setOpen(what);
    setError("");
  }

  // Runs one admin action, with the same error rules as the other cards.
  async function run(action, doneMessage) {
    setSending(true);
    setError("");
    try {
      await action();
      setOpen(null);
      setSeatsText("");
      onChanged(doneMessage);
    } catch (failure) {
      // api.js has already removed the token when the login expired.
      if (!isLoggedIn()) {
        navigate("/login", { state: { message: failure.message } });
        return;
      }
      setError(failure.message);
    } finally {
      setSending(false);
    }
  }

  function handleAddSeats() {
    const seats = seatsText.trim() === "" ? undefined : Number(seatsText);
    return run(() => addSeats(event.id, seats), `Added ${seats} seats to ${event.name}.`);
  }

  return (
    <li className="rounded-2xl bg-white p-5 text-gray-800 shadow-lg">
      <h3 className="text-lg font-semibold">{event.name}</h3>
      <p className="text-sm text-gray-500">
        {event.code} - {event.venue} - {event.category}
      </p>
      <p className="mt-2 text-sm">{formatEventTime(event.starts_at)}</p>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-lg font-semibold">{formatPrice(event.price)}</span>
        <span className="text-sm text-gray-500">{event.seats_available} seats available</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => onEdit(event)} className={OUTLINE}>
          Edit
        </button>
        <button type="button" onClick={() => show("seats")} className={OUTLINE}>
          Add seats
        </button>
        <button type="button" onClick={() => show("delete")} className={`${BUTTON} border border-cherry text-cherry hover:bg-red-50`}>
          Delete
        </button>
      </div>

      {open === "seats" && (
        <div className="mt-4 rounded-lg bg-gray-50 p-3">
          <label className="block text-sm">
            Seats to add
            <input
              type="number"
              min="1"
              value={seatsText}
              onChange={(e) => setSeatsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={handleAddSeats}
              className={`${BUTTON} bg-cherry text-white hover:shadow-lg`}
            >
              {sending ? "Please wait..." : "Add seats"}
            </button>
            <button type="button" disabled={sending} onClick={() => setOpen(null)} className={OUTLINE}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {open === "delete" && (
        <div className="mt-4 rounded-lg bg-gray-50 p-3">
          <p className="text-sm">Are you sure you want to delete this event?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={() => run(() => deleteEvent(event.id), "Event deleted.")}
              className={`${BUTTON} bg-cherry text-white hover:shadow-lg`}
            >
              {sending ? "Deleting..." : "Yes, delete event"}
            </button>
            <button type="button" disabled={sending} onClick={() => setOpen(null)} className={OUTLINE}>
              No, keep it
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-center text-sm text-red-800">
          {error}
        </p>
      )}
    </li>
  );
}
