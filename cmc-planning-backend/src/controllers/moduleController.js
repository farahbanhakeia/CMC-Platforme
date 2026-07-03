const Module = require("../models/Module");

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {

    const filter = {};

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    console.log("===== GET MODULES =====");
    console.log("role :", req.user.role);
    console.log("isAdmin :", req.isAdmin);
    console.log("departementId :", req.departementId);
    console.log("filter :", filter);

    const modules = await Module.find(filter)
      .populate("departement", "nom");

    console.log("Nombre :", modules.length);

    res.json(modules);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// ================= CREATE
exports.create = async (req, res) => {
  try {

    const module = await Module.create({
      nom: req.body.nom,
      abbreviation: req.body.abbreviation,
      polyvalent: req.body.polyvalent,
      nbr_heures: req.body.nbr_heures,
      nbr_distance: req.body.nbr_distance,
      departement: req.departementId
    });

    const result = await Module.findById(module._id)
      .populate("departement", "nom");

    res.status(201).json(result);

  } catch (err) {
    res.status(400).json({ error: err.message });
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

    const updated = await Module.findOneAndUpdate(
      filter,
      {
        nom: req.body.nom,
        abbreviation: req.body.abbreviation,
        polyvalent: req.body.polyvalent,
        nbr_heures: req.body.nbr_heures,
        nbr_distance: req.body.nbr_distance
      },
      { new: true }
    ).populate("departement", "nom");

    if (!updated) {
      return res.status(404).json({ message: "Module introuvable" });
    }

    res.json(updated);

  } catch (err) {
    res.status(400).json({ error: err.message });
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

    const deleted = await Module.findOneAndDelete(filter);

    if (!deleted) {
      return res.status(404).json({ message: "Module introuvable" });
    }

    res.json({ message: "Module supprimé" });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};