import { useState } from "react";
import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { ReportTable, type Column } from "@/components/analytics/Charts";
import { EVENT_LABELS, fmtDuration, fmtInt, fmtMoney, fmtPct } from "@/components/analytics/format";
import type { PagesReport } from "@/types";
import { useRange } from "./useRange";

type Tab = "pages" | "landings" | "searches" | "events";
const TABS: Array<[Tab, string]> = [
  ["pages", "Páginas e telas"],
  ["landings", "Páginas de entrada"],
  ["searches", "Buscas no site"],
  ["events", "Eventos"],
];

type PageRow = PagesReport["pages"][number];
type LandingRow = PagesReport["landings"][number];
type SearchRow = PagesReport["searches"][number];
type EventRow = PagesReport["events"][number];

const pathCell = (path: string, title?: string | null) => (
  <>
    <span className="mono">{path}</span>
    {title && <small className="ga-sub">{title}</small>}
  </>
);

export function EngagementPage() {
  const { range } = useRange();
  const [tab, setTab] = useState<Tab>("pages");
  const [group, setGroup] = useState(false);
  const { data, error, loading, reload } = useAsync(() => analyticsService.pages(range, group), [range.from, range.to, group]);

  const pageCols: Column<PageRow>[] = [
    { key: "path", label: "Página", value: (r) => r.path, render: (r) => pathCell(r.path, r.title) },
    { key: "views", label: "Visualizações", numeric: true, value: (r) => r.views, render: (r) => fmtInt(r.views) },
    { key: "users", label: "Usuários", numeric: true, value: (r) => r.users, render: (r) => fmtInt(r.users) },
    { key: "vpu", label: "Visualizações por usuário", numeric: true, value: (r) => r.views / Math.max(1, r.users), render: (r) => (r.views / Math.max(1, r.users)).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) },
    { key: "time", label: "Tempo médio na página", numeric: true, value: (r) => r.avgTimeSec, render: (r) => fmtDuration(r.avgTimeSec) },
    { key: "entries", label: "Entradas", numeric: true, value: (r) => r.entries, render: (r) => fmtInt(r.entries) },
    { key: "exitRate", label: "Taxa de saída", numeric: true, value: (r) => r.exitRate, render: (r) => fmtPct(r.exitRate) },
  ];

  const landingCols: Column<LandingRow>[] = [
    { key: "path", label: "Página de entrada", value: (r) => r.path, render: (r) => pathCell(r.path) },
    { key: "sessions", label: "Sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtInt(r.sessions) },
    { key: "users", label: "Usuários", numeric: true, value: (r) => r.users, render: (r) => fmtInt(r.users) },
    { key: "engagementRate", label: "Engajamento", numeric: true, value: (r) => r.engagementRate, render: (r) => fmtPct(r.engagementRate) },
    { key: "bounceRate", label: "Rejeição", numeric: true, value: (r) => r.bounceRate, render: (r) => fmtPct(r.bounceRate) },
    { key: "time", label: "Tempo médio de engajamento", numeric: true, value: (r) => r.avgEngagementSec, render: (r) => fmtDuration(r.avgEngagementSec) },
    { key: "orders", label: "Pedidos", numeric: true, value: (r) => r.orders, render: (r) => fmtInt(r.orders) },
  ];

  const searchCols: Column<SearchRow>[] = [
    { key: "term", label: "Termo buscado", value: (r) => r.term },
    { key: "searches", label: "Buscas", numeric: true, value: (r) => r.searches, render: (r) => fmtInt(r.searches) },
    { key: "sessions", label: "Sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtInt(r.sessions) },
  ];

  const eventCols: Column<EventRow>[] = [
    { key: "name", label: "Evento", value: (r) => EVENT_LABELS[r.name] ?? r.name, render: (r) => (
      <>
        {EVENT_LABELS[r.name] ?? r.name}
        <small className="ga-sub mono">{r.name}</small>
      </>
    ) },
    { key: "count", label: "Contagem", numeric: true, value: (r) => r.count, render: (r) => fmtInt(r.count) },
    { key: "sessions", label: "Sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtInt(r.sessions) },
    { key: "value", label: "Valor", numeric: true, value: (r) => r.valueCents, render: (r) => (r.valueCents ? fmtMoney(r.valueCents) : "—") },
  ];

  return (
    <div className={`ga-page ${loading ? "is-refreshing" : ""}`}>
      <header className="ga-page__head">
        <h1>Engajamento</h1>
        <p>O tempo só conta com a página aberta e visível na tela (aba em segundo plano não conta).</p>
      </header>

      <div className="ga-toolbar">
        <div className="segmented" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={`segmented__item ${tab === key ? "is-active" : ""}`} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
        {(tab === "pages" || tab === "landings") && (
          <label className="check">
            <input type="checkbox" checked={group} onChange={(e) => setGroup(e.target.checked)} /> Agrupar páginas de produto (/produto/*)
          </label>
        )}
      </div>

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data ? (
        <>
          {tab === "pages" && <ReportTable rows={data.pages} columns={pageCols} initialSort="views" rowKey={(r) => r.path} />}
          {tab === "landings" && <ReportTable rows={data.landings} columns={landingCols} initialSort="sessions" rowKey={(r) => r.path} />}
          {tab === "searches" && (
            <ReportTable rows={data.searches} columns={searchCols} initialSort="searches" rowKey={(r) => r.term} empty="Ninguém usou a busca no período." />
          )}
          {tab === "events" && <ReportTable rows={data.events} columns={eventCols} initialSort="count" rowKey={(r) => r.name} />}
        </>
      ) : null}
    </div>
  );
}
