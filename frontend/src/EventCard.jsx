import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { bookTickets, isLoggedIn } from "./api.js";
import {
  bookedMessage,
  bookingBlockedReason,
  decreaseTickets,
  increaseTickets,
  totalPrice,
} from "./booking.js";
import { formatEventTime, formatPrice, isSoldOut } from "./eventFormat.js";

// Under 6 seats left, the card says how many are left.
const FEW_LEFT = 5;
const STEP_BUTTON =
  "h-9 w-9 rounded-full border border-gray-300 text-lg transition hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent";

function seatsText(event) {
  if (isSoldOut(event)) return "Sold out";
  if (event.seats_available <= FEW_LEFT) return `Only ${event.seats_available} left!`;
  return `${event.seats_available} seats left`;
}

/** One event: its details, and the stepper and Book button to book tickets for it. */
export default function EventCard({ event }) {
  const navigate = useNavigate();
  // The card keeps its own seat count, so it can show the new number right after a booking.
  const [seats, setSeats] = useState(event.seats_available);
  const [tickets, setTickets] = useState(1);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const current = { ...event, seats_available: seats };
  const blockedReason = bookingBlockedReason(current);

  async function handleBook() {
    setSending(true);
    setSuccess("");
    setError("");
    try {
      const booking = await bookTickets(event.id, tickets);
      // The backend does not send the seats left, so we subtract what was booked.
      const seatsLeft = seats - booking.tickets;
      setSeats(seatsLeft);
      setTickets(1);
      setSuccess(bookedMessage(booking.tickets, booking.total_price, seatsLeft));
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

  return (
    <li className="rounded-2xl bg-white p-5 text-gray-800 shadow-lg">
      <h3 className="text-lg font-semibold">{event.name}</h3>
      <p className="text-sm text-gray-500">{event.venue}</p>
      <p className="mt-2 text-sm">{formatEventTime(event.starts_at)}</p>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-lg font-semibold">{formatPrice(event.price)}</span>
        <span className="text-sm text-gray-500">{seatsText(current)}</span>
      </div>

      <div className="mt-4 border-t border-gray-200 pt-4">
        {blockedReason ? (
          <p className="text-sm font-medium text-gray-500">{blockedReason}</p>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={`Fewer tickets for ${event.name}`}
                disabled={tickets <= 1}
                onClick={() => setTickets(decreaseTickets(tickets))}
                className={STEP_BUTTON}
              >
                -
              </button>
              <span className="w-6 text-center font-semibold">{tickets}</span>
              <button
                type="button"
                aria-label={`More tickets for ${event.name}`}
                disabled={tickets >= seats}
                onClick={() => setTickets(increaseTickets(tickets, seats))}
                className={STEP_BUTTON}
              >
                +
              </button>
            </div>
            <span className="text-sm">Total: {formatPrice(totalPrice(event.price, tickets))}</span>
          </div>
        )}

        <button
          type="button"
          disabled={blockedReason !== null || sending}
          onClick={handleBook}
          className="mt-4 w-full rounded-full bg-cherry px-6 py-2 text-white transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "Booking..." : "Book"}
        </button>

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
      </div>
    </li>
  );
}
