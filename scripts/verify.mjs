import assert from 'node:assert/strict'
import {
  CELLS,
  DIFFICULTIES,
  countSolutions,
  createSolvedGrid,
  findConflicts,
  generatePuzzle,
  isSolved,
  pruneNotes,
  solve,
  wrongCells,
} from '../src/sudoku.js'

function assertValidSolution(grid) {
  assert.equal(grid.length, CELLS)
  assert.equal(findConflicts(grid).size, 0, 'la soluzione non deve avere conflitti')
  assert.ok(grid.every((value) => value >= 1 && value <= 9))
}

const solved = createSolvedGrid()
assertValidSolution(solved)
assert.equal(countSolutions(solved, 2).count, 1)

for (const [key, config] of Object.entries(DIFFICULTIES)) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { puzzle, solution, clues } = generatePuzzle(key)
    assertValidSolution(solution)
    assert.ok(clues <= config.clues, `${key}: troppe celle date`)
    assert.equal(puzzle.filter(Boolean).length, clues)
    assert.equal(countSolutions(puzzle, 2).count, 1, `${key}: la soluzione non è unica`)
    assert.deepEqual(solve(puzzle), solution, `${key}: solver errato`)
    assert.equal(findConflicts(puzzle).size, 0, `${key}: indizi in conflitto`)
    assert.ok(
      puzzle.every((value, index) => value === 0 || value === solution[index]),
      `${key}: indizi non coerenti con la soluzione`,
    )
    assert.equal(isSolved(solution, solution), true)
    assert.equal(isSolved(puzzle, solution), false)
  }
  console.log(`${config.label}: 3 puzzle generati e verificati (obiettivo ${config.clues} indizi)`)
}

const corrupted = [...solved]
corrupted[0] = corrupted[0] === 9 ? 1 : 9
assert.equal(wrongCells(corrupted, solved).has(0), true)
assert.equal(findConflicts(corrupted).size > 0, true)

let notes = new Array(CELLS).fill(0)
notes[1] = 1 << 5
notes = pruneNotes(notes, 0, 5)
assert.equal(notes[1] & (1 << 5), 0, 'gli appunti vicini vanno ripuliti')

console.log('Tutti i controlli di generazione, risoluzione e validazione sono passati.')
