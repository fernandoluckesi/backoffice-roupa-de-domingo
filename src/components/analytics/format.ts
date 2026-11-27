/** Rótulos e formatos dos relatórios de análise (mesmos nomes do Google Analytics em português). */

export const CHANNEL_LABELS: Record<string, string> = {
  qrcode: "QR Code",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  x: "X (Twitter)",
  threads: "Threads",
  pinterest: "Pinterest",
  linkedin: "LinkedIn",
  kwai: "Kwai",
  google: "Google (busca)",
  bing: "Bing (busca)",
  email: "E-mail",
  outro_site: "Outros sites",
  campanha: "Outra campanha",
  direto: "Direto",
  sem_registro: "Sem visita registrada",
};

export const SOCIAL = new Set(["instagram", "facebook", "tiktok", "whatsapp", "youtube", "x", "threads", "pinterest", "linkedin", "kwai"]);

export const PLACEMENT_LABELS: Record<string, string> = {
  costas: "Costas da camiseta",
  "sem-local": "QR sem local (/segredo)",
  etiqueta: "Etiqueta",
  embalagem: "Embalagem",
  adesivo: "Adesivo",
};

export const DEVICE_LABELS: Record<string, string> = { mobile: "Celular", desktop: "Computador", tablet: "Tablet" };

export const EVENT_LABELS: Record<string, string> = {
  view_item: "Produto visto",
  add_to_cart: "Adicionou ao carrinho",
  begin_checkout: "Iniciou o checkout",
  order_created: "Pedido fechado",
  search: "Busca no site",
};

const COUNTRY_NAMES = new Intl.DisplayNames(["pt-BR"], { type: "region" });
const LANGUAGE_NAMES = new Intl.DisplayNames(["pt-BR"], { type: "language" });

export const channelLabel = (c: string) => CHANNEL_LABELS[c] ?? c;
export const deviceLabel = (d: string) => DEVICE_LABELS[d] ?? d;
export const placementLabel = (p: string) => PLACEMENT_LABELS[p] ?? p;

export function countryLabel(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return code;
  try {
    return COUNTRY_NAMES.of(code) ?? code;
  } catch {
    return code;
  }
}

/** "SP · BR" -> "SP · Brasil" */
export function placeLabel(value: string) {
  return value.replace(/ · ([A-Z]{2})$/, (_m, code: string) => ` · ${countryLabel(code)}`);
}

export function languageLabel(code: string) {
  try {
    return LANGUAGE_NAMES.of(code) ?? code;
  } catch {
    return code;
  }
}

const intFmt = new Intl.NumberFormat("pt-BR");
const decFmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const pctFmt = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const fmtInt = (v: number) => intFmt.format(Math.round(v));
export const fmtDec = (v: number) => decFmt.format(v);
export const fmtPct = (v: number) => pctFmt.format(v);
export const fmtMoney = (cents: number) => brl.format(cents / 100);

/** Segundos -> "1 min 05 s" (como o Google Analytics) */
export function fmtDuration(seconds: number) {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${String(s % 60).padStart(2, "0")} s`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
}

/** Variação contra o período anterior; null quando não dá para comparar. */
export function delta(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}

const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });
export function dayLabel(day: string) {
  return shortDate.format(new Date(`${day}T12:00:00`)).replace(".", "");
}
