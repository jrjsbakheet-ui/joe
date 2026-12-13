import type { Work } from '../types';
import { dateAr, readingTime } from '../lib/format';
import { downloadJson, downloadMarkdown } from '../lib/export';
import { FinancePanel } from './FinancePanel';

interface ReaderProps {
  work: Work;
  onBack: () => void;
  onDelete: (id: string) => void;
}

export function Reader({ work, onBack, onDelete }: ReaderProps) {
  return (
    <section className="reader">
      <div className="reader-actions">
        <button type="button" className="btn-ghost" onClick={onBack}>
          → المكتبة
        </button>
        <div className="reader-action-group">
          <button type="button" className="btn-ghost" onClick={() => downloadMarkdown(work)}>
            تحميل Markdown
          </button>
          <button type="button" className="btn-ghost" onClick={() => downloadJson(work)}>
            تحميل JSON
          </button>
          <button type="button" className="btn-primary small-btn" onClick={() => window.print()}>
            طباعة / PDF
          </button>
          <button type="button" className="btn-ghost danger" onClick={() => onDelete(work.id)}>
            حذف
          </button>
        </div>
      </div>

      <div className="reader-grid">
        <aside className="reader-side">
          <div className="toc">
            <h4>المحتويات</h4>
            <ol>
              <li>
                <a href="#summary">الملخص التنفيذي</a>
              </li>
              <li>
                <a href="#principles">المبادئ الحاكمة</a>
              </li>
              {work.chapters.map((ch) => (
                <li key={ch.id}>
                  <a href={`#${ch.id}`}>
                    {ch.number}. {ch.title}
                  </a>
                </li>
              ))}
              <li>
                <a href="#finance">النموذج المالي</a>
              </li>
              <li>
                <a href="#plan">خطة التنفيذ</a>
              </li>
              <li>
                <a href="#risks">المخاطر</a>
              </li>
              <li>
                <a href="#kpis">لوحة المؤشرات</a>
              </li>
            </ol>
          </div>
          <div className="toc-meta">
            <span className={`work-engine ${work.engine}`}>{work.engine === 'ai' ? 'ذكاء اصطناعي' : 'محرك محلي'}</span>
            <p className="muted small">
              {work.wordCount.toLocaleString('en-US')} كلمة · {readingTime(work.wordCount)}
            </p>
            <p className="muted small">{dateAr(work.createdAt)}</p>
          </div>
        </aside>

        <article className="reader-main">
          <header className="reader-header">
            <span className="work-kind">{work.kindName}</span>
            <h1>{work.title}</h1>
            <p className="reader-sub">{work.subtitle}</p>
            <div className="reader-meta">
              <span>{work.sector.icon} {work.sector.name}</span>
              <span>سوق {work.market.name}</span>
              <span>شخصية {work.persona.name}</span>
              <span>{work.chapters.length} فصلًا</span>
            </div>
          </header>

          <section id="summary" className="reader-section">
            <h2>الملخص التنفيذي</h2>
            {work.executiveSummary.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            {work.quotes[0] ? (
              <blockquote className="pull-quote">
                «{work.quotes[0].text}»
                <cite>— {work.quotes[0].author}</cite>
              </blockquote>
            ) : null}
          </section>

          <section id="principles" className="reader-section">
            <h2>المبادئ الحاكمة</h2>
            <ul className="principle-list">
              {work.principles.map((p, i) => (
                <li key={i}>
                  <span className="principle-index">{i + 1}</span>
                  <p>{p}</p>
                </li>
              ))}
            </ul>
          </section>

          {work.chapters.map((ch) => (
            <section id={ch.id} className="reader-section chapter" key={ch.id}>
              <span className="chapter-kicker">{ch.kicker}</span>
              <h2>{ch.title}</h2>
              {ch.summary ? <p className="chapter-summary">{ch.summary}</p> : null}
              {ch.sections.map((s, i) => (
                <div className="section-block" key={i}>
                  <h3>{s.heading}</h3>
                  {(s.body || []).map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                  {s.bullets && s.bullets.length ? (
                    <ul className="bullet-list">
                      {s.bullets.map((b, k) => (
                        <li key={k}>{b}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
              {ch.callout ? (
                <div className="callout">
                  <span className="callout-label">{ch.callout.label}</span>
                  <p>{ch.callout.text}</p>
                </div>
              ) : null}
            </section>
          ))}

          <section id="finance" className="reader-section">
            <h2>النموذج المالي</h2>
            <p className="muted">
              أرقام محسوبة من مدخلاتك: رأس المال {work.financials.capital.toLocaleString('en-US')} {work.financials.currency}،
              قطاع {work.sector.name}، سوق {work.market.name}. التوقعات مبنية على محاكاة شهرية لخمس سنوات.
            </p>
            <FinancePanel f={work.financials} />
          </section>

          <section id="plan" className="reader-section">
            <h2>خطة التنفيذ</h2>
            <div className="timeline">
              {work.actionPlan.map((p) => (
                <div className="timeline-item" key={p.phase}>
                  <span className="timeline-dot" />
                  <div>
                    <h3>
                      {p.phase} — {p.focus}
                    </h3>
                    <ul className="bullet-list">
                      {p.deliverables.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section id="risks" className="reader-section">
            <h2>المخاطر وسيناريوهات الطوارئ</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الخطر</th>
                    <th>الأثر</th>
                    <th>الإشارة المبكرة</th>
                    <th>التخفيف</th>
                  </tr>
                </thead>
                <tbody>
                  {work.risks.map((r, i) => (
                    <tr key={i}>
                      <td>{r.risk}</td>
                      <td>{r.impact}</td>
                      <td>{r.signal}</td>
                      <td>{r.mitigation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="kpis" className="reader-section">
            <h2>لوحة المؤشرات</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>المؤشر</th>
                    <th>الهدف</th>
                    <th>المالك</th>
                    <th>التكرار</th>
                  </tr>
                </thead>
                <tbody>
                  {work.kpis.map((k, i) => (
                    <tr key={i}>
                      <td>{k.name}</td>
                      <td>{k.target}</td>
                      <td>{k.owner}</td>
                      <td>{k.cadence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {work.quotes[1] ? (
            <blockquote className="pull-quote">
              «{work.quotes[1].text}»
              <cite>— {work.quotes[1].author}</cite>
            </blockquote>
          ) : null}

          <footer className="reader-footer">
            <p className="muted small">{work.meta.note}</p>
            <p className="muted small">ملايين AI — مصنع الكتب وخطط الأعمال.</p>
          </footer>
        </article>
      </div>
    </section>
  );
}
