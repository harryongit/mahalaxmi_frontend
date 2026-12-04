"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Head, Card } from "../admin-ui";
import {
  adminWhatsAppApi,
  WhatsAppTemplateInfo,
  WhatsAppLogEntry,
} from "@/src/lib/api";
import {
  MessageCircle,
  RefreshCw,
  Eye,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileText,
  User,
  ShieldCheck,
  Search,
  Filter,
  Send,
  Hash,
} from "lucide-react";
import { toast } from "sonner";

function formatTimestamp(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function renderSamplePreview(t: WhatsAppTemplateInfo): string {
  let body = t.body_template;
  for (const v of t.variables) {
    body = body.replace(new RegExp(`\\{\\{${v.index}\\}\\}`, "g"), v.sample);
  }
  return body;
}

function StatusBadge({ status }: { status?: string }) {
  const s = (status || "sent").toLowerCase();
  if (s === "sent" || s === "delivered" || s === "read") {
    const label = s === "read" ? "Read" : s === "delivered" ? "Delivered" : "Sent";
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
        <span className="size-1.5 rounded-full bg-emerald-500" />
        <span>{label}</span>
      </span>
    );
  }
  if (s === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
        <span className="size-1.5 rounded-full bg-rose-500" />
        <span>Failed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
      <span className="size-1.5 rounded-full bg-amber-500" />
      <span>{status || "Skipped"}</span>
    </span>
  );
}

function RoleBadge({ role }: { role?: string }) {
  const isAdmin = (role || "").toLowerCase() === "admin";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${
        isAdmin
          ? "bg-[#3C0F1A]/10 text-[#3C0F1A] border-[#3C0F1A]/20"
          : "bg-sky-50 text-sky-800 border-sky-200"
      }`}
    >
      {isAdmin ? <ShieldCheck className="size-2.5" /> : <User className="size-2.5" />}
      <span>{isAdmin ? "Admin" : "Customer"}</span>
    </span>
  );
}

export default function AdminWhatsAppPage() {
  const [search, setSearch] = useState("");
  const [filterTemplate, setFilterTemplate] = useState<string>("All");
  const [filterRole, setFilterRole] = useState<string>("All");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [viewingTemplate, setViewingTemplate] = useState<WhatsAppTemplateInfo | null>(null);
  const [viewingLog, setViewingLog] = useState<WhatsAppLogEntry | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin", "whatsappOverview"],
    queryFn: adminWhatsAppApi.getOverview,
    staleTime: 0,
    refetchInterval: 10000,
  });

  const templates = data?.templates || [];
  const logs = data?.logs || [];
  const stats = data?.stats || {
    total_templates: templates.length || 5,
    total_messages: 0,
    sent_count: 0,
    failed_count: 0,
    skipped_count: 0,
    customer_messages: 0,
    admin_messages: 0,
  };

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesTemplate =
        filterTemplate === "All" || log.template_name === filterTemplate;
      const matchesRole =
        filterRole === "All" || (log.recipient_role || "customer").toLowerCase() === filterRole;
      const matchesStatus =
        filterStatus === "All" || (log.status || "").toLowerCase() === filterStatus;
      const matchesSearch =
        !q ||
        (log.recipient_phone || "").toLowerCase().includes(q) ||
        (log.recipient_name || "").toLowerCase().includes(q) ||
        (log.reference_id || "").toLowerCase().includes(q) ||
        (log.template_name || "").toLowerCase().includes(q) ||
        (log.rendered_message || "").toLowerCase().includes(q);
      return matchesTemplate && matchesRole && matchesStatus && matchesSearch;
    });
  }, [logs, filterTemplate, filterRole, filterStatus, search]);

  return (
    <div className="space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Head
          title="WhatsApp Templates & Message Logs"
          sub="Inspect all 5 Meta Cloud API templates and track exact WhatsApp messages delivered to devotees and admin."
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              data?.meta_configured
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-300"
            }`}
          >
            {data?.meta_configured ? (
              <CheckCircle2 className="size-3.5 text-emerald-600" />
            ) : (
              <AlertTriangle className="size-3.5 text-amber-600" />
            )}
            <span>{data?.meta_configured ? "Meta API Connected" : "Meta API Local / Unconfigured"}</span>
          </span>

          <button
            type="button"
            onClick={async () => {
              await refetch();
              toast.success("WhatsApp logs refreshed");
            }}
            disabled={isFetching}
            className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 sm:p-5 rounded-2xl bg-white border-stone-200/90">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Active Templates
            </span>
            <div className="size-8.5 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
              <FileText className="size-4" />
            </div>
          </div>
          <div className="font-serif mt-2 text-3xl font-bold text-[#3C0F1A]">
            {stats.total_templates || 5}
          </div>
          <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
            Customer &amp; Admin Meta templates
          </div>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-white border-stone-200/90">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Total Dispatches
            </span>
            <div className="size-8.5 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
              <Send className="size-4" />
            </div>
          </div>
          <div className="font-serif mt-2 text-3xl font-bold text-[#3C0F1A]">
            {stats.total_messages}
          </div>
          <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
            {stats.customer_messages} Devotee • {stats.admin_messages} Admin
          </div>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-white border-stone-200/90">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Delivered / Sent
            </span>
            <div className="size-8.5 rounded-xl bg-emerald-500/10 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="font-serif mt-2 text-3xl font-bold text-emerald-800">
            {stats.sent_count}
          </div>
          <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-emerald-700 font-medium">
            Accepted by Meta WhatsApp API
          </div>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-white border-stone-200/90">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-bold">
              Admin Alert Number
            </span>
            <div className="size-8.5 rounded-xl bg-emerald-500/10 text-emerald-700 flex items-center justify-center">
              <MessageCircle className="size-4" />
            </div>
          </div>
          <div className="font-mono mt-2 text-lg font-bold text-[#3C0F1A]">
            +{data?.admin_phone || "919699588995"}
          </div>
          <div className="mt-2.5 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
            {stats.failed_count > 0 ? (
              <span className="text-rose-700 font-semibold">{stats.failed_count} Failed dispatches</span>
            ) : (
              <span>Booking &amp; Enquiry alerts destination</span>
            )}
          </div>
        </Card>
      </div>

      {/* SECTION 1: ALL 5 CONFIGURED WHATSAPP TEMPLATES */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#3C0F1A]">
              Active Meta WhatsApp Templates ({templates.length})
            </h3>
            <p className="text-xs text-stone-500">
              Click <strong>Preview Template</strong> to inspect exact wording &amp; variables, or filter logs by template.
            </p>
          </div>
          {filterTemplate !== "All" && (
            <button
              type="button"
              onClick={() => setFilterTemplate("All")}
              className="px-3 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs cursor-pointer"
            >
              Show All Templates
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map((t) => {
            const isSelected = filterTemplate === t.template_name;
            const isAdminTarget = t.audience.toLowerCase().includes("admin");
            return (
              <div
                key={t.key}
                className={`rounded-2xl border p-4 bg-white transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "border-amber-500 ring-2 ring-amber-400/30 shadow-md"
                    : "border-stone-200/90 hover:border-amber-300 shadow-2xs"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                        {t.category}
                      </span>
                      <h4 className="font-serif text-base font-bold text-[#3C0F1A] truncate">
                        {t.title}
                      </h4>
                    </div>
                    <RoleBadge role={isAdminTarget ? "admin" : "customer"} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
                      {t.template_name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                      {t.variables.length} vars
                    </span>
                    {t.header_type && t.header_type !== "None" && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold truncate max-w-[165px]">
                        {t.header_type}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-stone-600 leading-relaxed line-clamp-2">
                    {t.trigger}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 text-[11px]">
                  <div className="text-stone-500">
                    Sent: <strong className="text-emerald-700">{t.stats?.sent ?? 0}</strong>
                    {(t.stats?.failed ?? 0) > 0 && (
                      <span className="ml-2 text-rose-700 font-semibold">
                        ({t.stats.failed} failed)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setFilterTemplate(isSelected ? "All" : t.template_name)
                      }
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#3C0F1A] text-white border-[#3C0F1A]"
                          : "bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200"
                      }`}
                    >
                      {isSelected ? "Filtered" : "Filter Logs"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setViewingTemplate(t)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye className="size-3" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: DISPATCHED WHATSAPP MESSAGES LOG TABLE */}
      <Card className="p-0 overflow-hidden border-stone-200/90 shadow-sm">
        <div className="px-6 py-4 border-b border-stone-200 bg-stone-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#3C0F1A]">
              Dispatched WhatsApp Messages ({filteredLogs.length})
            </h3>
            <p className="text-xs text-stone-500">
              Detailed log showing which user received which template and the exact message sent.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search phone, user, ref..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="size-3.5 text-stone-400" />
              <select
                value={filterTemplate}
                onChange={(e) => setFilterTemplate(e.target.value)}
                className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-700 font-medium focus:border-amber-500 focus:outline-none cursor-pointer"
              >
                <option value="All">All Templates</option>
                {templates.map((t) => (
                  <option key={t.template_name} value={t.template_name}>
                    {t.template_name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-700 font-medium focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="All">All Recipients</option>
              <option value="customer">Customer Only</option>
              <option value="admin">Admin Only</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-700 font-medium focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="skipped">Skipped</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px] border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-500 font-bold bg-stone-50/90">
                <th className="py-3.5 pl-6 pr-3 whitespace-nowrap">Sent At</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Recipient</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Role</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Template</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Ref ID</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Status</th>
                <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-500 text-xs">
                    Loading WhatsApp message history...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-500 text-xs">
                    No WhatsApp message logs match the selected filters yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-3.5 pl-6 pr-3 text-stone-600 whitespace-nowrap font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3 text-stone-400" />
                        <span>{formatTimestamp(log.created_at)}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-3 max-w-[200px]">
                      <div className="font-bold text-stone-900 truncate">
                        {log.recipient_name || "Devotee"}
                      </div>
                      <div className="text-[11px] text-stone-500 font-mono truncate">
                        +{log.recipient_phone}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <RoleBadge role={log.recipient_role} />
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold text-[#3C0F1A] bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                        {log.template_name}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {log.reference_id ? (
                        <span className="font-mono text-[11px] font-semibold text-stone-700">
                          {log.reference_id}
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <StatusBadge status={log.status} />
                    </td>

                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingLog(log)}
                        className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 hover:text-[#380D12] transition-colors cursor-pointer"
                        title="View Full WhatsApp Message"
                        aria-label="View Full WhatsApp Message"
                      >
                        <Eye className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-stone-100 bg-stone-50/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 font-medium">
          <span>
            Showing <strong className="text-stone-700">{filteredLogs.length}</strong> of{" "}
            <strong className="text-stone-700">{logs.length}</strong> logged messages
          </span>
          <span>Click View Details to read exact rendered message &amp; variables</span>
        </div>
      </Card>

      {/* TEMPLATE PREVIEW MODAL */}
      {viewingTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setViewingTemplate(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden text-stone-800"
          >
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50/80 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="size-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-bold text-[#380D12] leading-tight truncate">
                    {viewingTemplate.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]">
                    <span className="font-mono font-bold text-stone-700">
                      {viewingTemplate.template_name}
                    </span>
                    <span className="text-stone-300">•</span>
                    <span className="text-stone-600">{viewingTemplate.audience}</span>
                    <span className="text-stone-300">•</span>
                    <span className="text-stone-600">Lang: {viewingTemplate.language}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingTemplate(null)}
                className="size-8 rounded-full border border-stone-200 bg-white hover:bg-stone-100 text-stone-500 flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5 text-xs [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-amber-900/25">
              {/* WhatsApp Preview Bubble */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                  Sample WhatsApp Message Preview
                </span>
                <div className="rounded-2xl bg-[#EFEAE2] p-4 border border-stone-200">
                  <div className="max-w-md rounded-2xl bg-white p-3.5 shadow-sm border border-stone-200/80 space-y-2">
                    {viewingTemplate.header_type && viewingTemplate.header_type !== "None" && (
                      <div className="px-3 py-2 rounded-xl bg-stone-100 border border-stone-200 text-[11px] font-bold text-stone-700 flex items-center gap-2">
                        <FileText className="size-3.5 text-amber-800 shrink-0" />
                        <span>{viewingTemplate.header_type}</span>
                      </div>
                    )}
                    <div className="whitespace-pre-line text-xs text-stone-800 leading-relaxed">
                      {renderSamplePreview(viewingTemplate)}
                    </div>
                    {viewingTemplate.footer && (
                      <div className="text-[10px] text-stone-400 pt-1">
                        {viewingTemplate.footer}
                      </div>
                    )}
                    {viewingTemplate.button_label && viewingTemplate.button_label !== "None" && (
                      <div className="pt-2 border-t border-stone-100 text-center text-xs font-bold text-emerald-700">
                        {viewingTemplate.button_label}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Dynamic Variables Mapping */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                  Template Parameters ({viewingTemplate.variables.length})
                </span>
                <div className="rounded-2xl border border-stone-200 overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-500 font-bold">
                        <th className="py-2.5 px-3 w-20">Variable</th>
                        <th className="py-2.5 px-3">Field Meaning</th>
                        <th className="py-2.5 px-3">Sample Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 bg-white">
                      {viewingTemplate.variables.map((v) => (
                        <tr key={v.index}>
                          <td className="py-2 px-3 font-mono font-bold text-amber-900">
                            {`{{${v.index}}}`}
                          </td>
                          <td className="py-2 px-3 font-semibold text-stone-800">{v.label}</td>
                          <td className="py-2 px-3 text-stone-600">{v.sample}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-stone-200 bg-stone-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingTemplate(null)}
                className="px-5 py-2 rounded-xl bg-white border border-stone-300 text-stone-700 font-bold text-xs hover:bg-stone-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOG ENTRY DETAILS MODAL */}
      {viewingLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setViewingLog(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-amber-900/20 bg-white shadow-2xl overflow-hidden text-stone-800"
          >
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50/80 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-xl bg-[#380D12] text-amber-300 flex items-center justify-center shrink-0">
                  <MessageCircle className="size-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-bold text-[#380D12] leading-tight">
                    WhatsApp Message Details
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="font-mono text-[11px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300/80">
                      {viewingLog.template_name}
                    </span>
                    <StatusBadge status={viewingLog.status} />
                    <RoleBadge role={viewingLog.recipient_role} />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingLog(null)}
                className="size-8 rounded-full border border-stone-200 bg-white hover:bg-stone-100 text-stone-500 flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4 text-xs [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-amber-900/25">
              {/* Recipient & Metadata */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-stone-500 uppercase font-semibold block">Recipient Name</span>
                  <strong className="text-stone-900 text-sm">{viewingLog.recipient_name || "Devotee"}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 uppercase font-semibold block">WhatsApp Number</span>
                  <span className="font-mono font-bold text-stone-900 text-sm">+{viewingLog.recipient_phone}</span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 uppercase font-semibold block">Reference ID</span>
                  <span className="font-mono font-bold text-amber-900">{viewingLog.reference_id || "—"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 uppercase font-semibold block">Dispatched Time</span>
                  <span className="font-medium text-stone-800">{formatTimestamp(viewingLog.created_at)}</span>
                </div>
                {viewingLog.meta_message_id && (
                  <div className="sm:col-span-2">
                    <span className="text-[10px] text-stone-500 uppercase font-semibold block">Meta WhatsApp Message ID</span>
                    <span className="font-mono text-[11px] text-emerald-800 break-all">{viewingLog.meta_message_id}</span>
                  </div>
                )}
                {viewingLog.error_detail && (
                  <div className="sm:col-span-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-medium">
                    <strong className="block text-[10px] uppercase tracking-wider mb-0.5">Delivery Note / Error</strong>
                    {viewingLog.error_detail}
                  </div>
                )}
              </div>

              {/* Exact Message Bubble */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                  Exact WhatsApp Message Content
                </span>
                <div className="rounded-2xl bg-[#EFEAE2] p-4 border border-stone-200">
                  <div className="rounded-2xl bg-[#E7FFDB] border border-emerald-200 p-4 shadow-2xs text-stone-900 whitespace-pre-line leading-relaxed text-xs">
                    {viewingLog.rendered_message}
                  </div>
                </div>
              </div>

              {/* Variables Passed */}
              {viewingLog.variables && Object.keys(viewingLog.variables).length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
                    <Hash className="size-3 text-amber-800" />
                    <span>Template Parameters Sent</span>
                  </span>
                  <div className="rounded-2xl border border-stone-200 overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-stone-50 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-500 font-bold">
                          <th className="py-2 px-3 w-24">Key</th>
                          <th className="py-2 px-3">Sent Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 bg-white">
                        {Object.entries(viewingLog.variables).map(([k, v]) => (
                          <tr key={k}>
                            <td className="py-2 px-3 font-mono font-bold text-amber-900">
                              {k === "attachment" ? "Attachment" : `{{${k}}}`}
                            </td>
                            <td className="py-2 px-3 text-stone-800 break-words">
                              {String(v ?? "—")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-stone-200 bg-stone-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingLog(null)}
                className="px-5 py-2 rounded-xl bg-white border border-stone-300 text-stone-700 font-bold text-xs hover:bg-stone-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

