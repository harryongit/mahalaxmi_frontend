"use client";

import React from "react";
import {
  X,
  User,
  Phone,
  MapPin,
  Sparkles,
  Calendar,
  Heart,
  Receipt,
} from "lucide-react";
import { BookingStatusBadge, formatBookingDate } from "./BookingDetailModal";
import type { DevoteeUser, SevaBooking } from "./admin-context";

interface DevoteeDetailModalProps {
  devotee: DevoteeUser | null;
  bookings?: SevaBooking[];
  onClose: () => void;
}

function last10Digits(value?: string | null): string {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

function isPostalAddress(addr?: string | null): boolean {
  const s = String(addr || "").trim();
  return Boolean(s && !s.toLowerCase().includes("sanctum distribution"));
}

export function DevoteeDetailModal({
  devotee,
  bookings = [],
  onClose,
}: DevoteeDetailModalProps) {
  if (!devotee) return null;

  const devoteeIdStr = String(devotee.id || "").trim();
  const devoteeMob10 = last10Digits(devotee.mobile);

  // Combine backend-attached devotee.bookings with allBookings filtered by user_id or mobile
  const bookingMap = new Map<string, SevaBooking>();
  for (const b of devotee.bookings || []) {
    const key = b.bookingRef || String(b.id);
    bookingMap.set(key, b);
  }
  for (const b of bookings) {
    const byId = b.user_id != null && String(b.user_id) === devoteeIdStr;
    const byMob =
      Boolean(devoteeMob10) &&
      (last10Digits(b.mobile) === devoteeMob10 ||
        last10Digits(b.whatsapp) === devoteeMob10);
    if (byId || byMob) {
      const key = b.bookingRef || String(b.id);
      if (!bookingMap.has(key)) bookingMap.set(key, b);
    }
  }
  const devoteeBookings = Array.from(bookingMap.values()).sort(
    (a, b) => Number(b.id || 0) - Number(a.id || 0)
  );

  // Full Aashirwad Box delivery address: structured fields on devotee or postal address from booking
  const structuredParts = [
    devotee.house_no,
    devotee.road_area,
    devotee.landmark ? `Near ${devotee.landmark}` : null,
    devotee.city,
    devotee.state,
    devotee.pin_code ? `PIN - ${devotee.pin_code}` : null,
  ]
    .map((p) => String(p || "").trim())
    .filter(Boolean);

  const hasStructuredAddress = structuredParts.length > 0;
  const bookingPostalAddress =
    devoteeBookings.find((b) => isPostalAddress(b.address))?.address || "";
  const fullAashirwadAddress = hasStructuredAddress
    ? structuredParts.join(", ")
    : isPostalAddress(devotee.address)
    ? String(devotee.address).trim()
    : isPostalAddress(bookingPostalAddress)
    ? bookingPostalAddress.trim()
    : "";

  const paidBookingsCount = devoteeBookings.length || devotee.totalBookings || 0;
  const computedSpent =
    devoteeBookings.length > 0
      ? devoteeBookings
          .filter(
            (b) =>
              b.paymentStatus === "Paid & Confirmed" ||
              b.paymentStatus === "Completed"
          )
          .reduce((acc, b) => acc + Number(b.amount || 0), 0)
      : Number(devotee.totalSpent || 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden text-stone-800"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-[#380D12] text-amber-300 font-serif font-bold text-base flex items-center justify-center border border-amber-400/40 shrink-0">
              {((devotee.name || "Devotee").trim().charAt(0) || "D").toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#380D12] leading-tight truncate">
                {devotee.name && devotee.name.trim() ? devotee.name : "Devotee"}
              </h3>
              <p className="text-[11px] font-mono text-stone-500 mt-0.5 truncate">
                {devotee.mobile || "No mobile"} • Registered {devotee.regDate || "—"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-stone-200/80 text-stone-500 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {/* 1. Devotee Profile Details */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#380D12] font-bold text-[11px] uppercase tracking-wider">
                <User className="size-3.5 text-amber-700" />
                <span>Devotee Details</span>
              </div>
              {devotee.status && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                  {devotee.status}
                </span>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-stone-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                  Full Name
                </span>
                <span className="font-bold text-stone-900 text-sm">
                  {devotee.name && devotee.name.trim() ? devotee.name : "Devotee"}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-stone-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                  Mobile Number
                </span>
                <span className="font-mono font-semibold text-stone-800 flex items-center gap-1.5 mt-0.5">
                  <Phone className="size-3.5 text-stone-400" />
                  <span>{devotee.mobile || "—"}</span>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-stone-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                  Gotra
                </span>
                <span className="font-bold text-stone-900 flex items-center gap-1.5 mt-0.5">
                  <Heart className="size-3.5 text-amber-700" />
                  <span>{devotee.gotra && devotee.gotra.trim() ? devotee.gotra : "Not provided"}</span>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-stone-200/80">
                <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                  Seva Summary
                </span>
                <span className="font-bold text-[#380D12] mt-0.5 block">
                  {paidBookingsCount} Puja{paidBookingsCount === 1 ? "" : "s"} • ₹
                  {computedSpent.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Full Address for Aashirwad Box */}
          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
            <div className="flex items-center gap-2 text-amber-950 font-bold text-[11px] uppercase tracking-wider">
              <MapPin className="size-3.5 text-amber-800" />
              <span>Full Address for Aashirwad Box</span>
            </div>

            {fullAashirwadAddress ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-white border border-amber-200/80">
                  <span className="text-[10px] text-stone-500 uppercase font-semibold block mb-1">
                    Complete Postal Address
                  </span>
                  <p className="text-stone-900 font-semibold leading-relaxed">
                    {fullAashirwadAddress}
                  </p>
                </div>

                {hasStructuredAddress && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {devotee.house_no && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200/70">
                        <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                          House / Flat No.
                        </span>
                        <span className="font-semibold text-stone-800">
                          {devotee.house_no}
                        </span>
                      </div>
                    )}
                    {devotee.road_area && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200/70">
                        <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                          Road / Area
                        </span>
                        <span className="font-semibold text-stone-800">
                          {devotee.road_area}
                        </span>
                      </div>
                    )}
                    {devotee.landmark && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200/70">
                        <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                          Landmark
                        </span>
                        <span className="font-semibold text-stone-800">
                          {devotee.landmark}
                        </span>
                      </div>
                    )}
                    {devotee.city && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200/70">
                        <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                          City
                        </span>
                        <span className="font-semibold text-stone-800">
                          {devotee.city}
                        </span>
                      </div>
                    )}
                    {devotee.state && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200/70">
                        <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                          State
                        </span>
                        <span className="font-semibold text-stone-800">
                          {devotee.state}
                        </span>
                      </div>
                    )}
                    {devotee.pin_code && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200/70">
                        <span className="text-[10px] text-stone-500 uppercase font-semibold block">
                          PIN Code
                        </span>
                        <span className="font-mono font-bold text-stone-900">
                          {devotee.pin_code}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-white border border-amber-200/80 text-stone-500 italic">
                Not opted / No postal address entered by devotee.
              </div>
            )}
          </div>

          {/* 3. Devotee's Puja Bookings */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#380D12] font-bold text-[11px] uppercase tracking-wider">
                <Receipt className="size-3.5 text-amber-700" />
                <span>Puja Bookings ({devoteeBookings.length})</span>
              </div>
            </div>

            {devoteeBookings.length === 0 ? (
              <div className="p-4 rounded-xl bg-white border border-stone-200/80 text-center text-stone-500">
                No puja bookings recorded for this devotee yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {devoteeBookings.map((b) => (
                  <div
                    key={b.bookingRef || b.id}
                    className="p-3.5 rounded-xl bg-white border border-stone-200/90 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                            {b.bookingRef}
                          </span>
                          <span className="font-bold text-sm text-[#3C0F1A]">
                            {b.pujaTitle || "Temple Seva"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="size-3 text-amber-700" />
                            <span>Slot: {formatBookingDate(b.pujaSlotDate)}</span>
                          </span>
                          {b.gotra && (
                            <span>
                              Gotra: <strong className="text-stone-700">{b.gotra}</strong>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <BookingStatusBadge status={b.paymentStatus} />
                        <span className="font-serif font-bold text-sm text-amber-950">
                          ₹{Number(b.amount || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {(b.sankalp || b.addons || isPostalAddress(b.address)) && (
                      <div className="pt-2 border-t border-stone-100 space-y-1 text-[11px] text-stone-600">
                        {b.sankalp && (
                          <div>
                            <span className="font-semibold text-stone-700">Sankalpa:</span>{" "}
                            <span>{b.sankalp}</span>
                          </div>
                        )}
                        {b.addons && b.addons !== "None" && (
                          <div className="flex items-center gap-1">
                            <Sparkles className="size-3 text-amber-700 shrink-0" />
                            <span>
                              <strong className="text-stone-700">Add-ons:</strong> {b.addons}
                            </span>
                          </div>
                        )}
                        {isPostalAddress(b.address) && (
                          <div className="flex items-start gap-1">
                            <MapPin className="size-3 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-stone-700">Aashirwad Box Address:</strong>{" "}
                              {b.address}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-stone-200 bg-stone-50/80 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-bold text-stone-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

