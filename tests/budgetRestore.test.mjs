import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyBudgetBackup } from '../src/lib/budgetRestore.ts'

const local = [
  { id: 'food', name: 'Groceries', kind: 'expense', icon: '🥕', color: 'green', monthlyBudget: 400 },
  { id: 'travel', name: 'Travel Local', kind: 'expense', icon: '🚲', color: 'blue', monthlyBudget: 250 },
  { id: 'salary', name: 'Salary', kind: 'income', icon: '💼', color: 'gold' }
]

const backup = [
  { id: 'food', name: 'Old Food Name', kind: 'expense', icon: '🍔', color: 'red', monthlyBudget: 600 },
  { id: 'travel', name: 'Old Travel Name', kind: 'expense', icon: '🚕', color: 'orange' },
  { id: 'salary', name: 'Old Salary Name', kind: 'income', icon: '💰', color: 'yellow' }
]

test('budget restore updates budgets without replacing category metadata', () => {
  const result = applyBudgetBackup(local, backup, 'replace')
  assert.deepEqual(result, [
    { ...local[0], monthlyBudget: 600 },
    { id: 'travel', name: 'Travel Local', kind: 'expense', icon: '🚲', color: 'blue' },
    local[2]
  ])
  assert.equal(result[0].name, 'Groceries')
  assert.equal(result[0].icon, '🥕')
})

test('merge preserves local budgets when a category is absent from the backup', () => {
  const result = applyBudgetBackup(local, [backup[0]], 'merge')
  assert.deepEqual(result, [
    { ...local[0], monthlyBudget: 600 },
    local[1],
    local[2]
  ])
})

test('replace clears a local budget omitted by the backup', () => {
  const result = applyBudgetBackup(local, [backup[0]], 'replace')
  assert.equal(result[1].monthlyBudget, undefined)
  assert.equal(result[1].name, 'Travel Local')
})
