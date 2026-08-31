const mongoose = require("mongoose");

const Formateur = require("../models/Formateur");
const Departement = require("../models/Departement");


// =====================================================
// UTILITAIRES
// =====================================================

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};


// =====================================================
// CONSTRUCTION DU FILTRE DE VISIBILITE
// =====================================================
//
// Utilisateur département D :
//
// 1. Formateurs classiques du département D
//
// OU
//
// 2. Formateurs mutualisés
//    dont departementsAccess contient D
//
// Un polyvalent n'est donc PLUS visible partout.
// =====================================================

const buildVisibilityFilter = (req) => {

  // ---------------------------------------------------
  // ADMIN SANS DEPARTEMENT SELECTIONNE
  // ---------------------------------------------------
  //
  // L'admin peut consulter tous les formateurs.
  // ---------------------------------------------------

  if (req.isAdmin && !req.departementId) {
    return {};
  }


  // ---------------------------------------------------
  // DEPARTEMENT COURANT
  // ---------------------------------------------------

  const departementId = req.departementId;

  if (!departementId) {
    return {
      _id: null
    };
  }


  // ---------------------------------------------------
  // REGLE DE VISIBILITE
  // ---------------------------------------------------

  return {
    $or: [
      {
        // Formateur classique du département
        departement: departementId,
        // $ne conserve la visibilité des documents créés
        // avant l'ajout du champ "polyvalent".
        polyvalent: { $ne: true }
      },

      {
        // Formateur mutualisé autorisé
        polyvalent: true,
        departementsAccess: departementId
      }
    ]
  };
};


// =====================================================
// VERIFICATION ACCES FORMATEUR
// =====================================================

const buildFormateurAccessFilter = (
  req,
  formateurId
) => {

  const visibilityFilter =
    buildVisibilityFilter(req);

  return {
    _id: formateurId,
    ...visibilityFilter
  };
};


// =====================================================
// GET ALL
// =====================================================

exports.getAll = async (req, res) => {

  try {

    const filter =
      buildVisibilityFilter(req);


    const data =
      await Formateur.find(filter)
        .populate(
          "departement",
          "nom"
        )
        .populate(
          "departementsAccess",
          "nom"
        )
        .populate(
          "modules.module_id"
        )
        .populate(
          "groupes.groupe_id"
        )
        .sort({
          nom_formateur: 1
        });


    return res.json(data);

  } catch (err) {

    console.error(
      "GET FORMATEURS ERROR:",
      err
    );

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// GET ONE
// =====================================================

exports.getOne = async (req, res) => {

  try {

    if (
      !isValidObjectId(
        req.params.id
      )
    ) {
      return res.status(400).json({
        message:
          "Identifiant formateur invalide"
      });
    }


    const filter =
      buildFormateurAccessFilter(
        req,
        req.params.id
      );


    const formateur =
      await Formateur.findOne(filter)
        .populate(
          "departement",
          "nom"
        )
        .populate(
          "departementsAccess",
          "nom"
        )
        .populate(
          "modules.module_id"
        )
        .populate(
          "groupes.groupe_id"
        );


    if (!formateur) {

      return res.status(404).json({
        message:
          "Formateur introuvable ou accès interdit"
      });
    }


    return res.json(formateur);

  } catch (err) {

    console.error(
      "GET ONE FORMATEUR ERROR:",
      err
    );

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// CREATE
// =====================================================

exports.create = async (req, res) => {

  try {

    const {
      matricule,
      nom_formateur,
      prenom_formateur,
      type_contrat,
      polyvalent,
      departementsAccess,
      nbr_houre,
      modules,
      groupes
    } = req.body;


    // ---------------------------------------------------
    // VALIDATION DE BASE
    // ---------------------------------------------------

    if (!matricule?.trim()) {
      return res.status(400).json({
        message: "Matricule requis"
      });
    }

    if (!nom_formateur?.trim()) {
      return res.status(400).json({
        message: "Nom requis"
      });
    }

    if (!prenom_formateur?.trim()) {
      return res.status(400).json({
        message: "Prénom requis"
      });
    }


    // ---------------------------------------------------
    // MATRICULE UNIQUE
    // ---------------------------------------------------

    const exists =
      await Formateur.findOne({
        matricule: matricule.trim()
      });


    if (exists) {

      return res.status(400).json({
        message:
          "Matricule déjà utilisé"
      });
    }


    // ===================================================
    // UTILISATEUR NORMAL
    // ===================================================

    if (!req.isAdmin) {

      // -----------------------------------------------
      // INTERDICTION MUTUALISATION
      // -----------------------------------------------

      if (
        polyvalent === true ||
        polyvalent === "true" ||
        (Array.isArray(departementsAccess) &&
          departementsAccess.length > 0)
      ) {

        return res.status(403).json({
          message:
            "Seul l'administrateur peut créer un formateur mutualisé."
        });
      }


      // -----------------------------------------------
      // DEPARTEMENT OBLIGATOIRE
      // -----------------------------------------------

      if (!req.departementId) {

        return res.status(403).json({
          message:
            "Aucun département associé à cet utilisateur."
        });
      }


      const formateur =
        await Formateur.create({

          matricule:
            matricule.trim(),

          nom_formateur:
            nom_formateur.trim(),

          prenom_formateur:
            prenom_formateur.trim(),

          type_contrat:
            type_contrat || "",

          polyvalent: false,

          departementsAccess: [],

          nbr_houre:
            Number(nbr_houre) || 0,

          modules:
            Array.isArray(modules)
              ? modules
              : [],

          groupes:
            Array.isArray(groupes)
              ? groupes
              : [],

          departement:
            req.departementId
        });


      const result =
        await Formateur.findById(
          formateur._id
        )
          .populate(
            "departement",
            "nom"
          )
          .populate(
            "departementsAccess",
            "nom"
          )
          .populate(
            "modules.module_id"
          )
          .populate(
            "groupes.groupe_id"
          );


      return res.status(201).json(
        result
      );
    }


    // ===================================================
    // ADMINISTRATEUR
    // ===================================================

    const isMutualized =
      polyvalent === true ||
      polyvalent === "true";


    // ---------------------------------------------------
    // DEPARTEMENTS ACCESSIBLES
    // ---------------------------------------------------

    let accessDepartments =
      Array.isArray(departementsAccess)
        ? [
            ...new Set(
              departementsAccess
                .filter(Boolean)
                .map(String)
            )
          ]
        : [];


    // ---------------------------------------------------
    // FORMATEUR MUTUALISE
    // ---------------------------------------------------

    if (isMutualized) {

      if (
        accessDepartments.length === 0
      ) {

        return res.status(400).json({
          message:
            "Un formateur mutualisé doit avoir au moins un département accessible."
        });
      }


      // -----------------------------------------------
      // VALIDATION DES IDS
      // -----------------------------------------------

      const invalidIds =
        accessDepartments.filter(
          id => !isValidObjectId(id)
        );


      if (invalidIds.length > 0) {

        return res.status(400).json({
          message:
            "Un ou plusieurs départements sont invalides."
        });
      }


      // -----------------------------------------------
      // VERIFIER EXISTENCE
      // -----------------------------------------------

      const existingDepartments =
        await Departement.find({
          _id: {
            $in: accessDepartments
          }
        }).select("_id");


      if (
        existingDepartments.length !==
        accessDepartments.length
      ) {

        return res.status(400).json({
          message:
            "Un ou plusieurs départements sélectionnés n'existent pas."
        });
      }


      // -----------------------------------------------
      // DEPARTEMENT PRINCIPAL
      // -----------------------------------------------
      //
      // On conserve la compatibilité avec le modèle.
      //
      // Si l'admin a sélectionné un département courant,
      // on l'utilise.
      //
      // Sinon le premier département accessible devient
      // le département principal.
      // -----------------------------------------------

      let mainDepartment =
        req.departementId &&
        accessDepartments.includes(
          String(req.departementId)
        )
          ? req.departementId
          : accessDepartments[0];


      // -----------------------------------------------
      // CREATION MUTUALISEE
      // -----------------------------------------------

      const formateur =
        await Formateur.create({

          matricule:
            matricule.trim(),

          nom_formateur:
            nom_formateur.trim(),

          prenom_formateur:
            prenom_formateur.trim(),

          type_contrat:
            type_contrat || "",

          polyvalent: true,

          departementsAccess:
            accessDepartments,

          nbr_houre:
            Number(nbr_houre) || 0,

          modules:
            Array.isArray(modules)
              ? modules
              : [],

          groupes:
            Array.isArray(groupes)
              ? groupes
              : [],

          departement:
            mainDepartment
        });


      const result =
        await Formateur.findById(
          formateur._id
        )
          .populate(
            "departement",
            "nom"
          )
          .populate(
            "departementsAccess",
            "nom"
          )
          .populate(
            "modules.module_id"
          )
          .populate(
            "groupes.groupe_id"
          );


      return res.status(201).json(
        result
      );
    }


    // ===================================================
    // ADMIN CREATION CLASSIQUE
    // ===================================================

    if (!req.departementId) {

      return res.status(400).json({
        message:
          "Sélectionnez un département pour créer un formateur classique."
      });
    }


    if (
      !isValidObjectId(
        req.departementId
      )
    ) {

      return res.status(400).json({
        message:
          "Département invalide."
      });
    }


    const departmentExists =
      await Departement.exists({
        _id: req.departementId
      });


    if (!departmentExists) {

      return res.status(400).json({
        message:
          "Département inexistant."
      });
    }


    const formateur =
      await Formateur.create({

        matricule:
          matricule.trim(),

        nom_formateur:
          nom_formateur.trim(),

        prenom_formateur:
          prenom_formateur.trim(),

        type_contrat:
          type_contrat || "",

        polyvalent: false,

        departementsAccess: [],

        nbr_houre:
          Number(nbr_houre) || 0,

        modules:
          Array.isArray(modules)
            ? modules
            : [],

        groupes:
          Array.isArray(groupes)
            ? groupes
            : [],

        departement:
          req.departementId
      });


    const result =
      await Formateur.findById(
        formateur._id
      )
        .populate(
          "departement",
          "nom"
        )
        .populate(
          "departementsAccess",
          "nom"
        )
        .populate(
          "modules.module_id"
        )
        .populate(
          "groupes.groupe_id"
        );


    return res.status(201).json(
      result
    );

  } catch (err) {

    console.error(
      "CREATE FORMATEUR ERROR:",
      err
    );

    if (
      err.code === 11000
    ) {
      return res.status(400).json({
        message:
          "Matricule déjà utilisé"
      });
    }

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// UPDATE
// =====================================================

exports.update = async (req, res) => {

  try {

    if (
      !isValidObjectId(
        req.params.id
      )
    ) {

      return res.status(400).json({
        message:
          "Identifiant formateur invalide"
      });
    }


    // ---------------------------------------------------
    // RECUPERER LE FORMATEUR EXISTANT
    // ---------------------------------------------------

    const existing =
      await Formateur.findById(
        req.params.id
      );


    if (!existing) {

      return res.status(404).json({
        message:
          "Formateur introuvable"
      });
    }


    // ===================================================
    // UTILISATEUR NORMAL
    // ===================================================

    if (!req.isAdmin) {

      // -----------------------------------------------
      // L'utilisateur normal ne peut modifier que
      // son département classique ou un mutualisé
      // auquel son département a accès.
      // -----------------------------------------------

      const visible =
        existing.departement?.toString() ===
          String(req.departementId) ||

        (
          existing.polyvalent === true &&
          existing.departementsAccess
            .some(
              id =>
                String(id) ===
                String(req.departementId)
            )
        );


      if (!visible) {

        return res.status(403).json({
          message:
            "Vous n'avez pas accès à ce formateur."
        });
      }


      // -----------------------------------------------
      // INTERDICTION DE MODIFIER LE TYPE
      // -----------------------------------------------

      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "polyvalent"
        ) ||
        Object.prototype.hasOwnProperty.call(
          req.body,
          "departementsAccess"
        )
      ) {

        return res.status(403).json({
          message:
            "Seul l'administrateur peut modifier le statut mutualisé et les départements accessibles."
        });
      }


      // -----------------------------------------------
      // L'utilisateur normal ne peut pas modifier
      // le département principal.
      // -----------------------------------------------

      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "departement"
        )
      ) {

        return res.status(403).json({
          message:
            "Vous ne pouvez pas modifier le département du formateur."
        });
      }


      const updated =
        await Formateur.findByIdAndUpdate(
          req.params.id,
          {
            $set: {
              matricule:
                req.body.matricule,

              nom_formateur:
                req.body.nom_formateur,

              prenom_formateur:
                req.body.prenom_formateur,

              type_contrat:
                req.body.type_contrat,

              nbr_houre:
                req.body.nbr_houre,

              modules:
                req.body.modules,

              groupes:
                req.body.groupes
            }
          },
          {
            new: true,
            runValidators: true
          }
        )
          .populate(
            "departement",
            "nom"
          )
          .populate(
            "departementsAccess",
            "nom"
          )
          .populate(
            "modules.module_id"
          )
          .populate(
            "groupes.groupe_id"
          );


      return res.json(updated);
    }


    // ===================================================
    // ADMIN
    // ===================================================

    const isMutualized =
      req.body.polyvalent === true ||
      req.body.polyvalent === "true";


    let accessDepartments =
      Array.isArray(
        req.body.departementsAccess
      )
        ? [
            ...new Set(
              req.body.departementsAccess
                .filter(Boolean)
                .map(String)
            )
          ]
        : [];


    // ===================================================
    // ADMIN -> MUTUALISE
    // ===================================================

    if (isMutualized) {

      if (
        accessDepartments.length === 0
      ) {

        return res.status(400).json({
          message:
            "Un formateur mutualisé doit avoir au moins un département accessible."
        });
      }


      const invalidIds =
        accessDepartments.filter(
          id => !isValidObjectId(id)
        );


      if (invalidIds.length > 0) {

        return res.status(400).json({
          message:
            "Un ou plusieurs départements sont invalides."
        });
      }


      const departments =
        await Departement.find({
          _id: {
            $in: accessDepartments
          }
        }).select("_id");


      if (
        departments.length !==
        accessDepartments.length
      ) {

        return res.status(400).json({
          message:
            "Un ou plusieurs départements sélectionnés n'existent pas."
        });
      }


      let mainDepartment =
        existing.departement;


      if (
        req.departementId &&
        accessDepartments.includes(
          String(req.departementId)
        )
      ) {

        mainDepartment =
          req.departementId;

      } else if (
        !accessDepartments.includes(
          String(mainDepartment)
        )
      ) {

        mainDepartment =
          accessDepartments[0];
      }


      const updated =
        await Formateur.findByIdAndUpdate(
          req.params.id,
          {
            $set: {

              matricule:
                req.body.matricule,

              nom_formateur:
                req.body.nom_formateur,

              prenom_formateur:
                req.body.prenom_formateur,

              type_contrat:
                req.body.type_contrat,

              polyvalent: true,

              departementsAccess:
                accessDepartments,

              departement:
                mainDepartment,

              nbr_houre:
                req.body.nbr_houre,

              modules:
                req.body.modules,

              groupes:
                req.body.groupes
            }
          },
          {
            new: true,
            runValidators: true
          }
        )
          .populate(
            "departement",
            "nom"
          )
          .populate(
            "departementsAccess",
            "nom"
          )
          .populate(
            "modules.module_id"
          )
          .populate(
            "groupes.groupe_id"
          );


      return res.json(updated);
    }


    // ===================================================
    // ADMIN -> CLASSIQUE
    // ===================================================

    let mainDepartment =
      existing.departement;


    if (req.departementId) {
      mainDepartment =
        req.departementId;
    }


    if (
      !isValidObjectId(
        mainDepartment
      )
    ) {

      return res.status(400).json({
        message:
          "Département principal invalide."
      });
    }


    const departmentExists =
      await Departement.exists({
        _id: mainDepartment
      });


    if (!departmentExists) {

      return res.status(400).json({
        message:
          "Département inexistant."
      });
    }


    const updated =
      await Formateur.findByIdAndUpdate(
        req.params.id,
        {
          $set: {

            matricule:
              req.body.matricule,

            nom_formateur:
              req.body.nom_formateur,

            prenom_formateur:
              req.body.prenom_formateur,

            type_contrat:
              req.body.type_contrat,

            polyvalent: false,

            departementsAccess: [],

            departement:
              mainDepartment,

            nbr_houre:
              req.body.nbr_houre,

            modules:
              req.body.modules,

            groupes:
              req.body.groupes
          }
        },
        {
          new: true,
          runValidators: true
        }
      )
        .populate(
          "departement",
          "nom"
        )
        .populate(
          "departementsAccess",
          "nom"
        )
        .populate(
          "modules.module_id"
        )
        .populate(
          "groupes.groupe_id"
        );


    return res.json(updated);

  } catch (err) {

    console.error(
      "UPDATE FORMATEUR ERROR:",
      err
    );

    if (
      err.code === 11000
    ) {
      return res.status(400).json({
        message:
          "Matricule déjà utilisé"
      });
    }

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// DELETE
// =====================================================

exports.remove = async (req, res) => {

  try {

    if (
      !isValidObjectId(
        req.params.id
      )
    ) {

      return res.status(400).json({
        message:
          "Identifiant formateur invalide"
      });
    }


    const formateur =
      await Formateur.findById(
        req.params.id
      );


    if (!formateur) {

      return res.status(404).json({
        message:
          "Formateur introuvable"
      });
    }


    // ---------------------------------------------------
    // FORMATEUR MUTUALISE
    //
    // Pour éviter qu'un département supprime un
    // formateur partagé avec d'autres départements,
    // seul l'admin peut le supprimer.
    // ---------------------------------------------------

    if (
      formateur.polyvalent &&
      !req.isAdmin
    ) {

      return res.status(403).json({
        message:
          "Seul l'administrateur peut supprimer un formateur mutualisé."
      });
    }


    // ---------------------------------------------------
    // UTILISATEUR NORMAL
    // ---------------------------------------------------

    if (!req.isAdmin) {

      if (
        String(formateur.departement) !==
        String(req.departementId)
      ) {

        return res.status(403).json({
          message:
            "Vous ne pouvez supprimer que les formateurs de votre département."
        });
      }
    }


    // ---------------------------------------------------
    // ADMIN AVEC DEPARTEMENT SELECTIONNE
    // ---------------------------------------------------

    if (
      req.isAdmin &&
      req.departementId
    ) {

      if (
        String(formateur.departement) !==
        String(req.departementId)
      ) {

        return res.status(403).json({
          message:
            "Le formateur n'appartient pas au département sélectionné."
        });
      }
    }


    await Formateur.findByIdAndDelete(
      req.params.id
    );


    return res.json({
      message:
        "Formateur supprimé avec succès"
    });

  } catch (err) {

    console.error(
      "DELETE FORMATEUR ERROR:",
      err
    );

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// ADD MODULE
// =====================================================

exports.addModule = async (req, res) => {

  try {

    const {
      module_id,
      module_nom,
      module_abbr
    } = req.body;


    const formateur =
      await Formateur.findByIdAndUpdate(
        req.params.id,
        {
          $push: {
            modules: {
              module_id,
              module_nom,
              module_abbr
            }
          }
        },
        {
          new: true
        }
      );


    return res.json(formateur);

  } catch (err) {

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// ADD GROUPE
// =====================================================

exports.addGroupe = async (req, res) => {

  try {

    const {
      groupe_id,
      groupe_nom
    } = req.body;


    const formateur =
      await Formateur.findByIdAndUpdate(
        req.params.id,
        {
          $push: {
            groupes: {
              groupe_id,
              groupe_nom
            }
          }
        },
        {
          new: true
        }
      );


    return res.json(formateur);

  } catch (err) {

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// REMOVE MODULE
// =====================================================

exports.removeModule = async (req, res) => {

  try {

    const {
      module_id
    } = req.body;


    const formateur =
      await Formateur.findByIdAndUpdate(
        req.params.id,
        {
          $pull: {
            modules: {
              module_id
            }
          }
        },
        {
          new: true
        }
      );


    return res.json(formateur);

  } catch (err) {

    return res.status(500).json({
      error: err.message
    });
  }
};


// =====================================================
// REMOVE GROUPE
// =====================================================

exports.removeGroupe = async (req, res) => {

  try {

    const {
      groupe_id
    } = req.body;


    const formateur =
      await Formateur.findByIdAndUpdate(
        req.params.id,
        {
          $pull: {
            groupes: {
              groupe_id
            }
          }
        },
        {
          new: true
        }
      );


    return res.json(formateur);

  } catch (err) {

    return res.status(500).json({
      error: err.message
    });
  }
};
