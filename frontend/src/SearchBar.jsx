import { useState } from "react";

const EMPTY = { name: "", venue: "", minPrice: "", maxPrice: "", dateFrom: "", dateTo: "" };
const INPUT = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2";

/** The search boxes. What is typed is only sent when the person presses Search. */
export default function SearchBar({ onSearch, onClear }) {
  const [draft, setDraft] = useState(EMPTY);

  function change(field) {
    return (event) => setDraft({ ...draft, [field]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(draft);
  }

  function handleClear() {
    setDraft(EMPTY);
    onClear();
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mx-auto mt-6 grid max-w-6xl gap-4 rounded-2xl bg-white p-5 text-gray-800 shadow-lg sm:grid-cols-2 lg:grid-cols-3"
    >
      <label className="block">
        Name
        <input className={INPUT} value={draft.name} onChange={change("name")} />
      </label>
      <label className="block">
        Venue
        <input className={INPUT} value={draft.venue} onChange={change("venue")} />
      </label>
      <label className="block">
        Minimum price
        <input type="number" min="0" className={INPUT} value={draft.minPrice} onChange={change("minPrice")} />
      </label>
      <label className="block">
        Maximum price
        <input type="number" min="0" className={INPUT} value={draft.maxPrice} onChange={change("maxPrice")} />
      </label>
      <label className="block">
        From date
        <input type="date" className={INPUT} value={draft.dateFrom} onChange={change("dateFrom")} />
      </label>
      <label className="block">
        To date
        <input type="date" className={INPUT} value={draft.dateTo} onChange={change("dateTo")} />
      </label>

      <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
        <button className="rounded-full bg-cherry px-6 py-2 text-white transition hover:shadow-lg">
          Search
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="rounded-full border border-gray-300 px-6 py-2 transition hover:bg-gray-100"
        >
          Clear filters
        </button>
      </div>
    </form>
  );
}
