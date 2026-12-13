// محرّك مالي حقيقي: يحوّل مدخلات المستخدم إلى نموذج اقتصادي محسوب (سوق، وحدة، تعادل، توقعات 5 سنوات).

const FX_FROM_SAR = { SAR: 1, AED: 0.98, EGP: 13, MAD: 2.7, USD: 0.267, EUR: 0.245 };
const USD_TO_LOCAL = { SAR: 3.75, AED: 3.67, EGP: 48, MAD: 10, USD: 1, EUR: 0.92 };

function safeNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function buildFinancials({ sector, market, capital, currency = 'SAR', priceOverride, seed = 1 }) {
  const cur = FX_FROM_SAR[currency] ? currency : 'SAR';
  const fx = FX_FROM_SAR[cur];
  const capitalLocal = safeNumber(capital, 500000);
  const capitalSar = capitalLocal / fx;

  const price = Math.max(1, Math.round((priceOverride || sector.price) * (0.92 + (seed % 7) * 0.03)));
  const grossMargin = sector.marginPct;
  const variableCost = 1 - grossMargin;
  const churn = sector.churnMonthly;
  const cac = Math.round(price * grossMargin * sector.cacMonths);
  const contribution = price * grossMargin;
  const fixedMonthly = Math.round(capitalSar * 0.14);

  const tam = sector.tamB * 1e9 * USD_TO_LOCAL[cur] * market.factor;
  const sam = tam * 0.17;
  const somShare = 0.004 + (seed % 5) * 0.0012;
  const som = sam * somShare;

  const breakEvenUnits = Math.max(1, Math.ceil(Math.round(fixedMonthly * fx) / Math.max(1, Math.round(contribution * fx))));

  // محاكاة شهرية لخمس سنوات: عملاء نشطون، إيراد، هامش، نقد.
  let active = 0;
  let cash = capitalLocal;
  let monthlyNew = Math.max(2, Math.round((capitalSar * 0.055) / Math.max(1, cac)));
  let growth = 0.055;
  const monthly = [];
  const yearAgg = [];

  for (let m = 1; m <= 60; m += 1) {
    active = Math.max(0, active * (1 - churn) + monthlyNew);
    const revenue = active * price * fx;
    const cogs = revenue * variableCost;
    const opex = fixedMonthly * fx + monthlyNew * cac * fx;
    const ebitda = revenue - cogs - opex;
    cash += ebitda;
    monthly.push({ month: m, active: Math.round(active), revenue, ebitda, cash });

    if (m % 12 === 0) {
      const slice = monthly.slice(m - 12, m);
      const year = m / 12;
      yearAgg.push({
        year,
        customers: Math.round(active),
        revenue: Math.round(slice.reduce((a, x) => a + x.revenue, 0)),
        ebitda: Math.round(slice.reduce((a, x) => a + x.ebitda, 0)),
        endCash: Math.round(cash),
      });
      growth = Math.max(0.012, growth * 0.86);
    }
    monthlyNew *= 1 + growth;
  }

  const firstProfitMonth = monthly.find((x) => x.ebitda > 0)?.month ?? null;
  const cashOutMonth = monthly.find((x) => x.cash < 0)?.month ?? null;
  const year3 = yearAgg[2];
  const year5 = yearAgg[4];

  const allocation = [
    { label: 'المنتج والتقنية', pct: 0.32 },
    { label: 'النمو والاستحواذ على العملاء', pct: 0.28 },
    { label: 'العمليات والفريق', pct: 0.22 },
    { label: 'الامتثال والقانوني', pct: 0.06 },
    { label: 'احتياطي طوارئ (6 أشهر)', pct: 0.12 },
  ].map((a) => ({ ...a, amount: Math.round(capitalLocal * a.pct) }));

  const scenarios = [
    {
      name: 'متحفظ',
      factor: 0.55,
      probability: 0.3,
      note: 'تأخر التبنّي 6 أشهر ومعدل تسرّب أعلى بـ 40%.',
    },
    {
      name: 'أساسي',
      factor: 1,
      probability: 0.5,
      note: 'تنفيذ الخطة كما هي دون مفاجآت تشغيلية.',
    },
    {
      name: 'متسارع',
      factor: 1.75,
      probability: 0.2,
      note: 'قناة استحواذ واحدة تعمل بقوة مضاعفة وتوسّع مبكر لسوق ثانٍ.',
    },
  ].map((s) => ({
    ...s,
    year3Revenue: Math.round((year3?.revenue ?? 0) * s.factor),
    year3Ebitda: Math.round((year3?.ebitda ?? 0) * s.factor),
  }));

  const priceShock = Math.round((year3?.ebitda ?? 0) - (year3?.revenue ?? 0) * 0.15 * grossMargin);

  return {
    currency: cur,
    capital: Math.round(capitalLocal),
    price: Math.max(0.01, Math.round(price * fx * 100) / 100),
    grossMarginPct: Math.round(grossMargin * 100),
    churnPct: Math.round(churn * 1000) / 10,
    cac: Math.round(cac * fx),
    ltv: Math.round((price * grossMargin) / churn * fx),
    ltvCacRatio: Math.round(((price * grossMargin) / churn / Math.max(1, cac)) * 10) / 10,
    paybackMonths: Math.round(sector.cacMonths * 10) / 10,
    contribution: Math.round(contribution * fx * 100) / 100,
    fixedMonthly: Math.round(fixedMonthly * fx),
    breakEvenUnits,
    breakEvenMonth: firstProfitMonth,
    runwayMonths: cashOutMonth,
    market: {
      tam: Math.round(tam),
      sam: Math.round(sam),
      som: Math.round(som),
      somSharePct: Math.round(somShare * 1000) / 10,
    },
    projections: yearAgg,
    allocation,
    scenarios,
    sensitivity: {
      priceMinus15Ebitda: priceShock,
      note: 'تخفيض السعر 15% دون تغيير التكلفة المتغيرة يمحو هذا القدر من أرباح السنة الثالثة.',
    },
    year3: year3 || null,
    year5: year5 || null,
  };
}

export function formatMoney(value, currency = 'SAR') {
  const symbols = { SAR: 'ر.س', AED: 'د.إ', EGP: 'ج.م', MAD: 'د.م', USD: '$', EUR: '€' };
  const abs = Math.abs(value);
  const fmt = (n, suffix) => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n)} ${suffix}`;
  const symbol = symbols[currency] || currency;
  if (abs >= 1e9) return fmt(value / 1e9, `مليار ${symbol}`);
  if (abs >= 1e6) return fmt(value / 1e6, `مليون ${symbol}`);
  if (abs >= 1e3) return fmt(value / 1e3, `ألف ${symbol}`);
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} ${symbol}`;
}
