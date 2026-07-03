const Reservation = require("../models/Reservation");
const Disponibilite = require("../models/DisponibiliteFormateur");

// ================= FONCTION CHECK DISPONIBILITE
async function checkDisponibilite(formateurId, jour, heureDebut, heureFin) {
  const dispos = await Disponibilite.find({ formateur: formateurId });

  for (let d of dispos) {
    const jourOk = d.jours.includes(jour);
    const heureOk =
      heureDebut >= d.heure_debut &&
      heureFin <= d.heure_fin;

    if (jourOk && heureOk) {
      return true;
    }
  }

  return false;
}

// ================= GET ALL
exports.getAll = async (req, res) => {
  try {
    const data = await Reservation.find({
      departement: req.departementId
    })
      .populate("formateur", "nom_formateur prenom_formateur matricule")
      .populate("groupe", "nom_groupe")
      .populate("module", "nom abbreviation")
      .populate("salle", "nom");

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= CREATE (ANTI CONFLIT + DISPONIBILITE)
exports.create = async (req, res) => {
  try {
    const {
      formateur,
      groupe,
      salle,
      date,
      heure_debut,
      heure_fin
    } = req.body;

    const jour = new Date(date).toLocaleDateString("fr-FR", {
      weekday: "long"
    });

    // ❌ CONFLIT SALLE
    const conflictSalle = await Reservation.findOne({
      salle,
      date,
      $or: [
        { heure_debut: { $lt: heure_fin }, heure_fin: { $gt: heure_debut } }
      ]
    });

    if (conflictSalle) {
      return res.status(400).json({ message: "❌ Salle déjà occupée" });
    }

    // ❌ CONFLIT FORMATEUR
    const conflictFormateur = await Reservation.findOne({
      formateur,
      date,
      $or: [
        { heure_debut: { $lt: heure_fin }, heure_fin: { $gt: heure_debut } }
      ]
    });

    if (conflictFormateur) {
      return res.status(400).json({ message: "❌ Formateur occupé" });
    }

    // ❌ CONFLIT GROUPE
    const conflictGroupe = await Reservation.findOne({
      groupe,
      date,
      $or: [
        { heure_debut: { $lt: heure_fin }, heure_fin: { $gt: heure_debut } }
      ]
    });

    if (conflictGroupe) {
      return res.status(400).json({ message: "❌ Groupe occupé" });
    }

    // ✅ VERIFICATION DISPONIBILITE FORMATEUR
    const disponible = await checkDisponibilite(
      formateur,
      jour,
      heure_debut,
      heure_fin
    );

    if (!disponible) {
      return res.status(400).json({
        message: "⛔ Formateur non disponible selon ses horaires"
      });
    }

    // ✅ CREATE
    const reservation = await Reservation.create({
      ...req.body,
      departement: req.departementId
    });

    res.status(201).json(reservation);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= UPDATE
exports.update = async (req, res) => {
  try {
    const updated = await Reservation.findOneAndUpdate(
      { _id: req.params.id, departement: req.departementId },
      req.body,
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= DELETE
exports.remove = async (req, res) => {
  try {
    await Reservation.findOneAndDelete({
      _id: req.params.id,
      departement: req.departementId
    });

    res.json({ message: "deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};