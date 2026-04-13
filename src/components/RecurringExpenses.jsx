import { useState } from 'react'

const CURRENT_YEAR = new Date().getFullYear()

export default function RecurringExpenses({ expenses, onChange }) {
  const [newExpense, setNewExpense] = useState({ label: '', amount: '', startYear: '', endYear: '' })
  const [errors, setErrors] = useState({})

  function validate() {
    const errs = {}
    const start = Number(newExpense.startYear)
    if (!newExpense.startYear) {
      errs.startYear = 'Start year required'
    } else if (start <= CURRENT_YEAR) {
      errs.startYear = 'Must be a future year'
    } else if (start > CURRENT_YEAR + 80) {
      errs.startYear = 'Must be within 80 years'
    }
    if (newExpense.endYear) {
      const end = Number(newExpense.endYear)
      if (end <= start) errs.endYear = 'Must be after start year'
      else if (end > CURRENT_YEAR + 80) errs.endYear = 'Must be within 80 years'
    }
    if (!newExpense.amount || Number(newExpense.amount) <= 0) {
      errs.amount = 'Amount required'
    }
    return errs
  }

  function addExpense() {
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setErrors({})
    onChange([
      ...expenses,
      {
        ...newExpense,
        endYear: newExpense.endYear || null,
        id: Date.now(),
      },
    ])
    setNewExpense({ label: '', amount: '', startYear: '', endYear: '' })
  }

  function handleKey(e) {
    if (e.key === 'Enter') addExpense()
  }

  function removeExpense(id) {
    onChange(expenses.filter((e) => e.id !== id))
  }

  return (
    <div className="one-time-expenses">
      <h3>Recurring Future Expenses</h3>
      <p className="input-hint">
        Annual costs that begin at a future year and optionally end — e.g. school fees, a car
        payment, or a planned lifestyle increase.
      </p>

      {expenses.length > 0 && (
        <ul className="expense-list">
          {expenses.map((e) => (
            <li key={e.id}>
              <span className="expense-label">{e.label || 'Expense'}</span>
              <span className="expense-detail">
                ${Number(e.amount).toLocaleString()}/yr &mdash;{' '}
                {e.startYear}
                {e.endYear ? `\u2013${e.endYear}` : '+'}
              </span>
              <button
                className="remove-btn"
                onClick={() => removeExpense(e.id)}
                aria-label="Remove expense"
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="expense-form">
        <div className="expense-form-row">
          <label className="expense-form-label" htmlFor="recurringExpenseName">
            Expense name
          </label>
          <input
            id="recurringExpenseName"
            type="text"
            className="expense-text-input"
            placeholder="e.g. School fees"
            value={newExpense.label}
            onChange={(e) => setNewExpense((prev) => ({ ...prev, label: e.target.value }))}
            onKeyDown={handleKey}
          />
        </div>

        <div className="expense-form-row expense-form-row-inline">
          <div className="expense-form-group">
            <label className="expense-form-label" htmlFor="recurringStartYear">
              Start year
            </label>
            <div className="input-wrapper">
              <input
                id="recurringStartYear"
                type="number"
                placeholder={String(CURRENT_YEAR + 1)}
                value={newExpense.startYear}
                min={CURRENT_YEAR + 1}
                max={CURRENT_YEAR + 80}
                step={1}
                onChange={(e) => {
                  setErrors((prev) => ({ ...prev, startYear: undefined }))
                  setNewExpense((prev) => ({ ...prev, startYear: e.target.value }))
                }}
                onKeyDown={handleKey}
              />
            </div>
            {errors.startYear && <p className="input-warning">{errors.startYear}</p>}
          </div>

          <div className="expense-form-group">
            <label className="expense-form-label" htmlFor="recurringEndYear">
              End year (blank&nbsp;=&nbsp;forever)
            </label>
            <div className="input-wrapper">
              <input
                id="recurringEndYear"
                type="number"
                placeholder="forever"
                value={newExpense.endYear}
                min={CURRENT_YEAR + 2}
                max={CURRENT_YEAR + 80}
                step={1}
                onChange={(e) => {
                  setErrors((prev) => ({ ...prev, endYear: undefined }))
                  setNewExpense((prev) => ({ ...prev, endYear: e.target.value }))
                }}
                onKeyDown={handleKey}
              />
            </div>
            {errors.endYear && <p className="input-warning">{errors.endYear}</p>}
          </div>
        </div>

        <div className="expense-form-row expense-form-row-inline">
          <div className="expense-form-group expense-form-group-grow">
            <label className="expense-form-label" htmlFor="recurringAmount">
              Annual amount
            </label>
            <div className="input-wrapper">
              <span className="input-adornment">$</span>
              <input
                id="recurringAmount"
                type="number"
                placeholder="5,000"
                value={newExpense.amount}
                min={0}
                step={100}
                onChange={(e) => {
                  setErrors((prev) => ({ ...prev, amount: undefined }))
                  setNewExpense((prev) => ({ ...prev, amount: e.target.value }))
                }}
                onKeyDown={handleKey}
              />
              <span className="input-adornment input-adornment-right">/yr</span>
            </div>
            {errors.amount && <p className="input-warning">{errors.amount}</p>}
          </div>

          <div className="expense-form-group expense-form-group-btn">
            <label className="expense-form-label">&nbsp;</label>
            <button className="add-btn" onClick={addExpense}>
              + Add
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
