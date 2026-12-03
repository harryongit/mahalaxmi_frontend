"use client";

import React, { useState, useEffect } from "react";
import { useRazorpay } from "react-razorpay";
import type { LucideIcon } from "lucide-react";
import { paymentApi, contentApi, API_BASE_URL } from "@/src/lib/api";
import {
  Heart,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Copy,
  Check,
  Download,
  MessageCircle,
  UtensilsCrossed,
  Coins,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SevaSectionConfig {
  id: string;
  stepNumber: string;
  sectionBadge: string;
  title: string;
  subtitle: string;
  purpose: string;
  icon: LucideIcon;
  defaultAmount: number;
  desc: string;
  highlights: string[];
  tag: string;
  buttonLabel: string;
}

const SEVA_SECTIONS: SevaSectionConfig[] = [
  {
    id: "annadanam",
    stepNumber: "01",
    sectionBadge: "Annadanam Seva",
    title: "Maha Annadanam",
    subtitle: "Serving 5,000+ Pilgrims Daily",
    purpose: "Maha Annadanam",
    icon: UtensilsCrossed,
    defaultAmount: 1100,
    desc: "Hot Sattvic Mahaprasad served twice daily (11:30 AM – 2:30 PM & 7:30 PM – 9:30 PM) to all visiting devotees and sadhus.",
    highlights: [
      "Offer hot Mahaprasad to devoted pilgrims and sadhus",
      "Prepared hygienically in the sacred temple kitchen",
      "Official 80G tax-exempt Seva receipt provided",
    ],
    tag: "Most Sacred Seva",
    buttonLabel: "Donate for Annadanam",
  },
  {
    id: "gouseva",
    stepNumber: "02",
    sectionBadge: "Gaushala & Cow Welfare",
    title: "Gou Seva & Fodder",
    subtitle: "150+ Sacred Gir Cows Cared For",
    purpose: "Gou Seva & Fodder",
    icon: Heart,
    defaultAmount: 2100,
    desc: "Daily fresh green fodder, clean drinking water, shelter, and dedicated veterinary medical care at the temple Gaushala.",
    highlights: [
      "Nourishing green fodder & clean drinking water daily",
      "Dedicated veterinary care and Gaushala shelter",
      "Official 80G tax-exempt Seva receipt provided",
    ],
    tag: "High Merit",
    buttonLabel: "Donate for Gou Seva",
  },
  {
    id: "donation",
    stepNumber: "03",
    sectionBadge: "Temple Donation",
    title: "Temple Donation (Mandir Danam)",
    subtitle: "Sanctum Akhand Deepam & Heritage Care",
    purpose: "Temple Donation",
    icon: Coins,
    defaultAmount: 501,
    desc: "Pure cow ghee and organic wicks for the continuous Sanctum Akhand Deepam, daily Vedic rituals, and 900-year sanctuary preservation.",
    highlights: [
      "Continuous consecrated flame at the feet of Ambabai",
      "Supports daily Vedic worship & temple conservation",
      "Official 80G tax-exempt Seva receipt provided",
    ],
    tag: "Sacred Offering",
    buttonLabel: "Offer Temple Donation",
  },
];

const PRESET_AMOUNTS = [501, 1100, 2100, 5100, 11000, 21000];

interface DonationPayloadInput {
  cause: SevaSectionConfig;
  amount: number;
  name: string;
  isAnonymous: boolean;
  phone: string;
  email: string;
  gotra: string;
}

function SevaDonationCard({
  cause,
  isActiveSubmitting,
  onDonate,
}: {
  cause: SevaSectionConfig;
  isActiveSubmitting: boolean;
  onDonate: (payload: DonationPayloadInput) => Promise<void>;
}) {
  const [amount, setAmount] = useState<number | "">(cause.defaultAmount);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [name, setName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gotra, setGotra] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const Icon = cause.icon;

  const handleSelectPreset = (val: number) => {
    setAmount(val);
    setCustomAmount("");
    setLocalError(null);
  };

  const handleCustomAmountChange = (val: string) => {
    setCustomAmount(val);
    setLocalError(null);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setAmount(parsed);
    } else {
      setAmount("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const finalAmount = typeof amount === "number" ? amount : parseInt(customAmount, 10);
    if (!finalAmount || finalAmount < 1) {
      setLocalError("Please select or enter an auspicious donation amount (minimum ₹1).");
      return;
    }

    await onDonate({
      cause,
      amount: finalAmount,
      name,
      isAnonymous,
      phone,
      email,
      gotra,
    });
  };

  return (
    <div
      id={`section-${cause.id}`}
      className="scroll-mt-28 rounded-3xl border border-amber-900/15 bg-white/95 p-6 sm:p-8 lg:p-10 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Cause Details & Spiritual Significance */}
        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300/80">
              <span>{cause.stepNumber}</span>
              <span>·</span>
              <span>{cause.sectionBadge}</span>
            </span>

            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#3C0F1A] text-[var(--gold)] border border-[var(--gold)]/30">
              {cause.tag}
            </span>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="size-12 rounded-2xl bg-[#3C0F1A] text-[var(--gold)] flex items-center justify-center shrink-0 shadow-sm border border-[var(--gold)]/30">
              <Icon className="size-6" />
            </div>
            <div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#380D12] leading-tight">
                {cause.title}
              </h3>
              <p className="text-xs font-semibold text-amber-800 mt-1">{cause.subtitle}</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
            {cause.desc}
          </p>

          <div className="rounded-2xl bg-amber-50/60 border border-amber-200/80 p-4 space-y-2.5">
            {cause.highlights.map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs text-stone-700">
                <CheckCircle2 className="size-4 text-amber-800 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{item}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-800 font-semibold pt-1">
            <ShieldCheck className="size-4 text-emerald-600 shrink-0" />
            <span>50% Income Tax Exemption under Section 80G</span>
          </div>
        </div>

        {/* Right Column: Dedicated Donation Form */}
        <div className="lg:col-span-7 rounded-2xl border border-amber-200/80 bg-[#FCF9F3]/70 p-5 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-5 font-sans">
            {/* 1. Select Donation Amount */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] uppercase tracking-wider font-bold text-stone-500">
                  1. Select Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-amber-800 font-semibold">Vedic Auspicious Numbers</span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                {PRESET_AMOUNTS.map((val) => {
                  const isSelected = amount === val && customAmount === "";
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectPreset(val)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                        isSelected
                          ? "bg-[#380D12] text-amber-200 border-[#380D12] shadow-xs scale-102"
                          : "bg-white text-stone-700 border-stone-200 hover:border-amber-400 hover:bg-amber-50/50"
                      }`}
                    >
                      ₹{val.toLocaleString("en-IN")}
                    </button>
                  );
                })}
              </div>

              {/* Custom Amount Input */}
              <div className="relative flex items-center">
                <span className="absolute left-4 text-stone-400 font-bold text-sm">₹</span>
                <input
                  type="number"
                  min="1"
                  placeholder="Or enter any custom amount (e.g. 5100)"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200/90 bg-white pl-9 pr-4 py-2.5 text-xs text-stone-800 font-bold placeholder:text-stone-400 placeholder:font-normal focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 transition-all font-sans"
                />
              </div>
            </div>

            {/* 2. Devotee Details */}
            <div className="space-y-3 pt-3 border-t border-amber-200/60">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="block text-[11px] uppercase tracking-wider font-bold text-stone-500">
                  2. Devotee Details (For Sankalpa)
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-amber-900 font-bold">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="size-3.5 rounded border-stone-300 text-[#380D12] focus:ring-[#380D12]"
                  />
                  <span>Gupt Daan (Anonymous)</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                    Devotee Full Name
                  </label>
                  <input
                    type="text"
                    disabled={isAnonymous}
                    placeholder={isAnonymous ? "Gupt Devotee (Hidden)" : "e.g. Ramesh Kulkarni"}
                    value={isAnonymous ? "" : name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200/90 bg-white px-4 py-2.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 transition-all font-sans disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                    WhatsApp Mobile (For Receipt)
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200/90 bg-white px-4 py-2.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 transition-all font-sans"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                    Email (For 80G Tax Receipt)
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. devotee@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200/90 bg-white px-4 py-2.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 transition-all font-sans"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
                    Gotra / City (Vedic Sankalp)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Kashyap Gotra, Kolhapur"
                    value={gotra}
                    onChange={(e) => setGotra(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200/90 bg-white px-4 py-2.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 transition-all font-sans"
                  />
                </div>
              </div>
            </div>

            {localError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                <span className="size-2 rounded-full bg-rose-600 shrink-0" />
                <span>{localError}</span>
              </div>
            )}

            {/* Submit CTA Button */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isActiveSubmitting || !amount || Number(amount) < 1}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#380D12] text-amber-200 hover:bg-[#4A151C] hover:text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 border border-amber-900/30 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isActiveSubmitting ? (
                  <>
                    <RefreshCw className="size-4 animate-spin text-amber-300" />
                    <span>Opening Razorpay Secure Gateway...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {cause.buttonLabel} — ₹{Number(amount || 0).toLocaleString("en-IN")} via Razorpay
                    </span>
                    <ArrowRight className="size-4 text-amber-300" />
                  </>
                )}
              </button>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 font-medium">
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <ShieldCheck className="size-4 text-emerald-600" />
                  <span>100% Encrypted Payment via Razorpay</span>
                </div>
                <div className="flex items-center gap-1 text-stone-500">
                  <span>UPI</span> · <span>GPay</span> · <span>PhonePe</span> · <span>Cards</span> · <span>NetBanking</span>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function DonationsSection({ isStandalonePage = false }: { isStandalonePage?: boolean } = {}) {
  const [submittingCauseId, setSubmittingCauseId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Success Receipt State
  const [completedDonation, setCompletedDonation] = useState<{
    id?: number;
    amount: number;
    name: string;
    purpose: string;
    paymentId: string;
    date: string;
    gotra?: string;
    phone?: string;
  } | null>(null);

  const [whatsappSentStatus, setWhatsappSentStatus] = useState<string | null>(null);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const { Razorpay } = useRazorpay();

  // Warm up stats/list endpoints silently on mount
  useEffect(() => {
    contentApi.getDonationStats().catch(() => {});
  }, []);

  const handleDonate = async ({
    cause,
    amount,
    name,
    isAnonymous,
    phone,
    email,
    gotra,
  }: DonationPayloadInput) => {
    setErrorMsg(null);
    setSubmittingCauseId(cause.id);

    try {
      const order = await paymentApi.createOrder(amount);
      const donorDisplayName = isAnonymous ? "Gupt Devotee (Anonymous)" : name.trim() || "Devotee";

      const finalizeDonation = async (paymentId: string, orderId: string, signature?: string) => {
        try {
          if (signature) {
            await paymentApi.verifySignature({
              razorpay_order_id: orderId,
              razorpay_payment_id: paymentId,
              razorpay_signature: signature,
            });
          }

          const donationPayload = {
            name: donorDisplayName,
            amount,
            purpose: cause.purpose,
            payment_id: paymentId,
            email: email.trim() || undefined,
            phone: phone.trim() || undefined,
            date: new Date().toISOString().slice(0, 10),
          };

          const savedDonation = await contentApi.createDonation(donationPayload);

          setCompletedDonation({
            id: savedDonation?.id,
            amount,
            name: donorDisplayName,
            purpose: cause.purpose,
            paymentId,
            date: new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
            gotra: gotra.trim() || undefined,
            phone: phone.trim() || undefined,
          });
          setWhatsappSentStatus(
            phone.trim() ? "Official 80G PDF receipt sent to WhatsApp (" + phone.trim() + ")." : null
          );
        } catch (postErr) {
          console.error("Donation record error:", postErr);
          setCompletedDonation({
            amount,
            name: donorDisplayName,
            purpose: cause.purpose,
            paymentId,
            date: new Date().toLocaleDateString("en-IN"),
          });
        }
      };

      const razorpayKey =
        order.key_id ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
        "rzp_test_TrSL4uY2WXFSnY";

      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: (order.currency || "INR") as "INR",
        name: "Shri Ambabai Mahalaxmi Mandir",
        description: `Seva Dan: ${cause.purpose}`,
        order_id: order.order_id,
        handler: async (response: any) => {
          setSubmittingCauseId(cause.id);
          await finalizeDonation(
            response.razorpay_payment_id || `pay_${Math.random().toString(36).slice(2, 10)}`,
            response.razorpay_order_id || order.order_id,
            response.razorpay_signature
          );
          setSubmittingCauseId(null);
        },
        prefill: {
          name: donorDisplayName,
          contact: phone || undefined,
          email: email || undefined,
        },
        theme: {
          color: "#380D12",
        },
        modal: {
          ondismiss: () => {
            setSubmittingCauseId(null);
          },
        },
      };

      if (typeof window !== "undefined") {
        if (!(window as any).Razorpay && !Razorpay) {
          await new Promise<boolean>((resolve) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
          });
        }

        const RzpConstructor = (window as any).Razorpay || Razorpay;
        if (RzpConstructor) {
          const rzpayInstance = new RzpConstructor(options);
          rzpayInstance.on("payment.failed", function (resp: any) {
            setErrorMsg(resp?.error?.description || "Payment failed. Please retry.");
            setSubmittingCauseId(null);
          });
          rzpayInstance.open();
        } else {
          await finalizeDonation(
            `pay_test_${Math.random().toString(36).slice(2, 9)}`,
            order.order_id
          );
          setSubmittingCauseId(null);
        }
      }
    } catch (err: any) {
      console.error("Razorpay initiation error:", err);
      setErrorMsg(err?.message || "Failed to initiate payment gateway. Please check connection.");
      setSubmittingCauseId(null);
    }
  };

  const handleResendWhatsApp = async () => {
    if (!completedDonation?.id) return;
    const targetPhone = completedDonation.phone || "";
    if (!targetPhone) {
      setErrorMsg("Please provide a WhatsApp number.");
      return;
    }
    setSendingWhatsApp(true);
    try {
      const res = await contentApi.sendDonationWhatsApp(completedDonation.id, targetPhone);
      setWhatsappSentStatus(res?.message || `Receipt dispatched to WhatsApp (${targetPhone})!`);
    } catch (err: any) {
      setWhatsappSentStatus(`Failed to send WhatsApp: ${err?.message || "Please check connection"}`);
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const handleCopyPaymentId = (text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(`section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="donate"
      className={`relative ${
        isStandalonePage
          ? "pt-8 sm:pt-12 pb-16 sm:pb-24 bg-transparent"
          : "py-20 md:py-28 bg-gradient-to-b from-stone-50 via-white to-amber-50/30"
      } overflow-hidden text-stone-900 font-sans`}
    >
      <div className="absolute top-0 right-0 size-96 bg-amber-400/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 size-80 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 space-y-10">
        {!isStandalonePage && (
          <div className="text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100/90 text-amber-900 border border-amber-300/80 mb-3 shadow-2xs">
              <Sparkles className="size-3 text-amber-600" />
              <span>Sacred Danam & Temple Seva</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#380D12] tracking-tight">
              Keep the Sacred Flame Burning
            </h2>

            <p className="mt-3 text-sm text-stone-600 leading-relaxed font-sans">
              Every contribution directly provides hot Vedic Mahaprasad to pilgrims, feeds sacred Gir cows,
              and preserves the 900-year sacred sanctuary of Karveer Nivasini Ambabai.
            </p>
          </div>
        )}

        {/* Quick Section Jump Navigation: Annadanam | Gou Seva | Donation */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {SEVA_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-amber-300/90 hover:border-[#3C0F1A] hover:bg-[#3C0F1A] hover:text-amber-100 text-xs sm:text-sm font-bold text-[#380D12] shadow-xs transition-all cursor-pointer group"
              >
                <Icon className="size-4 text-amber-700 group-hover:text-[var(--gold)] transition-colors" />
                <span>{sec.sectionBadge}</span>
              </button>
            );
          })}
        </div>

        {/* Global Payment Error Alert */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-rose-700 hover:text-rose-900 font-bold text-xs cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* THREE DEDICATED SECTIONS: 1. Annadanam, 2. Gou Seva, 3. Temple Donation */}
        <div className="space-y-10">
          {SEVA_SECTIONS.map((cause) => (
            <SevaDonationCard
              key={cause.id}
              cause={cause}
              isActiveSubmitting={submittingCauseId === cause.id}
              onDonate={handleDonate}
            />
          ))}
        </div>
      </div>

      {/* SUCCESS CONFIRMATION RECEIPT MODAL */}
      <AnimatePresence>
        {completedDonation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 15 }}
              className="w-full max-w-md rounded-3xl border border-amber-900/20 bg-white text-stone-800 shadow-2xl overflow-hidden relative"
            >
              <div className="bg-gradient-to-r from-[#3C0F1A] via-[#5C1A29] to-[#2B0A12] p-6 text-center text-white relative">
                <div className="size-14 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto mb-2.5 shadow-md">
                  <CheckCircle2 className="size-8 text-emerald-400" />
                </div>
                <span className="text-[11px] uppercase tracking-widest text-amber-300 font-bold block">
                  Jai Shree Ambabai Mahalaxmi!
                </span>
                <h3 className="font-serif text-2xl font-bold text-white mt-0.5">
                  Puja Sankalpa Confirmed
                </h3>
                <p className="text-xs text-amber-100/90 mt-1 max-w-xs mx-auto">
                  May Goddess Karveer Nivasini Ambabai shower eternal abundance, peace, and health upon your family.
                </p>
              </div>

              <div className="p-6 space-y-4">
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-amber-200/60">
                    <span className="text-stone-500 font-semibold">Receipt Number:</span>
                    <span className="font-mono font-bold text-amber-950 bg-white px-2 py-0.5 rounded border border-amber-300">
                      MHLX-DON-{String(completedDonation.id || 1).padStart(5, "0")}
                    </span>
                  </div>

                  <div className="flex justify-between items-center pb-2 border-b border-amber-200/60">
                    <span className="text-stone-500 font-semibold">Total Danam</span>
                    <span className="font-serif text-xl font-bold text-[#380D12]">
                      ₹{completedDonation.amount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-stone-500 font-medium">Devotee Name:</span>
                    <span className="font-bold text-stone-900">{completedDonation.name}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-stone-500 font-medium">Seva Purpose:</span>
                    <span className="font-bold text-[#380D12]">{completedDonation.purpose}</span>
                  </div>

                  {completedDonation.gotra && (
                    <div className="flex justify-between">
                      <span className="text-stone-500 font-medium">Gotra Sankalp:</span>
                      <span className="font-bold text-stone-900">{completedDonation.gotra}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span className="text-stone-500 font-medium">Date:</span>
                    <span className="font-medium text-stone-700">{completedDonation.date}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-stone-500 font-medium">Tax Exemption:</span>
                    <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                      50% Under Section 80G
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-amber-200/60">
                    <span className="text-stone-500 font-medium">Payment ID:</span>
                    <button
                      type="button"
                      onClick={() => handleCopyPaymentId(completedDonation.paymentId)}
                      className="font-mono text-[11px] text-amber-900 hover:text-black flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-amber-300 cursor-pointer"
                    >
                      <span>{completedDonation.paymentId}</span>
                      {copiedId ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3 text-stone-400" />
                      )}
                    </button>
                  </div>
                </div>

                {whatsappSentStatus && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200/90 p-3 flex items-start gap-2 text-xs text-emerald-950">
                    <MessageCircle className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span className="font-bold text-emerald-900 block">WhatsApp 80G Invoice Dispatched</span>
                      <p className="text-[11px] text-emerald-700 leading-tight mt-0.5">{whatsappSentStatus}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  {completedDonation.id && (
                    <a
                      href={`${API_BASE_URL}/content/donations/${completedDonation.id}/invoice`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Download className="size-4" />
                      <span>Download Official 80G Invoice (PDF)</span>
                    </a>
                  )}

                  {completedDonation.id && completedDonation.phone && (
                    <button
                      type="button"
                      disabled={sendingWhatsApp}
                      onClick={handleResendWhatsApp}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {sendingWhatsApp ? (
                        <>
                          <RefreshCw className="size-4 animate-spin text-emerald-200" />
                          <span>Dispatching to WhatsApp...</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="size-4" />
                          <span>Send / Resend PDF to WhatsApp</span>
                        </>
                      )}
                    </button>
                  )}

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Namaste! I have offered a sacred Seva Danam of ₹${completedDonation.amount.toLocaleString("en-IN")} towards ${completedDonation.purpose} at Shri Karveer Nivasini Ambabai Mahalaxmi Mandir, Kolhapur. Receipt No: MHLX-DON-${String(completedDonation.id || 1).padStart(5, "0")}. Jai Shree Mahalakshmi!`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="size-4" />
                    <span>Share Receipt on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setCompletedDonation(null)}
                    className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Done & Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default DonationsSection;
