const test = require("node:test");
const assert = require("node:assert/strict");
const { detectSessionConflicts } = require("../src/services/planning/services/planningConflictService");

const validSession = {
  _id: "session-1",
  etat: "PLANIFIEE",
  jour: "Lundi",
  date: "2026-09-07T00:00:00.000Z",
  start: "08:30",
  end: "11:00",
  duree: 150,
  groupe: "group-1",
  module: "module-1",
  formateur: "teacher-1",
  salle: "room-1"
};

test("un créneau hors grille officielle est un conflit bloquant", () => {
  const { errors, warnings } = detectSessionConflicts([
    { ...validSession, start: "09:00", end: "11:30" }
  ]);

  assert.equal(errors.some((conflict) => conflict.type === "CRENEAU_NON_OFFICIEL"), true);
  assert.equal(warnings.some((conflict) => conflict.type === "CRENEAU_NON_OFFICIEL"), false);
});

test("un créneau officiel ne crée pas de conflit de grille", () => {
  const { errors } = detectSessionConflicts([validSession]);

  assert.equal(errors.some((conflict) => conflict.type === "CRENEAU_NON_OFFICIEL"), false);
});

test("les quatre heures de début officielles sont acceptées, les autres refusées", () => {
  const officiels = [
    { start: "08:30", end: "11:00" },
    { start: "11:00", end: "13:30" },
    { start: "13:30", end: "16:00" },
    { start: "16:00", end: "18:30" },
  ];
  for (const slot of officiels) {
    const { errors } = detectSessionConflicts([{ ...validSession, ...slot }]);
    assert.equal(errors.some((c) => c.type === "CRENEAU_NON_OFFICIEL"), false, `${slot.start} doit être accepté`);
  }

  for (const start of ["09:00", "10:00", "14:30", "16:30"]) {
    const { errors } = detectSessionConflicts([{ ...validSession, start, end: "17:00" }]);
    assert.equal(errors.some((c) => c.type === "CRENEAU_NON_OFFICIEL"), true, `${start} doit être refusé`);
  }
});

test("le dimanche est un jour interdit", () => {
  const { errors } = detectSessionConflicts([{ ...validSession, jour: "Dimanche" }]);
  assert.equal(errors.some((c) => c.type === "CRENEAU_NON_OFFICIEL"), true);
});

test("une durée différente de 150 minutes est un conflit bloquant", () => {
  const { errors } = detectSessionConflicts([{ ...validSession, start: "08:30", end: "10:00", duree: 90 }]);
  assert.equal(errors.some((c) => c.type === "DUREE_INVALIDE" || c.type === "CRENEAU_NON_OFFICIEL"), true);
});

test("deux groupes partageant le même formateur au même créneau sont en conflit", () => {
  const { errors } = detectSessionConflicts([
    { ...validSession, _id: "s1", groupe: "group-1", module: "module-1", salle: "room-1" },
    { ...validSession, _id: "s2", groupe: "group-2", module: "module-2", salle: "room-2" },
  ]);
  assert.equal(errors.some((c) => c.type === "CONFLIT_FORMATEUR"), true);
});

test("deux groupes partageant la même salle au même créneau sont en conflit", () => {
  const { errors } = detectSessionConflicts([
    { ...validSession, _id: "s1", groupe: "group-1", module: "module-1", formateur: "teacher-1", salle: "room-9" },
    { ...validSession, _id: "s2", groupe: "group-2", module: "module-2", formateur: "teacher-2", salle: "room-9" },
  ]);
  assert.equal(errors.some((c) => c.type === "CONFLIT_SALLE"), true);
});

test("un groupe avec deux modules au même créneau est en conflit", () => {
  const { errors } = detectSessionConflicts([
    { ...validSession, _id: "s1", groupe: "group-1", module: "module-1", formateur: "teacher-1", salle: "room-1" },
    { ...validSession, _id: "s2", groupe: "group-1", module: "module-2", formateur: "teacher-2", salle: "room-2" },
  ]);
  assert.equal(errors.some((c) => c.type === "CONFLIT_GROUPE"), true);
});

test("un même formateur sur deux jours différents n'est pas un conflit", () => {
  const { errors } = detectSessionConflicts([
    { ...validSession, _id: "s1", jour: "Lundi", date: "2026-09-07T00:00:00.000Z" },
    { ...validSession, _id: "s2", jour: "Mardi", date: "2026-09-08T00:00:00.000Z", groupe: "group-2", salle: "room-2", module: "module-2" },
  ]);
  assert.equal(errors.some((c) => c.type === "CONFLIT_FORMATEUR"), false);
});
