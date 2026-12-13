import { useMemo, useState } from 'react';
import type { Work } from '../types';
import { dateAr, readingTime } from '../lib/format';
import { downloadMarkdown } from '../lib/export';

interface LibraryProps {
  works: Work[];
  onOpen: (work: Work) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

export function Library({ works, onOpen, onDelete, onNew }: LibraryProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'book' | 'plan' | 'feasibility'>('all');

  const filtered = useMemo(() => {
    const q = query.trim();
    return works.filter((w) => {
      const matchKind = filter === 'all' || w.kind === filter;
      const matchQuery = !q || w.title.includes(q) || w.topic.includes(q) || w.sector.name.includes(q);
      return matchKind && matchQuery;
    });
  }, [works, query, filter]);

  const totalWords = works.reduce((a, w) => a + w.wordCount, 0);

  return (
    <section className="library">
      <div className="library-head">
        <div>
          <h2>مكتبتك</h2>
          <p className="muted">
            {works.length} عملًا · {new Intl.NumberFormat('en-US').format(totalWords)} كلمة · محفوظة في هذا المتصفح
          </p>
        </div>
        <button type="button" className="btn-primary small-btn" onClick={onNew}>
          + عمل جديد
        </button>
      </div>

      <div className="library-tools">
        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بالعنوان أو الموضوع أو القطاع…"
          aria-label="بحث في المكتبة"
        />
        <div className="pill-row">
          {[
            { id: 'all', name: 'الكل' },
            { id: 'book', name: 'كتب' },
            { id: 'plan', name: 'خطط' },
            { id: 'feasibility', name: 'دراسات جدوى' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={filter === f.id ? 'pill active' : 'pill'}
              onClick={() => setFilter(f.id as typeof filter)}
            >
              {f.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📚</span>
          <h3>لا يوجد عمل بعد</h3>
          <p className="muted">ابدأ من الاستوديو: اكتب فكرة مشروعك واختر شخصية الخبير، ثم ولّد أول كتاب أو خطة.</p>
          <button type="button" className="btn-primary small-btn" onClick={onNew}>
            اذهب إلى الاستوديو
          </button>
        </div>
      ) : (
        <div className="work-grid">
          {filtered.map((w) => (
            <article className="work-card" key={w.id}>
              <div className="work-top">
                <span className="work-kind">{w.kindName}</span>
                <span className={`work-engine ${w.engine}`}>{w.engine === 'ai' ? 'ذكاء اصطناعي' : 'محرك محلي'}</span>
              </div>
              <h3>{w.title}</h3>
              <p className="work-sub">{w.subtitle}</p>
              <div className="work-meta">
                <span>{w.sector.icon} {w.sector.name}</span>
                <span>{w.market.name}</span>
                <span>{w.chapters.length} فصلًا</span>
              </div>
              <div className="work-meta muted small">
                <span>{dateAr(w.createdAt)}</span>
                <span>{readingTime(w.wordCount)}</span>
              </div>
              <div className="work-actions">
                <button type="button" className="btn-ghost" onClick={() => onOpen(w)}>
                  قراءة
                </button>
                <button type="button" className="btn-ghost" onClick={() => downloadMarkdown(w)}>
                  تحميل
                </button>
                <button type="button" className="btn-ghost danger" onClick={() => onDelete(w.id)}>
                  حذف
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
