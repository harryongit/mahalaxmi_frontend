"use client";

import { Navbar } from "@/src/components/temple/Navbar";
import { Footer } from "@/src/components/temple/Footer";
import { PageHero } from "@/src/components/temple/PageHero";
import { UtsavBanner } from "@/src/components/temple/UtsavBanner";
import { useLenis } from "@/src/lib/use-lenis";


export function FestivalsClient(_props: { initialEvents?: any[] }) {
  useLenis();

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-stone-900">
      <Navbar />

      <PageHero
        breadcrumb="Festivals & Celebrations"
        badge="Kirnotsav & Navratri 2026"
        title="Grand Utsavs &"
        titleGold="Festivals"
        description="Experience Kirnotsav sun-ray miracles, Navratri Lalita Panchami, and annual Rathotsav chariot processions at Ambabai Temple."
      />

      <main className="flex-1 py-12 px-4 sm:px-6 space-y-16 max-w-6xl mx-auto w-full">

        <UtsavBanner />

        <section className="rounded-3xl border-2 border-[var(--gold)]/60 bg-gradient-to-r from-[#4A101C] via-[#3C0F1A] to-[#25070E] text-white p-6 sm:p-10 shadow-2xl space-y-6">
          <div className="border-b border-amber-200/20 pb-4">
            <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--gold)]">
              2026 Devotional Calendar
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-gradient-gold mt-1">
              Upcoming Festival Timings & Rituals
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            {[
              { title: "Ghatasthapana (Navratri Day 1)", date: "Sep 22, 2026", time: "08:30 AM", note: "Kalash Sthapana & Special Kumkumarchan" },
              { title: "Lalita Panchami Gaja-Shringar", date: "Sep 26, 2026", time: "06:00 AM", note: "Elephant Procession & Golden Saree Drape" },
              { title: "Mahashtami & Khandi Navami", date: "Sep 29 – Sep 30", time: "11:00 AM", note: "Navachandi Yajna Havan & Maha Bhog" },
              { title: "Dasara Vijayadashami Yatra", date: "Oct 02, 2026", time: "05:00 PM", note: "Simbhabali Yatra & Victory Aarti" },
              { title: "Kirnotsav Sun-Ray Miracle", date: "Nov 09 – Nov 11", time: "05:15 PM", note: "Setting Sun Rays illuminate Goddess Face" },
            ].map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-[var(--gold)]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
              >
                <div>
                  <h4 className="font-serif text-base font-bold text-amber-200">{item.title}</h4>
                  <p className="text-amber-100/80 mt-0.5">{item.note}</p>
                </div>

                <div className="flex items-center gap-4 text-xs shrink-0 font-bold text-[var(--gold)]">
                  <span>{item.date}</span>
                  <span>•</span>
                  <span>{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}