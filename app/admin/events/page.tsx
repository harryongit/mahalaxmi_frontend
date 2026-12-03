"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAdmin } from "../admin-context";
import { Head, Card } from "../admin-ui";
import { adminContentApi, EventItem, getMediaUrl, IMAGE_UPLOAD_HINT } from "@/src/lib/api";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
  Upload,
  Image as ImageIcon,
  Trash2,
  Edit3,
  Eye,
  Plus,
  Loader2,
  RefreshCw,
  Search,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Star,
} from "lucide-react";

function toInputDate(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = Date.parse(trimmed);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  return "";
}

function parseTimeTokens(raw?: string | null): { startTime: string; endTime: string } {
  if (!raw) return { startTime: "", endTime: "" };
  const matches: string[] = [];
  const regex = /\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b|\b(\d{1,2}):(\d{2})\b/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    let hour = 0;
    let minute = 0;
    if (m[1] !== undefined) {
      hour = parseInt(m[1], 10);
      minute = parseInt(m[2] || "0", 10);
      const mer = m[3].toUpperCase();
      if (mer === "PM" && hour < 12) hour += 12;
      if (mer === "AM" && hour === 12) hour = 0;
    } else {
      hour = parseInt(m[4], 10);
      minute = parseInt(m[5], 10);
    }
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      matches.push(`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
    }
  }
  return {
    startTime: matches[0] || "",
    endTime: matches.length >= 2 ? matches[matches.length - 1] : "",
  };
}

function formatTime24To12(hhmm: string): string {
  if (!hhmm || !hhmm.includes(":")) return hhmm;
  const [hStr, mStr] = hhmm.split(":");
  const h = parseInt(hStr, 10);
  if (isNaN(h)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${mStr} ${suffix}`;
}

function collectEventImages(ev: EventItem): string[] {
  const list = Array.isArray(ev.images) ? ev.images : [];
  const merged = [...list];
  if (ev.image && !merged.includes(ev.image)) {
    merged.unshift(ev.image);
  }
  return merged.map((u) => String(u || "").trim()).filter(Boolean);
}

export default function EventsAdminPage() {
  const { setS } = useAdmin();

  const [eventsList, setEventsList] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "EXPIRED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [viewingEvent, setViewingEvent] = useState<EventItem | null>(null);
  const [viewImageIdx, setViewImageIdx] = useState(0);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    tag: "Major Utsav",
    from_date: "",
    to_date: "",
    start_time: "",
    end_time: "",
    description: "",
    images: [] as string[],
  });

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const data = await adminContentApi.getEvents();
      if (Array.isArray(data)) {
        setEventsList(data);
        setS((prev) => ({
          ...prev,
          events: data.map((ev) => ({
            id: String(ev.id),
            date: ev.date || ev.from_date || "",
            name: ev.title || ev.name || "",
            note: ev.description || ev.note || "",
          })),
        }));
      }
    } catch (err: any) {
      console.error("Failed to fetch admin festivals:", err);
      toast.error(err?.message || "Failed to load festivals.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const activeCount = useMemo(
    () => eventsList.filter((ev) => !ev.is_expired).length,
    [eventsList]
  );
  const expiredCount = eventsList.length - activeCount;

  const filteredEvents = useMemo(() => {
    return eventsList.filter((ev) => {
      if (statusFilter === "ACTIVE" && ev.is_expired) return false;
      if (statusFilter === "EXPIRED" && !ev.is_expired) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          (ev.title || ev.name || "").toLowerCase().includes(q) ||
          (ev.description || ev.note || "").toLowerCase().includes(q) ||
          (ev.date || ev.from_date || "").toLowerCase().includes(q) ||
          (ev.time || "").toLowerCase().includes(q) ||
          (ev.tag || "").toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [eventsList, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setUploadError(null);
    setFormData({
      title: "",
      tag: "Major Utsav",
      from_date: new Date().toISOString().slice(0, 10),
      to_date: "",
      start_time: "06:00",
      end_time: "21:00",
      description: "",
      images: [],
    });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (ev: EventItem) => {
    const parsedTimes = parseTimeTokens(ev.time);
    setEditingEvent(ev);
    setUploadError(null);
    setFormData({
      title: ev.title || ev.name || "",
      tag: ev.tag || "Festival",
      from_date: toInputDate(ev.from_date) || toInputDate(ev.date) || "",
      to_date: toInputDate(ev.to_date) || "",
      start_time: parsedTimes.startTime,
      end_time: parsedTimes.endTime,
      description: ev.description || ev.note || "",
      images: collectEventImages(ev),
    });
    setIsFormModalOpen(true);
  };

  const handleMultipleImageUpload = async (files: FileList) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      try {
        const res = await adminContentApi.uploadImage(file);
        if (res?.url) {
          uploadedUrls.push(res.url);
        } else {
          errors.push(`"${file.name}": No image URL returned from server.`);
        }
      } catch (err: any) {
        errors.push(err?.message || `Failed to upload "${file.name}".`);
      }
    }

    if (uploadedUrls.length > 0) {
      setFormData((prev) => ({
        ...prev,
        images: Array.from(new Set([...prev.images, ...uploadedUrls])),
      }));
      toast.success(
        `${uploadedUrls.length} festival ${uploadedUrls.length === 1 ? "image" : "images"} uploaded.`
      );
    }

    if (errors.length > 0) {
      const combined = errors.join(" ");
      setUploadError(combined);
      toast.error(combined);
    }

    setUploading(false);
  };

  const handleRemoveImage = (urlToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((url) => url !== urlToRemove),
    }));
  };

  const handleSetCoverImage = (urlToPromote: string) => {
    setFormData((prev) => ({
      ...prev,
      images: [urlToPromote, ...prev.images.filter((url) => url !== urlToPromote)],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = formData.title.trim();
    const fromD = formData.from_date.trim();
    const toD = formData.to_date.trim();
    const desc = formData.description.trim();
    const cleanedImages = formData.images.map((u) => u.trim()).filter(Boolean);

    if (!title) {
      toast.error("Please enter a festival title.");
      return;
    }
    if (!fromD) {
      toast.error("Please select a festival start date.");
      return;
    }
    if (toD && toD < fromD) {
      toast.error("End date cannot be earlier than start date.");
      return;
    }
    if (!desc) {
      toast.error("Please enter a festival description.");
      return;
    }
    if (cleanedImages.length === 0) {
      toast.error("At least one festival image is mandatory.");
      return;
    }

    let timeFormatted = "";
    if (formData.start_time && formData.end_time) {
      timeFormatted = `${formatTime24To12(formData.start_time)} – ${formatTime24To12(formData.end_time)}`;
    } else if (formData.start_time) {
      timeFormatted = formatTime24To12(formData.start_time);
    }

    const computedDate = toD && toD !== fromD ? `${fromD} – ${toD}` : fromD;

    const payload = {
      title,
      name: title,
      tag: formData.tag.trim() || "Festival",
      from_date: fromD,
      to_date: toD && toD !== fromD ? toD : "",
      date: computedDate,
      time: timeFormatted,
      description: desc,
      note: desc,
      image: cleanedImages[0],
      images: cleanedImages,
    };

    setSaving(true);
    try {
      if (editingEvent) {
        const res = await adminContentApi.updateEvent(editingEvent.id, payload);
        toast.success(res?.message || "Festival updated successfully!");
      } else {
        const res = await adminContentApi.createEvent(payload);
        toast.success(res?.message || "Festival created successfully!");
      }
      setIsFormModalOpen(false);
      setEditingEvent(null);
      await fetchEvents();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save festival.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ev: EventItem) => {
    if (!window.confirm(`Delete festival "${ev.title || ev.name}"?`)) return;
    setDeletingId(ev.id);
    try {
      const res = await adminContentApi.deleteEvent(ev.id);
      toast.success(res?.message || "Festival deleted successfully.");
      setEventsList((prev) => prev.filter((item) => item.id !== ev.id));
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete festival.");
    } finally {
      setDeletingId(null);
    }
  };

  const viewingImages = viewingEvent ? collectEventImages(viewingEvent) : [];

  return (
    <div className="space-y-6">
      <Head
        title="Festivals & Utsavs"
        sub="Manage Mandir festivals with date and time schedules. Expired festivals automatically disappear from the landing page while remaining marked Expired here."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchEvents}
              disabled={loading}
              className="py-2.5 px-4 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin text-amber-600" : ""}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="bg-[#380D12] text-amber-200 hover:bg-[#4A151C] hover:text-white font-semibold text-xs py-2.5 px-5 rounded-full shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="size-3.5 stroke-[3]" />
              <span>Add Festival</span>
            </button>
          </div>
        }
      />

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Total Festivals
            </span>
            <div className="size-8 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Sparkles className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-[#380D12]">
            {eventsList.length}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">All scheduled Mandir utsavs</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Upcoming / Active
            </span>
            <div className="size-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-emerald-700">
            {activeCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">Visible on public Festivals page</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Expired
            </span>
            <div className="size-8 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
              <AlertTriangle className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-rose-700">
            {expiredCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">Auto-hidden from public site</p>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === "ALL"
                  ? "bg-[#380D12] text-amber-200 shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              All ({eventsList.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ACTIVE")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === "ACTIVE"
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              Upcoming / Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("EXPIRED")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === "EXPIRED"
                  ? "bg-rose-700 text-white shadow-xs"
                  : "bg-rose-50 text-rose-800 hover:bg-rose-100"
              }`}
            >
              Expired ({expiredCount})
            </button>
          </div>

          {/* Search */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
            <input
              type="text"
              placeholder="Search title, date, time, description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2 rounded-xl border border-stone-200 bg-stone-50/70 text-xs text-stone-800 placeholder:text-stone-400 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Festivals Table */}
      <Card className="!p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/90 text-[11px] uppercase tracking-wider text-stone-500 font-bold">
                <th className="py-3.5 pl-6 pr-4">Festival</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && eventsList.length === 0 ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="py-4 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="size-12 rounded-xl bg-stone-200 shrink-0" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-32 bg-stone-200 rounded" />
                          <div className="h-3 w-20 bg-amber-100 rounded-full" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-3 w-48 bg-stone-100 rounded" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="h-3 w-24 bg-stone-100 rounded" />
                        <div className="h-3 w-20 bg-stone-100 rounded" />
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="h-5 w-16 bg-stone-100 rounded-full mx-auto" />
                    </td>
                    <td className="py-4 pl-4 pr-6 text-right">
                      <div className="h-7 w-24 bg-stone-100 rounded-lg ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-stone-400 text-xs">
                    <Calendar className="size-9 mx-auto mb-2.5 text-stone-300" />
                    <p className="font-semibold text-sm text-stone-600">No festivals found</p>
                    <p className="text-stone-400 mt-1">
                      {eventsList.length === 0
                        ? 'Click "Add Festival" to schedule a temple utsav.'
                        : "Try clearing your search or status filter."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => {
                  const isExpired = Boolean(ev.is_expired);
                  const imagesList = collectEventImages(ev);
                  const primaryUrl = imagesList[0] ? getMediaUrl(imagesList[0]) : "";
                  const dateLabel =
                    ev.from_date && ev.to_date && ev.from_date !== ev.to_date
                      ? `${ev.from_date} – ${ev.to_date}`
                      : ev.date || ev.from_date || "Date Not Set";

                  return (
                    <tr
                      key={ev.id}
                      className={`transition-colors ${
                        isExpired ? "bg-rose-50/30 hover:bg-rose-50/55" : "hover:bg-amber-50/35"
                      }`}
                    >
                      {/* Festival Thumbnail, Title & Tag */}
                      <td className="py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="relative size-12 rounded-xl overflow-hidden border border-stone-200 bg-stone-100 shrink-0 flex items-center justify-center">
                            {primaryUrl ? (
                              <img
                                src={primaryUrl}
                                alt={ev.title || ev.name || "Festival"}
                                className="size-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="size-4 text-stone-300" />
                            )}
                            {imagesList.length > 1 && (
                              <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/80 text-white text-[9px] font-bold leading-tight">
                                +{imagesList.length - 1}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-serif font-bold text-sm text-[#380D12] truncate max-w-[190px]">
                              {ev.title || ev.name || "Untitled Festival"}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {ev.tag && (
                                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100/90 text-amber-900 border border-amber-200/80 truncate max-w-[120px]">
                                  {ev.tag}
                                </span>
                              )}
                              {imagesList.length > 1 && (
                                <span className="text-[10px] font-medium text-stone-400 shrink-0">
                                  {imagesList.length} photos
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <p
                          className="text-xs text-stone-600 line-clamp-2 leading-relaxed"
                          title={ev.description || ev.note || ""}
                        >
                          {ev.description || ev.note || "—"}
                        </p>
                      </td>

                      {/* Date & Time */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs text-stone-800 font-semibold">
                            <Calendar className="size-3.5 text-amber-700 shrink-0" />
                            <span>{dateLabel}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                            <Clock className="size-3 text-stone-400 shrink-0" />
                            <span>{ev.time || "All Day"}</span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {isExpired ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertTriangle className="size-3 text-rose-600" />
                            <span>Expired</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            <span>Active</span>
                          </span>
                        )}
                      </td>

                      {/* Actions: View, Edit, Delete */}
                      <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setViewImageIdx(0);
                              setViewingEvent(ev);
                            }}
                            className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 hover:text-[#380D12] transition-colors cursor-pointer"
                            title="View Festival Details"
                          >
                            <Eye className="size-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(ev)}
                            className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-amber-50 text-stone-600 hover:text-amber-800 hover:border-amber-300 transition-colors cursor-pointer"
                            title="Edit Festival"
                          >
                            <Edit3 className="size-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(ev)}
                            disabled={deletingId === ev.id}
                            className="p-2 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 transition-colors disabled:opacity-50 cursor-pointer"
                            title="Delete Festival"
                          >
                            <Trash2 className="size-3.5" />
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
            Showing <strong className="text-stone-700">{filteredEvents.length}</strong> of{" "}
            <strong className="text-stone-700">{eventsList.length}</strong> festivals
          </span>
          <span>Sorted by Active first, then earliest upcoming date &amp; time</span>
        </div>
      </Card>

      {/* VIEW FESTIVAL MODAL */}
      {viewingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden text-stone-800">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50/70 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-8 rounded-xl bg-[#380D12] text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles className="size-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-[#380D12] leading-tight">
                    Festival Details
                  </h3>
                </div>
                {viewingEvent.is_expired ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 shrink-0">
                    <AlertTriangle className="size-3" />
                    <span>Expired</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    <span>Active</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 transition-colors cursor-pointer shrink-0"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div data-lenis-prevent className="p-6 space-y-5 overflow-y-auto overscroll-contain flex-1 min-h-0">
              {/* Banner Photo Showcase */}
              <div className="space-y-2.5">
                <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-stone-200 bg-stone-100">
                  {viewingImages[viewImageIdx] ? (
                    <img
                      src={getMediaUrl(viewingImages[viewImageIdx])}
                      alt={viewingEvent.title || viewingEvent.name || "Festival"}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="size-full flex flex-col items-center justify-center text-stone-400">
                      <ImageIcon className="size-10 stroke-1" />
                      <span className="text-xs mt-1">No Banner Image</span>
                    </div>
                  )}
                  {viewingImages.length > 1 && (
                    <span className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-full bg-black/75 text-white text-[10px] font-bold">
                      Photo {viewImageIdx + 1} of {viewingImages.length}
                    </span>
                  )}
                </div>

                {viewingImages.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {viewingImages.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setViewImageIdx(idx)}
                        className={`w-16 h-11 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                          idx === viewImageIdx
                            ? "border-[#380D12] ring-2 ring-amber-400/50"
                            : "border-stone-200 opacity-65 hover:opacity-100"
                        }`}
                      >
                        <img src={getMediaUrl(imgUrl)} alt="" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Title & Tag */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h4 className="font-serif text-xl sm:text-2xl font-bold text-[#380D12]">
                  {viewingEvent.title || viewingEvent.name}
                </h4>
                {viewingEvent.tag && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300/80 shrink-0">
                    {viewingEvent.tag}
                  </span>
                )}
              </div>

              {/* Date & Time Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-stone-200/90 bg-stone-50/70 p-3.5 flex items-start gap-3">
                  <div className="size-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <Calendar className="size-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 block">
                      Festival Date
                    </span>
                    <span className="text-xs font-bold text-stone-800 mt-0.5 block">
                      {viewingEvent.from_date &&
                      viewingEvent.to_date &&
                      viewingEvent.from_date !== viewingEvent.to_date
                        ? `${viewingEvent.from_date} – ${viewingEvent.to_date}`
                        : viewingEvent.date || viewingEvent.from_date || "Date Not Set"}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-stone-200/90 bg-stone-50/70 p-3.5 flex items-start gap-3">
                  <div className="size-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <Clock className="size-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 block">
                      Event Timing
                    </span>
                    <span className="text-xs font-bold text-stone-800 mt-0.5 block">
                      {viewingEvent.time || "All Day"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/40 p-4 space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider font-bold text-amber-900/70 block">
                  Description
                </span>
                <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-line">
                  {viewingEvent.description || viewingEvent.note || "No description provided."}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-stone-200 bg-stone-50/80 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const target = viewingEvent;
                  setViewingEvent(null);
                  handleDelete(target);
                }}
                className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="size-3.5" />
                <span>Delete</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingEvent;
                    setViewingEvent(null);
                    handleOpenEdit(target);
                  }}
                  className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Edit3 className="size-3.5" />
                  <span>Edit Festival</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingEvent(null)}
                  className="px-5 py-2 rounded-xl bg-[#380D12] hover:bg-[#4A151C] text-amber-200 text-xs font-bold cursor-pointer transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT FESTIVAL MODAL */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden">
            {/* Pinned Modal Header */}
            <div className="px-6 py-4 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-[#380D12] text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles className="size-4" />
                </div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#380D12]">
                  {editingEvent ? "Update Festival" : "Create New Festival"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 transition-colors cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Scrollable Form Fields */}
              <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    Festival Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kirnotsav Sun-Ray Festival"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-900 font-semibold focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Tag / Badge</label>
                  <input
                    type="text"
                    placeholder="e.g. Major Utsav"
                    value={formData.tag}
                    onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    Start Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.from_date}
                    onChange={(e) => setFormData({ ...formData, from_date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    End Date <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="date"
                    min={formData.from_date || undefined}
                    value={formData.to_date}
                    onChange={(e) => setFormData({ ...formData, to_date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    End Time <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the festival rituals, sacred significance, and devotee timings..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Multiple Images Upload */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-stone-600">
                    Festival Images <span className="text-rose-500">*</span>{" "}
                    <span className="text-[11px] font-normal text-stone-400">
                      (Multiple allowed, at least 1 required)
                    </span>
                  </label>
                  <span className="text-[11px] font-semibold text-amber-800">
                    {formData.images.length} uploaded
                  </span>
                </div>

                {/* Upload Control Only */}
                <label className="w-full py-2.5 px-4 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  {uploading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Upload className="size-3.5" />
                  )}
                  <span>{uploading ? "Uploading Image(s)..." : "Upload Festival Image(s)"}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploading}
                    className="hidden"
                    onChange={(ev) => {
                      if (ev.target.files) handleMultipleImageUpload(ev.target.files);
                      ev.target.value = "";
                    }}
                  />
                </label>

                <p className="text-[11px] text-stone-500 font-medium">
                  {IMAGE_UPLOAD_HINT}
                </p>

                {uploadError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium flex items-start gap-2">
                    <AlertTriangle className="size-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Uploaded Images Preview Grid */}
                {formData.images.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-rose-200 bg-rose-50/40 py-5 text-center text-xs text-rose-700">
                    <ImageIcon className="size-5 mx-auto mb-1 text-rose-400" />
                    Please upload at least one festival image.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {formData.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative aspect-video rounded-xl overflow-hidden border border-stone-200 bg-stone-100 group"
                      >
                        <img
                          src={getMediaUrl(url)}
                          alt={`Festival photo ${idx + 1}`}
                          className="size-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5 shadow">
                            <Star className="size-2.5 fill-current" />
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(url)}
                            className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 hover:bg-amber-500 hover:text-stone-950 text-white text-[9px] font-bold cursor-pointer transition-colors"
                            title="Set as primary cover image"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(url)}
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 size-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              </div>

              {/* Pinned Modal Footer */}
              <div className="px-6 py-4 border-t border-stone-200 bg-stone-50/80 flex justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-5 py-2 rounded-xl bg-[#380D12] text-amber-200 hover:bg-[#4A151C] hover:text-white text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {saving && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{editingEvent ? "Update Festival" : "Create Festival"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
