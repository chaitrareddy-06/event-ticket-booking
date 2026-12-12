import { Link } from "react-router-dom";
import Decorations from "./Decorations.jsx";
import Doodles from "./Doodles.jsx";

const BUTTON = "rounded-full px-8 py-3 text-lg transition hover:-translate-y-0.5 hover:shadow-lg";

/** What a visitor sees before logging in. */
export default function Welcome() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 text-center">
      <Decorations />
      <Doodles />

      <h1 className="brand relative text-[clamp(4rem,17vw,12rem)] leading-none [text-shadow:0_6px_0_rgb(0_0_0/0.2)]">
        EventWave
      </h1>
      <p className="relative mt-4 text-xl sm:text-2xl">Every Experience. One Destination.</p>

      <nav className="relative mt-10 flex gap-4">
        <Link to="/login" className={`${BUTTON} border border-white hover:bg-white/15`}>
          Log in
        </Link>
        <Link to="/signup" className={`${BUTTON} bg-white text-cherry`}>
          Sign up
        </Link>
      </nav>
    </div>
  );
}
