const Groupe = require("../models/Groupe");
const Formateur = require("../models/Formateur");

exports.getAffectationsByDepartement = async (req, res) => {
  try {

    let groupeFilter = {};
    let formateurFilter = {};

    // Responsable
    if (!req.isAdmin) {
      groupeFilter.departement = req.departementId;
      formateurFilter.departement = req.departementId;
    }

    // Admin avec département choisi
    if (req.isAdmin && req.departementId) {
      groupeFilter.departement = req.departementId;
      formateurFilter.departement = req.departementId;
    }

    const groupes = await Groupe.find(groupeFilter)
      .populate("filiere")
      .populate("modules")
      .populate("departement")
      .lean();

    const formateurs = await Formateur.find(formateurFilter).lean();

    const result = {};

    for (const g of groupes) {

      const depName = g.departement?.nom || "Département inconnu";

      if (!result[depName]) {
        result[depName] = [];
      }

      const modules = (g.modules || []).map((m) => {

        const formateursModule = formateurs.filter((f) => {

          const hasModule = (f.modules || []).some(
            fm => fm.module_id?.toString() === m._id.toString()
          );

          const hasGroupe = (f.groupes || []).some(
            fg => fg.groupe_id?.toString() === g._id.toString()
          );

          return hasModule && hasGroupe;
        });

        return {
          nom: m.nom,
          abbr: m.abbreviation,
          formateurs:
            formateursModule.length > 0
              ? formateursModule.map(
                  f => `${f.nom_formateur} ${f.prenom_formateur}`
                )
              : ["undefined"]
        };

      });

      result[depName].push({
        groupe: g.nom_groupe,
        filiere: {
          nom: g.filiere?.nom || "undefined",
          abbr: g.filiere?.abbreviation || "undefined"
        },
        modules
      });

    }

    res.json(result);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: err.message
    });

  }
};