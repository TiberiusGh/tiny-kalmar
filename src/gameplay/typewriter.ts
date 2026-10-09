export function createTypewriter(options: {
  charactersPerSecond: number
  onChange(visibleText: string): void
  onCharacterRevealed?(character: string, index: number): void
}) {
  const { charactersPerSecond, onChange, onCharacterRevealed } = options
  let fullText = ''
  let revealedCount = 0

  function revealUpTo(nextCount: number) {
    const clampedCount = Math.min(fullText.length, nextCount)
    const previousWholeCount = Math.floor(revealedCount)
    const nextWholeCount = Math.floor(clampedCount)
    revealedCount = clampedCount
    if (nextWholeCount === previousWholeCount) return
    for (let index = previousWholeCount; index < nextWholeCount; index++) onCharacterRevealed?.(fullText[index], index)
    onChange(fullText.slice(0, nextWholeCount))
  }

  function start(text: string) {
    fullText = text
    revealedCount = 0
    onChange('')
  }

  function update(deltaSeconds: number) {
    revealUpTo(revealedCount + charactersPerSecond * deltaSeconds)
  }

  function complete() {
    revealUpTo(fullText.length)
  }

  function isComplete() {
    return revealedCount >= fullText.length
  }

  return { start, update, complete, isComplete }
}
