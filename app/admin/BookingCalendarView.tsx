"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
} from "lucide-react";
import { HiOutlineEye } from "react-icons/hi";
import type { SevaBooking } from "./admin-context";
import { BookingStatusBadge, formatBookingDate } from "./BookingDetailModal";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export function toIsoDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseBookingDateKey(
  slotDate?: string | null,
  bookingDate?: string | null
): string | null {
  for (const raw of [slotDate, bookingDate]) {
    if (!raw) continue;
    const s = String(raw).trim();
    if (!s) continue;

    const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      const y = Number(iso[1]);
      const m = Number(iso[2]);
      const day = Number(iso[3]);
      if (m >= 1 && m <= 12 && day >= 1 && day <= 31) {
        return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }

    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) {
      const day = Number(dmy[1]);
      const m = Number(dmy[2]);
      const y = Number(dmy[3]);
      if (m >= 1 && m <= 12 && day >= 1 && day <= 31) {
        return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }

    const dMonY = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
    if (dMonY) {
      const day = Number(dMonY[1]);
      const monIdx = MONTH_MAP[dMonY[2].slice(0, 3).toLowerCase()];
      const y = Number(dMonY[3]);
      if (monIdx !== undefined && day >= 1 && day <= 31) {
        return `${y}-${String(monIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }

    const parsed = new Date(s);
    if (!Number.isNaN(parsed.getTime())) {
      return toIsoDateKey(parsed);
    }
  }
  return null;
}

interface BookingCalendarViewProps {
  bookings: SevaBooking[];
  onSelectBooking: (booking: SevaBooking) => void;
  onUpdateStatus: (
    bookingId: string,
    bookingRef: string,
    newStatus: SevaBooking["paymentStatus"]
  ) => Promise<void> | void;
}

export function BookingCalendarView({
  bookings,
  onSelectBooking,
  onUpdateStatus,
}: BookingCalendarViewProps) {
  const todayKey = useMemo(() => toIsoDateKey(new Date()), []);
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);

  const { byDate, unscheduled } = useMemo(() => {
    const map = new Map<string, SevaBooking[]>();
    const unsched: SevaBooking[] = [];
    bookings.forEach((b) => {
      const key = parseBookingDateKey(b.pujaSlotDate, b.bookingDate);
      if (!key) {
        unsched.push(b);
        return;
      }
      const list = map.get(key) || [];
      list.push(b);
      map.set(key, list);
    });
    return { byDate: map, unscheduled: unsched };
  }, [bookings]);

  const calendarCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells: { date: Date; key: string; inCurrentMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + i
      );
      cells.push({
        date: cellDate,
        key: toIsoDateKey(cellDate),
        inCurrentMonth: cellDate.getMonth() === month,
      });
    }
    return cells;
  }, [cursorDate]);

  const monthStats = useMemo(() => {
    const prefix = `${cursorDate.getFullYear()}-${String(cursorDate.getMonth() + 1).padStart(2, "0")}-`;
    let count = 0;
    let amount = 0;
    byDate.forEach((list, k) => {
      if (!k.startsWith(prefix)) return;
      count += list.length;
      list.forEach((b) => {
        if (b.paymentStatus !== "Payment Failed") amount += Number(b.amount || 0);
      });
    });
    return { count, amount };
  }, [byDate, cursorDate]);

  const selectedDayBookings = useMemo(
    () => byDate.get(selectedDayKey) || [],
    [byDate, selectedDayKey]
  );

  const selectedDayRevenue = useMemo(
    () =>
      selectedDayBookings
        .filter((b) => b.paymentStatus !== "Payment Failed")
        .reduce((sum, b) => sum + Number(b.amount || 0), 0),
    [selectedDayBookings]
  );

  const goToMonth = (delta: number) => {
    setCursorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDayKey(toIsoDateKey(now));
  };

  return (
    <div className="space-y-5">
      {/* Clean Full-Width Monthly Calendar Grid */}
      <div className="rounded-3xl border border-stone-200 bg-white shadow-sm overflow-hidden">
        {/* Calendar Header Bar */}
        <div className="px-5 py-4 border-b border-stone-200 bg-gradient-to-r from-stone-50 to-amber-50/40 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#3C0F1A]">
                {cursorDate.toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold">
                {monthStats.count} {monthStats.count === 1 ? "Puja" : "Pujas"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                ₹{monthStats.amount.toLocaleString("en-IN")}
              </span>
            </div>

            {/* Status Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-stone-500 pt-0.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" /> Paid &amp; Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" /> Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-blue-500" /> Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-rose-500" /> Failed
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToMonth(-1)}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 shadow-2xs cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={goToToday}
              className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-amber-50 text-xs font-bold text-[#3C0F1A] shadow-2xs cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => goToMonth(1)}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 shadow-2xs cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Weekday Header Row */}
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] border-b border-stone-200 bg-stone-50">
              {WEEKDAYS.map((day, idx) => (
                <div
                  key={day}
                  className={`py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-stone-600 ${
                    idx < 6 ? "border-r border-stone-200/70" : ""
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* 6 Rows x 7 Columns = 42 Cells */}
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))]">
              {calendarCells.map((cell, idx) => {
                const dayBookings = byDate.get(cell.key) || [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedDayKey;
                const isLastCol = idx % 7 === 6;
                const isLastRow = idx >= 35;

                const dayTotal = dayBookings
                  .filter((b) => b.paymentStatus !== "Payment Failed")
                  .reduce((sum, b) => sum + Number(b.amount || 0), 0);

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => {
                      setSelectedDayKey(cell.key);
                      if (!cell.inCurrentMonth) {
                        setCursorDate(
                          new Date(cell.date.getFullYear(), cell.date.getMonth(), 1)
                        );
                      }
                    }}
                    className={`h-[112px] sm:h-[124px] p-2 text-left flex flex-col justify-between transition-colors cursor-pointer min-w-0 relative ${
                      !isLastCol ? "border-r border-stone-200/70" : ""
                    } ${!isLastRow ? "border-b border-stone-200/70" : ""} ${
                      isSelected
                        ? "bg-amber-50/95 ring-2 ring-inset ring-[#3C0F1A] z-10"
                        : cell.inCurrentMonth
                        ? "bg-white hover:bg-stone-50/90"
                        : "bg-stone-50/70 text-stone-400 hover:bg-stone-100/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span
                        className={`inline-flex items-center justify-center size-6 rounded-full text-xs font-bold shrink-0 ${
                          isToday
                            ? "bg-[#3C0F1A] text-amber-200 shadow-xs"
                            : isSelected
                            ? "bg-amber-200 text-[#3C0F1A]"
                            : cell.inCurrentMonth
                            ? "text-stone-800"
                            : "text-stone-400"
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>

                      {dayBookings.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-900 text-[10px] font-extrabold leading-none shrink-0">
                          {dayBookings.length}
                        </span>
                      )}
                    </div>

                    <div className="my-1 space-y-1 w-full min-w-0 overflow-hidden">
                      {dayBookings.slice(0, 2).map((b) => {
                        const lower = (b.paymentStatus || "").toLowerCase();
                        const chipStyle =
                          b.paymentStatus === "Completed"
                            ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                            : lower.includes("fail") || lower.includes("cancel")
                            ? "bg-rose-50 text-rose-800 border-rose-300"
                            : b.paymentStatus === "Pending Recitation"
                            ? "bg-blue-50 text-blue-900 border-blue-300"
                            : "bg-amber-50 text-amber-950 border-amber-300";

                        return (
                          <div
                            key={b.id}
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border truncate flex items-center gap-1 ${chipStyle}`}
                            title={`${b.pujaTitle} — ${b.userName}`}
                          >
                            <span className="size-1.5 rounded-full shrink-0 bg-current opacity-70" />
                            <span className="truncate">{b.pujaTitle || b.userName}</span>
                          </div>
                        );
                      })}
                      {dayBookings.length > 2 && (
                        <div className="text-[10px] font-bold text-[#3C0F1A] px-1 truncate">
                          +{dayBookings.length - 2} more
                        </div>
                      )}
                    </div>

                    <div className="h-3.5 flex items-center justify-end w-full">
                      {dayTotal > 0 && (
                        <span className="text-[10px] font-bold text-stone-500 tabular-nums">
                          ₹{dayTotal.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Date Bookings Schedule Panel */}
      <div className="rounded-3xl border border-stone-200 bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 bg-stone-50/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-[#3C0F1A] text-amber-200 flex items-center justify-center shrink-0">
              <Calendar className="size-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-800 block">
                Selected Date Puja Schedule
              </span>
              <h4 className="font-serif text-lg font-bold text-[#3C0F1A]">
                {formatBookingDate(selectedDayKey)}
              </h4>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-800">
              {selectedDayBookings.length}{" "}
              {selectedDayBookings.length === 1 ? "Booking" : "Bookings"}
            </div>
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-950">
              ₹{selectedDayRevenue.toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        <div className="p-5">
          {selectedDayBookings.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-stone-500">
              <Calendar className="size-8 mx-auto text-stone-300" />
              <p className="font-serif text-base font-bold text-stone-700">
                No Pujas Scheduled on {formatBookingDate(selectedDayKey)}
              </p>
              <p className="text-xs text-stone-400">
                Click any date with booking badges on the calendar above to inspect its pujas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedDayBookings.map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-2xl border border-stone-200 bg-stone-50/70 hover:bg-amber-50/35 hover:border-amber-300 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          <span className="font-mono text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            {b.bookingRef}
                          </span>
                          <BookingStatusBadge status={b.paymentStatus} />
                        </div>
                        <h5 className="font-serif font-bold text-base text-[#3C0F1A] truncate">
                          {b.pujaTitle || "Temple Seva"}
                        </h5>
                      </div>
                      <div className="font-serif font-bold text-base text-amber-950 shrink-0">
                        ₹{Number(b.amount || 0).toLocaleString("en-IN")}
                      </div>
                    </div>

                    <div className="text-xs text-stone-600 space-y-1">
                      <div>
                        <strong className="text-stone-800">{b.userName || "Devotee"}</strong>
                        {b.mobile ? ` • ${b.mobile}` : ""}
                      </div>
                      <div className="text-[11px]">
                        Gotra: <strong>{b.gotra || "Kashyapa"}</strong>
                        {b.addons ? ` • ${b.addons}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-200/80 flex flex-wrap items-center justify-end gap-2">
                    {b.paymentStatus === "Pending Recitation" && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStatus(b.id, b.bookingRef, "Paid & Confirmed")
                        }
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-[11px] cursor-pointer"
                      >
                        Confirm
                      </button>
                    )}
                    {b.paymentStatus === "Paid & Confirmed" && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStatus(b.id, b.bookingRef, "Completed")
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                      >
                        <Check className="size-3" />
                        <span>Complete</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectBooking(b)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 font-bold text-[11px] cursor-pointer"
                    >
                      <HiOutlineEye className="size-3.5" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Unscheduled / Custom Dates fallback */}
      {unscheduled.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-700">
            <Clock className="size-3.5 text-amber-700" />
            <span>Bookings without Standard Slot Date ({unscheduled.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBooking(b)}
                className="px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-amber-400 text-xs font-semibold text-stone-800 cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="size-3 text-amber-700" />
                <span>
                  {b.bookingRef} • {b.pujaTitle} ({b.pujaSlotDate || "N/A"})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
