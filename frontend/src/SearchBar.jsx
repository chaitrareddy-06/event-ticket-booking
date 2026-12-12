import { useState } from "react";

const EMPTY = { name: "", venue: "", minPrice: "", maxPrice: "", dateFrom: "", dateTo: "" };
const INPUT = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2";
const OUTLINE_BUTTON = "rounded-full border border-gray-300 px-5 py-2 transition hover:bg-gray-100";

/**
 * The search area: one slim row (Name, Venue, buttons).
 * Price and date boxes are hidden until More filters is pressed.
 * What is typed is only sent when the person presses Search.
 */
export default function SearchBar({ onSearch, onClear }) {
  const [draft, setDraft] = useState(EMPTY);
  const [showMore, setShowMore] = useState(false);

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
      className="mx-auto mt-4 max-w-6xl rounded-2xl bg-white p-4 text-gray-800 shadow-lg"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1">
          Name
          <input className={INPUT} value={draft.name} onChange={change("name")} />
        </label>
        <label className="block flex-1">
          Venue
          <input className={INPUT} value={draft.venue} onChange={change("venue")} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="rounded-full bg-cherry px-6 py-2 text-white transition hover:shadow-lg">
            Search
          </button>
          <button
            type="button"
            aria-expanded={showMore}
            onClick={() => setShowMore(!showMore)}
            className={OUTLINE_BUTTON}
          >
            More filters
          </button>
          <button type="button" onClick={handleClear} className={OUTLINE_BUTTON}>
            Clear filters
          </button>
        </div>
      </div>

      {/* Hiding these boxes keeps what was typed in them, because the text lives in draft. */}
      {showMore && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        </div>
      )}
    </form>
  );
}
