"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { HiArrowRight } from "react-icons/hi";
import { Calendar, Clock } from "lucide-react";
import { Reveal } from "./effects";
import { useQuery } from "@tanstack/react-query";
import { contentApi, EventItem, getMediaUrl } from "@/src/lib/api";

const INITIAL_COUNTDOWN = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

function useCountdown(target: number) {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    setMounted(true);
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!mounted || target === 0 || now === 0) {
    return INITIAL_COUNTDOWN;
  }

  const diff = Math.max(0, target - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function UtsavBanner({
  event,
  hideExploreLink = false,
}: {
  event?: EventItem | null;
  hideExploreLink?: boolean;
}) {
  const shouldFetch = event === undefined;
  const { data: events = [] } = useQuery({
    queryKey: ["content", "events"],
    queryFn: contentApi.getEvents,
    enabled: shouldFetch,
  });

  const nextEvent: EventItem | null =
    event !== undefined ? event : events.length > 0 ? events[0] : null;

  const eventImages = useMemo(() => {
    if (!nextEvent) return [];
    const list = Array.isArray(nextEvent.images) ? nextEvent.images : [];
    const merged = [...list];
    if (nextEvent.image && !merged.includes(nextEvent.image)) {
      merged.unshift(nextEvent.image);
    }
    return merged.map((u) => getMediaUrl(u)).filter(Boolean);
  }, [nextEvent]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  useEffect(() => {
    setActiveImageIdx(0);
    if (eventImages.length <= 1) return;
    const interval = setInterval(() => {
      setActiveImageIdx((prev) => (prev + 1) % eventImages.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [eventImages]);

  const [target, setTarget] = useState(0);
  const [isOngoing, setIsOngoing] = useState(false);

  useEffect(() => {
    if (!nextEvent) {
      setTarget(0);
      setIsOngoing(false);
      return;
    }

    const nowMs = Date.now();
    const startMs = nextEvent.start_datetime
      ? Date.parse(nextEvent.start_datetime)
      : nextEvent.from_date
      ? Date.parse(`${nextEvent.from_date}T00:00:00+05:30`)
      : NaN;
    const endMs = nextEvent.end_datetime
      ? Date.parse(nextEvent.end_datetime)
      : NaN;

    if (!isNaN(startMs) && startMs > nowMs) {
      setTarget(startMs);
      setIsOngoing(false);
    } else if (!isNaN(endMs) && endMs > nowMs) {
      setTarget(endMs);
      setIsOngoing(true);
    } else if (!isNaN(startMs)) {
      setTarget(startMs);
      setIsOngoing(true);
    } else {
      setTarget(0);
      setIsOngoing(false);
    }
  }, [nextEvent]);

  const t = useCountdown(target);

  if (!nextEvent) {
    return null;
  }

  const activeBannerUrl = eventImages[activeImageIdx] || "";
  const dateLabel =
    nextEvent.from_date && nextEvent.to_date && nextEvent.from_date !== nextEvent.to_date
      ? `${nextEvent.from_date} – ${nextEvent.to_date}`
      : nextEvent.date || nextEvent.from_date || "";

  const units: [string, number][] = [
    ["Days", t.days],
    ["Hours", t.hours],
    ["Minutes", t.minutes],
    ["Seconds", t.seconds],
  ];

  return (
    <section id="utsav" className="relative py-4 md:py-6">
      <div className="container-temple max-w-6xl mx-auto">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] bg-[#2D0811] shadow-[0_40px_100px_-40px_rgba(80,30,0,0.55)]">
            {activeBannerUrl && (
              <img
                src={activeBannerUrl}
                alt={nextEvent.title || nextEvent.name || "Upcoming Temple Utsav"}
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-opacity duration-700"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(100deg, rgba(28,10,6,0.94) 0%, rgba(40,14,8,0.8) 48%, rgba(60,22,10,0.4) 100%)",
              }}
            />
            <div className="relative px-7 py-12 md:px-14 md:py-16 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-[11px] uppercase tracking-[0.35em] text-amber-300 font-bold">
                  {isOngoing ? "Ongoing Sacred Utsav" : "Next Upcoming Utsav"}
                </p>
                {nextEvent.tag && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--gold)] text-stone-950">
                    {nextEvent.tag}
                  </span>
                )}
              </div>

              <h2 className="font-serif mt-4 text-[clamp(2rem,5vw,3.75rem)] leading-[1.05] text-white">
                {nextEvent.title || nextEvent.name}
              </h2>

              {(dateLabel || nextEvent.time) && (
                <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-amber-200">
                  {dateLabel && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 backdrop-blur-xs">
                      <Calendar className="size-3.5 text-[var(--gold)]" />
                      <span>{dateLabel}</span>
                    </span>
                  )}
                  {nextEvent.time && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 backdrop-blur-xs">
                      <Clock className="size-3.5 text-[var(--gold)]" />
                      <span>{nextEvent.time}</span>
                    </span>
                  )}
                </div>
              )}

              {(nextEvent.description || nextEvent.note) && (
                <p className="mt-4 max-w-lg text-sm text-white/80 leading-relaxed line-clamp-3">
                  {nextEvent.description || nextEvent.note}
                </p>
              )}

              {target > 0 && (
                <div className="mt-8 flex flex-wrap gap-3">
                  {units.map(([label, value]) => (
                    <div
                      key={label}
                      className="w-[86px] sm:w-[92px] rounded-2xl border border-white/15 bg-white/10 px-3 py-3.5 text-center backdrop-blur-md"
                    >
                      <div
                        suppressHydrationWarning
                        className="font-serif text-2xl sm:text-3xl text-[var(--gold)]"
                      >
                        {String(value).padStart(2, "0")}
                      </div>
                      <div className="mt-1 text-[9px] uppercase tracking-[0.25em] text-white/70">
                        {label}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {eventImages.length > 1 && (
                <div className="mt-6 flex items-center gap-2">
                  {eventImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`View banner photo ${idx + 1}`}
                      className={`size-10 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        idx === activeImageIdx
                          ? "border-[var(--gold)] scale-105 shadow-md"
                          : "border-white/30 opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img src={imgUrl} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {!hideExploreLink && (
                <Link
                  href="/festivals"
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-card px-7 py-3.5 text-sm font-medium text-[var(--maroon)] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  Explore Festival Details <HiArrowRight />
                </Link>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
