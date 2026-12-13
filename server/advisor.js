// مستشار متخصص في حل المشاكل والإدارة والاقتصاد.
// يعمل بمزوّد AI عند ضبط المفتاح، ويسقط إلى محرّك استشاري محلي مبني على أطر عمل معروفة ومصادر حقيقية.

import { buildFinancials } from './finance.js';
import { getSector, getMarket } from './data.js';
import { aiConfig } from './ai.js';
import { fetchMacro, macroSummary } from './research.js';

export const FRAMEWORKS = [
  {
    id: 'first-principles',
    name: 'المبادئ الأولى (First Principles)',
    source: { name: 'منهجية إيلون ماسك الهندسية', url: 'https://www.spacex.com' },
    keywords: ['تكلفة', 'غالي', 'سعر', 'تصنيع', 'مصنع', 'مادة', 'خام', 'هندسة', 'بناء', 'إنتاج', 'بطارية', 'صاروخ'],
    why: 'لا تبدأ من سعر السوق، بل من مجموع تكاليف المواد والعمل والطاقة. الفرق بين التكلفة الفيزيائية والسعر المعروض هو مساحة الابتكار.',
    steps: [
      'فكّك المنتج إلى مكوّنات مادية وقائمة أسعارها من المورّد مباشرة.',
      'احسب الحد الأدنى النظري للتكلفة (مواد + طاقة + ساعات عمل).',
      'قارن السعر الحالي بالحد النظري وحدّد فجوة الهدر.',
      'أعد تصميم الجزء الأغلى فقط، لا المنتج كله.',
      'اختبر عيّنة صغيرة وقلّل التكلفة 30% قبل التوسّع.',
    ],
    metrics: ['تكلفة الوحدة', 'نسبة الهدر', 'هامش المساهمة'],
  },
  {
    id: 'unit-economics',
    name: 'اقتصاد الوحدة (Unit Economics)',
    source: { name: 'McKinsey — اقتصاد الوحدة', url: 'https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights' },
    keywords: ['تسرب', 'احتفاظ', 'عميل', 'اكتساب', 'تسويق', 'cac', 'ltv', 'اشتراك', 'هامش', 'ربح', 'خسارة', 'سعر'],
    why: 'النمو الذي يخسر على كل عميل هو تسريع للخسارة. القرار كله في علاقة LTV/CAC وفترة الاسترداد.',
    steps: [
      'احسب تكلفة اكتساب عميل واحد على قناة واحدة فقط.',
      'احسب القيمة الدائمة بعد التسرّب الفعلي، لا المتفائل.',
      'لا تنفق على قناة نسبتها LTV/CAC أقل من 3.',
      'قلّل فترة الاسترداد إلى أقل من 12 شهرًا قبل التوسّع.',
      'ثبّت القناة الرابحة ثم ضاعف الميزانية تدريجيًا.',
    ],
    metrics: ['LTV/CAC', 'فترة الاسترداد', 'التسرّب الشهري'],
  },
  {
    id: 'toc',
    name: 'نظرية القيود (Theory of Constraints)',
    source: { name: 'TOC Institute', url: 'https://www.tocinstitute.org' },
    keywords: ['تأخير', 'طاقة', 'اختناق', 'تشغيل', 'طلبات', 'تسليم', 'مخزون', 'جودة', 'فريق', 'إنتاجية', 'عمليات'],
    why: 'كل نظام له قيد واحد يحدد إنتاجه الكلي. تحسين ما ليس قيدًا لا يزيد المخرجات، بل يزيد المخزون والتوتر.',
    steps: [
      'حدّد القيد: أين تتوقف الطلبات أو تتراكم؟',
      'استغل القيد بالكامل: لا تتوقف مرحلته أبدًا.',
      'أخضع كل شيء آخر لإيقاع القيد.',
      'ارفع طاقة القيد بأقل استثمار (نوبة إضافية، أتمتة جزئية).',
      'أعد التقييم: القيد سينتقل إلى مكان آخر بعد الرفع.',
    ],
    metrics: ['الإنتاجية في الساعة', 'زمن الدورة', 'الطلبات المعلّقة'],
  },
  {
    id: 'root-cause',
    name: 'تحليل الجذور (A3 / 5 Whys)',
    source: { name: 'Toyota Kata / A3', url: 'https://www.toyota.co.jp/en/company/vision' },
    keywords: ['مشكلة', 'خطأ', 'شكوى', 'تكرر', 'فشل', 'سبب', 'أزمة', 'تسريب', 'انهيار', 'خلل'],
    why: 'معالجة العَرَض تُعيد المشكلة بعد أسبوع. السؤال «لماذا» خمس مرات يصل إلى سبب يمكن إصلاحه بنظام لا بجهد.',
    steps: [
      'اكتب الحالة الحالية بأرقام لا بوصف.',
      'اسأل «لماذا» خمس مرات دون القفز إلى الحل.',
      'اعزل السبب الجذري واختبره بتجربة صغيرة.',
      'أصلح النظام لا الشخص، وأضف إجراءً مضادًا للخطأ.',
      'قِس المؤشر أسبوعين للتأكد من عدم التكرار.',
    ],
    metrics: ['معدل تكرار المشكلة', 'زمن الحل', 'تكلفة العيوب'],
  },
  {
    id: 'mece',
    name: 'تفكيك MECE',
    source: { name: 'McKinsey — حل المشكلات', url: 'https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights' },
    keywords: ['قرار', 'استراتيجية', 'خيار', 'تحليل', 'مقارنة', 'توسع', 'سوق', 'دخول', 'خطة', 'أولوية'],
    why: 'المشكلة الكبيرة تُحلّ عندما تُقسَّم إلى أجزاء لا تتكرر ولا تترك فراغًا، ثم تُرتَّب بالأثر لا بالسهولة.',
    steps: [
      'اكتب السؤال بصيغة قرار واحد قابل للتنفيذ.',
      'فكّك إلى 3–5 فروع متمايزة تمامًا (MECE).',
      'قدّر أثر كل فرع وثقتك فيه (2×2).',
      'ابدأ بالفرع الأعلى أثرًا والأقل عدم يقين.',
      'خصّص 70% من الجهد للأثر و30% للتحقق.',
    ],
    metrics: ['أثر القرار', 'درجة اليقين', 'تكلفة التأجيل'],
  },
  {
    id: 'okr',
    name: 'تنفيذ OKR ونظام الإدارة',
    source: { name: 'Harvard Business Review', url: 'https://hbr.org' },
    keywords: ['فريق', 'موظف', 'إدارة', 'تنفيذ', 'هدف', 'مؤشر', 'اجتماع', 'ثقافة', 'قيادة', 'تحفيز', 'توظيف'],
    why: 'الاستراتيجية لا تفشل بسبب الفكرة، بل بسبب غياب هدف أسبوعي ومالك واحد لكل رقم.',
    steps: [
      'حدّد هدفًا واحدًا للربع (Objective) بلا أكثر.',
      'اكتب 3 نتائج قابلة للقياس (Key Results) بأرقام.',
      'أعطِ كل نتيجة مالكًا واحدًا وموعدًا.',
      'اجتماع أسبوعي 30 دقيقة: الرقم، العقبة، القرار.',
      'راجع النتائج كل ربع واترك ما لا يعمل.',
    ],
    metrics: ['إنجاز OKR', 'زمن القرار', 'معدل دوران الفريق'],
  },
  {
    id: 'cash',
    name: 'إدارة النقد والمدرج',
    source: { name: 'البنك المركزي السعودي — ساما', url: 'https://www.sama.gov.sa' },
    keywords: ['نقد', 'سيولة', 'مدرج', 'تمويل', 'ديون', 'راتب', 'رواتب', 'إفلاس', 'مصروف', 'ميزانية', 'استثمار'],
    why: 'الشركات لا تموت بسبب قلة الربح، بل بسبب نفاد النقد. المدرج يُحسب بالتدفق الشهري لا بالتوقعات السنوية.',
    steps: [
      'احسب صافي الحرق الشهري من كشف الحساب الفعلي.',
      'اقسم النقد المتاح على الحرق = المدرج بالأشهر.',
      'أجّل كل مصروف لا يعيد نقدًا خلال 90 يومًا.',
      'جهّز خطة تقليص 20% جاهزة قبل الحاجة إليها.',
      'أمّن خط تمويل أو دفعة مقدّمة من عميل كبير.',
    ],
    metrics: ['المدرج بالأشهر', 'صافي الحرق', 'أيام التحصيل'],
  },
  {
    id: 'growth-loop',
    name: 'حلقات النمو والتوزيع',
    source: { name: 'CB Insights', url: 'https://www.cbinsights.com' },
    keywords: ['نمو', 'تسويق', 'عملاء', 'انتشار', 'قناة', 'إعلان', 'مبيعات', 'تحويل', 'حملة', 'علامة'],
    why: 'القنوات المدفوعة تُشترى مرة واحدة، والحلقة تُنتج عملاء جددًا بلا تكلفة إضافية متناسبة.',
    steps: [
      'اختر قناة واحدة وقِس تحويلها أسبوعيًا.',
      'ابنِ سببًا للعميل ليُحيل غيره (قيمة، لا نقاط).',
      'قلّل زمن أول قيمة يراها العميل الجديد.',
      'قِس التسرّب قبل زيادة الإنفاق.',
      'لا تفتح قناة ثانية قبل أن تصبح الأولى رابحة.',
    ],
    metrics: ['معدل التحويل', 'تكلفة الاكتساب', 'الإحالات'],
  },
  {
    id: 'pricing',
    name: 'التسعير وبناء العرض',
    source: { name: 'BCG — التسعير', url: 'https://www.bcg.com/publications' },
    keywords: ['تسعير', 'سعر', 'باقة', 'خصم', 'منافس', 'قيمة', 'اشتراك', 'خطة', 'عرض'],
    why: 'السعر هو أسرع رافعة للربح. رفع السعر 5% يرفع هامش التشغيل أكثر من خفض التكلفة 5% في معظم النماذج.',
    steps: [
      'حدّد القيمة الاقتصادية التي يحصل عليها العميل بالريال.',
      'سعّر نسبة من هذه القيمة لا نسبة من تكلفتك.',
      'أنشئ ثلاث باقات: صغيرة، رابحة، ومرساة عالية.',
      'امنع الخصم؛ استبدله بمقابل (مدة، كمية، حالة استخدام).',
      'اختبر زيادة 10% على شريحة جديدة قبل التعميم.',
    ],
    metrics: ['متوسط الإيراد للعميل', 'هامش المساهمة', 'معدل التخفيض'],
  },
];

const INTENT_KEYWORDS = {
  macro: ['تضخم', 'ناتج', 'بطالة', 'سكان', 'اقتصاد', 'فائدة', 'دولار', 'سوق', 'دولة', 'مؤشر', 'نمو اقتصادي'],
  plan: ['اكتب', 'خطة', 'كتاب', 'دراسة جدوى', 'مشروع', 'شركة', 'فكرة'],
  problem: ['مشكلة', 'خسارة', 'تدهور', 'انخفاض', 'لا يبيع', 'تأخير', 'شكاوى', 'أزمة', 'فشل', 'تسريب'],
  strategy: ['أدخل', 'توسع', 'منافس', 'استراتيجية', 'قرار', 'أولوية', 'ميزة', 'تموضع'],
};

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[إأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function detectIntent(message) {
  const m = normalize(message);
  const scores = {};
  for (const [intent, words] of Object.entries(INTENT_KEYWORDS)) {
    scores[intent] = words.reduce((acc, w) => acc + (m.includes(normalize(w)) ? 1 : 0), 0);
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] > 0 ? best[0] : 'general';
}

export function pickFramework(message) {
  const m = normalize(message);
  let best = null;
  let bestScore = 0;
  for (const fw of FRAMEWORKS) {
    const score = fw.keywords.reduce((acc, k) => acc + (m.includes(normalize(k)) ? 1 : 0), 0);
    if (score > bestScore) {
      best = fw;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best : FRAMEWORKS[1];
}

function money(value, currency) {
  const n = Math.round(Number(value) || 0);
  return `${n.toLocaleString('en-US')} ${currency}`;
}

function contextNumbers({ sectorId, marketId, capital, currency }) {
  if (!sectorId && !marketId) return null;
  try {
    const f = buildFinancials({
      sector: getSector(sectorId),
      market: getMarket(marketId),
      capital: Number(capital) || 500000,
      currency: currency || 'SAR',
      seed: 21,
    });
    return {
      price: money(f.price, f.currency),
      breakEven: `${f.breakEvenUnits.toLocaleString('en-US')} وحدة/شهر`,
      runway: `${f.runwayMonths} شهرًا`,
      ltvCac: `${f.ltvCacRatio.toFixed(1)}x`,
      tam: `${Math.round(f.market.tam / 1e6).toLocaleString('en-US')} مليون ${f.currency}`,
      year3: money(f.year3?.revenue ?? 0, f.currency),
      raw: f,
    };
  } catch {
    return null;
  }
}

function localAnswer({ message, framework, intent, macro, numbers, marketName, sectorName }) {
  const lines = [];
  const intro =
    intent === 'macro'
      ? `قبل أي قرار، هذه هي الصورة الاقتصادية الحقيقية${marketName ? ` في ${marketName}` : ''}:`
      : `سأتعامل مع سؤالك كخبير إدارة واقتصاد، وبمنهجية قابلة للتنفيذ لا كلامًا عامًا:`;
  lines.push(intro);

  if (macro) {
    const live = macro.indicators.filter((i) => !i.estimated && i.value !== null).slice(0, 5);
    if (live.length) {
      lines.push(
        `**البيانات (${macro.live ? 'حية من البنك الدولي' : 'تقديرات مرجعية'})**: ` +
          live.map((i) => `${i.name}: ${i.display}${i.year ? ` (${i.year})` : ''}`).join(' · '),
      );
    }
    if (!macro.live) lines.push('تنبيه: تعذّر جلب البيانات الحية الآن؛ الأرقام تقديرية وليست رسمية.');
  }

  if (numbers) {
    lines.push(
      `**أرقام مشروعك الحالية${sectorName ? ` في ${sectorName}` : ''}**: السعر المقترح ${numbers.price} · نقطة التعادل ${numbers.breakEven} · المدرج النقدي ${numbers.runway} · LTV/CAC ${numbers.ltvCac} · حجم السوق ${numbers.tam}.`,
    );
  }

  lines.push(`**التشخيص**: ${framework.why}`);

  lines.push('**خطة العمل — 5 خطوات**:');
  framework.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));

  lines.push(`**المؤشرات التي تراقبها أسبوعيًا**: ${framework.metrics.join(' · ')}.`);

  if (intent === 'problem') {
    lines.push(
      '**قاعدة حاسمة**: لا تقبل حلًا بلا رقم قبل وبعد. إن لم تستطع قياس المشكلة، فأنت تدير انطباعًا لا عملًا.',
    );
  }
  if (intent === 'plan') {
    lines.push(
      '**الخطوة التالية**: انتقل إلى «الاستوديو» واكتب اسم المشروع؛ سأولّد لك كتابًا أو خطة عمل كاملة بنفس هذه الأرقام والأطر، مع نموذج مالي لخمس سنوات.',
    );
  }

  const actions = [
    `طبّق «${framework.name}» على مشكلتك اليوم بمؤشر واحد قابل للقياس.`,
    intent === 'macro' ? 'حدّث بيانات السوق قبل اتخاذ قرار الاستثمار.' : 'اربط كل قرار برقم قبل/بعد.',
    'افتح الاستوديو لتوليد خطة تنفيذية كاملة بأرقام مشروعك.',
  ];

  const followUps = [
    'كيف أحدّد التكلفة الحقيقية للوحدة؟',
    'ما أول ثلاث خطوات لتقليل التسرّب؟',
    'كيف أبني نموذجًا ماليًا لخمس سنوات؟',
    'أي قناة اكتساب أبدأ بها بميزانية محدودة؟',
  ];

  return { answer: lines.join('\n\n'), actions, followUps };
}

function systemPrompt(framework, macroText, numbers) {
  return `أنت مستشار متخصص في حل المشاكل وإدارة الأعمال والاقتصاد، بأسلوب إيلون ماسك: مبادئ أولى، أرقام، بلا حشو ولا مجاملات.
قواعدك:
- ابدأ بالتشخيص ثم خطة من 5 خطوات قابلة للتنفيذ ومؤشرات قياس.
- استخدم الأرقام المعطاة حرفيًا ولا تخترع أرقامًا جديدة.
- اذكر المخاطر والقيد الحاكم في النظام.
- أجب بالعربية الفصحى المبسطة في 3–6 فقرات قصيرة، دون مقدمات ترحيبية.
- إن طُلب منك خطة أو كتاب، أرشد المستخدم لتوليده من الاستوديو مع ملخص تنفيذي.
الإطار المرجعي: ${framework.name} — ${framework.why}
بيانات الاقتصاد الكلي: ${macroText || 'غير متاحة الآن'}
أرقام المشروع: ${numbers ? JSON.stringify(numbers) : 'غير محددة'}`;
}

export async function advise({ message, marketId = 'sa', sectorId, capital, currency, history = [] }) {
  const text = String(message || '').trim().slice(0, 2000);
  if (!text) {
    return { error: 'اكتب سؤالك أولًا.' };
  }

  const intent = detectIntent(text);
  const framework = pickFramework(text);
  const macro = await fetchMacro(marketId);
  const numbers = contextNumbers({ sectorId, marketId, capital, currency });
  const marketName = getMarket(marketId)?.name;
  const sectorName = getSector(sectorId)?.name;

  const citations = [
    framework.source,
    ...macro.sources,
    { name: 'Harvard Business Review', url: 'https://hbr.org' },
  ].filter((c, i, arr) => arr.findIndex((x) => x.url === c.url) === i);

  const cfg = aiConfig();
  const local = localAnswer({ message: text, framework, intent, macro, numbers, marketName, sectorName });

  if (!cfg.configured) {
    return {
      ...local,
      engine: 'local',
      intent,
      framework: { id: framework.id, name: framework.name, why: framework.why, steps: framework.steps, metrics: framework.metrics },
      macro: { live: macro.live, marketName: macro.marketName, note: macro.note, indicators: macro.indicators.slice(0, 6) },
      citations,
      notice: 'يعمل المستشار بالمحرّك الاستشاري المحلي. أضف AI_API_KEY في إعدادات البيئة لتفعيل صياغة أعمق بنفس الأطر والمصادر.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.6,
        max_tokens: 1200,
        messages: [
          { role: 'system', content: systemPrompt(framework, macroSummary(macro), numbers) },
          ...history
            .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
            .slice(-6)
            .map((h) => ({ role: h.role, content: h.content.slice(0, 1200) })),
          { role: 'user', content: text },
        ],
      }),
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 200);
      return {
        ...local,
        engine: 'local',
        intent,
        framework: { id: framework.id, name: framework.name, why: framework.why, steps: framework.steps, metrics: framework.metrics },
        macro: { live: macro.live, marketName: macro.marketName, note: macro.note, indicators: macro.indicators.slice(0, 6) },
        citations,
        notice: `مزوّد الذكاء الاصطناعي رفض الطلب (HTTP ${res.status}). ${detail}`,
      };
    }

    const payload = await res.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (!content || String(content).trim().length < 40) {
      return {
        ...local,
        engine: 'local',
        intent,
        framework: { id: framework.id, name: framework.name, why: framework.why, steps: framework.steps, metrics: framework.metrics },
        macro: { live: macro.live, marketName: macro.marketName, note: macro.note, indicators: macro.indicators.slice(0, 6) },
        citations,
        notice: 'رد المزوّد كان قصيرًا أو غير صالح؛ استُخدم المحرّك المحلي.',
      };
    }

    return {
      answer: String(content).trim(),
      actions: local.actions,
      followUps: local.followUps,
      engine: 'ai',
      intent,
      framework: { id: framework.id, name: framework.name, why: framework.why, steps: framework.steps, metrics: framework.metrics },
      macro: { live: macro.live, marketName: macro.marketName, note: macro.note, indicators: macro.indicators.slice(0, 6) },
      citations,
      notice: null,
    };
  } catch (err) {
    const reason = err?.name === 'AbortError' ? 'انتهت مهلة الرد' : err?.message || 'خطأ غير معروف';
    return {
      ...local,
      engine: 'local',
      intent,
      framework: { id: framework.id, name: framework.name, why: framework.why, steps: framework.steps, metrics: framework.metrics },
      macro: { live: macro.live, marketName: macro.marketName, note: macro.note, indicators: macro.indicators.slice(0, 6) },
      citations,
      notice: `تعذّر الوصول للمزوّد (${reason})؛ استُخدم المحرّك الاستشاري المحلي.`,
    };
  } finally {
    clearTimeout(timer);
  }
}
