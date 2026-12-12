import { useEffect, useRef, useState } from "react";

// Fades its content in the first time it scrolls into view.
export default function Reveal({ children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true);
        observer.disconnect();
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={shown ? "reveal shown" : "reveal"}>
      {children}
    </div>
  );
}
