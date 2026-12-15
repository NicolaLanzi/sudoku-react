import { CELLS, rowOf, colOf, boxOf } from '../sudoku'

const NOTE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

export default function Board({
  values,
  puzzle,
  notes,
  selected,
  highlighted,
  errors,
  onSelect,
  disabled,
}) {
  const selectedRow = selected !== null ? rowOf(selected) : -1
  const selectedCol = selected !== null ? colOf(selected) : -1
  const selectedBox = selected !== null ? boxOf(selected) : -1

  return (
    <div className="board" role="grid" aria-label="Griglia Sudoku">
      {Array.from({ length: CELLS }, (_, index) => {
        const value = values[index]
        const isGiven = puzzle[index] !== 0
        const isSelected = index === selected
        const isPeer =
          selected !== null &&
          (rowOf(index) === selectedRow ||
            colOf(index) === selectedCol ||
            boxOf(index) === selectedBox)
        const isSame =
          selected !== null && value !== 0 && value === values[selected]
        const isError = errors.has(index)
        const noteBits = notes[index]

        const classes = ['cell']
        if (isGiven) classes.push('given')
        else if (value) classes.push('user')
        if (isPeer) classes.push('peer')
        if (isSame) classes.push('same')
        if (isSelected) classes.push('selected')
        if (isError) classes.push('error')

        return (
          <button
            key={index}
            type="button"
            role="gridcell"
            className={classes.join(' ')}
            aria-label={`Riga ${rowOf(index) + 1}, colonna ${colOf(index) + 1}${
              value ? `, valore ${value}` : ', vuota'
            }`}
            aria-selected={isSelected}
            disabled={disabled}
            onClick={() => onSelect(index)}
          >
            {value ? (
              <span className="value">{value}</span>
            ) : noteBits ? (
              <span className="notes" aria-hidden="true">
                {NOTE_VALUES.map((n) => (
                  <span key={n} className="note">
                    {noteBits & (1 << n) ? n : ''}
                  </span>
                ))}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
