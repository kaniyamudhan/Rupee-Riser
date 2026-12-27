import type { Category } from '../types'

export function applyBudgetBackup(
  localCategories: Category[],
  backupCategories: Category[],
  mode: 'replace' | 'merge'
): Category[] {
  const incomingBudgets = new Map(backupCategories.map((category) => [category.id, category.monthlyBudget]))

  return localCategories.map((category) => {
    if (!incomingBudgets.has(category.id) && mode === 'merge') return category
    const monthlyBudget = incomingBudgets.get(category.id)
    if (monthlyBudget === undefined) {
      const withoutBudget = { ...category }
      delete withoutBudget.monthlyBudget
      return withoutBudget
    }
    return { ...category, monthlyBudget }
  })
}
