import { useState } from 'react'

const CURRENT_YEAR = new Date().getFullYear()

export default function OneTimeExpenses({ expenses, onChange }) {
  const [newExpense, setNewExpense] = useState({ year: '', amount: '', label: '' })
  const [yearError, setYearError] = useState('')

  function addExpense() {
    if (!newExpense.year || !newExpense.amount) return
    if (Number(newExpense.year) <= CURRENT_YEAR) {
      setYearError('Year must be in the future — current year expenses are already in your savings balance')
      return
    }
    if (Number(newExpense.year) > CURRENT_YEAR + 80) {
      setYearError('Year must be within 80 years')
      return
    }
    setYearError('')
    onChange([...expenses, { ...newExpense, id: Date.now() }])
    setNewExpense({ year: '', amount: '', label: '' })
  }

  function handleKey(e) {
    if (e.key === 'Enter') addExpense()
  }

  function removeExpense(id) {
    onChange(expenses.filter((e) => e.id !== id))
  }

  return (
    <div className="one-time-expenses">
      <h3>One-Time Expenses</h3>
      <p className="input-hint">
        Large future costs that will reduce your portfolio in a given year — e.g. a home purchase, wedding, or college tuition.
      </p>

      {expenses.length > 0 && (
        <ul className="expense-list">
          {expenses.map((e) => (
            <li key={e.id}>
              <span className="expense-label">{e.label || 'Expense'}</span>
              <span className="expense-detail">
                {e.year} &mdash; ${Number(e.amount).toLocaleString()}
              </span>
              <button className="remove-btn" onClick={() => removeExpense(e.id)} aria-label="Remove expense">
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="expense-form">
        <div className="expense-form-row">
          <label className="expense-form-label" htmlFor="expenseName">Expense name</label>
          <input
            id="expenseName"
            type="text"
            className="expense-text-input"
            placeholder="e.g. Home purchase"
            value={newExpense.label}
            onChange={(e) => setNewExpense((prev) => ({ ...prev, label: e.target.value }))}
            onKeyDown={handleKey}
          />
        </div>

        <div className="expense-form-row expense-form-row-inline">
          <div className="expense-form-group">
            <label className="expense-form-label" htmlFor="expenseYear">Year</label>
            <div className="input-wrapper">
              <input
                id="expenseYear"
                type="number"
                placeholder={String(CURRENT_YEAR + 5)}
                value={newExpense.year}
                min={CURRENT_YEAR + 1}
                max={CURRENT_YEAR + 80}
                step={1}
                onChange={(e) => {
                  setYearError('')
                  setNewExpense((prev) => ({ ...prev, year: e.target.value }))
                }}
                onKeyDown={handleKey}
              />
            </div>
            {yearError && <p className="input-warning">{yearError}</p>}
          </div>

          <div className="expense-form-group expense-form-group-grow">
            <label className="expense-form-label" htmlFor="expenseAmount">Amount</label>
            <div className="input-wrapper">
              <span className="input-adornment">$</span>
              <input
                id="expenseAmount"
                type="number"
                placeholder="50,000"
                value={newExpense.amount}
                min={0}
                step={1000}
                onChange={(e) => setNewExpense((prev) => ({ ...prev, amount: e.target.value }))}
                onKeyDown={handleKey}
              />
            </div>
          </div>

          <div className="expense-form-group expense-form-group-btn">
            <label className="expense-form-label">&nbsp;</label>
            <button className="add-btn" onClick={addExpense}>+ Add</button>
          </div>
        </div>
      </div>
    </div>
  )
}
