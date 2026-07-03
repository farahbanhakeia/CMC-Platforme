// services/planning/conflictChecker.js

const { toMinutes } = require("./timeSlots");

/**
 * Vérifie chevauchement entre 2 séances
 */
function isOverlap(a, b) {
  const aStart = toMinutes(a.start);
  const aEnd = toMinutes(a.end);
  const bStart = toMinutes(b.start);
  const bEnd = toMinutes(b.end);

  return aStart < bEnd && bStart < aEnd;
}

/**
 * Vérifie si une séance peut être placée
 */
function hasConflict(newSeance, existingSeances) {
  return existingSeances.some((s) => {
    return (
      s.day === newSeance.day &&
      (
        s.salle?.toString?.() === newSeance.salle?.toString?.() ||
        s.formateur?.toString?.() === newSeance.formateur?.toString?.() ||
        s.groupe?.toString?.() === newSeance.groupe?.toString?.()
      ) &&
      isOverlap(s, newSeance)
    );
  });
}

module.exports = {
  isOverlap,
  hasConflict,
};