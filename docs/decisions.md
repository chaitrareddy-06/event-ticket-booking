# Design decisions and trade-offs

Each entry says what was decided, why, and what it costs. The full rules are in `docs/spec.md`.

## Backend

### Seats change in one atomic database update
- Booking lowers the seats with one update, `seats_available = seats_available - n WHERE seats_available >= n`, inside the same transaction that creates the booking.
- Why: two people can never take the same seat, even at the same moment.
- Trade-off: the loser of a race gets a plain "not enough seats" answer (409) and has to try again.

### Cancelling is also one atomic update
- The status becomes `cancelled` only if it is still `confirmed`, and the seats go back in the same transaction.
- Why: a second cancel request, even at the same moment, gets 409 and the seats are never returned twice.

### The price is stored at booking time
- A booking stores `total_price` = the price at that moment x the tickets. Later price changes do not touch old bookings.

### An event with any booking cannot be deleted
- Delete returns 409 if the event has any booking, even a cancelled one.
- Why: it keeps the booking history complete.
- Trade-off: an admin cannot remove an old event. Hiding an event whose bookings are all cancelled (soft delete) is a future improvement.

### Event times always carry a timezone
- The API only accepts a time with a timezone (for example `Z` or `+05:30`). Without one it answers 422 with a plain message. Times are sent back in UTC.
- Why: no timezone is hardcoded in the backend, so it works for any visitor.
- Trade-off: typing such values by hand is long, so the frontend adds the timezone itself (see below).

### Errors are written for people
- Every error has a plain-language message. The status code is for programs only, and the frontend never shows it.

### Rules on who can do what
- Admins are made only by the seed script, from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. The register schema has no role field, so a role sent by a client is ignored.
- Nobody can cancel someone else's booking, not even an admin (403).
- `PUT` changes the details only and never the seats. Seats change only through booking, cancelling and add-seats.
- A started event cannot be edited, and seats cannot be added to it. Otherwise a finished event could be moved into the future.

### Small details
- Event codes are trimmed and saved in uppercase, so `ev-1` and `EV-1` are the same code.
- Emails are saved in lowercase. Passwords must be 8 to 72 bytes, because bcrypt only uses the first 72.
- The ticket count must be a real whole number. `2.5`, `"2"` and `true` are all refused.
- The seed script is never run automatically, and running it twice is safe. The demo events are counted from today, so they are never in the past. Tests never use the demo data.
- Left out on purpose: waitlist, payments, pagination, refresh tokens, email verification, seat maps and Docker.

## Frontend

### Tests first only for the key logic
- Tested first: the ticket stepper limits, the total, why Book is disabled, who can cancel, turning errors into plain words, the date and timezone conversion, the search query, the admin form conversion and every call to the backend.
- The pages and the styling are not test-driven. This was my own decision, to spend the time on the rules that matter. The pages only use the tested rules.

### Two log in choices, User and Admin
- The log in page has User and Admin. Admin opens a separate Admin page at `/admin` and has no sign up link. A normal account is refused with a plain message.
- Why: normal users never see anything about admins.
- The saved role only decides what the screens show. The backend checks the role on every admin call, so editing the saved role would only show a screen that then gets 403 errors.

### The token is kept in localStorage
- Why: it is simple, and a refresh keeps you logged in.
- Trade-off: a script injected into the page could read it. A httpOnly cookie would be safer, but it needs more backend work. If the backend refuses the token, the login is cleared and the person goes to the log in page with "Please log in again."

### Times follow the person
- Events show the time in the visitor's own timezone, with the timezone name.
- The search date pickers mean the start and the end of that day in the visitor's timezone.
- The admin form shows the timezone before the time is picked and sends an exact UTC time.

### Home page and events page are separate
- The home page has the four category cards and an Upcoming events button. The events page has the category buttons, the search row and the list.
- The chosen category is part of the web address (`/events?category=sports`), so a refresh keeps it and Back works. An unknown category is treated as All.

### Search
- Two boxes, Name and Venue, because the backend needs both to match when both are given.
- The search runs only when Search is pressed. Price and date boxes sit behind a More filters button, and what was typed stays there when they are hidden.

### Booking on the card
- The stepper starts at 1 and stays between 1 and the seats available. Book is disabled while a booking is being sent, so a double click cannot book twice.
- The backend's booking answer does not say how many seats are left, so the card subtracts the tickets from the seats it showed before. Trade-off: if someone else books at the same moment, the number can be a little off until the list is loaded again.
- A blank price or seats box in the admin form is sent as nothing, not as 0, so the backend gives its own message instead of quietly making a free event.

### Asking before something cannot be undone
- Cancelling a booking and deleting an event both ask "Are you sure?" with two buttons first.

### Prices
- Prices are whole rupees, shown with the rupee sign and grouped the Indian way. A price of 0 shows as Free.
