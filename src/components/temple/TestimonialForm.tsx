"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { bookingApi, contentApi, serviceApi } from "@/src/lib/api";
import { useAuth } from "@/src/context/AuthContext";
import { formatDate } from "@/src/lib/utils";
import { toast } from "sonner";

const DISMISSED_STORAGE_KEY = "mahalaxmi_dismissed_puja_feedback_ids";

interface SharedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDismissForSession?: () => void;
  variant: "notification" | "manual";
  completedUnreviewed: any[];
  user: any;
  isLoggedIn: boolean;
  onRequireLogin: () => void;
}

function SharedTestimonialModal({
  isOpen,
  onClose,
  onDismissForSession,
  variant,
  completedUnreviewed,
  user,
  isLoggedIn,
  onRequireLogin,
}: SharedModalProps) {
  const queryClient = useQueryClient();
  const { data: services = [] } = useQuery({
    queryKey: ["services"],
    queryFn: () => serviceApi.getServices(),
    enabled: isOpen,
  });

  const [selectedKey, setSelectedKey] = useState<string>("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setIsSuccess(false);
    setError("");
    setText("");
    setRating(5);

    const userName =
      user?.name && String(user.name).trim() && user.name !== "Devotee" && !String(user.name).startsWith("gAAAAA")
        ? String(user.name).trim()
        : "";
    const firstCompleted = completedUnreviewed[0];
    setName(
      userName ||
        (firstCompleted?.userName && firstCompleted.userName !== "Devotee"
          ? String(firstCompleted.userName).trim()
          : "")
    );
    setRole(user?.city && String(user.city).trim() ? `Devotee, ${String(user.city).trim()}` : "");

    if (firstCompleted) {
      setSelectedKey(`booking:${firstCompleted.id}`);
    } else {
      setSelectedKey("");
    }
  }, [isOpen, completedUnreviewed, user]);

  const activeCompletedBooking = useMemo(() => {
    if (!selectedKey.startsWith("booking:")) return null;
    const bid = Number(selectedKey.replace("booking:", ""));
    return completedUnreviewed.find((b) => Number(b.id) === bid) || null;
  }, [selectedKey, completedUnreviewed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = text.trim();
    if (!trimmedText) {
      setError("Please share your experience or blessing.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let pujaName: string | undefined;
      let serviceId: number | undefined;
      let bookingId: number | undefined;
      let bookingRef: string | undefined;

      if (activeCompletedBooking) {
        pujaName = activeCompletedBooking.pujaTitle;
        bookingId = activeCompletedBooking.id;
        bookingRef = activeCompletedBooking.bookingRef;
      } else if (selectedKey.startsWith("service:")) {
        const sid = Number(selectedKey.replace("service:", ""));
        const svc = Array.isArray(services)
          ? services.find((s: any) => Number(s.id) === sid)
          : null;
        if (svc) {
          pujaName = svc.title;
          serviceId = svc.id;
        }
      }

      const res = await contentApi.createTestimonial({
        name: name.trim() || "Devotee",
        role: role.trim() || "Devotee",
        text: trimmedText,
        puja_name: pujaName,
        service_id: serviceId,
        booking_id: bookingId,
        booking_ref: bookingRef,
        rating,
      });

      await queryClient.invalidateQueries({ queryKey: ["user", "bookings"] });
      toast.success(
        res?.message || "Thank you! Your feedback has been sent for admin approval."
      );
      setIsSuccess(true);
    } catch (err: any) {
      setError(err?.message || "Failed to submit testimonial. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    if (loading) return;
    if (onDismissForSession) {
      onDismissForSession();
    } else {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-stone-950/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 18 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col bg-[#FAF8F5] rounded-3xl overflow-hidden shadow-2xl border border-amber-300/80"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#3C0F1A] via-[#5C1A29] to-[#2B0A12] px-6 py-4 text-white flex items-center justify-between border-b border-[var(--gold)]/30 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-2xl bg-[var(--gold)]/20 border border-[var(--gold)]/40 text-[var(--gold)] flex items-center justify-center shrink-0">
                  {variant === "notification" ? (
                    <Bell className="size-5 animate-bounce" />
                  ) : (
                    <MessageSquarePlus className="size-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--gold)]">
                    {variant === "notification"
                      ? "Completed Puja Notification"
                      : "Voices of Devotees"}
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-white truncate">
                    {variant === "notification"
                      ? "Share Your Puja Feedback"
                      : "Add Testimonial"}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                disabled={loading}
                className="p-1.5 rounded-full text-amber-100/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="size-5" />
              </button>
            </div>

            {!isSuccess ? (
              <form
                onSubmit={handleSubmit}
                className="flex flex-col flex-1 min-h-0 overflow-hidden"
              >
                <div
                  data-lenis-prevent
                  className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4 text-stone-800"
                >
                  {variant === "notification" && activeCompletedBooking ? (
                    <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                          <CheckCircle2 className="size-3.5 text-emerald-600" />
                          <span>Puja Completed</span>
                        </span>
                        <span className="text-[11px] font-mono font-bold text-amber-900 bg-white px-2 py-0.5 rounded-md border border-amber-200">
                          {activeCompletedBooking.bookingRef}
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 leading-relaxed">
                        Jai Shree Mahalaxmi! Your sacred seva{" "}
                        <strong className="text-[#3C0F1A]">
                          {activeCompletedBooking.pujaTitle}
                        </strong>{" "}
                        ({formatDate(activeCompletedBooking.pujaSlotDate || activeCompletedBooking.bookingDate)}) has been completed. Please share your experience!
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Share your sacred puja or darshan experience at Shri Ambabai Mahalaxmi Mandir. Approved testimonials are featured on the website.
                    </p>
                  )}

                  {!isLoggedIn && variant === "manual" && (
                    <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3 flex items-center justify-between gap-3">
                      <span className="text-[11px] text-amber-950 font-medium">
                        Completed a puja booking? Sign in to link your completed puja automatically.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequireLogin();
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#3C0F1A] text-amber-200 hover:text-white text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        Sign In
                      </button>
                    </div>
                  )}

                  {error && (
                    <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl border border-rose-200">
                      {error}
                    </div>
                  )}

                  {/* Puja Selection (Completed Bookings first, then all Temple Pujas) */}
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-stone-700">
                      Select Puja / Seva (Puja Wise)
                    </label>
                    <select
                      value={selectedKey}
                      onChange={(e) => setSelectedKey(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-800 focus:border-amber-500 focus:outline-none cursor-pointer"
                    >
                      {completedUnreviewed.length > 0 && (
                        <optgroup label="Your Completed Pujas">
                          {completedUnreviewed.map((b) => (
                            <option key={`booking:${b.id}`} value={`booking:${b.id}`}>
                              ✓ {b.pujaTitle} ({b.bookingRef})
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {variant === "manual" && (
                        <>
                          <option value="">General Temple / Darshan Experience</option>
                          {Array.isArray(services) && services.length > 0 && (
                            <optgroup label="Temple Pujas & Sevas">
                              {services.map((s: any) => (
                                <option key={`service:${s.id}`} value={`service:${s.id}`}>
                                  🙏 {s.title}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </>
                      )}
                    </select>
                  </div>

                  {/* Star Rating */}
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-stone-700">
                      Your Rating
                    </label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-1 rounded-lg hover:bg-amber-100/60 transition-transform active:scale-90 cursor-pointer"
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
                      <label className="block text-xs font-bold mb-1.5 text-stone-700">
                        Your Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ramesh Patil"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-stone-700">
                        City / Role (Optional)
                      </label>
                      <input
                        type="text"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        placeholder="e.g. Devotee, Kolhapur"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-xs focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-stone-700">
                      Your Testimonial / Experience <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Write about how the puja, sankalpa, and blessings felt..."
                      rows={4}
                      className="w-full px-3.5 py-3 rounded-xl bg-white border border-stone-300 text-xs focus:border-amber-500 focus:outline-none resize-none"
                    />
                    <p className="text-[11px] text-stone-500 mt-1">
                      Submitted testimonials are reviewed by the temple admin before publishing on the website.
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleDismiss}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 text-xs font-semibold cursor-pointer"
                  >
                    {variant === "notification" ? "Remind Me Later" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !name.trim() || !text.trim()}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#3C0F1A] to-[#5C1A29] text-amber-200 hover:text-white font-bold text-xs shadow-md transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    <span>Submit Feedback</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-8 text-center space-y-4">
                <div className="size-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="size-8 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold text-stone-900">
                    Thank You! 🙏
                  </h3>
                  <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                    Your testimonial has been submitted successfully. It will appear on the landing page right after temple admin approval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (variant === "notification" && onDismissForSession) {
                      onDismissForSession();
                    } else {
                      onClose();
                    }
                  }}
                  className="mt-2 px-6 py-2.5 rounded-full bg-[#3C0F1A] text-amber-200 hover:text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Simple "Add Testimonial" button + modal for the Landing Page Testimonials section.
 */
export function TestimonialForm() {
  const { user, isLoggedIn, openLoginModal } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const { data: userBookings = [] } = useQuery({
    queryKey: ["user", "bookings"],
    queryFn: bookingApi.getUserBookings,
    enabled: isLoggedIn,
    staleTime: 10000,
  });

  const completedUnreviewed = useMemo(() => {
    const list = Array.isArray(userBookings) ? userBookings : [];
    return list.filter(
      (b: any) =>
        String(b?.paymentStatus || "").trim().toLowerCase() === "completed" &&
        !b?.testimonial_id
    );
  }, [userBookings]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#3C0F1A] to-[#5C1A29] text-amber-200 hover:text-white font-bold text-xs sm:text-sm hover:brightness-110 transition-all shadow-md border border-[var(--gold)]/40 cursor-pointer"
      >
        <MessageSquarePlus className="size-4 text-[var(--gold)]" />
        <span>Add Testimonial</span>
        {completedUnreviewed.length > 0 && (
          <span className="ml-0.5 px-2 py-0.5 rounded-full bg-[var(--gold)] text-[#2B0A12] text-[10px] font-extrabold">
            {completedUnreviewed.length} New
          </span>
        )}
      </button>

      <SharedTestimonialModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        variant="manual"
        completedUnreviewed={completedUnreviewed}
        user={user}
        isLoggedIn={isLoggedIn}
        onRequireLogin={openLoginModal}
      />
    </>
  );
}

/**
 * Automatic notification-style modal on the Landing Page prompting logged-in devotees
 * whose puja has been marked Completed to add their feedback without visiting booking history.
 */
export function CompletedPujaFeedbackNotification({ ready }: { ready: boolean }) {
  const { user, isLoggedIn, openLoginModal } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const { data: userBookings = [] } = useQuery({
    queryKey: ["user", "bookings"],
    queryFn: bookingApi.getUserBookings,
    enabled: isLoggedIn,
    staleTime: 5000,
    refetchOnMount: "always",
  });

  const completedUnreviewed = useMemo(() => {
    const list = Array.isArray(userBookings) ? userBookings : [];
    return list.filter(
      (b: any) =>
        String(b?.paymentStatus || "").trim().toLowerCase() === "completed" &&
        !b?.testimonial_id
    );
  }, [userBookings]);

  const unreviewedSignature = useMemo(
    () => completedUnreviewed.map((b: any) => b.id).join(","),
    [completedUnreviewed]
  );

  useEffect(() => {
    if (!ready || !isLoggedIn || completedUnreviewed.length === 0) {
      return;
    }

    try {
      const dismissedSig = sessionStorage.getItem(DISMISSED_STORAGE_KEY);
      if (dismissedSig === unreviewedSignature) {
        return;
      }
    } catch {
      // Ignore storage access failures
    }

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 700);

    return () => clearTimeout(timer);
  }, [ready, isLoggedIn, completedUnreviewed.length, unreviewedSignature]);

  const handleDismissForSession = () => {
    try {
      sessionStorage.setItem(DISMISSED_STORAGE_KEY, unreviewedSignature);
    } catch {
      // Ignore
    }
    setIsOpen(false);
  };

  return (
    <SharedTestimonialModal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      onDismissForSession={handleDismissForSession}
      variant="notification"
      completedUnreviewed={completedUnreviewed}
      user={user}
      isLoggedIn={isLoggedIn}
      onRequireLogin={openLoginModal}
    />
  );
}
