import { useId, useMemo, useState, type ReactNode } from "react";
import { dayLabel, delta, fmtPct } from "./format";

// ------------------------------------------------------------------ cartão de métrica com variação

export function Delta({ current, previous, invert = false }: { current: number; previous: number; invert?: boolean }) {
  const d = delta(current, previous);
  if (d === null) return <span className="ga-delta ga-delta--flat">novo</span>;
  if (Math.abs(d) < 0.0005) return <span className="ga-delta ga-delta--flat">0%</span>;
  const good = invert ? d < 0 : d > 0;
  return (
    <span className={`ga-delta ${good ? "ga-delta--up" : "ga-delta--down"}`} title="Comparado com o período anterior">
      {d > 0 ? "↑" : "↓"} {fmtPct(Math.abs(d))}
    </span>
  );
}

export interface MetricTab {
  key: string;
  label: string;
  value: string;
  current: number;
  previous: number;
  invert?: boolean;
}

/** Abas de métrica acima do gráfico (como o "Resumo" do Google Analytics). */
export function MetricTabs({ tabs, active, onSelect }: { tabs: MetricTab[]; active: string; onSelect: (key: string) => void }) {
  return (
    <div className="ga-metric-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={tab.key === active}
          className={`ga-metric-tab ${tab.key === active ? "is-active" : ""}`}
          onClick={() => onSelect(tab.key)}
        >
          <span className="ga-metric-tab__label">{tab.label}</span>
          <span className="ga-metric-tab__value">{tab.value}</span>
          <Delta current={tab.current} previous={tab.previous} invert={tab.invert} />
        </button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ gráfico de linha

export interface Series {
  label: string;
  values: number[];
  color: string;
  dashed?: boolean;
}

/**
 * Linha por dia com eixo e dica ao passar o mouse. A série tracejada é o período anterior,
 * alinhada dia a dia com o atual (1º dia com 1º dia).
 */
export function LineChart({
  days,
  series,
  format,
  height = 240,
}: {
  days: string[];
  series: Series[];
  format: (v: number) => string;
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 800;
  const pad = { top: 16, right: 12, bottom: 28, left: 52 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = useMemo(() => {
    const raw = Math.max(1, ...series.flatMap((s) => s.values));
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    return Math.ceil(raw / magnitude) * magnitude;
  }, [series]);
  const n = Math.max(days.length, 1);
  const x = (i: number) => pad.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const labelEvery = Math.max(1, Math.ceil(n / 7));

  return (
    <div className="ga-chart">
      <div className="ga-chart__legend">
        {series.map((s) => (
          <span key={s.label} className={s.dashed ? "is-dashed" : ""} style={{ ["--c" as string]: s.color }}>
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={series.map((s) => s.label).join(", ")} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="ga-chart__grid" />
            <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="ga-chart__axis">
              {format(t)}
            </text>
          </g>
        ))}
        {days.map((d, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text key={d} x={x(i)} y={height - 8} textAnchor="middle" className="ga-chart__axis">
              {dayLabel(d)}
            </text>
          ) : null,
        )}
        {series.map((s) => (
          <polyline
            key={s.label}
            fill="none"
            stroke={s.color}
            strokeWidth={s.dashed ? 1.5 : 2.5}
            strokeDasharray={s.dashed ? "5 4" : undefined}
            strokeLinejoin="round"
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          />
        ))}
        {hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} className="ga-chart__cursor" />
            {series.map((s) =>
              s.values[hover] !== undefined ? <circle key={s.label} cx={x(hover)} cy={y(s.values[hover])} r={4} fill={s.color} /> : null,
            )}
          </>
        )}
        {days.map((d, i) => (
          <rect
            key={d}
            x={x(i) - innerW / n / 2}
            y={pad.top}
            width={innerW / n}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      {hover !== null && (
        <div className="ga-chart__tip" style={{ left: `${(x(hover) / width) * 100}%` }}>
          <strong>{dayLabel(days[hover])}</strong>
          {series.map((s) => (
            <span key={s.label} style={{ ["--c" as string]: s.color }}>
              {s.label}: <b>{format(s.values[hover] ?? 0)}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ barras empilhadas por dia

export function StackedBars({
  days,
  stacks,
  format,
}: {
  days: string[];
  stacks: Array<{ label: string; color: string; values: number[] }>;
  format: (v: number) => string;
}) {
  const totals = days.map((_, i) => stacks.reduce((acc, s) => acc + (s.values[i] ?? 0), 0));
  const max = Math.max(1, ...totals);
  return (
    <div className="ga-bars">
      <div className="ga-chart__legend">
        {stacks.map((s) => (
          <span key={s.label} style={{ ["--c" as string]: s.color }}>
            {s.label}
          </span>
        ))}
      </div>
      <div className="ga-bars__plot">
        {days.map((d, i) => (
          <div key={d} className="ga-bars__col" title={`${dayLabel(d)}: ${stacks.map((s) => `${s.label} ${format(s.values[i] ?? 0)}`).join(" · ")}`}>
            {stacks.map((s) => (
              <i key={s.label} style={{ height: `${((s.values[i] ?? 0) / max) * 100}%`, background: s.color }} />
            ))}
          </div>
        ))}
      </div>
      {days.length > 0 && (
        <div className="ga-bars__axis">
          <span>{dayLabel(days[0])}</span>
          <span>{dayLabel(days[days.length - 1])}</span>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ lista com barra (cartões do Resumo)

export function BarList({
  title,
  metricLabel,
  rows,
  format,
  empty = "Sem dados no período.",
  footer,
}: {
  title: string;
  metricLabel: string;
  rows: Array<{ key: string; label: ReactNode; value: number }>;
  format: (v: number) => string;
  empty?: string;
  footer?: ReactNode;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="ga-card">
      <header className="ga-card__head">
        <h3>{title}</h3>
        <span>{metricLabel}</span>
      </header>
      {rows.length === 0 ? (
        <p className="ga-empty">{empty}</p>
      ) : (
        <ul className="ga-barlist">
          {rows.map((r) => (
            <li key={r.key}>
              <span className="ga-barlist__label">{r.label}</span>
              <span className="ga-barlist__value">{format(r.value)}</span>
              <span className="ga-barlist__bar" style={{ width: `${(r.value / max) * 100}%` }} />
            </li>
          ))}
        </ul>
      )}
      {footer && <footer className="ga-card__foot">{footer}</footer>}
    </section>
  );
}

// ------------------------------------------------------------------ tabela de relatório ordenável

export interface Column<T> {
  key: string;
  label: string;
  /** Valor para ordenar (e para a barra, se `bar`) */
  value: (row: T) => number | string;
  render?: (row: T) => ReactNode;
  numeric?: boolean;
  title?: string;
}

export function ReportTable<T>({
  rows,
  columns,
  initialSort,
  rowKey,
  limit = 50,
  empty = "Sem dados no período.",
  totals,
}: {
  rows: T[];
  columns: Column<T>[];
  initialSort: string;
  rowKey: (row: T) => string;
  limit?: number;
  empty?: string;
  totals?: Record<string, ReactNode>;
}) {
  const [sort, setSort] = useState({ key: initialSort, desc: true });
  const [showAll, setShowAll] = useState(false);
  const captionId = useId();
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key) ?? columns[0];
    return [...rows].sort((a, b) => {
      const va = col.value(a);
      const vb = col.value(b);
      const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "pt-BR");
      return sort.desc ? -cmp : cmp;
    });
  }, [rows, columns, sort]);
  const visible = showAll ? sorted : sorted.slice(0, limit);

  return (
    <div className="table-wrap">
      <table className="table ga-table" aria-describedby={captionId}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.numeric ? "num" : undefined} title={c.title} aria-sort={sort.key === c.key ? (sort.desc ? "descending" : "ascending") : undefined}>
                <button
                  type="button"
                  className="ga-sort"
                  onClick={() => setSort((s) => ({ key: c.key, desc: s.key === c.key ? !s.desc : c.numeric !== false }))}
                >
                  {c.label}
                  {sort.key === c.key ? (sort.desc ? " ↓" : " ↑") : ""}
                </button>
              </th>
            ))}
          </tr>
          {totals && rows.length > 0 && (
            <tr className="ga-table__totals">
              {columns.map((c, i) => (
                <td key={c.key} className={c.numeric ? "num" : undefined}>
                  {totals[c.key] ?? (i === 0 ? "Total" : "")}
                </td>
              ))}
            </tr>
          )}
        </thead>
        <tbody>
          {visible.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="ga-empty">
                {empty}
              </td>
            </tr>
          )}
          {visible.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => (
                <td key={c.key} className={c.numeric ? "num" : undefined}>
                  {c.render ? c.render(row) : String(c.value(row))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p id={captionId} className="ga-table__foot">
        {rows.length > limit && (
          <button type="button" className="btn btn--link" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Mostrar menos" : `Mostrar todas as ${rows.length} linhas`}
          </button>
        )}
      </p>
    </div>
  );
}
