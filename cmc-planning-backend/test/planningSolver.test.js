const test = require("node:test");
const assert = require("node:assert/strict");
const { prepareSessions } = require("../src/services/planning/solver/planningSolver");
const { checkConstraints, checkTeacherAvailability, hasTeacherAvailability } = require("../src/services/planning/solver/constraintChecker");
const { priority } = require("../src/services/planning/solver/heuristics");

const base = { _id: "a", groupe: "g1", module: "m1", formateur: "f1", heures_prevues: 10 };
// Le formateur f1 est réellement disponible toute la semaine (donnée enregistrée).
const availF1 = [{ formateur: "f1", jours: [], heure_debut: "08:30", heure_fin: "18:30" }];

test("un module de 10 h est réparti en quatre séances maximum", () => {
  const sessions = prepareSessions([base]);
  assert.equal(sessions.length, 4);
  assert.equal(sessions.reduce((total, session) => total + session.heuresPrevues, 0), 10);
});

test("la cinquième séance d'un module dans la semaine est refusée", () => {
  const days = ["Lundi", "Mardi", "Mercredi", "Jeudi"];
  const solution = days.map((jour, index) => ({ ...base, duree: 150, jour, start: "08:30", end: "11:00", salle: `s${index}` }));
  const candidate = { ...base, duree: 150, jour: "Vendredi", start: "08:30", end: "11:00", salle: "s9" };
  assert.equal(checkConstraints(solution, candidate, availF1), false);
});

test("les conflits de formateur sont refusés", () => {
  const solution = [{ ...base, duree: 150, jour: "Lundi", start: "08:30", end: "11:00", salle: "s1" }];
  const candidate = { ...base, module: "m2", groupe: "g2", duree: 150, jour: "Lundi", start: "08:30", end: "11:00", salle: "s2" };
  assert.equal(checkConstraints(solution, candidate, availF1), false);
});

test("un formateur sans disponibilité enregistrée n'est jamais planifié", () => {
  const candidate = { ...base, duree: 150, jour: "Lundi", start: "08:30", end: "11:00", salle: "s1" };
  // Aucune disponibilité fournie -> aucune disponibilité n'est inventée.
  assert.equal(checkConstraints([], candidate, []), false);
  assert.equal(checkTeacherAvailability(candidate, []), false);
  assert.equal(hasTeacherAvailability("f1", []), false);
  // Avec une disponibilité réelle, le même créneau devient planifiable.
  assert.equal(checkConstraints([], candidate, availF1), true);
});

test("une séance hors des disponibilités déclarées du formateur est refusée", () => {
  // f1 disponible uniquement le lundi 08:30 -> 11:00.
  const avail = [{ formateur: "f1", jours: ["lundi"], heure_debut: "08:30", heure_fin: "11:00" }];
  const lundiMatin = { ...base, duree: 150, jour: "Lundi", start: "08:30", end: "11:00", salle: "s1" };
  const mardi = { ...base, duree: 150, jour: "Mardi", start: "08:30", end: "11:00", salle: "s1" };
  const lundiApresMidi = { ...base, duree: 150, jour: "Lundi", start: "13:30", end: "16:00", salle: "s1" };
  assert.equal(checkTeacherAvailability(lundiMatin, avail), true);
  assert.equal(checkTeacherAvailability(mardi, avail), false);
  assert.equal(checkTeacherAvailability(lundiApresMidi, avail), false);
});

test("la fréquence hebdomadaire est proportionnelle aux volumes sur le même horizon", () => {
  const sessions = prepareSessions([
    { ...base, _id: "a", module: "mA", heures_prevues: 40 },
    { ...base, _id: "b", module: "mB", heures_prevues: 20 },
    { ...base, _id: "c", module: "mC", heures_prevues: 10 },
  ], 4);
  const count = (module) => sessions.filter((session) => session.module === module).length;
  assert.equal(count("mA"), 4);
  assert.equal(count("mB"), 2);
  assert.equal(count("mC"), 1);
});

test("la priorité diminue lorsque le module a déjà reçu des séances", () => {
  const session = { ...base, module: "mA", volumeTotal: 40, requiredWeeklyHours: 10 };
  const other = { ...base, module: "mB", volumeTotal: 20, requiredWeeklyHours: 5 };
  const initiallyHigher = priority(session, []) > priority(other, []);
  const afterFourPlacements = priority(session, [session, session, session, session]) < priority(other, []);
  assert.equal(initiallyHigher, true);
  assert.equal(afterFourPlacements, true);
});
