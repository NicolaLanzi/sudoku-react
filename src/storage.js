import { CELLS, generatePuzzle } from './sudoku'

const GAME_KEY = 'sudoku-react:game:v1'
const BEST_KEY = 'sudoku-react:best:v1'

export function createGame(difficulty = 'easy') {
  const { puzzle, solution } = generatePuzzle(difficulty)
  return {
    version: 1,
    difficulty,
    puzzle,
    values: [...puzzle],
    notes: new Array(CELLS).fill(0),
    solution,
    elapsed: 0,
    mistakes: 0,
    hintsUsed: 0,
    completed: false,
    history: [],
    future: [],
    startedAt: Date.now(),
  }
}

function isValidGame(game) {
  return (
    game &&
    game.version === 1 &&
    Array.isArray(game.puzzle) && game.puzzle.length === CELLS &&
    Array.isArray(game.values) && game.values.length === CELLS &&
    Array.isArray(game.notes) && game.notes.length === CELLS &&
    Array.isArray(game.solution) && game.solution.length === CELLS
  )
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(GAME_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return isValidGame(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveGame(game) {
  try {
    localStorage.setItem(GAME_KEY, JSON.stringify(game))
  } catch {
    // Memoria piena o localStorage non disponibile: il gioco continua in memoria.
  }
}

export function loadBestTimes() {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function saveBestTimes(best) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best))
  } catch {
    // Ignorato: non è critico.
  }
}
