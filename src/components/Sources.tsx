import { useEffect, useState } from 'react';
import type { MacroData, SourcesPayload } from '../types';
import { fetchMacro, fetchSources } from '../lib/api';
import '../advisor.css';

const MARKETS = [
  { id: 'sa', name: 'السعودية' },
  { id: 'ae', name: 'الإمارات' },
  { id: 'eg', name: 'مصر' },
  { id: 'ma', name: 'المغرب' },
  { id: 'gcc', name: 'الخليج' },
  { id: 'global', name: 'العالم' },
];

const ACCESS_LABEL: Record<string, string> = {
  api: 'واجهة مجانية',
  open: 'بيانات مفتوحة',
  key: 'يحتاج مفتاحًا',
  paid: 'اشتراك',
};

export function Sources() {
  const [data, setData] = useState<SourcesPayload | null>(null);
  const [macro, setMacro] = useState<MacroData | null>(null);
  const [market, setMarket] = useState('sa');
  const [loading, setLoading] = useState(true);
  const [macroLoading, setMacroLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchSources()
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setMacroLoading(true);
    fetchMacro(market)
      .then((res) => {
        if (alive) setMacro(res);
      })
      .catch(() => {
        if (alive) setMacro(null);
      })
      .finally(() => {
        if (alive) setMacroLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [market]);

  return (
    <section>
      <div className="section-head">
        <h2>مصادر البيانات التي يعتمد عليها المستشار</h2>
        {data ? <span className="muted">{data.count} مصدرًا · {data.frameworks.length} إطارًا</span> : null}
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <h3>بيانات الاقتصاد الكلي الحيّة</h3>
        <p className="hint">
          تُجلب من واجهة البنك الدولي المفتوحة (بلا مفتاح) وتُستخدم داخل خططك وتحليلات المستشار. عند تعذّر الاتصال
          تُعرض تقديرات موسومة بوضوح ولا تُقدَّم كبيانات رسمية.
        </p>
        <div className="chips" style={{ marginBottom: 12 }}>
          {MARKETS.map((m) => (
            <button
              key={m.id}
              type="button"
              className="chip"
              onClick={() => setMarket(m.id)}
              style={market === m.id ? { background: 'rgba(212,175,55,0.26)' } : undefined}
            >
              {m.name}
            </button>
          ))}
        </div>

        {macroLoading ? <p className="thinking">جارٍ جلب البيانات من المصدر…</p> : null}
        {!macroLoading && macro ? (
          <>
            <div className="macro-grid">
              {macro.indicators.map((i) => (
                <div className="macro-stat" key={i.id}>
                  <span>{i.name}</span>
                  <strong>{i.display}</strong>
                  <em>{i.estimated ? 'تقدير مرجعي' : i.year ? `سنة ${i.year}` : 'بيانات حية'}</em>
                </div>
              ))}
            </div>
            <p className="muted" style={{ fontSize: '0.82rem' }}>
              {macro.live ? 'المصدر: البنك الدولي — بيانات حيّة' : 'المصدر: تقديرات مرجعية (تعذّر الاتصال)'} ·{' '}
              {macro.countryName} · آخر تحديث: {new Date(macro.fetchedAt).toLocaleString('ar')}
            </p>
          </>
        ) : null}
        {!macroLoading && !macro ? <p className="muted">تعذّر تحميل بيانات الاقتصاد الكلي الآن.</p> : null}
      </div>

      {loading ? <p className="thinking">جارٍ تحميل كتالوج المصادر…</p> : null}
      {error ? <p className="muted">تعذّر تحميل المصادر: {error}</p> : null}

      {(data?.groups ?? []).map((group) => (
        <div key={group.id} style={{ marginBottom: 22 }}>
          <div className="section-head">
            <h2>
              {group.icon} {group.name}
            </h2>
            <span className="muted">{group.sources.length} مصدرًا</span>
          </div>
          <div className="source-grid">
            {group.sources.map((s) => (
              <article className="source-card" key={`${group.id}-${s.id}`}>
                <a href={s.url} target="_blank" rel="noreferrer noopener">
                  {s.name}
                </a>
                <span className={`badge ${s.access}`}>{ACCESS_LABEL[s.access] ?? s.access}</span>
                <p>{s.what}</p>
                <p className="used">الاستخدام: {s.usedFor}</p>
              </article>
            ))}
          </div>
        </div>
      ))}

      {data ? (
        <>
          <div className="section-head">
            <h2>أطر العمل الاستشارية المستخدمة</h2>
          </div>
          <div className="source-grid">
            {data.frameworks.map((f) => (
              <article className="source-card" key={f.id}>
                <a href={f.source.url} target="_blank" rel="noreferrer noopener">
                  {f.name}
                </a>
                <span className="badge open">{f.source.name}</span>
                <p>{f.why}</p>
                <p className="used">المؤشرات: {f.metrics.join(' · ')}</p>
              </article>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
