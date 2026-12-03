"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarCheck,
  Check,
  CheckCheck,
  Gift,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  RefreshCw,
  X,
} from "lucide-react";
import {
  adminNotificationsApi,
  AdminNotificationItem,
  AdminNotificationsResponse,
} from "@/src/lib/api";
import { toast } from "sonner";

type CategoryFilter = "all" | "unread" | "booking" | "testimonial" | "enquiry" | "donation";

const CATEGORY_META: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; bg: string; text: string; label: string }
> = {
  booking: {
    icon: CalendarCheck,
    bg: "bg-emerald-50 border-emerald-200",
    text: "text-emerald-700",
    label: "Booking",
  },
  testimonial: {
    icon: MessageSquareQuote,
    bg: "bg-amber-50 border-amber-200",
    text: "text-amber-700",
    label: "Testimonial",
  },
  enquiry: {
    icon: Mail,
    bg: "bg-blue-50 border-blue-200",
    text: "text-blue-700",
    label: "Enquiry",
  },
  donation: {
    icon: Gift,
    bg: "bg-rose-50 border-rose-200",
    text: "text-rose-700",
    label: "Donation",
  },
  whatsapp: {
    icon: MessageCircle,
    bg: "bg-red-50 border-red-200",
    text: "text-red-700",
    label: "WhatsApp",
  },
};

export function AdminNotificationBell() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const seenKeysRef = useRef<Set<string> | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [markingAll, setMarkingAll] = useState(false);

  const { data, isFetching, refetch } = useQuery<AdminNotificationsResponse>({
    queryKey: ["admin", "notifications"],
    queryFn: () => adminNotificationsApi.getAll(),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
    staleTime: 10000,
  });

  const items = useMemo(() => (Array.isArray(data?.items) ? data.items : []), [data]);
  const unreadCount = Number(data?.unread_count || 0);

  // Detect brand-new unread notifications arriving while admin panel is open
  useEffect(() => {
    if (!data?.items) return;
    const currentKeys = new Set(data.items.map((it) => it.key));

    if (seenKeysRef.current === null) {
      seenKeysRef.current = currentKeys;
      return;
    }

    const newlyArrived = data.items.filter(
      (it) => !it.is_read && !seenKeysRef.current!.has(it.key)
    );
    if (newlyArrived.length > 0) {
      const latest = newlyArrived[0];
      toast.info(latest.title, { description: latest.message });
    }
    seenKeysRef.current = currentKeys;
  }, [data]);

  // Close popup on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === "unread") return !item.is_read;
      if (filter !== "all") return item.category === filter;
      return true;
    });
  }, [items, filter]);

  const handleMarkOneRead = async (
    e: React.MouseEvent,
    key: string
  ) => {
    e.stopPropagation();
    try {
      const updated = await adminNotificationsApi.markRead([key]);
      queryClient.setQueryData(["admin", "notifications"], updated);
    } catch {
      // Non-fatal
    }
  };

  const handleItemClick = async (item: AdminNotificationItem) => {
    setIsOpen(false);
    if (!item.is_read) {
      try {
        const updated = await adminNotificationsApi.markRead([item.key]);
        queryClient.setQueryData(["admin", "notifications"], updated);
      } catch {
        // Navigate regardless
      }
    }
    router.push(item.href || "/admin");
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      const updated = await adminNotificationsApi.markAllRead();
      queryClient.setQueryData(["admin", "notifications"], updated);
      toast.success("All notifications marked as read.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) refetch();
        }}
        className={`relative grid size-9 sm:size-10 place-items-center rounded-full border shadow-xs transition-all cursor-pointer ${
          isOpen
            ? "bg-[#380D12] border-[#380D12] text-amber-200"
            : "bg-white border-stone-200 text-stone-600 hover:text-[#380D12] hover:border-amber-400"
        }`}
        title="Admin Notifications"
        aria-label="Open Notifications Popup"
        aria-expanded={isOpen}
      >
        <Bell className={`size-4 sm:size-5 ${unreadCount > 0 && !isOpen ? "text-[#380D12]" : ""}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white shadow-sm">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute right-0 top-full mt-2.5 w-[330px] sm:w-[410px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-amber-200 bg-white shadow-2xl z-50 overflow-hidden font-sans"
            style={{
              boxShadow: "0 20px 50px -12px rgba(56, 13, 18, 0.25)",
            }}
          >
            {/* Popup Header */}
            <div className="bg-gradient-to-r from-[#380D12] via-[#4D1624] to-[#2B0A12] px-4 py-3.5 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="size-4 text-amber-300 shrink-0" />
                <h3 className="font-serif text-sm sm:text-base font-bold text-amber-100 truncate">
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold shrink-0">
                    {unreadCount} new
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={markingAll}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-200 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                    title="Mark all as read"
                  >
                    <CheckCheck className="size-3.5" />
                    <span className="hidden sm:inline">Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-200 transition-colors cursor-pointer"
                  title="Refresh notifications"
                >
                  <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-200 transition-colors cursor-pointer sm:hidden"
                  aria-label="Close"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Actionable Summary Strip */}
            {((data?.pending_testimonials || 0) > 0 || (data?.open_enquiries || 0) > 0) && (
              <div className="px-4 py-2 bg-amber-50/90 border-b border-amber-200/70 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-amber-900">
                {(data?.pending_testimonials || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      router.push("/admin/testimonials");
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    ★ {data?.pending_testimonials} Testimonial Approval
                  </button>
                )}
                {(data?.open_enquiries || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      router.push("/admin/messages");
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-blue-200 text-blue-800 hover:bg-blue-50 cursor-pointer"
                  >
                    ✉ {data?.open_enquiries} Open Enquiries
                  </button>
                )}
              </div>
            )}

            {/* Category Filter Pills */}
            <div className="px-3 py-2 border-b border-stone-100 bg-stone-50/70 flex items-center gap-1 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "unread", label: `Unread (${unreadCount})` },
                  { id: "booking", label: "Bookings" },
                  { id: "testimonial", label: "Testimonials" },
                  { id: "enquiry", label: "Enquiries" },
                  { id: "donation", label: "Donations" },
                ] as { id: CategoryFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    filter === tab.id
                      ? "bg-[#380D12] text-amber-200"
                      : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Notification Items List */}
            <div
              data-lenis-prevent
              className="max-h-[360px] overflow-y-auto overscroll-contain divide-y divide-stone-100"
            >
              {filteredItems.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <Bell className="size-8 mx-auto text-stone-300" />
                  <p className="text-xs font-bold text-stone-600">
                    {filter === "unread"
                      ? "You're all caught up!"
                      : "No notifications in this category"}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    New bookings, devotee enquiries, donations, and testimonial submissions appear here automatically.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const meta = CATEGORY_META[item.category] || CATEGORY_META.enquiry;
                  const IconComp = meta.icon;

                  return (
                    <div
                      key={item.key}
                      onClick={() => handleItemClick(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleItemClick(item);
                        }
                      }}
                      className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                        item.is_read
                          ? "bg-white hover:bg-stone-50/90 opacity-85"
                          : "bg-amber-50/35 hover:bg-amber-50/80"
                      }`}
                    >
                      <div
                        className={`size-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.bg} ${meta.text}`}
                      >
                        <IconComp className="size-4" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#380D12] leading-snug line-clamp-1">
                            {item.title}
                          </span>
                          {!item.is_read && (
                            <span
                              className="size-2 rounded-full bg-rose-500 shrink-0 mt-1"
                              title="Unread"
                            />
                          )}
                        </div>

                        <p className="text-[11px] text-stone-600 leading-relaxed line-clamp-2">
                          {item.message}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10px] font-medium text-stone-400">
                            {meta.label} • {item.timestamp_label}
                          </span>

                          {!item.is_read && (
                            <button
                              type="button"
                              onClick={(e) => handleMarkOneRead(e, item.key)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 hover:text-[#380D12] px-1.5 py-0.5 rounded hover:bg-amber-100/70 transition-colors cursor-pointer"
                              title="Mark as read"
                            >
                              <Check className="size-3" />
                              <span>Read</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Popup Footer */}
            <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200/80 flex items-center justify-between text-[11px] text-stone-500">
              <span>Live updates every 30s</span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  router.push("/admin/users");
                }}
                className="font-bold text-[#380D12] hover:underline cursor-pointer"
              >
                View Bookings →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

