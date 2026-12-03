"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAdmin } from "../admin-context";
import { Head, Card, Toggle } from "../admin-ui";
import { adminContentApi, serviceApi, TestimonialItem } from "@/src/lib/api";
import { toast } from "sonner";
import {
  Plus,
  RefreshCw,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  MessageSquareQuote,
  X,
  Loader2,
  Sparkles,
  Clock,
  Star,
  UserCheck,
  ShieldCheck,
  Check,
  Ban,
} from "lucide-react";

type StatusFilter = "ALL" | "PENDING" | "PUBLISHED" | "HIDDEN";
type SourceFilter = "ALL" | "USER" | "ADMIN";

function getEffectiveStatus(t: TestimonialItem): "pending" | "approved" | "rejected" {
  const s = (t.status || "").toLowerCase();
  if (t.published) return "approved";
  if (s === "pending" || (!s && t.source === "user" && !t.published)) return "pending";
  return "rejected";
}

export default function TestimonialsAdminPage() {
  const { setS } = useAdmin();
  const queryClient = useQueryClient();

  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [servicesList, setServicesList] = useState<{ id: number; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actingId, setActingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("ALL");
  const [pujaFilter, setPujaFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TestimonialItem | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    puja_name: "",
    service_id: "" as string,
    rating: 5,
    text: "",
    published: true,
  });

  const syncContext = (list: TestimonialItem[]) => {
    setS((prev) => ({
      ...prev,
      testimonials: list.map((t) => ({
        id: String(t.id),
        name: t.name || "Devotee",
        role: t.role || "Devotee",
        text: t.text || "",
        published: Boolean(t.published),
      })),
    }));
  };

  const fetchTestimonials = async () => {
    setLoading(true);
    try {
      const [data, svcs] = await Promise.all([
        adminContentApi.getTestimonials(),
        serviceApi.getServices().catch(() => []),
      ]);
      if (Array.isArray(data)) {
        setItems(data);
        syncContext(data);
      }
      if (Array.isArray(svcs)) {
        setServicesList(
          svcs
            .filter((s: any) => s && s.title)
            .map((s: any) => ({ id: Number(s.id), title: String(s.title) }))
        );
      }
    } catch (err: any) {
      console.error("Failed to fetch testimonials:", err);
      toast.error(err?.message || "Failed to load testimonials.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const invalidatePublicQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["content", "testimonials"] }),
      queryClient.invalidateQueries({ queryKey: ["puja-testimonials"] }),
    ]);
  };

  const pendingCount = useMemo(
    () => items.filter((t) => getEffectiveStatus(t) === "pending").length,
    [items]
  );
  const publishedCount = useMemo(
    () => items.filter((t) => Boolean(t.published)).length,
    [items]
  );
  const hiddenCount = useMemo(
    () => items.filter((t) => getEffectiveStatus(t) === "rejected").length,
    [items]
  );

  const uniquePujas = useMemo(() => {
    const names = new Set<string>();
    items.forEach((t) => {
      if (t.puja_name && t.puja_name.trim()) names.add(t.puja_name.trim());
    });
    return Array.from(names).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((t) => {
      const st = getEffectiveStatus(t);
      if (statusFilter === "PENDING" && st !== "pending") return false;
      if (statusFilter === "PUBLISHED" && !t.published) return false;
      if (statusFilter === "HIDDEN" && st !== "rejected") return false;

      const src = (t.source || "admin").toLowerCase();
      if (sourceFilter === "USER" && src !== "user") return false;
      if (sourceFilter === "ADMIN" && src !== "admin") return false;

      if (pujaFilter !== "ALL") {
        if (pujaFilter === "__GENERAL__") {
          if (t.puja_name && t.puja_name.trim()) return false;
        } else if ((t.puja_name || "").trim() !== pujaFilter) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          (t.name || "").toLowerCase().includes(q) ||
          (t.role || "").toLowerCase().includes(q) ||
          (t.text || "").toLowerCase().includes(q) ||
          (t.puja_name || "").toLowerCase().includes(q) ||
          (t.booking_ref || "").toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [items, statusFilter, sourceFilter, pujaFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      role: "",
      puja_name: "",
      service_id: "",
      rating: 5,
      text: "",
      published: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: TestimonialItem) => {
    setEditingItem(t);
    setFormData({
      name: t.name || "",
      role: t.role || "",
      puja_name: t.puja_name || "",
      service_id: t.service_id ? String(t.service_id) : "",
      rating: t.rating || 5,
      text: t.text || "",
      published: Boolean(t.published),
    });
    setIsModalOpen(true);
  };

  const handleServiceSelectChange = (selectedVal: string) => {
    if (!selectedVal) {
      setFormData((prev) => ({ ...prev, service_id: "", puja_name: "" }));
      return;
    }
    const found = servicesList.find((s) => String(s.id) === selectedVal || s.title === selectedVal);
    if (found) {
      setFormData((prev) => ({
        ...prev,
        service_id: String(found.id),
        puja_name: found.title,
      }));
    } else {
      setFormData((prev) => ({ ...prev, service_id: "", puja_name: selectedVal }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = formData.text.trim();
    if (!trimmedText) {
      toast.error("Please enter the devotee testimonial quote.");
      return;
    }

    const payload: Partial<TestimonialItem> = {
      name: formData.name.trim() || "Devotee",
      role: formData.role.trim() || "Devotee",
      puja_name: formData.puja_name.trim() || null,
      service_id: formData.service_id ? Number(formData.service_id) : null,
      rating: formData.rating || 5,
      text: trimmedText,
      published: formData.published,
    };

    setSaving(true);
    try {
      if (editingItem) {
        const res = await adminContentApi.updateTestimonial(editingItem.id, payload);
        toast.success(res?.message || "Testimonial updated successfully.");
      } else {
        const res = await adminContentApi.createTestimonial(payload);
        toast.success(res?.message || "Testimonial created successfully.");
      }
      setIsModalOpen(false);
      setEditingItem(null);
      await fetchTestimonials();
      await invalidatePublicQueries();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save testimonial.");
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (item: TestimonialItem) => {
    setActingId(item.id);
    try {
      const res = await adminContentApi.approveTestimonial(item.id);
      const nextList = items.map((it) =>
        it.id === item.id ? { ...it, published: true, status: "approved" } : it
      );
      setItems(nextList);
      syncContext(nextList);
      await invalidatePublicQueries();
      toast.success(res?.message || "Testimonial approved and published on the landing page!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to approve testimonial.");
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (item: TestimonialItem) => {
    setActingId(item.id);
    try {
      const res = await adminContentApi.rejectTestimonial(item.id);
      const nextList = items.map((it) =>
        it.id === item.id ? { ...it, published: false, status: "rejected" } : it
      );
      setItems(nextList);
      syncContext(nextList);
      await invalidatePublicQueries();
      toast.success(res?.message || "Testimonial hidden from landing page.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to hide testimonial.");
    } finally {
      setActingId(null);
    }
  };

  const handleToggle = async (item: TestimonialItem) => {
    setActingId(item.id);
    try {
      const res = await adminContentApi.toggleTestimonialStatus(item.id);
      const nextPub = Boolean(res?.published ?? !item.published);
      const nextList = items.map((it) =>
        it.id === item.id
          ? { ...it, published: nextPub, status: nextPub ? "approved" : "rejected" }
          : it
      );
      setItems(nextList);
      syncContext(nextList);
      await invalidatePublicQueries();
      toast.success(
        res?.message ||
          (nextPub ? "Approved & published on landing page." : "Hidden from landing page.")
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to toggle testimonial visibility.");
    } finally {
      setActingId(null);
    }
  };

  const handleDelete = async (item: TestimonialItem) => {
    if (!window.confirm(`Delete testimonial from "${item.name || "Devotee"}"?`)) return;
    setDeletingId(item.id);
    try {
      const res = await adminContentApi.deleteTestimonial(item.id);
      const nextList = items.filter((it) => it.id !== item.id);
      setItems(nextList);
      syncContext(nextList);
      await invalidatePublicQueries();
      toast.success(res?.message || "Testimonial deleted successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete testimonial.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Head
        title="Testimonials & Puja Reviews"
        sub="Approve devotee testimonials submitted after completed pujas, or manually add puja-wise testimonials. Only Approved testimonials appear on the landing page and puja pages."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchTestimonials}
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
              <span>New Testimonial</span>
            </button>
          </div>
        }
      />

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Total Testimonials
            </span>
            <div className="size-8 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <MessageSquareQuote className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-[#380D12]">
            {items.length}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">All devotee voices saved</p>
        </Card>

        <Card
          className={`p-5 cursor-pointer transition-all ${
            pendingCount > 0 ? "border-amber-400 bg-amber-50/40" : ""
          }`}
        >
          <div onClick={() => setStatusFilter("PENDING")}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-bold text-amber-700">
                Pending Admin Approval
              </span>
              <div className="size-8 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800">
                <Clock className="size-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-amber-900">
              {pendingCount}
            </div>
            <p className="mt-1 text-[11px] text-amber-800/80 font-medium">
              Submitted from completed pujas
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Approved & Live
            </span>
            <div className="size-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-emerald-700">
            {publishedCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">
            Visible on landing page
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Hidden / Declined
            </span>
            <div className="size-8 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-600">
              <EyeOff className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-stone-700">
            {hiddenCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">Not displayed publicly</p>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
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
              All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("PENDING")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                statusFilter === "PENDING"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              <Clock className="size-3.5" />
              <span>Pending Approval ({pendingCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("PUBLISHED")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === "PUBLISHED"
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              Approved & Live ({publishedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("HIDDEN")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === "HIDDEN"
                  ? "bg-stone-800 text-white shadow-xs"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              Hidden ({hiddenCount})
            </button>
          </div>

          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
            <input
              type="text"
              placeholder="Search devotee, puja name, booking ref..."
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

        {/* Source & Puja Filter Row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 mr-1">
            Source:
          </span>
          {(["ALL", "USER", "ADMIN"] as SourceFilter[]).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                sourceFilter === src
                  ? "bg-[#380D12]/10 text-[#380D12] border border-[#380D12]/25"
                  : "bg-stone-50 text-stone-500 border border-stone-200 hover:bg-stone-100"
              }`}
            >
              {src === "ALL"
                ? "All Sources"
                : src === "USER"
                ? "Devotee Submissions"
                : "Admin Added"}
            </button>
          ))}

          {uniquePujas.length > 0 && (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Puja:
              </span>
              <select
                value={pujaFilter}
                onChange={(e) => setPujaFilter(e.target.value)}
                className="px-3 py-1 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:border-amber-500 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Pujas</option>
                <option value="__GENERAL__">General Temple Experience</option>
                {uniquePujas.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Card>

      {/* Testimonials List */}
      {loading && items.length === 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((n) => (
            <Card key={n} className="p-5 animate-pulse space-y-3">
              <div className="h-4 w-3/4 bg-stone-200 rounded" />
              <div className="h-4 w-full bg-stone-100 rounded" />
              <div className="h-8 w-32 bg-stone-100 rounded-xl" />
            </Card>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="py-14 text-center space-y-3">
          <MessageSquareQuote className="size-9 mx-auto text-stone-300" />
          <p className="font-serif text-base font-bold text-stone-700">No testimonials found</p>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            {items.length === 0
              ? 'Click "New Testimonial" to add devotee blessings or wait for devotees to submit testimonials after completed pujas.'
              : "Try clearing your search or status filter."}
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredItems.map((t) => {
            const effStatus = getEffectiveStatus(t);
            const isUserSource = (t.source || "admin").toLowerCase() === "user";
            const starsCount = Math.max(1, Math.min(5, t.rating || 5));

            return (
              <Card
                key={t.id}
                className={`p-5 flex flex-col justify-between gap-4 ${
                  effStatus === "pending" ? "border-amber-300 ring-1 ring-amber-200/70" : ""
                }`}
              >
                <div className="space-y-3">
                  {/* Top Meta Row: Source + Approval Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isUserSource ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <UserCheck className="size-3" />
                          <span>Devotee Submission</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200">
                          <ShieldCheck className="size-3" />
                          <span>Admin Added</span>
                        </span>
                      )}
                      {t.booking_ref && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          {t.booking_ref}
                        </span>
                      )}
                    </div>

                    {effStatus === "approved" ? (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        <span>Approved & Live</span>
                      </span>
                    ) : effStatus === "pending" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                        <Clock className="size-3" />
                        <span>Pending Approval</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-stone-100 text-stone-600 border border-stone-200 shrink-0">
                        <EyeOff className="size-3" />
                        <span>Hidden</span>
                      </span>
                    )}
                  </div>

                  {/* Devotee Header & Stars */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-10 rounded-full bg-gradient-to-tr from-[#380D12] to-amber-800 text-amber-200 flex items-center justify-center font-serif font-bold text-sm shrink-0">
                        {(t.name || "D").slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-serif font-bold text-base text-[#380D12] truncate">
                          {t.name || "Devotee"}
                        </h4>
                        <p className="text-[11px] font-medium text-stone-500 truncate">
                          {t.role || "Devotee"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 text-amber-500 shrink-0 pt-1">
                      {Array.from({ length: starsCount }).map((_, idx) => (
                        <Star key={idx} className="size-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>

                  {/* Puja-wise Badge */}
                  {t.puja_name && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] font-bold text-amber-900">
                      <Sparkles className="size-3 text-amber-700 shrink-0" />
                      <span>Puja: {t.puja_name}</span>
                    </div>
                  )}

                  <p className="text-xs text-stone-700 leading-relaxed italic bg-amber-50/40 border border-amber-200/60 rounded-2xl p-3.5">
                    &ldquo;{t.text}&rdquo;
                  </p>
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {effStatus !== "approved" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApprove(t)}
                          disabled={actingId === t.id}
                          className="px-3.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {actingId === t.id ? (
                            <RefreshCw className="size-3 animate-spin" />
                          ) : (
                            <Check className="size-3.5 stroke-[2.5]" />
                          )}
                          <span>Approve &amp; Publish</span>
                        </button>
                        {effStatus === "pending" && (
                          <button
                            type="button"
                            onClick={() => handleReject(t)}
                            disabled={actingId === t.id}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 bg-stone-100 text-stone-700 border border-stone-200 hover:bg-stone-200 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <Ban className="size-3" />
                            <span>Hide</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggle(t)}
                        disabled={actingId === t.id}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                      >
                        {actingId === t.id ? (
                          <RefreshCw className="size-3 animate-spin" />
                        ) : (
                          <Eye className="size-3" />
                        )}
                        <span>Live on Site (Click to Hide)</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(t)}
                      className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-amber-50 text-stone-600 hover:text-amber-800 hover:border-amber-300 transition-colors cursor-pointer"
                      title="Edit Testimonial"
                    >
                      <Edit3 className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(t)}
                      disabled={deletingId === t.id}
                      className="p-2 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Delete Testimonial"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT TESTIMONIAL MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden">
            {/* Pinned Header */}
            <div className="px-6 py-4 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-[#380D12] text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles className="size-4" />
                </div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#380D12]">
                  {editingItem ? "Edit Testimonial" : "Add New Testimonial"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 transition-colors cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">
                      Devotee Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kulkarni"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-900 font-semibold focus:bg-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">
                      Role / City
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Pilgrim, Pune"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Puja / Seva Selector (Puja-wise) */}
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    Select Puja / Seva (Optional — Puja Wise)
                  </label>
                  <select
                    value={
                      formData.service_id &&
                      servicesList.some((s) => String(s.id) === formData.service_id)
                        ? formData.service_id
                        : formData.puja_name || ""
                    }
                    onChange={(e) => handleServiceSelectChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 font-semibold focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
                  >
                    <option value="">General Temple Experience</option>
                    {servicesList.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.title}
                      </option>
                    ))}
                    {formData.puja_name &&
                      !servicesList.some((s) => s.title === formData.puja_name) && (
                        <option value={formData.puja_name}>{formData.puja_name}</option>
                      )}
                  </select>
                </div>

                {/* Star Rating */}
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormData({ ...formData, rating: star })}
                        className="p-1 rounded-lg hover:bg-amber-50 cursor-pointer"
                      >
                        <Star
                          className={`size-5 ${
                            star <= formData.rating
                              ? "text-amber-500 fill-amber-400"
                              : "text-stone-300"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-stone-500">
                      {formData.rating}/5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    Devotee Testimonial / Quote <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Share the devotee experience or blessing received at Shri Mahalaxmi Mandir..."
                    value={formData.text}
                    onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="pt-1">
                  <Toggle
                    label="Approved & Published (Display on Landing Page)"
                    on={formData.published}
                    onChange={(v) => setFormData({ ...formData, published: v })}
                  />
                </div>
              </div>

              {/* Pinned Footer */}
              <div className="px-6 py-4 border-t border-stone-200 bg-stone-50/80 flex justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#380D12] text-amber-200 hover:bg-[#4A151C] hover:text-white text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="size-3.5 animate-spin" />}
                  <span>{editingItem ? "Update Testimonial" : "Save Testimonial"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
