import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/src/components/temple/Navbar";
import { Footer } from "@/src/components/temple/Footer";
import { PageHero } from "@/src/components/temple/PageHero";
import { JsonLd } from "@/src/components/JsonLd";
import { SITE_URL } from "@/src/lib/seo";
import {
  Landmark,
  Scroll,
  Shield,
  Crown,
  Sparkles,
  ArrowRight,
  Scale,
  BookOpen,
  Sun,
  Waves,
  CheckCircle2,
  MapPin,
  Users,
  Building2,
  History,
  Droplets,
} from "lucide-react";

export const metadata: Metadata = {
  title: "History of Karveer Nivasini Shree Ambabai Mahalaxmi Temple – 7th Century CE to Today",
  description:
    "The complete history (itihas) of Karveer Nivasini Shree Ambabai Mahalaxmi Temple Kolhapur — 7th Century CE (circa 634 CE) Chalukya-era foundation by King Karnadeva, Three and a Half Shaktipeeths, Karveer Kshetra significance, and Panchganga River confluence.",
  alternates: { canonical: "/temple-history" },
  openGraph: {
    type: "website",
    title: "History of Karveer Nivasini Ambabai Mahalaxmi Temple Kolhapur",
    description:
      "From its 7th Century CE (circa 634 CE) Chalukya foundation to Dakshin Kashi Karveer Kshetra today — the full history of Shree Karveer Niwasini Ambabai Mahalaxmi Kolhapur.",
    url: `${SITE_URL}/temple-history`,
  },
};

const historyHighlights = [
  {
    icon: History,
    title: "7th Century CE (circa 634 CE)",
    desc: "Temple constructed during the Chalukya dynasty by King Karnadeva",
  },
  {
    icon: Building2,
    title: "Architectural Heritage",
    desc: "Classic Chalukya and Hemadpanthi architectural styles implemented",
  },
  {
    icon: Sparkles,
    title: "Spiritual Recognition",
    desc: "Established as one of the three and a half Shaktipeeths in Maharashtra",
  },
  {
    icon: Users,
    title: "Present Day",
    desc: "Continues to attract millions of devotees annually",
  },
];

const keyHistoricalFacts = [
  "Constructed around 7th century CE (circa 634 CE)",
  "Built during the Chalukya dynasty by King Karnadeva",
  "Features Chalukya and Hemadpanthi architectural styles",
];

const shaktipeeths = [
  { no: 1, name: "Mahalaxmi Ambabai, Kolhapur", district: "Kolhapur", type: "Full", isCurrent: true },
  { no: 2, name: "Tulja Bhavani, Tuljapur", district: "Osmanabad", type: "Full", isCurrent: false },
  { no: 3, name: "Renuka Devi, Mahur", district: "Nanded", type: "Full", isCurrent: false },
  { no: 4, name: "Saptashrungi, Vani", district: "Nashik", type: "Half", isCurrent: false },
];

const karveerSignificance = [
  {
    icon: Crown,
    title: "Complete Shaktipeeth",
    desc: "Karveer Kshetra is one of the three and a half Shaktipeeths and is considered a complete (full) Shaktipeeth. It is the original seat of Shri Mahalaxmi Devi (Ambabai), worshipped as the goddess of prosperity and protection.",
  },
  {
    icon: Scale,
    title: "Spiritual Supremacy",
    desc: "This sacred place is believed to be even more spiritually powerful than Kashi (Varanasi). Lord Vishnu is believed to have compared Kashi and Karveer using divine scales and declared Karveer more spiritually significant.",
  },
  {
    icon: BookOpen,
    title: "Sacred Legend",
    desc: "According to legends, this is the place where Sati's eyes (or three eyes) fell when her body was dismembered by Lord Vishnu's Sudarshan Chakra. The spiritual glory of this region is documented in the Karveer Mahatmya, a revered sacred text.",
  },
  {
    icon: Sun,
    title: "Kirnotsav Festival",
    desc: "The temple is known for the unique Kirnotsav festival, during which sun rays fall directly on the deity, symbolizing divine energy. This astronomical phenomenon occurs only twice a year and is considered highly auspicious.",
  },
];

const panchgangaBenefits = [
  "Bathing grants spiritual merit and liberation",
  "Flows past the Mahalaxmi Ambabai Temple",
  "Enhances the sacredness of the location",
];

const fiveRivers = ["Kasari", "Kumbhi", "Tulsi", "Bhogawati", "Saraswati"];

const timeline = [
  {
    year: "7th Century CE",
    icon: Scroll,
    title: "The Chalukya Beginning",
    text: "Constructed circa 634 CE during the Chalukya dynasty by King Karnadeva, establishing Kolhapur as a major centre of Goddess worship.",
  },
  {
    year: "1102 AD",
    icon: Landmark,
    title: "The First Stone",
    text: "The present temple structure is founded. Legend credits master sculptor Vishvakarma with laying the foundation over a riverbank shrine.",
  },
  {
    year: "13th Century",
    icon: Shield,
    title: "Shilahara & Yadava Patronage",
    text: "The Shilahara and Yadava dynasties expand the temple, adding sanctums and enlarging the complex into a major Shakti centre.",
  },
  {
    year: "14th Century",
    icon: Crown,
    title: "The Gopuram Rises",
    text: "The tiered gopuram towers are raised. By the reign of the Maratha rulers, the temple enjoys royal court patronage.",
  },
  {
    year: "1561 – 1751 AD",
    icon: Crown,
    title: "Maratha Golden Era",
    text: "Under the Marathas — especially the Tarabai and Kolhapur royal family — the temple receives vast endowments, festivals flourish and Rathotsav becomes a grand annual spectacle.",
  },
  {
    year: "19th – 20th Century",
    icon: Shield,
    title: "Restoration & Living Heritage",
    text: "Restoration works preserve the ancient carvings. Today it is recognised as one of India's most significant Shakti Peethas and a protected monument of living worship.",
  },
];

export default function TempleHistoryPage() {
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "History of Mahalaxmi Temple Kolhapur",
    description:
      "The complete history of Shri Mahalakshmi (Ambabai) Temple Kolhapur from its 7th century CE (circa 634 CE) Chalukya foundation to today.",
    author: { "@type": "Organization", name: "Shri Mahalakshmi Temple Kolhapur" },
    publisher: { "@type": "Organization", name: "Shri Mahalakshmi Temple Kolhapur" },
    url: `${SITE_URL}/temple-history`,
    inLanguage: "en-IN",
  };

  return (
    <>
      <JsonLd data={articleSchema} />
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-stone-900">
        <Navbar />
        <PageHero
          breadcrumb="Temple History"
          badge="7th Century CE Heritage"
          title="History of Karveer Nivasini"
          titleGold="Ambabai Mahalaxmi"
          description="From its 7th Century CE (circa 634 CE) Chalukya foundation to one of India's most revered Shakti Peethas — the sacred history (itihas) of Karveer Nivasini Ambabai Temple, Kolhapur."
        />

        <main className="flex-1 py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full space-y-16">
          {/* 1. TEMPLE HISTORY HIGHLIGHTS & KEY HISTORICAL FACTS */}
          <section className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[11px] uppercase tracking-[0.2em] font-bold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-3.5 py-1 rounded-full inline-block">
                Temple History
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-950">
                Historical &amp; Architectural Legacy
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {historyHighlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-6 rounded-3xl border-2 border-amber-200/90 bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 shadow-sm hover:border-amber-400 hover:shadow-md transition-all space-y-3"
                  >
                    <div className="size-12 rounded-2xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shadow-md border border-[var(--gold)]/30">
                      <Icon className="size-6" />
                    </div>
                    <h3 className="font-serif text-lg font-bold text-stone-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Key Historical Facts Card */}
            <div className="rounded-3xl bg-gradient-to-r from-[#3C0F1A] via-[#4D1624] to-[#2B0A12] text-white p-6 sm:p-8 border-2 border-[var(--gold)]/40 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-[0.25em] font-bold text-amber-300/90 block">
                    Chalukya &amp; Hemadpanthi Legacy
                  </span>
                  <h3 className="font-serif text-2xl font-bold text-gradient-gold">
                    Key Historical Facts
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 max-w-3xl">
                  {keyHistoricalFacts.map((fact) => (
                    <div
                      key={fact}
                      className="flex items-start gap-2.5 bg-white/10 border border-[var(--gold)]/30 rounded-2xl p-4"
                    >
                      <CheckCircle2 className="size-4 text-[var(--gold)] shrink-0 mt-0.5" />
                      <span className="text-xs text-amber-50 leading-relaxed font-medium">
                        {fact}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 2. ONE OF THE 51 SHAKTI PEETHAS (Existing Intro Section) */}
          <section className="space-y-5 text-stone-700 leading-relaxed text-sm sm:text-base max-w-3xl mx-auto">
            <h2 className="font-serif text-3xl text-center text-amber-950">
              One of the 51 Shakti Peethas
            </h2>
            <p>
              Shree Karveer Niwasini Ambabai Mahalaxmi Kolhapur is one of the most sacred Shakti Peethas in all of
              India, dedicated to Goddess Mahalaxmi in Her form as <strong>Karveer Nivasini Ambabai</strong>. The
              temple is one of the six great Mahalaxmi temples of the country and is widely held to
              be the most important of them.
            </p>
            <p>
              The idol of the Goddess is believed to be <strong>self-manifested (Swayambhu)</strong>.
              Carved in black stone and seated upon a stone platform, the four-armed Deity holds
              sacred symbols bestowing both spiritual liberation and worldly prosperity.
            </p>
            <p>
              Coupled with the unique <Link href="/festivals" className="text-amber-900 font-bold underline">Kirnotsav</Link> phenomenon —
              when the rays of the setting sun fall directly upon the idol&apos;s face in January and
              November — the temple stands as an enduring symbol of devotion, history and
              architectural mastery.
            </p>
          </section>

          {/* 3. THREE AND HALF SHAKTIPEETHS IN MAHARASHTRA */}
          <section className="space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[11px] uppercase tracking-[0.2em] font-bold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-3.5 py-1 rounded-full inline-block">
                Sacred Geography of Maharashtra
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-950">
                Three and Half Shaktipeeths in Maharashtra
              </h2>
            </div>

            <div className="overflow-hidden rounded-3xl border-2 border-amber-200/90 bg-white shadow-md max-w-4xl mx-auto">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#3C0F1A] text-white text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-4 font-semibold">No.</th>
                      <th className="px-5 py-4 font-semibold">Shaktipeeth</th>
                      <th className="px-5 py-4 font-semibold">District</th>
                      <th className="px-5 py-4 font-semibold text-right">Peeth Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {shaktipeeths.map((row) => (
                      <tr
                        key={row.no}
                        className={row.isCurrent ? "bg-amber-50/70" : "hover:bg-amber-50/30"}
                      >
                        <td className="px-5 py-4 font-bold text-[#3C0F1A]">{row.no}</td>
                        <td className="px-5 py-4 font-serif text-base font-bold text-stone-900">
                          {row.name}
                        </td>
                        <td className="px-5 py-4 text-stone-700 font-medium">{row.district}</td>
                        <td className="px-5 py-4 text-right">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                              row.type === "Full"
                                ? "bg-amber-100 text-amber-900 border-amber-300"
                                : "bg-stone-100 text-stone-700 border-stone-300"
                            }`}
                          >
                            {row.type}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-amber-50/90 border-t border-amber-200 px-5 py-3.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-950 text-center">
                <MapPin className="size-4 text-amber-800 shrink-0" />
                <span>Kolhapur is also referred to as Karveer Kshetra or Dakshin Kashi</span>
              </div>
            </div>
          </section>

          {/* 4. THE SIGNIFICANCE OF SHRI KARVEER KSHETRA (KOLHAPUR) */}
          <section className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[11px] uppercase tracking-[0.2em] font-bold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-3.5 py-1 rounded-full inline-block">
                Dakshin Kashi
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-950">
                The Significance of Shri Karveer Kshetra (Kolhapur)
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {karveerSignificance.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-6 sm:p-7 rounded-3xl border-2 border-amber-200/90 bg-white shadow-sm hover:border-amber-400 hover:shadow-lg transition-all space-y-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="size-11 rounded-2xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 border border-[var(--gold)]/30 shadow-sm">
                        <Icon className="size-5" />
                      </div>
                      <h3 className="font-serif text-xl font-bold text-stone-900">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5. PANCHGANGA RIVER – SACRED CONFLUENCE */}
          <section className="rounded-3xl border-2 border-amber-200/90 bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 p-6 sm:p-10 shadow-md space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] font-bold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-3.5 py-1 rounded-full">
                <Waves className="size-3.5 text-amber-700" />
                <span>Holy Waterway of Kolhapur</span>
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-950">
                Panchganga River – Sacred Confluence
              </h2>
              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                The Panchganga River in Kolhapur is formed by the confluence of five sacred rivers, making it a holy waterway that enhances the spiritual significance of the Mahalaxmi Ambabai Temple.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sacred Benefits */}
              <div className="rounded-2xl border border-amber-200 bg-white p-6 space-y-4 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0">
                    <Sparkles className="size-5" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-stone-900">Sacred Benefits</h3>
                </div>
                <ul className="space-y-3">
                  {panchgangaBenefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-700">
                      <CheckCircle2 className="size-4 text-amber-700 shrink-0 mt-0.5" />
                      <span className="font-medium leading-relaxed">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Five Confluent Rivers */}
              <div className="rounded-2xl border border-amber-200 bg-white p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0">
                      <Droplets className="size-5" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-stone-900">
                      Five Confluent Rivers
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full">
                    Panchganga = Five Rivers
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  {fiveRivers.map((river, index) => (
                    <div
                      key={river}
                      className="flex items-center gap-2 p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-stone-900"
                    >
                      <span className="size-6 rounded-full bg-[#3C0F1A] text-[var(--gold)] text-[11px] font-bold flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <span className="font-serif font-bold text-sm">{river}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 6. JOURNEY THROUGH TIME (TIMELINE) */}
          <section>
            <h2 className="font-serif text-3xl text-center text-amber-950">Journey Through Time</h2>
            <div className="mt-10 relative max-w-5xl mx-auto">
              <div
                aria-hidden
                className="absolute left-4 sm:left-1/2 top-0 bottom-0 sm:-translate-x-1/2 w-px bg-amber-200"
              />
              <div className="space-y-8">
                {timeline.map((m) => {
                  const Icon = m.icon;
                  return (
                    <div key={m.year} className="relative grid sm:grid-cols-2 gap-4 pl-12 sm:pl-0">
                      <span className="absolute left-4 sm:left-1/2 -translate-x-1/2 top-1 grid size-7 place-items-center rounded-full bg-gradient-to-tr from-[#4A1521] to-[#7A2438] border-2 border-amber-300 text-amber-100 shadow-md">
                        <Icon className="size-3.5" />
                      </span>
                      <div className="sm:pr-12 sm:text-right hidden sm:block">
                        <div className="font-serif text-4xl text-gradient-gold">{m.year}</div>
                      </div>
                      <div className="sm:pl-12 rounded-2xl border border-amber-200/70 bg-white p-6 shadow-sm">
                        <div className="font-serif text-2xl text-gradient-gold sm:hidden">{m.year}</div>
                        <h3 className="font-serif text-xl font-bold text-stone-900">{m.title}</h3>
                        <p className="text-xs text-stone-600 mt-2 leading-relaxed">{m.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 7. CONTINUE YOUR SACRED JOURNEY CTA */}
          <section className="rounded-3xl border border-amber-200/70 bg-amber-50/50 p-8 sm:p-10">
            <div className="flex items-start gap-4">
              <Sparkles className="size-8 text-amber-800 shrink-0" />
              <div>
                <h2 className="font-serif text-2xl text-amber-950">
                  Continue Your Sacred Journey
                </h2>
                <p className="text-sm text-stone-700 mt-2 max-w-2xl">
                  Learn about the daily rituals that keep this ancient heritage alive, or book
                  a personalised online puja to become part of the temple&apos;s living tradition.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href="/rituals"
                    className="inline-flex items-center gap-2 rounded-full bg-[#3C0F1A] text-white font-bold text-sm px-6 py-3 hover:opacity-90 transition-all"
                  >
                    Daily Rituals <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/donate"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[var(--gold)] to-amber-300 text-stone-950 font-bold text-sm px-6 py-3 hover:brightness-105 transition-all"
                  >
                    Sacred Danam <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
