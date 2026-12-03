"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MessageSquarePlus, Sparkles, Star, X } from "lucide-react";
import { contentApi } from "@/src/lib/api";
import { toast } from "sonner";

export interface CompletedBookingForTestimonial {
  id: number;
  bookingRef: string;
  pujaTitle: string;
  userName?: string | null;
  service_slug?: string | null;
}

interface PujaTestimonialModalProps {
  booking: CompletedBookingForTestimonial | null;
  defaultName?: string;
  defaultCity?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function PujaTestimonialModal({
  booking,
  defaultName,
  defaultCity,
  onClose,
  onSuccess,
}: PujaTestimonialModalProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (booking) {
      const candidateName =
        (booking.userName && booking.userName !== "Devotee" ? booking.userName : "") ||
        (defaultName && defaultName !== "Devotee" ? defaultName : "") ||
        "";
      setName(candidateName);
      setRole(defaultCity ? `Devotee, ${defaultCity}` : "");
      setRating(5);
      setText("");
    }
  }, [booking, defaultName, defaultCity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;

    const trimmedText = text.trim();
    if (!trimmedText) {
      toast.error("Please share your puja experience before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await contentApi.createTestimonial({
        name: name.trim() || "Devotee",
        role: role.trim() || "Verified Devotee",
        text: trimmedText,
        puja_name: booking.pujaTitle,
        booking_id: booking.id,
        booking_ref: booking.bookingRef,
        rating,
      });
      toast.success(
        res?.message ||
          "Thank you! Your testimonial has been submitted for admin approval."
      );
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit testimonial. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {booking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && onClose()}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl border border-amber-300/70 bg-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#3C0F1A] via-[#5C1A29] to-[#2B0A12] px-6 py-4 text-white flex items-center justify-between border-b border-[var(--gold)]/30 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-[var(--gold)]/20 border border-[var(--gold)]/40 text-[var(--gold)] flex items-center justify-center shrink-0">
                  <MessageSquarePlus className="size-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-gradient-gold">
                    Add Puja Testimonial
                  </h3>
                  <p className="text-[11px] text-amber-100/75">
                    Share your sacred ritual experience for website devotees
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 rounded-full text-amber-100/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4 text-stone-800">
                {/* Completed Puja Badge */}
                <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-amber-800 block">
                      Completed Puja
                    </span>
                    <div className="font-serif font-bold text-sm text-[#3C0F1A] mt-0.5 flex items-center gap-1.5">
                      <Sparkles className="size-3.5 text-amber-700 shrink-0" />
                      <span>{booking.pujaTitle}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-amber-900 bg-white px-2.5 py-1 rounded-lg border border-amber-200 shrink-0">
                    {booking.bookingRef}
                  </span>
                </div>

                {/* Star Rating */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Your Experience Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 rounded-lg hover:bg-amber-50 transition-transform active:scale-90 cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`size-6 transition-colors ${
                            star <= rating
                              ? "text-amber-500 fill-amber-400"
                              : "text-stone-300"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-stone-500">
                      {rating}/5 Stars
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Devotee Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rajesh Kulkarni"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      City / Role (Optional)
                    </label>
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Devotee, Pune"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Your Testimonial / Experience <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`Share how you felt after completing ${booking.pujaTitle}...`}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none resize-none"
                  />
                  <p className="text-[11px] text-stone-500 mt-1.5">
                    Note: After admin approval, your testimonial will be displayed on the temple landing page and puja reviews.
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !text.trim()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#3C0F1A] to-[#5C1A29] text-amber-200 hover:text-white text-xs font-bold shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {submitting && <Loader2 className="size-3.5 animate-spin" />}
                  <span>Submit Testimonial</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
