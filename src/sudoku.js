// Logica pura del Sudoku: generazione, risoluzione e validazione.
// Nessuna dipendenza da React: facile da testare e riutilizzare.

export const SIZE = 9
export const CELLS = SIZE * SIZE
export const FULL_MASK = 0x3fe // bit 1..9 accesi

export const DIFFICULTIES = {
  easy: { label: 'Facile', clues: 42 },
  medium: { label: 'Media', clues: 36 },
  hard: { label: 'Difficile', clues: 30 },
  expert: { label: 'Esperto', clues: 28 },
}

export function rowOf(index) {
  return Math.floor(index / SIZE)
}

export function colOf(index) {
  return index % SIZE
}

export function boxOf(index) {
  return Math.floor(rowOf(index) / 3) * 3 + Math.floor(colOf(index) / 3)
}

export const PEERS = (() => {
  const peers = []
  for (let i = 0; i < CELLS; i++) {
    const r = rowOf(i)
    const c = colOf(i)
    const set = new Set()
    for (let k = 0; k < SIZE; k++) {
      set.add(r * SIZE + k)
      set.add(k * SIZE + c)
    }
    const br = Math.floor(r / 3) * 3
    const bc = Math.floor(c / 3) * 3
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        set.add((br + dr) * SIZE + bc + dc)
      }
    }
    set.delete(i)
    peers.push([...set])
  }
  return peers
})()

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function popcount(value) {
  let count = 0
  while (value) {
    value &= value - 1
    count++
  }
  return count
}

function buildMasks(grid) {
  const rows = new Array(SIZE).fill(0)
  const cols = new Array(SIZE).fill(0)
  const boxes = new Array(SIZE).fill(0)

  for (let i = 0; i < CELLS; i++) {
    const value = grid[i]
    if (!value) continue
    const bit = 1 << value
    const r = rowOf(i)
    const c = colOf(i)
    const b = boxOf(i)
    if ((rows[r] | cols[c] | boxes[b]) & bit) return null // dato duplicato
    rows[r] |= bit
    cols[c] |= bit
    boxes[b] |= bit
  }
  return { rows, cols, boxes }
}

/** Crea una griglia completa e valida, scelta casualmente. */
export function createSolvedGrid() {
  const grid = new Array(CELLS).fill(0)
  const rows = new Array(SIZE).fill(0)
  const cols = new Array(SIZE).fill(0)
  const boxes = new Array(SIZE).fill(0)

  function dfs() {
    let best = -1
    let bestOptions = null

    for (let i = 0; i < CELLS; i++) {
      if (grid[i]) continue
      const r = rowOf(i)
      const c = colOf(i)
      const b = boxOf(i)
      const mask = FULL_MASK & ~(rows[r] | cols[c] | boxes[b])
      const options = []
      for (let v = 1; v <= SIZE; v++) {
        if (mask & (1 << v)) options.push(v)
      }
      if (!options.length) return false
      if (best === -1 || options.length < bestOptions.length) {
        best = i
        bestOptions = shuffle(options)
        if (options.length === 1) break
      }
    }

    if (best === -1) return true

    const r = rowOf(best)
    const c = colOf(best)
    const b = boxOf(best)

    for (const value of bestOptions) {
      const bit = 1 << value
      grid[best] = value
      rows[r] |= bit
      cols[c] |= bit
      boxes[b] |= bit

      if (dfs()) return true

      grid[best] = 0
      rows[r] &= ~bit
      cols[c] &= ~bit
      boxes[b] &= ~bit
    }
    return false
  }

  dfs()
  return grid
}

/**
 * Conta le soluzioni (al massimo `limit`) e restituisce la prima trovata.
 * Usata per garantire che ogni puzzle generato abbia una sola soluzione.
 */
export function countSolutions(grid, limit = 2) {
  const masks = buildMasks(grid)
  if (!masks) return { count: 0, solution: null }

  const { rows, cols, boxes } = masks
  const work = [...grid]
  let count = 0
  let firstSolution = null

  function dfs() {
    if (count >= limit) return

    let best = -1
    let bestMask = 0
    let bestCount = SIZE + 1

    for (let i = 0; i < CELLS; i++) {
      if (work[i]) continue
      const r = rowOf(i)
      const c = colOf(i)
      const b = boxOf(i)
      const mask = FULL_MASK & ~(rows[r] | cols[c] | boxes[b])
      const available = popcount(mask)
      if (available === 0) return
      if (available < bestCount) {
        best = i
        bestMask = mask
        bestCount = available
        if (available === 1) break
      }
    }

    if (best === -1) {
      count++
      if (!firstSolution) firstSolution = [...work]
      return
    }

    const r = rowOf(best)
    const c = colOf(best)
    const b = boxOf(best)

    for (let value = 1; value <= SIZE; value++) {
      const bit = 1 << value
      if (!(bestMask & bit)) continue

      work[best] = value
      rows[r] |= bit
      cols[c] |= bit
      boxes[b] |= bit

      dfs()

      work[best] = 0
      rows[r] &= ~bit
      cols[c] &= ~bit
      boxes[b] &= ~bit

      if (count >= limit) return
    }
  }

  dfs()
  return { count, solution: firstSolution }
}

export function solve(grid) {
  return countSolutions(grid, 1).solution
}

/** Genera un puzzle con soluzione unica e numero di indizi target. */
export function generatePuzzle(difficulty = 'easy') {
  const solution = createSolvedGrid()
  const puzzle = [...solution]
  const target = (DIFFICULTIES[difficulty] ?? DIFFICULTIES.easy).clues
  const positions = shuffle(Array.from({ length: CELLS }, (_, i) => i))

  let clues = CELLS
  for (const index of positions) {
    if (clues <= target) break
    const saved = puzzle[index]
    puzzle[index] = 0
    if (countSolutions(puzzle, 2).count !== 1) {
      puzzle[index] = saved
    } else {
      clues--
    }
  }

  return { puzzle, solution, clues, difficulty }
}

/** Restituisce gli indici delle celle in conflitto (valori duplicati). */
export function findConflicts(grid) {
  const conflicts = new Set()
  const addConflicts = (indices) => {
    const seen = new Map()
    for (const index of indices) {
      const value = grid[index]
      if (!value) continue
      if (!seen.has(value)) seen.set(value, [])
      seen.get(value).push(index)
    }
    for (const list of seen.values()) {
      if (list.length > 1) list.forEach((index) => conflicts.add(index))
    }
  }

  for (let r = 0; r < SIZE; r++) {
    addConflicts(Array.from({ length: SIZE }, (_, c) => r * SIZE + c))
  }
  for (let c = 0; c < SIZE; c++) {
    addConflicts(Array.from({ length: SIZE }, (_, r) => r * SIZE + c))
  }
  for (let b = 0; b < SIZE; b++) {
    const br = Math.floor(b / 3) * 3
    const bc = (b % 3) * 3
    const indices = []
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) indices.push((br + dr) * SIZE + bc + dc)
    }
    addConflicts(indices)
  }
  return conflicts
}

export function wrongCells(grid, solution) {
  const wrong = new Set()
  for (let i = 0; i < CELLS; i++) {
    if (grid[i] && solution && grid[i] !== solution[i]) wrong.add(i)
  }
  return wrong
}

export function isSolved(grid, solution) {
  return solution && grid.every((value, index) => value === solution[index])
}

export function candidatesFor(grid, index) {
  if (grid[index]) return []
  const r = rowOf(index)
  const c = colOf(index)
  const b = boxOf(index)
  let used = 0
  for (const peer of PEERS[index]) {
    if (grid[peer]) used |= 1 << grid[peer]
  }
  const result = []
  for (let v = 1; v <= SIZE; v++) {
    if (!(used & (1 << v))) result.push(v)
  }
  return result
}

/** Rimuove da una nota il numero appena inserito nelle celle vicine. */
export function pruneNotes(notes, index, value) {
  if (!value) return notes
  let bit = 1 << value
  const next = [...notes]
  for (const peer of PEERS[index]) {
    if (next[peer] & bit) next[peer] &= ~bit
  }
  return next
}

export function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
