import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PERSONAS, MARKETS, SECTORS, CURRENCIES, KINDS, getSector, getMarket, getPersona } from './data.js';
import { generateWork, generateBatch, estimateCombinations } from './engine.js';
import { buildFinancials } from './finance.js';
import { aiConfig, generateWithAI } from './ai.js';
import { SOURCE_GROUPS, allSources } from './sources.js';
import { fetchMacro } from './research.js';
import { advise, FRAMEWORKS } from './advisor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

// حدّ بسيط للطلبات لمنع الإساءة (في الذاكرة، لكل عنوان).
const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const entry = hits.get(ip) || { count: 0, reset: now + windowMs };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + windowMs;
  }
  entry.count += 1;
  hits.set(ip, entry);
  if (entry.count > 40) {
    return res.status(429).json({ error: 'طلبات كثيرة جدًا، انتظر دقيقة ثم أعد المحاولة.' });
  }
  return next();
}

app.get('/api/sources', (_req, res) => {
  res.json({
    groups: SOURCE_GROUPS,
    count: allSources().length,
    frameworks: FRAMEWORKS.map((f) => ({ id: f.id, name: f.name, why: f.why, metrics: f.metrics, source: f.source })),
  });
});

app.get('/api/research/macro', async (req, res) => {
  try {
    const data = await fetchMacro(String(req.query.market || 'sa'), { refresh: req.query.refresh === '1' });
    res.json(data);
  } catch {
    res.status(502).json({ error: 'تعذّر جلب بيانات الاقتصاد الكلي الآن.' });
  }
});

app.post('/api/advisor', rateLimit, async (req, res) => {
  try {
    const result = await advise({
      message: req.body?.message,
      marketId: req.body?.marketId || 'sa',
      sectorId: req.body?.sectorId,
      capital: req.body?.capital,
      currency: req.body?.currency || 'SAR',
      history: Array.isArray(req.body?.history) ? req.body.history : [],
    });
    if (result.error) return res.status(400).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    console.error('advisor error:', err?.message);
    return res.status(500).json({ error: 'تعذّر تشغيل المستشار الآن.' });
  }
});

app.get('/api/health', (_req, res) => {
  const cfg = aiConfig();
  res.json({
    ok: true,
    engine: cfg.configured ? 'ai' : 'local',
    ai: { configured: cfg.configured, model: cfg.configured ? cfg.model : null },
    version: '1.0.0',
  });
});

app.get('/api/catalog', (_req, res) => {
  const cfg = aiConfig();
  res.json({
    personas: PERSONAS,
    markets: MARKETS,
    sectors: SECTORS,
    currencies: CURRENCIES,
    kinds: Object.values(KINDS),
    combinations: estimateCombinations(),
    sources: allSources().length,
    frameworks: FRAMEWORKS.length,
    ai: { configured: cfg.configured, model: cfg.configured ? cfg.model : null },
  });
});

function normalizeParams(body) {
  const kind = KINDS[body?.kind] ? body.kind : 'book';
  return {
    kind,
    kindName: KINDS[kind].name,
    topic: typeof body?.topic === 'string' ? body.topic.trim().slice(0, 200) : '',
    sectorId: body?.sectorId,
    marketId: body?.marketId,
    personaId: body?.personaId,
    depth: body?.depth,
    capital: Number(body?.capital) || 500000,
    currency: body?.currency || 'SAR',
    variant: Number(body?.variant) || 0,
  };
}

app.post('/api/generate', rateLimit, async (req, res) => {
  const params = normalizeParams(req.body);
  if (!params.topic) {
    return res.status(400).json({ error: 'اكتب موضوع الكتاب أو الخطة أولًا.' });
  }

  const useAI = req.body?.useAI !== false;
  const baseWork = generateWork(params);

  if (!useAI) {
    return res.json({ work: baseWork, engine: 'local', notice: null });
  }

  const sector = getSector(params.sectorId);
  const market = getMarket(params.marketId);
  const persona = getPersona(params.personaId);
  const financials = buildFinancials({
    sector,
    market,
    capital: params.capital,
    currency: params.currency,
    seed: 7,
  });
  const chapterKeys = baseWork.chapters.map((c) => c.id);

  const result = await generateWithAI({ params, sector, market, persona, financials, chapterKeys, baseWork });
  return res.json({ work: result.work, engine: result.engine, notice: result.notice });
});

app.post('/api/batch', rateLimit, (req, res) => {
  const params = normalizeParams(req.body);
  const count = Math.max(1, Math.min(25, Number(req.body?.count) || 5));
  if (!params.topic) {
    return res.status(400).json({ error: 'اكتب موضوع الكتاب أو الخطة أولًا.' });
  }
  const works = generateBatch(params, count);
  res.json({ works, count: works.length, engine: 'local' });
});

app.get('/api/financials', (req, res) => {
  const sector = getSector(req.query.sectorId);
  const market = getMarket(req.query.marketId);
  const financials = buildFinancials({
    sector,
    market,
    capital: Number(req.query.capital) || 500000,
    currency: req.query.currency || 'SAR',
    seed: 11,
  });
  res.json(financials);
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h', index: false }));
}

app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
  return res.status(503).send('الواجهة غير مبنية بعد. شغّل npm run build.');
});

app.use((err, _req, res, _next) => {
  console.error('server error:', err?.message);
  res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Malayeen AI listening on http://0.0.0.0:${PORT}`);
});
