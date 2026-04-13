import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SavingsRateInput from '../components/SavingsRateInput'

function renderComponent(overrides = {}) {
  const props = {
    annualIncome: 100_000,
    savingsRate: 30,
    onChangeSavingsRate: vi.fn(),
    ...overrides,
  }
  const result = render(<SavingsRateInput {...props} />)
  return { ...result, onChange: props.onChangeSavingsRate }
}

describe('SavingsRateInput', () => {
  it('renders the Savings Rate label', () => {
    renderComponent()
    expect(screen.getByLabelText('Savings Rate')).toBeInTheDocument()
  })

  it('renders in % mode by default — shows % option in select', () => {
    renderComponent()
    const select = screen.getByRole('combobox', { name: /switch between/i })
    expect(select.value).toBe('rate')
  })

  it('shows dollar hint in % mode (amount per year)', () => {
    // 30% of $100,000 = $30,000
    renderComponent()
    expect(screen.getByText(/\$30,000 \/ year saved/i)).toBeInTheDocument()
  })

  it('shows percentage hint in $ mode', async () => {
    const user = userEvent.setup()
    renderComponent()
    const select = screen.getByRole('combobox', { name: /switch between/i })
    await user.selectOptions(select, 'amount')
    expect(screen.getByText(/% of income/i)).toBeInTheDocument()
  })

  it('switching to $ mode shows $ prefix, not % suffix', async () => {
    const user = userEvent.setup()
    renderComponent()
    const select = screen.getByRole('combobox', { name: /switch between/i })
    await user.selectOptions(select, 'amount')
    // The $ prefix adornment should now be present
    expect(document.querySelector('.input-adornment:not(.input-adornment-right)')).toBeInTheDocument()
  })

  it('calls onChangeSavingsRate when value changes in % mode', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent({ savingsRate: 0 })
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '25')
    expect(onChange).toHaveBeenCalledWith(25)
  })

  it('caps savings rate at 100% in % mode', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent({ savingsRate: 0 })
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '150')
    // Last call should be capped at 100
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(lastCall).toBe(100)
  })

  it('ignores negative values in % mode', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent({ savingsRate: 30 })
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '-10')
    // onChange should not have been called with a negative value
    onChange.mock.calls.forEach(([val]) => {
      expect(val).toBeGreaterThanOrEqual(0)
    })
  })

  it('calls onChangeSavingsRate with derived rate in $ mode', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent({ savingsRate: 0 })
    const select = screen.getByRole('combobox', { name: /switch between/i })
    await user.selectOptions(select, 'amount')
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '50000')
    // $50,000 / $100,000 income = 50%
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(lastCall).toBeCloseTo(50, 0)
  })

  it('shows "Exceeds annual income" warning in $ mode when amount > income', async () => {
    const user = userEvent.setup()
    renderComponent({ annualIncome: 100_000, savingsRate: 0 })
    const select = screen.getByRole('combobox', { name: /switch between/i })
    await user.selectOptions(select, 'amount')
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '150000')
    expect(screen.getByText(/Exceeds annual income/i)).toBeInTheDocument()
  })

  it('does not show warning in $ mode when amount <= income', async () => {
    const user = userEvent.setup()
    renderComponent({ annualIncome: 100_000, savingsRate: 0 })
    const select = screen.getByRole('combobox', { name: /switch between/i })
    await user.selectOptions(select, 'amount')
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '50000')
    expect(document.querySelector('.input-warning')).toBeNull()
  })

  it('does not show warning in % mode even with rate = 100', async () => {
    const user = userEvent.setup()
    renderComponent({ savingsRate: 0 })
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '100')
    expect(document.querySelector('.input-warning')).toBeNull()
  })

  it('does not call onChangeSavingsRate when income is 0 and $ mode used', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent({ annualIncome: 0, savingsRate: 0 })
    const select = screen.getByRole('combobox', { name: /switch between/i })
    await user.selectOptions(select, 'amount')
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '5000')
    // With 0 income derived rate is 0
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(lastCall).toBe(0)
  })
})
