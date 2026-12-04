"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAdmin, SevaBooking, DevoteeUser } from "../admin-context";
import { Head, Card, upd } from "../admin-ui";
import {
  HiOutlineUserGroup,
  HiOutlineCreditCard,
  HiOutlineCheckCircle,
  HiOutlinePhone,
  HiOutlineFilter,
  HiOutlineSearch,
  HiOutlineEye,
} from "react-icons/hi";
import {
  Sparkles,
  UserCheck,
  ShieldCheck,
  RefreshCw,
  User,
  Users,
  Receipt,
  Check,
  Filter,
  Calendar,
  Table2,
  CheckCircle2,
} from "lucide-react";
import { adminBookingApi, adminUserApi } from "@/src/lib/api";
import { toast } from "sonner";
import {
  BookingDetailModal,
  BookingStatusBadge,
  formatBookingDate,
} from "../BookingDetailModal";
import { DevoteeDetailModal } from "../DevoteeDetailModal";
import { BookingCalendarView } from "../BookingCalendarView";

export default function AdminUsersPage() {
  const { s, setS } = useAdmin();
  const [activeTab, setActiveTab] = useState<"bookings" | "users">("users");
  const [bookingView, setBookingView] = useState<"table" | "calendar">("table");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [filterDevotee, setFilterDevotee] = useState<string>("All");
  const [selectedBooking, setSelectedBooking] = useState<SevaBooking | null>(null);
  const [selectedDevotee, setSelectedDevotee] = useState<DevoteeUser | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const view = params.get("view");
    const gcal = params.get("gcal");
    const reason = params.get("reason");

    if (tab === "bookings") setActiveTab("bookings");
    if (view === "calendar") {
      setActiveTab("bookings");
      setBookingView("calendar");
    }
    if (gcal === "connected") {
      toast.success("Google Calendar connected and bookings synced!");
    } else if (gcal === "error") {
      toast.error(reason ? `Google Calendar connection error: ${reason}` : "Google Calendar authorization failed.");
    }
  }, []);

  // Live real-time devotees fetch from database (refetches every 5s)
  const {
    data: dbDevoteesData = [],
    refetch: refetchLiveDevotees,
    isFetching: isRefreshingDevotees,
  } = useQuery({
    queryKey: ["admin", "liveDevotees"],
    queryFn: adminUserApi.getUsers,
    staleTime: 0,
    refetchInterval: 5000,
  });

  const liveUsers: DevoteeUser[] = Array.isArray(dbDevoteesData)
    ? dbDevoteesData
    : Array.isArray((dbDevoteesData as any)?.data)
      ? (dbDevoteesData as any).data
      : [];

  const allUsers: DevoteeUser[] = liveUsers.length > 0 ? liveUsers : (s.users || []);

  // Live real-time bookings fetch from database (refetches every 5s)
  const {
    data: dbBookingsData = [],
    refetch: refetchLiveBookings,
    isFetching: isRefreshingBookings,
  } = useQuery({
    queryKey: ["admin", "liveBookings"],
    queryFn: adminBookingApi.getAllBookings,
    staleTime: 0,
    refetchInterval: 5000,
  });

  const liveBookings: SevaBooking[] = Array.isArray(dbBookingsData)
    ? dbBookingsData
    : Array.isArray((dbBookingsData as any)?.data)
      ? (dbBookingsData as any).data
      : [];

  const allBookings: SevaBooking[] = liveBookings.length > 0 ? liveBookings : (s.bookings || []);

  const totalBookedAmount = allBookings
    .filter((b) => b.paymentStatus !== "Payment Failed")
    .reduce((acc, b) => acc + (b.amount || 0), 0);

  const successfulBookingsCount = allBookings.filter(
    (b) => b.paymentStatus === "Paid & Confirmed" || b.paymentStatus === "Completed"
  ).length;

  const failedBookingsCount = allBookings.filter(
    (b) => b.paymentStatus === "Payment Failed" || b.paymentStatus?.toLowerCase().includes("fail")
  ).length;

  const getBookingDevoteeKey = (b: SevaBooking) => {
    const cleanMob = (b.mobile || "").replace(/\D/g, "").slice(-10);
    if (cleanMob) return `mob:${cleanMob}`;
    return `name:${(b.userName || "Devotee").trim().toLowerCase()}`;
  };

  const devoteeOptions = Array.from(
    allBookings
      .reduce((map, b) => {
        const key = getBookingDevoteeKey(b);
        const name = (b.userName || "Devotee").trim();
        const cleanMob = (b.mobile || "").replace(/\D/g, "").slice(-10);
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, {
            key,
            name,
            mobile: cleanMob,
            count: 1,
          });
        }
        return map;
      }, new Map<string, { key: string; name: string; mobile: string; count: number }>())
      .values()
  ).sort((a, b) => a.name.localeCompare(b.name));

  const filteredBookings = allBookings.filter((b) => {
    const matchesSearch =
      (b.userName || "").toLowerCase().includes(search.toLowerCase()) ||
      (b.bookingRef || "").toLowerCase().includes(search.toLowerCase()) ||
      (b.mobile || "").includes(search) ||
      (b.pujaTitle || "").toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filterStatus === "All" || b.paymentStatus === filterStatus;
    const matchesDevotee = filterDevotee === "All" || getBookingDevoteeKey(b) === filterDevotee;
    return matchesSearch && matchesFilter && matchesDevotee;
  });

  const filteredUsers = allUsers.filter((u) => {
    const q = search.toLowerCase();
    const nameMatch = (u.name || "").toLowerCase().includes(q);
    const mobileMatch = (u.mobile || "").includes(search);
    const cityMatch = (u.city || "").toLowerCase().includes(q);
    const gotraMatch = (u.gotra || "").toLowerCase().includes(q);
    return nameMatch || mobileMatch || cityMatch || gotraMatch;
  });

  const handleUpdateBookingStatus = async (bookingId: string, bookingRef: string, newStatus: SevaBooking["paymentStatus"]) => {
    try {
      const updatedBookings = allBookings.map((b) =>
        b.id === bookingId ? { ...b, paymentStatus: newStatus } : b
      );
      setS({ ...s, bookings: updatedBookings });
      setSelectedBooking((prev) =>
        prev && prev.id === bookingId ? { ...prev, paymentStatus: newStatus } : prev
      );

      const res = await adminBookingApi.updateStatus(bookingRef, newStatus);
      await refetchLiveBookings();
      toast.success(res?.message || `Booking status updated to ${newStatus}`);
    } catch (error: any) {
      console.error("Failed to update booking status", error);
      toast.error(error?.message || "Failed to update booking status");
    }
  };

  return (
    <div className="space-y-8 font-sans">
      <Head
        title="Devotee Management & Seva Bookings"
        sub="Monitor registered devotees, payment flows, and Gotra recitation bookings."
      />

      {/* 3 Overview Statistics Cards - Balanced, spacious executive cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card
          onClick={() => setActiveTab("users")}
          className={`p-4 sm:p-5 rounded-2xl relative overflow-hidden cursor-pointer transition-all ${activeTab === "users" ? "border-amber-500 ring-2 ring-amber-400/30 bg-amber-50/40" : "border-stone-200/90 hover:border-amber-400 bg-white"
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Registered Devotees
            </span>
            <div className="size-8.5 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center text-base shrink-0">
              <HiOutlineUserGroup />
            </div>
          </div>
          <div className="font-serif mt-2 text-3xl font-bold text-[#3C0F1A]">
            {allUsers.length} <span className="text-xs font-sans font-semibold text-stone-600">Devotees</span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-stone-100 text-xs text-amber-800 font-semibold flex items-center justify-between">
            <span>{activeTab === "users" ? "Viewing devotee list ↓" : "Click to view list →"}</span>
          </div>
        </Card>

        <Card
          onClick={() => setActiveTab("bookings")}
          className={`p-4 sm:p-5 rounded-2xl relative overflow-hidden cursor-pointer transition-all ${activeTab === "bookings" ? "border-amber-500 ring-2 ring-amber-400/30 bg-amber-50/40" : "border-stone-200/90 hover:border-amber-400 bg-white"
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Online Seva Bookings
            </span>
            <div className="size-8.5 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center text-base shrink-0">
              <HiOutlineCreditCard />
            </div>
          </div>
          <div className="font-serif mt-2 text-3xl font-bold text-[#3C0F1A]">
            {allBookings.length} <span className="text-xs font-sans font-semibold text-stone-600">Bookings</span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-stone-100 flex items-center gap-1.5 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">{successfulBookingsCount} Paid</span>
            {failedBookingsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[11px]">{failedBookingsCount} Failed</span>
            )}
            <span className="ml-auto text-amber-800 font-semibold">{activeTab === "bookings" ? "View ↓" : "View →"}</span>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl relative overflow-hidden border-stone-200/90 hover:border-amber-400 transition-all bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Booking Collections
            </span>
            <div className="size-8.5 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center text-base shrink-0">
              <Sparkles className="size-4 text-amber-700" />
            </div>
          </div>
          <div className="font-serif mt-2 text-3xl font-bold text-[#3C0F1A]">
            ₹{totalBookedAmount > 0 ? totalBookedAmount.toLocaleString("en-IN") : s.summary.total_revenue.toLocaleString("en-IN")}
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-stone-100 text-xs text-stone-500">
            Dakshina via UPI &amp; Gateway
          </div>
        </Card>
      </div>

      {/* Main View Switcher & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 sm:p-3.5 rounded-xl border border-stone-200/90 shadow-xs">
        {/* Toggle Pill Buttons */}
        <div className="inline-flex p-1 rounded-lg bg-stone-100 border border-stone-200">
          <button
            onClick={() => setActiveTab("users")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === "users"
              ? "bg-[#3C0F1A] text-white shadow-xs"
              : "text-stone-700 hover:text-stone-900"
              }`}
          >
            <Users className="size-3.5" />
            <span>Devotees ({allUsers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("bookings")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === "bookings"
              ? "bg-[#3C0F1A] text-white shadow-xs"
              : "text-stone-700 hover:text-stone-900"
              }`}
          >
            <Receipt className="size-3.5" />
            <span>Seva Bookings ({allBookings.length})</span>
          </button>
        </div>

        {/* Search Input Bar & Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-72">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs" />
            <input
              type="text"
              placeholder={activeTab === "bookings" ? "Search Ref ID, Name, Puja..." : "Search Devotee Name, Phone..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              refetchLiveDevotees();
              refetchLiveBookings();
              toast.success("Live devotees and bookings refreshed!");
            }}
            disabled={isRefreshingDevotees || isRefreshingBookings}
            className="p-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1 border border-stone-200 transition-colors cursor-pointer shrink-0"
            title="Refresh Live Data"
          >
            <RefreshCw className={`size-3.5 ${(isRefreshingDevotees || isRefreshingBookings) ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* TAB 1: SEVA BOOKINGS & PAYMENT DETAILS */}
      {activeTab === "bookings" && (
        <Card className="p-0 overflow-hidden border-stone-200/90 shadow-sm">
          <div className="px-6 py-4 border-b border-stone-200 bg-stone-50/70 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#3C0F1A]">
                Online Seva Bookings &amp; Payment Flow
              </h3>
              <p className="text-xs text-stone-500">
                Click the view icon on any row for Gotra, Sankalpa, offerings, delivery address, and gateway details.
              </p>
            </div>

            {/* Devotee Dropdown, Status Dropdown Filter & Real-time Refresh */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center gap-2">
                <User className="size-3.5 text-stone-400" />
                <label htmlFor="booking-devotee-filter" className="text-stone-500 font-medium">
                  Devotee:
                </label>
                <select
                  id="booking-devotee-filter"
                  value={filterDevotee}
                  onChange={(e) => setFilterDevotee(e.target.value)}
                  className="max-w-[210px] rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-700 font-medium focus:border-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Devotees ({devoteeOptions.length})</option>
                  {devoteeOptions.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.name}{d.mobile ? ` (${d.mobile})` : ""} — {d.count}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Filter className="size-3.5 text-stone-400" />
                <label htmlFor="booking-status-filter" className="text-stone-500 font-medium">
                  Status:
                </label>
                <select
                  id="booking-status-filter"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-700 font-medium focus:border-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Booking Statuses</option>
                  <option value="Paid & Confirmed">Paid &amp; Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Payment Failed">Payment Failed</option>
                  <option value="Pending Recitation">Pending Recitation</option>
                </select>
              </div>

              {/* Table View vs Date Calendar View Switcher */}
              <div className="inline-flex rounded-xl border border-stone-200 bg-white p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setBookingView("table")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${bookingView === "table"
                      ? "bg-[#3C0F1A] text-amber-200"
                      : "text-stone-600 hover:text-stone-900"
                    }`}
                >
                  <Table2 className="size-3.5" />
                  <span>Table View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBookingView("calendar")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${bookingView === "calendar"
                      ? "bg-[#3C0F1A] text-amber-200"
                      : "text-stone-600 hover:text-stone-900"
                    }`}
                >
                  <Calendar className="size-3.5" />
                  <span>Calendar View</span>
                </button>
              </div>
            </div>
          </div>

          {bookingView === "calendar" ? (
            <div className="p-4 sm:p-6 bg-stone-50/40">
              <BookingCalendarView
                bookings={filteredBookings}
                onSelectBooking={(booking) => setSelectedBooking(booking)}
                onUpdateStatus={handleUpdateBookingStatus}
                onRefreshBookings={() => {
                  refetchLiveBookings();
                }}
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[780px] border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-500 font-bold bg-stone-50/90">
                      <th className="py-3.5 pl-6 pr-3 whitespace-nowrap">Ref ID</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Devotee</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Puja / Seva</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Slot Date</th>
                      <th className="py-3.5 px-3 text-right whitespace-nowrap">Amount</th>
                      <th className="py-3.5 px-3 text-center whitespace-nowrap">Status</th>
                      <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-stone-500 text-xs font-medium">
                          No matching seva bookings found.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => {
                        const cleanMob = (b.mobile || "").replace(/\D/g, "").slice(-10);
                        return (
                          <tr key={b.id} className="hover:bg-amber-50/40 transition-colors">
                            <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                              <span className="font-mono text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-lg">
                                {b.bookingRef}
                              </span>
                            </td>

                            <td className="py-3.5 px-3 max-w-[190px]">
                              <div className="font-bold text-stone-900 truncate">{b.userName || "Devotee"}</div>
                              <div className="text-[11px] text-stone-500 font-mono truncate">
                                {cleanMob ? `+91 ${cleanMob}` : b.mobile || "—"}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 max-w-[220px]">
                              <div className="font-semibold text-[#3C0F1A] truncate" title={b.pujaTitle}>
                                {b.pujaTitle || "Temple Seva"}
                              </div>
                              {b.calendar_sync_status === "synced" && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 mt-0.5">
                                  <CheckCircle2 className="size-3" />
                                  <span>Google Calendar Synced</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-stone-700 font-medium whitespace-nowrap">
                              {formatBookingDate(b.pujaSlotDate)}
                            </td>

                            <td className="py-3.5 px-3 text-right font-serif font-bold text-sm text-amber-950 tabular-nums whitespace-nowrap">
                              ₹{Number(b.amount || 0).toLocaleString("en-IN")}
                            </td>

                            <td className="py-3.5 px-3 text-center whitespace-nowrap">
                              <BookingStatusBadge status={b.paymentStatus} />
                            </td>

                            <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {b.paymentStatus === "Pending Recitation" && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateBookingStatus(b.id, b.bookingRef, "Paid & Confirmed")}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-[11px] transition-colors cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                )}
                                {b.paymentStatus === "Paid & Confirmed" && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateBookingStatus(b.id, b.bookingRef, "Completed")}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                                  >
                                    <Check className="size-3" />
                                    <span>Complete</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedBooking(b)}
                                  className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 hover:text-[#380D12] transition-colors cursor-pointer"
                                  title="View Full Booking Details"
                                  aria-label="View Full Booking Details"
                                >
                                  <HiOutlineEye className="size-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-3 border-t border-stone-100 bg-stone-50/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 font-medium">
                <span>
                  Showing <strong className="text-stone-700">{filteredBookings.length}</strong> of{" "}
                  <strong className="text-stone-700">{allBookings.length}</strong> bookings
                </span>
                <span>Open View Details for Gotra, Sankalpa, Offerings &amp; Delivery Address</span>
              </div>
            </>
          )}
        </Card>
      )}

      {/* TAB 2: REGISTERED DEVOTEES LIST */}
      {activeTab === "users" && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h3 className="font-serif text-xl font-bold text-[#3C0F1A]">
                Registered Devotees
              </h3>
              <p className="text-xs text-stone-500">Devotees registered for online pujas and sansthan communications</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                onClick={() => setSelectedDevotee(user)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedDevotee(user);
                  }
                }}
                className="p-3.5 rounded-xl bg-gradient-to-br from-white to-amber-50/30 border border-amber-200/70 hover:border-amber-400 hover:shadow-xs transition-all flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="size-9 rounded-xl bg-[#3C0F1A] text-amber-200 font-serif font-bold text-sm flex items-center justify-center border border-amber-300 shrink-0">
                    {((user.name || "Devotee").trim().charAt(0) || "D").toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h4 className="font-bold text-stone-900 text-xs truncate">
                      {user.name && user.name.trim() ? user.name : "Devotee"}
                    </h4>

                    <div className="flex items-center gap-1 text-[11px] text-stone-600">
                      <HiOutlinePhone className="text-amber-700 shrink-0 size-3" />
                      <span className="font-mono">{user.mobile || "-"}</span>
                    </div>

                    <div className="text-[10px] text-stone-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-0.5">
                      <span>Gotra: <strong className="text-stone-700">{user.gotra && user.gotra.trim() ? user.gotra : "-"}</strong></span>
                      <span>•</span>
                      <span>City: <strong className="text-stone-700">{user.city && user.city.trim() ? user.city : "-"}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2 border-l border-amber-100/80">
                  <div className="text-[9px] uppercase text-stone-400 font-bold">Sevas</div>
                  <div className="font-serif text-sm font-bold text-[#3C0F1A]">
                    {user.totalBookings || 0}
                  </div>
                  <div className="text-[11px] font-bold text-amber-900">
                    ₹{Number(user.totalSpent || 0).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isRefreshingDevotees && allUsers.length === 0 && (
            <div className="py-12 text-center text-stone-500 text-xs font-medium flex items-center justify-center gap-2">
              <RefreshCw className="size-4 animate-spin text-amber-700" />
              <span>Loading registered devotees from database...</span>
            </div>
          )}

          {filteredUsers.length === 0 && !isRefreshingDevotees && (
            <div className="py-8 text-center text-stone-500 text-xs font-medium">
              No matching registered devotees found.
            </div>
          )}
        </Card>
      )}
      <BookingDetailModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onUpdateStatus={handleUpdateBookingStatus}
      />
      <DevoteeDetailModal
        devotee={selectedDevotee}
        bookings={allBookings}
        onClose={() => setSelectedDevotee(null)}
      />
    </div>
  );
}
