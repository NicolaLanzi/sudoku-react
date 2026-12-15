import { useEffect, useMemo, useState } from 'react'
import Board from './components/Board'
import NumberPad from './components/NumberPad'
import {
  DIFFICULTIES,
  colOf,
  findConflicts,
  formatTime,
  isSolved,
  pruneNotes,
  rowOf,
  wrongCells,
} from './sudoku'
import { createGame, loadBestTimes, loadGame, saveBestTimes, saveGame } from './storage'
import './styles.css'

const MAX_HINTS = 3
const MAX_HISTORY = 60

function unionOf(sets) {
  const result = new Set()
  for (const set of sets) for (const value of set) result.add(value)
  return result
}

function Modal({ children, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

export default function App() {
  const [game, setGame] = useState(() => loadGame() ?? createGame('easy'))
  const [selected, setSelected] = useState(null)
  const [notesMode, setNotesMode] = useState(false)
  const [paused, setPaused] = useState(false)
  const [showErrors, setShowErrors] = useState(true)
  const [revealed, setRevealed] = useState(false)
  const [message, setMessage] = useState('')
  const [difficultyChoice, setDifficultyChoice] = useState(game.difficulty)
  const [best, setBest] = useState(() => loadBestTimes())
  const [generating, setGenerating] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showWin, setShowWin] = useState(false)

  const conflicts = useMemo(() => findConflicts(game.values), [game.values])
  const wrong = useMemo(() => wrongCells(game.values, game.solution), [game.values, game.solution])
  const errorSet = useMemo(
    () => (showErrors || revealed ? unionOf([conflicts, wrong]) : new Set()),
    [showErrors, revealed, conflicts, wrong],
  )
  const counts = useMemo(() => {
    const result = new Array(10).fill(0)
    for (const value of game.values) if (value) result[value]++
    return result
  }, [game.values])

  const hintsLeft = Math.max(0, MAX_HINTS - game.hintsUsed)
  const finished = game.completed
  const locked = paused || (finished && showWin) || generating

  useEffect(() => saveGame(game), [game])

  useEffect(() => {
    if (finished || paused || generating) return undefined
    const timer = setInterval(() => {
      setGame((current) =>
        current.completed ? current : { ...current, elapsed: current.elapsed + 1 },
      )
    }, 1000)
    return () => clearInterval(timer)
  }, [finished, paused, generating])

  useEffect(() => {
    if (finished) setShowWin(true)
  }, [finished])

  useEffect(() => {
    if (!finished) return
    setBest((current) => {
      const previous = current[game.difficulty]
      if (previous != null && previous <= game.elapsed) return current
      const next = { ...current, [game.difficulty]: game.elapsed }
      saveBestTimes(next)
      return next
    })
  }, [finished, game.difficulty, game.elapsed])

  useEffect(() => {
    if (!message) return undefined
    const timeout = setTimeout(() => setMessage(''), 4500)
    return () => clearTimeout(timeout)
  }, [message])

  function snapshot(current) {
    return {
      values: [...current.values],
      notes: [...current.notes],
      mistakes: current.mistakes,
      hintsUsed: current.hintsUsed,
    }
  }

  function commitValues(nextValues, nextNotes, options = {}) {
    setGame((current) => {
      const values = nextValues ?? current.values
      const notes = nextNotes ?? current.notes
      return {
        ...current,
        values,
        notes,
        mistakes: options.mistakes ?? current.mistakes,
        hintsUsed: options.hintsUsed ?? current.hintsUsed,
        completed: isSolved(values, current.solution),
        history: [...current.history.slice(-(MAX_HISTORY - 1)), snapshot(current)],
        future: [],
      }
    })
    setRevealed(false)
  }

  function handleNumber(digit) {
    if (locked || selected === null) return
    if (game.puzzle[selected]) {
      setMessage('Le celle date non possono essere modificate.')
      return
    }

    if (notesMode) {
      if (game.values[selected]) {
        setMessage('Cancella il valore prima di aggiungere appunti.')
        return
      }
      const notes = [...game.notes]
      notes[selected] ^= 1 << digit
      commitValues(game.values, notes)
      return
    }

    const values = [...game.values]
    values[selected] = digit
    const notes = pruneNotes(game.notes, selected, digit)
    const mistakes = game.mistakes + (digit === game.solution[selected] ? 0 : 1)
    commitValues(values, notes, { mistakes })
  }

  function handleClear() {
    if (locked || selected === null || game.puzzle[selected]) return
    const values = [...game.values]
    values[selected] = 0
    const notes = [...game.notes]
    notes[selected] = 0
    commitValues(values, notes)
  }

  function handleHint() {
    if (locked || hintsLeft <= 0) return
    const target =
      selected !== null && game.values[selected] !== game.solution[selected]
        ? selected
        : game.values.findIndex((value, index) => value !== game.solution[index])

    if (target < 0) {
      setMessage('Il sudoku è già completo!')
      return
    }

    const values = [...game.values]
    values[target] = game.solution[target]
    const notes = pruneNotes(game.notes, target, values[target])
    notes[target] = 0
    commitValues(values, notes, { hintsUsed: game.hintsUsed + 1 })
    setSelected(target)
    setMessage(`Suggerimento applicato in riga ${rowOf(target) + 1}, colonna ${colOf(target) + 1}.`)
  }

  function handleUndo() {
    if (locked) return
    setGame((current) => {
      if (!current.history.length) return current
      const previous = current.history[current.history.length - 1]
      return {
        ...current,
        values: previous.values,
        notes: previous.notes,
        mistakes: previous.mistakes,
        hintsUsed: previous.hintsUsed,
        completed: false,
        history: current.history.slice(0, -1),
        future: [...current.future, snapshot(current)],
      }
    })
    setRevealed(false)
  }

  function handleRedo() {
    if (locked) return
    setGame((current) => {
      if (!current.future.length) return current
      const next = current.future[current.future.length - 1]
      return {
        ...current,
        values: next.values,
        notes: next.notes,
        mistakes: next.mistakes,
        hintsUsed: next.hintsUsed,
        completed: isSolved(next.values, current.solution),
        history: [...current.history, snapshot(current)],
        future: current.future.slice(0, -1),
      }
    })
  }

  function startNewGame(difficulty) {
    if (!finished && game.elapsed > 0 && !window.confirm('La partita attuale verrà persa. Iniziare una nuova partita?')) {
      return
    }
    setGenerating(true)
    setPaused(false)
    setTimeout(() => {
      setGame(createGame(difficulty))
      setSelected(null)
      setNotesMode(false)
      setRevealed(false)
      setShowWin(false)
      setMessage('')
      setGenerating(false)
    }, 40)
  }

  function handleCheck() {
    if (finished) {
      setMessage('Sudoku già completato correttamente!')
      return
    }
    const issues = unionOf([conflicts, wrong])
    setRevealed(true)
    setMessage(
      issues.size
        ? `${issues.size} ${issues.size === 1 ? 'cella da correggere' : 'celle da correggere'}: controlla i valori evidenziati.`
        : 'Nessun errore fin qui: continua così!',
    )
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (locked || showHelp) return
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return

      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault()
        handleNumber(Number(event.key))
        return
      }
      if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
        event.preventDefault()
        handleClear()
        return
      }
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        setNotesMode((value) => !value)
        return
      }
      if (event.key.toLowerCase() === 'h') {
        event.preventDefault()
        handleHint()
        return
      }
      if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() === 'z') {
          event.preventDefault()
          event.shiftKey ? handleRedo() : handleUndo()
          return
        }
        if (event.key.toLowerCase() === 'y') {
          event.preventDefault()
          handleRedo()
          return
        }
      }

      const steps = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }
      if (event.key in steps) {
        event.preventDefault()
        setSelected((current) => {
          if (current === null) return 0
          if (event.key === 'ArrowLeft' && colOf(current) === 0) return current
          if (event.key === 'ArrowRight' && colOf(current) === 8) return current
          const next = current + steps[event.key]
          return next < 0 || next > 80 ? current : next
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [locked, showHelp, game, selected, notesMode])

  const currentDifficulty = DIFFICULTIES[game.difficulty] ?? DIFFICULTIES.easy
  const clues = game.puzzle.filter(Boolean).length
  const bestTime = best[game.difficulty]

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">9</div>
          <div>
            <h1>Sudoku</h1>
            <p>Allena la logica, una cella alla volta</p>
          </div>
        </div>
        <div className="stats">
          <div className="stat">
            <small>Tempo</small>
            <strong>{formatTime(game.elapsed)}</strong>
          </div>
          <div className="stat">
            <small>Errori</small>
            <strong className={game.mistakes ? 'danger' : ''}>{game.mistakes}</strong>
          </div>
          <div className="stat">
            <small>Suggerimenti</small>
            <strong>{hintsLeft}</strong>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="game-card">
          <div className="game-head">
            <div className="badges">
              <span className="badge primary">{currentDifficulty.label}</span>
              <span className="badge">{clues} indizi</span>
              {paused && <span className="badge warning">In pausa</span>}
            </div>
            <div className="head-actions">
              <label className="select-wrap">
                <span className="sr-only">Difficoltà</span>
                <select
                  value={difficultyChoice}
                  onChange={(event) => setDifficultyChoice(event.target.value)}
                  disabled={generating}
                >
                  {Object.entries(DIFFICULTIES).map(([key, value]) => (
                    <option key={key} value={key}>{value.label}</option>
                  ))}
                </select>
              </label>
              <button type="button" className="btn" onClick={() => startNewGame(difficultyChoice)} disabled={generating}>
                Nuova partita
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setPaused((value) => !value)}
                disabled={finished || generating}
              >
                {paused ? 'Riprendi' : 'Pausa'}
              </button>
            </div>
          </div>

          {message && <div className="message" role="status">{message}</div>}

          <div className="board-wrap">
            <Board
              values={game.values}
              puzzle={game.puzzle}
              notes={game.notes}
              selected={selected}
              errors={errorSet}
              onSelect={setSelected}
              disabled={locked}
            />
            {paused && !finished && (
              <div className="pause-overlay">
                <div className="pause-box">
                  <h2>In pausa</h2>
                  <p>Il tempo è fermo. Quando sei pronto riprendi pure.</p>
                  <button type="button" className="btn" onClick={() => setPaused(false)}>Riprendi</button>
                </div>
              </div>
            )}
            {generating && (
              <div className="pause-overlay">
                <div className="pause-box">
                  <div className="spinner" aria-hidden="true" />
                  <h2>Generazione in corso…</h2>
                  <p>Stiamo creando un puzzle con una sola soluzione.</p>
                </div>
              </div>
            )}
          </div>

          <p className="hint-line">
            Seleziona una cella, poi inserisci un numero con la tastiera o con il pannello.
          </p>
        </section>

        <aside className="side">
          <div className="panel">
            <h2>Valori</h2>
            <NumberPad
              counts={counts}
              onNumber={handleNumber}
              onClear={handleClear}
              notesMode={notesMode}
              onToggleNotes={() => setNotesMode((value) => !value)}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={game.history.length > 0}
              canRedo={game.future.length > 0}
              onHint={handleHint}
              hintsLeft={hintsLeft}
              disabled={locked}
            />
          </div>

          <div className="panel options">
            <h2>Partita</h2>
            <label className="switch">
              <input
                type="checkbox"
                checked={showErrors}
                onChange={(event) => {
                  setShowErrors(event.target.checked)
                  if (!event.target.checked) setRevealed(false)
                }}
              />
              <span>Mostra errori in tempo reale</span>
            </label>
            <button type="button" className="btn wide" onClick={handleCheck} disabled={generating}>
              Controlla soluzione
            </button>
            <button type="button" className="btn ghost wide" onClick={() => setShowHelp(true)}>
              Come si gioca
            </button>
            <div className="best">
              <small>Miglior tempo ({currentDifficulty.label.toLowerCase()})</small>
              <strong>{bestTime != null ? formatTime(bestTime) : '—'}</strong>
            </div>
          </div>

          <div className="panel shortcuts">
            <h2>Scorciatoie</h2>
            <ul>
              <li><kbd>1</kbd>–<kbd>9</kbd> Inserisci numero</li>
              <li><kbd>Canc</kbd> Svuota cella</li>
              <li><kbd>N</kbd> Appunti</li>
              <li><kbd>H</kbd> Suggerimento</li>
              <li><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Naviga</li>
              <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> Annulla</li>
            </ul>
          </div>
        </aside>
      </main>

      {finished && showWin && (
        <Modal onClose={() => setShowWin(false)}>
          <div className="win">
            <div className="win-icon">🎉</div>
            <h2>Sudoku completato!</h2>
            <p>Ottimo lavoro, hai risolto la griglia senza errori irrisolti.</p>
            <div className="win-stats">
              <div><small>Difficoltà</small><strong>{currentDifficulty.label}</strong></div>
              <div><small>Tempo</small><strong>{formatTime(game.elapsed)}</strong></div>
              <div><small>Errori</small><strong>{game.mistakes}</strong></div>
              <div><small>Suggerimenti</small><strong>{game.hintsUsed}</strong></div>
            </div>
            <div className="win-actions">
              <button type="button" className="btn" onClick={() => startNewGame(game.difficulty)}>Gioca ancora</button>
              <button type="button" className="btn ghost" onClick={() => setShowWin(false)}>
                Rivedi la griglia
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showHelp && (
        <Modal onClose={() => setShowHelp(false)}>
          <div className="help">
            <h2>Come si gioca</h2>
            <p>Compila ogni riga, colonna e quadrato 3×3 con i numeri da 1 a 9, senza ripetizioni.</p>
            <ul>
              <li>Le celle scure sono indizi iniziali e non si possono cambiare.</li>
              <li>Gli appunti aiutano a tenere traccia dei possibili valori.</li>
              <li>I valori errati vengono evidenziati se l'opzione è attiva, oppure dopo "Controlla soluzione".</li>
              <li>Hai a disposizione tre suggerimenti per partita.</li>
              <li>La partita viene salvata automaticamente nel browser.</li>
            </ul>
            <button type="button" className="btn wide" onClick={() => setShowHelp(false)}>Ho capito</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
