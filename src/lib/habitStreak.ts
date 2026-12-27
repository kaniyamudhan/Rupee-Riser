import type { HabitLog } from '../types'

const DAY_MS = 86_400_000

function dayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const value = Date.parse(`${date}T00:00:00.000Z`)
  if (!Number.isFinite(value)) return null
  const normalized = new Date(value).toISOString().slice(0, 10)
  return normalized === date ? value / DAY_MS : null
}

/** Derive streaks from completed calendar dates instead of mutation count. */
export function calculateHabitStreak(logs: HabitLog[], today: string, weekdays=[0,1,2,3,4,5,6]): {
  currentStreak: number
  bestStreak: number
} {
  const todayNumber = dayNumber(today)
  if (todayNumber === null) return { currentStreak: 0, bestStreak: 0 }

  const scheduled=(day:number)=>weekdays.includes(new Date(day*DAY_MS).getUTCDay())
  const prior=(day:number)=>{
    for(let gap=1;gap<=7;gap++)if(scheduled(day-gap))return day-gap
    return -Infinity
  }
  const completedDays = new Set<number>()
  for (const log of logs) {
    if (!log.completed) continue
    const day = dayNumber(log.date)
    if (day !== null && day <= todayNumber && scheduled(day)) completedDays.add(day)
  }

  const orderedDays = [...completedDays].sort((a, b) => a - b)
  let bestStreak = 0
  let run = 0
  let previous: number | undefined
  for (const day of orderedDays) {
    run = previous !== undefined && prior(day) === previous ? run + 1 : 1
    bestStreak = Math.max(bestStreak, run)
    previous = day
  }

  let currentStreak = 0
  const latestDay = orderedDays[orderedDays.length - 1]
  // A streak remains current through today if the most recent completion was yesterday.
  if (latestDay !== undefined && latestDay >= prior(todayNumber)) {
    let day = latestDay
    while (completedDays.has(day)) {
      currentStreak += 1
      day = prior(day)
    }
  }

  return { currentStreak, bestStreak }
}
