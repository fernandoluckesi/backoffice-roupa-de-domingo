import { NavLink, Outlet, useLocation } from "react-router-dom";
import { PRESETS, useRange, type PresetKey } from "./useRange";
import { formatDate } from "@/utils/format";

const REPORTS = [
  { group: "", items: [{ to: "/analytics", label: "Resumo", end: true }, { to: "/analytics/realtime", label: "Tempo real" }] },
  { group: "Ciclo de vida", items: [
    { to: "/analytics/acquisition", label: "Aquisição" },
    { to: "/analytics/engagement", label: "Engajamento" },
    { to: "/analytics/paths", label: "Caminhos" },
    { to: "/analytics/monetization", label: "Monetização" },
  ] },
  { group: "Usuário", items: [{ to: "/analytics/users", label: "Local e tecnologia" }] },
];

/** Área "Análise" no formato do Google Analytics: menu de relatórios + período no topo. */
export function AnalyticsLayout() {
  const { preset, range, setPreset, setCustom, query } = useRange();
  const { pathname } = useLocation();
  const realtime = pathname.endsWith("/realtime");

  return (
    <div className="ga">
      <aside className="ga-nav" aria-label="Relatórios">
        <span className="ga-nav__title">Relatórios</span>
        {REPORTS.map((section) => (
          <div key={section.group || "top"} className="ga-nav__group">
            {section.group && <span className="ga-nav__group-title">{section.group}</span>}
            {section.items.map((item) => (
              <NavLink
                key={item.to}
                to={`${item.to}${query}`}
                end={"end" in item ? item.end : false}
                className={({ isActive }) => `ga-nav__link ${isActive ? "is-active" : ""}`}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </aside>

      <div className="ga-main">
        {!realtime && (
          <div className="ga-range">
            <select
              className="input ga-range__preset"
              aria-label="Período"
              value={preset}
              onChange={(e) => setPreset(e.target.value as PresetKey)}
            >
              {PRESETS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
            {preset === "custom" ? (
              <>
                <input className="input" type="date" aria-label="De" value={range.from} max={range.to} onChange={(e) => e.target.value && setCustom(e.target.value, range.to)} />
                <input className="input" type="date" aria-label="Até" value={range.to} min={range.from} onChange={(e) => e.target.value && setCustom(range.from, e.target.value)} />
              </>
            ) : (
              <span className="ga-range__dates">
                {formatDate(`${range.from}T12:00:00`)} – {formatDate(`${range.to}T12:00:00`)}
              </span>
            )}
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}
