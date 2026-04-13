import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
} from 'recharts'
import { formatCurrency, formatCurrencyFull } from '../utils/fireCalculations'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null
  const point = payload[0]?.payload
  return (
    <div className="chart-tooltip">
      <p className="tooltip-year">Age {label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} style={{ color: entry.color }}>
          {entry.name}: {formatCurrencyFull(entry.value)}
        </p>
      ))}
      {point?.oneTimeExpense && (
        <p className="tooltip-expense">
          &#9888; One-time expense: -{formatCurrencyFull(point.oneTimeExpense)}
        </p>
      )}
      {point?.recurringExpense && (
        <p style={{ color: '#f59e0b', fontWeight: 600, marginTop: 3 }}>
          &#8635; Recurring: -{formatCurrencyFull(point.recurringExpense)}/yr
        </p>
      )}
    </div>
  )
}

export default function GrowthChart({ data, yearsToFire, expenseEvents = [], recurringRanges = [], currentAge = 0, depletionAge = null }) {
  const hasData = data.some((d) => d.portfolio > 0)

  // Map year offsets to ages for the X-axis
  const chartData = data.map((d) => ({ ...d, age: currentAge + d.year }))
  const toAge = (yearOffset) => currentAge + yearOffset

  if (!data.length || !hasData) {
    return (
      <div className="chart-container">
        <h3>Portfolio Growth Over Time</h3>
        <div className="chart-empty">
          <p>Enter your savings and income above to see your growth projection.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="chart-container">
      <h3>Portfolio Growth Over Time</h3>
      <ResponsiveContainer width="100%" height={340}>
        <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
          <defs>
            <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="fireGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="age"
            label={{ value: 'Age', position: 'insideBottom', offset: -2, fontSize: 12, fill: '#64748b' }}
            tick={{ fontSize: 12, fill: '#64748b' }}
            height={40}
          />
          <YAxis
            tickFormatter={formatCurrency}
            tick={{ fontSize: 11, fill: '#64748b' }}
            width={70}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="top" height={36} />

          {yearsToFire !== null && (
            <ReferenceLine
              x={toAge(yearsToFire)}
              stroke="#f59e0b"
              strokeDasharray="6 3"
              label={{ value: `FIRE age ${toAge(yearsToFire)}`, position: 'insideTopRight', fill: '#f59e0b', fontSize: 12 }}
            />
          )}

          {depletionAge !== null && (
            <ReferenceLine
              x={depletionAge}
              stroke="#ef4444"
              strokeWidth={2}
              label={{ value: `Depleted age ${depletionAge}`, position: 'insideTopLeft', fill: '#ef4444', fontSize: 12 }}
            />
          )}

          {recurringRanges.map((range, i) => (
            <ReferenceArea
              key={i}
              x1={toAge(range.x1)}
              x2={toAge(range.x2)}
              fill="#f59e0b"
              fillOpacity={0.08}
              strokeOpacity={0}
            />
          ))}

          {expenseEvents.map((evt) => (
            <ReferenceLine
              key={evt.year}
              x={toAge(evt.year)}
              stroke="#ef4444"
              strokeDasharray="4 3"
              strokeWidth={1.5}
            />
          ))}

          <Area
            type="monotone"
            dataKey="fireNumber"
            name="FIRE Target"
            stroke="#10b981"
            fill="url(#fireGradient)"
            strokeWidth={2}
            dot={false}
          />
          <Area
            type="monotone"
            dataKey="portfolio"
            name="Portfolio Value"
            stroke="#6366f1"
            fill="url(#portfolioGradient)"
            strokeWidth={2.5}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>

      {expenseEvents.length > 0 && (
        <div className="chart-expense-legend">
          {expenseEvents.map((evt) => (
            <span key={evt.year} className="chart-expense-item">
              <span className="chart-expense-dot" />
              {evt.labels.join(', ')} ({evt.calendarYear}): -{formatCurrencyFull(evt.total)}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
