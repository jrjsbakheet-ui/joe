import { useCallback, useEffect, useState } from 'react';
import type { Catalog, Work } from './types';
import { fetchCatalog } from './lib/api';
import { addWorks, loadWorks, saveWorks } from './lib/storage';
import { num } from './lib/format';
import { Studio } from './components/Studio';
import { Library } from './components/Library';
import { Reader } from './components/Reader';
import { Advisor } from './components/Advisor';
import { Sources } from './components/Sources';

type View = 'studio' | 'library' | 'reader' | 'advisor' | 'sources';

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [works, setWorks] = useState<Work[]>([]);
  const [view, setView] = useState<View>('studio');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setWorks(loadWorks());
    fetchCatalog()
      .then(setCatalog)
      .catch((err: Error) => setCatalogError(err.message));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleGenerated = useCallback((incoming: Work[], notice: string | null) => {
    setWorks((prev) => {
      const next = addWorks(prev, incoming);
      saveWorks(next);
      return next;
    });
    setCurrentId(incoming[0]?.id ?? null);
    if (incoming.length === 1) setView('reader');
    else setView('library');
    setToast(notice ?? `تم توليد ${incoming.length} عملًا بنجاح.`);
  }, []);

  const handleDelete = useCallback(
    (id: string) => {
      setWorks((prev) => {
        const next = prev.filter((w) => w.id !== id);
        saveWorks(next);
        return next;
      });
      if (currentId === id) {
        setCurrentId(null);
        setView('library');
      }
      setToast('تم حذف العمل من المكتبة.');
    },
    [currentId],
  );

  const current = works.find((w) => w.id === currentId) ?? null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" onClick={() => setView('studio')} role="button" tabIndex={0} onKeyDown={() => setView('studio')}>
          <span className="brand-mark">م</span>
          <div>
            <strong>ملايين</strong>
            <small>مصنع الكتب وخطط الأعمال بالذكاء الاصطناعي</small>
          </div>
        </div>
        <nav className="nav">
          <button type="button" className={view === 'studio' ? 'nav-btn active' : 'nav-btn'} onClick={() => setView('studio')}>
            الاستوديو
          </button>
          <button
            type="button"
            className={view === 'library' || view === 'reader' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setView('library')}
          >
            المكتبة {works.length ? <span className="count">{works.length}</span> : null}
          </button>
          <button
            type="button"
            className={view === 'advisor' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setView('advisor')}
          >
            المستشار
          </button>
          <button
            type="button"
            className={view === 'sources' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setView('sources')}
          >
            المصادر
          </button>
        </nav>
        <span className={`engine-pill ${catalog?.ai.configured ? 'ai' : 'local'}`}>
          {catalog ? (catalog.ai.configured ? `AI · ${catalog.ai.model}` : 'محرك محلي') : '…'}
        </span>
      </header>

      <main className="main">
        {catalogError ? (
          <div className="banner error">تعذّر تحميل إعدادات التطبيق: {catalogError}</div>
        ) : null}

        {view === 'studio' ? (
          <>
            <section className="hero">
              <span className="hero-eyebrow">محرك معرفي عربي · منهجية المبادئ الأولى</span>
              <h1>
                ملايين الكتب والخطط،
                <br />
                من فكرة واحدة.
              </h1>
              <p className="hero-sub">
                اكتب فكرة مشروعك، واختر شخصية الخبير — إيلون ماسك، بافيت، دراكر، ثيل، أو خبير التوسع الخليجي — واحصل على
                كتاب أو خطة عمل كاملة: فصول، اقتصاد وحدة، نموذج مالي لخمس سنوات، خطة تسعين يومًا، ومخاطر مكتوبة مسبقًا.
              </p>
              <div className="hero-stats">
                <div>
                  <strong>{catalog ? num(catalog.combinations) : '—'}</strong>
                  <span>توليفة ممكنة</span>
                </div>
                <div>
                  <strong>{catalog?.sectors.length ?? '—'}</strong>
                  <span>قطاعًا اقتصاديًا</span>
                </div>
                <div>
                  <strong>{catalog?.personas.length ?? '—'}</strong>
                  <span>شخصية خبير</span>
                </div>
                <div>
                  <strong>{catalog?.markets.length ?? '—'}</strong>
                  <span>سوقًا مستهدفًا</span>
                </div>
              </div>
            </section>

            {catalog ? (
              <Studio catalog={catalog} onGenerated={handleGenerated} />
            ) : (
              <div className="card loading-card">
                <p className="muted">جاري تحميل الاستوديو…</p>
              </div>
            )}
          </>
        ) : null}

        {view === 'library' ? (
          <Library
            works={works}
            onOpen={(w) => {
              setCurrentId(w.id);
              setView('reader');
            }}
            onDelete={handleDelete}
            onNew={() => setView('studio')}
          />
        ) : null}

        {view === 'reader' && current ? (
          <Reader
            work={current}
            onBack={() => setView('library')}
            onDelete={handleDelete}
          />
        ) : null}

        {view === 'advisor' ? <Advisor catalog={catalog} /> : null}

        {view === 'sources' ? <Sources /> : null}
      </main>

      <footer className="footer">
        <span>ملايين AI · {new Date().getFullYear()}</span>
        <span>الكتب والخطط محفوظة في متصفحك · يمكنك تحميلها بصيغة Markdown أو PDF</span>
      </footer>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
