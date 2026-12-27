import type { Goal, Habit } from '../types'

export function isUntouchedStarterGoal(goal: Goal): boolean {
  return (
    (goal.title === 'Emergency Fund' &&
      goal.targetAmount === 50_000 &&
      goal.savedAmount === 0 &&
      goal.category === 'Safety' &&
      goal.icon === '🛡️' &&
      goal.notes === '3-6 months essential expenses safety cushion') ||
    (goal.title === 'New Bike / Vehicle Fund' &&
      goal.targetAmount === 100_000 &&
      goal.savedAmount === 0 &&
      goal.category === 'Mobility' &&
      goal.icon === '🏍️' &&
      goal.notes === 'Down payment for dream vehicle')
  ) && !goal.isCompleted
}

export function isUntouchedStarterHabit(habit: Habit): boolean {
  const starterHabits = [
    { name: 'Track Daily Expenses', description: 'Log all expenses and UPI payments', timeOfDay: 'evening', reminderTime: '21:00' },
    { name: 'Drink 8 Glasses of Water', description: 'Stay refreshed and healthy', timeOfDay: 'anytime' },
    { name: 'Morning Workout / Walk', description: 'At least 30 mins physical activity', timeOfDay: 'morning', reminderTime: '07:00' },
    { name: 'Read or Upskill for 20 mins', description: 'Financial literacy or tech skills', timeOfDay: 'evening' }
  ]

  return starterHabits.some((starter) =>
    habit.name === starter.name &&
    habit.description === starter.description &&
    habit.frequency === 'daily' &&
    habit.timeOfDay === starter.timeOfDay &&
    habit.reminderTime === starter.reminderTime &&
    habit.currentStreak === 0 &&
    habit.bestStreak === 0 &&
    !habit.isArchived
  )
}
