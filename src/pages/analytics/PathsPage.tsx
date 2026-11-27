import { useState } from "react";
import { analyticsService } from "@/services/analytics";
import { useAsync } from "@/hooks/useAsync";
import { ErrorState, Loading } from "@/components/StateViews";
import { ReportTable } from "@/components/analytics/Charts";
import { fmtInt, fmtPct } from "@/components/analytics/format";
import type { PathNode } from "@/types";
import { useRange } from "./useRange";

const EXIT = "(saiu do site)";

/**
 * Exploração de caminhos (como no Google Analytics): escolha o ponto de partida e clique
 * numa página para ver para onde as pessoas foram em seguida, até 4 passos.
 */
export function PathsPage() {
  const { range } = useRange();
  const [start, setStart] = useState("");
  const [group, setGroup] = useState(true);
  /** Caminho aberto: índice escolhido em cada coluna */
  const [open, setOpen] = useState<string[]>([]);
  const { data, error, loading, reload } = useAsync(() => analyticsService.paths(range, start, group), [range.from, range.to, start, group]);

  const columns: PathNode[][] = [];
  if (data) {
    let level = data.tree;
    columns.push(level);
    for (const chosen of open) {
      const node = level.find((n) => n.path === chosen);
      if (!node || !node.children.length) break;
      level = node.children;
      columns.push(level);
    }
  }

  const choose = (depth: number, path: string) => {
    if (path === EXIT) return;
    setOpen((current) => [...current.slice(0, depth), path]);
  };

  const changeStart = (value: string) => {
    setStart(value);
    setOpen([]);
  };

  return (
    <div className={`ga-page ${loading ? "is-refreshing" : ""}`}>
      <header className="ga-page__head">
        <h1>Caminhos</h1>
        <p>Para onde as pessoas vão dentro do site. Clique numa página para abrir o próximo passo.</p>
      </header>

      <div className="ga-toolbar">
        <label className="field ga-toolbar__field">
          <span className="field__label">Ponto de partida</span>
          <select className="input" value={start} onChange={(e) => changeStart(e.target.value)}>
            <option value="">Início da sessão (página de entrada)</option>
            {data?.pagesList.map((p) => (
              <option key={p.path} value={p.path}>
                {p.path} ({fmtInt(p.sessions)} sessões)
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={group}
            onChange={(e) => {
              setGroup(e.target.checked);
              setOpen([]);
              setStart("");
            }}
          />{" "}
          Agrupar páginas de produto (/produto/*)
        </label>
      </div>

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data ? (
        <>
          <section className="ga-card ga-paths">
            <div className="ga-paths__cols">
              <div className="ga-paths__col">
                <span className="ga-paths__step">Partida</span>
                <div className="ga-paths__node is-root">
                  <span>{start || "Início da sessão"}</span>
                  <b>{fmtInt(data.sessions)} sessões</b>
                </div>
              </div>
              {columns.map((nodes, depth) => {
                const total = nodes.reduce((acc, n) => acc + n.sessions, 0);
                return (
                  <div key={depth} className="ga-paths__col">
                    <span className="ga-paths__step">Passo {depth + 1}</span>
                    {nodes.map((node) => (
                      <button
                        key={node.path}
                        type="button"
                        className={`ga-paths__node ${open[depth] === node.path ? "is-open" : ""} ${node.path === EXIT ? "is-exit" : ""}`}
                        onClick={() => choose(depth, node.path)}
                        disabled={node.path === EXIT || !node.children.length}
                        title={node.path}
                      >
                        <span>{node.path}</span>
                        <b>
                          {fmtInt(node.sessions)} · {fmtPct(node.sessions / Math.max(1, total))}
                        </b>
                        <i style={{ width: `${(node.sessions / Math.max(1, total)) * 100}%` }} />
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
            {data.sessions === 0 && <p className="ga-empty">Nenhuma sessão passou por essa página no período.</p>}
          </section>

          <h2 className="section__title">Jornadas mais comuns (até 5 páginas)</h2>
          <ReportTable
            rows={data.topJourneys}
            rowKey={(r) => r.path}
            initialSort="sessions"
            columns={[
              { key: "path", label: "Caminho", value: (r) => r.path, render: (r) => <span className="mono ga-journey">{r.path}</span> },
              { key: "sessions", label: "Sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtInt(r.sessions) },
              { key: "share", label: "% das sessões", numeric: true, value: (r) => r.sessions, render: (r) => fmtPct(r.sessions / Math.max(1, data.totalSessions)) },
            ]}
          />
          {data.truncated && <p className="muted">Período muito grande: o relatório usou as 200 mil primeiras páginas vistas.</p>}
        </>
      ) : null}
    </div>
  );
}
