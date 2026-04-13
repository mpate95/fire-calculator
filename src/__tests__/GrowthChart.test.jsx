import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import GrowthChart from '../components/GrowthChart'

// recharts uses SVG and canvas APIs not available in jsdom —
// mock the entire library with lightweight stubs so smoke tests can run.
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

function makeData(count = 5) {
  return Array.from({ length: count }, (_, i) => ({
    year: i,
    portfolio: i * 10_000,
    fireNumber: 1_500_000,
  }))
}

describe('GrowthChart', () => {
  it('renders without crashing given valid data', () => {
    render(<GrowthChart data={makeData()} yearsToFire={null} expenseEvents={[]} />)
  })

  it('renders the chart container element', () => {
    render(<GrowthChart data={makeData()} yearsToFire={null} expenseEvents={[]} />)
    expect(document.querySelector('.chart-container')).toBeInTheDocument()
  })

  it('renders the "Portfolio Growth Over Time" heading', () => {
    render(<GrowthChart data={makeData()} yearsToFire={null} expenseEvents={[]} />)
    expect(screen.getByText('Portfolio Growth Over Time')).toBeInTheDocument()
  })

  it('renders the recharts ResponsiveContainer', () => {
    render(<GrowthChart data={makeData()} yearsToFire={null} expenseEvents={[]} />)
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
  })

  it('renders expense legend when expenseEvents are provided', () => {
    const expenseEvents = [
      { year: 3, calendarYear: 2028, total: 20_000, labels: ['Wedding', 'Honeymoon'] },
    ]
    render(<GrowthChart data={makeData()} yearsToFire={null} expenseEvents={expenseEvents} />)
    expect(screen.getByText(/Wedding, Honeymoon/)).toBeInTheDocument()
    expect(screen.getByText(/2028/)).toBeInTheDocument()
  })

  it('does not render expense legend when expenseEvents is empty', () => {
    render(<GrowthChart data={makeData()} yearsToFire={null} expenseEvents={[]} />)
    expect(document.querySelector('.chart-expense-legend')).toBeNull()
  })

  it('accepts yearsToFire=0 without crashing', () => {
    render(<GrowthChart data={makeData()} yearsToFire={0} expenseEvents={[]} />)
  })

  it('accepts empty data array without crashing', () => {
    render(<GrowthChart data={[]} yearsToFire={null} expenseEvents={[]} />)
  })

  it('shows empty state message when data is empty', () => {
    render(<GrowthChart data={[]} yearsToFire={null} expenseEvents={[]} />)
    expect(screen.getByText(/Enter your savings and income/i)).toBeInTheDocument()
  })

  it('shows empty state message when all portfolio values are 0', () => {
    const allZeroData = Array.from({ length: 5 }, (_, i) => ({
      year: i,
      portfolio: 0,
      fireNumber: 1_500_000,
    }))
    render(<GrowthChart data={allZeroData} yearsToFire={null} expenseEvents={[]} />)
    expect(screen.getByText(/Enter your savings and income/i)).toBeInTheDocument()
  })

  it('shows the chart (not empty state) when at least one portfolio value is > 0', () => {
    render(<GrowthChart data={makeData(5)} yearsToFire={null} expenseEvents={[]} />)
    expect(screen.queryByText(/Enter your savings and income/i)).toBeNull()
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
  })
})
