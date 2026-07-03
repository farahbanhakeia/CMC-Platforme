const DisponibiliteSalle = require("../models/DisponibiliteSalle");
const Formateur = require("../models/Formateur");

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {

    const filter = {};

    // Responsable → uniquement son département
    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    // Admin avec département sélectionné
    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const data = await DisponibiliteSalle.find(filter)
      .populate("departement", "nom")
      .populate("salle", "nom")
      .populate(
        "formateur",
        "nom_formateur prenom_formateur modules groupes"
      );

    res.json(data);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// ================= CREATE
exports.create = async (req, res) => {
  try {

    const {
      salle,
      formateur,
      date,
      heure_debut,
      heure_fin
    } = req.body;

    if (!salle || !date || !heure_debut || !heure_fin) {
      return res.status(400).json({
        message: "Champs obligatoires"
      });
    }

    if (formateur) {
      const formateurData = await Formateur.findById(formateur);

      if (!formateurData) {
        return res.status(404).json({
          message: "Formateur introuvable"
        });
      }
    }

    const conflit = await DisponibiliteSalle.findOne({
      salle,
      date,
      heure_debut: { $lt: heure_fin },
      heure_fin: { $gt: heure_debut }
    });

    if (conflit) {
      return res.status(409).json({
        message: "Salle déjà réservée sur ce créneau"
      });
    }

    const created = await DisponibiliteSalle.create({
      salle,
      formateur,
      date,
      heure_debut,
      heure_fin,
      departement: req.departementId
    });

    const result = await DisponibiliteSalle.findById(created._id)
      .populate("departement", "nom")
      .populate("salle", "nom")
      .populate(
        "formateur",
        "nom_formateur prenom_formateur modules groupes polyvalent"
      );

    res.status(201).json(result);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Erreur serveur création"
    });

  }
};

// ================= UPDATE
exports.update = async (req, res) => {
  try {

    const {
      salle,
      formateur,
      date,
      heure_debut,
      heure_fin
    } = req.body;

    const conflit = await DisponibiliteSalle.findOne({
      _id: { $ne: req.params.id },
      salle,
      date,
      heure_debut: { $lt: heure_fin },
      heure_fin: { $gt: heure_debut }
    });

    if (conflit) {
      return res.status(409).json({
        message: "Conflit de réservation détecté"
      });
    }

    const filter = {
      _id: req.params.id
    };

    if (!req.isAdmin) {
      filter.departement = req.departementId;
    }

    if (req.isAdmin && req.departementId) {
      filter.departement = req.departementId;
    }

    const updated = await DisponibiliteSalle.findOneAndUpdate(
      filter,
      {
        salle,
        formateur,
        date,
        heure_debut,
        heure_fin
      },
      {
        new: true
      }
    )
      .populate("departement", "nom")
      .populate("salle", "nom")
      .populate(
        "formateur",
        "nom_formateur prenom_formateur modules groupes polyvalent"
      );

    if (!updated) {
      return res.status(404).json({
        message: "Disponibilité introuvable"
      });
    }

    res.json(updated);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Erreur update"
    });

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

    const deleted = await DisponibiliteSalle.findOneAndDelete(filter);

    if (!deleted) {
      return res.status(404).json({
        message: "Disponibilité introuvable"
      });
    }

    res.json({
      message: "Disponibilité supprimée"
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Erreur delete"
    });

  }
};