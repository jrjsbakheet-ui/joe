export interface SourceBase {
  id: string;
  name: string;
  url: string;
  access: 'api' | 'open' | 'key' | 'paid';
  what: string;
  usedFor: string;
}

export interface SourceGroup {
  id: string;
  name: string;
  icon: string;
  sources: SourceBase[];
}

export interface SourcesPayload {
  groups: SourceGroup[];
  count: number;
  frameworks: { id: string; name: string; why: string; metrics: string[]; source: { name: string; url: string } }[];
}

export interface MacroIndicator {
  id: string;
  name: string;
  unit: string;
  value: number | null;
  year: number | null;
  display: string;
  estimated: boolean;
}

export interface MacroData {
  market: string;
  marketName: string;
  country: string;
  countryName: string;
  live: boolean;
  fetchedAt: string;
  note: string;
  indicators: MacroIndicator[];
  sources: { name: string; url: string }[];
}

export interface AdvisorReply {
  answer: string;
  engine: 'local' | 'ai';
  intent: string;
  framework: { id: string; name: string; why: string; steps: string[]; metrics: string[] };
  macro: { live: boolean; marketName: string; note: string; indicators: MacroIndicator[] };
  citations: { name: string; url: string }[];
  actions: string[];
  followUps: string[];
  notice: string | null;
}

export type Kind = 'book' | 'plan' | 'feasibility';
export type Depth = 'brief' | 'standard' | 'deep';

export interface Section {
  heading: string;
  body: string[];
  bullets?: string[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  kicker: string;
  summary: string;
  sections: Section[];
  callout: { label: string; text: string } | null;
}

export interface ProjectionYear {
  year: number;
  customers: number;
  revenue: number;
  ebitda: number;
  endCash: number;
}

export interface Financials {
  currency: string;
  capital: number;
  price: number;
  grossMarginPct: number;
  churnPct: number;
  cac: number;
  ltv: number;
  ltvCacRatio: number;
  paybackMonths: number;
  contribution: number;
  fixedMonthly: number;
  breakEvenUnits: number;
  breakEvenMonth: number | null;
  runwayMonths: number | null;
  market: { tam: number; sam: number; som: number; somSharePct: number };
  projections: ProjectionYear[];
  allocation: { label: string; pct: number; amount: number }[];
  scenarios: { name: string; factor: number; probability: number; note: string; year3Revenue: number; year3Ebitda: number }[];
  sensitivity: { priceMinus15Ebitda: number; note: string };
  year3: ProjectionYear | null;
  year5: ProjectionYear | null;
}

export interface Work {
  id: string;
  kind: Kind;
  kindName: string;
  title: string;
  subtitle: string;
  topic: string;
  createdAt: string;
  engine: 'local' | 'ai';
  persona: { id: string; name: string; title: string; tagline: string; voice: string };
  sector: { id: string; name: string; icon: string };
  market: { id: string; name: string; note: string };
  depth: Depth;
  principles: string[];
  executiveSummary: string[];
  chapters: Chapter[];
  financials: Financials;
  actionPlan: { phase: string; focus: string; deliverables: string[] }[];
  risks: { risk: string; impact: string; signal: string; mitigation: string }[];
  kpis: { name: string; target: string; owner: string; cadence: string }[];
  quotes: { text: string; author: string }[];
  wordCount: number;
  meta: { seed: string; generatedAt: string; note: string; provider?: string; model?: string };
}

export interface Persona {
  id: string;
  name: string;
  title: string;
  tagline: string;
  voice: string;
  principles: string[];
  lexicon: string[];
}

export interface Sector {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  unit: string;
  segments: string[];
  kpis: string[];
}

export interface Market {
  id: string;
  name: string;
  currency: string;
  factor: number;
  note: string;
}

export interface Catalog {
  personas: Persona[];
  markets: Market[];
  sectors: Sector[];
  currencies: { code: string; name: string; symbol: string }[];
  kinds: { id: Kind; name: string; icon: string; desc: string }[];
  combinations: number;
  ai: { configured: boolean; model: string | null };
}

export interface GenerateParams {
  kind: Kind;
  topic: string;
  sectorId: string;
  marketId: string;
  personaId: string;
  depth: Depth;
  capital: number;
  currency: string;
  useAI: boolean;
}
