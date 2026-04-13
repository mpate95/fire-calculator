import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import InputField from '../components/InputField'

describe('InputField', () => {
  it('renders the label', () => {
    render(<InputField label="Annual Income" id="income" value={0} onChange={() => {}} />)
    expect(screen.getByLabelText('Annual Income')).toBeInTheDocument()
  })

  it('renders prefix when provided', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} prefix="$" />)
    expect(screen.getByText('$')).toBeInTheDocument()
  })

  it('does not render prefix when not provided', () => {
    render(<InputField label="Rate" id="rate" value={0} onChange={() => {}} suffix="%" />)
    // Only one adornment — the suffix — should be present
    const adornments = document.querySelectorAll('.input-adornment')
    expect(adornments).toHaveLength(1)
    expect(adornments[0].textContent).toBe('%')
  })

  it('renders suffix when provided', () => {
    render(<InputField label="Rate" id="rate" value={7} onChange={() => {}} suffix="%" />)
    expect(screen.getByText('%')).toBeInTheDocument()
  })

  it('does not render suffix when not provided', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} prefix="$" />)
    const adornments = document.querySelectorAll('.input-adornment')
    expect(adornments).toHaveLength(1)
    expect(adornments[0].textContent).toBe('$')
  })

  it('displays hint text when provided', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} hint="This is a hint" />)
    expect(screen.getByText('This is a hint')).toBeInTheDocument()
  })

  it('does not render hint when not provided', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} />)
    expect(document.querySelector('.input-hint')).toBeNull()
  })

  it('calls onChange with the new value when user types', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<InputField label="Income" id="income" value={0} onChange={onChange} />)
    const input = screen.getByLabelText('Income')
    await user.clear(input)
    await user.type(input, '50000')
    expect(onChange).toHaveBeenCalled()
  })

  it('sets min attribute on the input', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} min={0} />)
    expect(screen.getByLabelText('Income')).toHaveAttribute('min', '0')
  })

  it('sets max attribute on the input', () => {
    render(<InputField label="Rate" id="rate" value={0} onChange={() => {}} max={100} />)
    expect(screen.getByLabelText('Rate')).toHaveAttribute('max', '100')
  })

  it('sets step attribute on the input', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} step={1000} />)
    expect(screen.getByLabelText('Income')).toHaveAttribute('step', '1000')
  })

  it('defaults step to 1 when not provided', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} />)
    expect(screen.getByLabelText('Income')).toHaveAttribute('step', '1')
  })

  it('input type is number', () => {
    render(<InputField label="Income" id="income" value={0} onChange={() => {}} />)
    expect(screen.getByLabelText('Income')).toHaveAttribute('type', 'number')
  })

  it('renders warning text when warning prop is provided', () => {
    render(<InputField label="Year" id="year" value={2020} onChange={() => {}} warning="Must be a future year" />)
    expect(screen.getByText('Must be a future year')).toBeInTheDocument()
    expect(document.querySelector('.input-warning')).toBeInTheDocument()
  })

  it('does not render warning when warning prop is not provided', () => {
    render(<InputField label="Year" id="year" value={2030} onChange={() => {}} />)
    expect(document.querySelector('.input-warning')).toBeNull()
  })

  it('renders both hint and warning when both are provided', () => {
    render(
      <InputField
        label="Year"
        id="year"
        value={2020}
        onChange={() => {}}
        hint="Set a goal year"
        warning="Must be a future year"
      />
    )
    expect(screen.getByText('Set a goal year')).toBeInTheDocument()
    expect(screen.getByText('Must be a future year')).toBeInTheDocument()
  })
})
