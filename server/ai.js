// تكامل مزوّد ذكاء اصطناعي متوافق مع OpenAI Chat Completions.
// يعمل فقط عند ضبط المفتاح في متغيرات البيئة، ويسقط بأمان إلى المحرّك المحلي.

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

export function aiConfig() {
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
  return {
    configured: Boolean(key),
    key,
    baseUrl: (process.env.AI_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, ''),
    model: process.env.AI_MODEL || DEFAULT_MODEL,
  };
}

function depthInstruction(depth) {
  if (depth === 'brief') return 'اكتب 8 فصول مركزة، 3 فقرات لكل قسم.';
  if (depth === 'deep') return 'اكتب 16 فصلًا موسّعًا، 4 فقرات لكل قسم مع تفاصيل تنفيذية وأرقام.';
  return 'اكتب 12 فصلًا، 3 فقرات لكل قسم.';
}

function buildPrompt(params, sector, market, persona, financials, chapterKeys) {
  return `أنت ${persona.name} — ${persona.title}. ${persona.tagline}
صوتك: ${persona.voice}
مبادئك: ${persona.principles.join(' | ')}

المهمة: اكتب ${params.kindName} عربيًا احترافيًا وقابلًا للتنفيذ عن: «${params.topic}».
القطاع: ${sector.name}. السوق: ${market.name} (${market.note}).
رأس المال المتاح: ${financials.capital} ${financials.currency}.
أرقام محسوبة يجب استخدامها كما هي: السعر ${financials.price}، الهامش ${financials.grossMarginPct}%، تكلفة الاستحواذ ${financials.cac}، القيمة الدائمة ${financials.ltv}، نقطة التعادل ${financials.breakEvenUnits} وحدة شهريًا، حجم السوق ${financials.market.tam}.
${depthInstruction(params.depth)}

أعد JSON صالحًا فقط بهذا الشكل، دون أي نص خارجي ودون علامات تنسيق:
{"title":"...","subtitle":"...","executiveSummary":["...","...","...","..."],"principles":["...","...","..."],"chapters":[{"title":"...","summary":"...","sections":[{"heading":"...","body":["...","..."],"bullets":["...","..."]}]}],"actionPlan":[{"phase":"الشهر 1","focus":"...","deliverables":["..."]}],"risks":[{"risk":"...","impact":"مرتفع","signal":"...","mitigation":"..."}],"quotes":[{"text":"...","author":"${persona.name}"}]}
اكتب ${chapterKeys.length} فصلًا بالضبط، ولكل فصل قسمان على الأقل. اجعل كل فصل عمليًا ورقميًا، بلا حشو ولا تكرار.`;
}

function extractJson(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json/gi, '```').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function sanitizeStrings(list, fallback) {
  if (!Array.isArray(list)) return fallback;
  const out = list.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean);
  return out.length ? out : fallback;
}

export async function generateWithAI({ params, sector, market, persona, financials, chapterKeys, baseWork }) {
  const cfg = aiConfig();
  if (!cfg.configured) {
    return { work: baseWork, engine: 'local', notice: 'لم يُضبط مفتاح مزوّد الذكاء الاصطناعي؛ استُخدم محرّك ملايين المعرفي المحلي.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.key}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.8,
        max_tokens: 6000,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'أنت خبير اقتصادي وكاتب أعمال عربي. تخرج JSON صالحًا فقط، بلا تعليقات ولا نص إضافي.',
          },
          { role: 'user', content: buildPrompt(params, sector, market, persona, financials, chapterKeys) },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      return {
        work: baseWork,
        engine: 'local',
        notice: `مزوّد الذكاء الاصطناعي رفض الطلب (HTTP ${res.status}). استُخدم المحرّك المحلي. ${detail}`,
      };
    }

    const payload = await res.json();
    const content = payload?.choices?.[0]?.message?.content;
    const data = extractJson(content);
    if (!data || !Array.isArray(data.chapters) || data.chapters.length === 0) {
      return { work: baseWork, engine: 'local', notice: 'تعذّر تحليل رد مزوّد الذكاء الاصطناعي؛ استُخدم المحرّك المحلي.' };
    }

    const chapters = data.chapters.slice(0, chapterKeys.length).map((ch, i) => {
      const base = baseWork.chapters[i];
      const sections = Array.isArray(ch.sections) && ch.sections.length
        ? ch.sections.map((s) => ({
            heading: String(s.heading || 'قسم').slice(0, 160),
            body: sanitizeStrings(s.body, []),
            bullets: Array.isArray(s.bullets) ? s.bullets.filter((b) => typeof b === 'string').slice(0, 8) : [],
          }))
        : base.sections;
      return {
        id: `ch-${i + 1}`,
        number: i + 1,
        title: String(ch.title || base.title).slice(0, 200),
        kicker: `الفصل ${i + 1}`,
        summary: String(ch.summary || base.summary).slice(0, 400),
        sections,
        callout: base.callout,
      };
    });

    const merged = {
      ...baseWork,
      title: String(data.title || baseWork.title).slice(0, 200),
      subtitle: String(data.subtitle || baseWork.subtitle).slice(0, 260),
      executiveSummary: sanitizeStrings(data.executiveSummary, baseWork.executiveSummary),
      principles: sanitizeStrings(data.principles, baseWork.principles),
      chapters,
      actionPlan: Array.isArray(data.actionPlan) && data.actionPlan.length
        ? data.actionPlan.slice(0, 6).map((p) => ({
            phase: String(p.phase || 'مرحلة'),
            focus: String(p.focus || ''),
            deliverables: sanitizeStrings(p.deliverables, []),
          }))
        : baseWork.actionPlan,
      risks: Array.isArray(data.risks) && data.risks.length
        ? data.risks.slice(0, 6).map((r) => ({
            risk: String(r.risk || ''),
            impact: String(r.impact || 'متوسط'),
            signal: String(r.signal || ''),
            mitigation: String(r.mitigation || ''),
          }))
        : baseWork.risks,
      quotes: Array.isArray(data.quotes) && data.quotes.length
        ? data.quotes.slice(0, 3).map((q) => ({ text: String(q.text || ''), author: String(q.author || persona.name) }))
        : baseWork.quotes,
      engine: 'ai',
      wordCount: chapters.reduce(
        (acc, ch) =>
          acc +
          ch.title.split(/\s+/).length +
          ch.sections.reduce(
            (a, s) => a + (s.body || []).join(' ').split(/\s+/).length + (s.bullets || []).join(' ').split(/\s+/).length,
            0,
          ),
        0,
      ),
      meta: {
        ...baseWork.meta,
        note: `محتوى مولَّد بواسطة ${cfg.model} مع أرقام مالية محسوبة داخل ملايين.`,
        provider: cfg.baseUrl,
        model: cfg.model,
      },
    };

    return { work: merged, engine: 'ai', notice: null };
  } catch (err) {
    const reason = err?.name === 'AbortError' ? 'انتهت مهلة الرد' : err?.message || 'خطأ غير معروف';
    return { work: baseWork, engine: 'local', notice: `تعذّر الوصول لمزوّد الذكاء الاصطناعي (${reason})؛ استُخدم المحرّك المحلي.` };
  } finally {
    clearTimeout(timeout);
  }
}
