import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFinancials } from '../finance.js';
import { generateWork, generateBatch, estimateCombinations } from '../engine.js';
import { SECTORS, MARKETS, PERSONAS } from '../data.js';

const sector = (id) => SECTORS.find((s) => s.id === id) ?? SECTORS[0];
const market = (id) => MARKETS.find((m) => m.id === id) ?? MARKETS[0];

test('financials are internally consistent', () => {
  const f = buildFinancials({ sector: sector('saas'), market: market('sa'), capital: 500000, currency: 'SAR' });
  assert.ok(f.market.tam > f.market.sam, 'TAM must exceed SAM');
  assert.ok(f.market.sam > 0);
  assert.ok(f.grossMarginPct > 0 && f.grossMarginPct < 100);
  assert.ok(f.ltvCacRatio > 0);
  assert.equal(f.projections.length, 5);
  for (let i = 1; i < f.projections.length; i += 1) {
    assert.ok(f.projections[i].revenue > f.projections[i - 1].revenue, 'revenue must grow year over year');
  }
  const allocated = f.allocation.reduce((a, c) => a + c.amount, 0);
  assert.ok(Math.abs(allocated - f.capital) < f.capital * 0.02, 'capital allocation should sum to capital');
  assert.equal(f.scenarios.length, 3);
  assert.ok(f.sensitivity.note.length > 10);
});

test('break-even units are derived from fixed cost and contribution', () => {
  const f = buildFinancials({ sector: sector('retail'), market: market('sa'), capital: 250000, currency: 'SAR' });
  const expected = Math.max(1, Math.ceil(f.fixedMonthly / f.contribution));
  assert.ok(Math.abs(f.breakEvenUnits - expected) <= 1, `break-even ${f.breakEvenUnits} vs ${expected}`);
  if (f.breakEvenMonth !== null) {
    assert.ok(f.breakEvenMonth >= 1 && f.breakEvenMonth <= 60);
  }
});

test('currency conversion keeps the same business in different units', () => {
  const sar = buildFinancials({ sector: sector('food'), market: market('sa'), capital: 300000, currency: 'SAR' });
  const usd = buildFinancials({ sector: sector('food'), market: market('sa'), capital: 300000, currency: 'USD' });
  assert.equal(usd.currency, 'USD');
  assert.equal(sar.currency, 'SAR');
  assert.ok(sar.price > usd.price, 'SAR price should be larger than USD price for the same product');
  const impliedFx = sar.price / usd.price;
  assert.ok(impliedFx > 3 && impliedFx < 5, `implied FX should track SAR/USD (got ${impliedFx.toFixed(2)})`);
  assert.ok(Number.isFinite(usd.breakEvenUnits) && usd.breakEvenUnits >= 1);
});

test('generated book has chapters, sections and real content', () => {
  const work = generateWork({
    kind: 'book',
    topic: 'مقهى مختص في الرياض',
    sectorId: 'food',
    marketId: 'sa',
    personaId: 'musk',
    depth: 'standard',
    capital: 300000,
    currency: 'SAR',
    useAI: false,
  });
  assert.ok(work.title.includes('مقهى') || work.topic.includes('مقهى'));
  assert.ok(work.chapters.length >= 8);
  assert.ok(work.wordCount > 1500, `expected substantial content, got ${work.wordCount}`);
  assert.ok(work.executiveSummary.length >= 2);
  assert.ok(work.principles.length >= 3);
  assert.ok(work.actionPlan.length >= 3);
  assert.ok(work.risks.length >= 4);
  assert.ok(work.kpis.length >= 4);
  for (const ch of work.chapters) {
    assert.ok(ch.title.length > 0);
    assert.ok(ch.sections.length > 0);
    const text = ch.sections.map((s) => (s.body || []).join(' ')).join(' ');
    assert.ok(text.length > 200, `chapter ${ch.title} too thin`);
  }
  assert.equal(work.engine, 'local');
  assert.ok(work.financials.market.tam > 0);
});

test('all sectors, markets and personas generate successfully', () => {
  for (const s of SECTORS) {
    for (const m of MARKETS.slice(0, 2)) {
      const work = generateWork({
        kind: 'plan',
        topic: `مشروع في قطاع ${s.name}`,
        sectorId: s.id,
        marketId: m.id,
        personaId: PERSONAS[0].id,
        depth: 'brief',
        capital: 120000,
        currency: 'SAR',
        useAI: false,
      });
      assert.ok(work.chapters.length >= 8);
      assert.ok(work.financials.market.tam > 0);
      assert.ok(work.title.length > 3);
      assert.ok(work.chapters.every((c) => c.sections.length >= 1));
    }
  }
});

test('batch generation returns distinct works', () => {
  const works = generateBatch(
    {
      kind: 'feasibility',
      topic: 'منصة توصيل أدوية',
      sectorId: 'health',
      marketId: 'ae',
      personaId: 'musk',
      depth: 'standard',
      capital: 800000,
      currency: 'AED',
      useAI: false,
    },
    5,
  );
  assert.ok(Array.isArray(works));
  assert.equal(works.length, 5);
  assert.equal(new Set(works.map((w) => w.id)).size, 5);
  assert.ok(new Set(works.map((w) => w.title)).size >= 3, 'batch should vary titles');
});

test('batch count is clamped to 25', () => {
  const works = generateBatch(
    { kind: 'book', topic: 'اختبار', sectorId: 'saas', marketId: 'sa', personaId: 'musk', depth: 'brief', capital: 100000, currency: 'SAR' },
    99,
  );
  assert.equal(works.length, 25);
});

test('kind changes the structure and labels', () => {
  const base = {
    topic: 'علامة عطور فاخرة',
    sectorId: 'retail',
    marketId: 'sa',
    personaId: 'buffett',
    depth: 'standard',
    capital: 400000,
    currency: 'SAR',
    useAI: false,
  };
  const book = generateWork({ ...base, kind: 'book' });
  const plan = generateWork({ ...base, kind: 'plan' });
  const feasibility = generateWork({ ...base, kind: 'feasibility' });
  assert.notEqual(book.title, plan.title);
  assert.notEqual(plan.title, feasibility.title);
  assert.notEqual(book.kindName, plan.kindName);
  assert.ok(estimateCombinations() >= 1_000_000);
});
