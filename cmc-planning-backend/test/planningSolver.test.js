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

test("un formateur sans disponibilité renseignée peut être planifié sur tout créneau officiel", () => {
  const lundi = { ...base, duree: 150, jour: "Lundi", start: "08:30", end: "11:00", salle: "s1" };
  const samedi = { ...base, duree: 150, jour: "Samedi", start: "16:00", end: "18:30", salle: "s1" };
  // Disponibilité NON RENSEIGNÉE => on ne bloque pas : tout créneau officiel est autorisé.
  assert.equal(hasTeacherAvailability("f1", []), false);
  assert.equal(checkTeacherAvailability(lundi, []), true);
  assert.equal(checkTeacherAvailability(samedi, []), true);
  assert.equal(checkConstraints([], lundi, []), true);
  assert.equal(checkConstraints([], samedi, []), true);
  // Un créneau hors grille (dimanche / heure non officielle) reste refusé.
  const dimanche = { ...base, duree: 150, jour: "Dimanche", start: "08:30", end: "11:00", salle: "s1" };
  const heureNonOfficielle = { ...base, duree: 150, jour: "Lundi", start: "09:00", end: "11:30", salle: "s1" };
  assert.equal(checkConstraints([], dimanche, []), false);
  assert.equal(checkConstraints([], heureNonOfficielle, []), false);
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

test("un module de 40h ne dépasse jamais 4 séances (10h) par semaine", () => {
  const weekly = prepareSessions([{ ...base, module: "mA", heures_prevues: 40 }], 4);
  assert.equal(weekly.length, 4); // 4 x 2h30 = 10h max/semaine
  assert.ok(weekly.length * 2.5 <= 10);
});

test("des modules 40/25/15/10 reçoivent des séances proportionnelles et dynamiques", () => {
  const sessions = prepareSessions([
    { ...base, _id: "a", module: "mA", heures_prevues: 40 },
    { ...base, _id: "b", module: "mB", heures_prevues: 25 },
    { ...base, _id: "c", module: "mC", heures_prevues: 15 },
    { ...base, _id: "d", module: "mD", heures_prevues: 10 },
  ], 4);
  const count = (m) => sessions.filter((s) => s.module === m).length;
  // Plus le volume est grand, plus il reçoit de séances/semaine (jamais > 4).
  assert.equal(count("mA"), 4);
  assert.equal(count("mB"), 3);
  assert.equal(count("mC"), 2);
  assert.equal(count("mD"), 1);
});

test("un même module peut avoir plusieurs séances dans la même semaine (jusqu'à 4)", () => {
  const jour = ["Lundi", "Mardi", "Mercredi", "Jeudi"];
  const solution = [];
  for (let i = 0; i < 3; i += 1) solution.push({ ...base, duree: 150, jour: jour[i], start: "08:30", end: "11:00", salle: `s${i}` });
  // La 4e séance du même module la même semaine (un autre jour) est AUTORISÉE (10h).
  const quatrieme = { ...base, duree: 150, jour: jour[3], start: "08:30", end: "11:00", salle: "s3" };
  assert.equal(checkConstraints(solution, quatrieme, availF1), true);
  // La 5e est refusée (12h30 > 10h).
  const cinquieme = { ...base, duree: 150, jour: "Vendredi", start: "08:30", end: "11:00", salle: "s4" };
  assert.equal(checkConstraints([...solution, quatrieme], cinquieme, availF1), false);
});

test("la priorité diminue lorsque le module a déjà reçu des séances", () => {
  const session = { ...base, module: "mA", volumeTotal: 40, requiredWeeklyHours: 10 };
  const other = { ...base, module: "mB", volumeTotal: 20, requiredWeeklyHours: 5 };
  const initiallyHigher = priority(session, []) > priority(other, []);
  const afterFourPlacements = priority(session, [session, session, session, session]) < priority(other, []);
  assert.equal(initiallyHigher, true);
  assert.equal(afterFourPlacements, true);
});
