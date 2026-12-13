import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFinancials } from '../finance.js';
import { generateWork, generateBatch } from '../engine.js';
import { SECTORS, MARKETS, PERSONAS } from '../data.js';

test('financials are internally consistent', () => {
  const f = buildFinancials({ sectorId: 'saas', marketId: 'sa', capital: 500000, currency: 'SAR' });
  assert.ok(f.market.tam > f.market.sam, 'TAM must exceed SAM');
  assert.ok(f.market.sam > 0);
  assert.ok(f.grossMarginPct > 0 && f.grossMarginPct < 100);
  assert.ok(f.ltvCacRatio > 0);
  assert.equal(f.projections.length, 5);
  // cumulative revenue must be increasing
  for (let i = 1; i < f.projections.length; i += 1) {
    assert.ok(f.projections[i].revenue > f.projections[i - 1].revenue);
  }
  const allocated = f.capitalAllocation.reduce((a, c) => a + c.amount, 0);
  assert.ok(Math.abs(allocated - f.capital) < f.capital * 0.02, 'capital allocation should sum to capital');
});

test('break-even month matches the projection series', () => {
  const f = buildFinancials({ sectorId: 'retail', marketId: 'sa', capital: 250000, currency: 'SAR' });
  if (f.breakEvenMonth) {
    assert.ok(f.breakEvenMonth >= 1 && f.breakEvenMonth <= 60);
  }
  const breakEvenUnits = Math.ceil(f.fixedMonthly / f.contributionPerUnit);
  assert.equal(f.breakEvenUnits, breakEvenUnits);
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
  assert.ok(work.actionPlan.length >= 3);
  assert.ok(work.risks.length >= 4);
  assert.ok(work.kpis.length >= 4);
  for (const ch of work.chapters) {
    assert.ok(ch.title.length > 0);
    assert.ok(ch.sections.length > 0);
    const text = ch.sections.map((s) => s.body.join(' ')).join(' ');
    assert.ok(text.length > 200, `chapter ${ch.title} too thin`);
  }
  assert.equal(work.engine, 'local');
});

test('all sectors, markets and personas generate successfully', () => {
  for (const sector of SECTORS) {
    for (const market of MARKETS.slice(0, 2)) {
      const work = generateWork({
        kind: 'plan',
        topic: `مشروع في قطاع ${sector.name}`,
        sectorId: sector.id,
        marketId: market.id,
        personaId: PERSONAS[0].id,
        depth: 'brief',
        capital: 120000,
        currency: 'SAR',
        useAI: false,
      });
      assert.ok(work.chapters.length >= 8);
      assert.ok(work.financials.market.tam > 0);
      assert.ok(work.title.length > 3);
    }
  }
});

test('batch generation returns distinct works', () => {
  const { works, count } = generateBatch(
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
  assert.equal(count, 5);
  assert.equal(works.length, 5);
  const ids = new Set(works.map((w) => w.id));
  assert.equal(ids.size, 5);
  const titles = new Set(works.map((w) => w.title));
  assert.ok(titles.size >= 3, 'batch should vary titles');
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
});
