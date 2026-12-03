"use client";

import { Navbar } from "@/src/components/temple/Navbar";
import { Footer } from "@/src/components/temple/Footer";
import { PageHero } from "@/src/components/temple/PageHero";
import { User, Phone, MapPin, ShieldCheck, Sparkles, Edit3, Check, X, LogIn, Package, MessageSquarePlus, CheckCircle2, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi, bookingApi } from "@/src/lib/api";
import { PujaTestimonialModal, CompletedBookingForTestimonial } from "@/src/components/temple/PujaTestimonialModal";
import { useState, useEffect } from "react";
import { formatDate } from "@/src/lib/utils";
import { useAuth } from "@/src/context/AuthContext";
import { toast } from "sonner";

const GOTRA_OPTIONS = [
  "Kashyapa",
  "Atri",
  "Bharadvaja",
  "Bhrigu",
  "Gautama",
  "Jamadagni",
  "Vasishta",
  "Vishvamitra",
  "Agastya",
  "Angirasa",
  "Parashara",
  "Shandilya",
];

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const { user: authUser, isLoggedIn, isLoading: authLoading, openLoginModal, updateUserLocal } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [testimonialBooking, setTestimonialBooking] = useState<CompletedBookingForTestimonial | null>(null);

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ["user", "me"],
    queryFn: userApi.getProfile,
    enabled: isLoggedIn,
    initialData: authUser || undefined,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const { data: stats } = useQuery({
    queryKey: ["user", "stats"],
    queryFn: userApi.getStats,
    enabled: isLoggedIn,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const { data: bookings, isLoading: isLoadingBookings, isError: isBookingsError } = useQuery({
    queryKey: ["user", "bookings"],
    queryFn: bookingApi.getUserBookings,
    enabled: isLoggedIn,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => userApi.updateProfile(data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["user", "me"] });
      if (updated) {
        updateUserLocal(updated);
      }
      setIsEditing(false);
      toast.success("Profile updated successfully");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Could not update profile. Please try again.");
    },
  });

  const [editForm, setEditForm] = useState({
    name: "",
    mobile: "",
    gotra: "",
    pin_code: "",
    city: "",
    state: "",
    house_no: "",
    road_area: "",
    landmark: "",
    address: "",
  });

  useEffect(() => {
    const activeUser = user || authUser;
    if (activeUser) {
      const currentName = activeUser.name ? String(activeUser.name).trim() : "";
      const isCustomName = currentName && currentName !== "Devotee" && !currentName.startsWith("gAAAAA") && currentName.length <= 60;
      setEditForm({
        name: isCustomName ? currentName : "",
        mobile: activeUser.mobile && !activeUser.mobile.startsWith("gAAAAA") ? activeUser.mobile : "",
        gotra: activeUser.gotra || "",
        pin_code: activeUser.pin_code || "",
        city: activeUser.city || "",
        state: activeUser.state || "",
        house_no: activeUser.house_no || "",
        road_area: activeUser.road_area || "",
        landmark: activeUser.landmark || "",
        address: activeUser.address || "",
      });
    }
  }, [user, authUser]);

  const handleSave = () => {
    updateMutation.mutate({
      name: editForm.name.trim() || "Devotee",
      gotra: editForm.gotra.trim(),
      pin_code: editForm.pin_code.trim(),
      city: editForm.city.trim(),
      state: editForm.state.trim(),
      house_no: editForm.house_no.trim(),
      road_area: editForm.road_area.trim(),
      landmark: editForm.landmark.trim(),
    });
  };

  const bookingsList: any[] = Array.isArray(bookings)
    ? bookings
    : Array.isArray((bookings as any)?.data)
      ? (bookings as any).data
      : [];
  const hasLoadedBookings = Array.isArray(bookings) || Array.isArray((bookings as any)?.data);
  const totalBookedCount = hasLoadedBookings ? bookingsList.length : (stats?.total_orders ?? 0);
  const completedCount = hasLoadedBookings
    ? bookingsList.filter((b: any) => String(b?.paymentStatus || "").trim() === "Completed").length
    : (stats?.completed_orders ?? 0);

  const activeDevotee = user || authUser;
  const devoteeNameRaw = activeDevotee?.name ? String(activeDevotee.name).trim() : "";
  const devoteeDisplayName = devoteeNameRaw && !devoteeNameRaw.startsWith("gAAAAA") && devoteeNameRaw.length <= 60 ? devoteeNameRaw : "Devotee";
  const devoteeInitial = devoteeDisplayName.charAt(0).toUpperCase() || "D";

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-stone-900">
      <Navbar />

      {/* Proper Dark Compact Hero Banner */}
      <PageHero
        breadcrumb="My Profile"
        badge="Verified Devotee"
        title="Devotee"
        titleGold="Account Profile"
        description="Manage your contact details, prasadam delivery address, and gotra ritual preferences."
      />

      <main className="flex-1 py-12 px-4 sm:px-6">
        <div className="container-temple max-w-4xl mx-auto space-y-8">
          {!isLoggedIn && !authLoading ? (
            /* Unauthenticated Devotee Callout Card */
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-amber-300/80 bg-white p-8 sm:p-12 text-center shadow-xl space-y-5"
            >
              <div className="size-16 rounded-full bg-amber-100 border-2 border-amber-300 mx-auto flex items-center justify-center text-amber-800 shadow-sm">
                <Sparkles className="size-8 text-amber-600" />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3C0F1A]">
                  Devotee Sign In Required
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Please log in with your WhatsApp or mobile number to view and manage your sacred devotee profile, addresses, and ritual preferences.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-center">
                <button
                  onClick={() => openLoginModal()}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-gradient-to-r from-[#4A1521] to-[#3B0E19] text-white font-bold text-sm shadow-md hover:brightness-110 transition-all flex items-center justify-center gap-2 border border-amber-400/40 cursor-pointer"
                >
                  <LogIn className="size-4 text-[var(--gold)]" />
                  <span>Devotee Login (WhatsApp / Mobile)</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <>
              {/* Header Devotee Identity Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative rounded-3xl border border-[var(--gold)]/30 p-6 sm:p-8 bg-gradient-to-r from-[#3C0F1A] via-[#4D1624] to-[#2B0A12] text-white shadow-xl overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row items-center gap-6 relative z-10">
                  <div className="size-20 rounded-full bg-[var(--gold)]/20 border-2 border-[var(--gold)] flex items-center justify-center font-serif text-3xl text-[var(--gold)] font-bold shadow-xl shrink-0">
                    {devoteeInitial}
                  </div>

                  <div className="text-center sm:text-left space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--gold)]/15 text-[var(--gold)] text-xs font-semibold border border-[var(--gold)]/30 mb-1">
                      <ShieldCheck className="size-3.5" />
                      <span>Verified Devotee</span>
                    </div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gradient-gold">
                      {devoteeDisplayName}
                    </h1>
                    <p className="text-sm text-amber-100/70">
                      Registered Member {activeDevotee?.city && activeDevotee.city.trim() ? `• ${activeDevotee.city} ` : ""}
                    </p>
                  </div>

                  {isEditing ? (
                    <div className="sm:ml-auto flex gap-2">
                      <button
                        onClick={handleSave}
                        className="px-4 py-2 rounded-full border border-emerald-500/40 bg-emerald-500/20 hover:bg-emerald-500/30 text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md transition-all cursor-pointer"
                      >
                        <Check className="size-3.5 text-emerald-400" />
                        <span>Save</span>
                      </button>
                      <button
                        onClick={() => setIsEditing(false)}
                        className="px-4 py-2 rounded-full border border-rose-500/40 bg-rose-500/20 hover:bg-rose-500/30 text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md transition-all cursor-pointer"
                      >
                        <X className="size-3.5 text-rose-400" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="sm:ml-auto px-4 py-2 rounded-full border border-[var(--gold)]/40 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md transition-all cursor-pointer"
                    >
                      <Edit3 className="size-3.5 text-[var(--gold)]" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </div>
              </motion.div>

              {/* Profile Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Account Details */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4 shadow-sm"
                >
                  <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
                    <User className="size-5 text-amber-800" />
                    <h2 className="font-serif text-xl font-bold text-stone-900">Personal Details</h2>
                  </div>

                  <div className="space-y-3.5 text-sm">
                    <div>
                      <span className="text-xs text-stone-500 font-semibold block">Full Name</span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                        />
                      ) : (
                        <span className="text-stone-900 font-semibold">{devoteeDisplayName}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-xs text-stone-500 font-semibold block">Mobile Number</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Phone className="size-3.5 text-amber-800" />
                        <span className="font-mono font-semibold text-stone-800">
                          {activeDevotee?.mobile && !activeDevotee.mobile.startsWith("gAAAAA") ? activeDevotee.mobile : "N/A"}
                        </span>
                      </div>
                    </div>


                  </div>
                </motion.div>

                {/* Gotra & Ritual Preferences */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4 shadow-sm"
                >
                  <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
                    <Sparkles className="size-5 text-amber-800" />
                    <h2 className="font-serif text-xl font-bold text-stone-900">Ritual Sankalpa Preferences</h2>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div>
                      <span className="text-xs text-stone-500 font-semibold block">Gotra (Ancestral Lineage)</span>
                      {isEditing ? (
                        <select
                          value={editForm.gotra}
                          onChange={(e) => setEditForm({ ...editForm, gotra: e.target.value })}
                          className="mt-1 w-full p-2.5 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500 cursor-pointer"
                        >
                          <option value="">Select Gotra</option>
                          {editForm.gotra && !GOTRA_OPTIONS.includes(editForm.gotra) && (
                            <option value={editForm.gotra}>{editForm.gotra}</option>
                          )}
                          {GOTRA_OPTIONS.map((g) => (
                            <option key={g} value={g}>
                              {g === "Kashyapa" ? "Kashyapa (Default / Universal Gotra)" : g}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-stone-800 font-semibold">
                          {activeDevotee?.gotra && activeDevotee.gotra.trim() ? activeDevotee.gotra : "-"}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-xs text-stone-500 font-semibold block">Devotee Activity Summary</span>
                      <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                        Total sevas booked: <strong>{totalBookedCount}</strong> • Completed: <strong>{completedCount}</strong>
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Aashirwad Box & Prasad Delivery Address Card (All 6 checkout fields) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="rounded-3xl border border-amber-300/70 bg-white p-6 space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Package className="size-5 text-amber-800" />
                    <div>
                      <h2 className="font-serif text-xl font-bold text-stone-900">
                        Aashirwad Box Delivery Address
                      </h2>
                      <p className="text-[11px] text-stone-500">
                        Saved address details used automatically when you opt for Aashirwad Box delivery during seva booking.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-stone-500 font-semibold block">Pincode</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.pin_code}
                        onChange={(e) => setEditForm({ ...editForm, pin_code: e.target.value })}
                        placeholder="e.g. 416012"
                        className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                      />
                    ) : (
                      <span className="font-mono font-semibold text-stone-800 mt-0.5 block">
                        {activeDevotee?.pin_code && String(activeDevotee.pin_code).trim() ? activeDevotee.pin_code : "-"}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs text-stone-500 font-semibold block">City</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        placeholder="e.g. Kolhapur"
                        className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                      />
                    ) : (
                      <span className="text-stone-800 font-semibold mt-0.5 block">
                        {activeDevotee?.city && activeDevotee.city.trim() ? activeDevotee.city : "-"}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs text-stone-500 font-semibold block">State</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.state}
                        onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                        placeholder="e.g. Maharashtra"
                        className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                      />
                    ) : (
                      <span className="text-stone-800 font-semibold mt-0.5 block">
                        {activeDevotee?.state && activeDevotee.state.trim() ? activeDevotee.state : "-"}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs text-stone-500 font-semibold block">House No / Building</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.house_no}
                        onChange={(e) => setEditForm({ ...editForm, house_no: e.target.value })}
                        placeholder="e.g. Flat 402, Shiv Plaza"
                        className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                      />
                    ) : (
                      <span className="text-stone-800 font-semibold mt-0.5 block">
                        {activeDevotee?.house_no && activeDevotee.house_no.trim() ? activeDevotee.house_no : "-"}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs text-stone-500 font-semibold block">Road / Area</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.road_area}
                        onChange={(e) => setEditForm({ ...editForm, road_area: e.target.value })}
                        placeholder="e.g. Mahadwar Road"
                        className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                      />
                    ) : (
                      <span className="text-stone-800 font-semibold mt-0.5 block">
                        {activeDevotee?.road_area && activeDevotee.road_area.trim() ? activeDevotee.road_area : "-"}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs text-stone-500 font-semibold block">Landmark</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.landmark}
                        onChange={(e) => setEditForm({ ...editForm, landmark: e.target.value })}
                        placeholder="e.g. Near Bus Stand"
                        className="mt-1 w-full p-2 border border-stone-300 rounded-lg text-stone-900 bg-white focus:outline-none focus:border-amber-500"
                      />
                    ) : (
                      <span className="text-stone-800 font-semibold mt-0.5 block">
                        {activeDevotee?.landmark && activeDevotee.landmark.trim() ? activeDevotee.landmark : "-"}
                      </span>
                    )}
                  </div>
                </div>

                {activeDevotee?.address && activeDevotee.address.trim() && (
                  <div className="pt-2 border-t border-stone-100 text-xs text-stone-600 flex items-start gap-1.5">
                    <MapPin className="size-3.5 text-amber-800 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-stone-800">Full Delivery Address:</strong> {activeDevotee.address}
                    </span>
                  </div>
                )}
              </motion.div>

              {/* Booking History Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm mt-6"
              >
                <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-5 text-amber-800" />
                    <h2 className="font-serif text-xl font-bold text-stone-900">Seva Booking History</h2>
                  </div>
                </div>

                {isLoadingBookings || isBookingsError ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="p-4 rounded-2xl bg-stone-50 border border-stone-200 animate-pulse space-y-2.5"
                      >
                        <div className="h-5 w-48 rounded bg-stone-200" />
                        <div className="h-3.5 w-32 rounded bg-stone-100" />
                        <div className="h-4 w-20 rounded bg-amber-100" />
                      </div>
                    ))}
                  </div>
                ) : bookings && bookings.length > 0 ? (
                  <div className="space-y-4">
                    {bookings.map((booking: any) => {
                      const isCompleted = String(booking.paymentStatus || "").trim().toLowerCase() === "completed";
                      const hasTestimonial = Boolean(booking.testimonial_id);
                      const tStatus = String(booking.testimonial_status || (booking.testimonial_published ? "approved" : "pending")).toLowerCase();

                      return (
                        <div
                          key={booking.id}
                          className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:shadow-md transition-shadow"
                        >
                          <div className="space-y-1">
                            <div className="font-bold text-stone-900 text-sm">{booking.pujaTitle}</div>
                            <div className="text-xs text-stone-500">
                              Ref: <span className="font-mono font-bold text-amber-800">{booking.bookingRef}</span> • {formatDate(booking.bookingDate)}
                            </div>
                            <div className="text-[11px] text-stone-500 pt-0.5 flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-md font-bold ${booking.paymentStatus === "Completed"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                  : booking.paymentStatus === "Paid & Confirmed"
                                    ? "bg-amber-100 text-amber-800 border border-amber-200"
                                    : "bg-blue-100 text-blue-800 border border-blue-200"
                                  }`}
                              >
                                {booking.paymentStatus}
                              </span>
                              <span>Slot: <strong>{formatDate(booking.pujaSlotDate || booking.bookingDate)}</strong></span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-stone-200 pt-3 sm:pt-0">
                            {isCompleted && (
                              hasTestimonial ? (
                                tStatus === "approved" || booking.testimonial_published ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                                    <CheckCircle2 className="size-3.5 text-emerald-600" />
                                    <span>Testimonial Published</span>
                                  </span>
                                ) : tStatus === "rejected" ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200 text-[11px] font-semibold">
                                    <span>Testimonial Reviewed</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                                    <Clock className="size-3.5 text-amber-600" />
                                    <span>Pending Admin Approval</span>
                                  </span>
                                )
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTestimonialBooking({
                                      id: booking.id,
                                      bookingRef: booking.bookingRef,
                                      pujaTitle: booking.pujaTitle || "Sacred Puja",
                                      userName: booking.userName,
                                      service_slug: booking.service_slug,
                                    })
                                  }
                                  className="px-3.5 py-1.5 rounded-full bg-[#3C0F1A] text-amber-200 hover:bg-[#4D1624] hover:text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <MessageSquarePlus className="size-3.5" />
                                  <span>Add Testimonial</span>
                                </button>
                              )
                            )}
                            <div className="text-right">
                              <div className="font-serif font-bold text-lg text-[#3C0F1A]">₹{booking.amount}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-stone-500 text-sm font-medium">
                    You have not booked any sevas yet.
                  </div>
                )}
              </motion.div>
            </>
          )}
        </div>
      </main>

      <Footer />

      <PujaTestimonialModal
        booking={testimonialBooking}
        defaultName={devoteeDisplayName}
        defaultCity={activeDevotee?.city || ""}
        onClose={() => setTestimonialBooking(null)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["user", "bookings"] });
        }}
      />
    </div>
  );
}
