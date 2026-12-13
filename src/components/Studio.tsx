import { useEffect, useMemo, useState } from 'react';
import type { Catalog, Depth, Financials, GenerateParams, Kind, Work } from '../types';
import { fetchFinancials, generateBatchWorks, generateWork } from '../lib/api';
import { money, num } from '../lib/format';

const TOPIC_IDEAS = [
  'مقهى مختص في الرياض',
  'متجر إلكتروني للأثاث',
  'منصة تدريب تقني للخريجين',
  'تطبيق توصيل أدوية',
  'مشروع بيوت محمية ذكية',
  'مكتب دراسات جدوى واستشارات',
  'علامة عطور فاخرة',
  'منصة إدارة أملاك عقارية',
];

const DEPTHS: { id: Depth; name: string; note: string }[] = [
  { id: 'brief', name: 'موجز', note: '8 فصول' },
  { id: 'standard', name: 'قياسي', note: '12 فصلًا' },
  { id: 'deep', name: 'موسّع', note: '16 فصلًا' },
];

const STAGES = [
  'تحليل السوق والقطاع…',
  'حساب الاقتصاد الوحدوي…',
  'بناء الفصول والمبادئ…',
  'صياغة خطة التسعين يومًا…',
  'مراجعة الأرقام والمخاطر…',
];

interface StudioProps {
  catalog: Catalog;
  onGenerated: (works: Work[], notice: string | null) => void;
}

export function Studio({ catalog, onGenerated }: StudioProps) {
  const [kind, setKind] = useState<Kind>('book');
  const [topic, setTopic] = useState('');
  const [sectorId, setSectorId] = useState(catalog.sectors[0]?.id ?? 'saas');
  const [marketId, setMarketId] = useState(catalog.markets[0]?.id ?? 'sa');
  const [personaId, setPersonaId] = useState(catalog.personas[0]?.id ?? 'musk');
  const [depth, setDepth] = useState<Depth>('standard');
  const [capital, setCapital] = useState(500000);
  const [currency, setCurrency] = useState('SAR');
  const [batchCount, setBatchCount] = useState(1);
  const [snapshot, setSnapshot] = useState<Financials | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState(0);

  const persona = useMemo(() => catalog.personas.find((p) => p.id === personaId), [catalog, personaId]);
  const sector = useMemo(() => catalog.sectors.find((s) => s.id === sectorId), [catalog, sectorId]);
  const market = useMemo(() => catalog.markets.find((m) => m.id === marketId), [catalog, marketId]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchFinancials({ sectorId, marketId, capital, currency })
        .then((data) => {
          if (!cancelled) setSnapshot(data);
        })
        .catch(() => {
          if (!cancelled) setSnapshot(null);
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sectorId, marketId, capital, currency]);

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 1600);
    return () => clearInterval(timer);
  }, [busy]);

  const params: GenerateParams = {
    kind,
    topic: topic.trim(),
    sectorId,
    marketId,
    personaId,
    depth,
    capital,
    currency,
    useAI: true,
  };

  async function handleGenerate() {
    if (!topic.trim()) {
      setError('اكتب موضوع الكتاب أو الخطة أولًا.');
      return;
    }
    setError(null);
    setBusy(true);
    setStage(0);
    try {
      if (batchCount > 1) {
        const res = await generateBatchWorks(params, batchCount);
        onGenerated(res.works, `تم توليد ${res.count} عملًا وإضافتها إلى المكتبة.`);
      } else {
        const res = await generateWork(params);
        onGenerated([res.work], res.notice);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر التوليد، حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="studio" id="studio">
      <div className="studio-grid">
        <div className="card form-card">
          <div className="card-head">
            <div>
              <h2>استوديو التوليد</h2>
              <p className="muted">اختر الشكل والشخصية، واكتب فكرتك — والباقي أرقام وهندسة.</p>
            </div>
            <span className={`engine-chip ${catalog.ai.configured ? 'ai' : 'local'}`}>
              {catalog.ai.configured ? `ذكاء اصطناعي · ${catalog.ai.model}` : 'محرك محلي (بدون مفتاح API)'}
            </span>
          </div>

          <div className="field">
            <span className="label">نوع العمل</span>
            <div className="segmented">
              {catalog.kinds.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className={kind === k.id ? 'seg active' : 'seg'}
                  onClick={() => setKind(k.id)}
                >
                  <span className="seg-icon">{k.icon}</span>
                  <span>{k.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="topic">
              الموضوع / الفكرة
            </label>
            <input
              id="topic"
              className="input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="مثال: مقهى مختص في الرياض برأس مال 300 ألف"
              maxLength={200}
            />
            <div className="chips">
              {TOPIC_IDEAS.map((idea) => (
                <button key={idea} type="button" className="chip" onClick={() => setTopic(idea)}>
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label className="label" htmlFor="sector">
                القطاع
              </label>
              <select id="sector" className="select" value={sectorId} onChange={(e) => setSectorId(e.target.value)}>
                {catalog.sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="market">
                السوق
              </label>
              <select id="market" className="select" value={marketId} onChange={(e) => setMarketId(e.target.value)}>
                {catalog.markets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label className="label" htmlFor="capital">
                رأس المال المتاح
              </label>
              <input
                id="capital"
                className="input"
                type="number"
                min={1000}
                step={1000}
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value) || 0)}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="currency">
                العملة
              </label>
              <select id="currency" className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {catalog.currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <span className="label">شخصية الخبير</span>
            <div className="persona-grid">
              {catalog.personas.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={personaId === p.id ? 'persona-card active' : 'persona-card'}
                  onClick={() => setPersonaId(p.id)}
                >
                  <strong>{p.name}</strong>
                  <span>{p.title}</span>
                </button>
              ))}
            </div>
            {persona ? <p className="persona-tagline">«{persona.tagline}»</p> : null}
          </div>

          <div className="field-row">
            <div className="field">
              <span className="label">العمق</span>
              <div className="pill-row">
                {DEPTHS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={depth === d.id ? 'pill active' : 'pill'}
                    onClick={() => setDepth(d.id)}
                  >
                    {d.name} <small>{d.note}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="label">عدد النسخ (توليد بالجملة)</span>
              <div className="pill-row">
                {[1, 5, 10, 25].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={batchCount === n ? 'pill active' : 'pill'}
                    onClick={() => setBatchCount(n)}
                  >
                    {n === 1 ? 'نسخة واحدة' : `${n} نسخ`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error ? <p className="error-line">{error}</p> : null}

          <button type="button" className="btn-primary" onClick={handleGenerate} disabled={busy}>
            {busy ? STAGES[stage] : batchCount > 1 ? `ولّد ${batchCount} أعمال الآن` : 'ولّد العمل الآن'}
          </button>
          {busy ? (
            <div className="progress">
              <div className="progress-fill" />
            </div>
          ) : null}
          <p className="muted small">
            كل عمل يشمل: ملخصًا تنفيذيًا، فصولًا كاملة، نموذجًا ماليًا لخمس سنوات، خطة تنفيذ، مخاطر، ولوحة مؤشرات.
          </p>
        </div>

        <aside className="card snapshot-card">
          <h3>بطاقة المشروع الحيّة</h3>
          <p className="muted small">{sector?.blurb}</p>
          {snapshot ? (
            <div className="snapshot">
              <SnapRow label="حجم السوق (TAM)" value={money(snapshot.market.tam, currency)} />
              <SnapRow label="السوق القابل للخدمة" value={money(snapshot.market.sam, currency)} />
              <SnapRow label="هدف الحصة" value={`${snapshot.market.somSharePct}%`} />
              <SnapRow label="السعر للوحدة" value={money(snapshot.price, currency)} />
              <SnapRow label="الهامش الإجمالي" value={`${snapshot.grossMarginPct}%`} />
              <SnapRow label="تكلفة الاستحواذ" value={money(snapshot.cac, currency)} />
              <SnapRow label="LTV / CAC" value={`${snapshot.ltvCacRatio}x`} />
              <SnapRow label="نقطة التعادل" value={`${num(snapshot.breakEvenUnits)} وحدة/شهر`} />
              <SnapRow
                label="أول شهر ربح"
                value={snapshot.breakEvenMonth ? `الشهر ${snapshot.breakEvenMonth}` : '—'}
              />
            </div>
          ) : (
            <p className="muted small">جاري حساب الأرقام…</p>
          )}
          <div className="snapshot-note">
            <strong>{market?.name}</strong>
            <p>{market?.note}</p>
          </div>
          <div className="snapshot-note">
            <strong>مساحة التوليد</strong>
            <p>{num(catalog.combinations)} توليفة ممكنة من القطاعات والشخصيات والأسواق والعمق.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function SnapRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="snap-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
