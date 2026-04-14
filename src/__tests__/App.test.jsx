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
    ReferenceArea: Stub,
    ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  }
})

const CURRENT_YEAR = new Date().getFullYear()

// ─────────────────────────────────────────────
// Default state
// ─────────────────────────────────────────────
describe('App — default state', () => {
  it('renders the FIRE Calculator heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /FIRE Calculator/i })).toBeInTheDocument()
  })

  it('shows the correct default FIRE number ($1,750,000 = $70,000 / 0.04)', () => {
    // Defaults: income=$100k, savingsRate=30% → expenses=$70k → FIRE=$70k/0.04=$1,750,000
    render(<App />)
    expect(screen.getByText('$1,750,000')).toBeInTheDocument()
  })

  it('shows "Years to FIRE" result card', () => {
    render(<App />)
    expect(screen.getByText('Years to FIRE')).toBeInTheDocument()
  })

  it('shows "FIRE Number" result card label', () => {
    render(<App />)
    expect(screen.getAllByText('FIRE Number').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Monthly Savings" result card', () => {
    render(<App />)
    expect(screen.getByText('Monthly Savings')).toBeInTheDocument()
  })

  it('shows default monthly hint when no retirement age is set', () => {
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

  it('starts in Simple mode', () => {
    render(<App />)
    const simpleBtn = screen.getByRole('button', { name: 'Simple' })
    expect(simpleBtn.className).toContain('mode-btn--active')
  })
})

// ─────────────────────────────────────────────
// Simple / Advanced toggle
// ─────────────────────────────────────────────
describe('App — Simple/Advanced toggle', () => {
  it('hides One-Time Expenses in Simple mode', () => {
    render(<App />)
    expect(screen.queryByText('One-Time Expenses')).toBeNull()
  })

  it('shows One-Time Expenses after switching to Advanced', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Advanced' }))
    expect(screen.getByText('One-Time Expenses')).toBeInTheDocument()
  })

  it('shows Recurring Future Expenses after switching to Advanced', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Advanced' }))
    expect(screen.getByText('Recurring Future Expenses')).toBeInTheDocument()
  })

  it('hides sections again when switching back to Simple', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Advanced' }))
    await user.click(screen.getByRole('button', { name: 'Simple' }))
    expect(screen.queryByText('One-Time Expenses')).toBeNull()
  })
})

// ─────────────────────────────────────────────
// Target Retirement Age
// ─────────────────────────────────────────────
describe('App — target retirement age', () => {
  it('shows years-from-now hint when a valid retirement age is entered', async () => {
    const user = userEvent.setup()
    render(<App />)
    // Default current age is 30; set retirement age to 40 → 10 years from now
    const retirementInput = screen.getByLabelText('Target Retirement Age (optional)')
    await user.clear(retirementInput)
    await user.type(retirementInput, '40')
    expect(screen.getByText('10 years from now')).toBeInTheDocument()
  })

  it('shows warning when retirement age is not greater than current age', async () => {
    const user = userEvent.setup()
    render(<App />)
    const retirementInput = screen.getByLabelText('Target Retirement Age (optional)')
    await user.clear(retirementInput)
    await user.type(retirementInput, '30') // same as default current age
    expect(screen.getByText('Must be greater than your current age')).toBeInTheDocument()
  })

  it('shows warning when retirement age exceeds 90', async () => {
    const user = userEvent.setup()
    render(<App />)
    const retirementInput = screen.getByLabelText('Target Retirement Age (optional)')
    await user.clear(retirementInput)
    await user.type(retirementInput, '91')
    expect(screen.getByText('Enter a realistic retirement age (max 90)')).toBeInTheDocument()
  })

  it('shows monthly needed sub-line when retirement age is set', async () => {
    const user = userEvent.setup()
    render(<App />)
    const retirementInput = screen.getByLabelText('Target Retirement Age (optional)')
    await user.clear(retirementInput)
    await user.type(retirementInput, '60')
    // Should show "/mo needed by age 60"
    expect(screen.getByText(/\/mo needed by age 60/)).toBeInTheDocument()
  })

  it('restores default hint when retirement age is cleared', async () => {
    const user = userEvent.setup()
    render(<App />)
    const retirementInput = screen.getByLabelText('Target Retirement Age (optional)')
    await user.clear(retirementInput)
    await user.type(retirementInput, '60')
    await user.clear(retirementInput)
    expect(screen.getByText('Set a goal age to see monthly savings needed')).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────
// FIRE status badges
// ─────────────────────────────────────────────
describe('App — FIRE status badges', () => {
  it('shows "On track" badge in the FIRE card when portfolio survives to 90', async () => {
    // High income, long runway → portfolio easily survives
    const user = userEvent.setup()
    render(<App />)
    const retirementInput = screen.getByLabelText('Target Retirement Age (optional)')
    await user.clear(retirementInput)
    await user.type(retirementInput, '80')
    // Scope to the FIRE card — the monthly savings card also shows an "On track" badge
    const fireCard = screen.getByText('Years to FIRE').closest('.result-card')
    expect(within(fireCard).getByText(/On track/)).toBeInTheDocument()
  })

  it('shows "At risk" badge when FIRE is reached before retirement but portfolio depletes before 90', async () => {
    // age=30, income=$200k, savings=60% ($120k/yr), total=$500k, return=4% (real=1%)
    // retirementAge=45 (15 yr): portfolio ≈$2.5M > FIRE $2M ✓
    // Distribution at 1% real on ~$2.5M with $80k/yr expenses: depletes around age 83 < 90
    const user = userEvent.setup()
    render(<App />)

    const inputs = document.querySelectorAll('input[type="number"]')
    // inputs[0]=currentAge, inputs[1]=annualIncome, inputs[2]=savingsRateInput,
    // inputs[3]=retirementAge, inputs[4]=simpleSavings, inputs[5]=simpleReturn

    await user.clear(inputs[1])
    await user.type(inputs[1], '200000')

    await user.clear(inputs[2])
    await user.type(inputs[2], '60')

    await user.clear(inputs[4])
    await user.type(inputs[4], '500000')

    await user.clear(inputs[5])
    await user.type(inputs[5], '4') // 4% nominal - 3% inflation = 1% real

    await user.clear(inputs[3])
    await user.type(inputs[3], '45')

    expect(screen.getByText(/At risk/)).toBeInTheDocument()
  })

  it('shows "past goal" badge when FIRE is first crossed after retirement age', async () => {
    // age=30, income=$100k, savings=50% ($50k/yr), expenses=$50k, FIRE=$1.25M
    // return=10% (real=7%), retirementAge=44 (14 years)
    // At year 13 (last accumulation): P≈$1.03M < $1.25M — FIRE not reached yet
    // Distribution equilibrium = $50k/0.07 = $714k < $1.03M → portfolio GROWS in distribution
    // Portfolio crosses $1.25M around year 21, age 51 → "7 yrs past goal"
    const user = userEvent.setup()
    render(<App />)

    const inputs = document.querySelectorAll('input[type="number"]')

    await user.clear(inputs[2])
    await user.type(inputs[2], '50') // 50% savings rate

    await user.clear(inputs[4])
    await user.type(inputs[4], '0') // $0 starting savings

    await user.clear(inputs[5])
    await user.type(inputs[5], '10') // 10% nominal - 3% inflation = 7% real

    await user.clear(inputs[3])
    await user.type(inputs[3], '44')

    expect(screen.getByText(/past goal/)).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────
// Already at FIRE
// ─────────────────────────────────────────────
describe('App — already at FIRE', () => {
  it('shows 0 years to FIRE when savings already exceed FIRE number', async () => {
    const user = userEvent.setup()
    render(<App />)

    const inputs = document.querySelectorAll('input[type="number"]')
    // simpleSavings is inputs[4] in Simple mode
    await user.clear(inputs[4])
    await user.type(inputs[4], '2000000') // above default $1.75M FIRE

    const yearsCard = screen.getByText('Years to FIRE').closest('.result-card')
    expect(within(yearsCard).getByText('0')).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────
// One-time expenses (Advanced mode)
// ─────────────────────────────────────────────
describe('App — one-time expenses (Advanced mode)', () => {
  async function switchToAdvanced(user) {
    await user.click(screen.getByRole('button', { name: 'Advanced' }))
  }

  it('renders the One-Time Expenses section in Advanced mode', async () => {
    const user = userEvent.setup()
    render(<App />)
    await switchToAdvanced(user)
    expect(screen.getByText('One-Time Expenses')).toBeInTheDocument()
  })

  it('shows expense in list after adding it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await switchToAdvanced(user)

    await user.type(screen.getByLabelText('Expense name', { selector: '#expenseName' }), 'Honeymoon')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 2))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '15000')
    await user.click(screen.getAllByRole('button', { name: /^\+ Add$/i })[0])

    expect(screen.getByText('Honeymoon')).toBeInTheDocument()
  })

  it('removes expense from list when remove button is clicked', async () => {
    const user = userEvent.setup()
    render(<App />)
    await switchToAdvanced(user)

    await user.type(screen.getByLabelText('Expense name', { selector: '#expenseName' }), 'Car')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 3))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '20000')
    await user.click(screen.getAllByRole('button', { name: /^\+ Add$/i })[0])

    expect(screen.getByText('Car')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remove expense/i }))
    expect(screen.queryByText('Car')).toBeNull()
  })

  it('rejects a year beyond 80 years from now', async () => {
    const user = userEvent.setup()
    render(<App />)
    await switchToAdvanced(user)

    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 81))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '10000')
    await user.click(screen.getAllByRole('button', { name: /^\+ Add$/i })[0])

    expect(screen.getByText('Year must be within 80 years')).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────
// Edge cases
// ─────────────────────────────────────────────
describe('App — edge cases', () => {
  it('does not crash when all savings are zero', async () => {
    const user = userEvent.setup()
    render(<App />)
    const inputs = document.querySelectorAll('input[type="number"]')
    await user.clear(inputs[4])
    await user.type(inputs[4], '0')
    expect(screen.getByText('Years to FIRE')).toBeInTheDocument()
  })

  it('shows simulation-length+ when FIRE is not reachable within window', async () => {
    // $0 savings, 0% return → real return = -3%, portfolio never reaches FIRE number
    const user = userEvent.setup()
    render(<App />)
    const inputs = document.querySelectorAll('input[type="number"]')
    await user.clear(inputs[4]) // simpleSavings
    await user.type(inputs[4], '0')
    await user.clear(inputs[5]) // simpleReturn
    await user.type(inputs[5], '0') // 0% nominal - 3% inflation = -3% real
    // $30k/yr savings at -3% real — portfolio grows but slowly; won't reach $1.75M in 60 yrs
    const fireCard = screen.getAllByText('Years to FIRE')[0].closest('.result-card')
    expect(within(fireCard).getByText(/\+/)).toBeInTheDocument()
  })
})
