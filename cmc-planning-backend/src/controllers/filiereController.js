const Filiere = require("../models/Filiere");

// GET ALL
exports.getAll = async (req, res) => {
  try {

    console.log("===== GET FILIERES =====");
    console.log("role :", req.user.role);
    console.log("isAdmin :", req.isAdmin);
    console.log("departementId :", req.departementId);

    const filter = {};

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    console.log("filter :", filter);

    const filieres = await Filiere.find(filter)
      .populate("departement", "nom");

    console.log("Nombre :", filieres.length);

    res.json(filieres);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// CREATE
exports.create = async (req, res) => {
  try {

    if (!req.departementId) {
      return res.status(400).json({
        message: "Aucun département sélectionné."
      });
    }

    const filiere = await Filiere.create({
      nom: req.body.nom,
      abbreviation: req.body.abbreviation,
      niveau: req.body.niveau,
      secteur: req.body.secteur,
      type_formation: req.body.type_formation,
      departement: req.departementId
    });

    const result = await Filiere.findById(filiere._id)
      .populate("departement", "nom");

    res.json(result);

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// UPDATE
// UPDATE
exports.update = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    // utilisateur normal
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // admin avec filtre
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const updated = await Filiere.findOneAndUpdate(
      filter,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate("departement", "nom");

    if (!updated) {
      return res.status(404).json({
        message: "Filière introuvable."
      });
    }

    res.json(updated);

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// DELETE
exports.remove = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    // utilisateur normal
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // admin avec filtre
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const deleted = await Filiere.findOneAndDelete(filter);

    if (!deleted) {
      return res.status(404).json({
        message: "Filière introuvable."
      });
    }

    res.json({
      message: "Filière supprimée avec succès."
    });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};