const CURRENCY_SYMBOL: Record<string, string> = {
  SAR: 'ر.س',
  AED: 'د.إ',
  EGP: 'ج.م',
  MAD: 'د.م',
  USD: '$',
  EUR: '€',
};

export function money(value: number, currency = 'SAR'): string {
  const symbol = CURRENCY_SYMBOL[currency] || currency;
  const abs = Math.abs(value);
  const nf = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n);
  if (abs >= 1e9) return `${nf(value / 1e9)} مليار ${symbol}`;
  if (abs >= 1e6) return `${nf(value / 1e6)} مليون ${symbol}`;
  if (abs >= 1e3) return `${nf(value / 1e3)} ألف ${symbol}`;
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} ${symbol}`;
}

export function num(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function dateAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function readingTime(words: number): string {
  const minutes = Math.max(3, Math.round(words / 190));
  return `${minutes} دقيقة قراءة`;
}
