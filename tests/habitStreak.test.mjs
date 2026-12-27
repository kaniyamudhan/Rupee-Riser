import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateHabitStreak } from '../src/lib/habitStreak.ts'

function log(date, completed = true) {
  return { id: date, habitId: 'habit-1', date, completed, createdAt: 0 }
}

test('recalculates current and best streak from consecutive dates', () => {
  assert.deepEqual(
    calculateHabitStreak([log('2026-12-15'), log('2026-12-16'), log('2026-12-17')], '2026-12-17'),
    { currentStreak: 3, bestStreak: 3 }
  )
})

test('does not count nonconsecutive dates toward the current streak', () => {
  assert.deepEqual(
    calculateHabitStreak([log('2026-12-14'), log('2026-12-16'), log('2026-12-17')], '2026-12-17'),
    { currentStreak: 2, bestStreak: 2 }
  )
})

test('keeps a streak alive when the last completion was yesterday', () => {
  assert.deepEqual(
    calculateHabitStreak([log('2026-12-15'), log('2026-12-16')], '2026-12-17'),
    { currentStreak: 2, bestStreak: 2 }
  )
})

test('expires a current streak after a missed day but retains the best streak', () => {
  assert.deepEqual(
    calculateHabitStreak([log('2026-12-14'), log('2026-12-15'), log('2026-12-17')], '2026-12-17'),
    { currentStreak: 1, bestStreak: 2 }
  )
})

test('ignores incomplete, future, and malformed dates', () => {
  assert.deepEqual(
    calculateHabitStreak([
      log('2026-12-16', false),
      log('2026-12-18'),
      log('2026-02-30')
    ], '2026-12-17'),
    { currentStreak: 0, bestStreak: 0 }
  )
})

test('deduplicates completions for the same date', () => {
  assert.deepEqual(
    calculateHabitStreak([log('2026-12-17'), log('2026-12-17')], '2026-12-17'),
    { currentStreak: 1, bestStreak: 1 }
  )
})
