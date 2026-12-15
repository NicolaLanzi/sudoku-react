export default function NumberPad({
  counts,
  onNumber,
  onClear,
  notesMode,
  onToggleNotes,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onHint,
  hintsLeft,
  disabled,
}) {
  return (
    <div className="number-pad">
      <div className="digits">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
          const remaining = counts[digit] ?? 0
          return (
            <button
              key={digit}
              type="button"
              className="digit"
              onClick={() => onNumber(digit)}
              disabled={disabled || remaining <= 0}
              title={remaining > 0 ? `${remaining} ancora disponibili` : 'Numero completo'}
            >
              <span>{digit}</span>
              {remaining > 0 && <small>{remaining}</small>}
            </button>
          )
        })}
      </div>

      <div className="tool-row">
        <button
          type="button"
          className={`tool ${notesMode ? 'active' : ''}`}
          onClick={onToggleNotes}
          disabled={disabled}
          title="Attiva/disattiva appunti (N)"
        >
          <span className="tool-icon">✎</span>
          Appunti
        </button>
        <button type="button" className="tool" onClick={onClear} disabled={disabled} title="Cancella cella (Canc)">
          <span className="tool-icon">⌫</span>
          Cancella
        </button>
        <button type="button" className="tool" onClick={onUndo} disabled={disabled || !canUndo} title="Annulla (Ctrl+Z)">
          <span className="tool-icon">↶</span>
          Annulla
        </button>
        <button type="button" className="tool" onClick={onRedo} disabled={disabled || !canRedo} title="Ripristina (Ctrl+Y)">
          <span className="tool-icon">↷</span>
          Ripristina
        </button>
        <button
          type="button"
          className="tool hint"
          onClick={onHint}
          disabled={disabled || hintsLeft <= 0}
          title="Suggerimento (H)"
        >
          <span className="tool-icon">💡</span>
          Suggerimento ({hintsLeft})
        </button>
      </div>
    </div>
  )
}
