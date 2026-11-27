import { useMemo, useState } from "react";
import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { ReportTable, StackedBars, type Column } from "@/components/analytics/Charts";
import { channelLabel, fmtDuration, fmtInt, fmtMoney, fmtPct, placementLabel } from "@/components/analytics/format";
import type { Acquisition } from "@/types";
import { useRange } from "./useRange";

const STOREFRONT = (import.meta.env.VITE_STOREFRONT_URL ?? "https://roupadedomingo.com.br").replace(/\/$/, "");
/** Endereço gravado no QR das costas (frontend: scripts/gen-qrcode.cjs) */
const QR_URL = "roupadedomingo.com.br/segredo?q=costas";

type ChannelRow = Acquisition["channels"][number];
type CampaignRow = Acquisition["campaigns"][number];
type PlacementRow = Acquisition["qrcode"]["placements"][number];

function Funnel({ title, row, unit, accent }: { title: string; row: Acquisition["totals"]; unit: string; accent?: boolean }) {
  return (
    <section className={`ga-card ga-highlight ${accent ? "ga-highlight--accent" : ""}`}>
      <h3>{title}</h3>
      <span className="ga-big">
        {fmtInt(row.visits)} <small>{unit}</small>
      </span>
      <dl>
        <div>
          <dt>Pessoas</dt>
          <dd>{fmtInt(row.visitors)}</dd>
        </div>
        <div>
          <dt>Vendas pagas</dt>
          <dd>{fmtInt(row.sales)}</dd>
        </div>
        <div>
          <dt>Receita</dt>
          <dd>{fmtMoney(row.revenueCents)}</dd>
        </div>
        <div>
          <dt>Conversão</dt>
          <dd>{fmtPct(row.conversionRate)}</dd>
        </div>
      </dl>
    </section>
  );
}

const NETWORKS = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["whatsapp", "WhatsApp"],
  ["youtube", "YouTube"],
  ["x", "X (Twitter)"],
  ["threads", "Threads"],
  ["pinterest", "Pinterest"],
  ["kwai", "Kwai"],
  ["email", "E-mail"],
] as const;

const FORMATS = [
  ["bio", "Link da bio"],
  ["stories", "Stories"],
  ["post", "Post / feed"],
  ["reels", "Reels / vídeo"],
  ["anuncio", "Anúncio pago"],
  ["grupo", "Grupo / mensagem"],
  ["influenciador", "Influenciador"],
] as const;

function LinkBuilder() {
  const [network, setNetwork] = useState("instagram");
  const [format, setFormat] = useState("stories");
  const [campaign, setCampaign] = useState("");
  const [page, setPage] = useState("/");
  const [copied, setCopied] = useState(false);

  const url = useMemo(() => {
    const params = new URLSearchParams({ utm_source: network, utm_medium: format });
    const slug = campaign
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (slug) params.set("utm_campaign", slug);
    const path = page.trim().startsWith("/") ? page.trim() : `/${page.trim()}`;
    return `${STOREFRONT}${path}?${params.toString()}`;
  }, [network, format, campaign, page]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* sem permissão: a pessoa seleciona e copia */
    }
  };

  return (
    <>
      <div className="form-grid ga-builder">
        <label className="field">
          <span className="field__label">Rede</span>
          <select className="input" value={network} onChange={(e) => setNetwork(e.target.value)}>
            {NETWORKS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Onde o link vai</span>
          <select className="input" value={format} onChange={(e) => setFormat(e.target.value)}>
            {FORMATS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Campanha</span>
          <input className="input" placeholder="ex.: lançamento dezembro" value={campaign} onChange={(e) => setCampaign(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Página de destino</span>
          <input className="input" placeholder="/ ou /catalogo ou /produto/..." value={page} onChange={(e) => setPage(e.target.value)} />
        </label>
      </div>
      <div className="ga-builder__out">
        <code>{url}</code>
        <button type="button" className="btn btn--primary" onClick={() => void copy()}>
          {copied ? "Copiado!" : "Copiar"}
        </button>
      </div>
    </>
  );
}

export function AcquisitionPage() {
  const { range } = useRange();
  const { data, error, loading, reload } = useAsync(() => analyticsService.acquisition(range), [range.from, range.to]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const channelCols: Column<ChannelRow>[] = [
    {
      key: "channel",
      label: "Canal",
      value: (r) => channelLabel(r.channel),
      render: (r) => (
        <>
          {channelLabel(r.channel)}
          {r.social && <small className="ga-sub">rede social</small>}
        </>
      ),
    },
    { key: "visits", label: "Sessões", numeric: true, value: (r) => r.visits, render: (r) => fmtInt(r.visits) },
    { key: "visitors", label: "Usuários", numeric: true, value: (r) => r.visitors, render: (r) => fmtInt(r.visitors) },
    { key: "engagementRate", label: "Engajamento", numeric: true, value: (r) => r.engagementRate, render: (r) => (r.visits ? fmtPct(r.engagementRate) : "—") },
    { key: "avg", label: "Tempo médio", numeric: true, value: (r) => r.avgEngagementSec, render: (r) => (r.visitors ? fmtDuration(r.avgEngagementSec) : "—") },
    { key: "orders", label: "Pedidos", numeric: true, value: (r) => r.orders, render: (r) => fmtInt(r.orders) },
    { key: "sales", label: "Vendas", numeric: true, value: (r) => r.sales, render: (r) => fmtInt(r.sales) },
    { key: "revenue", label: "Receita", numeric: true, value: (r) => r.revenueCents, render: (r) => fmtMoney(r.revenueCents) },
    { key: "conv", label: "Conversão", numeric: true, value: (r) => r.conversionRate, render: (r) => (r.visitors ? fmtPct(r.conversionRate) : "—") },
  ];

  const campaignCols: Column<CampaignRow>[] = [
    {
      key: "campaign",
      label: "Campanha",
      value: (r) => r.campaign ?? "",
      render: (r) => (
        <>
          {r.campaign ?? <span className="muted">sem campanha</span>}
          <small className="ga-sub">
            {channelLabel(r.channel)}
            {r.source !== r.channel ? ` · ${r.source}` : ""}
          </small>
        </>
      ),
    },
    { key: "visits", label: "Sessões", numeric: true, value: (r) => r.visits, render: (r) => fmtInt(r.visits) },
    { key: "visitors", label: "Usuários", numeric: true, value: (r) => r.visitors, render: (r) => fmtInt(r.visitors) },
    { key: "orders", label: "Pedidos", numeric: true, value: (r) => r.orders, render: (r) => fmtInt(r.orders) },
    { key: "sales", label: "Vendas", numeric: true, value: (r) => r.sales, render: (r) => fmtInt(r.sales) },
    { key: "revenue", label: "Receita", numeric: true, value: (r) => r.revenueCents, render: (r) => fmtMoney(r.revenueCents) },
    { key: "conv", label: "Conversão", numeric: true, value: (r) => r.conversionRate, render: (r) => fmtPct(r.conversionRate) },
  ];

  const placementCols: Column<PlacementRow>[] = [
    { key: "placement", label: "Local do QR", value: (r) => placementLabel(r.placement) },
    { key: "visits", label: "Escaneamentos", numeric: true, value: (r) => r.visits, render: (r) => fmtInt(r.visits) },
    { key: "visitors", label: "Pessoas", numeric: true, value: (r) => r.visitors, render: (r) => fmtInt(r.visitors) },
    { key: "sales", label: "Vendas", numeric: true, value: (r) => r.sales, render: (r) => fmtInt(r.sales) },
    { key: "revenue", label: "Receita", numeric: true, value: (r) => r.revenueCents, render: (r) => fmtMoney(r.revenueCents) },
  ];

  return (
    <div className={`ga-page ${loading ? "is-refreshing" : ""}`}>
      <header className="ga-page__head">
        <h1>Aquisição</h1>
        <p>
          De onde vêm as pessoas e quais origens vendem. A venda conta para a última origem da pessoa nos {data.range.attributionDays} dias
          antes da compra.
        </p>
      </header>

      <div className="ga-grid ga-grid--3">
        <Funnel title="QR Code das peças" row={data.qrcode} unit="escaneamentos" accent />
        <Funnel title="Redes sociais" row={data.social} unit="sessões" />
        <Funnel title="Site inteiro" row={data.totals} unit="sessões" />
      </div>

      <section className="ga-card">
        <header className="ga-card__head">
          <h3>Sessões por dia</h3>
        </header>
        <StackedBars
          days={data.daily.map((d) => d.day)}
          format={fmtInt}
          stacks={[
            { label: "Outras origens", color: "#c4c7cc", values: data.daily.map((d) => Math.max(0, d.visits - d.qr - d.social)) },
            { label: "Redes sociais", color: "#1a73e8", values: data.daily.map((d) => d.social) },
            { label: "QR Code", color: "#9bc21a", values: data.daily.map((d) => d.qr) },
          ]}
        />
      </section>

      <h2 className="section__title">Canais</h2>
      <ReportTable rows={data.channels} columns={channelCols} initialSort="visits" rowKey={(r) => r.channel} />

      <div className="ga-grid ga-grid--2">
        <div>
          <h2 className="section__title">QR Code por local</h2>
          <ReportTable rows={data.qrcode.placements} columns={placementCols} initialSort="visits" rowKey={(r) => r.placement} empty="Nenhum escaneamento no período." />
        </div>
        <section className="ga-card ga-qr">
          <h3>QR das costas da camiseta</h3>
          <p className="muted">Este QR já leva o local no link, então os escaneamentos aparecem separados.</p>
          <div className="ga-qr__body">
            <img src="/qrcode/camiseta-costas-1024.png" alt="QR Code das costas da camiseta" width={120} height={120} />
            <div>
              <code>{QR_URL}</code>
              <div className="button-row">
                <a className="btn btn--secondary btn--sm" href="/qrcode/camiseta-costas.svg" download="qrcode-camiseta-costas.svg">
                  SVG (vetor)
                </a>
                <a className="btn btn--secondary btn--sm" href="/qrcode/camiseta-costas-3000px.png" download="qrcode-camiseta-costas-300dpi.png">
                  PNG 300 DPI
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      <h2 className="section__title">Campanhas e links</h2>
      <ReportTable rows={data.campaigns} columns={campaignCols} initialSort="visits" rowKey={(r) => `${r.channel}|${r.source}|${r.campaign}`} empty="Nenhuma campanha no período." />

      <section className="ga-card">
        <header className="ga-card__head">
          <h3>Gerador de link para divulgar</h3>
        </header>
        <p className="muted">
          Use um link destes em cada post, stories, bio ou anúncio. Sem ele, o Instagram e o TikTok muitas vezes não informam a origem e a
          visita cai em “Direto”.
        </p>
        <LinkBuilder />
      </section>
    </div>
  );
}
