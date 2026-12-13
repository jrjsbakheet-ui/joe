import type { Financials } from '../types';
import { money, num } from '../lib/format';
import { BarChart } from './Charts';

export function FinancePanel({ f }: { f: Financials }) {
  const cur = f.currency;
  const revenueSeries = f.projections.map((p) => ({ label: `س${p.year}`, value: p.revenue, tone: 'gold' as const }));
  const ebitdaSeries = f.projections.map((p) => ({ label: `س${p.year}`, value: p.ebitda, tone: 'emerald' as const }));

  return (
    <div className="finance-panel">
      <div className="metric-grid">
        <Metric label="حجم السوق (TAM)" value={money(f.market.tam, cur)} hint={`SAM ${money(f.market.sam, cur)} · SOM ${money(f.market.som, cur)}`} />
        <Metric label="هدف الحصة السوقية" value={`${f.market.somSharePct}%`} hint="من السوق القابل للخدمة في 3 سنوات" />
        <Metric label="السعر للوحدة" value={money(f.price, cur)} hint={`هامش إجمالي ${f.grossMarginPct}%`} />
        <Metric label="تكلفة الاستحواذ" value={money(f.cac, cur)} hint={`استرداد ${f.paybackMonths} شهرًا`} />
        <Metric label="القيمة الدائمة" value={money(f.ltv, cur)} hint={`LTV/CAC = ${f.ltvCacRatio}x`} />
        <Metric label="نقطة التعادل" value={`${num(f.breakEvenUnits)} وحدة/شهر`} hint={`تكاليف ثابتة ${money(f.fixedMonthly, cur)}`} />
        <Metric
          label="أول شهر ربح"
          value={f.breakEvenMonth ? `الشهر ${f.breakEvenMonth}` : 'بعد 60 شهرًا'}
          hint={f.runwayMonths ? `نفاد السيولة المتوقع: الشهر ${f.runwayMonths}` : 'السيولة تكفي لأكثر من 5 سنوات'}
        />
        <Metric label="التسرّب الشهري" value={`${f.churnPct}%`} hint="كل نقطة تخفيض ترفع القيمة الدائمة" />
      </div>

      <div className="chart-row">
        <div className="chart-card">
          <h4>الإيراد المتوقع (5 سنوات)</h4>
          <BarChart data={revenueSeries} formatValue={(v) => money(v, cur)} />
        </div>
        <div className="chart-card">
          <h4>EBITDA المتوقع</h4>
          <BarChart data={ebitdaSeries} formatValue={(v) => money(v, cur)} />
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>السنة</th>
              <th>العملاء النشطون</th>
              <th>الإيراد</th>
              <th>EBITDA</th>
              <th>النقد نهاية السنة</th>
            </tr>
          </thead>
          <tbody>
            {f.projections.map((p) => (
              <tr key={p.year}>
                <td>السنة {p.year}</td>
                <td>{num(p.customers)}</td>
                <td>{money(p.revenue, cur)}</td>
                <td className={p.ebitda >= 0 ? 'positive' : 'negative'}>{money(p.ebitda, cur)}</td>
                <td className={p.endCash >= 0 ? 'positive' : 'negative'}>{money(p.endCash, cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="two-col">
        <div className="panel-block">
          <h4>تخصيص رأس المال</h4>
          <ul className="alloc-list">
            {f.allocation.map((a) => (
              <li key={a.label}>
                <div className="alloc-head">
                  <span>{a.label}</span>
                  <span>{money(a.amount, cur)} · {Math.round(a.pct * 100)}%</span>
                </div>
                <div className="alloc-bar">
                  <div className="alloc-fill" style={{ width: `${a.pct * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel-block">
          <h4>السيناريوهات</h4>
          <ul className="scenario-list">
            {f.scenarios.map((s) => (
              <li key={s.name}>
                <div className="scenario-head">
                  <strong>{s.name}</strong>
                  <span className="badge-soft">{Math.round(s.probability * 100)}% احتمال</span>
                </div>
                <p className="scenario-note">{s.note}</p>
                <div className="scenario-numbers">
                  <span>إيراد السنة 3: {money(s.year3Revenue, cur)}</span>
                  <span className={s.year3Ebitda >= 0 ? 'positive' : 'negative'}>EBITDA: {money(s.year3Ebitda, cur)}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="sensitivity">{f.sensitivity.note}</p>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      {hint ? <span className="metric-hint">{hint}</span> : null}
    </div>
  );
}
