const mongoose = require("mongoose");

const seanceSchema = new mongoose.Schema({
  groupe: { type: mongoose.Schema.Types.ObjectId, ref: "Groupe" },
  module: { type: mongoose.Schema.Types.ObjectId, ref: "Module" },
  formateur: { type: mongoose.Schema.Types.ObjectId, ref: "Formateur" },
  salle: { type: mongoose.Schema.Types.ObjectId, ref: "Salle" },

  jour: String,
  heure_debut: String,
  heure_fin: String,
  semaine: Number
});

module.exports = mongoose.model("Seance", seanceSchema);