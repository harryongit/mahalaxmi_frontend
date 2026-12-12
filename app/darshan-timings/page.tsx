import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/src/components/temple/Navbar";
import { Footer } from "@/src/components/temple/Footer";
import { PageHero } from "@/src/components/temple/PageHero";
import { JsonLd } from "@/src/components/JsonLd";
import { SITE_URL, SITE_NAME } from "@/src/lib/seo";
import {
  Clock,
  Sunrise,
  Moon,
  Flame,
  ArrowRight,
  Sparkles,
  DoorOpen,
  DoorClosed,
  Droplets,
  Bell,
  UtensilsCrossed,
  Crown,
  Calendar,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Mahalaxmi Temple Darshan Timings: Daily Routine & Aarti Schedule",
  description:
    "Official Daily Temple Routine of Shree Karveer Nivasini Ambabai Mahalaxmi Mandir, Kolhapur (4:45 AM – 10:30 PM). Complete Marathi & English schedule for Kakad Aarti, Mahanivedya, Alankarik Puja, and Shejaarti.",
  alternates: { canonical: "/darshan-timings" },
  openGraph: {
    type: "website",
    title: "Mahalaxmi Temple Darshan Timings & Daily Routine",
    description:
      "Official daily schedule of Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur — opening at 4:45 AM to closing at 10:30 PM.",
    url: `${SITE_URL}/darshan-timings`,
  },
};

const dailyRoutine = [
  {
    icon: DoorOpen,
    enTitle: "Mandir Opening Time",
    enTime: "4:45 AM",
    mrTitle: "मंदिर उघडण्याची वेळ",
    mrTime: "पहाटे 4.45 वा.",
    highlight: true,
  },
  {
    icon: Droplets,
    enTitle: "Padya Puja & Mukhmarjan",
    enTime: "5:00 AM",
    mrTitle: "पाद्यपूजा व मुखमार्जन",
    mrTime: "पहाटे 5.00 वा.",
  },
  {
    icon: Sunrise,
    enTitle: "Kakad Aarti",
    enTime: "5:30 AM – 6:00 AM",
    mrTitle: "काकडा आरती",
    mrTime: "पहाटे 5.30 ते 6.00 वा.",
  },
  {
    icon: Bell,
    enTitle: "Aarti",
    enTime: "9:30 AM – 10:00 AM",
    mrTitle: "आरती",
    mrTime: "सकाळी 9.30 ते 10.00",
  },
  {
    icon: UtensilsCrossed,
    enTitle: "Aarti & Mahanivedya",
    enTime: "12:30 PM – 1:00 PM",
    enNote: "Mahanivedya Every Friday 7:00 PM",
    mrTitle: "आरती व महानैवेद्य",
    mrTime: "दुपारी 12.30 ते 1.00",
    mrNote: "प्रत्येक शुक्रवारी सायं. 7.00 वा. महानैवेद्य",
    highlight: true,
  },
  {
    icon: Crown,
    enTitle: "Alankarik Puja",
    enTime: "2:00 PM",
    mrTitle: "अलंकारिक पूजा",
    mrTime: "दुपारी 2.00 वा.",
  },
  {
    icon: Flame,
    enTitle: "Aarti",
    enTime: "8:15 PM",
    mrTitle: "आरती",
    mrTime: "रात्री 8.15 वा.",
  },
  {
    icon: Moon,
    enTitle: "Shejaarti",
    enTime: "10:10 PM",
    mrTitle: "शेजआरती",
    mrTime: "रात्री 10.10 वा.",
  },
  {
    icon: DoorClosed,
    enTitle: "Mandir Closing Timing",
    enTime: "10:30 PM",
    mrTitle: "मंदिर बंद होण्याची वेळ",
    mrTime: "रात्री 10.30 वा.",
    highlight: true,
  },
];

export default function DarshanTimingsPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Darshan Timings", item: `${SITE_URL}/darshan-timings` },
    ],
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Daily Temple Routine of Shree Karveer Nivasini Ambabai Mahalaxmi Mandir",
    description:
      "Daily darshan, Padya Puja, Kakad Aarti, Mahanivedya, Alankarik Puja, and Shejaarti timings at Kolhapur Mahalaxmi Temple.",
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
    url: `${SITE_URL}/darshan-timings`,
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={articleSchema} />
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-stone-900">
        <Navbar />
        <PageHero
          breadcrumb="Darshan Timings"
          badge="Daily Temple Routine"
          title="Mahalaxmi Temple"
          titleGold="Darshan Timings"
          description="Daily routine of Shree Karveer Nivasini Ambabai Mahalaxmi Mandir — from Mandir Opening at 4:45 AM to Closing at 10:30 PM."
        />

        <main className="flex-1 py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full space-y-12">
          {/* Quick Highlight Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-6 rounded-3xl border-2 border-amber-200/90 bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 shadow-sm flex items-center gap-4">
              <div className="size-12 rounded-2xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 shadow-md border border-[var(--gold)]/30">
                <DoorOpen className="size-6" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-stone-500 block">
                  Mandir Opening Time
                </span>
                <strong className="font-serif text-xl font-bold text-[#380D12] block">
                  4:45 AM
                </strong>
                <span className="text-xs text-amber-900/80 font-medium">पहाटे 4.45 वा.</span>
              </div>
            </div>

            <div className="p-6 rounded-3xl border-2 border-amber-200/90 bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 shadow-sm flex items-center gap-4">
              <div className="size-12 rounded-2xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 shadow-md border border-[var(--gold)]/30">
                <Calendar className="size-6" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-stone-500 block">
                  Friday Mahanivedya
                </span>
                <strong className="font-serif text-xl font-bold text-[#380D12] block">
                  7:00 PM
                </strong>
                <span className="text-xs text-amber-900/80 font-medium">प्रत्येक शुक्रवारी सायं. 7.00 वा.</span>
              </div>
            </div>

            <div className="p-6 rounded-3xl border-2 border-amber-200/90 bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 shadow-sm flex items-center gap-4">
              <div className="size-12 rounded-2xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 shadow-md border border-[var(--gold)]/30">
                <DoorClosed className="size-6" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-stone-500 block">
                  Mandir Closing Timing
                </span>
                <strong className="font-serif text-xl font-bold text-[#380D12] block">
                  10:30 PM
                </strong>
                <span className="text-xs text-amber-900/80 font-medium">रात्री 10.30 वा.</span>
              </div>
            </div>
          </section>

          {/* Main Section Heading */}
          <section className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100/90 text-amber-900 border border-amber-300/80">
                <Clock className="size-3.5 text-amber-700" />
                <span>Daily Temple Routine</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-950">
                Shree Karveer Nivasini Mandir Schedule
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Complete daily puja, aarti, and darshan routine in Marathi and English.
              </p>
            </div>

            {/* Bilingual Two-Column Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Card 1: Marathi Daily Routine */}
              <div className="rounded-3xl border-2 border-amber-200/90 bg-white shadow-md overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-[#3C0F1A] via-[#4D1624] to-[#2B0A12] px-6 py-5 text-white flex items-center gap-3.5 border-b border-amber-400/25">
                  <div className="size-11 rounded-2xl bg-[var(--gold)]/15 border border-[var(--gold)]/40 text-[var(--gold)] flex items-center justify-center shrink-0">
                    <Sparkles className="size-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-amber-300/90 block">
                      दैनिक मंदिर दिनचर्या
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-gradient-gold">
                      श्री करवीर निवासिनी मंदिरातील दिनचर्या
                    </h3>
                  </div>
                </div>

                <div className="divide-y divide-amber-100/90 flex-1">
                  {dailyRoutine.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={`mr-${idx}`}
                        className={`px-5 sm:px-6 py-4 flex items-start justify-between gap-4 transition-colors ${
                          item.highlight ? "bg-amber-50/45" : "hover:bg-amber-50/25"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="size-9 rounded-xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 border border-[var(--gold)]/25 mt-0.5">
                            <Icon className="size-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-sm sm:text-base text-stone-900">
                              {item.mrTitle}
                            </div>
                            {item.mrNote && (
                              <span className="inline-block mt-1 text-[11px] font-semibold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-2.5 py-0.5 rounded-full">
                                {item.mrNote}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs sm:text-sm font-bold text-[#3C0F1A] bg-amber-100/70 border border-amber-200 px-3 py-1.5 rounded-xl">
                          {item.mrTime}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 2: English Daily Routine */}
              <div className="rounded-3xl border-2 border-amber-200/90 bg-white shadow-md overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-[#3C0F1A] via-[#4D1624] to-[#2B0A12] px-6 py-5 text-white flex items-center gap-3.5 border-b border-amber-400/25">
                  <div className="size-11 rounded-2xl bg-[var(--gold)]/15 border border-[var(--gold)]/40 text-[var(--gold)] flex items-center justify-center shrink-0">
                    <Clock className="size-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-amber-300/90 block">
                      Daily Temple Routine
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-gradient-gold">
                      Daily Routine of Shree Karvirniwasini Mandir
                    </h3>
                  </div>
                </div>

                <div className="divide-y divide-amber-100/90 flex-1">
                  {dailyRoutine.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={`en-${idx}`}
                        className={`px-5 sm:px-6 py-4 flex items-start justify-between gap-4 transition-colors ${
                          item.highlight ? "bg-amber-50/45" : "hover:bg-amber-50/25"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="size-9 rounded-xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 border border-[var(--gold)]/25 mt-0.5">
                            <Icon className="size-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-sm sm:text-base text-stone-900">
                              {item.enTitle}
                            </div>
                            {item.enNote && (
                              <span className="inline-block mt-1 text-[11px] font-semibold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-2.5 py-0.5 rounded-full">
                                {item.enNote}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs sm:text-sm font-bold text-[#3C0F1A] bg-amber-100/70 border border-amber-200 px-3 py-1.5 rounded-xl">
                          {item.enTime}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Bottom CTA Section */}
          <section className="rounded-3xl bg-gradient-to-r from-[#2A0C14] via-[#3C0F1A] to-[#1F070E] text-white p-8 sm:p-10 overflow-hidden relative">
            <div className="absolute top-0 right-1/4 size-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative text-center sm:text-left sm:flex items-center justify-between gap-6">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl">
                  Take Action: <span className="text-gradient-gold italic">Book Seva or Prasadam</span>
                </h2>
                <p className="text-sm text-amber-100/80 mt-3 max-w-xl">
                  Ensure your spiritual journey is complete. Book a special Seva for auspicious dates or order sacred Prasadam for home delivery through the official portal.
                </p>
              </div>
              <div className="mt-6 sm:mt-0 flex flex-col gap-3 shrink-0">
                <Link
                  href="/rituals"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[var(--gold)] to-amber-300 text-stone-950 font-bold text-sm px-7 py-3.5 hover:brightness-105 transition-all"
                >
                  View Temple Rituals <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/donate"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-amber-300/30 bg-white/5 hover:bg-white/10 text-amber-300 font-bold text-sm px-7 py-3.5 transition-all"
                >
                  Offer Seva &amp; Donate
                </Link>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
