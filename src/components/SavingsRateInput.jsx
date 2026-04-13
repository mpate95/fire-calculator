import { useState } from 'react'

export default function SavingsRateInput({ annualIncome, savingsRate, onChangeSavingsRate }) {
  const [mode, setMode] = useState('rate')
  const [focused, setFocused] = useState(false)
  const [localValue, setLocalValue] = useState(String(savingsRate))

  const income = Number(annualIncome) || 0
  const dollarAmount = Math.round((Number(savingsRate) / 100) * income)
  const rateDisplay = income > 0 ? ((dollarAmount / income) * 100).toFixed(1) : '0.0'

  // When not focused, always reflect the current prop-derived value
  const displayValue = focused
    ? localValue
    : mode === 'rate'
    ? String(Number(savingsRate).toFixed(1))
    : String(dollarAmount)

  function handleFocus() {
    setLocalValue(displayValue)
    setFocused(true)
  }

  function handleBlur() {
    setFocused(false)
  }

  function handleChange(raw) {
    setLocalValue(raw)
    const num = parseFloat(raw)
    if (isNaN(num) || num < 0) return
    if (mode === 'rate') {
      onChangeSavingsRate(Math.min(num, 100))
    } else {
      onChangeSavingsRate(income > 0 ? Math.min((num / income) * 100, 100) : 0)
    }
  }

  function handleModeChange(newMode) {
    setMode(newMode)
    setFocused(false) // force re-derive display value from props for new mode
  }

  const hint =
    mode === 'rate'
      ? `$${dollarAmount.toLocaleString()} / year saved`
      : `${rateDisplay}% of income`

  const warning =
    mode === 'amount' && income > 0 && parseFloat(localValue) > income
      ? 'Exceeds annual income — capped at 100%'
      : null

  return (
    <div className="input-field">
      <label htmlFor="savingsRateInput">Savings Rate</label>
      <p className="input-hint">{hint}</p>
      {warning && <p className="input-warning">{warning}</p>}
      <div className="input-wrapper">
        {mode === 'amount' && <span className="input-adornment">$</span>}
        <input
          id="savingsRateInput"
          type="number"
          value={displayValue}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          min={0}
          max={mode === 'rate' ? 100 : undefined}
          step={mode === 'rate' ? 0.1 : 100}
        />
        <select
          className="mode-select"
          value={mode}
          onChange={(e) => handleModeChange(e.target.value)}
          aria-label="Switch between percentage and dollar amount"
        >
          <option value="rate">%</option>
          <option value="amount">$</option>
        </select>
      </div>
    </div>
  )
}
