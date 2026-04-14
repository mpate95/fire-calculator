import { useState, useMemo } from 'react'
import InputField from './components/InputField'
import SavingsRateInput from './components/SavingsRateInput'
import SavingsBucketsInput from './components/SavingsBucketsInput'
import OneTimeExpenses from './components/OneTimeExpenses'
import RecurringExpenses from './components/RecurringExpenses'
import GrowthChart from './components/GrowthChart'
import { calcFireNumber, projectPortfolio, calcMonthlyNeededByYear, formatCurrencyFull } from './utils/fireCalculations'

const DEFAULTS = {
  annualIncome: 100000,
  savingsRate: 30,
  investmentsBalance: 50000,
  savingsBalance: 0,
  cashBalance: 0,
  investmentReturn: 7,
}

export default function App() {
  const [isAdvanced, setIsAdvanced] = useState(false)
  const [annualIncome, setAnnualIncome] = useState(DEFAULTS.annualIncome)
  const [savingsRate, setSavingsRate] = useState(DEFAULTS.savingsRate)
  const [investmentsBalance, setInvestmentsBalance] = useState(DEFAULTS.investmentsBalance)
  const [savingsBalance, setSavingsBalance] = useState(DEFAULTS.savingsBalance)
  const [cashBalance, setCashBalance] = useState(DEFAULTS.cashBalance)
  const [investmentReturn, setInvestmentReturn] = useState(DEFAULTS.investmentReturn)
  const [inflationRate, setInflationRate] = useState(3)
  const [retirementExpensesInput, setRetirementExpensesInput] = useState('')
  const [currentAge, setCurrentAge] = useState(30)
  const [retirementAge, setRetirementAge] = useState('')
  const [oneTimeExpenses, setOneTimeExpenses] = useState([])
  const [recurringExpenses, setRecurringExpenses] = useState([])

  const annualSavings = useMemo(
    () => (Number(annualIncome) * Number(savingsRate)) / 100,
    [annualIncome, savingsRate]
  )

  // Simple mode locks these to sensible defaults so the user doesn't have to configure them
  const effectiveInflation = isAdvanced ? Number(inflationRate) : 3
  const effectiveSavingsBalance = isAdvanced ? Number(savingsBalance) : 0
  const effectiveCashBalance = isAdvanced ? Number(cashBalance) : 0

  const totalSavings = useMemo(() => (
    Number(investmentsBalance) + effectiveSavingsBalance + effectiveCashBalance
  ), [investmentsBalance, effectiveSavingsBalance, effectiveCashBalance])

  // Convert nominal investment return to real by subtracting inflation.
  // Savings (0% real) and cash (-1% real) are already real rates, so only
  // the investment bucket needs adjustment.
  const realInvestmentReturn = Number(investmentReturn) / 100 - effectiveInflation / 100

  // Weighted blended REAL return across all three buckets.
  // Falls back to the real investment return rate when total is 0.
  const blendedRate = useMemo(() => {
    if (totalSavings === 0) return realInvestmentReturn
    return (
      Number(investmentsBalance) * realInvestmentReturn +
      effectiveSavingsBalance * 0 +
      effectiveCashBalance * -0.01
    ) / totalSavings
  }, [investmentsBalance, effectiveSavingsBalance, effectiveCashBalance, realInvestmentReturn, totalSavings])

  // Working-year spending — derived from income and savings rate
  const annualExpenses = useMemo(
    () => Number(annualIncome) * (1 - Number(savingsRate) / 100),
    [annualIncome, savingsRate]
  )

  // Retirement spending — user-entered in today's dollars (advanced only); falls back to working spending
  const annualRetirementExpenses = isAdvanced && retirementExpensesInput !== ''
    ? Number(retirementExpensesInput)
    : annualExpenses

  const fireNumber = useMemo(() => calcFireNumber(annualRetirementExpenses), [annualRetirementExpenses])

  const currentAgeNum = Number(currentAge) || 0
  const retirementAgeNum = Number(retirementAge)
  const retirementAgeWarning = retirementAge
    ? retirementAgeNum <= currentAgeNum
      ? 'Must be greater than your current age'
      : retirementAgeNum > 90
      ? 'Enter a realistic retirement age (max 90)'
      : null
    : null
  const targetYearsFromNow = retirementAge && !retirementAgeWarning
    ? retirementAgeNum - currentAgeNum
    : null

  // Simulate to age 90 so longevity risk (depletion before 90) is always visible
  const simulationYears = currentAgeNum > 0 ? Math.max(30, 90 - currentAgeNum) : 60

  const effectiveOneTime = isAdvanced ? oneTimeExpenses : []
  const effectiveRecurring = isAdvanced ? recurringExpenses : []

  const results = useMemo(() => {
    return projectPortfolio({
      currentSavings: totalSavings,
      annualSavings,
      returnRate: blendedRate,
      fireNumber,
      oneTimeExpenses: effectiveOneTime,
      recurringExpenses: effectiveRecurring,
      annualExpenses: annualRetirementExpenses,
      retirementYear: targetYearsFromNow,
      maxYears: simulationYears,
    })
  }, [totalSavings, annualSavings, blendedRate, fireNumber, effectiveOneTime, effectiveRecurring, annualRetirementExpenses, targetYearsFromNow, simulationYears])

  const monthlyActual = Math.round(annualSavings / 12)

  // Age at which user reaches sustainable FIRE (portfolio crosses fireNumber and stays solvent to 90)
  const fireAge = currentAgeNum > 0 && results.yearsToFire !== null
    ? currentAgeNum + results.yearsToFire
    : null

  // Age at which portfolio FIRST crosses fireNumber (even if it later depletes)
  const firstFireAge = currentAgeNum > 0 && results.firstFireYear !== null
    ? currentAgeNum + results.firstFireYear
    : null

  // Age at which portfolio hits zero in distribution phase (null = never)
  const depletionAge = currentAgeNum > 0 && results.depletionYear !== null
    ? currentAgeNum + results.depletionYear
    : null

  // Card 1 FIRE status — three distinct outcomes when retirement age is set:
  //   fireSecure:  reached FIRE target before retirement AND portfolio survives to age 90
  //   fireAtRisk:  reached FIRE target before retirement BUT portfolio depletes before age 90
  //   fireLate:    did not reach FIRE target by retirement age
  const retirementSet = Boolean(retirementAge && !retirementAgeWarning)
  const fireReachedByRetirement = retirementSet && firstFireAge !== null && firstFireAge <= retirementAgeNum
  const fireSecure = fireReachedByRetirement && depletionAge === null
  const fireAtRisk = fireReachedByRetirement && depletionAge !== null
  const fireLate = retirementSet && !fireReachedByRetirement
  const fireYearsLate = fireLate && firstFireAge !== null ? firstFireAge - retirementAgeNum : null

  // Card 3 monthly savings tracking
  const monthlyNeededForTarget = useMemo(() => {
    if (!targetYearsFromNow || targetYearsFromNow <= 0) return null
    return calcMonthlyNeededByYear(totalSavings, fireNumber, targetYearsFromNow, blendedRate)
  }, [targetYearsFromNow, totalSavings, fireNumber, blendedRate])

  const targetUnreachable = monthlyNeededForTarget !== null && monthlyNeededForTarget > Number(annualIncome) / 12
  const onTrackForTarget = monthlyNeededForTarget !== null && !targetUnreachable && monthlyActual >= monthlyNeededForTarget
  const monthlyDiff = monthlyNeededForTarget !== null ? monthlyActual - monthlyNeededForTarget : null

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <span className="header-icon">&#128293;</span>
          <div>
            <h1>FIRE Calculator</h1>
            <p>Financial Independence, Retire Early</p>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="layout">
          {/* LEFT — Inputs */}
          <aside className="inputs-panel">
            <div className="mode-toggle">
              <button
                className={`mode-btn${!isAdvanced ? ' mode-btn--active' : ''}`}
                onClick={() => setIsAdvanced(false)}
              >
                Simple
              </button>
              <button
                className={`mode-btn${isAdvanced ? ' mode-btn--active' : ''}`}
                onClick={() => setIsAdvanced(true)}
              >
                Advanced
              </button>
            </div>

            <section className="card">
              <h2>Your Finances</h2>

              <InputField
                label="Current Age"
                id="currentAge"
                value={currentAge}
                onChange={setCurrentAge}
                min={1}
                max={80}
                step={1}
              />
              <InputField
                label="Annual Income"
                id="annualIncome"
                value={annualIncome}
                onChange={setAnnualIncome}
                prefix="$"
                min={0}
                step={1000}
                hint="Enter your take-home pay after taxes"
              />
              <SavingsRateInput
                annualIncome={annualIncome}
                savingsRate={savingsRate}
                onChangeSavingsRate={setSavingsRate}
              />
              <div className="input-field">
                <label>Annual Spending (working years)</label>
                <p className="input-hint">{formatCurrencyFull(annualExpenses)}/yr</p>
              </div>
              {isAdvanced && (
                <InputField
                  label="Annual Retirement Expenses (optional)"
                  id="retirementExpenses"
                  value={retirementExpensesInput}
                  onChange={setRetirementExpensesInput}
                  prefix="$"
                  min={0}
                  step={1000}
                  hint={retirementExpensesInput === ''
                    ? `Defaults to current spending: ${formatCurrencyFull(annualExpenses)} — FIRE: ${formatCurrencyFull(fireNumber)}`
                    : `FIRE number: ${formatCurrencyFull(fireNumber)}`}
                />
              )}
              <InputField
                label="Target Retirement Age (optional)"
                id="retirementAge"
                value={retirementAge}
                onChange={setRetirementAge}
                min={currentAgeNum + 1}
                max={90}
                step={1}
                hint={
                  targetYearsFromNow && targetYearsFromNow > 0
                    ? `${targetYearsFromNow} years from now`
                    : 'Set a goal age to see monthly savings needed'
                }
                warning={retirementAgeWarning}
              />
            </section>

            <section className="card">
              {isAdvanced ? (
                <SavingsBucketsInput
                  investmentsBalance={investmentsBalance}
                  onInvestmentsChange={setInvestmentsBalance}
                  savingsBalance={savingsBalance}
                  onSavingsChange={setSavingsBalance}
                  cashBalance={cashBalance}
                  onCashChange={setCashBalance}
                  investmentReturn={investmentReturn}
                  onInvestmentReturnChange={setInvestmentReturn}
                  inflationRate={inflationRate}
                  onInflationRateChange={setInflationRate}
                />
              ) : (
                <div>
                  <h2>Current Savings</h2>
                  <InputField
                    label="Total Savings"
                    id="simpleSavings"
                    value={investmentsBalance}
                    onChange={setInvestmentsBalance}
                    prefix="$"
                    min={0}
                    step={1000}
                  />
                  <InputField
                    label="Investment Return"
                    id="simpleReturn"
                    value={investmentReturn}
                    onChange={setInvestmentReturn}
                    suffix="%"
                    min={0}
                    max={30}
                    step={0.1}
                    hint={`Real return (after 3% inflation): ${(Number(investmentReturn) - 3).toFixed(1)}%`}
                  />
                </div>
              )}
            </section>

            {isAdvanced && (
              <section className="card">
                <OneTimeExpenses expenses={oneTimeExpenses} onChange={setOneTimeExpenses} />
              </section>
            )}

            {isAdvanced && (
              <section className="card">
                <RecurringExpenses expenses={recurringExpenses} onChange={setRecurringExpenses} />
              </section>
            )}
          </aside>

          {/* RIGHT — Results */}
          <div className="results-panel">
            <div className="results-summary">
              <div className="result-card accent">
                <span className="result-label">Years to FIRE</span>
                <span className="result-value">
                  {results.yearsToFire !== null ? results.yearsToFire : `${simulationYears}+`}
                </span>
                {fireAge !== null
                  ? <span className="result-sub">retire at age {fireAge}</span>
                  : <span className="result-sub">years from today</span>
                }
                {retirementSet && (
                  fireSecure
                    ? <span className="result-badge badge-green">On track &#10003;</span>
                    : fireAtRisk
                    ? <span className="result-badge badge-amber">At risk &mdash; depletes at {depletionAge}</span>
                    : fireLate && fireYearsLate !== null
                    ? <span className="result-badge badge-amber">{fireYearsLate} yr{fireYearsLate !== 1 ? 's' : ''} past goal</span>
                    : <span className="result-badge badge-red">Won&apos;t reach FIRE by {retirementAgeNum}</span>
                )}
              </div>
              <div className="result-card">
                <span className="result-label">FIRE Number</span>
                <span className="result-value">{formatCurrencyFull(fireNumber)}</span>
                <span className="result-sub">4% withdrawal rule</span>
              </div>
              <div className="result-card">
                <span className="result-label">Monthly Savings</span>
                <span className="result-value">{formatCurrencyFull(monthlyActual)}</span>
                {monthlyNeededForTarget !== null ? (
                  targetUnreachable ? (
                    <span className="result-badge badge-red">
                      Unreachable by age {retirementAgeNum}
                    </span>
                  ) : onTrackForTarget ? (
                    <span className="result-badge badge-green">
                      On track for age {retirementAgeNum} &nbsp;&#10003;
                    </span>
                  ) : (
                    <span className="result-badge badge-amber">
                      {formatCurrencyFull(Math.abs(monthlyDiff))} short/mo
                    </span>
                  )
                ) : (
                  <span className="result-sub">what you save each month</span>
                )}
                {monthlyNeededForTarget !== null && !targetUnreachable && (
                  <span className="result-sub">
                    {formatCurrencyFull(monthlyNeededForTarget)}/mo needed by age {retirementAgeNum}
                  </span>
                )}
              </div>
            </div>

            <section className="card chart-card">
              <GrowthChart
                data={results.data}
                yearsToFire={results.yearsToFire}
                expenseEvents={results.expenseEvents}
                recurringRanges={results.recurringRanges}
                currentAge={currentAgeNum}
                depletionAge={depletionAge}
              />
            </section>

            <section className="card assumptions-card">
              <h3>How it works</h3>
              <ul>
                <li><strong>FIRE Number</strong> = Annual Retirement Expenses &divide; 0.04 (4% safe withdrawal rate). Set a retirement expense budget to customize this.</li>
                <li><strong>All amounts are in today&apos;s dollars</strong> (real-returns framework). Investment return is converted to a real rate by subtracting your inflation assumption.</li>
                <li><strong>Portfolio growth</strong> uses a blended real return weighted across investments, savings (0% real), and cash (-1% real).</li>
                <li><strong>One-time and recurring expenses</strong> are entered in today&apos;s dollars and reduce your portfolio in the years they occur.</li>
                <li><strong>Retirement age</strong> stops income contributions and begins drawing from the portfolio to cover living expenses.</li>
                <li><strong>FIRE is only marked achieved</strong> if the portfolio survives to age 90 without depleting.</li>
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
