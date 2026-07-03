const mongoose = require("mongoose");

const filiereSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  abbreviation: { type: String, required: true },

  niveau: {
    type: String,
    required: true
  },

  secteur: {
    type: String,
    required: true
  },

  type_formation: {
    type: String,
    enum: ["diplomante", "autre"],
    default: "diplomante"
  },

  departement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Departement",
    required: true
  }
});

module.exports = mongoose.model("Filiere", filiereSchema);