"use client";

import { ArrowDownOutlined, ArrowUpOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { useAuth } from "@/components/admin/AuthProvider";
import { AreaChart, PillBars } from "@/components/admin/dashboard/Charts";
import StatusTag from "@/components/admin/StatusTag";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StudioGreeting from "@/components/admin/StudioGreeting";
import { api } from "@/lib/api/client";
import type { ApiOrder, SalesRange, SalesReport } from "@/lib/api/types";
import { inr, ORDER_STATUS_LABEL, ORDER_TONE, PAYMENT_LABEL, PAYMENT_TONE, shortDate } from "@/lib/admin/format";
import { Alert, Button, Grid, Segmented, Table, type TableColumnsType } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const RANGES: { value: SalesRange; label: string; short: string }[] = [
  { value: "7d", label: "7 days", short: "7D" },
  { value: "30d", label: "30 days", short: "30D" },
  { value: "90d", label: "90 days", short: "90D" },
  { value: "12m", label: "12 months", short: "12M" },
];

/** "+12%" / "−4%" pill against the previous period of the same length. */
function Delta({ value }: { value: number | null | undefined }) {
  if (value === undefined) return null;
  if (value === null) return <span className="db-delta">New</span>;
  const up = value >= 0;
  return (
    <span className="db-delta" data-dir={value === 0 ? "flat" : up ? "up" : "down"}>
      {value !== 0 && (up ? <ArrowUpOutlined /> : <ArrowDownOutlined />)}
      {Math.abs(value)}%
    </span>
  );
}

/** One white card. `span` is how many of the four main columns it takes. */
function Tile({ label, span = 1, action, className = "", children }: { label: string; span?: 1 | 2 | 4; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`db-card ${className}`} data-span={span} aria-label={label}>
      <header className="db-card-head">
        <h2 className="db-label">{label}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** Big figure + its comparison line. */
function Figure({ value, delta, note }: { value: string; delta?: number | null; note?: string }) {
  return (
    <div className="db-figure">
      <strong className="db-value">{value}</strong>
      <span className="db-sub">
        <Delta value={delta} />
        {note && <span>{note}</span>}
      </span>
    </div>
  );
}

const RECENT_COLUMNS: TableColumnsType<ApiOrder> = [
  { key: "no", title: "Order", render: (_, o) => <span className="db-strong studio-num">{o.orderNumber}</span> },
  { key: "customer", title: "Customer", render: (_, o) => o.customer.name },
  { key: "date", title: "Date", render: (_, o) => shortDate(o.placedAt) },
  { key: "stage", title: "Stage", render: (_, o) => <StatusTag tone={ORDER_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</StatusTag> },
  { key: "payment", title: "Payment", render: (_, o) => <StatusTag tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</StatusTag> },
  { key: "total", title: "Total", align: "right", render: (_, o) => <span className="db-strong studio-num">{inr(o.totalInr)}</span> },
];

/**
 * Sales dashboard: light canvas, white cards, one ink colour: the period's
 * revenue and orders, three figures and the latest orders.
 */
export default function SalesDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const screens = Grid.useBreakpoint();
  const isNarrow = !screens.md;
  const [range, setRange] = useState<SalesRange>("30d");
  const [report, setReport] = useState<SalesReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<SalesReport>("/admin/analytics/sales", { range })
      .then((r) => {
        if (cancelled) return;
        setReport(r);
        setError(null);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load sales"));
    return () => {
      cancelled = true;
    };
  }, [range]);

  const s = report?.summary;
  const money = (n: number | undefined) => (n === undefined ? "—" : inr(n, { compact: true }));
  const count = (n: number | undefined) => (n === undefined ? "—" : n.toLocaleString("en-IN"));
  const noSales = report !== null && report.summary.orders === 0;
  const period = range === "12m" ? "by month" : "by day";
  const recordSale = () => router.push("/admin/orders?new=1");

  return (
    <>
      <ScreenHeader
        title={<StudioGreeting name={user?.name.split(" ")[0] ?? "Admin"} />}
        crumbLabel="Dashboard"
        actions={
          <>
            <div className="studio-scroll-x">
              <Segmented<SalesRange> value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r.value, label: isNarrow ? r.short : r.label, title: r.label }))} block={isNarrow} />
            </div>
            <Button type="primary" icon={<PlusOutlined />} block={isNarrow} onClick={recordSale}>
              Record a sale
            </Button>
          </>
        }
      />

      <ScreenBody>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}

        <div className="db-layout" aria-busy={!report}>
          <div className="db-main">
            <Tile label={`Revenue · ${period}`} span={2}>
              <Figure value={money(s?.revenue)} delta={s?.revenueChange} note="vs previous period" />
              <div className="db-plot">
                <AreaChart data={report?.series ?? []} />
                {noSales && <p className="db-plot-empty">No sales in this period</p>}
              </div>
            </Tile>

            <Tile label={`Orders · ${period}`} span={2}>
              <Figure value={count(s?.orders)} delta={s?.ordersChange} note="vs previous period" />
              <div className="db-plot">
                <PillBars data={report?.series ?? []} />
              </div>
            </Tile>

            <div className="db-kpis">
              <Tile label="Collected" className="db-kpi">
                <Figure value={money(s?.collected)} note="Money received" />
              </Tile>
              <Tile label="Average order" className="db-kpi">
                <Figure value={money(s?.averageOrder)} note="Per order" />
              </Tile>
              <Tile label="Pieces sold" className="db-kpi">
                <Figure value={count(s?.units)} note="In this period" />
              </Tile>
            </div>

            <Tile label="Recent orders" span={4} className="db-table" action={<Link href="/admin/orders" className="db-link">All orders <RightOutlined /></Link>}>
              <Table<ApiOrder>
                rowKey="id"
                size="middle"
                columns={RECENT_COLUMNS}
                dataSource={report?.recentOrders ?? []}
                loading={!report && !error}
                pagination={false}
                scroll={{ x: "max-content" }}
                onRow={() => ({ onClick: () => router.push("/admin/orders"), style: { cursor: "pointer" } })}
                locale={{
                  emptyText: (
                    <div className="db-empty">
                      <Button icon={<PlusOutlined />} onClick={recordSale}>
                        Record the first sale
                      </Button>
                    </div>
                  ),
                }}
              />
            </Tile>
          </div>

        </div>
      </ScreenBody>
    </>
  );
}
