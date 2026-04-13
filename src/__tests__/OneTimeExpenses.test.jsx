import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import OneTimeExpenses from '../components/OneTimeExpenses'

const CURRENT_YEAR = new Date().getFullYear()

function renderComponent(overrides = {}) {
  const props = {
    expenses: [],
    onChange: vi.fn(),
    ...overrides,
  }
  const result = render(<OneTimeExpenses {...props} />)
  return { ...result, onChange: props.onChange }
}

describe('OneTimeExpenses', () => {
  it('renders the "One-Time Expenses" heading', () => {
    renderComponent()
    expect(screen.getByText('One-Time Expenses')).toBeInTheDocument()
  })

  it('does not render an expense list when expenses is empty', () => {
    renderComponent()
    expect(document.querySelector('.expense-list')).toBeNull()
  })

  it('renders existing expenses in the list', () => {
    renderComponent({
      expenses: [
        { id: 1, label: 'Home Purchase', year: '2028', amount: '200000' },
      ],
    })
    expect(screen.getByText('Home Purchase')).toBeInTheDocument()
    expect(screen.getByText(/2028/)).toBeInTheDocument()
    expect(screen.getByText(/200,000/)).toBeInTheDocument()
  })

  it('shows "Expense" as fallback label when label is empty', () => {
    renderComponent({
      expenses: [{ id: 2, label: '', year: '2029', amount: '5000' }],
    })
    expect(screen.getByText('Expense')).toBeInTheDocument()
  })

  it('calls onChange with new expense when Add button is clicked', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'Wedding')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 3))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '30000')
    await user.click(screen.getByRole('button', { name: /\+ Add/i }))

    expect(onChange).toHaveBeenCalledOnce()
    const [newList] = onChange.mock.calls[0]
    expect(newList).toHaveLength(1)
    expect(newList[0]).toMatchObject({ label: 'Wedding', amount: '30000' })
  })

  it('does not call onChange when year is missing', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'Trip')
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '5000')
    // Do NOT fill in year
    await user.click(screen.getByRole('button', { name: /\+ Add/i }))

    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not call onChange when amount is missing', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'Trip')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 2))
    // Do NOT fill in amount
    await user.click(screen.getByRole('button', { name: /\+ Add/i }))

    expect(onChange).not.toHaveBeenCalled()
  })

  it('calls onChange on Enter key in expense name field', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'Car')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 1))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '20000')
    // Press Enter in the name field
    await user.type(screen.getByLabelText('Expense name'), '{Enter}')

    expect(onChange).toHaveBeenCalledOnce()
  })

  it('calls onChange on Enter key in year field', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'Renovation')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 5))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '60000')
    await user.type(screen.getByLabelText('Year'), '{Enter}')

    expect(onChange).toHaveBeenCalledOnce()
  })

  it('calls onChange on Enter key in amount field', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'College')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 10))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '100000')
    await user.type(screen.getByLabelText('Amount'), '{Enter}')

    expect(onChange).toHaveBeenCalledOnce()
  })

  it('calls onChange with expense removed when Remove button clicked', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent({
      expenses: [
        { id: 10, label: 'Trip', year: '2030', amount: '5000' },
        { id: 11, label: 'Car', year: '2031', amount: '30000' },
      ],
    })

    const removeButtons = screen.getAllByRole('button', { name: /remove expense/i })
    await user.click(removeButtons[0])

    expect(onChange).toHaveBeenCalledOnce()
    const [newList] = onChange.mock.calls[0]
    expect(newList).toHaveLength(1)
    expect(newList[0].id).toBe(11)
  })

  it('year input has correct min (current year + 1)', () => {
    // Developer fix: year must be strictly in the future, so min = CURRENT_YEAR + 1
    renderComponent()
    expect(screen.getByLabelText('Year')).toHaveAttribute('min', String(CURRENT_YEAR + 1))
  })

  it('year input has correct max (current year + 80)', () => {
    renderComponent()
    expect(screen.getByLabelText('Year')).toHaveAttribute('max', String(CURRENT_YEAR + 80))
  })

  it('shows an error and does NOT call onChange when year is the current year', async () => {
    const user = userEvent.setup()
    const { onChange } = renderComponent()

    await user.type(screen.getByLabelText('Expense name'), 'Now')
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '10000')
    await user.click(screen.getByRole('button', { name: /\+ Add/i }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText(/Year must be in the future/i)).toBeInTheDocument()
  })

  it('clears the year error when the year field value changes', async () => {
    const user = userEvent.setup()
    renderComponent()

    // Trigger the error first
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR))
    await user.clear(screen.getByLabelText('Amount'))
    await user.type(screen.getByLabelText('Amount'), '5000')
    await user.click(screen.getByRole('button', { name: /\+ Add/i }))
    expect(screen.getByText(/Year must be in the future/i)).toBeInTheDocument()

    // Fix the year — error should clear
    await user.clear(screen.getByLabelText('Year'))
    await user.type(screen.getByLabelText('Year'), String(CURRENT_YEAR + 2))
    expect(document.querySelector('.input-warning')).toBeNull()
  })
})
