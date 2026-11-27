export interface Kpis {
  users: number;
  newUsers: number;
  sessions: number;
  pageviews: number;
  engagedSessions: number;
  engagementRate: number;
  bounceRate: number;
  avgEngagementSec: number;
  viewsPerSession: number;
  orders: number;
  sales: number;
  revenueCents: number;
  conversionRate: number;
}

export interface DailyPoint {
  day: string;
  users: number;
  newUsers: number;
  sessions: number;
  pageviews: number;
  engagedMs: number;
  sales: number;
  revenue: number;
}

export interface KeyUsers {
  key: string;
  users: number;
  sessions?: number;
}

export interface DimensionRow {
  key: string;
  users: number;
  sessions: number;
  engaged: number;
  engagedMs: number;
  sales: number;
  revenue: number;
  engagementRate: number;
  avgEngagementSec: number;
}

export interface Overview {
  range: { from: string; to: string };
  current: Kpis;
  previous: Kpis;
  daily: DailyPoint[];
  /** Mesmo número de dias, do período anterior (comparação) */
  previousDaily: DailyPoint[];
  pages: Array<{ path: string; title: string | null; views: number; users: number }>;
  channels: KeyUsers[];
  cities: DimensionRow[];
  devices: DimensionRow[];
}

export interface Realtime {
  activeUsers: number;
  perMinute: Array<{ users: number; views: number }>;
  pages: Array<{ path: string; title: string | null; views: number; users: number }>;
  channels: KeyUsers[];
  cities: KeyUsers[];
  devices: KeyUsers[];
  events: Array<{ name: string; count: number }>;
}

export interface FunnelRow {
  visits: number;
  visitors: number;
  orders: number;
  sales: number;
  revenueCents: number;
  conversionRate: number;
}

export interface Acquisition {
  range: { from: string; to: string; attributionDays: number };
  totals: FunnelRow;
  qrcode: FunnelRow & { placements: Array<FunnelRow & { placement: string }> };
  social: FunnelRow;
  channels: Array<FunnelRow & { channel: string; social: boolean; engagementRate: number; avgEngagementSec: number }>;
  campaigns: Array<FunnelRow & { channel: string; source: string; campaign: string | null }>;
  devices: Array<{ device: string; visits: number }>;
  daily: Array<{ day: string; visits: number; qr: number; social: number; sales: number; revenue: number }>;
}

export interface PagesReport {
  pages: Array<{ path: string; title: string | null; views: number; users: number; engagedMs: number; entries: number; exits: number; avgTimeSec: number; exitRate: number }>;
  landings: Array<{ path: string; sessions: number; users: number; engaged: number; engagedMs: number; orders: number; engagementRate: number; bounceRate: number; avgEngagementSec: number }>;
  searches: Array<{ term: string; searches: number; sessions: number }>;
  events: Array<{ name: string; count: number; sessions: number; valueCents: number }>;
}

export interface PathNode {
  path: string;
  sessions: number;
  children: PathNode[];
}

export interface PathsReport {
  start: string | null;
  sessions: number;
  totalSessions: number;
  tree: PathNode[];
  topJourneys: Array<{ path: string; sessions: number }>;
  pagesList: Array<{ path: string; sessions: number }>;
  truncated: boolean;
}

export type AudienceDimension = "country" | "region" | "city" | "userType" | "device" | "os" | "browser" | "screen" | "language";
export type Audience = Record<AudienceDimension, DimensionRow[]>;

export interface FunnelReport {
  steps: { sessions: number; viewed: number; carted: number; checkout: number; ordered: number; paid: number };
  revenueCents: number;
  byChannel: Array<{ channel: string; sessions: number; viewed: number; carted: number; checkout: number; ordered: number; paid: number; revenue: number }>;
  products: Array<{ slug: string; name: string; views: number; adds: number; quantity: number; revenueCents: number; cartRate: number; purchaseRate: number }>;
}
