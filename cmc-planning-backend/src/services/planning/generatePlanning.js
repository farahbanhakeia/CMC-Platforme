const defaultSlots = require("./defaultSlots");
const { hasConflict } = require("./conflictChecker");
const { isFormateurAvailable } = require("./availabilityService");

/**
 * Génération planning simple mais solide
 */
async function generatePlanning({
  groupes,
  modules,
  formateurs,
  salles,
  disponibilitesFormateurs = [],
  existingSeances = [],
}) {
  const result = [];

  for (const groupe of groupes) {

    const modulesGroupe = modules.filter(
      m => m.groupe.toString() === groupe._id.toString()
    );

    for (const module of modulesGroupe) {

      const formateur = formateurs.find(
        f => f._id.toString() === module.formateur.toString()
      );

      if (!formateur) continue;

      let placed = false;

      for (const slot of defaultSlots) {

        // 1. disponibilité formateur
        const available = isFormateurAvailable(
          formateur._id,
          slot,
          disponibilitesFormateurs
        );

        if (!available) continue;

        const candidate = {
          groupe: groupe._id,
          module: module._id,
          formateur: formateur._id,
          salle: salles[0]._id, // simple (améliorable)
          day: slot.day,
          start: slot.start,
          end: slot.end,
        };

        // 2. conflits
        if (!hasConflict(candidate, [...existingSeances, ...result])) {
          result.push(candidate);
          placed = true;
          break;
        }
      }

      if (!placed) {
        console.log(`❌ Module non placé: ${module.name}`);
      }
    }
  }

  return result;
}

module.exports = generatePlanning;