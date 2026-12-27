export interface DailyQuote {
  quote: string
  author: string
}

export const FINANCIAL_QUOTES: DailyQuote[] = [
  { quote: 'Small savings today build unstoppable freedom tomorrow.', author: 'Rupee Raiser' },
  { quote: 'Give every rupee a clear purpose before you spend it.', author: 'Warren Buffett' },
  { quote: 'Financial peace isn’t the acquisition of stuff; it’s learning to live on less than you make.', author: 'Dave Ramsey' },
  { quote: 'Do not save what is left after spending, but spend what is left after saving.', author: 'Warren Buffett' },
  { quote: 'Consistency in small habits creates massive wealth over time.', author: 'James Clear' },
  { quote: 'A budget is telling your money where to go instead of wondering where it went.', author: 'John C. Maxwell' },
  { quote: 'Every wise financial decision moves you one step closer to independence.', author: 'Rupee Raiser' },
  { quote: 'Wealth consists not in having great possessions, but in having few wants.', author: 'Epictetus' },
  { quote: 'The habit of saving is itself an education; it fosters every virtue.', author: 'T.T. Munger' },
  { quote: 'Rich people invest in time, poor people invest in money.', author: 'Warren Buffett' },
  { quote: 'Beware of little expenses; a small leak will sink a great ship.', author: 'Benjamin Franklin' },
  { quote: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
  { quote: 'Focus on building assets that work for you while you sleep.', author: 'Robert Kiyosaki' },
  { quote: 'Track your money diligently; awareness is the foundation of wealth.', author: 'Rupee Raiser' }
]

export function getDailyQuote(dateStr?: string): DailyQuote {
  const d = dateStr || new Date().toISOString().slice(0, 10)
  let hash = 0
  for (let i = 0; i < d.length; i++) {
    hash = (hash * 31 + d.charCodeAt(i)) % FINANCIAL_QUOTES.length
  }
  return FINANCIAL_QUOTES[Math.abs(hash)] || FINANCIAL_QUOTES[0]!
}
