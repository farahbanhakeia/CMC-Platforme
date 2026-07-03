const Groupe = require("../models/Groupe");

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {

    const filter = {};

    // Responsable
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // Admin avec filtre
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const data = await Groupe.find(filter)
      .populate("departement", "nom")
      .populate("filiere", "nom abbreviation")
      .populate("modules", "nom abbreviation");

    res.json(data);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= GET ONE
exports.getOne = async (req, res) => {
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

    const groupe = await Groupe.findOne(filter)
      .populate("departement", "nom")
      .populate("filiere", "nom abbreviation")
      .populate("modules", "nom abbreviation");

    if (!groupe) {
      return res.status(404).json({
        message: "Groupe introuvable"
      });
    }

    res.json(groupe);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= CREATE
exports.create = async (req, res) => {
  try {
    const { nom_groupe, annee, filiere, modules } = req.body;

    if (!nom_groupe || !annee || !filiere) {
      return res.status(400).json({
        message: "Champs obligatoires manquants"
      });
    }

    const groupe = await Groupe.create({
      nom_groupe,
      annee,
      filiere,
      modules: modules || [],
      departement: req.departementId
    });

    const populated = await Groupe.findById(groupe._id)
      .populate("departement", "nom")
      .populate("filiere", "nom abbreviation")
      .populate("modules", "nom abbreviation");

    res.status(201).json(populated);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Erreur serveur",
      error: err.message
    });
  }
};

// ================= UPDATE
exports.update = async (req, res) => {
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

    const updated = await Groupe.findOneAndUpdate(
      filter,
      req.body,
      { new: true }
    )
      .populate("departement", "nom")
      .populate("filiere", "nom abbreviation")
      .populate("modules", "nom abbreviation");

    if (!updated) {
      return res.status(404).json({
        message: "Groupe introuvable"
      });
    }

    res.json(updated);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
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

    const deleted = await Groupe.findOneAndDelete(filter);

    if (!deleted) {
      return res.status(404).json({
        message: "Groupe introuvable"
      });
    }

    res.json({ message: "Groupe supprimé" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= ADD MODULE
exports.addModule = async (req, res) => {
  try {
    const { moduleId } = req.body;

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const groupe = await Groupe.findOneAndUpdate(
      filter,
      {
        $addToSet: { modules: moduleId }
      },
      { new: true }
    )
      .populate("modules", "nom abbreviation");

    if (!groupe) {
      return res.status(404).json({
        message: "Groupe introuvable"
      });
    }

    res.json(groupe);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= REMOVE MODULE
exports.removeModule = async (req, res) => {
  try {
    const { moduleId } = req.body;

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const groupe = await Groupe.findOneAndUpdate(
      filter,
      {
        $pull: { modules: moduleId }
      },
      { new: true }
    );

    res.json(groupe);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= ADD FORMATEUR (OPTIONNEL SI UTILISÉ)
exports.addFormateur = async (req, res) => {
  try {
    const { formateurId } = req.body;

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const groupe = await Groupe.findOneAndUpdate(
      filter,
      {
        $addToSet: { formateurs: formateurId }
      },
      { new: true }
    );

    res.json(groupe);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= REMOVE FORMATEUR
exports.removeFormateur = async (req, res) => {
  try {
    const { formateurId } = req.body;

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const groupe = await Groupe.findOneAndUpdate(
      filter,
      {
        $pull: { formateurs: formateurId }
      },
      { new: true }
    );

    res.json(groupe);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};