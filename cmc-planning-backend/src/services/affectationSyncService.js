const Groupe = require("../models/Groupe");
const Formateur = require("../models/Formateur");
const Affectation = require("../models/Affectation");

function idOf(value) {
  if (!value) {
    return value;
  }

  if (value._id) {
    return value._id;
  }

  // Un ObjectId Mongoose expose aussi une propriété `id` de type Buffer.
  // Elle ne doit pas être utilisée à la place de l'ObjectId lui-même.
  if (typeof value === "object" && typeof value.id === "string") {
    return value.id;
  }

  return value;
}

function idsAreEqual(left, right) {
  return String(idOf(left)) === String(idOf(right));
}

function keyOf({ groupe, module, formateur, departement }) {
  return [groupe, module, formateur, departement]
    .map((value) => String(idOf(value)))
    .join(":");
}

function plannedHours(module) {
  const heures = Number(module.nbr_heures || 0);
  return Number.isFinite(heures) ? heures : 0;
}

/**
 * Construit la source unique utilisée par l'écran /affectations et par la
 * synchronisation : Groupe -> Module -> Formateur ayant le module ET le groupe.
 */
async function construireSourceAffectations({ departementId } = {}) {
  const filter = departementId ? { departement: departementId } : {};

  const [groupes, formateurs] = await Promise.all([
    Groupe.find(filter)
      .populate("filiere")
      .populate("modules")
      .populate("departement")
      .lean(),
    Formateur.find(filter).lean()
  ]);

  const affichage = {};
  const planifiables = [];
  const departementIds = new Set(departementId ? [String(departementId)] : []);

  for (const groupe of groupes) {
    const groupeDepartement = idOf(groupe.departement);

    if (!groupeDepartement) {
      continue;
    }

    departementIds.add(String(groupeDepartement));

    const depName = groupe.departement?.nom || "Département inconnu";

    if (!affichage[depName]) {
      affichage[depName] = [];
    }

    const modules = (groupe.modules || [])
      .filter((module) => module && module._id)
      .map((module) => {
        const formateursModule = formateurs.filter((formateur) => {
          const hasModule = (formateur.modules || []).some((formateurModule) =>
            idsAreEqual(formateurModule.module_id, module._id)
          );

          const hasGroupe = (formateur.groupes || []).some((formateurGroupe) =>
            idsAreEqual(formateurGroupe.groupe_id, groupe._id)
          );

          return hasModule && hasGroupe;
        });

        for (const formateur of formateursModule) {
          planifiables.push({
            groupe: groupe._id,
            module: module._id,
            formateur: formateur._id,
            departement: groupeDepartement,
            heures_prevues: plannedHours(module)
          });
        }

        return {
          nom: module.nom,
          abbr: module.abbreviation,
          formateurs: formateursModule.length
            ? formateursModule.map(
                (formateur) => `${formateur.nom_formateur} ${formateur.prenom_formateur}`
              )
            : ["undefined"]
        };
      });

    affichage[depName].push({
      groupe: groupe.nom_groupe,
      filiere: {
        nom: groupe.filiere?.nom || "undefined",
        abbr: groupe.filiere?.abbreviation || "undefined"
      },
      modules
    });
  }

  return {
    affichage,
    planifiables,
    departementIds: [...departementIds]
  };
}

/**
 * Insère les affectations dérivées de la source sans modifier leur suivi
 * pédagogique déjà enregistré. Les anciennes affectations AUTO ne figurant
 * plus dans la source sont retirées; les affectations MANUEL restent intactes.
 */
async function synchroniserAffectations({ departementId, source } = {}) {
  const sourceAffectations =
    source || (await construireSourceAffectations({ departementId }));

  const operations = sourceAffectations.planifiables.map((affectation) => {
    const heuresPrevues = affectation.heures_prevues;

    return {
      updateOne: {
        filter: {
          groupe: affectation.groupe,
          module: affectation.module,
          formateur: affectation.formateur,
          departement: affectation.departement
        },
        update: {
          $setOnInsert: {
            ...affectation,
            source: "AUTO",
            heures_planifiees: 0,
            heures_realisees: 0,
            heures_restantes: heuresPrevues,
            termine: heuresPrevues === 0
          }
        },
        upsert: true
      }
    };
  });

  const writeResult = operations.length
    ? await Affectation.bulkWrite(operations, { ordered: false })
    : null;

  const scopedDepartementIds = sourceAffectations.departementIds;
  let obsoleteIds = [];

  if (scopedDepartementIds.length) {
    const existingAuto = await Affectation.find({
      departement: { $in: scopedDepartementIds },
      source: { $ne: "MANUEL" }
    })
      .select("_id groupe module formateur departement")
      .lean();

    const sourceKeys = new Set(
      sourceAffectations.planifiables.map((affectation) => keyOf(affectation))
    );

    obsoleteIds = existingAuto
      .filter((affectation) => !sourceKeys.has(keyOf(affectation)))
      .map((affectation) => affectation._id);

    if (obsoleteIds.length) {
      await Affectation.deleteMany({ _id: { $in: obsoleteIds } });
    }
  }

  return {
    source: sourceAffectations,
    inserted: writeResult?.upsertedCount || 0,
    deleted: obsoleteIds.length
  };
}

module.exports = {
  construireSourceAffectations,
  synchroniserAffectations
};
