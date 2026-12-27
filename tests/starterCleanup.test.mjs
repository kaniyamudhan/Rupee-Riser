import assert from 'node:assert/strict'
import test from 'node:test'
import { isUntouchedStarterGoal, isUntouchedStarterHabit } from '../src/lib/starterCleanup.ts'

test('identifies only the untouched goals previously inserted by the app', () => {
  const seededGoal = {
    id: 'goal-1', title: 'Emergency Fund', targetAmount: 50000, savedAmount: 0,
    category: 'Safety', icon: '🛡️', notes: '3-6 months essential expenses safety cushion',
    color: '#635BFF', createdAt: 1
  }
  assert.equal(isUntouchedStarterGoal(seededGoal), true)
  assert.equal(isUntouchedStarterGoal({ ...seededGoal, savedAmount: 1 }), false)
  assert.equal(isUntouchedStarterGoal({ ...seededGoal, title: 'My Emergency Fund' }), false)
})

test('identifies only untouched app-provided habits', () => {
  const seededHabit = {
    id: 'habit-1', name: 'Drink 8 Glasses of Water', description: 'Stay refreshed and healthy',
    icon: '💧', color: '#60A5FA', frequency: 'daily', timeOfDay: 'anytime',
    currentStreak: 0, bestStreak: 0, createdAt: 1
  }
  assert.equal(isUntouchedStarterHabit(seededHabit), true)
  assert.equal(isUntouchedStarterHabit({ ...seededHabit, currentStreak: 1 }), false)
  assert.equal(isUntouchedStarterHabit({ ...seededHabit, name: 'Drink water' }), false)
})
