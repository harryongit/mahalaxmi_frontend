"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Sparkles,
  Unlink,
  Upload,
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

/**
 * Build a direct Google Calendar "Add Event" link pre-filled with booking details.
 * Works immediately in browser with zero OAuth server setup.
 */
export function buildGoogleCalendarTemplateUrl(b: SevaBooking): string {
  const dateKey = parseBookingDateKey(b.pujaSlotDate, b.bookingDate) || toIsoDateKey(new Date());
  const ymd = dateKey.replace(/-/g, "");
  const dates = `${ymd}T080000/${ymd}T090000`;
  const title = `🙏 ${b.pujaTitle || "Temple Seva"} — ${b.userName || "Devotee"} (${b.bookingRef})`;
  const details = [
    "Shri Ambabai Mahalaxmi Mandir — Online Seva Booking",
    `Booking Ref: ${b.bookingRef}`,
    `Puja / Seva: ${b.pujaTitle || "Temple Seva"}`,
    `Status: ${b.paymentStatus || "Paid & Confirmed"}`,
    `Devotee: ${b.userName || "Devotee"}`,
    `Mobile: ${b.mobile || "-"}`,
    `WhatsApp: ${b.whatsapp || b.mobile || "-"}`,
    `Gotra: ${b.gotra || "Kashyapa"}`,
    `Family Members: ${b.familyMembers || "-"}`,
    `Sankalpa: ${b.sankalp || "-"}`,
    `Offerings: ${b.addons || "Standard Puja Offering"}`,
    `Address: ${b.address || "Sanctum Distribution"}`,
    `Dakshina: INR ${Number(b.amount || 0)}`,
  ].join("\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
    ctz: "Asia/Kolkata",
    details,
    location: "Shri Ambabai Mahalaxmi Mandir, Mahadwar Road, Kolhapur, Maharashtra 416012",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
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

  // Client Secret / Service Account Setup state
  const [showSetupBox, setShowSetupBox] = useState(false);
  const [clientJsonInput, setClientJsonInput] = useState("");
  const [targetCalendarId, setTargetCalendarId] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);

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

  const isConnected = Boolean(calStatus?.connected);
  const isConfigured = Boolean(calStatus?.configured);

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
      setShowSetupBox(true);
      toast.info("Paste or upload your Google client_secret JSON first to enable OAuth authorization.");
      return;
    }
    window.location.href = calStatus.auth_url;
  };

  const handleSaveClientJson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientJsonInput.trim()) {
      toast.error("Please paste or select your Google credentials JSON file.");
      return;
    }
    setSavingConfig(true);
    try {
      const res = await adminCalendarApi.configure(
        {
          client_json: clientJsonInput.trim(),
          calendar_id: targetCalendarId.trim() || undefined,
        },
        returnToUrl
      );
      setShowSetupBox(false);
      setClientJsonInput("");
      await refetchCalStatus();

      if (res?.auth_mode === "service_account" || res?.connected) {
        const synced = res?.sync_summary?.synced ?? 0;
        toast.success(`Service Account connected! ${synced} booking events synced automatically.`);
        onRefreshBookings();
        return;
      }

      toast.success("Google OAuth credentials saved! Opening Google sign-in...");
      if (res?.auth_url) {
        window.location.href = res.auth_url;
      }
    } catch (err: any) {
      toast.error(err?.message || "Invalid Google credentials JSON.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setClientJsonInput(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleSyncAll = async () => {
    if (!isConnected) {
      handleConnectGoogle();
      return;
    }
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
    if (!isConnected) {
      toast.info("Please connect Google Calendar at the top first to sync bookings.");
      handleConnectGoogle();
      return;
    }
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
    <div className="space-y-5">
      {/* 1. Google Calendar Auto-Sync Control Strip */}
      <div className="rounded-2xl border border-amber-300/60 bg-gradient-to-r from-[#380D12] via-[#4A151C] to-[#2B0A12] text-white p-4 sm:p-5 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="size-10 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <Calendar className="size-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-serif text-base font-bold text-amber-100">
                  Google Calendar Auto-Sync
                </h4>
                {isConnected ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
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
                {isConnected ? (
                  <>
                    Automatically creating puja events on{" "}
                    <strong className="text-white">
                      {calStatus?.connected_email || "Primary Google Calendar"}
                    </strong>{" "}
                    • {calStatus?.synced_count || 0} bookings synced
                  </>
                ) : (
                  "Step 1: Click 'Connect Google Calendar' below once to grant permission. Every new confirmed booking will then auto-create an event on your Google Calendar."
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isConnected ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowSetupBox((v) => !v)}
                  className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-amber-100 text-xs font-semibold border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <KeyRound className="size-3.5" />
                  <span>{isConfigured ? "Client JSON" : "Setup Client JSON"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={isLoadingCalStatus}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-[var(--gold)] to-amber-300 text-[#2B0A12] font-bold text-xs shadow-md hover:brightness-105 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="size-3.5" />
                  <span>Connect Google Calendar</span>
                </button>
              </>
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
                      : `Sync Pending (${calStatus?.pending_sync_count || 0})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-amber-100 text-xs font-semibold border border-white/15 transition-colors cursor-pointer"
                  title="Reconnect Google Account"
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

        {/* Collapsible Google Credentials JSON Setup (Supports OAuth Client OR Zero-Login Service Account) */}
        {showSetupBox && !isConnected && (
          <form
            onSubmit={handleSaveClientJson}
            className="mt-4 pt-4 border-t border-white/15 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-xs text-amber-100 font-medium">
                  Upload or paste Google <strong>OAuth Client JSON</strong> or zero-login <strong>Service Account JSON</strong>:
                </p>
                {calStatus?.active_client_id && (
                  <p className="text-[11px] font-mono text-amber-200/75">
                    Active Client ID: {calStatus.active_client_id}
                  </p>
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer">
                <Upload className="size-3.5" />
                <span>Choose JSON File</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleJsonFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              value={targetCalendarId}
              onChange={(e) => setTargetCalendarId(e.target.value)}
              placeholder="Target Google Calendar Email / ID (e.g. pratikshashitole2929@gmail.com or leave blank for primary)"
              className="w-full rounded-xl bg-black/30 border border-white/20 px-3 py-2 text-xs text-amber-100 placeholder:text-amber-200/50 focus:outline-none focus:border-amber-300"
            />
            <textarea
              rows={3}
              value={clientJsonInput}
              onChange={(e) => setClientJsonInput(e.target.value)}
              placeholder='Paste client_secret_*.json ({"web":...}) OR service_account JSON ({"type":"service_account",...})'
              className="w-full rounded-xl bg-black/30 border border-white/20 p-3 text-xs font-mono text-amber-100 placeholder:text-amber-200/40 focus:outline-none focus:border-amber-300"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSetupBox(false)}
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingConfig || !clientJsonInput.trim()}
                className="px-4 py-1.5 rounded-xl bg-[var(--gold)] text-[#2B0A12] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingConfig ? "Saving..." : "Save & Connect"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 2. Clean Full-Width Monthly Calendar Grid */}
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

        {/* Horizontal scroll guard for very small mobile screens; crisp full 7-column grid on tablet/desktop */}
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
                    {/* Date Number + Count */}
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

                    {/* Event Chips */}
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
                            <span
                              className={`size-1.5 rounded-full shrink-0 ${
                                b.calendar_sync_status === "synced"
                                  ? "bg-emerald-600"
                                  : "bg-current opacity-60"
                              }`}
                            />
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

                    {/* Daily Amount Footer */}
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

      {/* 3. Selected Date Bookings Schedule Panel */}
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
              {selectedDayBookings.map((b) => {
                const isSynced = b.calendar_sync_status === "synced";
                const isSyncFailed = b.calendar_sync_status === "failed";
                return (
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

                    {/* Footer Actions */}
                    <div className="pt-3 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isSynced ? (
                          b.google_event_link ? (
                            <a
                              href={b.google_event_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="size-3.5" />
                              <span>Google Calendar</span>
                              <ExternalLink className="size-3" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                              <CheckCircle2 className="size-3.5" />
                              <span>Synced</span>
                            </span>
                          )
                        ) : !isConnected ? (
                          <a
                            href={buildGoogleCalendarTemplateUrl(b)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition-colors"
                            title="Directly open Google Calendar Add Event with pre-filled puja details"
                          >
                            <Calendar className="size-3.5" />
                            <span>Add to Google Calendar</span>
                            <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSyncSingle(b.bookingRef)}
                            disabled={syncingRef === b.bookingRef}
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                              isSyncFailed
                                ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                : "bg-white text-stone-700 border-stone-200 hover:bg-amber-50 hover:border-amber-300"
                            }`}
                            title={b.calendar_sync_error || "Push event to Google Calendar"}
                          >
                            {syncingRef === b.bookingRef ? (
                              <RefreshCw className="size-3.5 animate-spin" />
                            ) : isSyncFailed ? (
                              <AlertCircle className="size-3.5" />
                            ) : (
                              <Calendar className="size-3.5 text-amber-700" />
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4. Unscheduled / Custom Dates fallback */}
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
