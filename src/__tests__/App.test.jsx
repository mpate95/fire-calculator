import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

// Mock recharts so jsdom doesn't choke on SVG/canvas APIs
vi.mock('recharts', () => {
  const Stub = ({ children }) => <div>{children}</div>
  return {
    AreaChart: Stub,
    Area: Stub,
    XAxis: Stub,
    YAxis: Stub,
    CartesianGrid: Stub,
    Tooltip: Stub,
    Legend: Stub,
    ReferenceLine: Stub,
    ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  }
})

const CURRENT_YEAR = new Date().getFullYear()

describe('App — default state', () => {
  it('renders the FIRE Calculator heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /FIRE Calculator/i })).toBeInTheDocument()
  })

  it('shows the correct default FIRE number ($1,500,000 = $60,000 / 0.04)', () => {
    render(<App />)
    // FIRE number card
    expect(screen.getByText('$1,500,000')).toBeInTheDocument()
  })

  it('shows "Years to FIRE" result card', () => {
    render(<App />)
    expect(screen.getByText('Years to FIRE')).toBeInTheDocument()
  })

  it('shows "FIRE Number" result card', () => {
    render(<App />)
    // "FIRE Number" appears in both the result card label and the "How it works" section
    expect(screen.getAllByText('FIRE Number').length).toBeGreaterThanOrEqual(1)
    // The result card label specifically uses the .result-label class
    expect(document.querySelector('.result-label[class*="result-label"]')).toBeInTheDocument()
  })

  it('shows "Monthly Savings" result card', () => {
    render(<App />)
    expect(screen.getByText('Monthly Savings')).toBeInTheDocument()
  })

  it('shows default monthly savings hint (no target year set)', () => {
    render(<App />)
    expect(screen.getByText('what you save each month')).toBeInTheDocument()
  })

  it('renders the portfolio growth chart section', () => {
    render(<App />)
    expect(screen.getByText('Portfolio Growth Over Time')).toBeInTheDocument()
  })

  it('renders the "How it works" section', () => {
    render(<App />)
    expect(screen.getByText('How it works')).toBeInTheDocument()
  })
})

describe('App — FIRE number calculation', () => {
  it('updates FIRE number when annual expenses change', async () => {
    const user = userEvent.setup()
    render(<App />)

    const expensesInput = screen.getByLabelText('Annual Expenses')
    await user.clear(expensesInput)
    await user.type(expensesInput, '40000')

    // FIRE number = $40,000 / 0.04 = $1,000,000
    expect(screen.getByText('$1,000,000')).toBeInTheDocument()
  })

  it('shows $0 FIRE number when expenses are zero', async () => {
    const user = userEvent.setup()
    render(<App />)

    const expensesInput = screen.getByLabelText('Annual Expenses')
    await user.clear(expensesInput)
    await user.type(expensesInput, '0')

    expect(screen.getAllByText('$0').length).toBeGreaterThan(0)
  })

  it('shows FIRE number hint on the expenses field', () => {
    render(<App />)
    // The hint below Annual Expenses shows "FIRE number: $1,500,000"
    expect(screen.getByText(/FIRE number: \$1,500,000/)).toBeInTheDocument()
  })
})

describe('App — target retirement year', () => {
  it('shows years-from-now hint when valid target year entered', async () => {
    const user = userEvent.setup()
    render(<App />)

    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 10))

    expect(screen.getByText('10 years from now')).toBeInTheDocument()
  })

  it('shows monthly needed amount when target year is set', async () => {
    const user = userEvent.setup()
    render(<App />)

    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 20))

    // Should show "/mo needed for YEAR" text instead of the default hint
    expect(screen.getByText(new RegExp(`/mo needed for ${CURRENT_YEAR + 20}`))).toBeInTheDocument()
  })

  it('shows "on track" badge when already saving enough', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Set a very far-out target (easy to be on track)
    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 60))

    // Should show the "On track" badge
    expect(screen.getByText(new RegExp(`On track for ${CURRENT_YEAR + 60}`))).toBeInTheDocument()
  })

  it('shows "short of" badge when savings are insufficient but goal is reachable', async () => {
    const user = userEvent.setup()
    render(<App />)

    // At CURRENT_YEAR+15 with defaults ($50k savings, 7% return, $30k/yr savings, $1.5M target)
    // monthly needed ≈ $4,300 — above the $2,500 actual but below $8,333 income cap,
    // so we get "short of" rather than "Goal unreachable" (developer fix: targets needing
    // more than income/12 per month now show "unreachable" instead of "short of")
    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 15))

    expect(screen.getByText(new RegExp(`short of ${CURRENT_YEAR + 15}`))).toBeInTheDocument()
  })

  it('shows "Must be a future year" warning when target year is in the past', async () => {
    const user = userEvent.setup()
    render(<App />)

    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, '2020')

    expect(screen.getByText('Must be a future year')).toBeInTheDocument()
  })

  it('shows "Must be within 80 years" warning when target year is too far out', async () => {
    const user = userEvent.setup()
    render(<App />)

    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 81))

    expect(screen.getByText('Must be within 80 years')).toBeInTheDocument()
  })

  it('shows "Goal unreachable" badge when target year requires saving more than income', async () => {
    const user = userEvent.setup()
    render(<App />)

    // 2 years from now: with $50k savings and $1.5M target, monthly needed >> $8,333 income/mo
    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 2))

    expect(screen.getByText(new RegExp(`Goal unreachable by ${CURRENT_YEAR + 2}`))).toBeInTheDocument()
  })

  it('does not show monthly needed line when goal is unreachable', async () => {
    const user = userEvent.setup()
    render(<App />)

    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 2))

    // The "/mo needed for YEAR" sub-line should not appear when unreachable
    expect(screen.queryByText(new RegExp(`/mo needed for ${CURRENT_YEAR + 2}`))).toBeNull()
  })

  it('shows hint text when target year is cleared', async () => {
    const user = userEvent.setup()
    render(<App />)

    const targetInput = screen.getByLabelText('Target Retirement Year (optional)')
    await user.clear(targetInput)
    await user.type(targetInput, String(CURRENT_YEAR + 10))
    await user.clear(targetInput)

    expect(screen.getByText('Set a goal year to see monthly savings needed')).toBeInTheDocument()
  })
})

describe('App — already at FIRE', () => {
  it('shows 0 years to FIRE when portfolio already meets FIRE number', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Set investments to $2,000,000 — well above the default FIRE number of $1,500,000
    const inputs = document.querySelectorAll('input[type="number"]')
    // The investments balance is the third number input (income, rate, investments)
    // Find it by getting all inputs and finding the one in the bucket area
    // Easier: use querySelectorAll with the known structure
    // Annual income = inputs[0], savings rate = inputs[1], annual expenses = inputs[2]
    // target year = inputs[3], investments = inputs[4], return rate = inputs[5]
    // savings = inputs[6], cash = inputs[7]
    await user.clear(inputs[4])
    await user.type(inputs[4], '2000000')

    // The "Years to FIRE" value should be 0
    const yearsCard = screen.getByText('Years to FIRE').closest('.result-card')
    expect(within(yearsCard).getByText('0')).toBeInTheDocument()
  })
})

describe('App — blended rate with all-cash portfolio', () => {
  it('does not crash when all balances are zero', async () => {
    const user = userEvent.setup()
    render(<App />)

    const inputs = document.querySelectorAll('input[type="number"]')
    // Zero out investments (index 4)
    await user.clear(inputs[4])
    await user.type(inputs[4], '0')

    // Should still render results without crashing
    expect(screen.getByText('Years to FIRE')).toBeInTheDocument()
  })
})

describe('App — one-time expenses integration', () => {
  it('renders the One-Time Expenses section', () => {
    render(<App />)
    expect(screen.getByText('One-Time Expenses')).toBeInTheDocument()
  })

  it('shows expense in list after adding it', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Use selector to disambiguate from RecurringExpenses which also has an "Expense name" label
    await user.type(screen.getByLabelText('Expense name', { selector: '#expenseName' }), 'Honeymoon')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 2))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '15000')
    await user.click(screen.getByRole('button', { name: /^\+ Add$/i }))

    expect(screen.getByText('Honeymoon')).toBeInTheDocument()
  })

  it('removes expense from list when remove button is clicked', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Add an expense — use selector to disambiguate from RecurringExpenses
    await user.type(screen.getByLabelText('Expense name', { selector: '#expenseName' }), 'Car')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 3))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '20000')
    await user.click(screen.getByRole('button', { name: /^\+ Add$/i }))

    expect(screen.getByText('Car')).toBeInTheDocument()

    // Remove it
    await user.click(screen.getByRole('button', { name: /remove expense/i }))
    expect(screen.queryByText('Car')).toBeNull()
  })
})
