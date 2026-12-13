import type { Work } from '../types';
import { money } from './format';

export function workToMarkdown(work: Work): string {
  const cur = work.financials.currency;
  const lines: string[] = [];
  lines.push(`# ${work.title}`);
  lines.push(`### ${work.subtitle}`);
  lines.push('');
  lines.push(`> ${work.kindName} · قطاع ${work.sector.name} · سوق ${work.market.name} · شخصية ${work.persona.name}`);
  lines.push('');
  lines.push('## الملخص التنفيذي');
  for (const p of work.executiveSummary) lines.push('', p);

  lines.push('', '## المبادئ الحاكمة');
  for (const p of work.principles) lines.push(`- ${p}`);

  lines.push('', '## المحتويات');
  for (const ch of work.chapters) lines.push(`${ch.number}. ${ch.title}`);

  for (const ch of work.chapters) {
    lines.push('', `## ${ch.kicker}: ${ch.title}`);
    if (ch.summary) lines.push('', `*${ch.summary}*`);
    for (const s of ch.sections) {
      lines.push('', `### ${s.heading}`);
      for (const p of s.body || []) lines.push('', p);
      for (const b of s.bullets || []) lines.push(`- ${b}`);
    }
  }

  const f = work.financials;
  lines.push('', '## النموذج المالي');
  lines.push('', `- رأس المال: ${money(f.capital, cur)}`);
  lines.push(`- السعر للوحدة: ${money(f.price, cur)} · الهامش الإجمالي: ${f.grossMarginPct}%`);
  lines.push(`- تكلفة الاستحواذ: ${money(f.cac, cur)} · القيمة الدائمة: ${money(f.ltv, cur)} · النسبة: ${f.ltvCacRatio}x`);
  lines.push(`- نقطة التعادل: ${f.breakEvenUnits} وحدة شهريًا`);
  lines.push(`- السوق: TAM ${money(f.market.tam, cur)} · SAM ${money(f.market.sam, cur)} · SOM ${money(f.market.som, cur)}`);
  lines.push('', '| السنة | العملاء | الإيراد | EBITDA | النقد |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const y of f.projections) {
    lines.push(`| ${y.year} | ${y.customers} | ${money(y.revenue, cur)} | ${money(y.ebitda, cur)} | ${money(y.endCash, cur)} |`);
  }

  lines.push('', '## خطة التنفيذ');
  for (const p of work.actionPlan) {
    lines.push('', `### ${p.phase} — ${p.focus}`);
    for (const d of p.deliverables) lines.push(`- ${d}`);
  }

  lines.push('', '## المخاطر');
  lines.push('', '| الخطر | الأثر | الإشارة المبكرة | التخفيف |');
  lines.push('| --- | --- | --- | --- |');
  for (const r of work.risks) lines.push(`| ${r.risk} | ${r.impact} | ${r.signal} | ${r.mitigation} |`);

  lines.push('', '## لوحة المؤشرات');
  lines.push('', '| المؤشر | الهدف | المالك | التكرار |');
  lines.push('| --- | --- | --- | --- |');
  for (const k of work.kpis) lines.push(`| ${k.name} | ${k.target} | ${k.owner} | ${k.cadence} |`);

  lines.push('', '---', `مُولَّد بواسطة ملايين AI — ${work.meta.note}`);
  return lines.join('\n');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadMarkdown(work: Work): void {
  const blob = new Blob([workToMarkdown(work)], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${work.title.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60)}.md`);
}

export function downloadJson(work: Work): void {
  const blob = new Blob([JSON.stringify(work, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${work.id}.json`);
}
