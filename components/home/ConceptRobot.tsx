"use client";

import { useEffect, useRef } from "react";

/** הרובוט סקאוט בסגנון העיצוב החדש. העיניים עוקבות אחרי העכבר (במחשב). */
export default function ConceptRobot({ className = "" }: { className?: string }) {
  const pup = useRef<SVGGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !box.current || !pup.current) return;
      const r = box.current.getBoundingClientRect();
      const x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 200);
      pup.current.style.transform = `translate(${(x / d) * 15 * k}px,${(y / d) * 20 * k}px)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <div ref={box} className={className} aria-hidden="true">
      <svg viewBox="-330 -350 660 560" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", width: "100%", overflow: "visible" }}>
        <g stroke="#1D1438" strokeWidth="17">
          <path d="M0,-212V-262" fill="none" /><circle cx="0" cy="-292" r="40" fill="#F5CF47" />
          <rect x="-300" y="-70" width="84" height="152" rx="36" fill="#F5CF47" /><rect x="216" y="-70" width="84" height="152" rx="36" fill="#F5CF47" />
          <rect x="-258" y="-212" width="516" height="424" rx="142" fill="#fff" />
        </g>
        <rect x="-196" y="-150" width="392" height="300" rx="104" fill="#26305E" />
        <ellipse cx="-86" cy="-30" rx="42" ry="52" fill="#fff" /><ellipse cx="86" cy="-30" rx="42" ry="52" fill="#fff" />
        <g ref={pup} fill="#1D1438" style={{ transition: "transform .25s ease-out" }}><circle cx="-86" cy="-30" r="24" /><circle cx="86" cy="-30" r="24" /></g>
        <path d="M-52,62Q0,112 52,62" fill="none" stroke="#F5CF47" strokeWidth="22" />
      </svg>
    </div>
  );
}
