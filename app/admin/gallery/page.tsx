"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Head, Card } from "../admin-ui";
import {
  UploadCloud,
  Trash2,
  Eye,
  EyeOff,
  Video,
  Image as ImageIcon,
  Play,
  CheckCircle2,
  AlertTriangle,
  Search,
  X,
  Sparkles,
  RefreshCw,
  Maximize2,
  Tag,
  Landmark,
  Flame,
  Clock,
  Filter,
  Plus,
  Loader2,
} from "lucide-react";
import {
  adminContentApi,
  getMediaUrl,
  GalleryItem,
} from "@/src/lib/api";
import { toast } from "sonner";

const CATEGORIES = [
  "Sanctum",
  "Architecture",
  "Festivals",
  "Rituals",
  "Video",
  "Others",
] as const;

type CategoryType = (typeof CATEGORIES)[number];

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Sanctum: Sparkles,
  Architecture: Landmark,
  Festivals: Flame,
  Rituals: Clock,
  Video: Video,
  Others: Tag,
};

function getCategoryBadgeStyle(category?: string | null, isVideo?: boolean) {
  const cat = (category || (isVideo ? "Video" : "Sanctum")).toLowerCase();
  switch (cat) {
    case "sanctum":
      return "bg-amber-100 text-amber-900 border-amber-300";
    case "architecture":
      return "bg-stone-100 text-stone-900 border-stone-300";
    case "festivals":
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    case "rituals":
      return "bg-orange-100 text-orange-900 border-orange-300";
    case "video":
      return "bg-rose-100 text-rose-900 border-rose-300";
    default:
      return "bg-purple-100 text-purple-900 border-purple-300";
  }
}

export default function GalleryAdminPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Media Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryType>("Sanctum");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Row Actions & Filters
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<"all" | "active" | "inactive">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewModal, setPreviewModal] = useState<GalleryItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadGallery = async () => {
    setLoading(true);
    try {
      const data = await adminContentApi.getGallery();
      setItems(data || []);
    } catch (err: any) {
      console.error("Failed to load gallery items", err);
      toast.error(err?.message || "Failed to load gallery items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGallery();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const applySelectedFile = (file: File) => {
    setUploadError(null);
    const isVideo =
      file.type.startsWith("video/") ||
      Boolean(file.name.match(/\.(mp4|webm|mov|mkv|ogg)$/i));
    const isImage =
      file.type.startsWith("image/") ||
      Boolean(file.name.match(/\.(jpg|jpeg|png|webp)$/i));

    if (!isImage && !isVideo) {
      const msg =
        "Unsupported file type. Allowed formats: JPG, JPEG, PNG, WEBP images or MP4, WEBM, MOV videos.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    if (!isVideo && file.size > 1 * 1024 * 1024) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      const msg = `Image "${file.name}" (${sizeMb} MB) exceeds the 1 MB image limit. Please choose an image under 1 MB.`;
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    if (isVideo && file.size > 100 * 1024 * 1024) {
      const msg = "Video file exceeds the 100 MB limit. Please select a smaller video.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    setSelectedFile(file);
    if (!title) {
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf(".")) || file.name;
      setTitle(nameWithoutExt);
    }

    if (isVideo) {
      setCategory("Video");
    } else if (category === "Video") {
      setCategory("Sanctum");
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) applySelectedFile(file);
    e.target.value = "";
  };

  const resetAddModalState = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setTitle("");
    setCategory("Sanctum");
    setUploadError(null);
    setIsDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleOpenAddModal = () => {
    resetAddModalState();
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = () => {
    if (uploading) return;
    resetAddModalState();
    setIsAddModalOpen(false);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      const msg = "Please select a photo or video file to upload.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const newMedia = await adminContentApi.uploadGalleryFile(
        selectedFile,
        title.trim(),
        category
      );
      toast.success(
        `${newMedia.media_type === "video" ? "Video" : "Photo"} published under "${category}"!`
      );
      resetAddModalState();
      setIsAddModalOpen(false);
      await loadGallery();
    } catch (err: any) {
      console.error("Upload error:", err);
      const errMsg = err?.message || "Upload failed. Please try again.";
      setUploadError(errMsg);
      toast.error(errMsg);
    } finally {
      setUploading(false);
    }
  };

  const handleToggle = async (item: GalleryItem) => {
    setTogglingId(item.id);
    try {
      const updated = await adminContentApi.toggleGalleryStatus(item.id);
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, is_active: updated.is_active } : it))
      );
      toast.success(
        `Item marked as ${updated.is_active ? "Active (Visible on site)" : "Inactive (Hidden)"}.`
      );
    } catch (err: any) {
      console.error("Toggle error:", err);
      toast.error(err?.message || "Failed to update item status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    if (
      !window.confirm(
        `Delete "${item.title || "this gallery item"}"? This permanently removes it from the database and server.`
      )
    ) {
      return;
    }

    setDeletingId(item.id);
    try {
      await adminContentApi.deleteGalleryImage(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      toast.success("Gallery item deleted successfully.");
    } catch (err: any) {
      console.error("Delete error:", err);
      toast.error(err?.message || "Failed to delete item.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchUrl = item.url?.toLowerCase().includes(q);
        const matchCat = item.category?.toLowerCase().includes(q);
        if (!matchTitle && !matchUrl && !matchCat) return false;
      }

      if (selectedStatus === "active" && !item.is_active) return false;
      if (selectedStatus === "inactive" && item.is_active) return false;

      if (selectedCategory !== "all") {
        const itemCat = item.category || (item.media_type === "video" ? "Video" : "Sanctum");
        if (itemCat.toLowerCase() !== selectedCategory.toLowerCase()) return false;
      }

      return true;
    });
  }, [items, searchQuery, selectedStatus, selectedCategory]);

  const isVideoFile =
    selectedFile?.type.startsWith("video/") ||
    Boolean(selectedFile?.name.match(/\.(mp4|webm|mov|mkv|ogg)$/i));

  const totalCount = items.length;
  const activeCount = useMemo(() => items.filter((i) => i.is_active).length, [items]);
  const videoCount = useMemo(
    () =>
      items.filter(
        (i) => i.media_type === "video" || Boolean(i.url?.match(/\.(mp4|webm|mov|mkv|ogg)$/i))
      ).length,
    [items]
  );
  const photoCount = totalCount - videoCount;
  const isFiltered =
    selectedCategory !== "all" || selectedStatus !== "all" || searchQuery.trim() !== "";

  return (
    <div className="space-y-6">
      <Head
        title="Gallery Management"
        sub="Upload temple photos & darshan videos, assign categories, and manage landing page visibility."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadGallery}
              disabled={loading}
              className="py-2.5 px-4 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin text-amber-600" : ""}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddModal}
              className="bg-[#380D12] text-amber-200 hover:bg-[#4A151C] hover:text-white font-semibold text-xs py-2.5 px-5 rounded-full shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="size-3.5 stroke-[3]" />
              <span>Add Gallery Media</span>
            </button>
          </div>
        }
      />

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Total Media
            </span>
            <div className="size-8 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <ImageIcon className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-[#380D12]">
            {totalCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">
            {photoCount} photos · {videoCount} videos
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Active on Website
            </span>
            <div className="size-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-emerald-700">
            {activeCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">Visible in public gallery</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              Hidden / Draft
            </span>
            <div className="size-8 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-600">
              <EyeOff className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-serif font-bold text-stone-700">
            {totalCount - activeCount}
          </div>
          <p className="mt-1 text-[11px] text-stone-500 font-medium">Unpublished media items</p>
        </Card>
      </div>

      {/* Filter & Search Toolbar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
            <input
              type="text"
              placeholder="Search by title, filename, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-stone-200/90 bg-stone-50/70 pl-10 pr-8 py-2.5 text-xs text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-amber-500 font-sans transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Category Filter Dropdown */}
            <div className="flex items-center gap-1.5">
              <Filter className="size-3.5 text-stone-400" />
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs text-stone-700 font-medium focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
              >
                <option value="all">All Categories ({totalCount})</option>
                {CATEGORIES.map((cat) => {
                  const count = items.filter((i) => {
                    const itemCat = i.category || (i.media_type === "video" ? "Video" : "Sanctum");
                    return itemCat.toLowerCase() === cat.toLowerCase();
                  }).length;
                  return (
                    <option key={cat} value={cat}>
                      {cat} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Visibility Status Filter Dropdown */}
            <select
              aria-label="Filter by status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs text-stone-700 font-medium focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses ({totalCount})</option>
              <option value="active">Active Only ({activeCount})</option>
              <option value="inactive">Hidden Only ({totalCount - activeCount})</option>
            </select>
          </div>
        </div>

        {/* Filter Summary Pill Bar */}
        {isFiltered && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/80 border border-amber-200/80 px-3.5 py-2 rounded-xl text-xs text-amber-950">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">Filtered:</span>
              {selectedCategory !== "all" && (
                <span className="px-2 py-0.5 rounded-md bg-amber-200/80 text-amber-950 font-semibold">
                  {selectedCategory}
                </span>
              )}
              {selectedStatus !== "all" && (
                <span className="px-2 py-0.5 rounded-md bg-stone-200 text-stone-900 font-semibold capitalize">
                  {selectedStatus}
                </span>
              )}
              {searchQuery.trim() && (
                <span className="px-2 py-0.5 rounded-md bg-white text-stone-800 font-semibold border border-amber-200">
                  &ldquo;{searchQuery}&rdquo;
                </span>
              )}
              <span className="text-stone-600">
                Showing {filteredItems.length} of {totalCount} items
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedStatus("all");
                setSearchQuery("");
              }}
              className="text-xs font-bold text-amber-900 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </Card>

      {/* Media Cards Grid */}
      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`gallery-skeleton-${i}`}
              className="rounded-2xl border border-stone-200 bg-white overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-stone-200" />
              <div className="p-3.5 space-y-2">
                <div className="h-3.5 w-32 bg-stone-200 rounded" />
                <div className="h-3 w-20 bg-stone-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-stone-300 p-8 space-y-3">
          <ImageIcon className="size-10 mx-auto text-stone-300" />
          <p className="font-serif text-base font-bold text-stone-700">No media items found</p>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            {isFiltered
              ? "No items match your active filters. Try clearing filters above."
              : 'Click "Add Gallery Media" to upload photos or videos to the temple gallery.'}
          </p>
          {isFiltered ? (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedStatus("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded-xl bg-[#380D12] text-amber-200 text-xs font-semibold cursor-pointer"
            >
              Reset All Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#380D12] text-amber-200 text-xs font-bold cursor-pointer shadow-sm"
            >
              <Plus className="size-3.5" />
              <span>Add First Media</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            const fullMediaUrl = getMediaUrl(item.url);
            const isVideo =
              item.media_type === "video" ||
              Boolean(item.url?.match(/\.(mp4|webm|mov|mkv|ogg)$/i));
            const itemCategory = item.category || (isVideo ? "Video" : "Sanctum");
            const CategoryIcon = CATEGORY_ICONS[itemCategory] || Tag;

            return (
              <div
                key={item.id}
                className={`group relative rounded-2xl border transition-all overflow-hidden bg-white shadow-sm hover:shadow-xl flex flex-col ${
                  item.is_active
                    ? "border-emerald-300/80 hover:border-emerald-500"
                    : "border-stone-200 hover:border-stone-400 opacity-85"
                }`}
              >
                {/* Media Visual Preview */}
                <div
                  onClick={() => setPreviewModal(item)}
                  className="relative aspect-video w-full bg-stone-950 overflow-hidden cursor-pointer"
                >
                  {isVideo ? (
                    <>
                      <video
                        src={fullMediaUrl}
                        muted
                        preload="metadata"
                        playsInline
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="size-11 rounded-full bg-black/60 border border-amber-300/80 text-amber-300 flex items-center justify-center backdrop-blur-md shadow-lg group-hover:scale-110 transition-transform">
                          <Play className="size-5 ml-0.5" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <img
                      src={fullMediaUrl}
                      alt={item.title || "Gallery photo"}
                      loading="lazy"
                      className="size-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-md border ${getCategoryBadgeStyle(
                        itemCategory,
                        isVideo
                      )}`}
                    >
                      <CategoryIcon className="size-2.5" />
                      {itemCategory}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider shadow-sm ${
                        item.is_active
                          ? "bg-emerald-600 text-white"
                          : "bg-stone-800 text-stone-300"
                      }`}
                    >
                      {item.is_active ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                      {item.is_active ? "Active" : "Hidden"}
                    </span>
                  </div>

                  {/* Expand icon on hover */}
                  <div className="absolute bottom-2.5 right-2.5 size-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="size-3.5 text-amber-300" />
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4
                      className="text-xs font-bold text-stone-800 line-clamp-1"
                      title={item.title || "Untitled media"}
                    >
                      {item.title || "Untitled Media"}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-stone-500">
                      <span className="font-mono">#{item.id}</span>
                      <span className="text-stone-300">•</span>
                      <span>{isVideo ? "Video" : "Photo"}</span>
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      disabled={togglingId === item.id}
                      className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        item.is_active
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                          : "bg-stone-100 text-stone-700 border border-stone-200 hover:bg-stone-200"
                      }`}
                      title={
                        item.is_active
                          ? "Click to hide from landing page"
                          : "Click to publish on landing page"
                      }
                    >
                      {togglingId === item.id ? (
                        <RefreshCw className="size-3 animate-spin" />
                      ) : item.is_active ? (
                        <>
                          <Eye className="size-3 text-emerald-600" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="size-3 text-stone-400" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={deletingId === item.id}
                      className="grid size-8 place-items-center rounded-xl bg-rose-50 border border-rose-200/60 text-rose-600 hover:bg-rose-100 transition-colors shadow-2xs cursor-pointer"
                      title="Delete from server & database"
                    >
                      {deletingId === item.id ? (
                        <RefreshCw className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD GALLERY MEDIA MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden">
            {/* Pinned Header */}
            <div className="px-6 py-4 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-[#380D12] text-amber-300 flex items-center justify-center shrink-0">
                  <UploadCloud className="size-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#380D12] leading-tight">
                    Add Gallery Media
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Upload a temple photo or video and assign a category
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseAddModal}
                disabled={uploading}
                className="p-1.5 rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Scrollable Body */}
              <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.mov,image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                  onChange={handleFileChange}
                  className="hidden"
                  id="gallery-modal-file-input"
                />

                {!selectedFile ? (
                  <label
                    htmlFor="gallery-modal-file-input"
                    onDragOver={(ev) => {
                      ev.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(ev) => {
                      ev.preventDefault();
                      setIsDragging(false);
                      const dropped = ev.dataTransfer.files?.[0];
                      if (dropped) applySelectedFile(dropped);
                    }}
                    className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 cursor-pointer transition-all text-center ${
                      isDragging
                        ? "border-amber-600 bg-amber-50/70"
                        : "border-amber-300 hover:border-amber-500 bg-amber-50/20 hover:bg-amber-50/50"
                    }`}
                  >
                    <div className="size-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mb-3 shadow-inner">
                      <UploadCloud className="size-7" />
                    </div>
                    <p className="text-sm font-bold text-stone-800">
                      Click or drag &amp; drop media here
                    </p>
                    <p className="text-[11px] text-stone-500 mt-1">
                      Photos: JPG, JPEG, PNG, WEBP (Max 1 MB) · Videos: MP4, WEBM, MOV (Max 100 MB)
                    </p>
                    <span className="mt-4 px-4 py-2 rounded-xl bg-[#380D12] text-amber-200 text-xs font-semibold shadow-xs">
                      Browse Device
                    </span>
                  </label>
                ) : (
                  <div className="space-y-4">
                    {/* Selected File Preview */}
                    <div className="rounded-2xl border border-stone-200 bg-stone-950 overflow-hidden relative aspect-video flex items-center justify-center">
                      {previewUrl &&
                        (isVideoFile ? (
                          <video
                            src={previewUrl}
                            controls
                            playsInline
                            className="size-full object-contain"
                          />
                        ) : (
                          <img
                            src={previewUrl}
                            alt="Selected preview"
                            className="size-full object-cover"
                          />
                        ))}
                      <button
                        type="button"
                        onClick={resetAddModalState}
                        disabled={uploading}
                        className="absolute top-3 right-3 size-8 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                        title="Change file"
                      >
                        <X className="size-4" />
                      </button>
                    </div>

                    {/* Selected File Info Strip */}
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`p-1.5 rounded-lg shrink-0 ${
                            isVideoFile ? "bg-rose-100 text-rose-700" : "bg-amber-200/70 text-amber-900"
                          }`}
                        >
                          {isVideoFile ? <Video className="size-4" /> : <ImageIcon className="size-4" />}
                        </span>
                        <span className="font-bold text-stone-800 truncate">{selectedFile.name}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-stone-600 shrink-0 ml-2">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  </div>
                )}

                {uploadError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 font-medium flex items-start gap-2">
                    <AlertTriangle className="size-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">
                      Title / Caption
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Navratri Mahapuja, Sunrise Darshan..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CategoryType)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 font-semibold focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Pinned Footer */}
              <div className="px-6 py-4 border-t border-stone-200 bg-stone-50/80 flex justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  disabled={uploading}
                  className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="px-5 py-2 rounded-xl bg-[#380D12] text-amber-200 hover:bg-[#4A151C] hover:text-white text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="size-3.5" />
                      <span>Save &amp; Publish ({category})</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULLSCREEN PREVIEW MODAL */}
      {previewModal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4 sm:p-8 backdrop-blur-md"
          onClick={() => setPreviewModal(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewModal(null)}
            className="absolute right-5 top-5 grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer z-10"
          >
            <X className="size-6" />
          </button>

          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-4xl text-center space-y-3 w-full"
          >
            {previewModal.media_type === "video" ||
            previewModal.url.match(/\.(mp4|webm|mov|mkv|ogg)$/i) ? (
              <video
                src={getMediaUrl(previewModal.url)}
                controls
                autoPlay
                playsInline
                className="max-h-[75vh] w-auto max-w-full mx-auto rounded-2xl border-2 border-amber-300/40 shadow-2xl bg-black"
              />
            ) : (
              <img
                src={getMediaUrl(previewModal.url)}
                alt={previewModal.title || "Preview"}
                className="max-h-[75vh] w-auto max-w-full mx-auto rounded-2xl border-2 border-amber-300/40 shadow-2xl object-contain"
              />
            )}
            <div className="text-white">
              <h4 className="font-serif text-base font-bold text-amber-200">
                {previewModal.title || "Untitled Media"}
              </h4>
              <p className="text-xs text-stone-400 font-mono mt-1">
                Category: {previewModal.category || "Sanctum"} • Status:{" "}
                {previewModal.is_active ? "Active (Visible Publicly)" : "Hidden"} • ID: #
                {previewModal.id}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
