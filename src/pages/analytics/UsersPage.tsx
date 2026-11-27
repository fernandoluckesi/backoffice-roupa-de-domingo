import { useState } from "react";
import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { BarList, ReportTable, type Column } from "@/components/analytics/Charts";
import { countryLabel, deviceLabel, fmtDuration, fmtInt, fmtMoney, fmtPct, languageLabel, placeLabel } from "@/components/analytics/format";
import type { AudienceDimension, DimensionRow } from "@/types";
import { useRange } from "./useRange";

const PLACE_DIMS: Array<[AudienceDimension, string]> = [
  ["city", "Cidade"],
  ["region", "Estado"],
  ["country", "País"],
];
const TECH_DIMS: Array<[AudienceDimension, string]> = [
  ["device", "Dispositivo"],
  ["os", "Sistema operacional"],
  ["browser", "Navegador"],
  ["screen", "Resolução da tela"],
  ["language", "Idioma"],
];

function label(dim: AudienceDimension, key: string) {
  if (dim === "country") return countryLabel(key);
  if (dim === "region" || dim === "city") return placeLabel(key);
  if (dim === "device") return deviceLabel(key);
  if (dim === "language") return key.startsWith("(") ? key : languageLabel(key);
  return key;
}

function columns(dim: AudienceDimension, title: string): Column<DimensionRow>[] {
  return [
    { key: "key", label: title, value: (r) => label(dim, r.key) },
    { key: "users", label: "Usuários", numeric: true, value: (r) => r.users, render: (r) => fmtInt(r.users) },
    { key: "sessions", label: "Sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtInt(r.sessions) },
    { key: "engagementRate", label: "Engajamento", numeric: true, value: (r) => r.engagementRate, render: (r) => fmtPct(r.engagementRate) },
    { key: "time", label: "Tempo médio de engajamento", numeric: true, value: (r) => r.avgEngagementSec, render: (r) => fmtDuration(r.avgEngagementSec) },
    { key: "sales", label: "Vendas", numeric: true, value: (r) => r.sales, render: (r) => fmtInt(r.sales) },
    { key: "revenue", label: "Receita", numeric: true, value: (r) => r.revenue, render: (r) => fmtMoney(r.revenue) },
  ];
}

function DimensionPicker({ dims, value, onChange }: { dims: Array<[AudienceDimension, string]>; value: AudienceDimension; onChange: (d: AudienceDimension) => void }) {
  return (
    <div className="segmented" role="tablist">
      {dims.map(([key, text]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} className={`segmented__item ${value === key ? "is-active" : ""}`} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function UsersPage() {
  const { range } = useRange();
  const [place, setPlace] = useState<AudienceDimension>("city");
  const [tech, setTech] = useState<AudienceDimension>("device");
  const { data, error, loading, reload } = useAsync(() => analyticsService.audience(range), [range.from, range.to]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const placeTitle = PLACE_DIMS.find(([k]) => k === place)![1];
  const techTitle = TECH_DIMS.find(([k]) => k === tech)![1];
  const unknownCity = data.city.find((r) => r.key === "(não definido)");
  const allCity = data.city.reduce((acc, r) => acc + r.users, 0);

  return (
    <div className={`ga-page ${loading ? "is-refreshing" : ""}`}>
      <header className="ga-page__head">
        <h1>Local e tecnologia</h1>
        <p>Cidade aproximada pelo IP na hora da visita (o IP não é guardado). Quem recusou “Estatísticas” não entra aqui.</p>
      </header>

      {unknownCity && allCity > 0 && unknownCity.users / allCity > 0.5 && (
        <div className="alert alert--info">
          A maioria das visitas está sem cidade. Ative no Cloudflare <b>Rules → Managed Transforms → Add visitor location headers</b> ou
          rode <code>npm run geoip:download</code> no backend (veja ANALISE-DE-ACESSOS.md).
        </div>
      )}

      <div className="ga-grid ga-grid--3">
        <BarList title="Novos e recorrentes" metricLabel="Usuários" rows={data.userType.map((r) => ({ key: r.key, label: r.key, value: r.users }))} format={fmtInt} />
        <BarList title="Dispositivos" metricLabel="Usuários" rows={data.device.map((r) => ({ key: r.key, label: deviceLabel(r.key), value: r.users }))} format={fmtInt} />
        <BarList title="Estados" metricLabel="Usuários" rows={data.region.slice(0, 6).map((r) => ({ key: r.key, label: placeLabel(r.key), value: r.users }))} format={fmtInt} />
      </div>

      <section className="ga-section">
        <div className="ga-toolbar">
          <h2 className="section__title">Local</h2>
          <DimensionPicker dims={PLACE_DIMS} value={place} onChange={setPlace} />
        </div>
        <ReportTable key={place} rows={data[place]} columns={columns(place, placeTitle)} initialSort="users" rowKey={(r) => r.key} />
      </section>

      <section className="ga-section" id="tecnologia">
        <div className="ga-toolbar">
          <h2 className="section__title">Tecnologia</h2>
          <DimensionPicker dims={TECH_DIMS} value={tech} onChange={setTech} />
        </div>
        <ReportTable key={tech} rows={data[tech]} columns={columns(tech, techTitle)} initialSort="users" rowKey={(r) => r.key} />
      </section>

      <section className="ga-card ga-note">
        <h3>E idade e gênero?</h3>
        <p>
          No Google Analytics, idade e gênero não vêm do site: o Google estima pelo perfil de anúncios de quem está logado numa conta Google
          (e só mostra com volume grande). Um site sozinho não consegue saber isso de quem só visita. Para ter esse dado aqui, o caminho é
          perguntar no cadastro (data de nascimento opcional), e o relatório passa a mostrar a idade de quem compra.
        </p>
      </section>
    </div>
  );
}
