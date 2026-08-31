const { DAYS, SESSION_DURATION_MINUTES } = require("../constants/planningRules");

function startOfTeachingWeek(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("dateDebut invalide");
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
}

function calculateDate(startDate, week, day) {
  const dayIndex = DAYS.indexOf(day);
  if (dayIndex < 0) throw new Error(`Jour invalide: ${day}`);
  const date = startOfTeachingWeek(startDate);
  date.setDate(date.getDate() + ((week - 1) * 7) + dayIndex);
  return date;
}

function addMinutes(time, duration) {
  const [hour, minute] = String(time).split(":").map(Number);
  const value = hour * 60 + minute + duration;
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function sessionGroupKey(session) {
  const id = session.affectationId?._id || session.affectationId || session.affectation?._id || session.affectation;
  return String(id || `${session.groupe}-${session.module}-${session.formateur}`);
}

function requiredSessionCount(session) {
  const totalMinutes = Math.round(Number(session.volumeTotal ?? session.heuresPrevues ?? 0) * 60);
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    throw new Error("Le volume horaire d'une affectation doit être supérieur à zéro.");
  }
  // A curriculum volume such as 72 h cannot be represented by 150-minute
  // sessions exactly. Round up its final occurrence instead of emitting an
  // invalid 30-minute session; validation accepts the existing harmless
  // surplus but never an underscheduled module.
  return Math.ceil(totalMinutes / SESSION_DURATION_MINUTES);
}

function generateSemesterSessions(weeklySessions, numberWeeks, startDate) {
  const result = [];
  const byAffectation = new Map();

  for (const session of weeklySessions) {
    const key = sessionGroupKey(session);
    const group = byAffectation.get(key) || { templates: [], remaining: requiredSessionCount(session) };
    group.templates.push(session);
    byAffectation.set(key, group);
  }

  for (const group of byAffectation.values()) {
    const perWeek = group.templates.length;
    const totalOccurrences = group.remaining;

    if (totalOccurrences > perWeek * numberWeeks) {
      throw new Error("Le volume horaire ne peut pas être réparti sur la période demandée.");
    }

    // Équilibrage (cf. objectif métier) : au lieu d'entasser les séances dans
    // les premières semaines, on répartit les semaines actives UNIFORMÉMENT sur
    // tout l'horizon. Un petit module (peu de séances) est ainsi étalé et ne se
    // termine plus beaucoup trop tôt par rapport à un gros module.
    const activeWeeks = Math.max(1, Math.ceil(totalOccurrences / perWeek));
    let placed = 0;

    for (let index = 0; index < activeWeeks && placed < totalOccurrences; index += 1) {
      // Semaines réparties par pas régulier : 0..activeWeeks-1 -> 1..numberWeeks.
      const semaine = Math.min(
        numberWeeks,
        Math.floor((index * numberWeeks) / activeWeeks) + 1
      );

      for (const session of group.templates) {
        if (placed >= totalOccurrences) break;

        result.push({
          ...session,
          semaine,
          date: calculateDate(startDate, semaine, session.jour),
          duree: SESSION_DURATION_MINUTES,
          end: addMinutes(session.start, SESSION_DURATION_MINUTES)
        });
        placed += 1;
      }
    }
  }

  return result;
}

module.exports = { generateSemesterSessions, calculateDate, startOfTeachingWeek, addMinutes };
