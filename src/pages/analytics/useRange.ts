import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { localDateInputValue } from "@/utils/format";

export const PRESETS = [
  { key: "today", label: "Hoje" },
  { key: "yesterday", label: "Ontem" },
  { key: "7d", label: "Últimos 7 dias" },
  { key: "28d", label: "Últimos 28 dias" },
  { key: "90d", label: "Últimos 90 dias" },
  { key: "month", label: "Este mês" },
  { key: "lastMonth", label: "Mês passado" },
  { key: "custom", label: "Personalizado" },
] as const;
export type PresetKey = (typeof PRESETS)[number]["key"];

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function presetRange(key: PresetKey): { from: string; to: string } {
  const now = new Date();
  switch (key) {
    case "today":
      return { from: localDateInputValue(0), to: localDateInputValue(0) };
    case "yesterday":
      return { from: localDateInputValue(-1), to: localDateInputValue(-1) };
    case "7d":
      return { from: localDateInputValue(-6), to: localDateInputValue(0) };
    case "90d":
      return { from: localDateInputValue(-89), to: localDateInputValue(0) };
    case "month":
      return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: localDateInputValue(0) };
    case "lastMonth":
      return {
        from: ymd(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        to: ymd(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    default:
      return { from: localDateInputValue(-27), to: localDateInputValue(0) };
  }
}

/** Período dos relatórios, guardado na URL (?periodo=28d ou ?de=...&ate=...). */
export function useRange() {
  const [params, setParams] = useSearchParams();
  const preset = (params.get("periodo") as PresetKey | null) ?? (params.get("de") ? "custom" : "28d");

  const range = useMemo(() => {
    if (preset === "custom") {
      const fallback = presetRange("28d");
      return { from: params.get("de") ?? fallback.from, to: params.get("ate") ?? fallback.to };
    }
    return presetRange(preset);
  }, [preset, params]);

  const setPreset = (key: PresetKey) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key === "custom") {
        next.set("de", range.from);
        next.set("ate", range.to);
        next.delete("periodo");
      } else {
        next.set("periodo", key);
        next.delete("de");
        next.delete("ate");
      }
      return next;
    });

  const setCustom = (from: string, to: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("periodo");
      next.set("de", from);
      next.set("ate", to);
      return next;
    });

  /** Query string do período, para os links entre relatórios manterem a escolha */
  const query = preset === "custom" ? `?de=${range.from}&ate=${range.to}` : preset === "28d" ? "" : `?periodo=${preset}`;

  return { preset, range, setPreset, setCustom, query };
}
