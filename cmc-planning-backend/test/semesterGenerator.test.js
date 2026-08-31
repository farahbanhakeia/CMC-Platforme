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

test("un petit module est réparti sur tout l'horizon (pas entassé au début)", () => {
  // volumeTotal 10h => 4 séances, sur un horizon de 8 semaines.
  const sessions = generateSemesterSessions([{ ...template, volumeTotal: 10 }], 8, "2026-08-30");
  assert.equal(sessions.length, 4);
  const semaines = sessions.map((s) => s.semaine);
  // Étalement régulier plutôt que semaines 1-2-3-4.
  assert.deepEqual(semaines, [1, 3, 5, 7]);
  // La dernière séance tombe tard dans l'horizon (équilibrage).
  assert.ok(Math.max(...semaines) >= 7);
});

test("un gros module occupe chaque semaine de l'horizon jusqu'à sa fin", () => {
  // volumeTotal 20h => 8 séances ; 1 séance/semaine sur 8 semaines.
  const sessions = generateSemesterSessions([{ ...template, volumeTotal: 20 }], 8, "2026-08-30");
  assert.equal(sessions.length, 8);
  assert.deepEqual(sessions.map((s) => s.semaine), [1, 2, 3, 4, 5, 6, 7, 8]);
});
