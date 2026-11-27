import { useEffect } from "react";
import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { BarList } from "@/components/analytics/Charts";
import { channelLabel, deviceLabel, EVENT_LABELS, fmtInt, placeLabel } from "@/components/analytics/format";

const REFRESH_MS = 15_000;

/** Quem está no site agora (atividade nos últimos 30 minutos), atualizado a cada 15 s. */
export function RealtimePage() {
  const { data, error, loading, reload } = useAsync(() => analyticsService.realtime(), []);

  useEffect(() => {
    const timer = window.setInterval(reload, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [reload]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const minutes = [...data.perMinute].reverse(); // da mais antiga (−29 min) para agora
  const max = Math.max(1, ...minutes.map((m) => m.users));

  return (
    <div className="ga-page">
      <header className="ga-page__head">
        <h1>Tempo real</h1>
        <p>
          <span className="ga-live-dot" aria-hidden="true" /> Atualiza sozinho a cada 15 segundos.
        </p>
      </header>

      <section className="ga-card ga-realtime">
        <div>
          <h3>Usuários nos últimos 30 minutos</h3>
          <span className="ga-big ga-big--xl">{fmtInt(data.activeUsers)}</span>
        </div>
        <div className="ga-realtime__chart">
          <span className="ga-realtime__label">Usuários por minuto</span>
          <div className="ga-minibars ga-minibars--tall">
            {minutes.map((m, i) => (
              <i
                key={i}
                title={`${29 - i === 0 ? "agora" : `há ${29 - i} min`}: ${m.users} usuários, ${m.views} visualizações`}
                style={{ height: `${(m.users / max) * 100}%` }}
              />
            ))}
          </div>
          <div className="ga-bars__axis">
            <span>−30 min</span>
            <span>agora</span>
          </div>
        </div>
      </section>

      <div className="ga-grid">
        <BarList
          title="Páginas abertas agora"
          metricLabel="Usuários"
          rows={data.pages.map((p) => ({ key: p.path, label: <span title={p.title ?? undefined}>{p.path}</span>, value: p.users }))}
          format={fmtInt}
          empty="Ninguém navegando agora."
        />
        <BarList
          title="De onde vieram"
          metricLabel="Usuários"
          rows={data.channels.map((r) => ({ key: r.key, label: channelLabel(r.key), value: r.users }))}
          format={fmtInt}
          empty="Ninguém navegando agora."
        />
        <BarList
          title="Cidades"
          metricLabel="Usuários"
          rows={data.cities.map((r) => ({ key: r.key, label: placeLabel(r.key), value: r.users }))}
          format={fmtInt}
          empty="Ninguém navegando agora."
        />
        <BarList
          title="Eventos (30 min)"
          metricLabel="Quantidade"
          rows={[
            ...data.devices.map((r) => ({ key: `d-${r.key}`, label: `Usuários no ${deviceLabel(r.key).toLowerCase()}`, value: r.users })),
            ...data.events.map((e) => ({ key: e.name, label: EVENT_LABELS[e.name] ?? e.name, value: e.count })),
          ]}
          format={fmtInt}
          empty="Nenhum evento agora."
        />
      </div>
    </div>
  );
}
