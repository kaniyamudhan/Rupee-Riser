export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function todayISO(): string {
  return toISO(new Date())
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7)
}

export function monthLabel(key: string, locale = 'en-US'): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric'
  })
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, (m ?? 1) - 1 + delta, 1)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`
}

export function shiftDay(iso: string, deltaDays: number): string {
  const d = parseISO(iso)
  d.setDate(d.getDate() + deltaDays)
  return toISO(d)
}

export function daysInMonth(key: string): number {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m ?? 1, 0).getDate()
}

export interface GridDay {
  iso: string
  inMonth: boolean
  day: number
}

const WEEK_START = 0

export function monthGrid(key: string): GridDay[] {
  const [y, m] = key.split('-').map(Number)
  const first = new Date(y, (m ?? 1) - 1, 1)
  const offset = (first.getDay() - WEEK_START + 7) % 7
  const cells: GridDay[] = []
  const start = new Date(y, (m ?? 1) - 1, 1 - offset)
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const iso = toISO(d)
    cells.push({ iso, inMonth: iso.slice(0, 7) === key, day: d.getDate() })
  }
  return cells
}

export function weekdayLabels(locale = 'en-US'): string[] {
  const base = new Date(2024, 0, 7)
  return Array.from({ length: 7 }, (_, i) =>
    new Date(base.getFullYear(), base.getMonth(), base.getDate() + i).toLocaleDateString(
      locale,
      { weekday: 'short' }
    )
  )
}

export function formatDayLabel(iso: string, locale = 'en-US'): string {
  const d = parseISO(iso)
  const today = todayISO()
  const yesterday = toISO(new Date(Date.now() - 86400000))
  if (iso === today) return 'Today'
  if (iso === yesterday) return 'Yesterday'
  return d.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  })
}
