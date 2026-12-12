import { useState } from "react";
import { isLoggedIn, logout } from "./api.js";
import Decorations from "./Decorations.jsx";
import Reveal from "./Reveal.jsx";
import Welcome from "./Welcome.jsx";

const CATEGORIES = [
  { id: "concert", title: "Concerts", line: "Live music under the lights." },
  { id: "conference", title: "Conferences", line: "Learn from people who have done it." },
  { id: "sports", title: "Sports", line: "Feel the stadium roar." },
  { id: "theatre", title: "Theatre & Comedy", line: "Stage shows and big laughs." },
];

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
