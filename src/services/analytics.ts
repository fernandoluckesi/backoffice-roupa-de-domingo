import { api } from "./http";
import type { Acquisition, Audience, FunnelReport, Overview, PagesReport, PathsReport, Realtime } from "@/types";

export interface RangeParams {
  from: string;
  to: string;
}

const get = async <T>(path: string, params?: object) => (await api.get<T>(`/admin/analytics/${path}`, { params })).data;

/** Relatórios da análise de acessos (dados coletados pela loja, sem Google Analytics). */
export const analyticsService = {
  overview: (range: RangeParams) => get<Overview>("overview", range),
  realtime: () => get<Realtime>("realtime"),
  acquisition: (range: RangeParams) => get<Acquisition>("summary", range),
  pages: (range: RangeParams, group: boolean) => get<PagesReport>("pages", { ...range, group: String(group) }),
  paths: (range: RangeParams, start: string, group: boolean) =>
    get<PathsReport>("paths", { ...range, start: start || undefined, group: String(group) }),
  audience: (range: RangeParams) => get<Audience>("audience", range),
  funnel: (range: RangeParams) => get<FunnelReport>("funnel", range),
};
