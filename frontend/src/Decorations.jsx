const BULBS = [[22, 91], [70, 86], [120, 73], [174, 50], [230, 19]];
const FLAGS = [[24, 37], [66, 40], [108, 31], [149, 13]];
const COLOURS = ["#ffd166", "#fff1d0", "#ff9ecd", "#7bdff2", "#ffd166"];

function Corner({ side }) {
  return (
    <svg viewBox="0 0 260 130" aria-hidden="true"
      className={`pointer-events-none absolute top-0 w-32 sm:w-64 ${side}`}>
      <path d="M0 30 Q80 60 170 0" fill="none" stroke="#fff1d0" />
      {FLAGS.map(([x, y], i) => (
        <path key={x} d={`M${x - 11} ${y} h22 l-11 24 Z`} fill={COLOURS[i]} />
      ))}
      <path d="M0 90 Q110 100 260 0" fill="none" stroke="#fff1d0" />
      {BULBS.map(([x, y], i) => (
        <g key={x} className="bulb" style={{ animationDelay: `${i * 0.4}s` }}>
          <circle cx={x} cy={y + 8} r="13" fill="#ffd166" opacity="0.25" />
          <circle cx={x} cy={y + 8} r="6" fill="#ffe29a" />
        </g>
      ))}
    </svg>
  );
}

export default function Decorations() {
  return (
    <>
      <Corner side="left-0" />
      <Corner side="right-0 -scale-x-100" />
    </>
  );
}
