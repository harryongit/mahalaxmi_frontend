"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Unlink,
  AlertCircle,
} from "lucide-react";
import { HiOutlineEye } from "react-icons/hi";
import { adminCalendarApi } from "@/src/lib/api";
import { toast } from "sonner";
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

    // 1. ISO YYYY-MM-DD or YYYY-MM-DDTHH:mm...
    const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      const y = Number(iso[1]);
      const m = Number(iso[2]);
      const day = Number(iso[3]);
      if (m >= 1 && m <= 12 && day >= 1 && day <= 31) {
        return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }

    // 2. DD/MM/YYYY or DD-MM-YYYY
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) {
      const day = Number(dmy[1]);
      const m = Number(dmy[2]);
      const y = Number(dmy[3]);
      if (m >= 1 && m <= 12 && day >= 1 && day <= 31) {
        return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }

    // 3. DD MMM YYYY (e.g., 03 Dec 2026)
    const dMonY = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
    if (dMonY) {
      const day = Number(dMonY[1]);
      const monIdx = MONTH_MAP[dMonY[2].slice(0, 3).toLowerCase()];
      const y = Number(dMonY[3]);
      if (monIdx !== undefined && day >= 1 && day <= 31) {
        return `${y}-${String(monIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }

    // 4. Native JS Date parse fallback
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
  onRefreshBookings: () => void;
}

export function BookingCalendarView({
  bookings,
  onSelectBooking,
  onUpdateStatus,
  onRefreshBookings,
}: BookingCalendarViewProps) {
  const todayKey = useMemo(() => toIsoDateKey(new Date()), []);
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingRef, setSyncingRef] = useState<string | null>(null);

  const returnToUrl =
    typeof window !== "undefined" ? `${window.location.origin}/admin/users` : undefined;

  const {
    data: calStatus,
    refetch: refetchCalStatus,
    isFetching: isLoadingCalStatus,
  } = useQuery({
    queryKey: ["admin", "google-calendar-status"],
    queryFn: () => adminCalendarApi.getStatus(returnToUrl),
    staleTime: 10000,
  });

  // Group filtered bookings by YYYY-MM-DD date key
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

  // Build 42-cell month grid (6 weeks x 7 days)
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
    let synced = 0;
    byDate.forEach((list, k) => {
      if (!k.startsWith(prefix)) return;
      count += list.length;
      list.forEach((b) => {
        if (b.paymentStatus !== "Payment Failed") amount += Number(b.amount || 0);
        if (b.calendar_sync_status === "synced") synced += 1;
      });
    });
    return { count, amount, synced };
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

  const handleConnectGoogle = () => {
    if (!calStatus?.auth_url) {
      toast.error("Google Calendar OAuth client credentials are missing on the backend.");
      return;
    }
    window.location.href = calStatus.auth_url;
  };

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      const res = await adminCalendarApi.syncAll();
      toast.success(
        `Google Calendar synced: ${res?.synced ?? 0} created/updated${
          res?.failed ? `, ${res.failed} failed` : ""
        }.`
      );
      refetchCalStatus();
      onRefreshBookings();
    } catch (err: any) {
      toast.error(err?.message || "Failed syncing bookings to Google Calendar.");
    } finally {
      setSyncingAll(false);
    }
  };

  const handleSyncSingle = async (bookingRef: string) => {
    setSyncingRef(bookingRef);
    try {
      await adminCalendarApi.syncBooking(bookingRef);
      toast.success(`Synced ${bookingRef} to Google Calendar!`);
      refetchCalStatus();
      onRefreshBookings();
    } catch (err: any) {
      toast.error(err?.message || "Failed syncing booking to Google Calendar.");
    } finally {
      setSyncingRef(null);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm("Disconnect Google Calendar auto-sync?")) return;
    try {
      await adminCalendarApi.disconnect();
      toast.success("Google Calendar disconnected.");
      refetchCalStatus();
    } catch (err: any) {
      toast.error(err?.message || "Could not disconnect Google Calendar.");
    }
  };

  const goToMonth = (delta: number) => {
    setCursorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDayKey(toIsoDateKey(now));
  };

  return (
    <div className="space-y-4">
      {/* Google Calendar Auto-Sync Control Strip */}
      <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-[#380D12] via-[#4A151C] to-[#2B0A12] text-white p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
            <Calendar className="size-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-serif text-base font-bold text-amber-100">
                Google Calendar Integration
              </h4>
              {calStatus?.connected ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Connected</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
                  <span>Authorization Needed</span>
                </span>
              )}
            </div>
            <p className="text-xs text-amber-100/80 leading-relaxed">
              {calStatus?.connected ? (
                <>
                  Auto-creating temple calendar events on{" "}
                  <strong className="text-white">
                    {calStatus.connected_email || "Primary Google Calendar"}
                  </strong>
                  {" • "}
                  <span>{calStatus.synced_count} synced bookings</span>
                </>
              ) : (
                "Connect your Google Calendar once so every confirmed puja booking automatically creates a scheduled event."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!calStatus?.connected ? (
            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={isLoadingCalStatus}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-[var(--gold)] to-amber-300 text-[#2B0A12] font-bold text-xs shadow-md hover:brightness-105 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="size-3.5" />
              <span>Connect Google Calendar</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSyncAll}
                disabled={syncingAll}
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`size-3.5 ${syncingAll ? "animate-spin" : ""}`} />
                <span>
                  {syncingAll
                    ? "Syncing..."
                    : `Sync Pending (${calStatus.pending_sync_count || 0})`}
                </span>
              </button>
              <button
                type="button"
                onClick={handleConnectGoogle}
                className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-amber-100 text-xs font-semibold border border-white/15 transition-colors cursor-pointer"
                title="Switch Google Account"
              >
                Reconnect
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                className="p-2 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30 transition-colors cursor-pointer"
                title="Disconnect Google Calendar"
              >
                <Unlink className="size-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Calendar Grid + Selected Date Agenda */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-5 items-start">
        {/* Monthly Calendar Grid */}
        <div className="rounded-3xl border border-stone-200 bg-white shadow-sm overflow-hidden">
          {/* Calendar Toolbar */}
          <div className="px-5 py-4 border-b border-stone-200 bg-stone-50/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-[#3C0F1A]">
                {cursorDate.toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>
              <p className="text-[11px] text-stone-500 font-medium">
                <strong>{monthStats.count}</strong> pujas scheduled • Revenue{" "}
                <strong className="text-amber-900">
                  ₹{monthStats.amount.toLocaleString("en-IN")}
                </strong>
                {monthStats.synced > 0 && ` • ${monthStats.synced} on Google Calendar`}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goToMonth(-1)}
                className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="px-3.5 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-amber-50 text-xs font-bold text-[#3C0F1A] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => goToMonth(1)}
                className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-stone-200 bg-stone-50/40 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 text-[10px] font-bold uppercase tracking-wider text-stone-500"
              >
                {day}
              </div>
            ))}
          </div>

          {/* 42 Day Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-stone-100">
            {calendarCells.map((cell) => {
              const dayBookings = byDate.get(cell.key) || [];
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedDayKey;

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
                  className={`min-h-[82px] sm:min-h-[104px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer relative ${
                    isSelected
                      ? "bg-amber-50/90 ring-2 ring-inset ring-[#3C0F1A]"
                      : cell.inCurrentMonth
                      ? "bg-white hover:bg-stone-50"
                      : "bg-stone-50/60 text-stone-400 hover:bg-stone-100/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`inline-flex items-center justify-center size-6 rounded-full text-[11px] font-bold ${
                        isToday
                          ? "bg-[#3C0F1A] text-amber-200"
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
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[9px] font-extrabold">
                        {dayBookings.length}
                      </span>
                    )}
                  </div>

                  {/* Preview Pills */}
                  <div className="mt-1 space-y-1 w-full overflow-hidden">
                    {dayBookings.slice(0, 2).map((b) => {
                      const lower = (b.paymentStatus || "").toLowerCase();
                      const pillColor =
                        b.paymentStatus === "Completed"
                          ? "bg-emerald-100 text-emerald-900 border-emerald-200"
                          : lower.includes("fail") || lower.includes("cancel")
                          ? "bg-rose-100 text-rose-800 border-rose-200"
                          : "bg-amber-100 text-amber-950 border-amber-200";
                      return (
                        <div
                          key={b.id}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border truncate flex items-center gap-1 ${pillColor}`}
                          title={`${b.pujaTitle} — ${b.userName}`}
                        >
                          {b.calendar_sync_status === "synced" && (
                            <span className="size-1.5 rounded-full bg-emerald-600 shrink-0" />
                          )}
                          <span className="truncate">{b.pujaTitle || b.userName}</span>
                        </div>
                      );
                    })}
                    {dayBookings.length > 2 && (
                      <div className="text-[9px] font-bold text-[#3C0F1A] px-1">
                        +{dayBookings.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Agenda Panel */}
        <div className="rounded-3xl border border-stone-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-stone-200 bg-stone-50/80 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-800 block">
                Selected Date Schedule
              </span>
              <h4 className="font-serif text-base sm:text-lg font-bold text-[#3C0F1A]">
                {formatBookingDate(selectedDayKey)}
              </h4>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-stone-800">
                {selectedDayBookings.length}{" "}
                {selectedDayBookings.length === 1 ? "Puja" : "Pujas"}
              </div>
              <div className="text-[11px] font-bold text-amber-800">
                ₹{selectedDayRevenue.toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          <div
            data-lenis-prevent
            className="p-4 space-y-3 max-h-[540px] overflow-y-auto overscroll-contain"
          >
            {selectedDayBookings.length === 0 ? (
              <div className="py-12 text-center space-y-2 text-stone-500">
                <Calendar className="size-8 mx-auto text-stone-300" />
                <p className="font-serif text-sm font-bold text-stone-700">
                  No Pujas Scheduled on This Date
                </p>
                <p className="text-[11px] text-stone-400">
                  Select another highlighted date on the calendar to inspect its bookings.
                </p>
              </div>
            ) : (
              selectedDayBookings.map((b) => {
                const isSynced = b.calendar_sync_status === "synced";
                const isSyncFailed = b.calendar_sync_status === "failed";
                return (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50/70 hover:bg-amber-50/35 hover:border-amber-300 transition-all space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="font-mono text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                            {b.bookingRef}
                          </span>
                          <BookingStatusBadge status={b.paymentStatus} />
                        </div>
                        <h5 className="font-serif font-bold text-sm text-[#3C0F1A] truncate">
                          {b.pujaTitle || "Temple Seva"}
                        </h5>
                      </div>
                      <div className="font-serif font-bold text-sm text-amber-950 shrink-0">
                        ₹{Number(b.amount || 0).toLocaleString("en-IN")}
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-600 space-y-0.5">
                      <div>
                        <strong className="text-stone-800">{b.userName || "Devotee"}</strong>
                        {b.mobile ? ` • ${b.mobile}` : ""}
                      </div>
                      <div>
                        Gotra: <strong>{b.gotra || "Kashyapa"}</strong>
                        {b.addons ? ` • ${b.addons}` : ""}
                      </div>
                    </div>

                    {/* Google Calendar Sync Row */}
                    <div className="pt-2 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isSynced ? (
                          b.google_event_link ? (
                            <a
                              href={b.google_event_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="size-3" />
                              <span>On Google Calendar</span>
                              <ExternalLink className="size-2.5" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                              <CheckCircle2 className="size-3" />
                              <span>Synced</span>
                            </span>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSyncSingle(b.bookingRef)}
                            disabled={syncingRef === b.bookingRef}
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                              isSyncFailed
                                ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                : "bg-white text-stone-700 border-stone-200 hover:bg-amber-50 hover:border-amber-300"
                            }`}
                            title={b.calendar_sync_error || "Push event to Google Calendar"}
                          >
                            {syncingRef === b.bookingRef ? (
                              <RefreshCw className="size-3 animate-spin" />
                            ) : isSyncFailed ? (
                              <AlertCircle className="size-3" />
                            ) : (
                              <Calendar className="size-3 text-amber-700" />
                            )}
                            <span>{isSyncFailed ? "Retry Sync" : "Sync Calendar"}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {b.paymentStatus === "Paid & Confirmed" && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStatus(b.id, b.bookingRef, "Completed")
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer"
                          >
                            <Check className="size-3" />
                            <span>Complete</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectBooking(b)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 font-bold text-[10px] cursor-pointer"
                        >
                          <HiOutlineEye className="size-3" />
                          <span>Details</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Any bookings with missing/custom date string */}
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
