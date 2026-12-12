import { useState } from "react";
import { Link } from "react-router-dom";
import { isLoggedIn, logout } from "./api.js";
import Decorations from "./Decorations.jsx";
import Reveal from "./Reveal.jsx";

const CATEGORIES = [
  { id: "concert", title: "Concerts", line: "Live music under the lights." },
  { id: "conference", title: "Conferences", line: "Learn from people who have done it." },
  { id: "sports", title: "Sports", line: "Feel the stadium roar." },
  { id: "theatre", title: "Theatre & Comedy", line: "Stage shows and big laughs." },
];

const BUTTON = "rounded-full px-6 py-2 transition hover:-translate-y-0.5 hover:shadow-lg";

export default function Home() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);

  function handleLogout() {
    logout();
    setLoggedIn(false);
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-16">
      <Decorations />

      <nav className="relative flex justify-center gap-3 pt-24 sm:pt-6">
        {loggedIn ? (
          <button onClick={handleLogout} className={`${BUTTON} border border-white hover:bg-white/15`}>
            Log out
          </button>
        ) : (
          <>
            <Link to="/login" className={`${BUTTON} border border-white hover:bg-white/15`}>
              Log in
            </Link>
            <Link to="/signup" className={`${BUTTON} bg-white text-cherry`}>
              Sign up
            </Link>
          </>
        )}
      </nav>

      <header className="py-16 text-center">
        <h1 className="text-6xl font-bold sm:text-8xl">Sandadi</h1>
        <p className="mt-4 text-xl">Every Experience. One Destination.</p>
        {loggedIn && <p className="mt-4">You are logged in.</p>}
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category) => (
          <Reveal key={category.id}>
            <article className="group h-full overflow-hidden rounded-2xl bg-white text-gray-800 shadow-lg transition duration-300 hover:-translate-y-2 hover:shadow-2xl">
              <div className="h-48 overflow-hidden">
                <img
                  src={`/images/${category.id}.jpg`}
                  alt={category.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
              </div>
              <div className="p-4">
                <h2 className="text-lg font-semibold">{category.title}</h2>
                <p className="text-sm">{category.line}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </main>
    </div>
  );
}
