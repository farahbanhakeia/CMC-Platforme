const Disponibilite = require("../models/DisponibiliteFormateur");

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {

    const filter = {};

    // Responsable
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // Admin avec département choisi
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const data = await Disponibilite.find(filter)
      .populate(
        "formateur",
        "nom_formateur prenom_formateur matricule departement"
      );

    res.json(data);

  } catch (err) {
    console.error("GET ERROR:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= CREATE
exports.create = async (req, res) => {
  try {

    const {
      formateur,
      jours,
      planning,
      heure_debut,
      heure_fin
    } = req.body;

    if (!formateur) {
      return res.status(400).json({
        message: "Formateur obligatoire"
      });
    }

    const dispo = await Disponibilite.create({
      formateur,
      jours,
      planning,
      heure_debut,
      heure_fin,
      departement: req.departementId
    });

    const result = await Disponibilite.findById(dispo._id)
      .populate(
        "formateur",
        "nom_formateur prenom_formateur matricule departement"
      );

    res.status(201).json(result);

  } catch (err) {
    console.error("CREATE ERROR:", err);
    res.status(500).json({
      message: err.message
    });
  }
};

// ================= UPDATE
exports.update = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    // Responsable
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // Admin avec département choisi
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const data = {
      formateur: req.body.formateur,
      jours: req.body.jours,
      planning: req.body.planning,
      heure_debut: req.body.heure_debut,
      heure_fin: req.body.heure_fin
    };

    if (!data.jours || data.jours.length === 0) {
      data.jours = [
        "lundi",
        "mardi",
        "mercredi",
        "jeudi",
        "vendredi",
        "samedi"
      ];
    }

    if (!data.heure_debut) data.heure_debut = "08:00";
    if (!data.heure_fin) data.heure_fin = "17:00";

    const updated = await Disponibilite.findOneAndUpdate(
      filter,
      data,
      {
        new: true,
        runValidators: true
      }
    ).populate(
      "formateur",
      "nom_formateur prenom_formateur matricule departement"
    );

    if (!updated) {
      return res.status(404).json({
        message: "Introuvable"
      });
    }

    res.json(updated);

  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({
      message: err.message
    });
  }
};

// ================= DELETE
exports.remove = async (req, res) => {
  try {

    const filter = {
      _id: req.params.id
    };

    // Responsable
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // Admin avec département choisi
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const deleted = await Disponibilite.findOneAndDelete(filter);

    if (!deleted) {
      return res.status(404).json({
        message: "Introuvable"
      });
    }

    res.json({
      message: "deleted"
    });

  } catch (err) {
    console.error("DELETE ERROR:", err);
    res.status(500).json({
      message: "Erreur serveur delete"
    });
  }
};