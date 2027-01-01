"use client";

import { useEffect, useState } from "react";

// The Jan 1, 1:23 PM CST tooltips showed about 76h 37m and 4h 37m remaining.
const eventEnd = Date.parse("2027-01-04T18:00:00-06:00");
const hatchEnd = Date.parse("2027-01-01T18:00:00-06:00");
const boosts = [
    { icon: "coin", name: "Event Coins", bonus: "+100%", color: "text-[#ffd764]", end: eventEnd },
    { icon: "luck", name: "Rank Luck", bonus: "+50%", color: "text-[#74e99e]", end: eventEnd },
    { icon: "xp", name: "Battle XP", bonus: "+100%", color: "text-[#62d5ff]", end: eventEnd },
    { icon: "egg", name: "Hatching Time", bonus: "−50%", color: "text-[#c2a5ff]", end: hatchEnd },
] as const;

function BoostIcon({ icon }: { icon: typeof boosts[number]["icon"] }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className="mx-auto size-10" fill="currentColor">
            {icon === "coin" && <>
                <circle cx="20" cy="20" r="17" fillOpacity=".18" stroke="currentColor" strokeWidth="2.5" />
                <circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" />
                <path d="m20 9 3.2 7 7.6 1-5.6 5.3 1.4 7.5-6.6-3.6-6.6 3.6 1.4-7.5L9.2 17l7.6-1Z" />
            </>}
            {icon === "luck" && <>
                <path d="M19 22Q20 32 12 37" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                {[0, 90, 180, 270].map(angle => (
                    <path key={angle} transform={`rotate(${angle} 20 19)`} d="M20 17C18 16 10 11 12 6Q14 1 20 5Q26 1 28 6C30 11 22 16 20 17Z" />
                ))}
            </>}
            {icon === "xp" && <>
                <path d="m28 1 1.8 5.2L35 8l-5.2 1.8L28 15l-1.8-5.2L21 8l5.2-1.8ZM10 5l1.3 3.7L15 10l-3.7 1.3L10 15l-1.3-3.7L5 10l3.7-1.3Z" />
                <path d="m5 18 12 16m0-16L5 34m19 0V18h6a5 5 0 0 1 0 10h-6" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </>}
            {icon === "egg" && <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M36 24a12 12 0 1 1-24 0C12 15 19 4 24 4S36 15 36 24Z" fillOpacity=".18" />
                <path d="m13 20 6 4 5-5 5 5 6-4M5 14h6M2 21h5M4 28h4" fill="none" />
            </g>}
        </svg>
    );
}

function countdown(seconds: number) {
    const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
    return parts.map(value => String(value).padStart(2, "0")).join(":");
}

export function EventBoosts() {
    // Render the same placeholder during static export and first hydration.
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        let timer: number;
        function tick() {
            window.clearTimeout(timer);
            const time = Date.now();
            setNow(time);
            if (boosts.some(boost => time < boost.end)) {
                timer = window.setTimeout(tick, 1000 - time % 1000);
            }
        }
        tick();
        document.addEventListener("visibilitychange", tick);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener("visibilitychange", tick);
        };
    }, []);

    return (
        <section aria-labelledby="event-boosts-title" className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="event-boosts-title" className="text-base font-black text-white">Event Boosts</h3>
                <span className="text-xs text-[#a8c6e5]">Time left (HH:MM:SS)</span>
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                {boosts.map(boost => {
                    const remaining = now === null ? null : Math.max(0, Math.ceil((boost.end - now) / 1000));
                    const expired = remaining === 0;
                    return (
                        <li key={boost.icon} className="flex min-w-0 flex-col rounded-xl border border-[#295379] bg-[#07172d]/90 px-2 py-4 text-center sm:px-3">
                            <div className={expired ? "text-[#93a6bd]" : boost.color}>
                                <BoostIcon icon={boost.icon} />
                                <p className="mt-2 text-2xl font-black">{boost.bonus}</p>
                            </div>
                            <p className="mb-3 text-xs font-bold text-white sm:text-sm">
                                {boost.name}{boost.icon === "coin" && <span className="sr-only"> from battles</span>}
                            </p>
                            <div className="mt-auto border-t border-[#214467] pt-2">
                                <span role="timer" aria-label={boost.name + " time left"} className={expired ? "text-sm font-bold text-[#b1c1d6]" : "text-lg font-black tabular-nums text-white sm:text-xl"}>
                                    {remaining === null ? "--:--:--" : expired ? "Ended" : countdown(remaining)}
                                </span>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
