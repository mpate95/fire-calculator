import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SavingsBucketsInput from '../components/SavingsBucketsInput'

function renderComponent(overrides = {}) {
  const props = {
    investmentsBalance: 50_000,
    onInvestmentsChange: vi.fn(),
    savingsBalance: 0,
    onSavingsChange: vi.fn(),
    cashBalance: 0,
    onCashChange: vi.fn(),
    investmentReturn: 7,
    onInvestmentReturnChange: vi.fn(),
    ...overrides,
  }
  const result = render(<SavingsBucketsInput {...props} />)
  return { ...result, props }
}

describe('SavingsBucketsInput', () => {
  it('renders the "Current Savings" heading', () => {
    renderComponent()
    expect(screen.getByText('Current Savings')).toBeInTheDocument()
  })

  it('renders Investments, Savings and Cash bucket labels', () => {
    renderComponent()
    expect(screen.getByText('Investments')).toBeInTheDocument()
    expect(screen.getByText('Savings')).toBeInTheDocument()
    expect(screen.getByText('Cash')).toBeInTheDocument()
  })

  it('Savings bucket shows "0% real" badge', () => {
    renderComponent()
    expect(screen.getByText('0% real')).toBeInTheDocument()
  })

  it('Cash bucket shows "-1% real" badge', () => {
    renderComponent()
    expect(screen.getByText('-1% real')).toBeInTheDocument()
  })

  it('displays the correct total', () => {
    renderComponent({ investmentsBalance: 50_000, savingsBalance: 10_000, cashBalance: 5_000 })
    expect(screen.getByText('$65,000')).toBeInTheDocument()
  })

  it('shows $0 total when all balances are zero', () => {
    renderComponent({ investmentsBalance: 0, savingsBalance: 0, cashBalance: 0 })
    expect(screen.getByText('$0')).toBeInTheDocument()
  })

  it('calls onInvestmentsChange when investments input changes', async () => {
    const user = userEvent.setup()
    const { props } = renderComponent()
    // The investments input is the first number input in the first bucket-row
    const inputs = document.querySelectorAll('input[type="number"]')
    // First input is investments balance, second is investment return rate
    await user.clear(inputs[0])
    await user.type(inputs[0], '75000')
    expect(props.onInvestmentsChange).toHaveBeenCalled()
  })

  it('calls onSavingsChange when savings input changes', async () => {
    const user = userEvent.setup()
    const { props } = renderComponent()
    const inputs = document.querySelectorAll('input[type="number"]')
    // Third input is savings balance
    await user.clear(inputs[2])
    await user.type(inputs[2], '20000')
    expect(props.onSavingsChange).toHaveBeenCalled()
  })

  it('calls onCashChange when cash input changes', async () => {
    const user = userEvent.setup()
    const { props } = renderComponent()
    const inputs = document.querySelectorAll('input[type="number"]')
    // Fourth input is cash balance
    await user.clear(inputs[3])
    await user.type(inputs[3], '10000')
    expect(props.onCashChange).toHaveBeenCalled()
  })

  it('calls onInvestmentReturnChange when return rate input changes', async () => {
    const user = userEvent.setup()
    const { props } = renderComponent()
    const inputs = document.querySelectorAll('input[type="number"]')
    // Second input is investment return rate
    await user.clear(inputs[1])
    await user.type(inputs[1], '8')
    expect(props.onInvestmentReturnChange).toHaveBeenCalled()
  })

  it('investment return input has max of 30', () => {
    renderComponent()
    const inputs = document.querySelectorAll('input[type="number"]')
    expect(inputs[1]).toHaveAttribute('max', '30')
  })
})
