// services/planning/availabilityService.js

const { toMinutes } = require("./timeSlots");

/**
 * Vérifie si un slot est dans la plage globale (heure_debut / heure_fin)
 */
function inGlobalRange(slot, dispo) {
  if (!dispo.heure_debut || !dispo.heure_fin) return true;

  const slotStart = toMinutes(slot.start);
  const slotEnd = toMinutes(slot.end);

  return (
    slotStart >= toMinutes(dispo.heure_debut) &&
    slotEnd <= toMinutes(dispo.heure_fin)
  );
}

/**
 * Vérifie si le slot est dans planning détaillé du jour
 */
function inDailyPlanning(slot, dispo) {
  const dayPlanning = dispo.planning?.[slot.day];

  if (!dayPlanning || dayPlanning.length === 0) return true;

  const slotStart = toMinutes(slot.start);
  const slotEnd = toMinutes(slot.end);

  return dayPlanning.some((p) => {
    const pStart = toMinutes(p.start);
    const pEnd = toMinutes(p.end);

    return slotStart >= pStart && slotEnd <= pEnd;
  });
}

/**
 * Vérifie jours autorisés
 */
function isDayAllowed(slot, dispo) {
  if (!dispo.jours || dispo.jours.length === 0) return true;
  return dispo.jours.includes(slot.day);
}

/**
 * MAIN CHECK
 */
function isFormateurAvailable(formateurId, slot, disponibilites) {
  const dispo = disponibilites.find(
    (d) => d.formateur.toString() === formateurId.toString()
  );

  if (!dispo) return false;

  return (
    isDayAllowed(slot, dispo) &&
    inGlobalRange(slot, dispo) &&
    inDailyPlanning(slot, dispo)
  );
}

module.exports = {
  isFormateurAvailable,
};