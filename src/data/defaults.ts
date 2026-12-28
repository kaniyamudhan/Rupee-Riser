import type { Account, Category, Badge } from '../types'
import { uid } from '../lib/id'

export const EXPENSE_COLORS = [
  '#397655', '#FF9F43', '#22C55E', '#F472B6', '#55A58E',
  '#A1C96D', '#F59E0B', '#235442', '#DC2626', '#14B8A6'
]

export function buildDefaultCategories(): Category[] {
  const expense: Array<[string, string]> = [
    ['Food & Dining', 'Soup'],
    ['Groceries & Ration', 'ShoppingCart'],
    ['Transport & Fuel', 'Bus'],
    ['Rent & Housing', 'House'],
    ['Electricity & Bills', 'Lightbulb'],
    ['EMI & Loans', 'CreditCard'],
    ['Shopping', 'ShoppingBag'],
    ['Healthcare & Medicines', 'Pill'],
    ['Family & Parents', 'Users'],
    ['Education & Courses', 'Library'],
    ['Entertainment & OTT', 'Popcorn'],
    ['Travel & Trips', 'Plane'],
    ['Gifts & Celebrations', 'Gift'],
    ['Investments & SIP', 'TrendingUp'],
    ['Miscellaneous', 'Package']
  ]
  const income: Array<[string, string]> = [
    ['Salary', 'BriefcaseBusiness'],
    ['Freelance & Projects', 'Laptop'],
    ['Business Income', 'Store'],
    ['Dividends & Returns', 'TrendingUp'],
    ['Rental Income', 'Building'],
    ['Cashback & Rewards', 'Gift'],
    ['Other Income', 'Banknote']
  ]
  const out: Category[] = []
  expense.forEach(([name, icon], i) =>
    out.push({
      id: uid('cat'),
      name,
      kind: 'expense',
      icon,
      color: EXPENSE_COLORS[i % EXPENSE_COLORS.length]!,
      order: i
    })
  )
  income.forEach(([name, icon], i) =>
    out.push({
      id: uid('cat'),
      name,
      kind: 'income',
      icon,
      color: '#22C55E',
      order: 100 + i
    })
  )
  return out
}

export function buildDefaultAccounts(): Account[] {
  return [
    {
      id: uid('acc'),
      name: 'Primary Bank (UPI)',
      type: 'bank',
      openingBalance: 0,
      currency: 'INR',
      color: '#397655',
      createdAt: Date.now()
    },
    {
      id: uid('acc'),
      name: 'Cash in Hand',
      type: 'cash',
      openingBalance: 0,
      currency: 'INR',
      color: '#22C55E',
      createdAt: Date.now()
    },
    {
      id: uid('acc'),
      name: 'Credit Card',
      type: 'card',
      openingBalance: 0,
      currency: 'INR',
      color: '#FF9F43',
      createdAt: Date.now()
    },
    {
      id: uid('acc'),
      name: 'Emergency Savings',
      type: 'savings',
      openingBalance: 0,
      currency: 'INR',
      color: '#235442',
      createdAt: Date.now()
    }
  ]
}

export function buildDefaultBadges(): Badge[] {
  return [
    {
      id: 'first_transaction',
      title: 'First ledger entry',
      description: 'Log your very first transaction in Rupee Raiser',
      icon: 'Coins',
      unlocked: false
    },
    {
      id: 'streak_3',
      title: 'Spark Ignited',
      description: 'Reach a 3-day active activity streak',
      icon: 'Flame',
      unlocked: false
    },
    {
      id: 'streak_7',
      title: '7-Day Champion',
      description: 'Complete 7 consecutive days of progress',
      icon: 'Zap',
      unlocked: false
    },
    {
      id: 'streak_30',
      title: 'Monthly Master',
      description: 'Achieve a legendary 30-day streak',
      icon: 'Crown',
      unlocked: false
    },
    {
      id: 'goal_getter',
      title: 'Goal Crusher',
      description: 'Complete your first savings goal milestone',
      icon: 'Target',
      unlocked: false
    },
    {
      id: 'vault_keeper',
      title: 'Vault Guardian',
      description: 'Safely store an important document in your vault',
      icon: 'ShieldCheck',
      unlocked: false
    }
  ]
}

export const ACCOUNT_TYPE_LABELS: Record<Account['type'], string> = {
  cash: 'Cash',
  bank: 'Bank Account',
  card: 'Credit Card',
  savings: 'Savings',
  investment: 'Investment',
  loan: 'Loan / Debt',
  insurance: 'Insurance',
  realestate: 'Real Estate',
  other: 'Other'
}

export const ASSET_TYPES: Account['type'][] = ['cash', 'bank', 'savings', 'investment', 'insurance', 'realestate']
export const LIABILITY_TYPES: Account['type'][] = ['card', 'loan']
