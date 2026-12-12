import { useState } from "react";
import { Link } from "react-router-dom";
import { isLoggedIn, logout } from "./api.js";
import Decorations from "./Decorations.jsx";
import NavBar from "./NavBar.jsx";
import Reveal from "./Reveal.jsx";
import Welcome from "./Welcome.jsx";

const CATEGORIES = [
  { id: "concert", title: "Concerts", line: "Live music under the lights." },
  { id: "conference", title: "Conferences", line: "Learn from people who have done it." },
  { id: "sports", title: "Sports", line: "Feel the stadium roar." },
  { id: "theatre", title: "Theatre & Comedy", line: "Stage shows and big laughs." },
];

/** Visitors see the welcome page. After log in, the four category cards and a button to all events. */
export default function Home() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);

  if (!loggedIn) return <Welcome />;

  function handleLogout() {
    logout();
    setLoggedIn(false);
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-16">
      <Decorations />
      <NavBar onLogout={handleLogout} />

      <h1 className="py-10 text-center text-3xl font-bold">What are you in the mood for?</h1>

      <main className="relative mx-auto max-w-6xl">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((item) => (
            <Reveal key={item.id}>
              {/* A card opens the events page with this category chosen. */}
              <Link
                to={`/events?category=${item.id}`}
                className="group block h-full w-full overflow-hidden rounded-2xl bg-white text-left text-gray-800 shadow-lg transition duration-300 hover:-translate-y-2 hover:shadow-2xl"
              >
                <span className="block h-48 overflow-hidden">
                  <img
                    src={`/images/${item.id}.jpg`}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                </span>
                <span className="block p-4">
                  <span className="block text-lg font-semibold">{item.title}</span>
                  <span className="block text-sm">{item.line}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/events"
            className="inline-block rounded-full bg-white px-8 py-3 text-lg font-semibold text-gray-800 transition hover:shadow-xl"
          >
            Upcoming events
          </Link>
        </div>
      </main>
    </div>
  );
}
