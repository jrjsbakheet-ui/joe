import { useRef, useState } from 'react';
import type { AdvisorReply, Catalog } from '../types';
import { askAdvisor } from '../lib/api';
import '../advisor.css';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  reply?: AdvisorReply;
}

const QUICK = [
  'عندي مشكلة: المبيعات ثابتة وتكلفة الاكتساب ترتفع. ما التشخيص والخطة؟',
  'كيف أحسب التكلفة الحقيقية للوحدة من المبادئ الأولى؟',
  'فريقي ينفّذ ببطء والقرارات تتأخر. كيف أبني نظام إدارة يعمل؟',
  'ما وضع الاقتصاد والتضخم في السوق الذي أستهدفه؟',
  'كيف أرفع السعر دون خسارة العملاء؟',
  'نقدي يكفي 5 أشهر فقط. ما أولوياتي الآن؟',
];

function renderBody(text: string) {
  return text.split('\n\n').map((para, i) => {
    const parts = para.split('**');
    return (
      <p key={i}>
        {parts.map((part, j) =>
          j % 2 === 1 ? <strong key={j}>{part}</strong> : <span key={j}>{part}</span>,
        )}
      </p>
    );
  });
}

export function Advisor({ catalog }: { catalog: Catalog | null }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'أنا مستشار حل المشاكل والإدارة والاقتصاد. لا أعطيك كلامًا عامًا: أعطيك تشخيصًا، إطار عمل، خمس خطوات، ومؤشرات قياس — بأرقام مشروعك وبيانات السوق الحقيقية.\n\nاكتب مشكلتك أو قرارك، وحدّد السوق والقطاع ورأس المال لأربط التحليل بأرقامك الفعلية.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [marketId, setMarketId] = useState('sa');
  const [sectorId, setSectorId] = useState(catalog?.sectors[0]?.id ?? 'saas');
  const [capital, setCapital] = useState(500000);
  const endRef = useRef<HTMLDivElement | null>(null);

  const currency = catalog?.markets.find((m) => m.id === marketId)?.currency ?? 'SAR';

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setError(null);
    const history = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setInput('');
    setBusy(true);
    try {
      const reply = await askAdvisor({
        message: question,
        marketId,
        sectorId,
        capital,
        currency,
        history,
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: reply.answer, reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تشغيل المستشار.');
    } finally {
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60);
    }
  }

  return (
    <section>
      <div className="section-head">
        <h2>المستشار الاقتصادي — حل المشاكل والإدارة</h2>
        <span className="muted">أطر عمل حقيقية · بيانات البنك الدولي · استشهادات</span>
      </div>

      <div className="advisor-shell">
        <aside className="advisor-side">
          <div className="panel">
            <h3>سياق مشروعك</h3>
            <p className="hint">تُستخدم هذه القيم في التحليل المالي وفي صياغة الرد.</p>
            <div className="field">
              <label htmlFor="adv-market">السوق</label>
              <select id="adv-market" value={marketId} onChange={(e) => setMarketId(e.target.value)}>
                {(catalog?.markets ?? [{ id: 'sa', name: 'السعودية', currency: 'SAR' }]).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="adv-sector">القطاع</label>
              <select id="adv-sector" value={sectorId} onChange={(e) => setSectorId(e.target.value)}>
                {(catalog?.sectors ?? [{ id: 'saas', name: 'برمجيات SaaS' }]).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="adv-capital">رأس المال ({currency})</label>
              <input
                id="adv-capital"
                type="number"
                min={1000}
                step={1000}
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="panel">
            <h3>أسئلة جاهزة</h3>
            <p className="hint">اختر سؤالًا لتشاهد منهجية المستشار فورًا.</p>
            <div className="chips">
              {QUICK.map((q) => (
                <button key={q} type="button" className="chip" onClick={() => send(q)} disabled={busy}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="chat">
            {messages.map((m, i) => (
              <article key={i} className={`msg ${m.role}`}>
                <div className="msg-head">
                  <span>{m.role === 'user' ? 'أنت' : 'المستشار'}</span>
                  {m.reply ? (
                    <span>
                      {m.reply.engine === 'ai' ? 'صياغة AI' : 'محرك استشاري محلي'} · {m.reply.framework.name}
                    </span>
                  ) : null}
                </div>
                <div className="msg-body">{renderBody(m.content)}</div>

                {m.reply?.notice ? (
                  <p className="muted" style={{ fontSize: '0.8rem', marginTop: 10 }}>
                    {m.reply.notice}
                  </p>
                ) : null}

                {m.reply?.macro?.indicators?.length ? (
                  <div className="macro-grid">
                    {m.reply.macro.indicators.slice(0, 4).map((ind) => (
                      <div className="macro-stat" key={ind.id}>
                        <span>{ind.name}</span>
                        <strong>{ind.display}</strong>
                        <em>{ind.estimated ? 'تقدير' : ind.year ? `سنة ${ind.year}` : 'حي'}</em>
                      </div>
                    ))}
                  </div>
                ) : null}

                {m.reply?.citations?.length ? (
                  <div className="cite-row">
                    {m.reply.citations.map((c) => (
                      <a key={c.url} className="cite" href={c.url} target="_blank" rel="noreferrer noopener">
                        {c.name}
                      </a>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
            {busy ? <p className="thinking">جارٍ تحليل السؤال وبناء الخطة…</p> : null}
            <div ref={endRef} />
          </div>

          {error ? <div className="banner error" style={{ marginTop: 12 }}>{error}</div> : null}

          <form
            className="composer"
            style={{ marginTop: 14 }}
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب مشكلتك أو قرارك… مثال: هامشي ينخفض رغم زيادة المبيعات، وأحتاج خطة 90 يومًا."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
            />
            <div className="composer-bar">
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                Enter للإرسال · Shift+Enter لسطر جديد
              </span>
              <button type="submit" className="btn primary" disabled={busy || !input.trim()}>
                {busy ? 'جارٍ التحليل…' : 'اسأل المستشار'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
