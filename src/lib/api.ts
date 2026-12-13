import type { Catalog, Financials, GenerateParams, Work } from '../types';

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
