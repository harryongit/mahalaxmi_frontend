"use client";

import { useMemo, useState } from "react";
import { useAdmin } from "../admin-context";
import { Head, Card } from "../admin-ui";
import { adminDashboardApi } from "@/src/lib/api";
import { getPublicRouteLabel, normalizeValidPublicRoute } from "@/src/lib/routes";
import { toast } from "sonner";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  HiOutlineUsers,
  HiOutlineCursorClick,
  HiOutlineClock,
  HiOutlineTrendingUp,
} from "react-icons/hi";
import { RefreshCw, ExternalLink, BarChart3, Globe } from "lucide-react";

const COLORS = ["#f59e0b", "#d97706", "#3b82f6", "#10b981"];

export default function AnalyticsPage() {
  const { s, setS } = useAdmin();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const freshState = await adminDashboardApi.getState();
      if (freshState && typeof freshState === "object") {
        setS((prev) => ({ ...prev, ...freshState }));
        toast.success("Analytics refreshed from live database.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to refresh analytics.");
    } finally {
      setRefreshing(false);
    }
  };

  const analytics = s.analytics || {};
  const trafficData = useMemo(
    () => (Array.isArray(analytics.trafficData) ? analytics.trafficData : []),
    [analytics.trafficData]
  );

  const rawDeviceData = useMemo(
    () => (Array.isArray(analytics.deviceData) ? analytics.deviceData : []),
    [analytics.deviceData]
  );

  const totalDeviceViews = useMemo(
    () => rawDeviceData.reduce((sum: number, d: any) => sum + Number(d?.value || 0), 0),
    [rawDeviceData]
  );

  const deviceData = useMemo(
    () =>
      rawDeviceData
        .filter((d: any) => d && d.name && Number(d.value || 0) > 0)
        .map((d: any) => ({
          name: String(d.name),
          value: Number(d.value || 0),
          percent:
            totalDeviceViews > 0
              ? Math.round((Number(d.value || 0) / totalDeviceViews) * 100)
              : 0,
        })),
    [rawDeviceData, totalDeviceViews]
  );

  const servicesList = useMemo(
    () => (Array.isArray(s.services) ? s.services : []),
    [s.services]
  );

  const validPujaIdents = useMemo(() => {
    const idents = new Set<string>();
    servicesList.forEach((svc: any) => {
      if (svc?.is_active !== false) {
        if (svc?.slug) idents.add(String(svc.slug).trim().toLowerCase());
        if (svc?.id !== undefined && svc?.id !== null) {
          idents.add(String(svc.id));
          idents.add(`s${svc.id}`);
        }
      }
    });
    return idents;
  }, [servicesList]);

  // Strictly filter out any removed, invalid, 404, or /admin pages and merge normalized duplicates
  const topPages = useMemo(() => {
    const rawPages = Array.isArray(analytics.topPages) ? analytics.topPages : [];
    const merged = new Map<string, number>();

    rawPages.forEach((p: any) => {
      const validPath = normalizeValidPublicRoute(p?.path);
      if (!validPath) return;

      if (validPath.startsWith("/puja/") && validPujaIdents.size > 0) {
        const ident = validPath.slice("/puja/".length);
        if (!validPujaIdents.has(ident)) return;
      }

      merged.set(validPath, (merged.get(validPath) || 0) + Number(p?.views || 0));
    });

    return Array.from(merged.entries())
      .map(([path, views]) => ({
        path,
        label: getPublicRouteLabel(path, servicesList),
        views,
      }))
      .sort((a, b) => b.views - a.views);
  }, [analytics.topPages, servicesList, validPujaIdents]);

  const maxPageViews = useMemo(
    () => (topPages.length > 0 ? Math.max(...topPages.map((p) => p.views), 1) : 1),
    [topPages]
  );

  const totalVisitors = Number(analytics.totalVisitors || 0);
  const totalViews = Number(analytics.totalViews || 0);
  const avgPagesPerVisitor =
    totalVisitors > 0 ? (totalViews / totalVisitors).toFixed(2) : "0.00";

  const realBookingsCount = s.bookings?.length || 0;
  const confirmedBookingsCount = useMemo(
    () =>
      (s.bookings || []).filter(
        (b: any) =>
          b.paymentStatus === "Paid & Confirmed" || b.paymentStatus === "Completed"
      ).length,
    [s.bookings]
  );
  const realRevenue = Number(s.summary?.total_revenue || 0);
  const donationsTotal = useMemo(
    () =>
      (s.donations || [])
        .filter((d: any) => String(d?.status || "Success").toLowerCase() === "success")
        .reduce((sum: number, d: any) => sum + Number(d?.amount || 0), 0),
    [s.donations]
  );

  const conversionRate =
    confirmedBookingsCount > 0 && totalVisitors > 0
      ? ((confirmedBookingsCount / totalVisitors) * 100).toFixed(2)
      : realBookingsCount > 0 && totalVisitors > 0
      ? ((realBookingsCount / totalVisitors) * 100).toFixed(2)
      : "0.00";

  return (
    <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <Head
        title="Website Analytics & Performance"
        sub="Monitor live visitor traffic, device breakdown, and top performing temple pages."
        action={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="py-2.5 px-4 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin text-amber-600" : ""}`} />
            <span>{refreshing ? "Refreshing..." : "Refresh Data"}</span>
          </button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="!p-5 bg-gradient-to-br from-amber-50 to-white border-amber-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-stone-500">Total Visitors (30d)</p>
              <h3 className="text-2xl font-black text-amber-950 mt-1">
                {totalVisitors.toLocaleString()}
              </h3>
              <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
                <HiOutlineTrendingUp /> Unique IPs tracked
              </p>
            </div>
            <div className="p-3 bg-amber-100/50 rounded-xl text-amber-700">
              <HiOutlineUsers className="size-6" />
            </div>
          </div>
        </Card>

        <Card className="!p-5 bg-gradient-to-br from-amber-50 to-white border-amber-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-stone-500">Page Views (30d)</p>
              <h3 className="text-2xl font-black text-amber-950 mt-1">
                {totalViews.toLocaleString()}
              </h3>
              <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
                <HiOutlineTrendingUp /> Live database telemetry
              </p>
            </div>
            <div className="p-3 bg-amber-100/50 rounded-xl text-amber-700">
              <HiOutlineCursorClick className="size-6" />
            </div>
          </div>
        </Card>

        <Card className="!p-5 bg-gradient-to-br from-emerald-50 to-white border-emerald-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-stone-500">Avg. Pages / Visitor</p>
              <h3 className="text-2xl font-black text-emerald-950 mt-1">
                {avgPagesPerVisitor}
              </h3>
              <p className="text-xs text-stone-500 font-medium mt-2">
                {topPages.length} active pages ranked
              </p>
            </div>
            <div className="p-3 bg-emerald-100/50 rounded-xl text-emerald-700">
              <HiOutlineClock className="size-6" />
            </div>
          </div>
        </Card>

        <Card className="!p-5 bg-gradient-to-br from-blue-50 to-white border-blue-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-stone-500">Conversion Rate (Bookings)</p>
              <h3 className="text-2xl font-black text-blue-950 mt-1">{conversionRate}%</h3>
              <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
                <HiOutlineTrendingUp /> {confirmedBookingsCount} confirmed sevas
              </p>
            </div>
            <div className="p-3 bg-blue-100/50 rounded-xl text-blue-700">
              <HiOutlineTrendingUp className="size-6" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Traffic Chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-serif text-lg font-bold text-stone-900">
                Traffic Overview (Last 30 Days)
              </h3>
              <p className="text-xs text-stone-500">
                Daily page views vs unique visitors across valid temple pages
              </p>
            </div>
          </div>
          {trafficData.length === 0 ? (
            <div className="h-[300px] flex flex-col items-center justify-center text-stone-400 text-xs gap-2">
              <BarChart3 className="size-8 text-stone-300" />
              <span>No traffic records available for the last 30 days.</span>
            </div>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#78716c", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#78716c", fontSize: 12 }}
                  />
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                    }}
                    itemStyle={{ fontWeight: "bold" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pageViews"
                    name="Page Views"
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorViews)"
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    name="Unique Visitors"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorVisitors)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Device Breakdown */}
        <Card>
          <h3 className="font-serif text-lg font-bold text-stone-900 mb-1">Traffic by Device</h3>
          <p className="text-xs text-stone-500 mb-5">Share of page views by device type</p>
          {deviceData.length === 0 ? (
            <div className="h-[240px] flex flex-col items-center justify-center text-stone-400 text-xs gap-2">
              <Globe className="size-8 text-stone-300" />
              <span>No device telemetry recorded yet.</span>
            </div>
          ) : (
            <>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deviceData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {deviceData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any, name: any) => [
                        `${Number(val || 0).toLocaleString()} views`,
                        String(name),
                      ]}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "none",
                        boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                      }}
                      itemStyle={{ fontWeight: "bold", color: "#78716c" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {deviceData.map((d: any, i: number) => (
                  <div
                    key={d.name}
                    className="flex items-center gap-1.5 text-xs font-medium text-stone-600"
                  >
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span>
                      {d.name} ({d.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performing Pages (Strictly Existing Routes) */}
        <Card>
          <div className="flex items-start justify-between gap-2 mb-5">
            <div>
              <h3 className="font-serif text-lg font-bold text-stone-900">
                Top Performing Pages
              </h3>
              <p className="text-xs text-stone-500">
                Existing live pages ranked by views over the last 30 days
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
              {topPages.length} Active
            </span>
          </div>

          {topPages.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500 space-y-2">
              <Globe className="size-8 mx-auto text-stone-300" />
              <p className="font-semibold text-stone-600">No page views recorded yet</p>
              <p>Visits to existing temple pages will appear here automatically.</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {topPages.map((page, index) => {
                const widthPct = Math.max(6, Math.round((page.views / maxPageViews) * 100));
                return (
                  <div key={page.path} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-6 h-6 rounded-md bg-stone-100 border border-stone-200 flex items-center justify-center text-xs font-bold text-stone-600 shrink-0">
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-stone-900 truncate">
                            {page.label}
                          </div>
                          <div className="text-[11px] font-mono text-stone-500 truncate">
                            {page.path}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-lg">
                          {page.views.toLocaleString()} views
                        </span>
                        <a
                          href={page.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                          title={`Open ${page.path}`}
                        >
                          <ExternalLink className="size-3.5" />
                        </a>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-700"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Real Revenue & Bookings Sync */}
        <Card className="bg-gradient-to-br from-amber-900 to-amber-950 border-none text-white !p-8 flex flex-col justify-between">
          <div>
            <h3 className="font-serif text-xl font-bold text-amber-100 mb-2">
              Real Business Metrics
            </h3>
            <p className="text-amber-200/70 text-sm mb-8">
              Integrated directly with your live database.
            </p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-amber-200 text-xs uppercase tracking-wider font-semibold mb-1">
                  Puja Booking Revenue
                </p>
                <h4 className="text-3xl sm:text-4xl font-black tracking-tight">
                  ₹{realRevenue.toLocaleString()}
                </h4>
              </div>
              <div>
                <p className="text-amber-200 text-xs uppercase tracking-wider font-semibold mb-1">
                  Donations Collected
                </p>
                <h4 className="text-3xl sm:text-4xl font-black tracking-tight">
                  ₹{donationsTotal.toLocaleString()}
                </h4>
              </div>
            </div>
            <div className="h-px w-full bg-white/10" />
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-amber-200 text-xs mb-1">Total Pujas Booked</p>
                <h4 className="text-2xl font-bold">{realBookingsCount}</h4>
              </div>
              <div>
                <p className="text-amber-200 text-xs mb-1">Confirmed / Done</p>
                <h4 className="text-2xl font-bold">{confirmedBookingsCount}</h4>
              </div>
              <div>
                <p className="text-amber-200 text-xs mb-1">Registered Devotees</p>
                <h4 className="text-2xl font-bold">{s.users?.length || 0}</h4>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
