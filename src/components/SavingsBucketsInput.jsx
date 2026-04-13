export default function SavingsBucketsInput({
  investmentsBalance, onInvestmentsChange,
  savingsBalance,     onSavingsChange,
  cashBalance,        onCashChange,
  investmentReturn,   onInvestmentReturnChange,
  inflationRate,      onInflationRateChange,
}) {
  const total = Number(investmentsBalance) + Number(savingsBalance) + Number(cashBalance)
  const realReturn = (Number(investmentReturn) - Number(inflationRate)).toFixed(1)

  return (
    <div className="buckets-input">
      <h2>Current Savings</h2>

      {/* Investments */}
      <div className="bucket-row">
        <span className="bucket-label">Investments</span>
        <div className="input-wrapper bucket-amount">
          <span className="input-adornment">$</span>
          <input
            type="number"
            value={investmentsBalance}
            onChange={(e) => onInvestmentsChange(e.target.value)}
            min={0}
            step={1000}
          />
        </div>
        <div className="input-wrapper bucket-rate">
          <input
            type="number"
            value={investmentReturn}
            onChange={(e) => onInvestmentReturnChange(e.target.value)}
            min={0}
            max={30}
            step={0.1}
          />
          <span className="input-adornment input-adornment-right">%</span>
        </div>
      </div>
      <p className="input-hint" style={{ marginBottom: '0.6rem' }}>
        Nominal return. Real return after inflation: <strong>{realReturn}%</strong>
      </p>

      {/* Savings */}
      <div className="bucket-row">
        <span className="bucket-label">Savings</span>
        <div className="input-wrapper bucket-amount">
          <span className="input-adornment">$</span>
          <input
            type="number"
            value={savingsBalance}
            onChange={(e) => onSavingsChange(e.target.value)}
            min={0}
            step={1000}
          />
        </div>
        <span className="bucket-rate-badge">0% real</span>
      </div>

      {/* Cash */}
      <div className="bucket-row">
        <span className="bucket-label">Cash</span>
        <div className="input-wrapper bucket-amount">
          <span className="input-adornment">$</span>
          <input
            type="number"
            value={cashBalance}
            onChange={(e) => onCashChange(e.target.value)}
            min={0}
            step={1000}
          />
        </div>
        <span className="bucket-rate-badge bucket-rate-badge--negative">-1% real</span>
      </div>

      {/* Inflation */}
      <div className="bucket-row">
        <span className="bucket-label">Inflation</span>
        <div style={{ flex: 1 }} />
        <div className="input-wrapper bucket-rate">
          <input
            type="number"
            value={inflationRate}
            onChange={(e) => onInflationRateChange(e.target.value)}
            min={0}
            max={15}
            step={0.5}
          />
          <span className="input-adornment input-adornment-right">%</span>
        </div>
      </div>

      {/* Total */}
      <div className="bucket-total">
        <span>Total</span>
        <span>${total.toLocaleString()}</span>
      </div>
    </div>
  )
}
