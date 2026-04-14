/**
 * Calculate FIRE number using the 4% safe withdrawal rate rule.
 * FIRE Number = Annual Expenses / 0.04
 */
export function calcFireNumber(annualExpenses) {
  return annualExpenses / 0.04
}

/**
 * Generate a year-by-year portfolio growth projection.
 *
 * The simulation has two phases:
 *   Accumulation (year 0 → retirementYear): income contributes annualSavings each year.
 *   Distribution (retirementYear+ → maxYears): savings stop; portfolio funds living expenses.
 *
 * Future extensibility:
 *   - To add variable withdrawal strategies, replace `annualExpenses` with a function
 *     `getWithdrawal(year, portfolio)` passed as a param.
 *   - To simulate market sequences (e.g. Monte Carlo), replace `returnRate` with a
 *     `getReturnRate(year)` function or pre-computed array of annual returns.
 *   - Additional simulation phases (e.g. semi-retirement, Social Security) can be added
 *     as new year-range checks inside the loop.
 *
 * @param {Object} params
 * @param {number} params.currentSavings     - Current portfolio value
 * @param {number} params.annualSavings      - Annual amount added during accumulation
 * @param {number} params.returnRate         - Expected annual return (e.g. 0.07)
 * @param {number} params.fireNumber         - Target portfolio value (annualExpenses / 0.04)
 * @param {Array}  params.oneTimeExpenses    - [{year (calendar), amount, label}]
 * @param {Array}  params.recurringExpenses  - [{startYear, endYear|null, amount, label}]
 * @param {number} params.annualExpenses     - Annual living cost withdrawn from portfolio in distribution phase
 * @param {number} params.retirementYear     - Years from now when accumulation ends and distribution begins
 * @param {number} params.maxYears           - Simulate this many years (caller should pass 90 - currentAge)
 * @param {number} params.startYear          - Calendar year for year=0. Pass a fixed value in tests.
 *
 * @returns {{
 *   data: Array<{year, phase, portfolio, fireNumber, oneTimeExpense, recurringExpense}>,
 *   yearsToFire: number|null,
 *   depletionYear: number|null,
 *   expenseEvents: Array<{year, calendarYear, total, labels}>,
 *   recurringRanges: Array<{x1, x2, label, amount}>
 * }}
 */
export function projectPortfolio({
  currentSavings,
  annualSavings,
  returnRate,
  fireNumber,
  oneTimeExpenses = [],
  recurringExpenses = [],
  annualExpenses = 0,
  retirementYear = null,
  maxYears = 60,
  startYear = new Date().getFullYear(),
}) {
  const data = []
  let portfolio = currentSavings
  let yearsToFire = null
  let firstFireYear = null  // first crossing of fireNumber, regardless of subsequent depletion
  let depletionYear = null
  const expenseEvents = []

  for (let year = 0; year <= maxYears; year++) {
    const calendarYear = startYear + year
    const phase = retirementYear !== null && year >= retirementYear ? 'distribution' : 'accumulation'

    // Extra expenses that apply in both phases (one-time and recurring portfolio draws)
    const yearExpenses = oneTimeExpenses.filter((e) => Number(e.year) === calendarYear)
    const oneTimeTotal = yearExpenses.reduce((sum, e) => sum + Number(e.amount), 0)
    const recurringTotal = recurringExpenses
      .filter((e) => {
        const sy = Number(e.startYear)
        const ey = e.endYear ? Number(e.endYear) : Infinity
        return calendarYear >= sy && calendarYear <= ey
      })
      .reduce((sum, e) => sum + Number(e.amount), 0)

    if (year > 0) {
      if (phase === 'accumulation') {
        // Accumulation phase: grow portfolio and add new savings
        portfolio = portfolio * (1 + returnRate) + annualSavings - oneTimeTotal - recurringTotal
      } else {
        // Distribution phase: grow portfolio but fund living expenses from it
        // Future: replace annualExpenses with getWithdrawal(year, portfolio) for flexible strategies
        portfolio = portfolio * (1 + returnRate) - annualExpenses - oneTimeTotal - recurringTotal
      }
      portfolio = Math.max(0, portfolio)

      // Track first depletion in any phase — large expenses can drain the portfolio
      // during accumulation just as they can during distribution
      if (portfolio === 0 && depletionYear === null) {
        depletionYear = year
      }

      // Keep yearsToFire as the last sustained crossing: reset if portfolio drops
      // back below the FIRE target so the final value reflects long-term solvency
      if (yearsToFire !== null && portfolio < fireNumber) {
        yearsToFire = null
      }
    }

    data.push({
      year,
      phase,
      portfolio: Math.round(portfolio),
      fireNumber: Math.round(fireNumber),
      oneTimeExpense: oneTimeTotal > 0 ? Math.round(oneTimeTotal) : undefined,
      recurringExpense: recurringTotal > 0 ? Math.round(recurringTotal) : undefined,
    })

    if (oneTimeTotal > 0 && year > 0) {
      expenseEvents.push({
        year,
        calendarYear,
        total: Math.round(oneTimeTotal),
        labels: yearExpenses.map((e) => e.label || 'Expense'),
      })
    }

    if (yearsToFire === null && portfolio >= fireNumber) {
      yearsToFire = year
    }
    // Track the first time portfolio crosses fireNumber (never reset — used for badge logic)
    if (firstFireYear === null && portfolio >= fireNumber) {
      firstFireYear = year
    }
  }

  // yearsToFire is only valid if the portfolio never depletes — clear it if so.
  // firstFireYear intentionally stays set so callers can distinguish "reached but unsustainable"
  // from "never reached at all".
  if (depletionYear !== null) yearsToFire = null

  const recurringRanges = recurringExpenses.map((e) => ({
    x1: Math.max(0, Number(e.startYear) - startYear),
    x2: e.endYear ? Number(e.endYear) - startYear : maxYears,
    label: e.label || 'Expense',
    amount: Number(e.amount),
  }))

  return { data, yearsToFire, firstFireYear, depletionYear, expenseEvents, recurringRanges }
}

/**
 * Calculate the monthly savings required to reach fireNumber in exactly `years` years,
 * given currentSavings already invested at annualReturnRate.
 *
 * Uses future value of annuity (end-of-period monthly payments):
 *   FV = PV*(1+r)^n + PMT * [((1+r)^n - 1) / r]
 *   PMT = (FV - PV*(1+r)^n) / [((1+r)^n - 1) / r]
 */
export function calcMonthlyNeededByYear(currentSavings, fireNumber, years, annualReturnRate) {
  if (years <= 0) return null
  const r = annualReturnRate / 12
  const n = years * 12
  const fvOfCurrent = currentSavings * Math.pow(1 + r, n)
  if (fvOfCurrent >= fireNumber) return 0
  // Special case: 0% return — just divide the remaining gap evenly over months
  if (r === 0) return Math.max(0, Math.ceil((fireNumber - currentSavings) / n))
  const annuityFactor = (Math.pow(1 + r, n) - 1) / r
  // Use ceil so the rounded amount always meets (never falls short of) the target
  return Math.max(0, Math.ceil((fireNumber - fvOfCurrent) / annuityFactor))
}

export function formatCurrency(value) {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`
  }
  return `$${value.toLocaleString()}`
}

export function formatCurrencyFull(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
}
