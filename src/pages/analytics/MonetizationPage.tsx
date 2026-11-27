import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { ReportTable, type Column } from "@/components/analytics/Charts";
import { channelLabel, fmtInt, fmtMoney, fmtPct } from "@/components/analytics/format";
import type { FunnelReport } from "@/types";
import { useRange } from "./useRange";

const STEPS: Array<[keyof FunnelReport["steps"], string]> = [
  ["sessions", "Sessões"],
  ["viewed", "Viu um produto"],
  ["carted", "Adicionou ao carrinho"],
  ["checkout", "Iniciou o checkout"],
  ["ordered", "Fechou o pedido"],
  ["paid", "Pagou"],
];

type ChannelRow = FunnelReport["byChannel"][number];
type ProductRow = FunnelReport["products"][number];

export function MonetizationPage() {
  const { range } = useRange();
  const { data, error, loading, reload } = useAsync(() => analyticsService.funnel(range), [range.from, range.to]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const top = Math.max(1, data.steps.sessions);

  const channelCols: Column<ChannelRow>[] = [
    { key: "channel", label: "Canal", value: (r) => channelLabel(r.channel) },
    { key: "sessions", label: "Sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtInt(r.sessions) },
    { key: "viewed", label: "Viu produto", numeric: true, value: (r) => r.viewed, render: (r) => fmtInt(r.viewed) },
    { key: "carted", label: "Carrinho", numeric: true, value: (r) => r.carted, render: (r) => fmtInt(r.carted) },
    { key: "checkout", label: "Checkout", numeric: true, value: (r) => r.checkout, render: (r) => fmtInt(r.checkout) },
    { key: "ordered", label: "Pedido", numeric: true, value: (r) => r.ordered, render: (r) => fmtInt(r.ordered) },
    { key: "paid", label: "Pago", numeric: true, value: (r) => r.paid, render: (r) => fmtInt(r.paid) },
    { key: "rate", label: "Conversão", numeric: true, value: (r) => r.paid / Math.max(1, r.sessions), render: (r) => fmtPct(r.paid / Math.max(1, r.sessions)) },
    { key: "revenue", label: "Receita", numeric: true, value: (r) => r.revenue, render: (r) => fmtMoney(r.revenue) },
  ];

  const productCols: Column<ProductRow>[] = [
    { key: "name", label: "Produto", value: (r) => r.name, render: (r) => (
      <>
        {r.name}
        <small className="ga-sub mono">{r.slug}</small>
      </>
    ) },
    { key: "views", label: "Visualizações", numeric: true, value: (r) => r.views, render: (r) => fmtInt(r.views) },
    { key: "adds", label: "Adições ao carrinho", numeric: true, value: (r) => r.adds, render: (r) => fmtInt(r.adds) },
    { key: "cartRate", label: "Taxa de carrinho", numeric: true, value: (r) => r.cartRate, render: (r) => (r.views ? fmtPct(r.cartRate) : "—") },
    { key: "quantity", label: "Itens vendidos", numeric: true, value: (r) => r.quantity, render: (r) => fmtInt(r.quantity) },
    { key: "revenue", label: "Receita", numeric: true, value: (r) => r.revenueCents, render: (r) => fmtMoney(r.revenueCents) },
  ];

  return (
    <div className={`ga-page ${loading ? "is-refreshing" : ""}`}>
      <header className="ga-page__head">
        <h1>Monetização</h1>
        <p>Funil de compra por sessão: cada barra mostra quantas sessões chegaram àquela etapa.</p>
      </header>

      <section className="ga-card">
        <header className="ga-card__head">
          <h3>Funil de compra</h3>
          <span>Receita paga: {fmtMoney(data.revenueCents)}</span>
        </header>
        <div className="ga-funnel">
          {STEPS.map(([key, text], i) => {
            const value = data.steps[key];
            const prev = i > 0 ? data.steps[STEPS[i - 1][0]] : value;
            return (
              <div key={key} className="ga-funnel__step">
                <span className="ga-funnel__label">{text}</span>
                <div className="ga-funnel__bar">
                  <i style={{ height: `${(value / top) * 100}%` }} />
                </div>
                <b>{fmtInt(value)}</b>
                <span className="ga-funnel__rate">{fmtPct(value / top)} do total</span>
                {i > 0 && prev > 0 && <span className="ga-funnel__drop">−{fmtPct(1 - value / prev)} na etapa</span>}
              </div>
            );
          })}
        </div>
      </section>

      <h2 className="section__title">Funil por canal</h2>
      <ReportTable rows={data.byChannel} columns={channelCols} initialSort="sessions" rowKey={(r) => r.channel} />

      <h2 className="section__title">Produtos</h2>
      <ReportTable rows={data.products} columns={productCols} initialSort="revenue" rowKey={(r) => r.slug} empty="Nenhum produto visto ou vendido no período." />
    </div>
  );
}
