# Specification: Event Ticket Booking System

## 1. Purpose
Users browse upcoming events and book tickets. Admins manage events and seats.
The backend enforces all business rules; the frontend only displays and sends requests.

## 2. Users
- **User**: registers, logs in, searches events, books tickets, views and cancels own bookings.
- **Admin**: everything a user can do, plus create/update/delete events and add seats.

## 3. Tech choices
- Backend: Python, FastAPI, SQLite (file-based), SQLAlchemy, pytest
- Auth: JWT (60 min expiry), passwords hashed with bcrypt
- Frontend: React (Vite), Tailwind CSS

## 4. Data
**User**: id, email (unique), password_hash, role (`user` or `admin`)
**Event**: id, code (unique), name, venue, category, starts_at (UTC), price (whole rupees), seats_available
**Booking**: id, user_id, event_id, tickets, total_price, booked_at, status (`confirmed` or `cancelled`)

Categories allowed: `concert`, `conference`, `sports`, `theatre`.

## 5. API
All endpoints except register and login need a valid token (missing/invalid token = 401).
Admin-only endpoints return 403 for normal users.

| Method | Path | Who | Success |
|---|---|---|---|
| POST | /api/auth/register | anyone | 201 |
| POST | /api/auth/login | anyone | 200 + token |
| POST | /api/events | admin | 201 |
| GET | /api/events | logged in | 200 (upcoming only) |
| GET | /api/events/search | logged in | 200 (upcoming only) |
| PUT | /api/events/{id} | admin | 200 |
| DELETE | /api/events/{id} | admin | 204 |
| POST | /api/events/{id}/book | logged in | 201 |
| POST | /api/events/{id}/add-seats | admin | 200 |
| GET | /api/bookings/me | logged in | 200 |
| POST | /api/bookings/{id}/cancel | owner only | 200 |

Search filters (all optional, can be combined): `name`, `venue` (case-insensitive partial match),
`category` (exact), `date_from`, `date_to`, `min_price`, `max_price` (inclusive).
If `min_price > max_price` or `date_from > date_to`: 400.

## 6. Business rules

### Auth
- Register always creates a normal user. A `role` sent in the request is ignored.
- First admin is created by a seed script using values from `.env`.
- Duplicate email: 409. Password shorter than 8 characters: 422.
- Wrong email or password: 401 (same message for both).

### Events
- Event code is trimmed and stored in uppercase. Codes must be unique (409 on create or update).
  Updating an event with its own code is not a conflict.
- An event cannot be created or updated with a date/time in the past (400).
- PUT changes details only (code, name, venue, category, starts_at, price). It never changes seats.
- Seats change only through booking, cancelling, and add-seats.
- add-seats: `seats` must be a whole number of at least 1 (422).
- Delete: rejected with 409 if the event has any bookings. Unknown id: 404.

### Booking
- `tickets` must be a whole number of at least 1. These are all invalid (422):
  0, negative, 2.5, "2", null, missing, true.
- `tickets` greater than seats available: 409. Seats do not change on any failed request.
- Event that has already started (starts_at <= now): 400.
- Seat decrease is done in one atomic database update
  (`seats_available = seats_available - n WHERE seats_available >= n`)
  inside the same transaction that creates the booking, so two people can never take the same seat.
- Booking stores total_price = event price at that moment x tickets. Later price changes do not affect it.
- Same user can book the same event more than once (separate bookings).

### Cancellation
- Booking not found: 404.
- Not the owner (even an admin): 403.
- Event already started: 400.
- Already cancelled: 409.
- Success: status becomes `cancelled`, tickets go back to seats_available, in one transaction.

## 7. Frontend behaviour
- Pages: Register, Login, Events (search and filters), My Bookings, Admin (events and seats).
- Each event card has a ticket stepper (a minus button, the number and a plus button) and a Book button. The stepper starts at 1 and cannot go below 1 or above the seats available.
- Under the stepper the card shows the live total (the price times the tickets), written like the price on the card, so Free when the total is 0.
- If the event is sold out, the stepper is hidden, Book is disabled and the card says Sold out. If the event has already started, the stepper is hidden, Book is disabled and the card says: This event has already started.
- While a booking is being sent, Book is disabled, so a double click cannot book twice.
- After a successful booking, the card shows a green message with the number of tickets, the total and the seats left (for example: Booked 2 tickets. Total: ₹3,000. 18 seats left. Or: Booked 1 ticket. Total: Free. 1 seat left.), the stepper goes back to 1, and the seats left on the card are updated.
- If a booking fails, the plain message from the backend (for example: Not enough seats available) shows in red on that card, and nothing else changes.
- If the login has expired while booking, the same rule as for the events list applies: the log in page with the message Please log in again.
- On the logged-in pages the top bar has a My Bookings button at the top right, next to Log out. It opens the My Bookings page (built after booking).
- Cancel button: shown only for confirmed bookings of events that have not started.
- The My Bookings page has its own address (/bookings). Someone who is not logged in and opens it is shown the welcome page.
- The page lists the logged-in user's bookings, newest first, one card for each. A card shows the event name, the venue, the event time, the number of tickets, the total price, the date and time of the booking, and the status (Confirmed or Cancelled).
- While the bookings load, the page says Loading your bookings... If the user has no bookings, it says You have no bookings yet. and has a button to the events page. If loading fails, the plain message shows in red.
- Pressing Cancel does not cancel at once. The card asks: Are you sure you want to cancel this booking? with two buttons, one to cancel it and one to keep it.
- While the cancel is being sent, the buttons are disabled. After it works, the card stays in the list with the status Cancelled, the Cancel button disappears, and a green message says how many tickets were returned (for example: Booking cancelled. 2 tickets returned. Or: Booking cancelled. 1 ticket returned.).
- If a cancel fails, the plain message from the backend shows in red on that card and nothing else changes. If the login has expired, the same rule as for the events list applies: the log in page with the message Please log in again.
- Every API error is shown to the user as a clear message.

## 8. Out of scope (deliberately)
Waitlist, payments, pagination, refresh tokens, email verification, seat maps, Docker.
These are listed as future improvements in the README.
## Registration details

- Emails are not case-sensitive: they are saved in lowercase, so a duplicate in different capitals returns 409.
- Password must be at least 8 characters and at most 72 bytes (bcrypt limit), otherwise 422.
- The register form shows the password rule before the user types.
- Login returns access_token, token_type and the user role.

## Event input details

- Ticket price is a whole number, 0 or more (0 means free), otherwise 422.
- Code, name and venue cannot be blank or only spaces, otherwise 422.
- A new event needs at least 1 seat, otherwise 422.

## Future improvement (not built)

- Seat types such as VIP: each event would have tiers with their own price and seat count, and a booking would pick one tier. Left out because the assignment defines one price and one seat count per event.

## Event time and timezone

- The API only accepts an event time that includes a timezone (for example Z or +05:30). Without one it returns 422 with a message saying the timezone is missing.
- The admin form shows which timezone is being used before the time is picked, and adds it automatically.
- Users never see only a status code; the frontend shows a plain-language message.

## Listing and editing events

- The event list shows upcoming events only, soonest first.
- An event that has already started cannot be edited (400). This stops a finished event from being moved into the future.
- PUT sends all event details except seats. A seat count sent with PUT is ignored.

## Search date range
- date_from and date_to are a full date and time with a timezone, for example 2027-01-15T00:00:00+05:30. Both ends are included.
- A value without a timezone is rejected with 422.
- The search page will let the user pick plain dates and will add the start or end of that day and the user's timezone automatically.
- Trade-off: the values are long to type by hand, but no timezone is hardcoded in the backend.

## Booking, cancel and add-seats

- Cancel is one atomic update: the status changes to cancelled only if it is still
  confirmed. Seats are returned only when that update succeeds, in the same
  transaction. A second request, even at the same moment, gets 409.
- An event that has any booking, including a cancelled one, cannot be deleted (409).
  This keeps booking history complete.
- Seats cannot be added to an event that has already started (400).
- My Bookings returns the booking id, event id, event name, venue, start time,
  tickets, total price, booking time and status, newest booking first.

## Future improvements (booking, not built)

- Hide (soft delete) an event whose bookings are all cancelled.
- Event end time, a closed status and a grace window for walk-in bookings.

## Error messages for people

- Every error has a plain-language message that a normal person can understand and act on.
  The status code is for programs only. The frontend shows the message and never the code.
- Cancel messages:
  - Booking missing (404): We could not find this booking. Please check your bookings list and try again.
  - Someone else's booking (403): You can only cancel your own bookings.
  - Event started (400): This event has already started, so the booking can no longer be cancelled.
  - Already cancelled (409): This booking is already cancelled.

## Add seats

- POST /api/events/:id/add-seats with { "seats": 50 }. Admin only, success returns 200 with the updated event.
- Seats must be a whole number of at least 1, otherwise 422. Seats are added with one
  update, so two admins adding at the same moment both count.
- Messages:
  - Event missing (404): Event not found
  - Event started (400): This event has already started, so seats can no longer be added.


## Seed script (admin and demo data)

- Run from the backend folder with `python -m app.seed`. It is never run automatically.
- The first admin comes from `.env`: `ADMIN_EMAIL` and `ADMIN_PASSWORD`. If either is missing, the script stops with a plain message and creates nothing.
- The admin email is saved in lowercase. The password follows the same rules as registration (at least 8 characters, at most 72 bytes).
- Running the script twice is safe. If the email is already registered, the script only makes sure that account has the admin role and does not change its password.
- The script also adds 6 demo events across all 4 categories (some free, one with very few seats). Their dates are counted from today, so they are never in the past. An event whose code already exists is skipped, so nothing is added twice.
- Tests never use the demo data.

## Frontend design and decisions (EventWave)

### Name and look
- The app is called EventWave. Tagline: "Every Experience. One Destination."
- Background is a vibrant cherry red (#D2042D), chosen after seeing the first soft version in the browser. The name and the main headline on red are white and bold. All other text is normal size and weight, so the page does not look messy.
- Elegant string lights and small paper flags hang in the top corners only. They stay subtle.
- Event cards use a light surface, so the small text is easy to read.
- Light theme only. No dark mode (future improvement).

### Pictures and motion
- Four event pictures, one per category (the PDF categories, unchanged): concert, conference, sports, theatre. Theatre also covers stand-up comedy.
- The pictures were generated with ChatGPT from my own prompts, so the README says so and no photographer credit is needed.
- A card or button lights up or lifts when the cursor is on it. Cards and pictures fade in as the person scrolls.
- Motion is switched off for people who turned on "reduce motion" on their device.

### Technology and structure
- A frontend folder at the repo root: Vite + React in JavaScript (not TypeScript), Tailwind CSS, React Router for the pages.
- One small api file makes every call to the backend. The backend address comes from the VITE_API_URL setting (default http://127.0.0.1:8000).
- The backend allows the React dev server through CORS for both http://localhost:5173 and http://127.0.0.1:5173.

### Login on the frontend
- The token is kept in localStorage, so the person stays logged in when the page is refreshed. Trade-off: a script running on the page could read it. This is accepted for this project and explained in docs/decisions.md.
- When the token has expired (any "Please log in again" answer), the app clears the token and sends the person to the Login page with that plain message.
- The Admin page can only be reached by logging in with the Admin choice, so normal users never see an admin link. The backend still enforces admin rights.
- The log in page has two choices at the top, User and Admin. User is chosen at first. The Admin choice has no sign up link, because admins are made by the seed script.
- Logging in with the User choice works as before and opens the home page, even for an admin account.
- Logging in with the Admin choice opens the Admin page (/admin). If the account is not an admin, the person is not logged in and sees: This account is not an admin. Please use the User log in.
- The Admin page is only for a logged-in admin. Someone who is not logged in is shown the welcome page, and a logged-in normal user is sent to the home page. Its top bar has the EventWave name, which leads to the Admin page, and a Log out button.
- The Admin page has an Add event button and lists the upcoming events. Each event has three buttons: Edit, Add seats and Delete.
- Add event and Edit open a form on the same page, above the list. The form has the event code, name, venue, category, date and time, and price. Only Add event also has the seats. Edit starts with the current values. The form shows the timezone before the time is picked, as said above.
- Add seats opens a small box on that event with a number (at least 1) and a button. After it works, the seats shown for that event go up.
- Delete asks: Are you sure you want to delete this event? with two buttons, one to delete it and one to keep it. If the backend refuses (for example because the event has bookings), its plain message shows in red.
- After an add, an edit, a delete or added seats, a green message says what was done and the list shows the new data. If something fails, the plain message from the backend shows in red and nothing else changes. If the login has expired, the log in page opens with the message Please log in again.

### Messages, dates and money
- The app shows only the plain message from an error, never a status code.
- The error detail can be a plain text (our own errors) or a list (badly formed input). The app checks the input itself before sending and turns technical messages into friendly text.
- The register form shows the password rule before the person types (at least 8 characters, at most 72 bytes).
- Search uses plain date pickers. The app adds start of day or end of day and the person's own timezone.
- The admin event form says which timezone is used before the time is picked and adds it automatically.
- Prices are shown in rupees. A price of 0 is shown as "Free".
- Book is disabled when an event is sold out or has started, and says why. Cancel is shown only for confirmed bookings of events that have not started. My Bookings shows both statuses.

### Frontend tests (small and meaningful)
- Vitest and React Testing Library, only for the key logic: the ticket stepper and live total, turning technical errors into plain words, the date and timezone conversion, Book disabled when sold out or started, Cancel only when allowed.
- No test for every component (time versus coverage trade-off). Frontend tests are reported in a separate section of the test report.

## Sign up and Log in messages

- Rule shown under the password box: "At least 8 characters, at most 72. Emojis and some symbols count as more than one."
- Email typed wrongly: "Please enter a valid email address."
- Password too short or too long: "Please check your password. It must have at least 8 characters and not be too long."
- Website cannot reach the backend: "We could not reach EventWave. Please check your connection and try again."
- Anything unexpected: "Something went wrong. Please try again."
- Messages the backend already words plainly are shown unchanged.
- After sign up, the person is logged in automatically and sent to the home page.
- Visitors see a welcome page (big name, drawings, log in, sign up). Category cards and events appear only after log in.
- After log in, the home page shows the four category cards and a button called Upcoming events. The events and the search are on a separate events page.
- If the login has expired (the backend answers 401 while a token is saved), the website clears the token and goes to the log in page with the message: Please log in again.
- Events show the price in rupees with the rupee sign, and the word Free when the price is 0.
- Events show the date and time in the visitor's own timezone, with the timezone name (for example: Sun 20 Dec 2026, 7:00 PM IST).
- When there are no upcoming events to show, the page says: There are no upcoming events here yet.
- The Please log in again message travels with the page change to the log in page, so it shows once and is gone after a refresh.
- The events page has boxes for Name and Venue, a minimum and maximum price, and a From date and To date, besides the category buttons. All of them work together.
- Dates are picked with plain date pickers. From means the start of that day and To means the end of that day, in the visitor's own timezone.
- If a search finds nothing, the page says: No events match your search.
- A Clear filters button empties all the boxes and shows all categories again.
- If the minimum price is more than the maximum, or the From date is after the To date, the page shows the plain message from the backend.
- The search area is one slim row with the Name box, the Venue box, a Search button and a Clear filters button, placed above the Upcoming events list and right under its heading.
- The minimum and maximum price and the From and To dates are hidden at first. A More filters button shows them, and pressing it again hides them.
- Hiding the price and date boxes does not empty them. What was typed stays there, and Search still uses it.
- Clicking a category card opens the events page with that category chosen. The Upcoming events button opens the events page with All chosen.
- The events page has its own address, and the chosen category is part of it, so a refresh keeps the category.
- At the top of the events page is a row of small buttons: All, Concert, Conference, Sports, Theatre. The chosen one looks highlighted. Choosing one shows only that category, and All shows every category.
- The events page keeps the slim search row and the events list, and the EventWave name in the top bar leads back to the home page.
- Someone who is not logged in and opens the events page address is shown the welcome page.
