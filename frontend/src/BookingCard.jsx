import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { cancelBooking, isLoggedIn } from "./api.js";
import { canCancel, cancelledMessage } from "./booking.js";
import { formatEventTime, formatPrice } from "./eventFormat.js";

const BUTTON = "rounded-full px-5 py-2 transition disabled:cursor-not-allowed disabled:opacity-50";

/** One booking: its details, its status, and the Cancel button with an Are you sure question. */
export default function BookingCard({ booking }) {
  const navigate = useNavigate();
  // The card keeps its own status, so it can show Cancelled right after a cancel.
  const [status, setStatus] = useState(booking.status);
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const cancellable = canCancel({ ...booking, status });

  async function handleCancel() {
    setSending(true);
    setError("");
    try {
      await cancelBooking(booking.id);
      setStatus("cancelled");
      setSuccess(cancelledMessage(booking.tickets));
    } catch (failure) {
      // api.js has already removed the token when the login expired.
      if (!isLoggedIn()) {
        navigate("/login", { state: { message: failure.message } });
        return;
      }
      setError(failure.message);
    } finally {
      setSending(false);
      setAsking(false);
    }
  }

  return (
    <li className="rounded-2xl bg-white p-5 text-gray-800 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{booking.event_name}</h3>
          <p className="text-sm text-gray-500">{booking.venue}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${
            status === "confirmed" ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
          }`}
        >
          {status === "confirmed" ? "Confirmed" : "Cancelled"}
        </span>
      </div>

      <p className="mt-2 text-sm">{formatEventTime(booking.starts_at)}</p>
      <div className="mt-3 flex items-center justify-between">
        <span>
          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
        </span>
        <span className="text-lg font-semibold">{formatPrice(booking.total_price)}</span>
      </div>
      <p className="mt-1 text-sm text-gray-500">Booked on {formatEventTime(booking.booked_at)}</p>

      {cancellable && !asking && (
        <button
          type="button"
          onClick={() => setAsking(true)}
          className={`${BUTTON} mt-4 border border-cherry text-cherry hover:bg-red-50`}
        >
          Cancel
        </button>
      )}

      {cancellable && asking && (
        <div className="mt-4 rounded-lg bg-gray-50 p-3">
          <p className="text-sm">Are you sure you want to cancel this booking?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={handleCancel}
              className={`${BUTTON} bg-cherry text-white hover:shadow-lg`}
            >
              {sending ? "Cancelling..." : "Yes, cancel booking"}
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => setAsking(false)}
              className={`${BUTTON} border border-gray-300 hover:bg-gray-100`}
            >
              No, keep it
            </button>
          </div>
        </div>
      )}

      {success && (
        <p role="status" className="mt-3 rounded-lg bg-green-50 p-2 text-center text-sm text-green-800">
          {success}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-center text-sm text-red-800">
          {error}
        </p>
      )}
    </li>
  );
}
