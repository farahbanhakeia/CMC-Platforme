const test = require("node:test");
const assert = require("node:assert/strict");
const { generateSemesterSessions } = require("../src/services/planning/generators/semesterGenerator");

const template = {
  affectationId: "affectation-1",
  groupe: "groupe-1",
  module: "module-1",
  formateur: "formateur-1",
  salle: "salle-1",
  jour: "Lundi",
  start: "08:30",
  end: "11:00",
  volumeTotal: 10
};

test("la génération semestrielle ne crée que des séances de 150 minutes", () => {
  const sessions = generateSemesterSessions([template, { ...template, start: "11:00", end: "13:30" }], 2, "2026-08-30");

  assert.equal(sessions.length, 4);
  assert.deepEqual(sessions.map((session) => session.duree), [150, 150, 150, 150]);
  assert.deepEqual(sessions.map((session) => session.end), ["11:00", "13:30", "11:00", "13:30"]);
});

test("un volume non multiple de 150 minutes est arrondi sans créer de séance tronquée", () => {
  const sessions = generateSemesterSessions([{ ...template, volumeTotal: 3 }], 2, "2026-08-30");

  assert.equal(sessions.length, 2);
  assert.deepEqual(sessions.map((session) => session.duree), [150, 150]);
  assert.deepEqual(sessions.map((session) => session.end), ["11:00", "11:00"]);
});
