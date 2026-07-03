const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  salle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Salle",
    required: true
  },
  date: String,
  heure_debut: String,
  heure_fin: String,

  // 🔥 AJOUTS
  formateur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Formateur"
  },

  groupe: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Groupe"
  },

  module: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Module"
  },

  departement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Departement",
    required: true
  }
});

// ✅ FIX IMPORTANT ANTI OVERWRITE
module.exports =
  mongoose.models.DisponibiliteSalle ||
  mongoose.model("DisponibiliteSalle", schema);