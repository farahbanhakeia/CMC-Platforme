const Salle = require("../models/Salle");

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {

    let filter = {};

    // Responsable
    if (!req.isAdmin) {
      filter = {
        $or: [
          { departement: req.departementId },
          { polyvalente: true }
        ]
      };
    }

    // Admin avec département sélectionné
    if (req.isAdmin && req.departementId) {
      filter = {
        $or: [
          { departement: req.departementId },
          { polyvalente: true }
        ]
      };
    }

    // Admin sans filtre → toutes les salles
    const salles = await Salle.find(filter)
      .populate("departement", "nom");

    res.json(salles);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// ================= CREATE
exports.create = async (req, res) => {
  try {

    const salle = await Salle.create({
      ...req.body,
      departement: req.departementId
    });

    const result = await Salle.findById(salle._id)
      .populate("departement", "nom");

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
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const salle = await Salle.findOne(filter);

    if (!salle) {
      return res.status(404).json({
        message: "Salle introuvable"
      });
    }

    Object.assign(salle, req.body);

    await salle.save();

    const result = await Salle.findById(salle._id)
      .populate("departement", "nom");

    res.json(result);

  } catch (err) {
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

    const salle = await Salle.findOneAndDelete(filter);

    if (!salle) {
      return res.status(404).json({
        message: "Salle introuvable"
      });
    }

    res.json({
      message: "Salle supprimée"
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};