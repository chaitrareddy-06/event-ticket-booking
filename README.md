# EventWave - Event Ticket Booking System

EventWave is a full-stack event ticket booking app, built for the Incubyte "TDD Kata: Event Ticket Booking System". People can sign up, find events, book tickets and cancel bookings. Admins can add, edit and delete events and add seats.

- **Backend:** Python, FastAPI, SQLite (a real database file), JWT log in.
- **Frontend:** React, Vite, Tailwind CSS (a single-page app).
- **Tests:** 120 backend tests (97% coverage) and 64 frontend tests, all passing.
- **Method:** test-driven development. The git history shows the Red (`test:`) and Green (`feat:`) steps as separate commits. The Refactor step was mostly skipped while I built, and I added two `refactor:` commits at the end (see How this was built).

## Live demo

- Website: https://event-ticket-booking-ecru.vercel.app
- API documentation: https://eventwave-api.onrender.com/docs

Both run on free plans (Vercel for the website, Render for the backend). The backend sleeps when nobody uses it, so the first load can take about a minute. The live database is a local file that is cleared when the backend restarts: the demo events come back, but new accounts and bookings are lost.

## What it does

- **Sign up and log in** with email and password. The log in page has two choices, User and Admin.
- **Home page** with four category cards (Concerts, Conferences, Sports, Theatre and Comedy) and an Upcoming events button.
- **Events page** with category buttons and a search row (name, venue, and under More filters: price range and date range). Dates and times are shown in your own timezone.
- **Book tickets** on each event card with a ticket stepper and a live total. Book is disabled when the event is sold out or has started, and the card says why.
- **My Bookings** page with every booking (newest first) and a Cancel button, with an "Are you sure?" question, on bookings that can still be cancelled.
- **Admin page** (admin log in only): add, edit and delete events, and add seats. The form shows which timezone the time is in.
- **Plain-language errors:** the website never shows a raw status code.

## Screenshots

| | |
|---|---|
| Welcome page | Log in with User and Admin choices |
| ![Welcome](docs/screenshots/01-welcome.png) | ![Log in choices](docs/screenshots/02-login-choices.png) |
| Home page | Events page |
| ![Home](docs/screenshots/03-home.png) | ![Events](docs/screenshots/04-events.png) |
| After booking | My Bookings |
| ![Booking success](docs/screenshots/05-booking-success.png) | ![My Bookings](docs/screenshots/06-my-bookings.png) |
| Admin page | Admin add event form |
| ![Admin page](docs/screenshots/07-admin-page.png) | ![Admin form](docs/screenshots/08-admin-form.png) |

On a phone-sized window:

![Events page on a narrow window](docs/screenshots/09-narrow-events.png)

## Run it on your computer

You need Python 3.12 and a recent version of Node.js. The commands below are for Windows PowerShell. On macOS or Linux, activate the virtual environment with `source .venv/bin/activate` and use `cp` instead of `copy`.

### 1. Backend

    cd backend
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    copy .env.example .env

Open `backend\.env` and set your own values:

- `SECRET_KEY`: any long random text. It signs the log in tokens.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the first admin account (the password needs 8 to 72 characters).

Then create the admin and the demo events, and start the server:

    python -m app.seed
    uvicorn app.main:app --reload

The backend runs at http://127.0.0.1:8000. FastAPI's own API page is at http://127.0.0.1:8000/docs. The seed script is never run automatically, and running it twice is safe.

### 2. Frontend

Open a second PowerShell window:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173. The website talks to http://127.0.0.1:8000 unless you set `VITE_API_URL`.

- To try it as a **user**: press Sign up, make an account, and log in.
- To try the **admin** side: on the log in page choose **Admin** and use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env`.

## Run the tests

Backend (with the virtual environment active):

    cd backend
    python -m pytest
    python -m pytest --cov=app --cov-report=term-missing

Frontend:

    cd frontend
    npm test

## Test report

| Part | Result |
|---|---|
| Backend (pytest) | 120 passed, 97% coverage (511 statements, 17 not covered) |
| Frontend (Vitest) | 64 passed in 6 files |

The full output is saved in [docs/test-report-backend.txt](docs/test-report-backend.txt) and [docs/test-report-frontend.txt](docs/test-report-frontend.txt).

- The backend tests cover every rule in the assignment: unique event codes, ticket count rules, no booking of past events, the stored price at booking time, and the cancel rules. The lines not covered are the start-up code in `database.py` and `main.py`, and the command-line part of `seed.py`.
- The frontend tests cover the key logic: the stepper and the total, why Book is disabled, who can cancel, turning errors into plain words, date and timezone conversion, the search query, the admin form conversion, and every call to the backend.
- The pages and the styling are **not** test-driven. This was my own decision, to spend the time on the rules. The pages only use the tested rules.

## API

| Method | Address | Who | What |
|---|---|---|---|
| POST | /api/auth/register | anyone | Make an account |
| POST | /api/auth/login | anyone | Log in, returns the token and the role |
| GET | /api/events | logged in | Upcoming events |
| GET | /api/events/search | logged in | Search by name, venue, category, date range, price range |
| POST | /api/events | admin | Add an event |
| PUT | /api/events/{id} | admin | Change the details of an event (not its seats) |
| DELETE | /api/events/{id} | admin | Delete an event (refused if it has bookings) |
| POST | /api/events/{id}/add-seats | admin | Add seats |
| POST | /api/events/{id}/book | logged in | Book tickets, for example `{ "tickets": 2 }` |
| GET | /api/bookings/me | logged in | My bookings, newest first |
| POST | /api/bookings/{id}/cancel | owner only | Cancel a booking |

## Project layout

    backend/
      app/        FastAPI code (routes, services, models, schemas, seed script)
      tests/      pytest tests
    frontend/
      src/        React pages and small tested helper files (booking.js, adminEvent.js, ...)
    docs/
      spec.md                  the rules, written before the code
      decisions.md             design choices and trade-offs
      screenshots/             pictures used in this README
      test-report-*.txt        saved test output
    prompts/                   the AI chat history (see My AI Usage)

## How this was built

I worked in this order every time: decide, write the rule in `docs/spec.md` (`docs:` commit), write failing tests (`test:` commit, Red), write the code that makes them pass (`feat:` commit, Green), then tidy up. The first three steps (spec, failing tests, code) were followed every time and show in the commit history. The tidy-up (Refactor) step was mostly skipped while I was building. When I checked my history against the assignment I saw there were no `refactor:` commits, so at the end I added two: one moves the repeated already-started check in the backend into one helper (`ensure_not_started`), and one moves the repeated expired-login redirect in the frontend into one helper (`redirectIfLoginExpired`). Their proof is that the existing tests still passed (117 backend, 64 frontend), not a new Red step. So the Refactor step appears only in those two commits. Every commit where an AI helped ends with a `Co-authored-by` line.

The design choices and their trade-offs are in [docs/decisions.md](docs/decisions.md).

## My AI Usage

### Which AI tools I used

- **Claude** (Anthropic, in the claude.ai chat). I used it for almost everything in the code and the documents, over many chat sessions.
- **ChatGPT** only for pictures: the four category pictures on the home page. I also made a picture for the welcome page that I did not use.

### How I used them

- **Planning and rules:** I described what I wanted, and Claude explained the options with their trade-offs. I chose each one myself, for example the slim search row with a More filters button, the home page and the separate events page, a green message on the card after booking, and the User and Admin choices on the log in page. Claude then wrote my choices into `docs/spec.md`, and filled small gaps that I had not decided. I could change those.
- **Tests and code:** Claude wrote the failing tests and then the code to make them pass. Claude gave me small PowerShell blocks to create or change the files, and I ran each one myself, pasted the output back, and only committed when the result was what was expected.
- **Pages:** Claude wrote the React pages and the styling. I looked at each one in the browser.
- **Commits:** every AI-assisted commit has a `Co-authored-by: Claude` line, and the middle line of each message says what I really did.
- **What I did myself:** I chose the idea, the name (EventWave), the layout and every design decision. I ran every command and every test, took the screenshots, and tried the pages in the browser.

### Mistakes the AI made, and what I did

I kept these on purpose, because they show why I run the tests and paste the output every time:

- The AI wrote the sentence saying I did a refactor step every time, and it was not true: the history had no `refactor:` commits. I found this when I checked the history against the assignment. The first script that tried to add the refactor changed nothing, and I saw it because git said there was nothing to commit. We then ran a stricter script that prints what it changed.
- Claude wrote a test with the wrong weekday (20 December 2026 is a Sunday). The test failed, I pasted the failure, and Claude fixed the test and the example in the spec.
- Claude's first booking spec block skipped silently, because its "safe to run twice" check matched an older line. I pasted the output, we saw that nothing was committed, and nothing wrong was saved.
- Claude counted the frontend tests wrongly (29 instead of 41) and the commit `feat: add the booking rules and the bookTickets call (29 passed)` carries that wrong number. I did not rewrite the pushed commit, and the later commits have the right numbers.
- Claude expected the timezone name `Asia/Kolkata` in one test, but my computer says `Asia/Calcutta` (the same timezone). The test failed, and it now accepts both names.

### What I did not check

- I looked at the pages in the browser and told Claude that everything worked, but I did not report every single check one by one.
- I did not try the expired log in redirect in the browser. The rule itself is tested in `api.test.js`.
- I did not run my own test of an account with no bookings.

### Reflection

AI made me much faster. It explained my options in simple words, wrote a lot of code, and caught gaps in my rules before I wrote the code. What I learned is that the AI can be confidently wrong in small ways (a weekday, a timezone name, a count), so the tests and the real output are what I trust, not the AI's word. Writing the rule first, then the failing test, then the code kept me in control, and it made me able to explain every file. I am ready to talk through any part of it.

### The chat history

The AI chat history is in the `prompts/` folder. It lists every session I used for this assessment, as public share links, exactly as the tools saved them.

## Future improvements

- Seat types such as VIP, with their own price and seat count.
- Hiding (soft deleting) an event whose bookings are all cancelled.
- An event end time, a closed status and a grace time for walk-in bookings.
- A waitlist, payments, pagination, refresh tokens, email verification and seat maps.
- Keeping the log in token in a httpOnly cookie, which is safer than localStorage.
- Tests for the pages themselves (React Testing Library), and Docker.
