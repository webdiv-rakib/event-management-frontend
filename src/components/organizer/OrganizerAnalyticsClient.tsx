"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Download, Eye, Info } from "lucide-react";
import { toast } from "sonner";
import { computeEventStats } from "@/components/organizer/MyEventsTable";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { useMyEvents, useOrganizerAnalytics } from "@/hooks/useOrganizer";
import { downloadCsv } from "@/lib/csv";
import { cn } from "@/lib/format";
import type {
  AnalyticsRange,
  OrganizerAnalyticsSummary,
  SalesOverTimePoint,
  TierRevenuePoint,
} from "@/types/organizer";

const RANGE_OPTIONS: Array<{ label: string; value: AnalyticsRange }> = [
  { label: "7d", value: "7d" },
  { label: "14d", value: "14d" },
  { label: "30d", value: "30d" },
  { label: "All", value: "all" },
];

const TIER_COLORS = ["#E8194F", "#2952CC", "#6D3FD4", "#0E7A45", "#E8A400"];

const SAMPLE_SUMMARY: OrganizerAnalyticsSummary = {
  totalRevenue: 684500,
  ticketsSold: 642,
  totalCapacity: 800,
  checkedInCount: 518,
  checkInRate: 81,
  activeEvents: 4,
};

const SAMPLE_SALES: SalesOverTimePoint[] = [
  { date: "2026-12-09", label: "Dec 9", revenue: 28000, ticketsSold: 28 },
  { date: "2026-12-10", label: "Dec 10", revenue: 42000, ticketsSold: 41 },
  { date: "2026-12-11", label: "Dec 11", revenue: 35000, ticketsSold: 34 },
  { date: "2026-12-12", label: "Dec 12", revenue: 61500, ticketsSold: 58 },
  { date: "2026-12-13", label: "Dec 13", revenue: 54000, ticketsSold: 52 },
  { date: "2026-12-14", label: "Dec 14", revenue: 48500, ticketsSold: 46 },
  { date: "2026-12-15", label: "Dec 15", revenue: 72000, ticketsSold: 68 },
  { date: "2026-12-16", label: "Dec 16", revenue: 66000, ticketsSold: 61 },
  { date: "2026-12-17", label: "Dec 17", revenue: 59000, ticketsSold: 55 },
  { date: "2026-12-18", label: "Dec 18", revenue: 81000, ticketsSold: 74 },
  { date: "2026-12-19", label: "Dec 19", revenue: 49500, ticketsSold: 47 },
  { date: "2026-12-20", label: "Dec 20", revenue: 43000, ticketsSold: 40 },
  { date: "2026-12-21", label: "Dec 21", revenue: 45000, ticketsSold: 38 },
];

const SAMPLE_TIERS: TierRevenuePoint[] = [
  { tierName: "Early Bird", revenue: 95000, ticketsSold: 190, capacity: 200 },
  {
    tierName: "General Admission",
    revenue: 280000,
    ticketsSold: 280,
    capacity: 350,
  },
  { tierName: "VIP Pass", revenue: 237500, ticketsSold: 95, capacity: 120 },
  { tierName: "Student", revenue: 72000, ticketsSold: 77, capacity: 130 },
];

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

function formatCompactBDT(amount: number): string {
  if (amount >= 100000) return `৳${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `৳${Math.round(amount / 1000)}k`;
  return `৳${Math.round(amount)}`;
}

export function OrganizerAnalyticsClient() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [range, setRange] = useState<AnalyticsRange>("14d");
  const [chartType, setChartType] = useState<"area" | "bar">("bar");
  const [showSamplePreview, setShowSamplePreview] = useState(false);

  const { data: eventsRes } = useMyEvents({ page: 1, limit: 50 });
  const events = useMemo(() => eventsRes?.data ?? [], [eventsRes?.data]);

  const { data: analyticsData, isLoading } = useOrganizerAnalytics({
    eventId: selectedEventId || undefined,
    range,
  });

  const endpointPending = analyticsData?.endpointPending ?? false;

  // Derive live fallback summary from user's real events when BE-18 isn't live yet
  const fallbackEventStats = useMemo(() => {
    const scoped = selectedEventId
      ? events.filter((e) => e.id === selectedEventId)
      : events;

    const totalRevenue = scoped.reduce(
      (sum, ev) => sum + computeEventStats(ev).revenue,
      0
    );
    const ticketsSold = scoped.reduce(
      (sum, ev) => sum + computeEventStats(ev).sold,
      0
    );
    const totalCapacity = scoped.reduce(
      (sum, ev) => sum + computeEventStats(ev).total,
      0
    );
    const activeEvents = scoped.filter(
      (ev) => ev.status === "PUBLISHED"
    ).length;

    return {
      totalRevenue,
      ticketsSold,
      totalCapacity,
      checkedInCount: 0,
      checkInRate: 0,
      activeEvents,
    };
  }, [events, selectedEventId]);

  const hasLiveSeries =
    (analyticsData?.salesOverTime?.length ?? 0) > 0 ||
    (analyticsData?.revenueByTier?.length ?? 0) > 0;

  const isPreviewActive = showSamplePreview && !hasLiveSeries;

  const summary = isPreviewActive
    ? SAMPLE_SUMMARY
    : analyticsData && !endpointPending
      ? analyticsData.summary
      : fallbackEventStats;

  const salesSeries = isPreviewActive
    ? SAMPLE_SALES
    : analyticsData?.salesOverTime ?? [];

  const tierSeries = isPreviewActive
    ? SAMPLE_TIERS
    : analyticsData?.revenueByTier ?? [];

  const totalTierRevenue = tierSeries.reduce(
    (sum, item) => sum + Number(item.revenue || 0),
    0
  );

  const handleExportReport = () => {
    if (salesSeries.length === 0 && tierSeries.length === 0) {
      toast.error("No analytics data available to export yet");
      return;
    }

    const headers = ["Section", "Label", "Revenue (BDT)", "Tickets Sold", "Capacity"];
    const rows: Array<Array<unknown>> = [
      ...salesSeries.map((pt) => [
        "Sales over time",
        pt.label,
        pt.revenue,
        pt.ticketsSold,
        "",
      ]),
      ...tierSeries.map((tier) => [
        "Revenue by tier",
        tier.tierName,
        tier.revenue,
        tier.ticketsSold,
        tier.capacity,
      ]),
    ];

    downloadCsv("eventsphere-analytics-report.csv", headers, rows);
    toast.success("Analytics report exported to CSV");
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-(--es-ink)">
              Analytics
            </h1>
            {isPreviewActive && <Badge variant="warning">Sample preview</Badge>}
          </div>
          <p className="mt-1 text-sm text-(--es-muted)">
            Track ticket sales velocity, revenue breakdown by tier, and live
            check-in conversion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Filter analytics by event"
            className="h-9 rounded-[10px] border border-(--es-border-control) bg-(--es-surface) px-3 text-xs font-medium text-(--es-ink) outline-none focus:border-(--es-primary)"
          >
            <option value="">All events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-[10px] bg-(--es-pill-bg) p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRange(opt.value)}
                className={cn(
                  "h-8 rounded-[8px] px-3 text-xs font-semibold transition",
                  range === opt.value
                    ? "bg-(--es-surface) text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-(--es-muted) hover:text-(--es-ink)"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportReport}
            className="es-btn es-btn-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Pending Endpoint Info Banner */}
      {endpointPending && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-(--es-rose-border) bg-(--es-rose-soft)/50 px-4 py-3 text-xs text-(--es-secondary)">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-(--es-link)" />
            <span>
              Waiting on backend analytics API (
              <code className="font-mono">GET /organizer/analytics</code> —
              BE-18). Toggle sample preview to inspect all Recharts
              visualizations right now.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSamplePreview((prev) => !prev)}
            className="es-btn es-btn-sm h-8 border-(--es-rose-border) bg-(--es-surface) text-xs font-semibold text-(--es-link) hover:bg-(--es-rose-soft)"
          >
            <Eye className="h-3.5 w-3.5" />
            {showSamplePreview ? "Hide sample preview" : "Preview sample charts"}
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="es-card p-5">
          <p className="text-xs font-medium text-(--es-muted)">Total revenue</p>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {formatBDT(summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            {range === "all" ? "All-time gross" : `Last ${range}`}
          </p>
        </div>

        <div className="es-card p-5">
          <p className="text-xs font-medium text-(--es-muted)">Tickets sold</p>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {summary.ticketsSold.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            of {summary.totalCapacity.toLocaleString("en-US")} total capacity
          </p>
        </div>

        <div className="es-card p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-(--es-muted)">Check-in rate</p>
            <Badge variant="success" pulseDot>
              Live
            </Badge>
          </div>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {summary.checkInRate}%
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">
            {summary.checkedInCount.toLocaleString("en-US")} attendees scanned
          </p>
        </div>

        <div className="es-card p-5">
          <p className="text-xs font-medium text-(--es-muted)">Active events</p>
          <p className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-(--es-ink)">
            {summary.activeEvents}
          </p>
          <p className="mt-1 text-xs text-(--es-muted)">Currently published</p>
        </div>
      </div>

      {/* Loading / Empty / Charts */}
      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-[360px] animate-pulse rounded-[14px] bg-(--es-pill-bg) lg:col-span-2" />
          <div className="h-[320px] animate-pulse rounded-[14px] bg-(--es-pill-bg)" />
          <div className="h-[320px] animate-pulse rounded-[14px] bg-(--es-pill-bg)" />
        </div>
      ) : !hasLiveSeries && !isPreviewActive ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No sales analytics yet"
          description="Once ticket sales are recorded via the backend analytics endpoint (BE-18), charts will populate automatically."
          actionLabel="Preview sample charts"
          onAction={() => setShowSamplePreview(true)}
        />
      ) : (
        <div className="space-y-5">
          {/* Sales Velocity Over Time */}
          <div className="es-card p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-(--es-ink)">
                  Ticket sales &amp; revenue over time
                </h2>
                <p className="text-xs text-(--es-muted)">
                  Daily gross revenue trend across the selected window.
                </p>
              </div>

              <div className="inline-flex rounded-[10px] bg-(--es-pill-bg) p-0.5">
                <button
                  type="button"
                  onClick={() => setChartType("bar")}
                  className={cn(
                    "h-8 rounded-[8px] px-3 text-xs font-semibold transition",
                    chartType === "bar"
                      ? "bg-(--es-surface) text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                      : "text-(--es-muted) hover:text-(--es-ink)"
                  )}
                >
                  Bar chart
                </button>
                <button
                  type="button"
                  onClick={() => setChartType("area")}
                  className={cn(
                    "h-8 rounded-[8px] px-3 text-xs font-semibold transition",
                    chartType === "area"
                      ? "bg-(--es-surface) text-(--es-ink) shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                      : "text-(--es-muted) hover:text-(--es-ink)"
                  )}
                >
                  Area chart
                </button>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "bar" ? (
                  <BarChart
                    data={salesSeries}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="var(--es-border-divider)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: "var(--es-muted)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(val: unknown) =>
                        formatCompactBDT(Number(val) || 0)
                      }
                      tick={{ fontSize: 12, fill: "var(--es-muted)" }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--es-surface)",
                        border: "1px solid var(--es-border)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "var(--es-ink)",
                        boxShadow: "0 8px 24px rgba(16,24,40,0.16)",
                      }}
                      labelStyle={{ color: "var(--es-ink)", fontWeight: 600 }}
                      itemStyle={{ color: "var(--es-secondary)" }}
                      formatter={(value: unknown, name: unknown) => [
                        name === "revenue"
                          ? formatBDT(Number(value) || 0)
                          : `${Number(value) || 0} tickets`,
                        name === "revenue" ? "Revenue" : "Tickets sold",
                      ]}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="#E8194F"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                ) : (
                  <AreaChart
                    data={salesSeries}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="esRevenueGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#E8194F"
                          stopOpacity={0.22}
                        />
                        <stop
                          offset="95%"
                          stopColor="#E8194F"
                          stopOpacity={0.01}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="var(--es-border-divider)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: "var(--es-muted)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(val: unknown) =>
                        formatCompactBDT(Number(val) || 0)
                      }
                      tick={{ fontSize: 12, fill: "var(--es-muted)" }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--es-surface)",
                        border: "1px solid var(--es-border)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "var(--es-ink)",
                        boxShadow: "0 8px 24px rgba(16,24,40,0.16)",
                      }}
                      labelStyle={{ color: "var(--es-ink)", fontWeight: 600 }}
                      itemStyle={{ color: "var(--es-secondary)" }}
                      formatter={(value: unknown, name: unknown) => [
                        name === "revenue"
                          ? formatBDT(Number(value) || 0)
                          : `${Number(value) || 0} tickets`,
                        name === "revenue" ? "Revenue" : "Tickets sold",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#E8194F"
                      strokeWidth={2.5}
                      fill="url(#esRevenueGrad)"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tier Breakdown Row */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Revenue by Tier Bar Chart */}
            <div className="es-card p-6">
              <h2 className="text-[16px] font-bold text-(--es-ink)">
                Revenue by ticket tier
              </h2>
              <p className="mt-0.5 mb-5 text-xs text-(--es-muted)">
                Compare gross revenue performance across tiers.
              </p>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={tierSeries}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="var(--es-border-divider)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="tierName"
                      tick={{ fontSize: 12, fill: "var(--es-muted)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(val: unknown) =>
                        formatCompactBDT(Number(val) || 0)
                      }
                      tick={{ fontSize: 12, fill: "var(--es-muted)" }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--es-surface)",
                        border: "1px solid var(--es-border)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "var(--es-ink)",
                        boxShadow: "0 8px 24px rgba(16,24,40,0.16)",
                      }}
                      labelStyle={{ color: "var(--es-ink)", fontWeight: 600 }}
                      itemStyle={{ color: "var(--es-secondary)" }}
                      formatter={(value: unknown) => [
                        formatBDT(Number(value) || 0),
                        "Revenue",
                      ]}
                    />
                    <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={52}>
                      {tierSeries.map((entry, idx) => (
                        <Cell
                          key={entry.tierName}
                          fill={TIER_COLORS[idx % TIER_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Tier Share Donut + Progress Bars */}
            <div className="es-card p-6">
              <h2 className="text-[16px] font-bold text-(--es-ink)">
                Tier share &amp; sell-through
              </h2>
              <p className="mt-0.5 mb-4 text-xs text-(--es-muted)">
                Revenue share and capacity utilization per ticket tier.
              </p>

              <div className="grid items-center gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={tierSeries}
                        dataKey="revenue"
                        nameKey="tierName"
                        innerRadius={54}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {tierSeries.map((entry, idx) => (
                          <Cell
                            key={entry.tierName}
                            fill={TIER_COLORS[idx % TIER_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--es-surface)",
                          border: "1px solid var(--es-border)",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "var(--es-ink)",
                        }}
                        labelStyle={{ color: "var(--es-ink)", fontWeight: 600 }}
                        itemStyle={{ color: "var(--es-secondary)" }}
                        formatter={(value: unknown) => [
                          formatBDT(Number(value) || 0),
                          "Revenue",
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3.5">
                  {tierSeries.map((tier, idx) => {
                    const color = TIER_COLORS[idx % TIER_COLORS.length];
                    const share =
                      totalTierRevenue > 0
                        ? Math.round((tier.revenue / totalTierRevenue) * 100)
                        : 0;
                    const soldPct =
                      tier.capacity > 0
                        ? Math.min(
                            Math.round((tier.ticketsSold / tier.capacity) * 100),
                            100
                          )
                        : 0;
                    return (
                      <div key={tier.tierName}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-semibold text-(--es-ink)">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            {tier.tierName}
                          </span>
                          <span className="font-semibold text-(--es-ink)">
                            {formatBDT(tier.revenue)}{" "}
                            <span className="font-normal text-(--es-muted)">
                              ({share}%)
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-(--es-track)">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${soldPct}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-(--es-muted)">
                          {tier.ticketsSold} / {tier.capacity} sold ({soldPct}%)
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
