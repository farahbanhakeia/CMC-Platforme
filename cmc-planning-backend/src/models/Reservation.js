const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema({
  formateur: { type: mongoose.Schema.Types.ObjectId, ref: "Formateur", required: true },
  groupe: { type: mongoose.Schema.Types.ObjectId, ref: "Groupe", required: true },
  module: { type: mongoose.Schema.Types.ObjectId, ref: "Module", required: true },
  salle: { type: mongoose.Schema.Types.ObjectId, ref: "Salle", required: true },

  date: { type: String, required: true },
  heure_debut: { type: String, required: true },
  heure_fin: { type: String, required: true },

  departement: { type: mongoose.Schema.Types.ObjectId, ref: "Departement", required: true }
});

module.exports = mongoose.model("Reservation", reservationSchema);