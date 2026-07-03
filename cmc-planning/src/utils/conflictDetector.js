export function detectConflicts(events) {
  return events.map((e, i) => {
    const conflict = events.some((other, j) =>
      i !== j &&
      e.start === other.start &&
      e.room === other.room
    )

    return {
      ...e,
      conflict
    }
  })
}