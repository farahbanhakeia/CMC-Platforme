// services/planning/timeSlots.js

/**
 * Convert "HH:mm" → minutes
 */
function toMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Convert minutes → "HH:mm"
 */
function toTime(min) {
  const h = String(Math.floor(min / 60)).padStart(2, "0");
  const m = String(min % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Générer un créneau personnalisé (utile si durée 2h etc.)
 */
function buildSlot(day, start, durationMinutes) {
  const startMin = toMinutes(start);
  const endMin = startMin + durationMinutes;

  return {
    day,
    start,
    end: toTime(endMin),
    duration: durationMinutes,
  };
}

/**
 * Vérifie si un slot respecte pause déjeuner
 */
function isLunchBreak(start, end) {
  const s = toMinutes(start);
  const e = toMinutes(end);

  return s < 12 * 60 && e > 12 * 60; // chevauche midi
}

module.exports = {
  toMinutes,
  toTime,
  buildSlot,
  isLunchBreak,
};