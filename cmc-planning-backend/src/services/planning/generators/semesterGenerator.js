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
    if (group.remaining > group.templates.length * numberWeeks) {
      throw new Error("Le volume horaire ne peut pas être réparti sur la période demandée.");
    }

    for (let semaine = 1; semaine <= numberWeeks && group.remaining > 0; semaine += 1) {
      for (const session of group.templates) {
        if (group.remaining <= 0) break;

        result.push({
          ...session,
          semaine,
          date: calculateDate(startDate, semaine, session.jour),
          duree: SESSION_DURATION_MINUTES,
          end: addMinutes(session.start, SESSION_DURATION_MINUTES)
        });
        group.remaining -= 1;
      }
    }
  }

  return result;
}

module.exports = { generateSemesterSessions, calculateDate, startOfTeachingWeek, addMinutes };
