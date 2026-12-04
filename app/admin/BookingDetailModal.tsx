"use client";

import React, { useState } from "react";
import {
  X,
  Copy,
  Check,
  MessageCircle,
  MapPin,
  Gift,
  Sparkles,
  Calendar,
  Phone,
  User,
  CreditCard,
  Users,
  Heart,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { adminCalendarApi } from "@/src/lib/api";
import { toast } from "sonner";
import type { SevaBooking } from "./admin-context";
import { buildGoogleCalendarTemplateUrl } from "./BookingCalendarView";

export function formatBookingDate(value?: string | null): string {
  if (!value) return "—";
  const raw = String(value).trim();
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function BookingStatusBadge({ status }: { status?: string }) {
  const s = status || "Pending Recitation";
  const lower = s.toLowerCase();

  let badgeClass = "bg-blue-50 text-blue-800 border-blue-200";
  let dotClass = "bg-blue-500";

  if (s === "Completed") {
    badgeClass = "bg-emerald-50 text-emerald-800 border-emerald-200";
    dotClass = "bg-emerald-500";
  } else if (s === "Paid & Confirmed") {
    badgeClass = "bg-amber-50 text-amber-900 border-amber-300";
    dotClass = "bg-amber-500";
  } else if (lower.includes("fail") || lower.includes("cancel")) {
    badgeClass = "bg-rose-50 text-rose-700 border-rose-200";
    dotClass = "bg-rose-500";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${badgeClass}`}
    >
      <span className={`size-1.5 rounded-full shrink-0 ${dotClass}`} />
      <span>{s}</span>
    </span>
  );
}

interface BookingDetailModalProps {
  booking: SevaBooking | null;
  onClose: () => void;
  onUpdateStatus?: (
    bookingId: string,
    bookingRef: string,
    newStatus: SevaBooking["paymentStatus"]
  ) => Promise<void> | void;
}

export function BookingDetailModal({
  booking,
  onClose,
  onUpdateStatus,
}: BookingDetailModalProps) {
  const [syncingCal, setSyncingCal] = useState(false);

  if (!booking) return null;

  const cleanMobile = (booking.mobile || "").replace(/\D/g, "").slice(-10);
  const cleanWhatsapp = (booking.whatsapp || booking.mobile || "").replace(/\D/g, "").slice(-10);

  const addonItems = (booking.addons || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const hasPostalAddress =
    booking.address &&
    booking.address.trim() &&
    !booking.address.toLowerCase().includes("sanctum distribution");

  const handleCopyRef = () => {
    if (!booking.bookingRef) return;
    navigator.clipboard.writeText(booking.bookingRef);
    toast.success("Booking reference copied");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden text-stone-800"
      >
        {/* Fixed Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-xl bg-[#380D12] text-amber-300 flex items-center justify-center shrink-0">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#380D12] leading-tight">
                Seva Booking Details
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-900 bg-amber-100/80 hover:bg-amber-200/80 border border-amber-300/80 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                  title="Copy Booking Ref"
                >
                  <span>{booking.bookingRef}</span>
                  <Copy className="size-2.5" />
                </button>
                <BookingStatusBadge status={booking.paymentStatus} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full border border-stone-200 bg-white hover:bg-stone-100 text-stone-500 hover:text-stone-900 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4 text-xs [scrollbar-width:thin] [scrollbar-color:rgba(120,53,15,0.28)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-amber-900/25 hover:[&::-webkit-scrollbar-thumb]:bg-amber-900/45">
          {/* Top Seva Summary Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#3C0F1A] via-[#4D1624] to-[#2B0A12] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-amber-400/25 shadow-sm">
            <div className="space-y-1 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--gold)] block">
                Sacred Seva / Puja
              </span>
              <h4 className="font-serif text-lg sm:text-xl font-bold text-white leading-snug">
                {booking.pujaTitle || "Temple Seva"}
              </h4>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-amber-100/80 pt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5 text-[var(--gold)]" />
                  <span>Slot: <strong className="text-white">{formatBookingDate(booking.pujaSlotDate)}</strong></span>
                </span>
                <span className="text-amber-300/40">•</span>
                <span>Booked: <strong className="text-white">{formatBookingDate(booking.bookingDate)}</strong></span>
              </div>
            </div>

            <div className="sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
              <span className="text-[10px] uppercase tracking-wider text-amber-200/80 block font-semibold">
                Total Dakshina
              </span>
              <span className="font-serif text-2xl sm:text-3xl font-bold text-[var(--gold)] tabular-nums">
                ₹{Number(booking.amount || 0).toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* 1. Devotee & Contact Information */}
          <div className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200 space-y-3">
            <div className="flex items-center gap-2 text-stone-800 font-bold text-[11px] uppercase tracking-wider">
              <User className="size-3.5 text-amber-800" />
              <span>Devotee &amp; Contact Information</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-stone-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">Full Name</span>
                <strong className="text-stone-900 text-sm block mt-0.5">{booking.userName || "—"}</strong>
              </div>

              <div className="p-3 rounded-xl bg-white border border-stone-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">Primary Mobile</span>
                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-stone-900 text-sm mt-0.5">
                  <Phone className="size-3.5 text-stone-400" />
                  <span>{cleanMobile ? `+91 ${cleanMobile}` : booking.mobile || "—"}</span>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-stone-200/80 sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                    WhatsApp Updates Number
                  </span>
                  <span className="font-mono font-bold text-emerald-800 text-sm">
                    {cleanWhatsapp ? `+91 ${cleanWhatsapp}` : "Not provided"}
                  </span>
                </div>

                {cleanWhatsapp && (
                  <a
                    href={`https://wa.me/91${cleanWhatsapp}?text=${encodeURIComponent(
                      `Jai Shri Mahalaxmi! Regarding your seva booking ${booking.bookingRef} for ${booking.pujaTitle}...`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <MessageCircle className="size-3.5" />
                    <span>Message on WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 2. Ritual, Gotra & Sankalpa */}
          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
            <div className="flex items-center gap-2 text-amber-950 font-bold text-[11px] uppercase tracking-wider">
              <Heart className="size-3.5 text-amber-800" />
              <span>Ritual, Gotra &amp; Sankalpa Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-amber-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">Devotee Gotra</span>
                <strong className="text-amber-900 text-sm block mt-0.5">{booking.gotra || "Kashyapa"}</strong>
              </div>

              <div className="p-3 rounded-xl bg-white border border-amber-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold flex items-center gap-1">
                  <Users className="size-3 text-amber-700" />
                  <span>Participating Family Members</span>
                </span>
                <span className="text-stone-800 font-medium block mt-0.5">
                  {booking.familyMembers?.trim() || "Not Provided"}
                </span>
              </div>

              <div className="sm:col-span-2 p-3 rounded-xl bg-white border border-amber-200/80">
                <span className="text-[10px] text-amber-800 uppercase font-bold block">
                  Sacred Sankalpa / Prayer Intention
                </span>
                <p className="text-stone-800 font-medium mt-1 italic leading-relaxed">
                  &ldquo;{booking.sankalp?.trim() || "Family Health, Prosperity & Well-being"}&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* 3. Offerings & Delivery Address */}
          <div className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200 space-y-3">
            <div className="flex items-center gap-2 text-stone-800 font-bold text-[11px] uppercase tracking-wider">
              <Gift className="size-3.5 text-amber-800" />
              <span>Add-on Offerings &amp; Prasad Delivery</span>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-white border border-stone-200/80 space-y-1.5">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                  Included Add-ons / Aashirwad Box
                </span>
                {addonItems.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {addonItems.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 font-semibold text-[11px]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-stone-500 italic block">Standard Seva (No add-ons selected)</span>
                )}
              </div>

              <div className="p-3 rounded-xl bg-white border border-stone-200/80 space-y-1">
                <span className="text-[10px] text-stone-500 uppercase font-semibold flex items-center gap-1">
                  <MapPin className="size-3 text-amber-800" />
                  <span>Prasad / Aashirwad Box Delivery</span>
                </span>
                <p
                  className={`font-medium leading-relaxed ${
                    hasPostalAddress ? "text-stone-900" : "text-stone-500 italic"
                  }`}
                >
                  {booking.address?.trim() || "Sanctum distribution (No postal shipping)"}
                </p>
              </div>
            </div>
          </div>

          {/* 4. Payment & Gateway Details */}
          <div className="p-4 rounded-2xl bg-stone-900 text-white space-y-2.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-[11px] uppercase tracking-wider">
              <CreditCard className="size-3.5" />
              <span>Payment &amp; Gateway Record</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-[10px] text-stone-400 uppercase block">Amount</span>
                <strong className="text-base text-[var(--gold)] font-serif tabular-nums">
                  ₹{Number(booking.amount || 0).toLocaleString("en-IN")}
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-stone-400 uppercase block">Mode</span>
                <span className="font-semibold text-stone-100">{booking.paymentMode || "Razorpay"}</span>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-[10px] text-stone-400 uppercase block">Transaction ID</span>
                <span className="font-mono text-[11px] text-amber-200 break-all">
                  {booking.transactionId || "—"}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-[10px] text-stone-400 uppercase block">Status</span>
                <span className="font-bold text-emerald-400">{booking.paymentStatus || "—"}</span>
              </div>
            </div>
          </div>

          {/* 5. Google Calendar Sync Status */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-amber-950 font-bold text-[11px] uppercase tracking-wider">
                <Calendar className="size-3.5 text-amber-800" />
                <span>Google Calendar Event Sync</span>
              </div>
              <p className="text-xs text-stone-600">
                {booking.calendar_sync_status === "synced"
                  ? "Scheduled automatically on connected Google Calendar."
                  : booking.calendar_sync_status === "failed"
                  ? booking.calendar_sync_error || "Google Calendar sync failed."
                  : "Not synced to Google Calendar yet."}
              </p>
            </div>

            {booking.calendar_sync_status === "synced" && booking.google_event_link ? (
              <a
                href={booking.google_event_link}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <span>Open in Google Calendar</span>
                <ExternalLink className="size-3.5" />
              </a>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildGoogleCalendarTemplateUrl(booking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Calendar className="size-3.5" />
                  <span>Add Event to Google Calendar</span>
                  <ExternalLink className="size-3" />
                </a>
                <button
                  type="button"
                  disabled={syncingCal}
                  onClick={async () => {
                    setSyncingCal(true);
                    try {
                      const status = await adminCalendarApi.getStatus(
                        typeof window !== "undefined" ? `${window.location.origin}/admin/users` : undefined
                      );
                      if (!status?.connected) {
                        toast.info("Auto-sync needs 1-time Google OAuth or Service Account setup in Calendar View; use 'Add Event to Google Calendar' right beside this button anytime!");
                        return;
                      }
                      await adminCalendarApi.syncBooking(booking.bookingRef);
                      toast.success(`Synced ${booking.bookingRef} to Google Calendar!`);
                    } catch (err: any) {
                      toast.error(err?.message || "Failed syncing booking to Google Calendar.");
                    } finally {
                      setSyncingCal(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#380D12] hover:bg-[#4D1624] text-amber-200 font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`size-3.5 ${syncingCal ? "animate-spin" : ""}`} />
                  <span>{syncingCal ? "Syncing..." : "Auto-Sync"}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="px-6 py-4 border-t border-stone-200 bg-stone-50/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {onUpdateStatus ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-stone-500 font-semibold mr-1">Update Status:</span>
              <button
                type="button"
                disabled={booking.paymentStatus === "Paid & Confirmed"}
                onClick={() => onUpdateStatus(booking.id, booking.bookingRef, "Paid & Confirmed")}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-xs cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Paid &amp; Confirmed
              </button>
              <button
                type="button"
                disabled={booking.paymentStatus === "Completed"}
                onClick={() => onUpdateStatus(booking.id, booking.bookingRef, "Completed")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Check className="size-3.5" />
                <span>Mark Completed</span>
              </button>
            </div>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white border border-stone-300 text-stone-700 font-bold text-xs hover:bg-stone-100 cursor-pointer transition-colors ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

