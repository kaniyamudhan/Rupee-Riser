export function formatMoney(amount: number, currency = 'INR', locale = 'en-IN'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: 0
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString()}`
  }
}

export function formatCompact(amount: number, currency = 'INR', locale = 'en-IN'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(amount)
  } catch {
    return formatMoney(amount, currency, locale)
  }
}

export function sum(values: number[]): number {
  let total = 0
  for (const v of values) total += Math.round(v*100)
  return total/100
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}
