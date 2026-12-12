import { useState } from "react";
import { isLoggedIn, logout } from "./api.js";
import Decorations from "./Decorations.jsx";
import EventList from "./EventList.jsx";
import Reveal from "./Reveal.jsx";
import SearchBar from "./SearchBar.jsx";
import Welcome from "./Welcome.jsx";

const CATEGORIES = [
  { id: "concert", title: "Concerts", line: "Live music under the lights." },
  { id: "conference", title: "Conferences", line: "Learn from people who have done it." },
  { id: "sports", title: "Sports", line: "Feel the stadium roar." },
  { id: "theatre", title: "Theatre & Comedy", line: "Stage shows and big laughs." },
];

// One shared empty search, so the list does not reload when nothing has changed.
const NO_FILTERS = {};

export default function Home() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);
  // null means all categories.
  const [category, setCategory] = useState(null);
  // The search boxes, as they were when Search was pressed.
  const [filters, setFilters] = useState(NO_FILTERS);

  if (!loggedIn) return <Welcome />;

  function handleLogout() {
    logout();
    setLoggedIn(false);
  }

  // Clicking the chosen card again shows all events.
  function toggleCategory(id) {
    setCategory(category === id ? null : id);
  }

  // Clear filters empties the boxes and shows all categories again.
  function clearFilters() {
    setFilters(NO_FILTERS);
    setCategory(null);
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-16">
      <Decorations />

      <nav className="relative mx-auto flex max-w-6xl items-center justify-between pt-24">
        <span className="brand text-3xl">Sandadi</span>
        <button
          onClick={handleLogout}
          className="rounded-full border border-white px-6 py-2 transition hover:bg-white/15"
        >
          Log out
        </button>
      </nav>

      <h1 className="py-10 text-center text-3xl font-bold">What are you in the mood for?</h1>

      <main className="relative mx-auto max-w-6xl">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((item) => (
            <Reveal key={item.id}>
              <button
                type="button"
                aria-pressed={category === item.id}
                onClick={() => toggleCategory(item.id)}
                className={`group block h-full w-full overflow-hidden rounded-2xl bg-white text-left text-gray-800 shadow-lg transition duration-300 hover:-translate-y-2 hover:shadow-2xl ${
                  category === item.id ? "ring-4 ring-white" : ""
                }`}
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
              </button>
            </Reveal>
          ))}
        </div>

        <h2 className="mt-14 text-center text-2xl font-bold">Upcoming events</h2>
        <SearchBar onSearch={setFilters} onClear={clearFilters} />
        <EventList category={category} filters={filters} />
      </main>
    </div>
  );
}
