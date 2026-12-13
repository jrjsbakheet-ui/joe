import type { AdvisorReply, Catalog, Financials, GenerateParams, MacroData, SourcesPayload, Work } from '../types';

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `فشل الطلب (${res.status})`);
  }
  return data as T;
}

export function fetchCatalog() {
  return jsonFetch<Catalog>('/api/catalog');
}

export function fetchHealth() {
  return jsonFetch<{ ok: boolean; engine: string; ai: { configured: boolean; model: string | null } }>('/api/health');
}

export function fetchFinancials(params: Pick<GenerateParams, 'sectorId' | 'marketId' | 'capital' | 'currency'>) {
  const query = new URLSearchParams({
    sectorId: params.sectorId,
    marketId: params.marketId,
    capital: String(params.capital),
    currency: params.currency,
  });
  return jsonFetch<Financials>(`/api/financials?${query.toString()}`);
}

export function generateWork(params: GenerateParams) {
  return jsonFetch<{ work: Work; engine: 'local' | 'ai'; notice: string | null }>('/api/generate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function generateBatchWorks(params: GenerateParams, count: number) {
  return jsonFetch<{ works: Work[]; count: number; engine: string }>('/api/batch', {
    method: 'POST',
    body: JSON.stringify({ ...params, count }),
  });
}

export function fetchSources() {
  return jsonFetch<SourcesPayload>('/api/sources');
}

export function fetchMacro(marketId: string, refresh = false) {
  const query = new URLSearchParams({ market: marketId });
  if (refresh) query.set('refresh', '1');
  return jsonFetch<MacroData>(`/api/research/macro?${query.toString()}`);
}

export function askAdvisor(body: {
  message: string;
  marketId: string;
  sectorId?: string;
  capital?: number;
  currency: string;
  history: { role: 'user' | 'assistant'; content: string }[];
}) {
  return jsonFetch<AdvisorReply>('/api/advisor', { method: 'POST', body: JSON.stringify(body) });
}
