"use client";

import { useEffect, useState } from "react";

function useCountUp(target: number, duration = 1500) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const end = Number.isFinite(target) ? Math.max(0, target) : 0;
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(end * eased);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

export default function DashboardAnimatedBalances({
  score,
  usdt,
  trippy,
}: {
  score: number;
  usdt: number;
  trippy: number;
}) {
  const animatedScore = useCountUp(score);
  const animatedUsdt = useCountUp(usdt);
  const animatedTrippy = useCountUp(trippy);
  return (
    <>
      <div className="score-reveal mt-2 text-7xl font-black tabular-nums">{Math.round(animatedScore).toLocaleString()}</div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="trippy-parchment rounded-3xl p-6">
          <p className="text-sm text-[#765b49]">Main USDT balance</p>
          <p className="mt-2 text-3xl font-black tabular-nums">${animatedUsdt.toFixed(2)} <span className="text-sm font-bold text-green-700">Credited</span></p>
        </div>
        <div className="trippy-parchment rounded-3xl p-6">
          <p className="text-sm text-[#765b49]">Main $TRIPPY balance</p>
          <p className="mt-2 text-3xl font-black tabular-nums">{Math.floor(animatedTrippy).toLocaleString()} <span className="text-sm font-bold text-green-700">Credited</span></p>
        </div>
      </div>
    </>
  );
}
