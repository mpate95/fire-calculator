import { describe, it, expect } from 'vitest'
import {
  calcFireNumber,
  projectPortfolio,
  calcMonthlyNeededByYear,
  formatCurrency,
  formatCurrencyFull,
} from '../utils/fireCalculations'

// ─────────────────────────────────────────────
// calcFireNumber
// ─────────────────────────────────────────────
describe('calcFireNumber', () => {
  it('applies the 4% rule correctly', () => {
    expect(calcFireNumber(60_000)).toBe(1_500_000)
  })

  it('scales linearly with expenses', () => {
    expect(calcFireNumber(40_000)).toBe(1_000_000)
    expect(calcFireNumber(100_000)).toBe(2_500_000)
  })

  it('returns 0 for zero expenses', () => {
    expect(calcFireNumber(0)).toBe(0)
  })
})

// ─────────────────────────────────────────────
// projectPortfolio — basic growth
// ─────────────────────────────────────────────
describe('projectPortfolio — basic growth', () => {
  it('year 0 data point equals currentSavings', () => {
    const { data } = projectPortfolio({
      currentSavings: 50_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 1_000_000,
      startYear: 2025,
    })
    expect(data[0].portfolio).toBe(50_000)
  })

  it('produces maxYears + 1 data points', () => {
    const { data } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 1_000_000,
      maxYears: 10,
      startYear: 2025,
    })
    expect(data).toHaveLength(11)
  })

  it('compounds at the correct return rate with no savings', () => {
    const { data } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0.1, // 10%
      fireNumber: 9_999_999,
      maxYears: 2,
      startYear: 2025,
    })
    expect(data[1].portfolio).toBe(110_000)
    expect(data[2].portfolio).toBe(121_000)
  })

  it('adds annual savings each year', () => {
    const { data } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 10_000,
      returnRate: 0, // no growth, just savings
      fireNumber: 9_999_999,
      maxYears: 3,
      startYear: 2025,
    })
    expect(data[1].portfolio).toBe(10_000)
    expect(data[2].portfolio).toBe(20_000)
    expect(data[3].portfolio).toBe(30_000)
  })

  it('fireNumber appears in every data point', () => {
    const fireNumber = 500_000
    const { data } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 0,
      returnRate: 0,
      fireNumber,
      maxYears: 3,
      startYear: 2025,
    })
    data.forEach((d) => expect(d.fireNumber).toBe(fireNumber))
  })
})

// ─────────────────────────────────────────────
// projectPortfolio — yearsToFire
// ─────────────────────────────────────────────
describe('projectPortfolio — yearsToFire', () => {
  it('returns null when FIRE is never reached within maxYears', () => {
    const { yearsToFire } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 1_000,
      returnRate: 0,
      fireNumber: 1_000_000,
      maxYears: 10,
      startYear: 2025,
    })
    expect(yearsToFire).toBeNull()
  })

  it('returns 0 when currentSavings already meets fireNumber', () => {
    const { yearsToFire } = projectPortfolio({
      currentSavings: 1_500_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 1_500_000,
      maxYears: 10,
      startYear: 2025,
    })
    expect(yearsToFire).toBe(0)
  })

  it('correctly identifies the year portfolio first crosses fireNumber', () => {
    // 0% return, $100k savings/yr, FIRE = $300k → should hit at year 3
    const { yearsToFire } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 100_000,
      returnRate: 0,
      fireNumber: 300_000,
      maxYears: 10,
      startYear: 2025,
    })
    expect(yearsToFire).toBe(3)
  })
})

// ─────────────────────────────────────────────
// projectPortfolio — one-time expenses
// ─────────────────────────────────────────────
describe('projectPortfolio — one-time expenses', () => {
  it('deducts a one-time expense in the correct year', () => {
    // $0 return, $0 savings, starting $100k. Expense of $20k in startYear+2.
    const { data } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 3,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2027, amount: 20_000, label: 'Car' }],
    })
    expect(data[1].portfolio).toBe(100_000) // year 1 — no expense
    expect(data[2].portfolio).toBe(80_000)  // year 2 — $20k deducted
    expect(data[3].portfolio).toBe(80_000)  // year 3 — unchanged
  })

  it('does NOT apply expenses entered for the start year (year 0)', () => {
    // Year 0 is the initial state; expenses for that calendar year are not applied
    const { data } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 2,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2025, amount: 50_000, label: 'This year' }],
    })
    expect(data[0].portfolio).toBe(100_000)
    expect(data[1].portfolio).toBe(100_000) // expense for 2025 not applied
  })

  it('aggregates multiple expenses in the same year', () => {
    const { data } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 2,
      startYear: 2025,
      oneTimeExpenses: [
        { year: 2026, amount: 10_000, label: 'A' },
        { year: 2026, amount: 15_000, label: 'B' },
      ],
    })
    expect(data[1].portfolio).toBe(75_000) // 100k - 10k - 15k
  })

  it('floors the portfolio at 0 when expense exceeds balance', () => {
    const { data } = projectPortfolio({
      currentSavings: 10_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 2,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2026, amount: 500_000, label: 'Huge cost' }],
    })
    expect(data[1].portfolio).toBe(0) // cannot go negative
  })

  it('populates expenseEvents with correct metadata', () => {
    const { expenseEvents } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 5,
      startYear: 2025,
      oneTimeExpenses: [
        { year: 2027, amount: 30_000, label: 'Wedding' },
        { year: 2027, amount: 10_000, label: 'Honeymoon' },
        { year: 2029, amount: 50_000, label: 'Renovation' },
      ],
    })
    expect(expenseEvents).toHaveLength(2)

    const wedding = expenseEvents.find((e) => e.calendarYear === 2027)
    expect(wedding).toBeDefined()
    expect(wedding.total).toBe(40_000)
    expect(wedding.labels).toContain('Wedding')
    expect(wedding.labels).toContain('Honeymoon')
    expect(wedding.year).toBe(2) // years from now

    const reno = expenseEvents.find((e) => e.calendarYear === 2029)
    expect(reno).toBeDefined()
    expect(reno.total).toBe(50_000)
    expect(reno.year).toBe(4)
  })

  it('sets oneTimeExpense on the data point for that year', () => {
    const { data } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 3,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2027, amount: 20_000, label: 'Car' }],
    })
    expect(data[2].oneTimeExpense).toBe(20_000)
    expect(data[1].oneTimeExpense).toBeUndefined()
    expect(data[3].oneTimeExpense).toBeUndefined()
  })

  it('a one-time expense in the right year delays FIRE', () => {
    // Without expense: $50k/yr savings, 0% return, FIRE=$200k → year 4
    const { yearsToFire: withoutExpense } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 50_000,
      returnRate: 0,
      fireNumber: 200_000,
      maxYears: 20,
      startYear: 2025,
    })
    // With $50k expense at year 2 it should delay FIRE
    const { yearsToFire: withExpense } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 50_000,
      returnRate: 0,
      fireNumber: 200_000,
      maxYears: 20,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2027, amount: 50_000, label: 'Big expense' }],
    })
    expect(withoutExpense).toBe(4)
    expect(withExpense).toBeGreaterThan(withoutExpense)
  })
})

// ─────────────────────────────────────────────
// calcMonthlyNeededByYear
// ─────────────────────────────────────────────
describe('calcMonthlyNeededByYear', () => {
  it('returns null for years <= 0', () => {
    expect(calcMonthlyNeededByYear(0, 1_000_000, 0, 0.07)).toBeNull()
    expect(calcMonthlyNeededByYear(0, 1_000_000, -5, 0.07)).toBeNull()
  })

  it('returns 0 when current savings already exceed the fire number', () => {
    expect(calcMonthlyNeededByYear(2_000_000, 1_500_000, 10, 0.07)).toBe(0)
  })

  it('returns 0 when current savings equal the fire number', () => {
    expect(calcMonthlyNeededByYear(1_500_000, 1_500_000, 10, 0.07)).toBe(0)
  })

  it('with 0% return and no existing savings, monthly = fireNumber / months (ceiling)', () => {
    // No return, no existing savings → gap spread evenly over months, rounded up
    const months = 10 * 12
    const fireNumber = 120_000
    const result = calcMonthlyNeededByYear(0, fireNumber, 10, 0)
    expect(result).toBe(Math.ceil(fireNumber / months)) // = $1,000
  })

  it('monthly payment, when invested, always meets or exceeds the fire number (ceil guarantee)', () => {
    const currentSavings = 50_000
    const fireNumber = 1_000_000
    const years = 20
    const annualRate = 0.07
    const monthly = calcMonthlyNeededByYear(currentSavings, fireNumber, years, annualRate)

    // FV of current savings + FV of monthly annuity must be >= fireNumber
    // (ceil ensures we never round down and fall short)
    const r = annualRate / 12
    const n = years * 12
    const fvCurrent = currentSavings * Math.pow(1 + r, n)
    const fvAnnuity = monthly * ((Math.pow(1 + r, n) - 1) / r)
    expect(fvCurrent + fvAnnuity).toBeGreaterThanOrEqual(fireNumber)
  })
})

// ─────────────────────────────────────────────
// formatCurrency
// ─────────────────────────────────────────────
describe('formatCurrency', () => {
  it('formats millions with two decimal places', () => {
    expect(formatCurrency(1_500_000)).toBe('$1.50M')
    expect(formatCurrency(2_250_000)).toBe('$2.25M')
  })

  it('formats thousands with no decimal places', () => {
    expect(formatCurrency(50_000)).toBe('$50K')
    expect(formatCurrency(750_000)).toBe('$750K')
  })

  it('formats small values as plain dollars', () => {
    expect(formatCurrency(500)).toBe('$500')
  })
})

// ─────────────────────────────────────────────
// formatCurrencyFull
// ─────────────────────────────────────────────
describe('formatCurrencyFull', () => {
  it('formats with $ sign and no decimals', () => {
    expect(formatCurrencyFull(1_500_000)).toBe('$1,500,000')
    expect(formatCurrencyFull(60_000)).toBe('$60,000')
  })
})

// ─────────────────────────────────────────────
// projectPortfolio — additional edge cases
// ─────────────────────────────────────────────
describe('projectPortfolio — edge cases', () => {
  it('all zero inputs returns flat line at 0', () => {
    const { data } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 1_000_000,
      maxYears: 5,
      startYear: 2025,
    })
    data.forEach((d) => expect(d.portfolio).toBe(0))
  })

  it('annualSavings = 0 and returnRate = 0 means portfolio never grows', () => {
    const { data, yearsToFire } = projectPortfolio({
      currentSavings: 10_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 1_000_000,
      maxYears: 5,
      startYear: 2025,
    })
    data.forEach((d) => expect(d.portfolio).toBe(10_000))
    expect(yearsToFire).toBeNull()
  })

  it('custom maxYears returns correct array length', () => {
    const { data } = projectPortfolio({
      currentSavings: 0,
      annualSavings: 1_000,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 25,
      startYear: 2025,
    })
    expect(data).toHaveLength(26) // 0..25
  })

  it('expense larger than portfolio floors at 0 and does not go negative', () => {
    const { data } = projectPortfolio({
      currentSavings: 5_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 3,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2026, amount: 999_999, label: 'Catastrophe' }],
    })
    expect(data[1].portfolio).toBe(0)
    expect(data[2].portfolio).toBe(0)
    expect(data[3].portfolio).toBe(0)
  })

  it('expense in year 0 (startYear) is NOT applied', () => {
    const { data } = projectPortfolio({
      currentSavings: 100_000,
      annualSavings: 0,
      returnRate: 0,
      fireNumber: 9_999_999,
      maxYears: 1,
      startYear: 2025,
      oneTimeExpenses: [{ year: 2025, amount: 100_000, label: 'Year zero' }],
    })
    // Year 0 should be unchanged; the expense for 2025 is never applied
    expect(data[0].portfolio).toBe(100_000)
    expect(data[1].portfolio).toBe(100_000)
  })
})

// ─────────────────────────────────────────────
// calcMonthlyNeededByYear — additional cases
// ─────────────────────────────────────────────
describe('calcMonthlyNeededByYear — additional cases', () => {
  it('with a positive return rate the calculated payment meets or exceeds target', () => {
    const currentSavings = 0
    const fireNumber = 500_000
    const years = 15
    const annualRate = 0.07
    const monthly = calcMonthlyNeededByYear(currentSavings, fireNumber, years, annualRate)

    const r = annualRate / 12
    const n = years * 12
    const fvCurrent = currentSavings * Math.pow(1 + r, n)
    const fvAnnuity = monthly * ((Math.pow(1 + r, n) - 1) / r)
    expect(fvCurrent + fvAnnuity).toBeGreaterThanOrEqual(fireNumber)
  })

  it('handles a large number of years without overflow', () => {
    const result = calcMonthlyNeededByYear(0, 1_000_000, 50, 0.07)
    expect(result).toBeGreaterThan(0)
    expect(Number.isFinite(result)).toBe(true)
  })

  it('handles a very high return rate (20%)', () => {
    const result = calcMonthlyNeededByYear(0, 1_000_000, 10, 0.2)
    expect(result).toBeGreaterThan(0)
    expect(Number.isFinite(result)).toBe(true)
    // High return → lower monthly needed than at low return
    const resultLow = calcMonthlyNeededByYear(0, 1_000_000, 10, 0.05)
    expect(result).toBeLessThan(resultLow)
  })
})
