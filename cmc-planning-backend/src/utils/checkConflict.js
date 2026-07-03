const Reservation = require("../models/Reservation");

const isOverlap = (aStart, aEnd, bStart, bEnd) => {
  return aStart < bEnd && aEnd > bStart;
};

exports.checkConflict = async ({
  formateur,
  groupe,
  salle,
  jour,
  heure_debut,
  heure_fin,
  departement
}) => {
  const reservations = await Reservation.find({ jour, departement });

  for (let r of reservations) {
    const overlap = isOverlap(
      heure_debut,
      heure_fin,
      r.heure_debut,
      r.heure_fin
    );

    if (!overlap) continue;

    // ❌ SALLE CONFLIT
    if (r.salle?.toString() === salle) {
      return "❌ Salle déjà occupée";
    }

    // ❌ FORMATEUR CONFLIT
    if (r.formateur?.toString() === formateur) {
      return "❌ Formateur déjà occupé";
    }

    // ❌ GROUPE CONFLIT
    if (r.groupe?.toString() === groupe) {
      return "❌ Groupe déjà occupé";
    }
  }

  return null;
};