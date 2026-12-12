const SHAPES = {
  balloon: (
    <>
      <ellipse cx="30" cy="22" rx="18" ry="21" fill="#ffd166" />
      <path d="M30 43 q-8 8 0 16" stroke="white" fill="none" />
    </>
  ),
  ticket: (
    <>
      <rect y="14" width="60" height="32" rx="5" fill="white" />
      <path d="M42 16 V44" stroke="#D2042D" strokeWidth="2" strokeDasharray="4 3" />
      <path d="M21 21 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#ffd166" />
    </>
  ),
  music: (
    <g fill="white">
      <circle cx="14" cy="46" r="9" />
      <circle cx="44" cy="40" r="9" />
      <path d="M20 46 V12 L53 6 V40 H50 V16 L23 21 V46z" />
    </g>
  ),
  mic: (
    <>
      <rect x="20" y="4" width="20" height="30" rx="10" fill="#8ecae6" />
      <path d="M14 26 a16 16 0 0 0 32 0 M30 42 V54 M20 56 H40" stroke="white" strokeWidth="4" fill="none" />
    </>
  ),
  ball: (
    <>
      <circle cx="30" cy="30" r="24" fill="white" />
      <path d="M30 19 l11 8 -4 13 H23 l-4 -13z" fill="#9e0322" />
      <path d="M30 19 V6 M41 27 l12 -4 M37 40 l8 11 M23 40 l-8 11 M19 27 L7 23" stroke="#9e0322" strokeWidth="2" />
    </>
  ),
  mask: (
    <>
      <path d="M8 8 H52 V30 C52 60 8 60 8 30z" fill="#ffd166" />
      <path d="M16 22 q5 -6 10 0 M34 22 q5 -6 10 0 M18 36 q12 14 24 0" stroke="#9e0322" strokeWidth="3" fill="none" />
    </>
  ),
  star: <path d="M30 6 l6 17 18 1 -14 11 5 18 -15 -10 -15 10 5 -18 -14 -11 18 -1z" fill="#ffd166" />,
};

// Where each drawing sits. They stay near the edges, so the name stays clear.
// "max-sm:hidden" leaves out the extra ones on phones.
const DOODLES = [
  ["balloon", "left-[6%] top-[24%] w-16 sm:w-24"],
  ["balloon", "right-[8%] top-[30%] w-12 sm:w-20"],
  ["ticket", "left-[10%] bottom-[10%] w-20 sm:w-28 -rotate-12"],
  ["music", "right-[10%] bottom-[14%] w-12 sm:w-20"],
  ["mic", "left-[20%] top-[52%] w-16 -rotate-12 max-sm:hidden"],
  ["ball", "right-[21%] top-[56%] w-16 max-sm:hidden"],
  ["mask", "left-[33%] bottom-[6%] w-16 rotate-6"],
  ["ticket", "right-[30%] top-[13%] w-20 rotate-12 max-sm:hidden"],
  ["star", "left-[27%] top-[18%] w-8"],
  ["star", "right-[33%] bottom-[9%] w-10"],
  ["star", "right-[5%] top-[60%] w-6 max-sm:hidden"],
];

/** Small festive drawings around the welcome page. Only decoration. */
export default function Doodles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {DOODLES.map(([shape, place], index) => (
        <div key={index} className={`absolute ${place}`}>
          {/* Different delays, so they do not all move together. */}
          <svg className="float w-full" viewBox="0 0 60 60" style={{ animationDelay: `-${index * 0.7}s` }}>
            {SHAPES[shape]}
          </svg>
        </div>
      ))}
    </div>
  );
}
