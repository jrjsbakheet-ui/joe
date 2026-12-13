import test from 'node:test';
import assert from 'node:assert/strict';
import { advise, detectIntent, pickFramework, FRAMEWORKS } from '../advisor.js';
import { allSources, SOURCE_GROUPS } from '../sources.js';

test('framework library is substantial and sourced', () => {
  assert.ok(FRAMEWORKS.length >= 8);
  for (const fw of FRAMEWORKS) {
    assert.ok(fw.name.length > 3);
    assert.ok(fw.steps.length === 5);
    assert.ok(fw.source.url.startsWith('https://'));
  }
});

test('intent detection separates problems from macro questions', () => {
  assert.equal(detectIntent('عندي مشكلة في تدفق الطلبات وتأخير التسليم'), 'problem');
  assert.equal(detectIntent('ما هو التضخم والناتج المحلي في السعودية؟'), 'macro');
});

test('framework selection matches the problem domain', () => {
  const fw = pickFramework('تكلفة التصنيع عالية جدًا والمادة الخام غالية');
  assert.equal(fw.id, 'first-principles');
  const cash = pickFramework('السيولة نقد تنفد والرواتب قريبة');
  assert.equal(cash.id, 'cash');
});

test('sources catalog covers the expected domains', () => {
  const all = allSources();
  assert.ok(all.length >= 20);
  assert.ok(SOURCE_GROUPS.some((g) => g.id === 'macro'));
  assert.ok(all.some((s) => s.url.includes('worldbank.org')));
});

test('advisor answers offline with steps, metrics and citations', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  try {
    const reply = await advise({
      message: 'عندي مشكلة تسرّب العملاء وتكلفة الاكتساب مرتفعة، ما الحل؟',
      marketId: 'sa',
      sectorId: 'saas',
      capital: 500000,
      currency: 'SAR',
    });
    assert.ok(reply.answer.length > 200);
    assert.equal(reply.engine, 'local');
    assert.ok(reply.framework.steps.length === 5);
    assert.ok(reply.citations.length >= 2);
    assert.ok(reply.answer.includes('خطة العمل'));
    assert.equal(reply.macro.live, false);
  } finally {
    globalThis.fetch = original;
  }
});

test('advisor rejects empty questions', async () => {
  const reply = await advise({ message: '   ' });
  assert.ok(reply.error);
});
