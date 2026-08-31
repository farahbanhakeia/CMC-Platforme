const { TIME_SLOTS } = require("../constants/weekSlots");
const { DAYS, SESSION_DURATION_MINUTES, MAX_SESSIONS_PER_GROUP_PER_DAY, MAX_MODULE_HOURS_PER_WEEK } = require("../constants/planningRules");
function getId(value) { if (!value) return null; if (typeof value === "string") return value; return (value._id || value.id || value).toString(); }
function sameId(a, b) { const left = getId(a); const right = getId(b); return Boolean(left && right && left === right); }
function timeToMinutes(value) { if (!/^\d{2}:\d{2}$/.test(value || "")) return null; const [h, m] = value.split(":").map(Number); return h * 60 + m; }
function overlap(aStart, aEnd, bStart, bEnd) { return timeToMinutes(aStart) < timeToMinutes(bEnd) && timeToMinutes(bStart) < timeToMinutes(aEnd); }
function isOfficialSlot(session) { return DAYS.includes(session.jour) && TIME_SLOTS.some(slot => slot.start === session.start && slot.end === session.end); }
function checkDuration(session) { return timeToMinutes(session.end) - timeToMinutes(session.start) === SESSION_DURATION_MINUTES; }
function normalizeDay(value) { return String(value || "").trim().toLowerCase(); }
// Indique si au moins une disponibilité a été enregistrée pour ce formateur.
// Sert à distinguer « disponibilité NON RENSEIGNÉE » (aucune ligne) de
// « disponibilité renseignée » — utilisé uniquement pour l'information, jamais
// pour bloquer la génération.
function hasTeacherAvailability(formateur, disponibilites = []) { return disponibilites.some(d => sameId(d.formateur, formateur)); }
// Règle métier :
//  - Disponibilité RENSEIGNÉE -> contrainte STRICTE : la séance doit être
//    entièrement comprise dans un jour + créneau déclaré.
//  - Disponibilité NON RENSEIGNÉE (aucune ligne) -> on ne considère PAS le
//    formateur comme indisponible : tout créneau officiel est autorisé, les
//    autres contraintes (conflits, salle, groupe, durée...) faisant foi.
function checkTeacherAvailability(session, disponibilites = []) { const own = disponibilites.filter(d => sameId(d.formateur, session.formateur)); if (!own.length) return true; return own.some(d => { const days = d.jours || []; const dayAllowed = !days.length || days.map(normalizeDay).includes(normalizeDay(session.jour)); const from = timeToMinutes(d.heure_debut || "08:30"); const to = timeToMinutes(d.heure_fin || "18:30"); return dayAllowed && timeToMinutes(session.start) >= from && timeToMinutes(session.end) <= to; }); }
function checkRoomAvailability(session, disponibilites = []) { const own = disponibilites.filter(d => sameId(d.salle, session.salle)); return !own.some(d => { const dayMatches = d.jour ? normalizeDay(d.jour) === normalizeDay(session.jour) : false; const sameDate = d.date && session.date && new Date(d.date).toDateString() === new Date(session.date).toDateString(); if (!dayMatches && !sameDate) return false; if (!d.heure_debut || !d.heure_fin) return true; return overlap(session.start, session.end, d.heure_debut, d.heure_fin); }); }
function hasConflict(solution, session, identity) { return solution.some(s => identity(s, session) && s.jour === session.jour && overlap(s.start, s.end, session.start, session.end)); }
function checkConstraints(solution, session, teacherAvailabilities = [], roomAvailabilities = []) { if (!isOfficialSlot(session) || !checkDuration(session) || !checkTeacherAvailability(session, teacherAvailabilities) || !checkRoomAvailability(session, roomAvailabilities)) return false; if (hasConflict(solution, session, (a,b) => sameId(a.groupe,b.groupe)) || hasConflict(solution, session, (a,b) => sameId(a.formateur,b.formateur)) || hasConflict(solution, session, (a,b) => sameId(a.salle,b.salle))) return false; const moduleMinutes = solution.filter(s => sameId(s.groupe, session.groupe) && sameId(s.module, session.module)).reduce((total, s) => total + Number(s.duree || SESSION_DURATION_MINUTES), 0) + Number(session.duree || SESSION_DURATION_MINUTES); if (moduleMinutes > MAX_MODULE_HOURS_PER_WEEK * 60) return false; return solution.filter(s => sameId(s.groupe, session.groupe) && s.jour === session.jour).length < MAX_SESSIONS_PER_GROUP_PER_DAY; }
module.exports = { checkConstraints, getId, sameId, timeToMinutes, overlap, isOfficialSlot, checkDuration, checkTeacherAvailability, hasTeacherAvailability, checkRoomAvailability };
