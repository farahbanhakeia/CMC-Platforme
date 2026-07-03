const Formateur = require("../models/Formateur");

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {

    let filter = {};

    // Responsable
    if (!req.isAdmin) {
      filter = {
        $or: [
          { departement: req.departementId },
          { polyvalent: true }
        ]
      };
    }

    // Admin avec département choisi
    if (req.isAdmin && req.departementId) {
      filter = {
        $or: [
          { departement: req.departementId },
          { polyvalent: true }
        ]
      };
    }

    const data = await Formateur.find(filter)
      .populate("departement", "nom")
      .populate("modules.module_id")
      .populate("groupes.groupe_id")
      .sort({ nom_formateur: 1 });

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= GET ONE
exports.getOne = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.$or = [
        { departement: req.departementId },
        { polyvalent: true }
      ];
    }

    if (req.isAdmin && req.departementId) {
      filter.$or = [
        { departement: req.departementId },
        { polyvalent: true }
      ];
    }

    const formateur = await Formateur.findOne(filter)
      .populate("departement", "nom")
      .populate("modules.module_id")
      .populate("groupes.groupe_id");

    if (!formateur) {
      return res.status(404).json({
        message: "Formateur introuvable"
      });
    }

    res.json(formateur);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= CREATE
exports.create = async (req, res) => {
  try {

    const {
      matricule,
      nom_formateur,
      prenom_formateur,
      type_contrat,
      polyvalent,
      nbr_houre,
      modules,
      groupes
    } = req.body;

    const exists = await Formateur.findOne({ matricule });

    if (exists) {
      return res.status(400).json({
        message: "Matricule déjà utilisé"
      });
    }

    const formateur = await Formateur.create({
      matricule,
      nom_formateur,
      prenom_formateur,
      type_contrat,
      polyvalent: !!polyvalent,
      nbr_houre,
      modules: modules || [],
      groupes: groupes || [],
      departement: req.departementId
    });

    const result = await Formateur.findById(formateur._id)
      .populate("departement", "nom")
      .populate("modules.module_id")
      .populate("groupes.groupe_id");

    res.status(201).json(result);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= UPDATE
exports.update = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.$or = [
        { departement: req.departementId },
        { polyvalent: true }
      ];
    }

    if (req.isAdmin && req.departementId) {
      filter.$or = [
        { departement: req.departementId },
        { polyvalent: true }
      ];
    }

    const updated = await Formateur.findOneAndUpdate(
      filter,
      {
        $set: {
          matricule: req.body.matricule,
          nom_formateur: req.body.nom_formateur,
          prenom_formateur: req.body.prenom_formateur,
          type_contrat: req.body.type_contrat,
          polyvalent: req.body.polyvalent,
          nbr_houre: req.body.nbr_houre,
          modules: req.body.modules,
          groupes: req.body.groupes
        }
      },
      { new: true }
    )
      .populate("departement", "nom")
      .populate("modules.module_id")
      .populate("groupes.groupe_id");

    if (!updated) {
      return res.status(404).json({
        message: "Formateur introuvable"
      });
    }

    res.json(updated);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// ================= DELETE
exports.remove = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const deleted = await Formateur.findOneAndDelete(filter);

    if (!deleted) {
      return res.status(404).json({
        message: "Formateur introuvable"
      });
    }

    res.json({
      message: "Formateur supprimé avec succès"
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= ADD MODULE
exports.addModule = async (req, res) => {
  try {
    const { module_id, module_nom, module_abbr } = req.body;

    const formateur = await Formateur.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          modules: { module_id, module_nom, module_abbr }
        }
      },
      { new: true }
    );

    res.json(formateur);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= ADD GROUPE
exports.addGroupe = async (req, res) => {
  try {
    const { groupe_id, groupe_nom } = req.body;

    const formateur = await Formateur.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          groupes: { groupe_id, groupe_nom }
        }
      },
      { new: true }
    );

    res.json(formateur);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= REMOVE MODULE
exports.removeModule = async (req, res) => {
  try {
    const { module_id } = req.body;

    const formateur = await Formateur.findByIdAndUpdate(
      req.params.id,
      {
        $pull: {
          modules: { module_id }
        }
      },
      { new: true }
    );

    res.json(formateur);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= REMOVE GROUPE
exports.removeGroupe = async (req, res) => {
  try {
    const { groupe_id } = req.body;

    const formateur = await Formateur.findByIdAndUpdate(
      req.params.id,
      {
        $pull: {
          groupes: { groupe_id }
        }
      },
      { new: true }
    );

    res.json(formateur);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};