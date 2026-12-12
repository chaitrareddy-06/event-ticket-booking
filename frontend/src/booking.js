import { formatPrice, hasStarted, isSoldOut } from "./eventFormat.js";

// Small rules for booking tickets on an event card.

// The plus button: one more ticket, but never more than the seats available.
export function increaseTickets(current, seatsAvailable) {
  return Math.min(current + 1, seatsAvailable);
}

// The minus button: one ticket less, but never below 1.
export function decreaseTickets(current) {
  return Math.max(current - 1, 1);
}

// The price of one ticket times the number of tickets, in whole rupees.
export function totalPrice(price, tickets) {
  return price * tickets;
}

// Why Book is disabled, or null when booking is possible.
// Sold out is checked first, so a sold out event that has started says Sold out.
export function bookingBlockedReason(event, now = new Date()) {
  if (isSoldOut(event)) return "Sold out";
  if (hasStarted(event, now)) return "This event has already started";
  return null;
}

// The green message after a booking. Example: Booked 2 tickets. Total: Rs 3,000. 18 seats left.
export function bookedMessage(tickets, total, seatsLeft) {
  const ticketWord = tickets === 1 ? "ticket" : "tickets";
  const seatWord = seatsLeft === 1 ? "seat" : "seats";
  return `Booked ${tickets} ${ticketWord}. Total: ${formatPrice(total)}. ${seatsLeft} ${seatWord} left.`;
}

// Cancel is allowed only for a confirmed booking of an event that has not started.
// An event that starts exactly now counts as started.
export function canCancel(booking, now = new Date()) {
  return booking.status === "confirmed" && !hasStarted(booking, now);
}

// The green message after a cancel. Example: Booking cancelled. 2 tickets returned.
export function cancelledMessage(tickets) {
  const ticketWord = tickets === 1 ? "ticket" : "tickets";
  return `Booking cancelled. ${tickets} ${ticketWord} returned.`;
}
