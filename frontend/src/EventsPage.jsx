import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { isLoggedIn, logout } from "./api.js";
import Decorations from "./Decorations.jsx";
import EventList from "./EventList.jsx";
import NavBar from "./NavBar.jsx";
import SearchBar from "./SearchBar.jsx";

// id null means all categories. The ids are the ones the backend uses.
const CATEGORY_BUTTONS = [
  { id: null, label: "All" },
  { id: "concert", label: "Concert" },
  { id: "conference", label: "Conference" },
  { id: "sports", label: "Sports" },
  { id: "theatre", label: "Theatre" },
];

// One shared empty search, so the list does not reload when nothing has changed.
const NO_FILTERS = {};

/** The events page: category buttons, the slim search row and the upcoming events. */
export default function EventsPage() {
  const navigate = useNavigate();
  // The chosen category lives in the web address (?category=sports), so a refresh keeps it.
  const [searchParams, setSearchParams] = useSearchParams();
  // The search boxes, as they were when Search was pressed.
  const [filters, setFilters] = useState(NO_FILTERS);

  if (!isLoggedIn()) return <Navigate to="/" replace />;

  // An unknown value in the address is treated as All.
  const wanted = searchParams.get("category");
  const category = CATEGORY_BUTTONS.some((button) => button.id === wanted) ? wanted : null;

  function chooseCategory(id) {
    setSearchParams(id ? { category: id } : {});
  }

  // Clear filters empties the boxes and shows all categories again.
  function clearFilters() {
    setFilters(NO_FILTERS);
    setSearchParams({});
  }

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-16">
      <Decorations />
      <NavBar onLogout={handleLogout} />

      <main className="relative mx-auto max-w-6xl">
        <h1 className="pt-10 text-center text-3xl font-bold">Upcoming events</h1>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {CATEGORY_BUTTONS.map((button) => (
            <button
              key={button.label}
              type="button"
              aria-pressed={category === button.id}
              onClick={() => chooseCategory(button.id)}
              className={`rounded-full px-5 py-2 transition ${
                category === button.id ? "bg-white text-gray-800" : "border border-white hover:bg-white/15"
              }`}
            >
              {button.label}
            </button>
          ))}
        </div>

        <SearchBar onSearch={setFilters} onClear={clearFilters} />
        <EventList category={category} filters={filters} />
      </main>
    </div>
  );
}
