export default function InputField({ label, id, value, onChange, prefix, suffix, min, max, step, hint, warning }) {
  return (
    <div className="input-field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="input-hint">{hint}</p>}
      {warning && <p className="input-warning">{warning}</p>}
      <div className="input-wrapper">
        {prefix && <span className="input-adornment">{prefix}</span>}
        <input
          id={id}
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min={min}
          max={max}
          step={step ?? 1}
        />
        {suffix && <span className="input-adornment input-adornment-right">{suffix}</span>}
      </div>
    </div>
  )
}
