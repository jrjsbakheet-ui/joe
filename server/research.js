// بحث حقيقي في مصادر خارجية: البنك الدولي (واجهة JSON مجانية بلا مفتاح) + كاش + بديل تقديري موسوم.
import { MARKET_COUNTRY, MACRO_INDICATORS } from './sources.js';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map();

// تقديرات احتياطية تُستخدم فقط عند تعذّر الوصول للمصدر، وتُوسم بوضوح أنها ليست بيانات حية.
const FALLBACK = {
  SAU: { gdp: 1_108_000_000_000, gdpPerCapita: 31_800, population: 36_900_000, inflation: 2.3, unemployment: 3.5, capitalFormation: 27 },
  ARE: { gdp: 514_000_000_000, gdpPerCapita: 50_600, population: 10_500_000, inflation: 2.0, unemployment: 2.7, capitalFormation: 24 },
  EGY: { gdp: 396_000_000_000, gdpPerCapita: 3_700, population: 114_500_000, inflation: 25.7, unemployment: 6.9, capitalFormation: 15 },
  MAR: { gdp: 152_000_000_000, gdpPerCapita: 3_900, population: 37_800_000, inflation: 2.4, unemployment: 13.0, capitalFormation: 30 },
  WLD: { gdp: 105_000_000_000_000, gdpPerCapita: 13_100, population: 8_100_000_000, inflation: 3.5, unemployment: 5.1, capitalFormation: 26 },
};

const FALLBACK_BY_INDICATOR = {
  'NY.GDP.MKTP.CD': 'gdp',
  'NY.GDP.PCAP.CD': 'gdpPerCapita',
  'SP.POP.TOTL': 'population',
  'FP.CPI.TOTL.ZG': 'inflation',
  'SL.UEM.TOTL.ZS': 'unemployment',
  'NE.GDI.TOTL.ZS': 'capitalFormation',
};

function marketInfo(marketId) {
  return MARKET_COUNTRY[marketId] ?? MARKET_COUNTRY.global;
}

function formatIndicator(id, value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  if (id === 'NY.GDP.MKTP.CD' || id === 'NE.GDI.TOTL.ZS') {
    if (id === 'NY.GDP.MKTP.CD') {
      if (Math.abs(n) >= 1e12) return `${(n / 1e12).toFixed(2)} تريليون دولار`;
      return `${(n / 1e9).toFixed(0)} مليار دولار`;
    }
    return `${n.toFixed(1)}%`;
  }
  if (id === 'SP.POP.TOTL') return `${(n / 1e6).toFixed(1)} مليون نسمة`;
  if (id === 'NY.GDP.PCAP.CD') return `${Math.round(n).toLocaleString('en-US')} دولار`;
  return `${n.toFixed(1)}%`;
}

async function fetchIndicator(countryCode, indicator) {
  const url = `https://api.worldbank.org/v2/country/${countryCode}/indicator/${indicator.id}?format=json&per_page=8&date=2016:2026`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const payload = await res.json();
    const rows = Array.isArray(payload) ? payload[1] : null;
    if (!Array.isArray(rows)) return null;
    const valid = rows
      .filter((r) => r && r.value !== null && r.value !== undefined)
      .sort((a, b) => Number(b.date) - Number(a.date));
    if (!valid.length) return null;
    const latest = valid[0];
    return {
      id: indicator.id,
      name: indicator.name,
      unit: indicator.unit,
      value: Number(latest.value),
      year: Number(latest.date),
      display: formatIndicator(indicator.id, latest.value),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function fallbackIndicators(countryCode) {
  const base = FALLBACK[countryCode] ?? FALLBACK.WLD;
  return MACRO_INDICATORS.map((ind) => {
    const value = base[FALLBACK_BY_INDICATOR[ind.id]] ?? null;
    return {
      id: ind.id,
      name: ind.name,
      unit: ind.unit,
      value,
      year: null,
      display: formatIndicator(ind.id, value),
      estimated: true,
    };
  });
}

export async function fetchMacro(marketId = 'sa', { refresh = false } = {}) {
  const info = marketInfo(marketId);
  const key = info.code;
  const cached = cache.get(key);
  if (!refresh && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const results = await Promise.all(MACRO_INDICATORS.map((ind) => fetchIndicator(info.code, ind)));
  const liveOnes = results.filter(Boolean);

  if (liveOnes.length === 0) {
    const data = {
      market: marketId,
      marketName: info.name,
      country: info.code,
      countryName: info.name,
      live: false,
      fetchedAt: new Date().toISOString(),
      note: 'تعذّر الوصول إلى واجهة البنك الدولي من الخادم الآن؛ الأرقام المعروضة تقديرات مرجعية موسومة، وليست بيانات حية.',
      indicators: fallbackIndicators(info.code),
      sources: [
        { name: 'البنك الدولي — البيانات المفتوحة', url: `https://data.worldbank.org/country/${info.code.toLowerCase()}` },
        { name: 'صندوق النقد الدولي — WEO', url: 'https://www.imf.org/en/Publications/WEO' },
      ],
    };
    cache.set(key, { at: Date.now(), data });
    return data;
  }

  const byId = new Map(liveOnes.map((r) => [r.id, r]));
  const indicators = MACRO_INDICATORS.map((ind) => {
    const hit = byId.get(ind.id);
    if (hit) return { ...hit, estimated: false };
    const fb = fallbackIndicators(info.code).find((f) => f.id === ind.id);
    return fb;
  });

  const data = {
    market: marketId,
    marketName: info.name,
    country: info.code,
    countryName: info.name,
    live: true,
    fetchedAt: new Date().toISOString(),
    note: `بيانات حية من واجهة البنك الدولي المفتوحة (${liveOnes.length}/${MACRO_INDICATORS.length} مؤشرًا متاحًا).`,
    indicators,
    sources: [
      { name: 'البنك الدولي — البيانات المفتوحة', url: `https://data.worldbank.org/country/${info.code.toLowerCase()}` },
      { name: 'البنك الدولي — مؤشرات التنمية العالمية', url: 'https://databank.worldbank.org/source/world-development-indicators' },
    ],
  };
  cache.set(key, { at: Date.now(), data });
  return data;
}

export function macroSummary(macro) {
  if (!macro) return '';
  const parts = macro.indicators
    .filter((i) => i.value !== null && i.value !== undefined && !i.estimated)
    .slice(0, 4)
    .map((i) => `${i.name} ${i.display}${i.year ? ` (${i.year})` : ''}`);
  return parts.join(' · ');
}
