"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Clock, Sparkles } from "lucide-react";
import { Navbar } from "@/src/components/temple/Navbar";
import { Footer } from "@/src/components/temple/Footer";
import { PageHero } from "@/src/components/temple/PageHero";
import { UtsavBanner } from "@/src/components/temple/UtsavBanner";
import { useLenis } from "@/src/lib/use-lenis";
import { contentApi, EventItem, getMediaUrl } from "@/src/lib/api";

function getEventSortKey(ev: EventItem): number {
  if (ev.start_datetime) {
    const ms = Date.parse(ev.start_datetime);
    if (!isNaN(ms)) return ms;
  }
  if (ev.from_date) {
    const ms = Date.parse(`${ev.from_date}T00:00:00+05:30`);
    if (!isNaN(ms)) return ms;
  }
  return Number.MAX_SAFE_INTEGER;
}

function isEventExpiredNow(ev: EventItem, nowMs: number): boolean {
  if (ev.is_expired) return true;
  if (ev.end_datetime) {
    const endMs = Date.parse(ev.end_datetime);
    if (!isNaN(endMs)) return nowMs > endMs;
  }
  return false;
}

function getEventImages(ev: EventItem): string[] {
  const list = Array.isArray(ev.images) ? ev.images : [];
  const merged = [...list];
  if (ev.image && !merged.includes(ev.image)) {
    merged.unshift(ev.image);
  }
  return merged.map((u) => getMediaUrl(u)).filter(Boolean);
}

export function FestivalsClient() {
  useLenis();

  // Single GET /content/events API call for the entire Festivals page
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["content", "events"],
    queryFn: contentApi.getEvents,
  });

  // Live clock tick so newly expired festivals disappear automatically without reload
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const activeEvents = useMemo(() => {
    return (Array.isArray(events) ? events : [])
      .filter((ev) => !isEventExpiredNow(ev, nowMs))
      .sort((a, b) => getEventSortKey(a) - getEventSortKey(b) || Number(a.id) - Number(b.id));
  }, [events, nowMs]);

  const featuredEvent = activeEvents[0] || null;
  const upcomingEvents = activeEvents.slice(1);

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-stone-900">
      <Navbar />

      <PageHero
        breadcrumb="Festivals & Celebrations"
        badge="Sacred Mandir Utsav Calendar"
        title="Grand Utsavs &"
        titleGold="Festivals"
        description="Experience upcoming Mandir utsavs, special pujas, and sacred annual celebrations honoring Goddess Ambabai Mahalaxmi."
      />

      <main className="flex-1 py-10 px-4 sm:px-6 space-y-12 max-w-6xl mx-auto w-full">
        {isLoading ? (
          <div className="rounded-[32px] border border-amber-200 bg-white/80 p-10 text-center space-y-3 animate-pulse">
            <div className="h-6 w-40 bg-amber-100 rounded-full mx-auto" />
            <div className="h-10 w-72 bg-stone-200 rounded-xl mx-auto" />
            <div className="h-4 w-96 max-w-full bg-stone-100 rounded-lg mx-auto" />
          </div>
        ) : activeEvents.length === 0 ? (
          <div className="text-center py-16 px-6 rounded-3xl border-2 border-dashed border-amber-200 bg-amber-50/40 space-y-3">
            <Sparkles className="size-10 text-amber-700 mx-auto" />
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
              No Upcoming Festivals Scheduled
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
              All scheduled festivals have concluded or none are currently listed. The sanctum remains open daily for regular darshan, abhishek, and divine aarti.
            </p>
          </div>
        ) : (
          <>
            {/* Top Utsav Banner — Earliest Upcoming / Ongoing Festival by Date & Time */}
            <UtsavBanner event={featuredEvent} hideExploreLink />

            {/* Upcoming Festivals List (Remaining Active Festivals Sorted Chronologically) */}
            {upcomingEvents.length > 0 && (
              <section
                id="upcoming-festivals"
                className="rounded-3xl border-2 border-[var(--gold)]/60 bg-gradient-to-r from-[#4A101C] via-[#3C0F1A] to-[#25070E] text-white p-6 sm:p-10 shadow-2xl space-y-6"
              >
                <div className="border-b border-amber-200/20 pb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--gold)]">
                      Upcoming Devotional Calendar
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-gradient-gold mt-1">
                      Upcoming Festival Timings &amp; Rituals
                    </h2>
                  </div>
                  <span className="text-xs text-amber-200/80 font-semibold">
                    {upcomingEvents.length} Upcoming {upcomingEvents.length === 1 ? "Festival" : "Festivals"}
                  </span>
                </div>

                <div className="space-y-3.5 text-xs">
                  {upcomingEvents.map((item) => {
                    const dateText =
                      item.from_date && item.to_date && item.from_date !== item.to_date
                        ? `${item.from_date} – ${item.to_date}`
                        : item.date || item.from_date || "Upcoming Date";
                    const descText = item.description || item.note || "";
                    const itemImages = getEventImages(item);

                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-[var(--gold)]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {itemImages.length > 0 && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <img
                                src={itemImages[0]}
                                alt={item.title || item.name || "Festival"}
                                className="size-16 sm:size-18 rounded-xl object-cover border border-amber-300/30 bg-stone-900"
                              />
                              {itemImages.length > 1 && (
                                <div className="flex flex-col gap-1">
                                  {itemImages.slice(1, 3).map((extraImg, i) => (
                                    <img
                                      key={`${extraImg}-${i}`}
                                      src={extraImg}
                                      alt=""
                                      className="size-7 sm:size-8 rounded-lg object-cover border border-amber-300/30 bg-stone-900"
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-serif text-base sm:text-lg font-bold text-amber-200">
                                {item.title || item.name}
                              </h3>
                              {item.tag && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/40">
                                  {item.tag}
                                </span>
                              )}
                            </div>
                            {descText && (
                              <p className="text-amber-100/80 mt-1 leading-relaxed">
                                {descText}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-1.5 text-xs shrink-0 font-bold text-[var(--gold)]">
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <Calendar className="size-3.5" />
                            <span>{dateText}</span>
                          </span>
                          {item.time && (
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-amber-200">
                              <Clock className="size-3.5" />
                              <span>{item.time}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
