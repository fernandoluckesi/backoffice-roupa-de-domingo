import { useState } from "react";
import { Link } from "react-router-dom";
import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { BarList, LineChart, MetricTabs, type MetricTab } from "@/components/analytics/Charts";
import { channelLabel, deviceLabel, fmtDec, fmtDuration, fmtInt, fmtMoney, fmtPct, placeLabel } from "@/components/analytics/format";
import type { DailyPoint, Kpis } from "@/types";
import { useRange } from "./useRange";

const BLUE = "#1a73e8";
const GREY = "#9aa0a6";

type MetricKey = "users" | "newUsers" | "avgEngagement" | "pageviews" | "sales" | "revenue";

const METRICS: Record<MetricKey, { label: string; kpi: (k: Kpis) => number; day: (d: DailyPoint) => number; format: (v: number) => string }> = {
  users: { label: "Usuários ativos", kpi: (k) => k.users, day: (d) => d.users, format: fmtInt },
  newUsers: { label: "Novos usuários", kpi: (k) => k.newUsers, day: (d) => d.newUsers, format: fmtInt },
  avgEngagement: {
    label: "Tempo médio de engajamento",
    kpi: (k) => k.avgEngagementSec,
    day: (d) => (d.users ? d.engagedMs / d.users / 1000 : 0),
    format: fmtDuration,
  },
  pageviews: { label: "Visualizações", kpi: (k) => k.pageviews, day: (d) => d.pageviews, format: fmtInt },
  sales: { label: "Vendas", kpi: (k) => k.sales, day: (d) => d.sales, format: fmtInt },
  revenue: { label: "Receita", kpi: (k) => k.revenueCents, day: (d) => d.revenue, format: fmtMoney },
};

export function OverviewPage() {
  const { range, query } = useRange();
  const [metric, setMetric] = useState<MetricKey>("users");
  const { data, error, loading, reload } = useAsync(() => analyticsService.overview(range), [range.from, range.to]);
  const live = useAsync(() => analyticsService.realtime(), []);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const m = METRICS[metric];
  const tabs: MetricTab[] = (Object.keys(METRICS) as MetricKey[]).map((key) => ({
    key,
    label: METRICS[key].label,
    value: METRICS[key].format(METRICS[key].kpi(data.current)),
    current: METRICS[key].kpi(data.current),
    previous: METRICS[key].kpi(data.previous),
  }));

  const c = data.current;
  const days = data.daily.map((d) => d.day);

  return (
    <div className={`ga-page ${loading ? "is-refreshing" : ""}`}>
      <header className="ga-page__head">
        <h1>Resumo</h1>
        <p>Comparado com o período anterior do mesmo tamanho (linha tracejada).</p>
      </header>

      <div className="ga-overview">
        <section className="ga-card ga-card--chart">
          <MetricTabs tabs={tabs} active={metric} onSelect={(k) => setMetric(k as MetricKey)} />
          <LineChart
            days={days}
            format={m.format}
            series={[
              { label: "Período anterior", values: data.previousDaily.slice(-days.length).map(m.day), color: GREY, dashed: true },
              { label: m.label, values: data.daily.map(m.day), color: BLUE },
            ]}
          />
        </section>

        <section className="ga-card ga-realtime-mini">
          <header className="ga-card__head">
            <h3>Usuários nos últimos 30 minutos</h3>
          </header>
          {live.data ? (
            <>
              <span className="ga-big">{fmtInt(live.data.activeUsers)}</span>
              <div className="ga-minibars" aria-hidden="true">
                {[...live.data.perMinute].reverse().map((p, i) => (
                  <i key={i} style={{ height: `${(p.users / Math.max(1, ...live.data!.perMinute.map((x) => x.users))) * 100}%` }} />
                ))}
              </div>
              <ul className="ga-plainlist">
                {live.data.pages.slice(0, 4).map((p) => (
                  <li key={p.path}>
                    <span>{p.path}</span>
                    <b>{fmtInt(p.users)}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Loading />
          )}
          <footer className="ga-card__foot">
            <Link to="/analytics/realtime">Ver tempo real →</Link>
          </footer>
        </section>
      </div>

      <div className="ga-kpi-row">
        <div>
          <span>Sessões</span>
          <b>{fmtInt(c.sessions)}</b>
        </div>
        <div>
          <span>Taxa de engajamento</span>
          <b>{fmtPct(c.engagementRate)}</b>
        </div>
        <div title="Sessões com menos de 10 s e uma página só">
          <span>Taxa de rejeição</span>
          <b>{fmtPct(c.bounceRate)}</b>
        </div>
        <div>
          <span>Visualizações por sessão</span>
          <b>{fmtDec(c.viewsPerSession)}</b>
        </div>
        <div>
          <span>Pedidos fechados</span>
          <b>{fmtInt(c.orders)}</b>
        </div>
        <div title="Vendas pagas ÷ usuários">
          <span>Conversão</span>
          <b>{fmtPct(c.conversionRate)}</b>
        </div>
      </div>

      <div className="ga-grid">
        <BarList
          title="De onde vêm os usuários"
          metricLabel="Usuários"
          rows={data.channels.map((r) => ({ key: r.key, label: channelLabel(r.key), value: r.users }))}
          format={fmtInt}
          footer={<Link to={`/analytics/acquisition${query}`}>Ver aquisição →</Link>}
        />
        <BarList
          title="Páginas mais vistas"
          metricLabel="Visualizações"
          rows={data.pages.map((r) => ({ key: r.path, label: <span title={r.title ?? undefined}>{r.path}</span>, value: r.views }))}
          format={fmtInt}
          footer={<Link to={`/analytics/engagement${query}`}>Ver páginas →</Link>}
        />
        <BarList
          title="Usuários por cidade"
          metricLabel="Usuários"
          rows={data.cities.map((r) => ({ key: r.key, label: placeLabel(r.key), value: r.users }))}
          format={fmtInt}
          footer={<Link to={`/analytics/users${query}`}>Ver local →</Link>}
        />
        <BarList
          title="Dispositivos"
          metricLabel="Usuários"
          rows={data.devices.map((r) => ({ key: r.key, label: deviceLabel(r.key), value: r.users }))}
          format={fmtInt}
          footer={<Link to={`/analytics/users${query}#tecnologia`}>Ver tecnologia →</Link>}
        />
      </div>
    </div>
  );
}
